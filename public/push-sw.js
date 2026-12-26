// Bildirimi gösterir. iPhone (18.4+) aynı içeriği kendi okur; eski sürümler ve diğer tarayıcılar buradan geçer.
self.addEventListener('push', (event) => {
  let n = {}
  try { n = event.data.json().notification } catch { /* içerik okunamadı, yine de bir bildirim gösterilmeli */ }
  event.waitUntil(self.registration.showNotification(n.title ?? 'Deadhang', {
    body: n.body ?? '', tag: n.tag, lang: 'tr', icon: 'icon-192.png', data: n.navigate,
  }))
})
self.addEventListener('notificationclick', (event) => {
  event.notification.close()
  event.waitUntil((async () => {
    const [open] = await self.clients.matchAll({ type: 'window' })
    if (open) await open.focus()
    else await self.clients.openWindow(event.notification.data ?? self.registration.scope)
  })())
})
