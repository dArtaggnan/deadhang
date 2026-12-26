import { expect, test, type Page } from '@playwright/test'
import { useTemplate } from './helpers'

const day = (page: Page, name: string) => page.getByRole('link', { name: new RegExp(`^${name}:`) })
const block = (page: Page, name: string) => page.locator('.plan-editor .pick button').filter({ hasText: name })

test('hazır program uygulanır, geri alınır, tek antrenman seçilen güne eklenir', async ({ page }) => {
  await useTemplate(page, 'Üst / alt vücut')
  await expect(day(page, 'Pazartesi')).toContainText('Üst vücut')
  await expect(day(page, 'Pazartesi')).toContainText(/5 hareket, yaklaşık \d+ dk/)
  await expect(day(page, 'Çarşamba')).toContainText('Dinlenme')
  await page.getByRole('button', { name: 'Geri al' }).click()
  await expect(day(page, 'Pazartesi')).toContainText('Dinlenme')

  await page.getByRole('link', { name: 'Hazır programlar' }).click()
  await page.getByRole('button', { name: 'Gün seç' }).click()
  await page.getByRole('dialog').getByRole('button', { name: /Çarşamba/ }).click()
  await expect(day(page, 'Çarşamba')).toContainText('10 dakika')
  await expect(day(page, 'Çarşamba')).toContainText('yaklaşık 10 dk')
})

test('boş antrenman kurulur: hareket, set, süper set, devre, sıralama, çıkarma', async ({ page }) => {
  await page.goto('#/program/1')
  await page.getByRole('button', { name: 'Boş antrenman' }).click()
  await page.getByLabel('Ad').fill('Salı antrenmanı')
  // Ad alanından çıkmadan başka butona basmak adı kaybettirmemeli
  await page.getByRole('button', { name: 'Isınma: azalt' }).click()
  await expect(page.getByRole('group', { name: 'Isınma' })).toContainText('2 dk')

  await page.getByRole('button', { name: 'Hareket ekle' }).click()
  await page.getByRole('dialog').getByRole('button', { name: /Şınav/ }).click()
  await page.getByRole('button', { name: 'Hareket ekle' }).click()
  await page.getByRole('dialog').getByRole('button', { name: /Squat/ }).click()
  await expect(block(page, 'Şınav')).toContainText('3 × 10 tekrar, 1 dk dinlenme')

  await block(page, 'Şınav').click()
  const sheet = page.getByRole('dialog')
  const plus = sheet.getByRole('button', { name: 'Hedef: artır' })
  for (let i = 0; i < 4; i++) await plus.click({ delay: 0 })
  await sheet.getByRole('button', { name: 'Set: artır' }).click()
  await sheet.getByRole('button', { name: 'Set arası dinlenme: artır' }).click()
  await sheet.getByRole('button', { name: 'Aşağı al' }).click()
  await sheet.getByRole('button', { name: 'Kapat' }).click()
  await expect(page.locator('.plan-editor .pick li').last()).toContainText('4 × 14 tekrar, 1:15 dk dinlenme')

  await block(page, 'Squat').click()
  await sheet.getByRole('button', { name: 'Süper set veya devre yap' }).click()
  await page.getByRole('dialog', { name: 'Gruba hareket ekle' }).getByRole('button', { name: /Plank/ }).click()
  await expect(page.getByRole('dialog', { name: 'Squat + Plank' })).toBeVisible()
  await sheet.getByRole('button', { name: 'Devre', exact: true }).click()
  await expect(sheet.getByRole('group', { name: 'Hareket arası' })).toContainText('15 sn')
  await sheet.getByRole('button', { name: 'Kapat' }).click()
  await expect(block(page, 'Squat + Plank')).toContainText('Devre, 3 tur × 10 + 30 sn, 1 dk dinlenme')

  await block(page, 'Şınav').last().click()
  await sheet.getByRole('button', { name: 'Çıkar', exact: true }).click()
  await expect(page.locator('.plan-editor .pick li')).toHaveCount(1)
  await page.getByRole('button', { name: 'Geri al' }).click()
  await expect(page.locator('.plan-editor .pick li')).toHaveCount(2)

  // Veritabanına yazıldığını gör, sonra yenile
  await page.goto('#/program')
  await expect(day(page, 'Salı')).toContainText('3 hareket')
  await page.goto('#/program/1')
  await page.reload()
  await expect(page.getByLabel('Ad')).toHaveValue('Salı antrenmanı')
  await expect(page.locator('.plan-editor .pick li')).toHaveCount(2)
})

test('antrenman kopyalanır, taşınır, dinlenme günü yapılır', async ({ page }) => {
  await useTemplate(page, 'Tüm vücut, başlangıç')
  await day(page, 'Pazartesi').click()
  await page.getByRole('button', { name: 'Kopyala' }).click()
  await page.getByRole('dialog').getByRole('button', { name: /Cumartesi/ }).click()
  await expect(page.getByText('Cumartesi gününe kopyalandı')).toBeVisible()

  await page.getByRole('button', { name: 'Taşı' }).click()
  await expect(page.getByRole('dialog').getByRole('button', { name: /Çarşamba/ })).toContainText('Tüm vücut B ile yer değiştirir')
  await page.getByRole('dialog').getByRole('button', { name: /Çarşamba/ }).click()
  await expect(page.getByRole('heading', { name: 'Çarşamba' })).toBeVisible()
  await expect(page.getByLabel('Ad')).toHaveValue('Tüm vücut A')
  await page.goto('#/program')
  await expect(day(page, 'Pazartesi')).toContainText('Tüm vücut B')
  await expect(day(page, 'Cumartesi')).toContainText('Tüm vücut A')

  await day(page, 'Cuma').click()
  await page.getByRole('button', { name: 'Dinlenme günü yap' }).click()
  await expect(page.getByText('Hazır antrenman ekle')).toBeVisible()
  await page.getByRole('button', { name: 'Geri al' }).click()
  await expect(page.getByLabel('Ad')).toHaveValue('Tüm vücut A')
})
