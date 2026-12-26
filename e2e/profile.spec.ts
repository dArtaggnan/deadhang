import { expect, test, type Page } from '@playwright/test'
import { useTemplate } from './helpers'

async function fillProfile(page: Page, values: Record<string, string>) {
  for (const [label, value] of Object.entries(values)) await page.getByLabel(label, { exact: true }).fill(value)
}
const me = { 'Yaş': '30', 'Boy (cm)': '178', 'Kilo (kg)': '78,5', 'Şınav (tekrar)': '12', 'Barfiks (tekrar)': '3', 'Squat (tekrar)': '25', 'Plank (saniye)': '40' }

test('ilk açılışta bilgiler girilir, kişiye göre program çıkar ve ilerleme görünür', async ({ page }) => {
  await page.clock.install({ time: new Date('2026-12-28T09:00:00') }) // Pazartesi
  await page.goto('')
  await page.getByRole('link', { name: 'Bilgilerimi gir' }).click()

  // Boş ve hatalı alanlar kaydedilmez
  await page.getByRole('button', { name: 'Programımı oluştur' }).click()
  await expect(page.getByText('10 ile 100 yaş arasında bir sayı yaz.')).toBeVisible()
  await fillProfile(page, { ...me, 'Boy (cm)': '1,78' })
  await page.getByRole('button', { name: 'Programımı oluştur' }).click()
  await expect(page.getByText('100 ile 250 cm arasında bir sayı yaz.')).toBeVisible()
  await fillProfile(page, me)
  await page.getByRole('button', { name: 'Barfiks barı' }).click()
  await page.getByRole('button', { name: '3 gün' }).click()
  await page.getByRole('button', { name: 'Programımı oluştur' }).click()

  await expect(page.getByRole('heading', { name: 'Bana göre program' })).toBeVisible()
  await expect(page.locator('.levels li').first()).toContainText('Şınavset başına 8 tekrar')
  await page.getByRole('button', { name: 'Bu programı kullan' }).click()
  await expect(page.locator('.week li').first()).toContainText('Tüm vücut A')
  await page.getByRole('navigation').getByRole('link', { name: 'Bugün' }).click()
  await expect(page.getByRole('button', { name: 'Başlat' })).toBeVisible()

  // Bir hafta sonra yeni ölçüm: fark ve grafik görünür
  await page.clock.setFixedTime(new Date('2027-01-04T09:00:00'))
  await page.goto('#/profil')
  await page.reload()
  await expect(page.getByText('30 yaş, 178 cm')).toBeVisible()
  await page.getByRole('button', { name: 'Şınav ilerlemesini aç' }).click()
  const sheet = page.getByRole('dialog', { name: 'Şınav' })
  await sheet.getByLabel(/en fazla/).fill('16')
  await sheet.getByRole('button', { name: 'Kaydet' }).click()
  const row = page.locator('.metrics li').filter({ hasText: 'Şınav' })
  await expect(row).toContainText('+4 tekrar')
  await expect(row).toContainText('16')
  await row.getByRole('button').click()
  await expect(sheet.getByRole('img')).toHaveAttribute('aria-label', /12 tekrar.*16 tekrar/)
  await sheet.getByRole('button', { name: '4 Oca ölçümünü sil' }).click()
  await expect(sheet.locator('.entries li')).toHaveCount(1)
  await sheet.getByRole('button', { name: 'Kapat' }).click()
  await page.getByRole('button', { name: 'Geri al' }).click()
  await expect(row).toContainText('16')

  // Düzenleme formu son değerlerle açılır; değişmeyen değer yeni ölçüm olmaz
  await page.getByRole('link', { name: 'Bilgilerimi düzenle' }).click()
  await expect(page.getByLabel('Şınav (tekrar)')).toHaveValue('16')
  await page.getByLabel('Kilo (kg)').fill('77')
  await page.getByRole('button', { name: 'Kaydet' }).click()
  await expect(page.locator('.metrics li').first()).toContainText('−1,5 kg')
  await expect(page.locator('.metrics li').filter({ hasText: 'Plank' })).toContainText('Başlangıç')
})

