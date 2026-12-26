import { useState, type PointerEvent } from 'react'
import { fromDay } from '../logic/day'
import { formatNumber } from '../logic/number'
import type { Point } from '../logic/profile'

const dateFormat = new Intl.DateTimeFormat('tr-TR', { day: 'numeric', month: 'short' })
const withYear = new Intl.DateTimeFormat('tr-TR', { day: 'numeric', month: 'short', year: 'numeric' })
export const formatDate = (day: string) => {
  const date = fromDay(day)
  return (date.getFullYear() === new Date().getFullYear() ? dateFormat : withYear).format(date)
}

/** Noktaları kutuya yerleştirir. Yatay eksen gerçek tarihtir; aralıklı ölçümler aralıklı durur. */
function place(points: Point[], width: number, height: number, pad: number) {
  const times = points.map((p) => fromDay(p.day).getTime())
  const [from, to] = [times[0]!, times.at(-1)!]
  const values = points.map((p) => p.value)
  const [low, high] = [Math.min(...values), Math.max(...values)]
  return points.map((p, i) => ({
    x: to === from ? width / 2 : pad + ((times[i]! - from) / (to - from)) * (width - 2 * pad),
    y: high === low ? height / 2 : height - pad - ((p.value - low) / (high - low)) * (height - 2 * pad),
  }))
}
const line = (at: { x: number; y: number }[]) => `M${at.map((p) => `${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join('L')}`

/** Karttaki küçük gidişat çizgisi; ayrıntı pencerede. */
export function Sparkline({ points }: { points: Point[] }) {
  if (points.length < 2) return null
  const at = place(points, 96, 40, 6)
  return (
    <svg className="sparkline" viewBox="0 0 96 40" aria-hidden="true">
      <path d={line(at)} />
      <circle cx={at.at(-1)!.x} cy={at.at(-1)!.y} r="4" />
    </svg>
  )
}

/** Tek ölçünün zaman çizgisi. Parmağın veya imlecin altındaki noktanın değeri üstte yazar; hepsi altta listede de vardır. */
export function TrendChart({ points, unit, name }: { points: Point[]; unit: string; name: string }) {
  const [picked, setPicked] = useState<number | null>(null)
  if (points.length < 2) return null
  const [width, height] = [330, 150]
  const at = place(points, width, height, 12)
  const values = points.map((p) => p.value)
  const index = Math.min(picked ?? points.length - 1, points.length - 1)
  const [shown, spot] = [points[index]!, at[index]!]

  function pick(e: PointerEvent<SVGSVGElement>) {
    const box = e.currentTarget.getBoundingClientRect()
    const x = ((e.clientX - box.left) / box.width) * width
    setPicked(at.reduce((best, p, i) => (Math.abs(p.x - x) < Math.abs(at[best]!.x - x) ? i : best), 0))
  }

  return (
    <figure className="trend">
      <figcaption><b>{formatNumber(shown.value)}</b> {unit}<span>{formatDate(shown.day)}</span></figcaption>
      <svg
        viewBox={`0 0 ${width} ${height}`}
        role="img"
        aria-label={`${name}: ${formatDate(points[0]!.day)} ${formatNumber(values[0]!)} ${unit}, ${formatDate(points.at(-1)!.day)} ${formatNumber(values.at(-1)!)} ${unit}`}
        onPointerDown={pick}
        onPointerMove={pick}
        onPointerLeave={() => setPicked(null)}
      >
        <path className="grid" d={`M0 12H${width}M0 ${height - 12}H${width}`} />
        {picked !== null && <path className="grid" d={`M${spot.x} 0V${height}`} />}
        <path className="line" d={line(at)} />
        {points.length <= 20 && at.map((p, i) => <circle key={points[i]!.day} cx={p.x} cy={p.y} r="3" />)}
        <circle className="picked" cx={spot.x} cy={spot.y} r="5.5" />
      </svg>
      <p><span>{formatDate(points[0]!.day)}</span><span>En düşük {formatNumber(Math.min(...values))}, en yüksek {formatNumber(Math.max(...values))}</span><span>{formatDate(points.at(-1)!.day)}</span></p>
    </figure>
  )
}
