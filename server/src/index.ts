/**
 * Deadhang bildirim sunucusu (Cloudflare Workers, ücretsiz paket).
 * Her cihazın kendi nesnesi vardır: abonelik adresini ve sıradaki bildirimleri tutar, vakti gelince gönderir.
 * Cihaz kimliği uygulamanın ürettiği rastgele, gizli bir sayıdır; başka kimlik veya hesap yoktur.
 */
import { DurableObject } from 'cloudflare:workers'
import { MAX_BYTES, messageOf, parseDevice, split, type Device as Data, type Item } from './schedule'
import { authorization, createKeys, encrypt, type ServerKeys } from './webpush'

const APP = 'https://dartaggnan.github.io'
const CONTACT = `${APP}/deadhang/`
const allowed = (origin: string | null) => origin === APP || /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin ?? '')

interface Env {
  DEVICE: DurableObjectNamespace<Device>
  KEYS: DurableObjectNamespace<Keys>
}

/** Sunucunun imza anahtarı: ilk istekte üretilir, buradan dışarı çıkmaz. */
export class Keys extends DurableObject<Env> {
  async get(): Promise<ServerKeys> {
    return this.ctx.blockConcurrencyWhile(async () => {
      const found = await this.ctx.storage.get<ServerKeys>('keys')
      if (found) return found
      const keys = await createKeys()
      await this.ctx.storage.put('keys', keys)
      return keys
    })
  }
}
const serverKeys = (env: Env) => env.KEYS.get(env.KEYS.idFromName('server')).get()

export class Device extends DurableObject<Env> {
  async save(data: Data): Promise<void> {
    await this.ctx.storage.put('device', data)
    await this.schedule(data.items)
  }

  async remove(): Promise<void> {
    await this.ctx.storage.deleteAlarm()
    await this.ctx.storage.deleteAll()
  }

  private async schedule(items: Item[]) {
    const next = items[0]
    if (next) await this.ctx.storage.setAlarm(Math.max(next.at, Date.now()))
    else await this.ctx.storage.deleteAlarm()
  }

  override async alarm(): Promise<void> {
    const data = await this.ctx.storage.get<Data>('device')
    if (!data) return
    const keys = await serverKeys(this.env)
    const { due, rest } = split(data.items, Date.now())
    let retry: Item[] = []
    for (const item of due) {
      const status = await this.send(data, item, keys)
      if (status === 404 || status === 410) return this.remove() // abonelik kapanmış
      if (status === 0 || status === 429 || status >= 500) retry = [...retry, { ...item }]
      else if (status >= 400) console.error('bildirim reddedildi', status)
    }
    // Gönderim sürerken uygulama yeni liste yollamış olabilir; onun üstüne yazılmaz
    const latest = await this.ctx.storage.get<Data>('device')
    if (!latest) return
    if (JSON.stringify(latest) !== JSON.stringify(data)) return this.schedule(latest.items)
    await this.ctx.storage.put('device', { ...data, items: [...retry, ...rest] })
    if (retry.length > 0) await this.ctx.storage.setAlarm(Date.now() + 60_000)
    else await this.schedule(rest)
  }

  private async send({ subscription }: Data, item: Item, keys: ServerKeys): Promise<number> {
    try {
      const response = await fetch(subscription.endpoint, {
        method: 'POST',
        headers: {
          Authorization: await authorization(subscription.endpoint, keys, CONTACT, Date.now()),
          'Content-Encoding': 'aes128gcm',
          'Content-Type': 'application/octet-stream',
          TTL: '1800', // telefon kapalıysa yarım saatten eski hatırlatma gelmesin
          Urgency: 'high',
          // Aynı konudaki bekleyen bildirim yenisiyle değişir. Hep 32 karakter: servisler geçerli base64url bekleyebilir
          Topic: item.tag.replace(/[^\w-]/g, '-').padEnd(32, '-').slice(0, 32),
        },
        body: await encrypt(messageOf(item), subscription.keys),
      })
      return response.status
    } catch (e) {
      console.error('gönderilemedi', e)
      return 0
    }
  }
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const origin = request.headers.get('Origin')
    const headers: Record<string, string> = { Vary: 'Origin' }
    if (allowed(origin)) {
      headers['Access-Control-Allow-Origin'] = origin!
      headers['Access-Control-Allow-Methods'] = 'GET, PUT, DELETE'
      headers['Access-Control-Allow-Headers'] = 'Content-Type'
      headers['Access-Control-Max-Age'] = '86400'
    }
    const answer = (status: number, body: string | null = null) => new Response(body, { status, headers })
    if (!allowed(origin)) return answer(403)
    if (request.method === 'OPTIONS') return answer(204)

    const { pathname } = new URL(request.url)
    if (pathname === '/key' && request.method === 'GET') return answer(200, (await serverKeys(env)).publicKey)

    const id = /^\/device\/([0-9a-f-]{36})$/.exec(pathname)?.[1]
    if (!id) return answer(404)
    const device = env.DEVICE.get(env.DEVICE.idFromName(id))
    if (request.method === 'DELETE') {
      await device.remove()
      return answer(204)
    }
    if (request.method !== 'PUT') return answer(405)
    const body = await request.text()
    if (body.length > MAX_BYTES) return answer(413)
    let raw: unknown
    try { raw = JSON.parse(body) } catch { return answer(400) }
    const data = parseDevice(raw, Date.now())
    if (!data) return answer(400)
    await device.save(data)
    return answer(204)
  },
}
