import { expect, test, type Page } from '@playwright/test'
import { addGoal } from './helpers'

// 28 Aralık 2026 Pazartesi
const start = new Date('2026-12-28T18:00:00+03:00')

/** Pazartesiye küçük bir antrenman kurar: şınav 2 set, plank 1 set, 1 dk ısınma. */
async function plan(page: Page) {
  await page.goto('#/program/0')
  await page.getByRole('button', { name: 'Boş antrenman' }).click()
  await page.getByLabel('Ad').fill('Deneme')
  for (const _ of [1, 2]) await page.getByRole('button', { name: 'Isınma: azalt' }).click()
  for (const name of [/Şınav/, /Plank/]) {
    await page.getByRole('button', { name: 'Hareket ekle' }).click()
    await page.getByRole('dialog').getByRole('button', { name }).click()
  }
  const sheet = page.getByRole('dialog')
  for (const [name, times] of [['Şınav', 1], ['Plank', 2]] as const) {
    await page.locator('.plan-editor .pick button').filter({ hasText: name }).click()
    for (let i = 0; i < times; i++) await sheet.getByRole('button', { name: 'Set: azalt' }).click()
    await sheet.getByRole('button', { name: 'Kapat' }).click()
  }
  await page.goto('#/')
}
const timer = (page: Page) => page.getByRole('timer')
const tap = async (page: Page, name: string) => {
  await page.clock.runFor(700) // çift dokunma koruması
  await page.getByRole('button', { name }).click()
}

test('uçtan uca: ısınma, set, düzeltme, dinlenme, plank, özet, hedefe sayım', async ({ page }) => {
  test.setTimeout(45_000) // sanal saat birkaç dakikalık animasyonun bütün karelerini çizdirir
  await page.addInitScript(() => {
    // Çalan uyarıları say
    const w = window as unknown as { beeps: number }
    w.beeps = 0
    const original = AudioContext.prototype.createOscillator
    AudioContext.prototype.createOscillator = function () { w.beeps++; return original.call(this) }
  })
  await page.clock.install({ time: start })
  await addGoal(page, 'Şınav')
  await page.getByRole('button', { name: 'Şınav +5 tekrar' }).click()
  await plan(page)
  await expect(page.locator('.training')).toContainText('2 hareket')
  await page.getByRole('button', { name: 'Başlat' }).click()

  // Isınma
  await expect(page.getByRole('heading', { name: 'Isınma' })).toBeVisible()
  await expect(page.locator('.tabs')).toHaveCount(0)
  await page.clock.runFor(10_000)
  await expect(timer(page)).toHaveText(/0:(49|50)/)
  await tap(page, 'Isınmayı atla')

  // 1. set
  await expect(page.getByRole('heading', { name: 'Şınav' })).toBeVisible()
  await expect(page.getByText('Set 1/2')).toBeVisible()
  await expect(page.locator('.session-target')).toHaveText('10 tekrar')
  await page.clock.runFor(30_000)
  await tap(page, 'Seti bitir')

  // Dinlenme: düzelt, +15, duraklat
  await expect(timer(page)).toHaveText('1:00')
  await expect(page.getByRole('heading', { name: 'Dinlen' })).toBeVisible()
  await expect(page.locator('.next-card')).toContainText('Set 2/2, 10 tekrar')
  const less = page.getByRole('button', { name: /Yaptığın: Şınav: azalt/ })
  await less.click()
  await less.click()
  await expect(page.getByRole('group', { name: /Yaptığın/ })).toContainText('8')
  await page.clock.runFor(10_000)
  await expect(timer(page)).toHaveText(/0:(49|50)/)
  await page.getByRole('button', { name: '+15 sn' }).click()
  await expect(timer(page)).toHaveText(/1:0[3-5]/)
  await page.getByRole('button', { name: 'Duraklat' }).click()
  const frozen = await timer(page).textContent()
  await page.clock.runFor(20_000)
  await expect(timer(page)).toHaveText(frozen!)
  await page.getByRole('button', { name: 'Sürdür' }).click()
  await page.evaluate(() => { (window as unknown as { beeps: number }).beeps = 0 })
  await page.clock.runFor(66_000) // kendiliğinden sıradaki sete geçer
  await expect(page.getByText('Set 2/2')).toBeVisible()
  // Chromium ve WebKit testte sesi açar: 3, 2, 1 ve bitiş
  expect(await page.evaluate(() => (window as unknown as { beeps: number }).beeps)).toBe(4)

  // Uygulama kapanıp açılır, kaldığı yerden sürer
  await page.reload()
  await expect(page.getByText('Set 2/2')).toBeVisible()
  await tap(page, 'Seti bitir')
  await tap(page, 'Dinlenmeyi atla')

  // Plank: hazırlık, geri sayım, kendiliğinden bitiş
  await expect(page.locator('.session-target')).toHaveText('30 saniye')
  await expect(page.getByText('Son set')).toBeVisible()
  await tap(page, 'Başlat')
  await expect(timer(page)).toContainText('hazırlan')
  await page.clock.runFor(4_000)
  await expect(timer(page)).toHaveText(/0:(29|30)/)
  await page.clock.runFor(30_000)

  // Özet
  await expect(page.getByRole('heading', { name: 'Antrenman bitti' })).toBeVisible()
  await expect(page.locator('.totals')).toContainText('Set3')
  await expect(page.locator('.totals')).toContainText('Tekrar18')
  await expect(page.locator('.totals')).toContainText('Sabit duruş0:30')
  await expect(page.getByText('Kişisel rekor')).toHaveCount(0) // ilk antrenman
  await page.getByRole('button', { name: 'Tam', exact: true }).click()
  await expect(page.getByRole('button', { name: 'Tam', exact: true })).toHaveAttribute('aria-pressed', 'true')
  await page.getByRole('button', { name: 'Tamam' }).click()

  // 5 elle + 18 antrenmandan, bir kez
  await expect(page.locator('.training.done')).toContainText('3 set, 18 tekrar')
  await expect(page.locator('.goal')).toContainText('23 / 50 tekrar')
  await page.getByRole('button', { name: 'Şınav kayıtlarını aç' }).click()
  await expect(page.locator('.from-workout')).toContainText('+18 tekrar')
})

