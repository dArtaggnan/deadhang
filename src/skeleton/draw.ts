/** Nokta dizilerinden yumuşak SVG yolları. */
import { along, type Vec } from './rig'

export type Pt = readonly [number, number]
const n = (v: number) => v.toFixed(2)

/** Noktalardan geçen kapalı, yumuşak eğri (Catmull-Rom). */
export function smooth(points: Vec[], tension = 1): string {
  const len = points.length
  let d = `M${n(points[0]!.x)} ${n(points[0]!.y)}`
  for (let i = 0; i < len; i++) {
    const p0 = points[(i - 1 + len) % len]!
    const p1 = points[i]!
    const p2 = points[(i + 1) % len]!
    const p3 = points[(i + 2) % len]!
    const k = tension / 6
    d += `C${n(p1.x + (p2.x - p0.x) * k)} ${n(p1.y + (p2.y - p0.y) * k)} ${n(p2.x - (p3.x - p1.x) * k)} ${n(p2.y - (p3.y - p1.y) * k)} ${n(p2.x)} ${n(p2.y)}`
  }
  return d + 'Z'
}

/** Kemik üzerindeki [boyunca, öne] noktalarını dünyaya taşır. */
export const onBone = (origin: Vec, angle: number, pts: readonly Pt[], s = 1) =>
  pts.map(([u, v]) => along(origin, angle, u, v, s))

/** Işık yukarıdan: kenarın baktığı yöne göre gölge payı (0-1). Yan yüzlerde de ince bir gölge kalır, uzuv yuvarlak durur. */
export const shadeOf = (nx: number, ny: number) => 0.3 + 0.7 * Math.max(0, ny / (Math.hypot(nx, ny) || 1))

/**
 * Uzvun iki kenarındaki gölge şeritleri. `at` [boyunca, öne] noktasını dünyaya taşır.
 * Kenarın yönü yere döndükçe şerit genişler; parça sayısı değişmez.
 */
export function rims(pts: readonly Pt[], at: (u: number, v: number) => Vec): string {
  return ([1, -1] as const).map((side) => {
    const edge = pts.filter(([, v]) => v * side > 0.8).sort((a, b) => a[0] - b[0])
    const inner = edge.map(([u, v]) => {
      const [c, p] = [at(u, 0), at(u, v)]
      return at(u, v * (1 - 0.62 * shadeOf(p.x - c.x, p.y - c.y)))
    })
    return smooth([...edge.map(([u, v]) => at(u, v)), ...inner.reverse()], 0.8)
  }).join('')
}

export const circle = (c: Vec, r: number) =>
  `M${n(c.x - r)} ${n(c.y)}a${n(r)} ${n(r)} 0 1 0 ${n(r * 2)} 0a${n(r)} ${n(r)} 0 1 0 ${n(-r * 2)} 0Z`
