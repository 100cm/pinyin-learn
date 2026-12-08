/**
 * Copies the Fluent Emoji 3D pictures (MIT, © Microsoft) for every emoji the
 * source code uses into public/pic/<codepoints>.webp, and removes unused ones.
 *
 *   npm run pics            copy + prune, list anything missing
 *   npm run pics -- --check exit 1 when a picture is missing (CI)
 *
 * Emoji characters stay in the data files as keys; the UI renders them with
 * <Pic e="🍎" /> so every device shows the same artwork.
 */
import { copyFileSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { EMOJI_RE, picName } from '../src/lib/pic'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const assets = join(root, 'node_modules/@lobehub/fluent-emoji-3d/assets')
const out = join(root, 'public/pic')
const check = process.argv.includes('--check')

function walk(dir: string): string[] {
  return readdirSync(dir).flatMap((f) => {
    const p = join(dir, f)
    return statSync(p).isDirectory() ? walk(p) : /\.(tsx?|css)$/.test(f) ? [p] : []
  })
}

const cps = (s: string) => [...s].map((c) => c.codePointAt(0)!.toString(16))

/** Lobehub file names keep FE0F where the emoji-test sequence has it. */
function source(e: string): string | null {
  const seq = cps(e)
  const bare = seq.filter((c) => c !== 'fe0f')
  const tries = [seq, bare, [bare[0], 'fe0f', ...bare.slice(1)], bare.flatMap((c) => (c === '200d' ? [c] : [c, 'fe0f']))]
  for (const t of tries) {
    const f = join(assets, `${t.join('-')}.webp`)
    if (existsSync(f)) return f
  }
  return null
}

if (!existsSync(assets)) {
  console.error('Missing @lobehub/fluent-emoji-3d – run npm install first.')
  process.exit(1)
}

const used = new Map<string, string[]>()
for (const file of walk(join(root, 'src'))) {
  const text = readFileSync(file, 'utf8')
  for (const m of text.matchAll(EMOJI_RE)) {
    const name = picName(m[0])
    const list = used.get(name) ?? []
    if (!list.length) used.set(name, list)
    list.push(`${file.slice(root.length + 1)} ${m[0]}`)
  }
}

mkdirSync(out, { recursive: true })
const missing: string[] = []
let copied = 0
for (const [name, where] of used) {
  const e = where[0].split(' ').pop()!
  const src = source(e)
  if (!src) {
    missing.push(`${e}  ${name}  (${where[0].split(' ')[0]}${where.length > 1 ? ` +${where.length - 1}` : ''})`)
    continue
  }
  const dst = join(out, `${name}.webp`)
  if (!existsSync(dst) || statSync(dst).size !== statSync(src).size) {
    if (check) missing.push(`${e}  ${name}  (not copied yet)`)
    else {
      copyFileSync(src, dst)
      copied++
    }
  }
}
let pruned = 0
for (const f of readdirSync(out)) {
  if (!f.endsWith('.webp') || used.has(f.slice(0, -5))) continue
  if (check) missing.push(`stale ${f}`)
  else {
    rmSync(join(out, f))
    pruned++
  }
}

console.log(`${used.size} pictures used, ${copied} copied, ${pruned} removed.`)
if (missing.length) {
  console.log(`No Fluent 3D picture for:\n  ${missing.join('\n  ')}`)
  if (check) process.exit(1)
}
