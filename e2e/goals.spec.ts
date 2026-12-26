import { readFile } from 'node:fs/promises'
import { expect, test } from '@playwright/test'
import { addGoal, useTemplate } from './helpers'

test('ilk açılış, hedef ekleme, hızlı ekleme, geri alma, yenileme', async ({ page }) => {
  await page.goto('')
  await expect(page.getByRole('heading', { name: 'Önce seni tanıyalım' })).toBeVisible()
  await addGoal(page, 'Su')
  const row = page.locator('.goals > li').filter({ hasText: 'Su' })
  await row.getByRole('button', { name: 'Su +250 ml' }).click()
  await row.getByRole('button', { name: 'Su +500 ml' }).click()
  await expect(row).toContainText('750 / 2.000 ml')
  await page.getByRole('button', { name: 'Geri al' }).click()
  await expect(row).toContainText('250 / 2.000 ml')
  await page.reload()
  await expect(row).toContainText('250 / 2.000 ml')
})

test('başka miktar, geçersiz giriş, kayıt silme ve geri alma', async ({ page }) => {
  await addGoal(page, 'Uyku')
  const row = page.locator('.goals > li').filter({ hasText: 'Uyku' })
  await row.getByRole('button', { name: 'Uyku için başka miktar' }).click()
  const sheet = page.getByRole('dialog', { name: 'Uyku' })
  await sheet.getByLabel('Miktar').fill('abc')
  await sheet.getByRole('button', { name: 'Ekle' }).click()
  await expect(sheet.getByText('Sıfırdan büyük bir sayı yaz.')).toBeVisible()
  await sheet.getByLabel('Miktar').fill('7,5')
  await sheet.getByRole('button', { name: 'Ekle' }).click()
  await expect(row).toContainText('7,5 / 8 saat')
  await row.getByRole('button', { name: 'Uyku kayıtlarını aç' }).click()
  await sheet.getByRole('button', { name: /kaydını sil/ }).click()
  await expect(sheet).toContainText('Bugün 0 / 8 saat')
  await sheet.getByRole('button', { name: 'Kapat' }).click()
  await page.getByRole('button', { name: 'Geri al' }).click()
  await expect(row).toContainText('7,5 / 8 saat')
})

test('kalori hedefi boş gelir ve sayı ister', async ({ page }) => {
  await page.goto('#/hedefler/yeni/calories')
  await expect(page.getByLabel('Günlük hedef')).toHaveValue('')
  await page.getByRole('button', { name: 'Kaydet' }).click()
  await expect(page.getByText('Sıfırdan büyük bir sayı yaz.')).toBeVisible()
})

test('kendi hedefim: ad, birim, gün seçimi, miktarlar, düzenleme ve kaldırma', async ({ page }) => {
  await page.clock.install({ time: new Date('2026-12-26T10:00:00+03:00') }) // Cumartesi
  await page.goto('#/hedefler/yeni/custom')
  await page.getByLabel('Ad').fill('Kitap')
  await page.getByLabel('Birim').fill('sayfa')
  await page.getByLabel('Günlük hedef').fill('20')
  await page.getByLabel('1. buton miktarı').fill('5')
  await page.getByRole('button', { name: 'Kaydet' }).click()
  await expect(page.getByRole('link', { name: /Kitap/ })).toBeVisible()
  await page.goto('#/')
  await page.getByRole('button', { name: 'Kitap +5 sayfa' }).click()

  // Cumartesiyi çıkar: bugün listeden düşer
  await page.getByRole('link', { name: 'Düzenle' }).click()
  await page.getByRole('link', { name: /Kitap/ }).click()
  await page.getByRole('button', { name: 'Cumartesi' }).click()
  await page.getByRole('button', { name: 'Kaydet' }).click()
  await expect(page.getByRole('link', { name: /Kitap/ })).toBeVisible()
  await page.getByRole('link', { name: 'Geri' }).click()
  await expect(page.getByText('Bugün için planlı hedef yok')).toBeVisible()

  await page.getByRole('link', { name: 'Hedefleri gör' }).click()
  await page.getByRole('link', { name: /Kitap/ }).click()
  await page.getByRole('button', { name: 'Hedefi kaldır' }).click()
  await expect(page.getByText('Henüz hedefin yok.')).toBeVisible()
  await page.getByRole('button', { name: 'Geri al' }).click()
  await expect(page.getByRole('link', { name: /Kitap/ })).toBeVisible()
})

test('gece yarısı geçince yeni gün boş başlar', async ({ page }) => {
  await page.clock.install({ time: new Date('2026-12-26T23:58:00+03:00') })
  await addGoal(page, 'Su')
  await page.getByRole('button', { name: 'Su +250 ml' }).click()
  await expect(page.locator('.goal')).toContainText('250 / 2.000')
  await page.clock.fastForward('05:00')
  await expect(page.getByRole('heading', { name: 'Pazar', exact: true })).toBeVisible()
  await expect(page.locator('.goal')).toContainText('0 / 2.000')
})

