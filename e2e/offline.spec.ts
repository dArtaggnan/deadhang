import { expect, test } from '@playwright/test'
import { addGoal } from './helpers'

test('internetsiz açılır ve kayıt alır', async ({ page, context }) => {
  await page.goto('')
  await page.evaluate(() => navigator.serviceWorker.ready)
  await addGoal(page, 'Su')
  await context.setOffline(true)
  await page.reload()
  await page.getByRole('button', { name: 'Su +250 ml' }).click()
  await expect(page.getByRole('listitem')).toContainText('250 / 2.000 ml')
  // Türkçe karakterlerin yazı tipi dosyası da çevrimdışı yüklenebilmeli
  const fonts = await page.evaluate(async () =>
    (await document.fonts.load('600 20px "Barlow Condensed"', 'ğışİ')).map((f) => f.status))
  expect(fonts.length).toBeGreaterThan(0)
  expect(new Set(fonts)).toEqual(new Set(['loaded']))
  await page.reload()
  await expect(page.getByRole('listitem')).toContainText('250 / 2.000 ml')
})
