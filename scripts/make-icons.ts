/**
 * Renders the app icons (PWA + Apple touch icon) from an inline SVG.
 * Run with: npx tsx scripts/make-icons.ts
 */
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { chromium } from 'playwright'

const root = resolve(import.meta.dirname, '..')
const font = (sub: string) => readFileSync(resolve(root, `node_modules/@fontsource/andika/files/andika-${sub}-700-normal.woff2`)).toString('base64')

function svg({ rounded, scale }: { rounded: boolean; scale: number }) {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" width="100%" height="100%">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#ff3a4e"/>
      <stop offset="1" stop-color="#d0001f"/>
    </linearGradient>
  </defs>
  <rect width="512" height="512" rx="${rounded ? 112 : 0}" fill="url(#bg)"/>
  <g transform="translate(256 268) scale(${scale}) translate(-256 -268)">
    <path d="M182 382 L140 446 M330 382 L372 446" stroke="#fff" stroke-width="30" stroke-linecap="round"/>
    <rect x="112" y="90" width="288" height="296" rx="70" fill="#fff"/>
    <rect x="146" y="128" width="220" height="132" rx="30" fill="#4fc3f7"/>
    <text x="256" y="236" font-family="Andika" font-size="124" font-weight="700" fill="#fff" text-anchor="middle">ā</text>
    <rect x="112" y="282" width="288" height="16" fill="#e4002b" opacity="0.16"/>
    <circle cx="178" cy="336" r="24" fill="#ffc107"/>
    <circle cx="334" cy="336" r="24" fill="#ffc107"/>
  </g>
</svg>`
}

const ICONS = [
  { file: 'icon-192.png', size: 192, rounded: true, scale: 1 },
  { file: 'icon-512.png', size: 512, rounded: true, scale: 1 },
  // Maskable icons must be full-bleed with the artwork inside the central safe zone.
  { file: 'icon-maskable-512.png', size: 512, rounded: false, scale: 0.72 },
  // iOS rounds the corners itself.
  { file: 'apple-touch-icon.png', size: 180, rounded: false, scale: 0.86 },
]

const browser = await chromium.launch()
const page = await browser.newPage()
for (const icon of ICONS) {
  await page.setViewportSize({ width: icon.size, height: icon.size })
  await page.setContent(`<!doctype html><html><head><style>
    @font-face { font-family: Andika; font-weight: 700; src: url(data:font/woff2;base64,${font('latin')}) format('woff2'); unicode-range: U+0000-00FF; }
    @font-face { font-family: Andika; font-weight: 700; src: url(data:font/woff2;base64,${font('latin-ext')}) format('woff2'); unicode-range: U+0100-024F; }
    html, body { margin: 0; background: transparent; }
    svg { display: block; width: 100vw; height: 100vh; }
  </style></head><body>${svg(icon)}</body></html>`)
  await page.evaluate(async () => {
    await document.fonts.load('700 100px Andika', 'ā')
    await document.fonts.ready
  })
  await page.screenshot({ path: resolve(root, 'public', icon.file), omitBackground: true })
  console.log('wrote', icon.file)
}
await browser.close()
