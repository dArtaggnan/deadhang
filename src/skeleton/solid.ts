/**
 * Üç boyutlu gövde parçaları: bir eksen boyunca dizilmiş elips halkalar ekrana izdüşürülür.
 * Kaslar yüzeye açıyla yerleştirilir; arkaya dönen kısım silüette kaybolur, parça sayısı değişmez.
 * Bakış uzayı: x sağa, y aşağı, z izleyene doğru.
 */
import { shadeOf, smooth, type Pt } from './draw'
import type { Vec } from './rig'

export type V3 = readonly [number, number, number]
export const plus = (a: V3, b: V3, k = 1): V3 => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k]
export const minus = (a: V3, b: V3): V3 => plus(a, b, -1)
export const mix = (a: V3, b: V3, t: number): V3 => plus(a, minus(b, a), t)
const dot = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
export const unit = (a: V3): V3 => { const l = Math.hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l] }
export const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]
export const flat = (p: V3): Vec => ({ x: p[0], y: p[1] })

/** u: eksen boyunca yer; a ve b: halkanın yarı eksenleri */
export interface Ring { u: number; c: V3; a: V3; b: V3 }
/** [u, a yarıçapı, b yarıçapı, b yönünde kayma] */
export type Profile = readonly (readonly [number, number, number, number?])[]

/** Halkaların arasını yumuşak eğriyle doldurur: kenarda köşe kalmaz */
export function fine(p: Profile, n = 3): Profile {
  const at = (i: number) => p[Math.max(0, Math.min(p.length - 1, i))]!
  return p.flatMap((q, i) => i === p.length - 1 ? [q] : Array.from({ length: n }, (_, k) => {
    const t = k / n
    const [a, b, c, d] = [at(i - 1), q, at(i + 1), at(i + 2)]
    const curve = (j: 1 | 2 | 3) => {
      const [w, x, y, z] = [a[j] ?? 0, b[j] ?? 0, c[j] ?? 0, d[j] ?? 0]
      return x + 0.5 * t * (y - w + t * (2 * w - 5 * x + 4 * y - z + t * (3 * (x - y) + z - w)))
    }
    return [b[0] + (c[0] - b[0]) * t, Math.max(0.5, curve(1)), Math.max(0.5, curve(2)), curve(3)] as const
  }))
}

/** Kemik boyunca halkalar. `ref`: açının 0 olduğu yön (kemiğe dik bileşeni alınır), 90 derece `side` yanıdır. */
export function tube(from: V3, to: V3, ref: V3, profile: Profile, flip: 1 | -1 = 1): Ring[] {
  const dir = unit(minus(to, from))
  const b = unit(plus(ref, dir, -dot(ref, dir)))
  const side = cross(dir, b)
  return profile.map(([u, ra, rb, shift = 0]) => ({
    u, c: plus(plus(from, dir, u), b, shift),
    a: [b[0] * rb, b[1] * rb, b[2] * rb], b: [side[0] * ra * flip, side[1] * ra * flip, side[2] * ra * flip],
  }))
}

const RAD = Math.PI / 180
const N = 24
const TURN = Array.from({ length: N }, (_, i) => [Math.cos((i / N) * 2 * Math.PI), Math.sin((i / N) * 2 * Math.PI)] as const)
const ringPoints = (r: Ring): Vec[] =>
  TURN.map(([c, s]) => ({ x: r.c[0] + r.a[0] * c + r.b[0] * s, y: r.c[1] + r.a[1] * c + r.b[1] * s }))

/** Dışbükey zarf (monoton zincir) */
function hull(points: Vec[]): Vec[] {
  const p = [...points].sort((a, b) => a.x - b.x || a.y - b.y)
  const half = (list: Vec[]) => {
    const out: Vec[] = []
    for (const q of list) {
      while (out.length > 1) {
        const [a, b] = [out[out.length - 2]!, out[out.length - 1]!]
        if ((b.x - a.x) * (q.y - a.y) - (b.y - a.y) * (q.x - a.x) > 0) break
        out.pop()
      }
      out.push(q)
    }
    return out.slice(0, -1)
  }
  return [...half(p), ...half(p.reverse())]
}
/** Küçük parçalar için seyrek daire */
const ROUND = TURN.filter((_, i) => i % 2 === 0)
const polygon = (p: Vec[]) => 'M' + p.map((q) => `${q.x.toFixed(2)} ${q.y.toFixed(2)}`).join('L') + 'Z'

