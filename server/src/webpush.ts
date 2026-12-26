/**
 * Web Push: içeriği telefonun anahtarıyla şifreler (RFC 8291, aes128gcm) ve isteği imzalar (VAPID, RFC 8292).
 * Yalnızca WebCrypto kullanır; Cloudflare'de ve testte aynı kod çalışır.
 */
export interface Subscription {
  endpoint: string
  keys: { p256dh: string; auth: string }
}

type Bytes = Uint8Array<ArrayBuffer>
const text = new TextEncoder()
const EC = { name: 'ECDH', namedCurve: 'P-256' } as const
const SIGN = { name: 'ECDSA', namedCurve: 'P-256' } as const

export function toBase64Url(bytes: Uint8Array): string {
  let s = ''
  for (const b of bytes) s += String.fromCharCode(b)
  return btoa(s).replaceAll('+', '-').replaceAll('/', '_').replaceAll('=', '')
}
export const fromBase64Url = (s: string): Bytes =>
  Uint8Array.from(atob(s.replaceAll('-', '+').replaceAll('_', '/')), (c) => c.charCodeAt(0))

function join(...parts: Uint8Array[]): Bytes {
  const out = new Uint8Array(parts.reduce((n, p) => n + p.length, 0))
  let at = 0
  for (const p of parts) { out.set(p, at); at += p.length }
  return out
}

async function derive(secret: Bytes, salt: Bytes, info: Uint8Array, length: number): Promise<Bytes> {
  const key = await crypto.subtle.importKey('raw', secret, 'HKDF', false, ['deriveBits'])
  return new Uint8Array(await crypto.subtle.deriveBits({ name: 'HKDF', hash: 'SHA-256', salt, info: join(info) }, key, length * 8))
}

/** `fixed` yalnızca testte verilir: RFC 8291'deki örnek aynı anahtar ve tuzla karşılaştırılır. */
export async function encrypt(message: string, keys: Subscription['keys'], fixed?: { pair: CryptoKeyPair; salt: Bytes }): Promise<Bytes> {
  const pair = fixed?.pair ?? ((await crypto.subtle.generateKey(EC, true, ['deriveBits'])) as CryptoKeyPair)
  const salt = fixed?.salt ?? crypto.getRandomValues(new Uint8Array(16))
  const phone = fromBase64Url(keys.p256dh)
  const own = new Uint8Array((await crypto.subtle.exportKey('raw', pair.publicKey)) as ArrayBuffer)
  const phoneKey = await crypto.subtle.importKey('raw', phone, EC, false, [])
  const withPhone = { name: 'ECDH', public: phoneKey } // ayrı değişken: Cloudflare'in tipleri bu alanı "$public" diye tanıyor
  const shared = new Uint8Array(await crypto.subtle.deriveBits(withPhone, pair.privateKey, 256))
  const secret = await derive(shared, fromBase64Url(keys.auth), join(text.encode('WebPush: info\0'), phone, own), 32)
  const contentKey = await derive(secret, salt, text.encode('Content-Encoding: aes128gcm\0'), 16)
  const nonce = await derive(secret, salt, text.encode('Content-Encoding: nonce\0'), 12)
  const aes = await crypto.subtle.importKey('raw', contentKey, 'AES-GCM', false, ['encrypt'])
  // 0x02: tek ve son kayıt
  const body = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv: nonce }, aes, join(text.encode(message), new Uint8Array([2]))))
  const size = new Uint8Array([0, 0, 16, 0, own.length]) // kayıt boyu 4096, anahtar uzunluğu
  return join(salt, size, own, body)
}

export interface ServerKeys { publicKey: string; privateKey: JsonWebKey }

export async function createKeys(): Promise<ServerKeys> {
  const pair = (await crypto.subtle.generateKey(SIGN, true, ['sign', 'verify'])) as CryptoKeyPair
  return {
    publicKey: toBase64Url(new Uint8Array((await crypto.subtle.exportKey('raw', pair.publicKey)) as ArrayBuffer)),
    privateKey: (await crypto.subtle.exportKey('jwk', pair.privateKey)) as JsonWebKey,
  }
}

/** Bildirim servisine kim olduğumuzu gösteren imza. `contact` kişisel bilgi değil, uygulamanın adresidir. */
export async function authorization(endpoint: string, keys: ServerKeys, contact: string, now: number): Promise<string> {
  const part = (o: object) => toBase64Url(text.encode(JSON.stringify(o)))
  const claims = { aud: new URL(endpoint).origin, exp: Math.floor(now / 1000) + 12 * 3600, sub: contact }
  const unsigned = `${part({ typ: 'JWT', alg: 'ES256' })}.${part(claims)}`
  const { d, x, y } = keys.privateKey
  const key = await crypto.subtle.importKey('jwk', { kty: 'EC', crv: 'P-256', d, x, y }, SIGN, false, ['sign'])
  const signature = new Uint8Array(await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, key, text.encode(unsigned)))
  return `vapid t=${unsigned}.${toBase64Url(signature)}, k=${keys.publicKey}`
}
