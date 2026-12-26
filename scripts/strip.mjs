// Bir hareketin turunu eşit aralıklı karelere böler, tek görüntüde yan yana dizer.
// node scripts/strip.mjs [hareket ...]   -> e2e/shots/serit-<hareket>.png  (sunucu gerekmez)
import { webkit } from '@playwright/test'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { createServer } from 'vite'
import { mkdirSync } from 'node:fs'
import './frames.mjs' // çerçeveler güncel olsun

const COLS = Number(process.env.COLS ?? 6), N = Number(process.env.N ?? 18)
const FROM = Number(process.env.FROM ?? 0), TO = Number(process.env.TO ?? 0) // saniye; bir anı yakından görmek için
mkdirSync('e2e/shots', { recursive: true })
const vite = await createServer({ server: { port: 0, middlewareMode: false }, logLevel: 'error', plugins: [] })
const { EXERCISES } = await vite.ssrLoadModule('/src/data/exercises.ts')
const { Figure } = await vite.ssrLoadModule('/src/skeleton/Figure.tsx')
const { durationOf } = await vite.ssrLoadModule('/src/skeleton/motion.ts')
const { readFileSync } = await import('node:fs')
const css = readFileSync('src/styles/figure.css', 'utf8')
const only = process.argv.slice(2)
const browser = await webkit.launch()
await Promise.all(EXERCISES.filter((e) => !only.length || only.includes(e.id)).map(async (e) => {
  const m = e.motion, T = durationOf(m)
  const svg = (t) => `<div class="stage">${renderToStaticMarkup(createElement(Figure, { motion: m, primary: e.primary, secondary: e.secondary, label: '', at: t }))}<small>${t.toFixed(2)}</small></div>`
  const page = await browser.newPage({ viewport: { width: 1560, height: 600 } })
  await page.setContent(`<style>${css} body{margin:0;display:grid;grid-template-columns:repeat(${COLS},1fr);gap:4px;font:12px sans-serif} .stage{border-radius:0;position:relative} small{position:absolute;left:4px;top:2px}</style>` +
    Array.from({ length: N }, (_, i) => svg(FROM + ((TO || T) - FROM) * i / N)).join(''))
  await page.screenshot({ path: `e2e/shots/serit-${e.id}.png`, fullPage: true })
}))
await browser.close(); await vite.close()
