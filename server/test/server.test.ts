import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import worker, { Device, Keys } from '../src/index'
import { LATE, messageOf, parseDevice, split } from '../src/schedule'
import { authorization, createKeys, encrypt, fromBase64Url, toBase64Url } from '../src/webpush'

// RFC 8291, bölüm 5'teki örnek
const RFC = {
  text: 'When I grow up, I want to be a watermelon',
  serverPublic: 'BP4z9KsN6nGRTbVYI_c7VJSPQTBtkgcy27mlmlMoZIIgDll6e3vCYLocInmYWAmS6TlzAC8wEqKK6PBru3jl7A8',
  serverPrivate: 'yfWPiYE-n46HLnH0KqZOF1fJJU3MYrct3AELtAQ-oRw',
  keys: { p256dh: 'BCVxsr7N_eNgVRqvHtD0zTZsEc6-VV-JvLexhqUzORcxaOzi6-AYWXvTBHm4bjyPjs7Vd8pZGH6SRpkNtoIAiw4', auth: 'BTBZMqHH6r4Tts7J_aSIgg' },
  salt: 'DGv6ra1nlYgDCS1FRnbzlw',
  body: 'DGv6ra1nlYgDCS1FRnbzlwAAEABBBP4z9KsN6nGRTbVYI_c7VJSPQTBtkgcy27mlmlMoZIIgDll6e3vCYLocInmYWAmS6TlzAC8wEqKK6PBru3jl7A_yl95bQpu6cVPTpK4Mqgkf1CXztLVBSt2Ks3oZwbuwXPXLWyouBWLVWGNWQexSgSxsj_Qulcy4a-fN',
}

describe('web push', () => {
  it("içeriği RFC 8291'deki örnekle birebir aynı şifreler", async () => {
    const raw = fromBase64Url(RFC.serverPublic)
    const jwk = { kty: 'EC', crv: 'P-256', x: toBase64Url(raw.slice(1, 33)), y: toBase64Url(raw.slice(33)) }
    const EC = { name: 'ECDH', namedCurve: 'P-256' }
    const pair = {
      publicKey: await crypto.subtle.importKey('jwk', jwk, EC, true, []),
      privateKey: await crypto.subtle.importKey('jwk', { ...jwk, d: RFC.serverPrivate }, EC, true, ['deriveBits']),
    }
    expect(toBase64Url(await encrypt(RFC.text, RFC.keys, { pair, salt: fromBase64Url(RFC.salt) }))).toBe(RFC.body)
  })

  it('imza açık anahtarla doğrulanır ve doğru servise yazılır', async () => {
    const keys = await createKeys()
    const now = Date.UTC(2026, 11, 26, 12)
    const [, token = '', k] = /^vapid t=(.+), k=(.+)$/.exec(await authorization('https://web.push.apple.com/abc', keys, 'https://ornek.test/', now)) ?? []
    expect(k).toBe(keys.publicKey)
    const [head, claims, signature] = token.split('.') as [string, string, string]
    expect(JSON.parse(new TextDecoder().decode(fromBase64Url(claims)))).toEqual({ aud: 'https://web.push.apple.com', exp: now / 1000 + 43_200, sub: 'https://ornek.test/' })
    const key = await crypto.subtle.importKey('raw', fromBase64Url(keys.publicKey), { name: 'ECDSA', namedCurve: 'P-256' }, false, ['verify'])
    expect(await crypto.subtle.verify({ name: 'ECDSA', hash: 'SHA-256' }, key, fromBase64Url(signature), new TextEncoder().encode(`${head}.${claims}`))).toBe(true)
  })
})

const NOW = Date.UTC(2026, 11, 26, 12)
const item = (at: number, tag = 'su') => ({ at, title: 'Su molası', body: 'Bir süredir su girmedin.', tag, url: 'https://dartaggnan.github.io/deadhang/#/' })
const subscription = { endpoint: 'https://web.push.apple.com/abc', keys: RFC.keys }

describe('liste denetimi', () => {
  it('zaman sırasına koyar, çoktan geçmişi atar', () => {
    expect(parseDevice({ subscription, items: [item(NOW + 9000), item(NOW + 1000), item(NOW - LATE - 1)] }, NOW)?.items.map((i) => i.at)).toEqual([NOW + 1000, NOW + 9000])
  })
  it.each([
    'http://web.push.apple.com/a', 'https://ornek.test/a', 'https://web.push.apple.com.ornek.test/a',
    'https://web.push.apple.com:8080/a', 'https://127.0.0.1/a', 'bozuk',
  ])('bilinmeyen adres reddedilir: %s', (endpoint) => {
    expect(parseDevice({ subscription: { ...subscription, endpoint }, items: [] }, NOW)).toBeNull()
  })
  it('bozuk içerik reddedilir', () => {
    for (const raw of [null, {}, { subscription }, { subscription, items: [{ at: NOW }] }, { subscription, items: [{ ...item(NOW), url: 'javascript:1' }] },
      { subscription, items: [item(NOW + 40 * 86_400_000)] }, { subscription, items: Array(101).fill(item(NOW)) }, { subscription: { ...subscription, keys: {} }, items: [] }]) {
      expect(parseDevice(raw, NOW)).toBeNull()
    }
  })
  it('vakti gelen ile kalan ayrılır; çok gecikmiş olan gösterilmez', () => {
    const { due, rest } = split([item(NOW - LATE), item(NOW - 5000), item(NOW + 60_000)], NOW)
    expect([due.map((i) => i.at), rest.map((i) => i.at)]).toEqual([[NOW - 5000], [NOW + 60_000]])
  })
  it("iPhone'un doğrudan gösterebildiği biçimde yazılır", () => {
    expect(JSON.parse(messageOf(item(NOW)))).toMatchObject({ web_push: 8030, notification: { title: 'Su molası', navigate: item(NOW).url } })
  })
})