test('arka planda geçen süre sayılır; çıkıp sonra devam edilir', async ({ page }) => {
  await page.clock.install({ time: start })
  await plan(page)
  await page.getByRole('button', { name: 'Başlat' }).click()
  await page.clock.fastForward(300_000) // telefon 5 dk kilitli kaldı: ısınma bitti, set bekliyor
  await expect(page.getByText('Set 1/2')).toBeVisible()
  await tap(page, 'Seti bitir')
  await page.clock.runFor(10_000)
  const before = Number((await timer(page).textContent())!.split(':')[1])

  await page.getByRole('button', { name: 'Oturumdan çık' }).click()
  await page.getByRole('button', { name: 'Sonra devam et' }).click()
  await expect(page.getByText('Yarım kalan antrenman')).toBeVisible()
  await page.clock.fastForward(3_600_000)
  await page.reload()
  await page.getByRole('button', { name: 'Devam et' }).click()
  await expect(page.getByRole('heading', { name: 'Dinlen' })).toBeVisible()
  const after = Number((await timer(page).textContent())!.split(':')[1])
  expect(before - after).toBeLessThanOrEqual(3)
  expect(after).toBeLessThanOrEqual(before)

  await page.getByRole('button', { name: 'Oturumdan çık' }).click()
  await page.getByRole('button', { name: 'Burada bitir' }).click()
  await expect(page.locator('.totals')).toContainText('Set1')
})

test('hiç set yapmadan bitirilen oturum kaydedilmez; ikinci antrenmanda rekor görünür', async ({ page }) => {
  await page.clock.install({ time: start })
  await plan(page)
  await page.getByRole('button', { name: 'Başlat' }).click()
  await page.getByRole('button', { name: 'Oturumdan çık' }).click()
  await page.getByRole('button', { name: 'Burada bitir' }).click()
  await expect(page.getByRole('button', { name: 'Başlat' })).toBeVisible()

  const oneSet = async (extra: number) => {
    await page.getByRole('button', { name: 'Başlat' }).click()
    await tap(page, 'Isınmayı atla')
    await tap(page, 'Seti bitir')
    for (let i = 0; i < extra; i++) await page.getByRole('button', { name: /Yaptığın: Şınav: artır/ }).click()
    await page.getByRole('button', { name: 'Oturumdan çık' }).click()
    await page.getByRole('button', { name: 'Burada bitir' }).click()
    await expect(page.getByRole('heading', { name: 'Antrenman bitti' })).toBeVisible()
  }
  await oneSet(0)
  await page.clock.setSystemTime(new Date('2027-01-04T18:00:00+03:00')) // sonraki pazartesi
  await page.goto('#/')
  await page.reload()
  await oneSet(2)
  await expect(page.locator('.records')).toContainText('Şınav12 tekrar önceki 10')

  // Aynı gün ikinci kez yapılabilir
  await page.getByRole('button', { name: 'Tamam' }).click()
  await page.getByRole('button', { name: 'Yeniden başlat' }).click()
  await expect(page.getByRole('heading', { name: 'Isınma' })).toBeVisible()
})

test('süper sette dinlenmeden sıradaki harekete geçer, önceki set orada düzeltilir', async ({ page }) => {
  await page.clock.install({ time: start })
  await plan(page)
  await page.goto('#/program/0')
  await page.locator('.plan-editor .pick button').filter({ hasText: 'Şınav' }).click()
  await page.getByRole('button', { name: 'Süper set veya devre yap' }).click()
  await page.getByRole('dialog', { name: 'Gruba hareket ekle' }).getByRole('button', { name: /Squat/ }).click()
  await page.goto('#/')
  await page.getByRole('button', { name: 'Başlat' }).click()
  await tap(page, 'Isınmayı atla')
  await expect(page.getByText('Tur 1/2, süper set')).toBeVisible()
  await tap(page, 'Seti bitir')
  await expect(page.getByRole('heading', { name: 'Squat' })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Seti bitir' })).toBeDisabled() // çift dokunma koruması
  await page.getByRole('button', { name: /Yaptığın: Şınav: azalt/ }).click()
  await expect(page.getByRole('group', { name: /Yaptığın/ })).toContainText('9')
  await tap(page, 'Seti bitir')
  await expect(page.getByRole('heading', { name: 'Dinlen' })).toBeVisible()
})
