// Her hareketin başlangıç, orta ve bitiş pozunu tek görüntüde toplar: e2e/shots/pozlar-*.png
// Önce derlenmiş site 4173'te çalışmalı (npm run preview -- --port 4173).
import { webkit } from '@playwright/test'
const only = process.argv[2] // ör. sinav: tek hareketi büyük göster
const browser = await webkit.launch()
await Promise.all(['light', 'dark'].map(async (colorScheme) => {
  const page = await browser.newPage({ viewport: { width: 1000, height: 900 }, deviceScaleFactor: only ? 2 : 1.4, colorScheme })
  await page.goto('http://localhost:4173/deadhang/#/onizleme/pozlar')
  await page.locator('figure').first().waitFor()
  if (only) await page.addStyleTag({ content: `figure:not([data-testid^="${only}"]){display:none}` })
  await page.addStyleTag({ content: '.preview-grid{grid-template-columns:repeat(3,1fr)!important}.tabs{display:none!important}' })
  await page.screenshot({ path: `e2e/shots/pozlar-${colorScheme}.png`, fullPage: true })
}))
await browser.close()