/** Cloudflare ortamının taklidi: bellekte depo, zamanı gelince elle çalıştırılan alarm. */
function fakeEnv() {
  const objects = new Map<string, { object: any; store: Map<string, any>; alarm: number | null }>()
  const env: any = {}
  const space = (Type: any) => ({
    idFromName: (name: string) => name,
    get: (id: string) => {
      let found = objects.get(id)
      if (!found) {
        const entry = { store: new Map<string, any>(), alarm: null as number | null, object: null as any }
        entry.object = new Type({
          blockConcurrencyWhile: (f: () => unknown) => f(),
          storage: {
            get: async (k: string) => structuredClone(entry.store.get(k)), put: async (k: string, v: unknown) => void entry.store.set(k, structuredClone(v)),
            deleteAll: async () => entry.store.clear(), setAlarm: async (at: number) => { entry.alarm = at }, deleteAlarm: async () => { entry.alarm = null },
          },
        }, env)
        objects.set(id, (found = entry))
      }
      return found.object
    },
  })
  env.DEVICE = space(Device)
  env.KEYS = space(Keys)
  return { env, objects }
}

const ID = '3f0e1f7e-5a53-4a4f-8c36-0d8f3f0c9a11'
const APP = 'https://dartaggnan.github.io'

describe('sunucu', () => {
  let fake: ReturnType<typeof fakeEnv>
  const call = (path: string, init: RequestInit = {}, origin = APP) =>
    worker.fetch(new Request(`https://sunucu.test${path}`, { ...init, headers: { Origin: origin } }), fake.env)
  const save = (items: unknown[]) => call(`/device/${ID}`, { method: 'PUT', body: JSON.stringify({ subscription, items }) })
  const device = () => fake.objects.get(ID)!
  const ring = async () => { vi.setSystemTime(device().alarm!); device().alarm = null; await device().object.alarm() }
  let push: ReturnType<typeof vi.fn>

  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'], now: NOW })
    fake = fakeEnv()
    push = vi.fn(async () => new Response(null, { status: 201 }))
    vi.stubGlobal('fetch', push)
  })
  afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals() })

  it('anahtarı bir kez üretir; yalnızca uygulamanın adresinden gelen istek kabul edilir', async () => {
    const key = await (await call('/key')).text()
    expect(fromBase64Url(key)).toHaveLength(65)
    expect(await (await call('/key')).text()).toBe(key)
    expect((await call('/key', {}, 'https://ornek.test')).status).toBe(403)
    expect((await call('/baska')).status).toBe(404)
    expect((await call(`/device/${ID}`, { method: 'PUT', body: '{' })).status).toBe(400)
  })

  it('her bildirimi vaktinde bir kez gönderir, sonra susar', async () => {
    expect((await save([item(NOW + 60_000), item(NOW + 120_000, 'antrenman')])).status).toBe(204)
    expect(device().alarm).toBe(NOW + 60_000)
    await ring()
    expect(push).toHaveBeenCalledTimes(1)
    expect(push.mock.calls[0]![1].headers).toMatchObject({ Topic: 'su'.padEnd(32, '-'), 'Content-Encoding': 'aes128gcm' })
    expect(device().alarm).toBe(NOW + 120_000)
    await ring()
    expect(push).toHaveBeenCalledTimes(2)
    expect(device().alarm).toBeNull()
  })

  it('yeni liste eskisinin yerine geçer: su girilince hatırlatma ileri kayar', async () => {
    await save([item(NOW + 60_000)])
    await save([item(NOW + 900_000)])
    expect(device().alarm).toBe(NOW + 900_000)
    await save([])
    expect(device().alarm).toBeNull()
  })

  it('gönderim sürerken gelen yeni listeyi ezmez', async () => {
    await save([item(NOW + 60_000)])
    push.mockImplementation(async () => { await save([item(NOW + 900_000)]); return new Response(null, { status: 201 }) })
    await ring()
    expect(device().store.get('device').items.map((i: { at: number }) => i.at)).toEqual([NOW + 900_000])
    expect(device().alarm).toBe(NOW + 900_000)
  })

  it('servis geçici hata verirse bir dakika sonra yeniden dener, geciken düşer', async () => {
    await save([item(NOW + 60_000)])
    push.mockImplementation(async () => new Response(null, { status: 503 }))
    await ring()
    expect(device().alarm).toBe(NOW + 120_000)
    for (let i = 0; i < 20 && device().alarm; i++) await ring()
    expect(device().alarm).toBeNull()
    expect(push.mock.calls.length).toBeLessThanOrEqual(11)
  })

  it('abonelik kapanmışsa veya uygulama silerse cihazdan iz kalmaz', async () => {
    await save([item(NOW + 60_000)])
    push.mockImplementation(async () => new Response(null, { status: 410 }))
    await ring()
    expect([device().store.size, device().alarm]).toEqual([0, null])
    await save([item(NOW + 900_000)])
    expect((await call(`/device/${ID}`, { method: 'DELETE' })).status).toBe(204)
    expect([device().store.size, device().alarm]).toEqual([0, null])
  })
})
