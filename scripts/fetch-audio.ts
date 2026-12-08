/**
 * Downloads the human pinyin recordings used by the game from the
 * audio-cmn project (CC BY-SA) and writes src/data/audioManifest.json.
 *
 *   npm run fetch-audio
 *
 * Re-running only downloads missing files.
 */
import { existsSync, mkdirSync, readFileSync, statSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { VOCAB } from '../src/data/vocab'

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..')
const RAW = 'https://raw.githubusercontent.com/hugolpz/audio-cmn/master'
const TREE_URL = 'https://api.github.com/repos/hugolpz/audio-cmn/git/trees/master?recursive=1'
const CACHE = join(ROOT, 'scripts', '.cache')
const OUT_S = join(ROOT, 'public', 'audio', 's')
const OUT_W = join(ROOT, 'public', 'audio', 'w')

async function loadTree(): Promise<string[]> {
  const cached = join(CACHE, 'tree.json')
  if (!existsSync(cached)) {
    mkdirSync(CACHE, { recursive: true })
    console.log('Fetching file list…')
    const res = await fetch(TREE_URL, { headers: { 'User-Agent': 'pinyin-metro' } })
    if (!res.ok) throw new Error(`tree: HTTP ${res.status}`)
    writeFileSync(cached, await res.text())
  }
  const tree = JSON.parse(readFileSync(cached, 'utf8')) as { tree: { path: string }[] }
  return tree.tree.map((t) => t.path)
}

async function download(url: string, dest: string): Promise<boolean> {
  if (existsSync(dest) && statSync(dest).size > 500) return true
  for (let attempt = 0; attempt < 4; attempt++) {
    try {
      const res = await fetch(url)
      if (res.status === 404) return false
      if (!res.ok) throw new Error(`HTTP ${res.status}`)
      writeFileSync(dest, Buffer.from(await res.arrayBuffer()))
      return true
    } catch (e) {
      if (attempt === 3) throw new Error(`${url}: ${(e as Error).message}`)
      await new Promise((r) => setTimeout(r, 500 * (attempt + 1)))
    }
  }
  return false
}

async function pool<T>(items: T[], size: number, fn: (item: T) => Promise<void>) {
  let i = 0
  let done = 0
  const worker = async () => {
    while (i < items.length) {
      const item = items[i++]
      await fn(item)
      done++
      if (done % 200 === 0) console.log(`  ${done}/${items.length}`)
    }
  }
  await Promise.all(Array.from({ length: size }, worker))
}

/** audio-cmn spells j/q/x/y + ü inconsistently (jv4 next to ju2). */
function normaliseId(id: string): string {
  return id.replace(/^([jqxy])v/, '$1u')
}

async function main() {
  mkdirSync(OUT_S, { recursive: true })
  mkdirSync(OUT_W, { recursive: true })
  const paths = await loadTree()

  const syllables = new Map<string, string>()
  for (const p of paths) {
    const m = /^64k\/syllabs\/cmn-([a-z]+[1-5])\.mp3$/.exec(p)
    if (m) syllables.set(normaliseId(m[1]), p)
  }
  console.log(`Downloading ${syllables.size} syllables…`)
  const gotS: string[] = []
  await pool([...syllables], 12, async ([id, p]) => {
    if (await download(`${RAW}/${p}`, join(OUT_S, `${id}.mp3`))) gotS.push(id)
  })

  const hsk = new Set(
    paths.flatMap((p) => {
      const m = /^64k\/hsk\/cmn-(.+)\.mp3$/.exec(p)
      return m ? [m[1]] : []
    }),
  )
  const words = VOCAB.filter((w) => w.syllables.length > 1 && hsk.has(w.hanzi))
  console.log(`Downloading ${words.length} word recordings…`)
  const gotW: string[] = []
  await pool(words, 12, async (w) => {
    const url = `${RAW}/64k/hsk/cmn-${encodeURIComponent(w.hanzi)}.mp3`
    if (await download(url, join(OUT_W, `${w.id}.mp3`))) gotW.push(w.id)
  })

  const manifest = { syllables: gotS.sort(), words: gotW.sort() }
  writeFileSync(join(ROOT, 'src', 'data', 'audioManifest.json'), JSON.stringify(manifest) + '\n')
  writeFileSync(
    join(ROOT, 'public', 'audio', 'LICENSE.txt'),
    [
      'Pinyin recordings in this folder come from the audio-cmn project',
      'https://github.com/hugolpz/audio-cmn',
      '',
      '  s/  syllables recorded by Chen Wang',
      '  w/  words recorded by Yue Tan (Shtooka project)',
      '  Collection curated by Hugo Lopez.',
      '',
      'License: Creative Commons Attribution-ShareAlike (CC BY-SA)',
      'https://creativecommons.org/licenses/by-sa/4.0/',
      'Files were renamed to ASCII ids; audio content is unchanged, except in s-edit/,',
      "which holds edited copies of Chen Wang's recordings (same licence):",
      '  o1-o4   Her o1-o4 slide from o towards u, so the steady o of her guo1 was',
      '          given the pitch, length and loudness of her a1-a4 with PSOLA',
      '          (scripts/remake-o.py).',
      '  others  In 72 syllables the puff of air after p t k q c ch is too short',
      '          (chi1 sounds like zhi1), and 4 have one that g j zh should not have',
      '          (jiu4 sounds like qiu4). Their consonant was replaced with the one',
      '          she says clearly in another tone of the same syllable, or one that',
      '          starts the same way (scripts/fix-aspiration.py).',
      '',
      'v/ and vw/ (narration and spoken words) are not from audio-cmn: they were',
      'generated for this project with MiniMax speech synthesis (scripts/gen-voice.ts).',
      '',
    ].join('\n'),
  )
  const missing = VOCAB.filter((w) => w.syllables.length > 1 && !gotW.includes(w.id)).map((w) => w.hanzi)
  console.log(`Done: ${gotS.length} syllables, ${gotW.length} words.`)
  console.log(`Words built from syllables at runtime (${missing.length}): ${missing.join(' ')}`)
}

main().catch((e) => {
  console.error(e)
  process.exit(1)
})
