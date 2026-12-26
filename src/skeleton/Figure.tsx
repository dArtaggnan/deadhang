import { useEffect, useMemo, useRef } from 'react'
import { drawBody, type Group } from './body'
import { durationOf, sample, type Motion } from './motion'
import type { Muscle } from './muscles'

const ASPECT = 4 / 3
const PAD = 9
/** face: duvarın derinlik hissi veren açık yüzü; uzak el ona basar */
const WALL = { face: 4, w: 9 }

const framesCache = new WeakMap<Motion, { x: number; y: number; w: number; h: number }>()

/** Hareketin tamamını içine alan, sabit oranlı çerçeve. */
export function viewBoxOf(m: Motion) {
  const cached = framesCache.get(m)
  if (cached) return cached
  let [x0, y0, x1, y1] = [Infinity, Infinity, -Infinity, -Infinity]
  for (let i = 0; i < 24; i++) {
    for (const g of groupsAt(m, (durationOf(m) * i) / 24)) {
      for (const s of g.shapes) {
        const nums = s.d.match(/-?\d+\.\d+/g)!.map(Number)
        // Daire yolu: sol nokta ve yarıçap
        if (s.d.includes('a')) {
          const [x, y, r] = nums as [number, number, number]
          nums.splice(0, nums.length, x, y - r, x + 2 * r, y + r)
        }
        for (let k = 0; k < nums.length; k += 2) {
          x0 = Math.min(x0, nums[k]!); x1 = Math.max(x1, nums[k]!)
          y0 = Math.min(y0, nums[k + 1]!); y1 = Math.max(y1, nums[k + 1]!)
        }
      }
    }
  }
  if (m.ground) y1 = Math.max(y1, 4)
  for (const p of m.props ?? []) {
    if (p.kind === 'wall') { x1 = Math.max(x1, p.x + WALL.face + WALL.w); continue }
    x0 = Math.min(x0, p.x); x1 = Math.max(x1, p.x + p.w); y0 = Math.min(y0, -p.top)
  }
  if (m.bar !== undefined) y0 = Math.min(y0, m.bar - 6)
  x0 -= PAD; x1 += PAD; y0 -= PAD; y1 += PAD
  let w = x1 - x0
  let h = y1 - y0
  if (w / h < ASPECT) { x0 -= (h * ASPECT - w) / 2; w = h * ASPECT }
  // Yatay hareketlerde zemin aşağıda kalsın, boşluk başın üstüne gelsin
  else { y0 -= (w / ASPECT - h) * (m.ground ? 0.72 : 0.5); h = w / ASPECT }
  const box = { x: x0, y: y0, w, h }
  framesCache.set(m, box)
  return box
}

export interface PropRect { className: string; x: number; y: number; width: number; height: number }

/** Zemin dışındaki nesneler; figürün arkasına çizilir. */
export function propRects(m: Motion): PropRect[] {
  const box = viewBoxOf(m)
  const rects: PropRect[] = []
  if (m.bar !== undefined) rects.push({ className: 'prop-bar', x: box.x, y: m.bar - 2.2, width: box.w, height: 4.4 })
  const floor = m.ground ? 0 : box.y + box.h
  for (const p of m.props ?? []) {
    if (p.kind === 'wall') {
      rects.push({ className: 'prop-leg', x: p.x, y: box.y, width: WALL.face, height: floor - box.y })
      rects.push({ className: 'prop-bar', x: p.x + WALL.face, y: box.y, width: WALL.w, height: floor - box.y })
      continue
    }
    const [slab, leg, inset] = p.kind === 'bench' ? [7, 5, 4] : [4.4, 4.4, 10]
    for (const x of [p.x + inset, p.x + p.w - inset - leg]) {
      rects.push({ className: 'prop-leg', x, y: -p.top + slab, width: leg, height: floor + p.top - slab })
    }
    rects.push({ className: 'prop-bar', x: p.x, y: -p.top, width: p.w, height: slab })
  }
  return rects
}

export function groupsAt(m: Motion, seconds: number): Group[] {
  const { body, breath, planted } = sample(m, seconds)
  return drawBody(body, { breath, hand: m.hand, planted })
}

interface Props {
  motion: Motion
  primary: readonly Muscle[]
  secondary?: readonly Muscle[]
  label: string
  /** 1 normal, 0.4 yavaş */
  speed?: number
  playing?: boolean
  /** Verilirse o andaki sabit poz çizilir */
  at?: number
}

export function Figure({ motion, primary, secondary = [], label, speed = 1, playing = true, at }: Props) {
  const svg = useRef<SVGSVGElement>(null)
  const clock = useRef(0)
  const start = at ?? 0
  const groups = useMemo(() => groupsAt(motion, start), [motion, start])
  const box = viewBoxOf(motion)

  useEffect(() => {
    const root = svg.current
    if (!root || at !== undefined || !playing) return
    const paths = [...root.querySelectorAll<SVGPathElement>('[data-shape]')]
    const edges = [...root.querySelectorAll<SVGPathElement>('[data-edge]')]
    let raf = 0
    let last = 0
    const tick = (now: number) => {
      // Sekme arkada kaldıysa büyük sıçrama olmasın
      if (last) clock.current += (Math.min(now - last, 100) / 1000) * speed
      last = now
      let i = 0
      groupsAt(motion, clock.current).forEach((g, gi) => {
        edges[gi]!.setAttribute('d', edgeOf(g))
        for (const s of g.shapes) paths[i++]!.setAttribute('d', s.d)
      })
      raf = requestAnimationFrame(tick)
    }
    // Yalnızca ekranda görünen figürler çalışır
    const observer = new IntersectionObserver(([entry]) => {
      cancelAnimationFrame(raf)
      last = 0
      if (entry!.isIntersecting) raf = requestAnimationFrame(tick)
    })
    observer.observe(root)
    return () => {
      observer.disconnect()
      cancelAnimationFrame(raf)
    }
  }, [motion, playing, speed, at])

  const tone = (muscle?: Muscle) =>
    muscle && primary.includes(muscle) ? ' primary' : muscle && secondary.includes(muscle) ? ' secondary' : ''

  return (
    <svg ref={svg} className="figure" viewBox={`${box.x} ${box.y} ${box.w} ${box.h}`} role="img" aria-label={label}>
      {propRects(motion).map((r, i) => <rect key={i} {...r} />)}
      {groups.map((g) => (
        <g key={g.id} className={g.far ? 'far' : undefined}>
          <path data-edge="" className="edge" d={edgeOf(g)} />
          {g.shapes.map((s, i) => (
            <path key={i} data-shape="" className={s.tone + tone(s.muscle)} d={s.d} />
          ))}
        </g>
      ))}
      {motion.ground && <rect className="prop-ground" x={box.x} y={0} width={box.w} height={3} />}
    </svg>
  )
}

const edgeOf = (g: Group) => g.shapes.filter((s) => s.tone !== 'belly').map((s) => s.d).join('')

