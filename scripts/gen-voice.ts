/**
 * Pre-records the narrator (MiniMax TTS) for everything in src/voice/catalog.ts:
 *
 *   public/audio/v/<voiceKey>.mp3   one clip per narration sentence
 *   public/audio/vw/<word_id>.mp3   one clip per multi-syllable word
 *   src/data/voiceManifest.json     which clips exist (the app falls back to the
 *                                   device voice for anything missing)
 *
 *   MINIMAX_KEY=… npm run voice          generate what's missing or changed
 *   npm run voice -- --check             report missing clips, exit 1 if any (no key needed)
 *   npm run voice -- --dry               list what would be generated
 *   npm run voice -- --prune             also delete clips nothing uses any more
 *   npm run voice -- --redo 文本|key|word_id …   regenerate particular clips
 *   npm run voice -- --limit 5           generate at most 5 clips (a trial run)
 *
 * The API key comes from MINIMAX_KEY or the file named by MINIMAX_KEY_FILE. It is
 * only used here and never shipped. Needs ffmpeg (FFMPEG=/path/to/ffmpeg) to trim
 * silence, even out loudness and re-encode small.
 *
 * Readings of polyphonic characters and of all data words are pinned with a
 * pronunciation dictionary (voiceLexicon); scripts/voice-index.json remembers what
 * each clip was made from, so fixing a reading regenerates the clips that use it.
 */