test('yedek dışa aktarılır, onayla geri yüklenir; bozuk dosya veriyi bozmaz', async ({ page }) => {
  await page.addInitScript(() => Object.defineProperty(navigator, 'canShare', { value: undefined }))
  await addGoal(page, 'Su')
  await page.getByRole('button', { name: 'Su +250 ml' }).click()
  await page.getByRole('link', { name: 'Ayarlar' }).click()
  const [download] = await Promise.all([
    page.waitForEvent('download'),
    page.getByRole('button', { name: 'Yedeği dışa aktar' }).click(),
  ])
  expect(download.suggestedFilename()).toMatch(/^deadhang-\d{4}-\d\d-\d\d\.json$/)
  const buffer = await readFile(await download.path())

  await addGoal(page, 'Şınav')
  await page.goto('#/ayarlar')
  const input = page.locator('input[type=file]')
  await input.setInputFiles({ name: 'x.json', mimeType: 'application/json', buffer: Buffer.from('{}') })
  await expect(page.getByRole('alert')).toContainText('Deadhang yedeği değil')
  await input.setInputFiles({ name: 'y.json', mimeType: 'application/json', buffer })
  await expect(page.getByRole('alertdialog')).toContainText('1 hedef, 1 kayıt ve 0 antrenman')
  await page.getByRole('button', { name: 'Verimin yerine koy' }).click()
  await expect(page.getByText('Yedek yüklendi')).toBeVisible()
  await page.goto('#/')
  await expect(page.locator('.goal')).toHaveCount(1)
  await expect(page.locator('.goal')).toContainText('250 / 2.000 ml')
})

test('dokunma alanları en az 48 px, yatay taşma yok', async ({ page }) => {
  await addGoal(page, 'Su')
  await addGoal(page, 'Yürüyüş (adım)')
  await useTemplate(page, 'Tüm vücut, başlangıç')
  for (const width of [390, 320]) {
    await page.setViewportSize({ width, height: 700 })
    for (const route of ['#/', '#/hedefler', '#/hedefler/yeni', '#/hedefler/yeni/water', '#/ayarlar', '#/hareketler', '#/hareketler/sinav', '#/onizleme', '#/program', '#/program/hazir', '#/program/0', '#/program/1']) {
      await page.goto(route)
      await page.waitForTimeout(100)
      const problems = await page.evaluate(() => {
        const out: string[] = []
        if (document.documentElement.scrollWidth > innerWidth) out.push('yatay taşma')
        for (const el of document.querySelectorAll('button, a')) {
          const r = el.getBoundingClientRect()
          if (r.height < 47.5) out.push(`${el.textContent}: ${r.height}`)
        }
        return out
      })
      expect(problems, `${route} ${width}px`).toEqual([])
    }
  }
})

test('bildirim başka ekrana geçince kapanır', async ({ page }) => {
  await addGoal(page, 'Su')
  await page.getByRole('button', { name: 'Su +250 ml' }).click()
  await expect(page.locator('.toast')).toBeVisible()
  await page.waitForTimeout(600)
  await page.getByRole('link', { name: 'Hareketler' }).click()
  await expect(page.locator('.toast')).toHaveCount(0, { timeout: 1000 })
})

test('günlük seri: üst üste günler sayılır, boş gün yeniden başlatır', async ({ page }) => {
  await page.clock.install({ time: new Date('2026-12-21T10:00:00+03:00') }) // Pazartesi
  await addGoal(page, 'Su')
  const streak = page.locator('.streak')
  const drink = async () => { for (let i = 0; i < 4; i++) await page.getByRole('button', { name: 'Su +500 ml' }).click() }
  const nextDay = async (day: number) => {
    await page.clock.setSystemTime(new Date(`2026-12-${day}T10:00:00+03:00`))
    await page.reload()
  }
  await expect(streak).toContainText('Son 7 gün')
  await drink()
  await expect(streak.locator('p')).toHaveText('1 günlük seri')
  await nextDay(22)
  await expect(streak.locator('p')).toHaveText('1 günlük seri') // bugün henüz bitmedi
  await expect(streak.getByRole('listitem', { name: 'Salı: bugün' })).toBeVisible()
  await drink()
  await expect(streak.locator('p')).toHaveText('2 günlük seri')
  await page.getByRole('button', { name: 'Geri al' }).last().click()
  await expect(streak.locator('p')).toHaveText('1 günlük seri')
  await nextDay(24)
  await expect(streak.locator('p')).toHaveText('Son 7 gün')
  await expect(streak.getByRole('listitem', { name: 'Pazartesi: tamam' })).toBeVisible()
})
