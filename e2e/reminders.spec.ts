import { expect, test, type Page } from '@playwright/test'
import { addGoal, useTemplate } from './helpers'

interface Item { at: number; title: string; body: string; tag: string; url: string }

/** Tarayıcının bildirim izni ve aboneliği taklit edilir; sunucuya gidenler listede toplanır. */
async function fakePush(page: Page, permission: 'granted' | 'denied' = 'granted') {
  const calls: { method: string; items: Item[] }[] = []
  const server = { calls, down: false }
  await page.addInitScript((answer) => {
    let current: unknown = null
    const sub = { endpoint: 'https://web.push.apple.com/test', toJSON: () => ({ endpoint: 'https://web.push.apple.com/test', keys: { p256dh: 'a', auth: 'b' } }), unsubscribe: async () => { current = null; return true } }
    const pushManager = { getSubscription: async () => current, subscribe: async () => (current = sub) }
    const store = window.localStorage
    class FakeNotification {
      static get permission() { return store.getItem('test-permission') ?? 'default' }
      static async requestPermission() { store.setItem('test-permission', answer); return answer }
    }
    Object.defineProperty(window, 'Notification', { value: FakeNotification, configurable: true })
    Object.defineProperty(window, 'PushManager', { value: class {}, configurable: true })
    Object.defineProperty(navigator, 'standalone', { value: true, configurable: true })
    const container = navigator.serviceWorker ?? {}
    Object.defineProperty(container, 'ready', { value: Promise.resolve({ pushManager }), configurable: true })
    if (!navigator.serviceWorker) Object.defineProperty(navigator, 'serviceWorker', { value: container })
  }, permission)
  await page.route('https://push.test/**', async (route) => {
    const cors = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Methods': 'GET, PUT, DELETE', 'Access-Control-Allow-Headers': 'Content-Type' }
    if (server.down) return route.abort()
    const method = route.request().method()
    if (route.request().url().endsWith('/key')) return route.fulfill({ body: 'AAAA', headers: cors })
    if (method !== 'OPTIONS') calls.push({ method, items: method === 'PUT' ? route.request().postDataJSON().items : [] })
    return route.fulfill({ status: 204, headers: cors })
  })
  return server
}
const last = (s: { calls: { items: Item[] }[] }) => s.calls.at(-1)?.items ?? []
const clock = (ms: number | undefined) => ms && new Date(ms).toLocaleTimeString('tr-TR', { timeZone: 'Europe/Istanbul', hour: '2-digit', minute: '2-digit' })

// Service worker'dan geçen istekler taklit sunucuya düşmez; burada gerekmediği için kapalı
test.use({ serviceWorkers: 'block' })
// 26 Aralık 2026 Cumartesi, 12:00
test.beforeEach(({ page }) => page.clock.install({ time: new Date('2026-12-26T12:00:00+03:00') }))

test('su hatırlatması kayıtla ileri kayar, kapatınca durur', async ({ page }) => {
  const server = await fakePush(page)
  await addGoal(page, 'Su')
  expect(server.calls).toHaveLength(0) // açılmadan sunucuya hiçbir şey gitmez
  await page.getByRole('link', { name: 'Ayarlar' }).click()
  await page.getByRole('link', { name: /Hatırlatmalar/ }).click()
  await page.getByRole('button', { name: 'Bildirimleri aç' }).click()
  await expect(page.getByRole('button', { name: 'Bildirimleri kapat' })).toBeVisible()
  await page.clock.runFor(500)
  await expect.poll(() => last(server).map((i) => i.tag).slice(0, 2)).toEqual(['deneme', 'su'])

  await page.clock.runFor(60 * 60_000)
  await page.goto('#/')
  await page.getByRole('button', { name: 'Su +250 ml' }).click()
  await page.clock.runFor(500)
  await expect.poll(() => clock(last(server)[0]?.at)).toBe('15:30')
  expect(last(server)[0]!.body).toContain('Bugün 250 /')

  await page.goto('#/hatirlatmalar')
  await page.getByRole('button', { name: 'Son sudan sonra: azalt' }).click()
  await page.clock.runFor(500)
  await expect.poll(() => clock(last(server)[0]?.at)).toBe('15:00')
  await page.getByRole('switch', { name: 'Su' }).click()
  await page.clock.runFor(500)
  await expect.poll(() => last(server)).toEqual([])
  await page.getByRole('button', { name: 'Bildirimleri kapat' }).click()
  await expect.poll(() => server.calls.at(-1)?.method).toBe('DELETE')
  await expect(page.getByRole('button', { name: 'Bildirimleri aç' })).toBeVisible()
})

test('antrenman gününe saat seçilir, 5 dakika önce bildirim gider', async ({ page }) => {
  const server = await fakePush(page)
  await useTemplate(page, 'Tüm vücut, başlangıç')
  await page.getByRole('link', { name: /^Pazartesi/ }).click()
  await page.getByLabel('Başlama saati').fill('18:00')
  await page.screenshot({ path: 'e2e/shots/h-gun.png' })
  await page.getByRole('link', { name: 'Hatırlatmaları aç' }).click()
  await expect(page.getByLabel('Pazartesi')).toHaveValue('18:00')
  await page.getByLabel('Çarşamba').fill('07:30')
  await page.getByRole('button', { name: 'Bildirimleri aç' }).click()
  await expect(page.getByRole('button', { name: 'Bildirimleri kapat' })).toBeVisible()
  await page.clock.runFor(5000)
  const training = () => last(server).filter((i) => i.tag === 'antrenman').map((i) => clock(i.at))
  await expect.poll(training).toEqual(['17:55', '07:25', '17:55', '07:25'])
  await page.screenshot({ path: 'e2e/shots/h-ayar-light.png', fullPage: true })
  await page.emulateMedia({ colorScheme: 'dark' })
  await page.screenshot({ path: 'e2e/shots/h-ayar-dark.png', fullPage: true })
  await page.goto('#/program')
  await expect(page.getByRole('link', { name: /^Pazartesi/ })).toContainText('18:00,')

  // Yeniden açılınca da açık kalır ve güncel liste gider
  const before = server.calls.length
  await page.reload()
  await page.clock.runFor(500)
  await expect.poll(() => server.calls.length).toBeGreaterThan(before)
})

test('internet yoksa haber verir, gelince kendiliğinden gönderir', async ({ page }) => {
  const server = await fakePush(page)
  await addGoal(page, 'Su')
  await page.goto('#/hatirlatmalar')
  await page.getByRole('button', { name: 'Bildirimleri aç' }).click()
  await page.clock.runFor(500)
  await expect.poll(() => server.calls.length).toBeGreaterThan(0)
  server.down = true
  await page.getByRole('button', { name: 'Son sudan sonra: artır' }).click()
  await page.clock.runFor(500)
  await expect(page.getByText('Son değişiklik gönderilemedi')).toBeVisible()
  server.down = false
  const before = server.calls.length
  await page.evaluate(() => window.dispatchEvent(new Event('online')))
  await page.clock.runFor(500)
  await expect.poll(() => server.calls.length).toBeGreaterThan(before)
  await expect(page.getByText('Son değişiklik gönderilemedi')).toBeHidden()
})

test('izin verilmezse nereden açılacağı yazar', async ({ page }) => {
  const server = await fakePush(page, 'denied')
  await page.goto('#/hatirlatmalar')
  await page.getByRole('button', { name: 'Bildirimleri aç' }).click()
  await expect(page.getByText('Bildirim izni kapalı')).toBeVisible()
  expect(server.calls).toHaveLength(0)
})
