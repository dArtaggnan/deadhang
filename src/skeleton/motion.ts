import { buildBody, lerp, partOf, reach, sub, type Body, type JointKey, type Part, type Pose, type Vec, type View } from './rig'

export interface Frame {
  pose: Pose
  /** Bu pozda bekleme, saniye */
  hold?: number
  /** Sonraki poza geçiş, saniye */
  move: number
}

export interface Contact {
  part: Part
  /** Temas noktası bu karedeki yerinden alınır */
  at: number
  /** Temasın sürdüğü geçişler (kare numaraları); yazılmazsa hep */
  during?: number[]
}

export interface Motion {
  view: View
  frames: Frame[]
  /** Hiç kımıldamayan nokta ve dünyadaki yeri; gövde buna göre yerleşir */
  root: { part: Part; at: Vec }
  contacts?: Contact[]
  /** En zor poz: ekran görüntülerinde "bitiş", listede küçük resim */
  peak: number
  hand: 'fist' | 'flat' | 'relaxed'
  /** Zemin çizilsin mi */
  ground?: boolean
  /** Barfiks barının yüksekliği */
  bar?: number
  /** Sabit duruş: yalnızca nefes */
  still?: boolean
}

const KEYS = (p: Pose) => Object.keys(p) as JointKey[]
const ease = (t: number) => 0.5 - Math.cos(t * Math.PI) / 2
const BREATH = 3.6

function mix(a: Pose, b: Pose, t: number): Pose {
  const out = { ...a }
  for (const k of KEYS(a)) out[k] = lerp(a[k], b[k], t)
  return out
}

export const durationOf = (m: Motion) =>
  m.still ? BREATH : m.frames.reduce((sum, f) => sum + (f.hold ?? 0) + f.move, 0)

/** Verilen karenin başladığı an */
export const timeOfFrame = (m: Motion, index: number) =>
  m.frames.slice(0, index).reduce((sum, f) => sum + (f.hold ?? 0) + f.move, 0)

function placed(m: Motion, p: Pose): Body {
  const raw = buildBody(p, m.view)
  return buildBody(p, m.view, sub(m.root.at, partOf(raw, m.root.part)))
}

const targetCache = new WeakMap<Motion, Vec[]>()
export function contactTargets(m: Motion): Vec[] {
  let targets = targetCache.get(m)
  if (!targets) {
    targets = (m.contacts ?? []).map((c) => partOf(placed(m, m.frames[c.at]!.pose), c.part))
    targetCache.set(m, targets)
  }
  return targets
}

export interface Sample {
  body: Body
  /** -1 ile 1 arası nefes; göğüs genişliğini hafifçe değiştirir */
  breath: number
  /** O anda sabit duran noktalar */
  pinned: Part[]
}

export function sample(m: Motion, seconds: number): Sample {
  const duration = durationOf(m)
  const time = ((seconds % duration) + duration) % duration
  const breath = Math.sin((seconds / BREATH) * Math.PI * 2)

  let index = 0
  let t = 0
  let left = time
  if (!m.still) {
    for (; index < m.frames.length - 1; index++) {
      const f = m.frames[index]!
      const span = (f.hold ?? 0) + f.move
      if (left < span) break
      left -= span
    }
    const f = m.frames[index]!
    t = f.move > 0 ? Math.max(0, left - (f.hold ?? 0)) / f.move : 0
  }
  const from = m.frames[index]!.pose
  const to = m.frames[(index + 1) % m.frames.length]!.pose
  let body = placed(m, m.still ? from : mix(from, to, ease(Math.min(1, t))))

  const pinned: Part[] = [m.root.part]
  const targets = contactTargets(m)
  ;(m.contacts ?? []).forEach((c, i) => {
    if (c.during && !c.during.includes(index)) return
    body = reach(body, c.part, targets[i]!)
    pinned.push(c.part)
  })
  return { body, breath, pinned }
}

/** Kontrol için üç an: başlangıç, yolun ortası, en zor poz. */
export function checkpoints(m: Motion): [number, number, number] {
  if (m.still) return [0, BREATH / 4, (BREATH * 3) / 4]
  const end = timeOfFrame(m, m.peak)
  return [0, end / 2, end]
}

