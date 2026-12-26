import { test } from '@playwright/test'
import { addGoal, useTemplate } from './helpers'

// Gözle kontrol için seri, arama ve yeni hareket ekranları: e2e/shots
for (const colorScheme of ['light', 'dark'] as const) {
  test(`seri ve kütüphane görüntüleri ${colorScheme}`, async ({ page }) => {
    await page.emulateMedia({ colorScheme, reducedMotion: 'reduce' })
    await page.clock.install({ time: new Date('2026-12-21T10:00:00+03:00') })
    const shot = (name: string) => page.screenshot({ path: `e2e/shots/h-${name}-${colorScheme}.png` })
    await addGoal(page, 'Su')
    await useTemplate(page, 'Tüm vücut, başlangıç')
    for (const day of [21, 22, 23, 25, 26]) {
      await page.clock.setSystemTime(new Date(`2026-12-${day}T10:00:00+03:00`))
      await page.goto('#/')
      await page.reload()
      if (day < 26) for (let i = 0; i < 4; i++) await page.getByRole('button', { name: 'Su +500 ml' }).click()
    }
    await page.clock.runFor(7000)
    await shot('seri')
    await page.setViewportSize({ width: 320, height: 568 })
    await shot('seri-kucuk')
    await page.setViewportSize({ width: 390, height: 664 })
    await page.goto('#/hareketler')
    await page.getByLabel('Kategori').selectOption({ label: 'İtiş' })
    await shot('arama')
    await page.goto('#/hareketler/archer-sinav')
    await page.locator('.figure').waitFor()
    await shot('archer')
    await page.goto('#/program/0')
    await page.getByRole('button', { name: 'Hareket ekle' }).click()
    await page.getByLabel('Hareket ara').waitFor()
    await shot('secici')
  })
}
