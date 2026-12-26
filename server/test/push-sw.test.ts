import { readFileSync } from 'node:fs'
import { expect, it, vi } from 'vitest'
import { messageOf } from '../src/schedule'

/** Service worker'a eklenen dosyayı sahte bir `self` ile çalıştırır. */
function load(windows: unknown[] = []) {
  const on: Record<string, (e: any) => void> = {}
  const self = {
    addEventListener: (type: string, f: (e: any) => void) => { on[type] = f },
    registration: { showNotification: vi.fn(async () => {}), scope: 'https://ornek.test/' },
    clients: { matchAll: async () => windows, openWindow: vi.fn(async () => {}) },
  }
  new Function('self', readFileSync('public/push-sw.js', 'utf8'))(self)
  const fire = async (type: string, event: object) => {
    let wait: unknown
    on[type]!({ ...event, waitUntil: (p: unknown) => { wait = p } })
    await wait
  }
  return { self, fire }
}

it("sunucunun gönderdiği içerik başlığı, metni ve etiketiyle gösterilir", async () => {
  const { self, fire } = load()
  const item = { at: 0, title: 'Su molası', body: 'Bir süredir su girmedin.', tag: 'su', url: 'https://ornek.test/#/' }
  await fire('push', { data: { json: () => JSON.parse(messageOf(item)) } })
  expect(self.registration.showNotification).toHaveBeenCalledWith('Su molası', expect.objectContaining({ body: item.body, tag: 'su', data: item.url }))
})
it('içerik okunamasa da bildirim gösterilir; iPhone sessiz bildirimde izni geri alır', async () => {
  const { self, fire } = load()
  await fire('push', { data: null })
  expect(self.registration.showNotification).toHaveBeenCalledWith('Deadhang', expect.anything())
})
it('dokununca açık uygulama öne gelir, kapalıysa açılır', async () => {
  const notification = { close: vi.fn(), data: 'https://ornek.test/#/' }
  const open = { focus: vi.fn(async () => {}) }
  const running = load([open])
  await running.fire('notificationclick', { notification })
  expect(open.focus).toHaveBeenCalled()
  expect(running.self.clients.openWindow).not.toHaveBeenCalled()
  const closed = load()
  await closed.fire('notificationclick', { notification })
  expect(closed.self.clients.openWindow).toHaveBeenCalledWith(notification.data)
})
