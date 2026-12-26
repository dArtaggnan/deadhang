/** Uygulamanın gönderdiği bildirim listesi: denetim ve sıradakini bulma. Hedefler hakkında hiçbir şey bilmez. */
import type { Subscription } from './webpush'

export interface Item {
  /** Gösterileceği an, milisaniye */
  at: number
  title: string
  body: string
  /** Aynı etiketli yeni bildirim eskisinin yerine geçer */
  tag: string
  /** Dokununca açılacak adres */
  url: string
}
export interface Device { subscription: Subscription; items: Item[] }

export const MAX_ITEMS = 100
export const MAX_BYTES = 48_000
const DAY = 86_400_000
/** Bundan eski kalan bildirim artık gösterilmez */
export const LATE = 10 * 60_000

/** Yalnızca bilinen bildirim servislerine istek gider; sunucu başka adreslere istek atmak için kullanılamaz. */
const SERVICES = [/^web\.push\.apple\.com$/, /\.push\.apple\.com$/, /^fcm\.googleapis\.com$/, /\.push\.services\.mozilla\.com$/, /\.notify\.windows\.com$/]
const isService = (url: string) => {
  try {
    const { protocol, hostname, port } = new URL(url)
    return protocol === 'https:' && port === '' && SERVICES.some((s) => s.test(hostname))
  } catch { return false }
}

type Rec = Record<string, unknown>
const isRec = (v: unknown): v is Rec => typeof v === 'object' && v !== null
const isText = (v: unknown, max: number): v is string => typeof v === 'string' && v.length <= max
const isKey = (v: unknown, length: number) => typeof v === 'string' && v.length <= length && /^[\w-]+$/.test(v)

export function parseDevice(raw: unknown, now: number): Device | null {
  if (!isRec(raw) || !isRec(raw.subscription) || !isRec(raw.subscription.keys) || !Array.isArray(raw.items)) return null
  const { endpoint, keys } = raw.subscription as { endpoint: unknown; keys: Rec }
  if (!isText(endpoint, 1000) || !isService(endpoint) || !isKey(keys.p256dh, 100) || !isKey(keys.auth, 40)) return null
  if (raw.items.length > MAX_ITEMS) return null
  const items: Item[] = []
  for (const i of raw.items as unknown[]) {
    if (!isRec(i) || typeof i.at !== 'number' || !Number.isFinite(i.at) || i.at > now + 31 * DAY) return null
    if (!isText(i.title, 100) || !isText(i.body, 300) || !isText(i.tag, 32) || !isText(i.url, 300) || !/^https?:\/\//.test(i.url)) return null
    items.push({ at: i.at, title: i.title, body: i.body, tag: i.tag, url: i.url })
  }
  return {
    subscription: { endpoint, keys: { p256dh: keys.p256dh as string, auth: keys.auth as string } },
    items: items.filter((i) => i.at > now - LATE).sort((a, b) => a.at - b.at),
  }
}

/** Vakti gelenler ve kalanlar. Çok gecikmiş olan sessizce düşer. */
export function split(items: Item[], now: number) {
  return {
    due: items.filter((i) => i.at <= now + 500 && i.at > now - LATE),
    rest: items.filter((i) => i.at > now + 500),
  }
}

/** iPhone bu biçimi kod çalıştırmadan gösterir; diğer tarayıcılarda push-sw.js aynı içeriği okur. */
export const messageOf = (i: Item) =>
  JSON.stringify({ web_push: 8030, notification: { title: i.title, body: i.body, tag: i.tag, lang: 'tr', navigate: i.url } })