/** Halkanın izleyene dönük açısı */
const facingOf = (a: V3, b: V3) => Math.atan2(b[2] / dot(b, b), a[2] / dot(a, a))
const onRing = ({ c, a, b }: Ring, t: number): Vec => {
  const [cos, sin] = [Math.cos(t), Math.sin(t)]
  return { x: c[0] + a[0] * cos + b[0] * sin, y: c[1] + a[1] * cos + b[1] * sin }
}
/** Bütün parçalar aynı yöne dönmeli: ters yönlü iki parça üst üste binince delik açılır */
const oriented = (p: Vec[]) => {
  const area = p.reduce((sum, q, i) => { const n = p[(i + 1) % p.length]!; return sum + q.x * n.y - n.x * q.y }, 0)
  return polygon(area < 0 ? [...p].reverse() : p)
}

/**
 * Halkaların silüeti: komşu halkaların kenar noktaları arasında dörtgenler. Bakışa doğru uzanan parçada
 * uçlar da görünür; bunun için asıl halkaların (`fine` öncesi) elipsleri eklenir.
 */
export function outline(rings: Ring[]): string {
  const sides = rings.map((r) => {
    const f = facingOf(r.a, r.b)
    return [onRing(r, f + Math.PI / 2), onRing(r, f - Math.PI / 2)] as const
  })
  const strips = sides.slice(1).map((q, i) => oriented([sides[i]![0], q[0], q[1], sides[i]![1]]))
  const discs = rings.filter((_, i) => i % 3 === 0 || i === rings.length - 1).map((r) => oriented(ringPoints(r)))
  return strips.join('') + discs.join('')
}

/** Kürelerin ortak zarfı: ayakkabı ve avuç için */
export const blob = (balls: readonly (readonly [V3, number])[]) =>
  polygon(hull(balls.flatMap(([c, r]) => ROUND.map(([x, y]) => ({ x: c[0] + x * r, y: c[1] + y * r })))))

/** Yerdeki gölge: bakış açısıyla basılmış daireler */
export const oblate = (balls: readonly (readonly [V3, number])[]) =>
  polygon(hull(balls.flatMap(([c, r]) => ROUND.map(([x, y]) => ({ x: c[0] + x * r, y: c[1] + y * r * 0.34 })))))

const ringAt = (rings: Ring[], u: number): Ring => {
  let i = 1
  while (i < rings.length - 1 && rings[i]!.u < u) i++
  const [p, q] = [rings[i - 1]!, rings[i]!]
  const t = Math.max(0, Math.min(1, (u - p.u) / (q.u - p.u)))
  return { u, c: mix(p.c, q.c, t), a: mix(p.a, q.a, t), b: mix(p.b, q.b, t) }
}

/** Parçanın iki kenarındaki gölge: yere bakan kenarda genişler */
export function rim(rings: Ring[], from = -Infinity, to = Infinity): string {
  const part = rings.filter((r) => r.u >= from && r.u <= to)
  return [1, -1].map((side) => {
    const [outer, inner]: [Vec[], Vec[]] = [[], []]
    for (const { c, a, b } of part) {
      const facing = facingOf(a, b)
      const at = (t: number): Vec => ({ x: c[0] + a[0] * Math.cos(t) + b[0] * Math.sin(t), y: c[1] + a[1] * Math.cos(t) + b[1] * Math.sin(t) })
      const p = at(facing + side * 1.5)
      outer.push(p)
      const w = Math.max(0, shadeOf(p.x - c[0], p.y - c[1]) - 0.3) / 0.7
      inner.push(at(facing + side * (1.5 - 1.2 * w)))
    }
    return smooth([...outer, ...inner.reverse()], 0.8)
  }).join('')
}

const INSET = 0.6
/** Yüzeydeki kas: [u, açı]. Görünmeyen açılar silüet çizgisine toplanır. */
export function patch(rings: Ring[], pts: readonly Pt[]): string {
  const middle = pts.reduce((sum, p) => sum + p[1], 0) / pts.length
  let seen = false
  const line = pts.map(([u, deg]) => {
    const { c, a, b } = ringAt(rings, u)
    const facing = facingOf(a, b)
    // Kas bütün olarak hangi yandaysa gizli noktaları da o yandaki silüete toplanır
    let off = middle * RAD - facing
    off += (deg - middle) * RAD - Math.round(off / (2 * Math.PI)) * 2 * Math.PI
    if (Math.abs(off) < 1.5) seen = true
    const t = facing + Math.max(-1.5, Math.min(1.5, off))
    const [x, y] = [a[0] * Math.cos(t) + b[0] * Math.sin(t), a[1] * Math.cos(t) + b[1] * Math.sin(t)]
    // Kasın kenar çizgisi silüetten taşmasın
    const k = 1 - INSET / Math.max(Math.hypot(x, y), 2 * INSET)
    return { x: c[0] + x * k, y: c[1] + y * k }
  })
  // Bütünüyle arkada kalan kas çizilmez; yoksa kenarda ince bir çizgi bırakır
  return seen ? smooth(line) : `M${line[0]!.x.toFixed(2)} ${line[0]!.y.toFixed(2)}Z`
}
