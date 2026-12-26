import { expect, test, type Locator } from '@playwright/test'

/** Figürün o anki çizimi; hareket edip etmediğini anlamak için. */
const drawing = (figure: Locator) =>
  figure.evaluate((svg) => [...svg.querySelectorAll('path')].map((p) => p.getAttribute('d')).join())

test('hareket listesi, ayrıntı, durdurma ve yavaşlatma', async ({ page }) => {
  await page.goto('')
  await page.getByRole('navigation').getByRole('link', { name: 'Hareketler' }).click()
  await expect(page.locator('.moves li')).toHaveCount(6)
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

test('önizleme 6 hareketi yan yana oynatır', async ({ page }) => {
  await page.setViewportSize({ width: 1200, height: 900 })
  await page.goto('#/onizleme')
  const figures = page.locator('.preview-grid svg')
  await expect(figures).toHaveCount(6)
  for (let i = 0; i < 6; i++) {
    const before = await drawing(figures.nth(i))
    await expect.poll(() => drawing(figures.nth(i))).not.toBe(before)
  }
})