test('var olan programın yerine ancak onayla geçer ve geri alınır', async ({ page }) => {
  await useTemplate(page, 'Üst / alt vücut')
  await page.goto('#/profil/bilgiler')
  await fillProfile(page, { 'Yaş': '55', 'Boy (cm)': '170', 'Kilo (kg)': '70' })
  await page.getByRole('button', { name: 'Programımı oluştur' }).click()
  await expect(page.getByText('Şu anki haftanın tamamının yerine geçer.')).toBeVisible()
  await expect(page.getByText('Zıplama yok; ısınma ve dinlenme daha uzun.')).toBeVisible()
  await page.goto('#/program')
  await expect(page.locator('.week li').first()).toContainText('Üst vücut')
  await page.goto('#/profil/plan')
  await page.getByRole('button', { name: 'Bu programı kullan' }).click()
  await expect(page.locator('.week li').first()).toContainText('Tüm vücut A')
  await page.getByRole('button', { name: 'Geri al' }).click()
  await expect(page.locator('.week li').first()).toContainText('Üst vücut')
})

test('yakınlaştırma kapalı, kaydırma açık', async ({ page }) => {
  await page.goto('#/hareketler')
  await expect(page.locator('meta[name=viewport]')).toHaveAttribute('content', /maximum-scale=1, user-scalable=no/)
  expect(await page.evaluate(() => getComputedStyle(document.documentElement).touchAction)).toMatch(/pan/)
  expect(await page.evaluate(() => !document.body.dispatchEvent(new Event('gesturestart', { bubbles: true, cancelable: true })))).toBe(true)
  await page.locator('.moves li').last().scrollIntoViewIfNeeded()
  expect(await page.evaluate(() => window.scrollY)).toBeGreaterThan(500)
})

for (const colorScheme of ['light', 'dark'] as const) {
  test(`profil görüntüleri ${colorScheme}`, async ({ page }, info) => {
    await page.emulateMedia({ colorScheme, reducedMotion: 'reduce' })
    const shot = (name: string) => page.screenshot({ path: `e2e/shots/p-${name}-${colorScheme}-${info.project.name}.png`, fullPage: name !== 'pencere' })
    await page.goto('')
    await page.getByText('Önce seni tanıyalım').waitFor()
    await shot('ilk')
    await page.goto('#/profil/bilgiler')
    await fillProfile(page, me)
    await page.getByRole('button', { name: 'Barfiks barı' }).click()
    await shot('form')
    await page.getByRole('button', { name: 'Programımı oluştur' }).click()
    await page.getByText('Başlangıç noktan').waitFor()
    await shot('plan')
    // Grafik için geçmiş ölçümler
    await page.evaluate(async () => {
      const db = await new Promise<IDBDatabase>((ok) => { const r = indexedDB.open('deadhang'); r.onsuccess = () => ok(r.result) })
      const store = db.transaction('measurements', 'readwrite').objectStore('measurements')
      const rows: [string, string, number][] = [['2026-10-01', 'sinav', 6], ['2026-10-20', 'sinav', 8], ['2026-11-12', 'sinav', 9], ['2026-10-01', 'weight', 81], ['2026-11-15', 'weight', 79.4]]
      for (const [day, metric, value] of rows) store.put({ id: `${day}:${metric}`, day, metric, value })
      await new Promise((ok) => { store.transaction.oncomplete = ok })
      db.close()
    })
    await page.goto('#/profil')
    await page.reload()
    await page.getByRole('button', { name: 'Şınav ilerlemesini aç' }).waitFor()
    await shot('profil')
    await page.getByRole('button', { name: 'Şınav ilerlemesini aç' }).click()
    await shot('pencere')
  })
}
