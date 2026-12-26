import { Fragment, useEffect, useMemo, useRef } from 'react'
import { FRAMES } from '../data/frames'
import { MOTIONS } from '../data/motions'
import { drawBody, drawShadow, type Group } from './body'
import { durationOf, sample, type Motion } from './motion'
import type { Muscle } from './muscles'
import { FAR } from './rig'

const ASPECT = 4 / 3
const PAD = 9
/** face: duvarın derinlik hissi veren açık yüzü; uzak el ona basar */
const WALL = { face: 4, w: 9 }

interface Box { x: number; y: number; w: number; h: number }
const known = new Map<Motion, Box>(Object.entries(MOTIONS).flatMap(([id, m]) => {
  const f = FRAMES[id]
  return f ? [[m, { x: f[0], y: f[1], w: f[2], h: f[3] }] as const] : []
}))

/** Hareketin tamamını içine alan, sabit oranlı çerçeve; önceden hesaplanmıştır. */
export function viewBoxOf(m: Motion): Box {
  let box = known.get(m)
  if (!box) known.set(m, (box = measureBox(m)))
  return box
}

/** Çerçeveyi bir turun karelerinden hesaplar. Yavaştır; sonucu `npm run frames` dosyaya yazar. */
export function measureBox(m: Motion): Box {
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
  if (m.ground && m.view !== 'front') y1 = Math.max(y1, m.view === 'sit' || m.view === 'quarter' ? 16 : 5)
  for (const p of m.props ?? []) {
    if (p.kind === 'wall') {
      if (p.left) x0 = Math.min(x0, p.x - WALL.face - WALL.w)
      else x1 = Math.max(x1, p.x + WALL.face + WALL.w)
      continue
    }
    if (p.kind === 'barEnd') { y0 = Math.min(y0, -p.top - 5); continue }
    x0 = Math.min(x0, p.x); x1 = Math.max(x1, p.x + p.w); y0 = Math.min(y0, -p.top)
  }
  if (m.bar !== undefined) y0 = Math.min(y0, m.bar - 6)
  x0 -= PAD; x1 += PAD; y0 -= PAD; y1 += PAD
  let w = x1 - x0
  let h = y1 - y0
  if (w / h < ASPECT) { x0 -= (h * ASPECT - w) / 2; w = h * ASPECT }
  // Yatay hareketlerde zemin aşağıda kalsın, boşluk başın üstüne gelsin
  else { y0 -= (w / ASPECT - h) * (m.ground ? 0.72 : 0.5); h = w / ASPECT }
  return { x: x0, y: y0, w, h }
}

export interface PropRect { className: string; x: number; y: number; width: number; height: number; rx?: number }

/** Zemin dışındaki nesneler. back: figürün arkasında; mid: gövdenin önünde, yakın kolun arkasında; top: en önde. */
export function propRects(m: Motion): Record<'back' | 'mid' | 'top', PropRect[]> {
  const box = viewBoxOf(m)
  const back: PropRect[] = [], mid: PropRect[] = [], top: PropRect[] = []
  if (m.bar !== undefined) back.push({ className: 'prop-bar', x: box.x, y: m.bar - 2.2, width: box.w, height: 4.4 })
  const floor = m.ground ? 0 : box.y + box.h
  /** Tabla ve iki ayak */
  const table = (to: PropRect[], x: number, y: number, w: number, slab: number, leg: number, inset: number, far = false) => {
    for (const lx of [x + inset, x + w - inset - leg]) {
      to.push({ className: far ? 'prop-far' : to === mid ? 'prop-near' : 'prop-leg', x: lx, y: y + slab, width: leg, height: floor - y - slab })
    }
    to.push({ className: far ? 'prop-far' : 'prop-bar', x, y, width: w, height: slab, rx: Math.min(slab / 2, 2) })
  }
  for (const p of m.props ?? []) {
    if (p.kind === 'wall') {
      back.push({ className: 'prop-leg', x: p.left ? p.x - WALL.face : p.x, y: box.y, width: WALL.face, height: floor - box.y })
      back.push({ className: 'prop-bar', x: p.left ? p.x - WALL.face - WALL.w : p.x + WALL.face, y: box.y, width: WALL.w, height: floor - box.y })
    } else if (p.kind === 'bench') {
      table(back, p.x, -p.top, p.w, 7, 5, 4)
    } else if (p.kind === 'rail') {
      table(back, p.x + FAR.x, -p.top + FAR.y, p.w, 4.4, 4.4, 6, true)
      table(mid, p.x, -p.top, p.w, 4.4, 4.4, 6)
    } else {
      back.push({ className: 'prop-far', x: p.x - 2.2 + FAR.x, y: -p.top + FAR.y, width: 4.4, height: floor + p.top - FAR.y })
      top.push({ className: 'prop-bar-end', x: p.x - 2.5, y: -p.top - 2.5, width: 5, height: 5, rx: 2.5 })
    }
  }
  return { back, mid, top }
}

export function groupsAt(m: Motion, seconds: number): Group[] {
  const { body, breath, planted } = sample(m, seconds)
  const groups = drawBody(body, { breath, hand: m.hand, planted })
  return m.ground ? [drawShadow(body), ...groups] : groups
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
  const props = propRects(motion)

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
      {motion.ground && <rect className="prop-floor" x={box.x - BEYOND} y={floorTop(motion)} width={box.w + 2 * BEYOND} height={box.y + box.h - floorTop(motion) + BEYOND} />}
      {props.back.map((r, i) => <rect key={i} {...r} />)}
      {groups.map((g) => (
        <Fragment key={g.id}>
          {g.id === 'arm' && props.mid.map((r, i) => <rect key={i} {...r} />)}
          <g className={g.far ? 'far' : undefined}>
            <path data-edge="" className="edge" d={edgeOf(g)} />
            {g.shapes.map((s, i) => (
              <path key={i} data-shape="" className={s.tone + tone(s.muscle)} d={s.d} />
            ))}
          </g>
        </Fragment>
      ))}
      {props.top.map((r, i) => <rect key={i} {...r} />)}
    </svg>
  )
}

/** Çaprazdan bakınca zeminin arka kenarı ayakların gerisinde kalır */
/** Zemin çerçevenin dışına taşar; figürden geniş alanda (ısınma) yarıda kesilmez, fazlasını `.stage` gizler */
const BEYOND = 600
const floorTop = (m: Motion) => (m.view === 'front' || m.view === 'sit' || m.view === 'quarter' ? -22 : 0)

const edgeOf = (g: Group) => g.shapes.filter((s) => !s.merge && (s.tone === 'skin' || s.tone === 'short' || s.tone === 'shoe')).map((s) => s.d).join('')

