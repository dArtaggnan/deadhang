import { test } from '@playwright/test'
import { addGoal } from './helpers'

// Gözle kontrol için ekran görüntüleri: e2e/shots
for (const colorScheme of ['light', 'dark'] as const) {
  test(`ekran görüntüleri ${colorScheme}`, async ({ page }) => {
    await page.emulateMedia({ colorScheme, reducedMotion: 'reduce' })
    const shot = (name: string, fullPage = false) => page.screenshot({ path: `e2e/shots/${name}-${colorScheme}.png`, fullPage })
    await page.goto('')
    await page.getByText('Önce seni tanıyalım').waitFor()
    await shot('0-bos')
    for (const p of ['Su', 'Yürüyüş (adım)', 'Uyku', 'Şınav']) await addGoal(page, p)
    await addGoal(page, 'Kalori', '2400')
    for (const b of ['Su +500 ml', 'Su +250 ml', 'Yürüyüş +2.500 adım', 'Uyku +7 saat', 'Uyku +0,5 saat', 'Uyku +0,5 saat', 'Şınav +10 tekrar'])
      await page.getByRole('button', { name: b }).click()
    await page.evaluate(() => window.scrollTo(0, 0))
    await shot('1-bugun')
    await page.getByRole('button', { name: 'Su için başka miktar' }).click()
    await shot('2-miktar')
    await page.getByRole('link', { name: 'Hedefi düzenle' }).click()
    await page.getByLabel('Ad').waitFor()
    await shot('3-form')
    await page.goto('#/ayarlar')
    await page.getByRole('heading', { name: 'Tema' }).waitFor()
    await shot('4-ayarlar')
    await page.goto('#/hareketler')
    await page.locator('.moves li').first().waitFor()
    await shot('5-hareketler')
    await page.goto('#/hareketler/sinav')
    await page.getByText('Yapılışı').waitFor()
    await shot('6-hareket', true)
    await page.setViewportSize({ width: 1180, height: 800 })
    await shot('7-hareket-genis')
    await page.goto('#/')
    await page.getByRole('heading', { name: 'Hedefler' }).waitFor()
    await shot('8-bugun-genis')
  })
}
