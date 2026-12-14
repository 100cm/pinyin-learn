/**
 * Downloads the human word recordings used by the game from the audio-cmn
 * project (CC BY-SA) and updates the word list in src/data/audioManifest.json.
 * (Syllables are made by scripts/gen-syllables.py.)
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

async function main() {
  mkdirSync(OUT_W, { recursive: true })
  const paths = await loadTree()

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

  const manifestPath = join(ROOT, 'src', 'data', 'audioManifest.json')
  const manifest = JSON.parse(readFileSync(manifestPath, 'utf8')) as { syllables: string[]; words: string[] }
  manifest.words = gotW.sort()
  writeFileSync(manifestPath, JSON.stringify(manifest) + '\n')
  writeFileSync(
    join(ROOT, 'public', 'audio', 'LICENSE.txt'),
    [
      'w/  Word recordings from the audio-cmn project',
      '    https://github.com/hugolpz/audio-cmn',
      '    Recorded by Yue Tan (Shtooka project), collection curated by Hugo Lopez.',
      '    License: Creative Commons Attribution-ShareAlike (CC BY-SA)',
      '    https://creativecommons.org/licenses/by-sa/4.0/',
      '    Files were renamed to ASCII ids; audio content is unchanged.',
      '',
      'py/ (syllables), v/ and vw/ (narration and spoken words) are not from',
      'audio-cmn: they were generated for this project with MiniMax speech',
      'synthesis (scripts/gen-syllables.py, scripts/gen-voice.ts).',
      '',
    ].join('\n'),
  )
  const missing = VOCAB.filter((w) => w.syllables.length > 1 && !gotW.includes(w.id)).map((w) => w.hanzi)
  console.log(`Done: ${gotW.length} words.`)
  console.log(`Words built from syllables at runtime (${missing.length}): ${missing.join(' ')}`)
}

main().catch((e) => {
  console.error(e)
  process.exit(1)
})
