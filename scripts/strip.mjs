// Bir hareketin turunu eşit aralıklı karelere böler, tek görüntüde yan yana dizer.
// node scripts/strip.mjs [hareket ...]   -> e2e/shots/serit-<hareket>.png  (sunucu gerekmez)
import { webkit } from '@playwright/test'
import { createServer } from 'vite'
import { mkdirSync } from 'node:fs'

const COLS = Number(process.env.COLS ?? 6), N = Number(process.env.N ?? 18)
mkdirSync('e2e/shots', { recursive: true })
const vite = await createServer({ server: { port: 0, middlewareMode: false }, logLevel: 'error', plugins: [] })
const { EXERCISES } = await vite.ssrLoadModule('/src/data/exercises.ts')
const { groupsAt, propRects, viewBoxOf } = await vite.ssrLoadModule('/src/skeleton/Figure.tsx')
const { durationOf } = await vite.ssrLoadModule('/src/skeleton/motion.ts')
const { readFileSync } = await import('node:fs')
const css = readFileSync('src/styles/figure.css', 'utf8')
const only = process.argv.slice(2)
const browser = await webkit.launch()
await Promise.all(EXERCISES.filter((e) => !only.length || only.includes(e.id)).map(async (e) => {
  const m = e.motion, T = durationOf(m), b = viewBoxOf(m)
  const tone = (k) => (k && e.primary.includes(k) ? ' primary' : k && e.secondary.includes(k) ? ' secondary' : '')
  const svg = (t) => `<div class="stage"><svg class="figure" viewBox="${b.x} ${b.y} ${b.w} ${b.h}">` +
    propRects(m).map((r) => `<rect class="${r.className}" x="${r.x}" y="${r.y}" width="${r.width}" height="${r.height}"/>`).join('') +
    groupsAt(m, t).map((g) => `<g class="${g.far ? 'far' : ''}"><path class="edge" d="${g.shapes.filter((s) => s.tone !== 'belly').map((s) => s.d).join('')}"/>${g.shapes.map((s) => `<path class="${s.tone + tone(s.muscle)}" d="${s.d}"/>`).join('')}</g>`).join('') +
    (m.ground ? `<rect class="prop-ground" x="${b.x}" y="0" width="${b.w}" height="3"/>` : '') + `</svg><small>${t.toFixed(2)}</small></div>`
  const page = await browser.newPage({ viewport: { width: 1560, height: 600 } })
  await page.setContent(`<style>${css} body{margin:0;display:grid;grid-template-columns:repeat(${COLS},1fr);gap:4px;font:12px sans-serif} .stage{border-radius:0;position:relative} small{position:absolute;left:4px;top:2px}</style>` +
    Array.from({ length: N }, (_, i) => svg((T * i) / N)).join(''))
  await page.screenshot({ path: `e2e/shots/serit-${e.id}.png`, fullPage: true })
}))
await browser.close(); await vite.close()
