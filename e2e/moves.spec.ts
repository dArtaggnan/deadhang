import { expect, test, type Locator } from '@playwright/test'

/** Figürün o anki çizimi; hareket edip etmediğini anlamak için. */
const drawing = (figure: Locator) =>
  figure.evaluate((svg) => [...svg.querySelectorAll('path')].map((p) => p.getAttribute('d')).join())

test('hareket listesi, ayrıntı, durdurma ve yavaşlatma', async ({ page }) => {
  await page.goto('')
  await page.getByRole('navigation').getByRole('link', { name: 'Hareketler' }).click()
  await expect(page.locator('.moves li')).toHaveCount(60)
  await page.getByRole('link', { name: /Şınav/ }).click()
  await expect(page.getByText('Push-up')).toBeVisible()
  await expect(page.getByText('Göğüs, Arka kol')).toBeVisible()

  const figure = page.getByRole('img', { name: 'Şınav animasyonu' })
  const first = await drawing(figure)
  await expect.poll(() => drawing(figure)).not.toBe(first)

  await page.getByRole('button', { name: 'Durdur' }).click()
  const paused = await drawing(figure)
  await page.waitForTimeout(300)
  expect(await drawing(figure)).toBe(paused)

  const slow = page.getByRole('button', { name: 'Yavaş' })
  await slow.click()
  await expect(slow).toHaveAttribute('aria-pressed', 'true')
  await page.getByRole('button', { name: 'Oynat' }).click()
  await expect.poll(() => drawing(figure)).not.toBe(paused)
})

test('hareketi azalt ayarında kendiliğinden oynamaz, istenirse oynar', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('#/hareketler/squat')
  const figure = page.getByRole('img', { name: 'Squat animasyonu' })
  const first = await drawing(figure)
  await page.waitForTimeout(400)
  expect(await drawing(figure)).toBe(first)
  await page.getByRole('button', { name: 'Oynat' }).click()
  await expect.poll(() => drawing(figure)).not.toBe(first)
})

test('önizleme bütün hareketleri yan yana oynatır', async ({ page }) => {
  test.setTimeout(45_000) // hareketleri tek tek bekler; sayıları arttıkça uzar
  await page.setViewportSize({ width: 1200, height: 900 })
  await page.goto('#/onizleme')
  const figures = page.locator('.preview-grid svg')
  await expect(figures).toHaveCount(60)
  for (let i = 0; i < 60; i++) {
    await figures.nth(i).scrollIntoViewIfNeeded() // yalnızca görünen figürler oynar
    const before = await drawing(figures.nth(i))
    await expect.poll(() => drawing(figures.nth(i))).not.toBe(before)
  }
})

test('arama ve süzgeçler; antrenmana hareket eklerken de çalışır', async ({ page }) => {
  await page.goto('#/hareketler')
  const items = page.locator('.moves li')
  await page.getByLabel('Hareket ara').fill('elmas sinav')
  await expect(items).toHaveCount(1)
  await expect(items).toContainText('Elmas şınav')
  await page.getByRole('button', { name: 'Temizle' }).click()
  await expect(items).toHaveCount(60)
  await page.getByLabel('Kategori').selectOption({ label: 'İtiş' })
  await page.getByLabel('Zorluk').selectOption({ label: 'Zorluk 1' })
  await expect(items).toHaveCount(3)
  await page.getByLabel('Ekipman').selectOption({ label: 'Paralel bar' })
  await expect(page.locator('.search-count')).toContainText('0 hareket')
  await page.getByLabel('Zorluk').selectOption({ label: 'Zorluk' })
  await expect(items).toContainText(['Paralel dip'])

  await page.goto('#/program/2')
  await page.getByRole('button', { name: 'Boş antrenman' }).click()
  await page.getByRole('button', { name: 'Hareket ekle' }).click()
  await page.getByRole('dialog').getByLabel('Hareket ara').fill('pike')
  await page.getByRole('dialog').getByRole('button', { name: /Pike/ }).click()
  await expect(page.locator('.plan-editor .pick li')).toContainText('Pike şınav')
})

test('hareketten geri dönünce süzgeç ve listedeki yer korunur', async ({ page }) => {
  await page.goto('#/hareketler')
  const items = page.locator('.moves li')
  await page.getByLabel('Kategori').selectOption({ label: 'İtiş' })
  const count = await items.count()
  expect(count).toBeLessThan(60)
  await items.last().scrollIntoViewIfNeeded()
  const y = await page.evaluate(() => window.scrollY)
  expect(y).toBeGreaterThan(100)

  // Ekrandaki geri düğmesi
  await items.last().getByRole('link').click()
  await expect(page.getByRole('link', { name: 'Geri' })).toBeVisible()
  await page.getByRole('link', { name: 'Geri' }).click()
  await expect(items).toHaveCount(count)
  await expect(page.getByLabel('Kategori')).toHaveValue('push')
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBeCloseTo(y, -1)

  // Başka sekmeye gidip gelince de durur; Temizle ile kalkar
  await page.getByRole('navigation').getByRole('link', { name: 'Bugün' }).click()
  await page.getByRole('navigation').getByRole('link', { name: 'Hareketler' }).click()
  await expect(items).toHaveCount(count)
  await page.getByRole('button', { name: 'Temizle' }).click()
  await expect(items).toHaveCount(60)
})
