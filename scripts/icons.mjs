// scripts/icon.svg dosyasından PNG ikonları üretir.
import { copyFile, readFile } from 'node:fs/promises'
import { chromium } from '@playwright/test'

const svg = await readFile('scripts/icon.svg', 'utf8')
const browser = await chromium.launch()
const page = await browser.newPage()
const files = { 'icon-192': 192, 'icon-512': 512, 'icon-maskable-512': 512, 'apple-touch-icon': 180 }
for (const [name, size] of Object.entries(files)) {
  await page.setViewportSize({ width: size, height: size })
  await page.setContent(`<style>*{margin:0}svg{display:block;width:${size}px;height:${size}px}</style>${svg}`)
  await page.screenshot({ path: `public/${name}.png` })
}
await browser.close()
await copyFile('scripts/icon.svg', 'public/favicon.svg')
