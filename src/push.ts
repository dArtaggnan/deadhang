import { liveQuery, type Subscription } from 'dexie'
import { db } from './db/db'
import { DEFAULT_REMINDERS, planReminders, type ReminderData, type Reminders } from './logic/reminders'
import { isInstalled } from './viewport'

/**
 * Bildirimler. iPhone kapalı bir web uygulamasına zamanlayıcı vermez; "şu saatte şu metni göster" listesi küçük bir
 * sunucuya (`server/`) gönderilir, vakti gelince bildirimi o yollar. Kayıtların kendisi cihazdan çıkmaz.
 */
const SERVER = (import.meta.env.VITE_PUSH_URL ?? '').replace(/\/$/, '')
/** Bu cihaza özeldir: açık mı ve cihazın rastgele kimliği. Yedeğe girmez. */
const ON = 'deadhang-push'
const DEVICE = 'deadhang-push-id'
const SETTLE_MS = 300
const WAIT_MS = 15_000
const NO_ADDRESS = 'Bu cihaz bildirim adresi vermedi. Gerçek bir iPhone, iPad veya bilgisayarda dene.'

/** no-server: adres girilmemiş. install: iPhone'da önce ana ekrana eklenmeli. */
export type PushStatus = 'no-server' | 'install' | 'unsupported' | 'denied' | 'off' | 'on'
/** failed: son liste gönderilemedi, yeniden denenecek */
export interface PushState { status: PushStatus; failed: boolean }

function readStatus(): PushStatus {
  if (!SERVER) return 'no-server'
  const phone = 'standalone' in navigator && navigator.maxTouchPoints > 1
  if (phone && !isInstalled()) return 'install'
  if (!('serviceWorker' in navigator) || !('PushManager' in window) || !('Notification' in window)) return 'unsupported'
  if (Notification.permission === 'denied') return 'denied'
  return Notification.permission === 'granted' && localStorage.getItem(ON) ? 'on' : 'off'
}

let state: PushState = { status: 'off', failed: false }
const listeners = new Set<() => void>()
export const pushState = () => state
export function onPushState(listener: () => void) {
  listeners.add(listener)
  return () => { listeners.delete(listener) }
}
function update(change: Partial<PushState>) {
  const next = { ...state, ...change }
  if (next.status === state.status && next.failed === state.failed) return
  state = next
  listeners.forEach((l) => l())
}

function deviceId(): string {
  let id = localStorage.getItem(DEVICE)
  if (!id) localStorage.setItem(DEVICE, (id = crypto.randomUUID()))
  return id
}

async function ask(path: string, init: RequestInit = {}): Promise<Response> {
  const response = await fetch(SERVER + path, { ...init, signal: AbortSignal.timeout(WAIT_MS) })
  if (!response.ok) throw new Error(`Bildirim sunucusu ${response.status} döndürdü`)
  return response
}

const bytes = (s: string) => Uint8Array.from(atob(s.replaceAll('-', '+').replaceAll('_', '/')), (c) => c.charCodeAt(0))

/** Cihazın bildirim adresi. Tarayıcı aboneliği düşürmüşse yeniden açar. */
async function subscription(fresh = false): Promise<PushSubscription> {
  const ready = await Promise.race([
    navigator.serviceWorker.ready,
    new Promise<never>((_, fail) => setTimeout(() => fail(new Error('Uygulama henüz hazır değil')), WAIT_MS)),
  ])
  const found = await ready.pushManager.getSubscription()
  if (found?.endpoint && !fresh) return found
  // Eski abonelik başka bir sunucu anahtarına ait olabilir
  await found?.unsubscribe()
  const applicationServerKey = bytes(await (await ask('/key')).text())
  const made = await ready.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey })
  if (!made.endpoint) throw new Error(NO_ADDRESS) // iPhone simülatörü boş abonelik verir
  return made
}

// --- Listeyi güncel tutma ---

let watching: Subscription | undefined
let latest: { settings: Reminders; data: ReminderData } | undefined
let timer: number | undefined
let sent = ''
/** Açınca gelen doğrulama bildirimi; bu arada giden listelerde de durur ki kaybolmasın */
let hello = 0

const load = async () => {
  const [settings, goals, versions, entries, sets, plan, sessions] = await Promise.all([
    db.reminders.get('me'), db.goals.toArray(), db.goalVersions.toArray(), db.entries.toArray(),
    db.sets.toArray(), db.planDays.toArray(), db.sessions.toArray(),
  ])
  return { settings: settings ?? DEFAULT_REMINDERS, data: { goals, versions, entries, sets, plan, sessions } }
}

async function send() {
  clearTimeout(timer)
  timer = undefined
  if (!latest || state.status !== 'on') return
  const now = Date.now()
  const app = location.origin + import.meta.env.BASE_URL
  const items = planReminders(latest.settings, latest.data, now).map(({ path, ...i }) => ({ ...i, url: `${app}#${path}` }))
  if (hello > now) items.unshift({ at: hello, title: 'Hatırlatmalar açık', body: 'Bildirimler bu cihaza gelecek.', tag: 'deneme', url: `${app}#/` })
  const list = JSON.stringify(items)
  if (list === sent) return
  sent = list
  try {
    const body = JSON.stringify({ subscription: (await subscription()).toJSON(), items })
    await ask(`/device/${deviceId()}`, { method: 'PUT', body, headers: { 'Content-Type': 'application/json' }, keepalive: true })
    if (state.status === 'on') update({ failed: false })
  } catch {
    // İnternet gelince veya uygulama öne gelince yeniden denenir
    if (sent === list) sent = ''
    if (state.status === 'on') update({ failed: true })
  }
}
const sendSoon = () => {
  clearTimeout(timer)
  timer = window.setTimeout(() => void send(), SETTLE_MS)
}

function watch() {
  watching ??= liveQuery(load).subscribe((next) => {
    latest = next
    sendSoon()
  })
}

export function startPush() {
  const refresh = () => {
    update({ status: readStatus() })
    if (state.status !== 'on') return
    watch()
    sendSoon()
  }
  refresh()
  window.addEventListener('online', refresh)
  window.addEventListener('pageshow', refresh)
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) refresh()
    else if (timer !== undefined) void send() // uygulama kapanmadan bekleyen değişiklik gitsin
  })
}

/** Dokunuşun içinden çağrılmalı: iPhone izni yalnızca o zaman sorar. Hata olursa Türkçe mesaj fırlatır. */
export async function enablePush() {
  if ((await Notification.requestPermission()) !== 'granted') return update({ status: readStatus() })
  try {
    await subscription(true)
  } catch (e) {
    if ((e as Error).message === NO_ADDRESS) throw e
    throw new Error('Bildirimler açılamadı. İnternet bağlantını kontrol edip yeniden dene.')
  }
  localStorage.setItem(ON, '1')
  hello = Date.now() + 4000
  sent = ''
  update({ status: 'on', failed: false })
  if (watching) sendSoon()
  else watch()
}

export async function disablePush() {
  localStorage.removeItem(ON)
  watching?.unsubscribe()
  watching = latest = undefined
  sent = ''
  update({ status: readStatus(), failed: false })
  // Sunucuya ulaşılamasa da abonelik kapanır; sunucu ilk denemesinde bunu görüp cihazı siler
  await ask(`/device/${deviceId()}`, { method: 'DELETE' }).catch(() => {})
  await (await (await navigator.serviceWorker.ready).pushManager.getSubscription())?.unsubscribe()
}
