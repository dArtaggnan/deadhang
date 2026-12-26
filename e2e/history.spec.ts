import { expect, test, type Page } from '@playwright/test'
import { addGoal } from './helpers'

const tap = async (page: Page, name: string | RegExp) => {
  await page.clock.runFor(700) // çift dokunma koruması
  await page.getByRole('button', { name }).click()
}
const at = async (page: Page, time: string) => {
  await page.clock.setSystemTime(new Date(time))
  await page.goto('#/')
  await page.reload()
}

/** Pazartesiye ısınmasız, 2 set şınav. */
async function plan(page: Page) {
  await page.goto('#/program/0')
  await page.getByRole('button', { name: 'Boş antrenman' }).click()
  await page.getByLabel('Ad').fill('Deneme')
  for (let i = 0; i < 3; i++) await page.getByRole('button', { name: 'Isınma: azalt' }).click()
  await page.getByRole('button', { name: 'Hareket ekle' }).click()
  await page.getByRole('dialog').getByRole('button', { name: /^Şınav/ }).click()
  await page.locator('.plan-editor .pick button').filter({ hasText: 'Şınav' }).click()
  await page.getByRole('dialog').getByRole('button', { name: 'Set: azalt' }).click()
}
async function train(page: Page, rating: string) {
  await page.goto('#/')
  await tap(page, /Başlat/)
  await tap(page, 'Seti bitir')
  await tap(page, 'Dinlenmeyi atla')
  await tap(page, 'Seti bitir')
  await expect(page.getByRole('heading', { name: 'Antrenman bitti' })).toBeVisible()
  await expect(page.getByText('Bir adım ileri')).toHaveCount(0) // değerlendirmeden önce öneri yok
  await page.getByRole('button', { name: rating, exact: true }).click()
}

test('iki antrenman sonra öneri çıkar; "zor" denirse çıkmaz; onaylanınca program değişir ve geri alınır', async ({ page }) => {
  await page.clock.install({ time: new Date('2026-12-28T18:00:00+03:00') }) // Pazartesi
  await plan(page)
  await train(page, 'Tam')
  await expect(page.getByText('Bir adım ileri')).toHaveCount(0)
  await page.getByRole('button', { name: 'Tamam' }).click()

  await at(page, '2027-01-04T18:00:00+03:00')
  await train(page, 'Zor')
  await expect(page.getByRole('button', { name: 'Zor', exact: true })).toHaveAttribute('aria-pressed', 'true')
  await expect(page.getByText('Bir adım ileri')).toHaveCount(0)
  await page.getByRole('button', { name: 'Kolay', exact: true }).click()
  const card = page.getByRole('region', { name: 'İlerleme önerileri' })
  await expect(card).toContainText('Şınav, 10 tekrar')

  // Şimdi değil, geri al; Program ekranından onayla
  await card.getByRole('button', { name: 'Şınav: şimdi değil' }).click()
  await expect(card).toHaveCount(0)
  await page.getByRole('button', { name: 'Geri al' }).click()
  await expect(card).toBeVisible()
  await page.goto('#/program')
  await card.getByRole('button', { name: /1 hareket için öneri var/ }).click()
  await card.getByRole('button', { name: 'Şınav: 12 tekrar yap' }).click()
  await expect(card).toHaveCount(0)
  await page.getByRole('link', { name: /^Pazartesi/ }).click()
  await expect(page.locator('.plan-editor .pick')).toContainText('2 × 12 tekrar')
  await page.goto('#/program')
  await expect(card).toHaveCount(0)
})

test('geçmiş: takvim, gün ayrıntısı, haftalık oran, hareket grafiği ve rekor', async ({ page }) => {
  await page.clock.install({ time: new Date('2026-12-28T18:00:00+03:00') })
  await page.goto('')
  const tab = page.getByRole('navigation').getByRole('link', { name: 'Geçmiş' })
  await tab.click()
  await expect(page.getByText('Burası kayıtlarınla dolacak')).toBeVisible()

  await addGoal(page, 'Su', '250')
  await page.getByRole('button', { name: 'Su +250 ml' }).click()
  await plan(page)
  await train(page, 'Tam')
  await page.getByRole('button', { name: 'Tamam' }).click()
  await at(page, '2027-01-04T18:00:00+03:00')
  await page.goto('#/')
  await tap(page, /Başlat/)
  await tap(page, 'Seti bitir')
  for (let i = 0; i < 3; i++) await page.getByRole('button', { name: /Yaptığın: Şınav: artır/ }).click()
  await page.getByRole('button', { name: 'Oturumdan çık' }).click()
  await page.getByRole('button', { name: 'Burada bitir' }).click()
  await page.getByRole('button', { name: 'Tamam' }).click()

  await tab.click()
  await expect(page.getByRole('heading', { name: 'Ocak 2027' })).toBeVisible()
  await expect(page.getByRole('button', { name: /^4 Ocak Pazartesi: tamam/ })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Sonraki ay' })).toBeDisabled()
  await page.getByRole('button', { name: 'Önceki ay' }).click()
  await expect(page.getByRole('heading', { name: 'Aralık 2026' })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Önceki ay' })).toBeDisabled()
  await expect(page.getByRole('button', { name: /^29 Aralık Salı: dinlenme/ })).toBeVisible()
  await page.getByRole('button', { name: /^28 Aralık Pazartesi: tamam/ }).click()
  const sheet = page.getByRole('dialog')
  await expect(sheet).toContainText('Şınav: 10, 10 tekrar')
  await expect(sheet).toContainText('250 / 250 ml')
  await sheet.getByRole('button', { name: 'Kapat' }).click()

  // Geçen hafta 7 su günü ve 1 antrenmandan 2'si; bu haftanın bugünkü eksiği sayılmaz
  await expect(page.locator('.weeks figcaption')).toContainText('%100Bu hafta, 1 / 1 tamam')
  await page.getByRole('button', { name: /^28 Ara.* haftası/ }).click()
  await expect(page.locator('.weeks figcaption')).toContainText('%252')
  await expect(page.locator('.weeks figcaption')).toContainText('2 / 8 tamam')

  await page.getByRole('button', { name: 'Şınav geçmişini aç' }).click()
  await expect(sheet.getByRole('img')).toHaveAttribute('aria-label', /10 tekrar.*13 tekrar/)
  await expect(sheet).toContainText('Rekor: 13 tekrar')
  await sheet.getByRole('link', { name: 'Harekete git' }).click()
  await page.getByRole('link', { name: 'Geri' }).click()
  await expect(page.getByRole('heading', { name: 'Geçmiş' })).toBeVisible()
})