import { execFile } from 'node:child_process'
import { existsSync, mkdirSync, readdirSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { promisify } from 'node:util'
import { LATIN, voiceKey } from '../src/lib/speech'
import { narratedWordIds, narrationSentences, voiceCatalog, voiceLexicon, voiceWords } from '../src/voice/catalog'

const run = promisify(execFile)
const ROOT = new URL('..', import.meta.url).pathname
const V_DIR = join(ROOT, 'public/audio/v')
const W_DIR = join(ROOT, 'public/audio/vw')
const MANIFEST = join(ROOT, 'src/data/voiceManifest.json')
const INDEX = join(ROOT, 'scripts/voice-index.json')
const FFMPEG = process.env.FFMPEG ?? (existsSync('/opt/homebrew/bin/ffmpeg') ? '/opt/homebrew/bin/ffmpeg' : 'ffmpeg')

const API = 'https://tokenhub.tencentmaas.com/v1/wand/minimax-tts/sync_tts'
const MODEL = 'minimax-speech-2.8-turbo'
const VOICE = { voice_id: 'minimax_55e81114-ce7e-4ca1', speed: 1, vol: 1, pitch: 0 }
const PEAK_DB = -1.5
const ENCODE = ['-ar', '24000', '-ac', '1', '-c:a', 'libmp3lame', '-b:a', '48k']
/** Changing any of these makes every clip stale. */
const CONFIG = JSON.stringify({ MODEL, VOICE, PEAK_DB, ENCODE, trim: 2 })
const CONCURRENCY = Number(process.env.VOICE_CONCURRENCY ?? 4)

const args = process.argv.slice(2)
const flag = (f: string) => args.includes(f)
const redo = new Set(args.filter((a, i) => !a.startsWith('--') && args[i - 1] !== '--limit'))

interface Job {
  kind: 'v' | 'w'
  name: string
  /** What the narrator reads. */
  text: string
  dict: string[]
  file: string
}

interface Index {
  config: string
  clips: Record<string, { text: string; dict: string[] }>
}

// ── what to record ──────────────────────────────────────────────────────────

const catalog = voiceCatalog()
const sentences = narrationSentences(catalog)
const wordIds = narratedWordIds(catalog)
const hanzi = voiceWords()
const lexicon = voiceLexicon()

const latin = sentences.filter((s) => LATIN.test(s))
if (latin.length) fail(`Narration must not contain Latin letters (use [b] / {ba1} tokens):\n  ${latin.join('\n  ')}`)
const noHanzi = wordIds.filter((id) => !hanzi[id])
if (noHanzi.length) fail(`No 汉字 for these words (add them to the data or to voiceWords()):\n  ${noHanzi.join('\n  ')}`)

const entry = (word: string, ids: string[]) => `${word}/(${ids.join(')(')})`

/** Dictionary entries for the words in a sentence; longer words win over the words inside them. */
function dictFor(text: string): string[] {
  const hits = [...lexicon.keys()].filter((w) => text.includes(w)).sort((a, b) => b.length - a.length)
  const kept: string[] = []
  for (const w of hits) if (!kept.some((k) => k.includes(w))) kept.push(w)
  return kept.sort().map((w) => entry(w, lexicon.get(w)!))
}

/** The narrator pauses at spaces; narration is Chinese, so they carry no meaning. */
const spoken = (s: string) => s.replace(/\s+/g, '')

const jobs: Job[] = [
  ...sentences.map((s): Job => {
    const key = voiceKey(s)
    return { kind: 'v', name: key, text: spoken(s), dict: dictFor(s), file: join(V_DIR, `${key}.mp3`) }
  }),
  ...wordIds.map((id): Job => {
    const word = hanzi[id]
    return { kind: 'w', name: id, text: word, dict: [entry(word, id.split('_'))], file: join(W_DIR, `${id}.mp3`) }
  }),
]

const index: Index = existsSync(INDEX) ? JSON.parse(readFileSync(INDEX, 'utf8')) : { config: CONFIG, clips: {} }
const fresh = index.config === CONFIG
const idOf = (j: Job) => `${j.kind}:${j.name}`

function stale(j: Job): boolean {
  if (!existsSync(j.file)) return true
  if (redo.has(j.name) || redo.has(j.text) || [...redo].some((r) => spoken(r) === j.text)) return true
  if (!fresh) return true
  const was = index.clips[idOf(j)]
  return !!was && (was.text !== j.text || JSON.stringify(was.dict) !== JSON.stringify(j.dict))
}

// ── main ────────────────────────────────────────────────────────────────────

const limit = args.includes('--limit') ? Number(args[args.indexOf('--limit') + 1]) : Infinity
const todo = jobs.filter(stale).slice(0, limit)
console.log(`voice: ${sentences.length} sentences, ${wordIds.length} words; ${todo.length} to generate`)

if (flag('--check') || flag('--dry')) {
  for (const j of todo.slice(0, flag('--dry') ? Infinity : 30)) console.log(`  ${j.kind} ${j.name}  ${j.text}  ${j.dict.join(' ')}`)
  const manifestOk = readFileSync(MANIFEST, 'utf8') === manifestText()
  if (!manifestOk) console.log('voice: src/data/voiceManifest.json is out of date')
  process.exit(flag('--check') && (todo.length || !manifestOk) ? 1 : 0)
}

let failed: string[] = []
if (todo.length) {
  const key = (process.env.MINIMAX_KEY ?? (process.env.MINIMAX_KEY_FILE ? readFileSync(process.env.MINIMAX_KEY_FILE, 'utf8') : '')).trim()
  if (!key) fail('Set MINIMAX_KEY (or MINIMAX_KEY_FILE) to generate clips.')
  mkdirSync(V_DIR, { recursive: true })
  mkdirSync(W_DIR, { recursive: true })
  failed = await generate(todo, key)
}

if (flag('--prune')) prune()
index.config = CONFIG
saveIndex()
writeFileSync(MANIFEST, manifestText())
console.log(`voice: manifest has ${manifest().v.length} sentences and ${manifest().w.length} words`)
if (failed.length) fail(`${failed.length} clips failed:\n  ${failed.join('\n  ')}`)

// ── helpers ─────────────────────────────────────────────────────────────────

function fail(msg: string): never {
  console.error(msg)
  process.exit(1)
}

function manifest() {
  return {
    v: jobs.filter((j) => j.kind === 'v' && existsSync(j.file)).map((j) => j.name).sort(),
    w: jobs.filter((j) => j.kind === 'w' && existsSync(j.file)).map((j) => j.name).sort(),
  }
}

function manifestText() {
  return JSON.stringify(manifest()) + '\n'
}

function saveIndex() {
  const clips = Object.fromEntries(Object.entries(index.clips).sort(([a], [b]) => a.localeCompare(b)))
  writeFileSync(INDEX, JSON.stringify({ config: index.config, clips }, null, 1) + '\n')
}

function prune() {
  const keep = new Set(jobs.map((j) => j.file))
  let n = 0
  for (const dir of [V_DIR, W_DIR]) {
    if (!existsSync(dir)) continue
    for (const f of readdirSync(dir)) {
      const path = join(dir, f)
      if (f.endsWith('.mp3') && !keep.has(path)) {
        rmSync(path)
        n++
      }
    }
  }
  const ids = new Set(jobs.map(idOf))
  for (const id of Object.keys(index.clips)) if (!ids.has(id)) delete index.clips[id]
  console.log(`voice: pruned ${n} unused clips`)
}

async function generate(list: Job[], key: string): Promise<string[]> {
  const tmp = join(tmpdir(), `pinyin-voice-${process.pid}`)
  mkdirSync(tmp, { recursive: true })
  const failures: string[] = []
  let next = 0
  let done = 0
  const worker = async () => {
    while (next < list.length) {
      const j = list[next++]
      try {
        const raw = join(tmp, `${j.kind}-${j.name}.raw.mp3`)
        writeFileSync(raw, await tts(j, key))
        await polish(raw, j.file)
        index.clips[idOf(j)] = { text: j.text, dict: j.dict }
      } catch (e) {
        failures.push(`${j.kind} ${j.name} ${j.text}: ${(e as Error).message}`)
      }
      if (++done % 25 === 0 || done === list.length) {
        console.log(`voice: ${done}/${list.length}`)
        saveIndex()
      }
    }
  }
  await Promise.all(Array.from({ length: CONCURRENCY }, worker))
  rmSync(tmp, { recursive: true, force: true })
  return failures
}

async function tts(j: Job, key: string): Promise<Buffer> {
  const body = {
    model: MODEL,
    text: j.text,
    voice_setting: VOICE,
    audio_setting: { sample_rate: 32000, bitrate: 128000, format: 'mp3', channel: 1 },
    subtitle_enable: false,
    output_format: 'hex',
    ...(j.dict.length ? { pronunciation_dict: { tone: j.dict } } : {}),
  }
  let last = ''
  for (let attempt = 0; attempt < 5; attempt++) {
    if (attempt) await new Promise((r) => setTimeout(r, 1500 * 2 ** attempt))
    try {
      const res = await fetch(API, {
        method: 'POST',
        headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
        signal: AbortSignal.timeout(60_000),
      })
      const json = (await res.json().catch(() => null)) as { data?: { audio?: string }; base_resp?: { status_code?: number; status_msg?: string } } | null
      const audio = json?.data?.audio
      if (res.ok && audio) return Buffer.from(audio, 'hex')
      last = `HTTP ${res.status} ${json?.base_resp?.status_code ?? ''} ${json?.base_resp?.status_msg ?? ''}`.trim()
    } catch (e) {
      last = (e as Error).message
    }
  }
  throw new Error(last)
}

/** Trim silence (keeping a little air), bring the peak to PEAK_DB, re-encode small. */
async function polish(raw: string, out: string) {
  const trim = [
    'silenceremove=start_periods=1:start_threshold=-50dB:start_silence=0.03',
    'areverse',
    'silenceremove=start_periods=1:start_threshold=-50dB:start_silence=0.08',
    'areverse',
  ].join(',')
  const probe = await run(FFMPEG, ['-hide_banner', '-nostats', '-i', raw, '-af', `${trim},volumedetect`, '-f', 'null', '-'])
  const peak = Number(/max_volume: (-?[\d.]+) dB/.exec(probe.stderr)?.[1] ?? NaN)
  if (!Number.isFinite(peak)) throw new Error('silent or unreadable audio')
  const gain = Math.max(-10, Math.min(12, PEAK_DB - peak))
  const tmp = `${out}.tmp.mp3`
  await run(FFMPEG, ['-y', '-hide_banner', '-loglevel', 'error', '-i', raw, '-af', `${trim},volume=${gain.toFixed(2)}dB`, ...ENCODE, tmp])
  renameSync(tmp, out)
}
