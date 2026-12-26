import { expect, test, type Page } from '@playwright/test'

const title = (page: Page, name: string) => page.getByRole('heading', { level: 1, name, exact: true })
const back = (page: Page) => page.getByRole('link', { name: 'Geri' }).click()

test('art arda hedef eklerken geri dönünce ekleme sayfası yeniden açılmaz', async ({ page }) => {
  await page.goto('')
  await page.goto('#/hedefler')
  // Üç türe girip vazgeç, sonra iki hedef ekle
  for (const name of ['Su', 'Uyku', 'Kalori']) {
    await page.getByRole('link', { name: 'Hedef ekle' }).click()
    await page.getByRole('link', { name, exact: true }).click()
    await expect(title(page, 'Yeni hedef')).toBeVisible()
    await expect(page.getByLabel('Günlük hedef')).toBeVisible()
    await back(page)
    await expect(title(page, 'Hedefler')).toBeVisible()
  }
  for (const name of ['Su', 'Uyku']) {
    await page.getByRole('link', { name: 'Hedef ekle' }).click()
    await page.getByRole('link', { name, exact: true }).click()
    await page.getByRole('button', { name: 'Kaydet' }).click()
    await expect(title(page, 'Hedefler')).toBeVisible()
    await expect(page.locator('.link-list li').filter({ hasText: name })).toBeVisible()
  }
  // Tek geri, doğrudan Bugün
  await back(page)
  await expect(page.locator('.goals > li')).toHaveCount(2)
})

test('kenardan kaydırarak geri dönüş kapanmış formu açmaz', async ({ page }) => {
  await page.goto('')
  await page.goto('#/hedefler')
  await page.getByRole('link', { name: 'Hedef ekle' }).click()
  await page.getByRole('link', { name: 'Su', exact: true }).click()
  await page.getByRole('button', { name: 'Kaydet' }).click()
  await expect(title(page, 'Hedefler')).toBeVisible()
  await page.goBack()
  await expect(page.locator('.goals > li')).toHaveCount(1)
})

test('hedef düzenleme, açıldığı ekrana döner; yenileme geri dönüşü bozmaz', async ({ page }) => {
  await page.goto('')
  await page.goto('#/hedefler/yeni/water')
  await page.getByRole('button', { name: 'Kaydet' }).click()
  await expect(title(page, 'Hedefler')).toBeVisible()
  await page.goto('#/')
  await page.getByRole('button', { name: 'Su kayıtlarını aç' }).click()
  await page.getByRole('link', { name: 'Hedefi düzenle' }).click()
  await page.getByLabel('Günlük hedef').fill('2500')
  await page.getByRole('button', { name: 'Kaydet' }).click()
  await expect(page.locator('.goals > li')).toContainText('2.500')
  await page.goto('#/hareketler')
  await page.locator('.moves li a').first().click()
  await page.reload()
  await page.locator('.alternatives a').first().click()
  await back(page)
  await expect(title(page, 'Hareketler')).toBeVisible()
})

// iPhone'un açılışta ekranı durum çubuğu kadar kısa sayması taklit edilir
test('ana ekrandan açılışta ekran kısa sayılırsa gövde gerçek boya tamamlanır', async ({ page }) => {
  const short = page.viewportSize()!
  await page.addInitScript(({ width, height }) => {
    Object.defineProperty(navigator, 'standalone', { value: true })
    Object.defineProperty(navigator, 'maxTouchPoints', { value: 5 })
    Object.defineProperty(screen, 'width', { value: width })
    Object.defineProperty(screen, 'height', { value: height + 59 })
  }, short)
  await page.goto('')
  await page.getByText('Önce seni tanıyalım').waitFor()
  expect(await page.evaluate(() => document.documentElement.scrollHeight)).toBeGreaterThanOrEqual(short.height + 59)
  // Doğru boy gelince fazladan kaydırma kalmaz
  await page.setViewportSize({ width: short.width, height: short.height + 59 })
  await expect.poll(() => page.evaluate(() => document.documentElement.scrollHeight - innerHeight)).toBe(0)
  await expect(page.getByRole('navigation')).toBeVisible()
})
