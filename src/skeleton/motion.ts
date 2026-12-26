import type { HandKind } from './hands'
import { BONE, buildBody, buildFront, buildQuarter, buildSit, buildStand, buildTilt, FAR, FAR_LYING, lerp, mirrorBody, partOf, reach, sub, type Body, type Grips, type JointKey, type Part, type Pose, type Stance, type Vec, type View } from './rig'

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

/**
 * wall: x'ten sağa duvar; `left` ise x'ten sola. bench: x ile x+w arasında, üst yüzeyi `top` yüksekliğinde sehpa.
 * rail: üst yüzeyi `top` yüksekliğinde iki paralel bar; biri gövdenin arkasında, biri önünde.
 * barEnd: ucundan görülen barfiks barı; merkezi (x, top), direği gövdenin arkasında.
 */
export type Prop =
  | { kind: 'wall'; x: number; left?: boolean }
  | { kind: 'barEnd'; x: number; top: number }
  | { kind: 'bench' | 'rail'; x: number; w: number; top: number }

export interface Motion {
  view: View
  frames: Frame[]
  /** Hiç kımıldamayan nokta ve dünyadaki yeri; gövde buna göre yerleşir */
  root: { part: Part; at: Vec }
  contacts?: Contact[]
  /** En zor poz: ekran görüntülerinde "bitiş", listede küçük resim */
  peak: number
  hand: HandKind
  /** Zemin çizilsin mi */
  ground?: boolean
  /** Barfiks barının yüksekliği */
  bar?: number
  /** Duvar, sehpa, paralel bar */
  props?: Prop[]
  /** Önden görünümde ellerin yerdeki yeri */
  grips?: Grips
  /** Ayakta önden görünümde ayakların ve birleşik ellerin yeri */
  stance?: Stance
  /**
   * Zıplama: kalça `up` ile `down` saniyeleri arasında serbest düşüş eğrisi çizer; ayaklar bacak bu eğriye
   * yetişemediği sürece havadadır.
   */
  jump?: { up: number; down: number }
  /** Yer değiştiren gövde (burpee, ayı yürüyüşü): kök nokta, pozdaki shift (öne) ve drop (aşağı) kadar kayar */
  travel?: boolean
  /** Hızlı hareket: köşe yumuşatması, gecikme ve ayağın yere alışma süresi kısalır */
  quick?: boolean
  /** Gövde yatay: uzak uzuvlar yukarı kaydırılmaz */
  lying?: boolean
  /** Sırayla iki yana çalışır: bir turda iki tekrar vardır */
  twoSided?: boolean
  /** Sabit duruş: karelerin arası yalnızca nefes */
  still?: boolean
}

export const durationOf = (m: Motion) => m.frames.reduce((sum, f) => sum + (f.hold ?? 0) + f.move, 0)

/** Verilen karenin başladığı an */
export const timeOfFrame = (m: Motion, index: number) =>
  m.frames.slice(0, index).reduce((sum, f) => sum + (f.hold ?? 0) + f.move, 0)

// --- Zaman çizgisi ---
// Doğal akış üç şeyden gelir:
// 1. Ara pozlarda durulmaz: her eklem anahtar açılardan hızını koruyarak geçer (kübik eğri, taşma yok).
// 2. Eklemler aynı anda kımıldamaz: serbest kollar ve baş gövdeyi hafif gecikmeyle izler (LAG).
// 3. Köşeler yumuşar: açılar kısa bir zaman penceresinde ortalanır (SOFT).

/** Kök ve temas dışındaki eklemlerin gövdeden geri kalması, saniye */
const LAG = { head: 0.05, shoulder: 0.03, elbow: 0.08, wrist: 0.12 }
const SOFT = 0.045
const KERNEL = [[-1.6, 0.11], [-0.8, 0.24], [0, 0.3], [0.8, 0.24], [1.6, 0.11]] as const
/** Ayağın temas noktasına alışma süresi, saniye. Savrulan ayağın hızı tek ve yumuşak bir tepe çizsin diye uzundur. */
const BLEND = 0.34
/** Hızlı harekette bu sürelerin çarpanı */
const QUICK = 0.38
const pace = (m: Motion) => (m.quick ? QUICK : 1)

interface Channel { values: number[]; slopes: number[]; lag: number }
type ChannelKey =
  | 'torso' | 'spine' | 'head' | 'clavicle' | 'sway' | 'flare' | 'farFlare' | 'shift' | 'drop' | 'depth' | 'twist' | 'step' | 'rise'
  | 'shoulder' | 'elbow' | 'hand' | 'hip' | 'knee' | 'foot'
  | 'farShoulder' | 'farElbow' | 'farHand' | 'farHip' | 'farKnee' | 'farFoot'
interface Track { times: number[]; duration: number; channels: Record<ChannelKey, Channel>; fixedHand: { near: boolean; far: boolean } }

/**
 * Periyodik kübik eğrinin eğimleri. Dönüş ve bekleme noktalarında 0; aradaki noktalarda ivme de
 * sürekli olacak biçimde çözülür, sonra taşma olmasın diye sınırlanır (Fritsch-Carlson).
 */
function slopesOf(times: number[], values: number[], duration: number): number[] {
  const n = values.length
  const span = (i: number) => (i === n - 1 ? times[0]! + duration : times[i + 1]!) - times[i]!
  const rate = (i: number) => (values[(i + 1) % n]! - values[i]!) / span(i)
  const slopes = values.map(() => 0)
  const turning = values.map((_, i) => rate((i - 1 + n) % n) * rate(i) <= 0)
  for (let round = 0; round < 40; round++) {
    for (let i = 0; i < n; i++) {
      if (turning[i]) continue
      const p = (i - 1 + n) % n
      const [h0, h1] = [span(p), span(i)]
      slopes[i] = (3 * (h1 * rate(p) + h0 * rate(i)) - h1 * slopes[p]! - h0 * slopes[(i + 1) % n]!) / (2 * (h0 + h1))
    }
  }
  return slopes.map((m, i) => {
    if (turning[i]) return 0
    const [d0, d1] = [rate((i - 1 + n) % n), rate(i)]
    const limit = 3 * Math.min(Math.abs(d0), Math.abs(d1))
    return Math.sign(d0) * Math.min(Math.max(m * Math.sign(d0), 0), limit)
  })
}

const trackCache = new WeakMap<Motion, Track>()
function trackOf(m: Motion): Track {
  const cached = trackCache.get(m)
  if (cached) return cached
  const duration = durationOf(m)
  const times: number[] = []
  const poses: Pose[] = []
  m.frames.forEach((f, i) => {
    const start = timeOfFrame(m, i)
    times.push(start)
    poses.push(f.pose)
    if (f.hold) { times.push(start + f.hold); poses.push(f.pose) }
  })
  const touches = (part: Part) => m.root.part === part || !!m.contacts?.some((c) => c.part === part)
  const fixedHand = {
    near: touches('hand') || touches('hands'),
    far: touches('farHand') || touches('hands'),
  }
  // Ayak ve tutunan el, önündeki kemiklere değil dünyaya göre döner; bilek açısı sonradan bulunur.
  const chest = (p: Pose) => (m.view === 'side' ? p.torso + p.spine : 0)
  const pelvis = (p: Pose) => (m.view === 'side' ? p.torso : 0)
  const channel = (get: (p: Pose) => number, lag = 0): Channel => {
    const values = poses.map(get)
    return { values, slopes: slopesOf(times, values, duration), lag }
  }
  const track: Track = {
    times, duration, fixedHand,
    channels: {
      torso: channel((p) => p.torso),
      spine: channel((p) => p.spine),
      clavicle: channel((p) => p.clavicle),
      sway: channel((p) => p.sway),
      flare: channel((p) => p.flare),
      farFlare: channel((p) => p.farFlare),
      shift: channel((p) => p.shift),
      drop: channel((p) => p.drop),
      depth: channel((p) => p.depth),
      twist: channel((p) => p.twist),
      step: channel((p) => p.step),
      rise: channel((p) => p.rise),
      head: channel((p) => chest(p) + p.neck, LAG.head),
      shoulder: channel((p) => p.shoulder, fixedHand.near ? 0 : LAG.shoulder),
      elbow: channel((p) => p.elbow, fixedHand.near ? 0 : LAG.elbow),
      hand: fixedHand.near ? channel((p) => p.shoulder + p.elbow + p.wrist - chest(p)) : channel((p) => p.wrist, LAG.wrist),
      hip: channel((p) => p.hip),
      knee: channel((p) => p.knee),
      foot: channel((p) => p.hip - pelvis(p) - p.knee + p.ankle),
      farShoulder: channel((p) => p.farShoulder, fixedHand.far ? 0 : LAG.shoulder),
      farElbow: channel((p) => p.farElbow, fixedHand.far ? 0 : LAG.elbow),
      farHand: fixedHand.far ? channel((p) => p.farShoulder + p.farElbow + p.farWrist - chest(p)) : channel((p) => p.farWrist, LAG.wrist),
      farHip: channel((p) => p.farHip),
      farKnee: channel((p) => p.farKnee),
      farFoot: channel((p) => p.farHip - pelvis(p) - p.farKnee + p.farAnkle),
    },
  }
  trackCache.set(m, track)
  return track
}

const wrap = (t: number, d: number) => ((t % d) + d) % d

function valueAt(track: Track, c: Channel, t: number): number {
  const { times, duration } = track
  let i = times.length - 1
  while (i > 0 && times[i]! > t) i--
  const j = (i + 1) % times.length
  const h = (j === 0 ? duration : times[j]!) - times[i]!
  const s = (t - times[i]!) / h
  const [a, b] = [c.values[i]!, c.values[j]!]
  const s2 = s * s
  const s3 = s2 * s
  return a * (2 * s3 - 3 * s2 + 1) + c.slopes[i]! * h * (s3 - 2 * s2 + s) + b * (3 * s2 - 2 * s3) + c.slopes[j]! * h * (s3 - s2)
}

function poseAt(m: Motion, time: number): Pose {
  const track = trackOf(m)
  const read = (k: ChannelKey) => {
    const c = track.channels[k]
    // Basan ayağın yeri yumuşatılmaz: yerdeyken kaymasın
    if (k === 'step' || k === 'rise') return valueAt(track, c, time)
    return KERNEL.reduce((sum, [o, w]) => sum + w * valueAt(track, c, wrap(time - (c.lag - o * SOFT) * pace(m), track.duration)), 0)
  }
  const [torso, spine] = [read('torso'), read('spine')]
  const chest = m.view === 'side' ? torso + spine : 0
  const pelvis = m.view === 'side' ? torso : 0
  const [shoulder, elbow, hand, hip, knee, foot] = [read('shoulder'), read('elbow'), read('hand'), read('hip'), read('knee'), read('foot')]
  const [fs, fe, fh, fhip, fk, ff] = [read('farShoulder'), read('farElbow'), read('farHand'), read('farHip'), read('farKnee'), read('farFoot')]
  return {
    torso, spine, clavicle: read('clavicle'), neck: read('head') - chest,
    sway: read('sway'), flare: read('flare'), farFlare: read('farFlare'), shift: read('shift'), drop: read('drop'), depth: read('depth'), twist: read('twist'), step: read('step'), rise: read('rise'),
    shoulder, elbow, wrist: track.fixedHand.near ? hand - shoulder - elbow + chest : hand,
    hip, knee, ankle: foot - hip + pelvis + knee,
    farShoulder: fs, farElbow: fe, farWrist: track.fixedHand.far ? fh - fs - fe + chest : fh,
    farHip: fhip, farKnee: fk, farAnkle: ff - fhip + pelvis + fk,
  }
}

/** Kök noktanın o andaki yeri */
export const rootAt = (m: Motion, p: Pose, lift = 0): Vec =>
  ({ x: m.root.at.x + (m.travel ? p.shift : 0), y: m.root.at.y + (m.travel ? p.drop : 0) - lift })

function placed(m: Motion, p: Pose, lift = 0): Body {
  if (m.view === 'stand') return buildStand(p, m.stance!)
  if (m.view === 'sit') return buildSit(p)
  if (m.view === 'quarter') return buildQuarter(p)
  if (m.view === 'front') return buildFront(p, m.grips!)
  if (m.view === 'tilt') return buildTilt(p, sub(m.root.at, partOf(buildTilt(p), m.root.part)))
  const far = m.lying ? FAR_LYING : FAR
  const raw = buildBody(p, m.view, undefined, far)
  return buildBody(p, m.view, sub(rootAt(m, p, lift), partOf(raw, m.root.part)), far)
}

const GRAVITY = 981
/** Kök noktanın yerden yüksekliği, cm: kalçanın serbest düşüş eğrisi ile bacağın yetiştiği yükseklik arasındaki fark */
export function liftAt(m: Motion, time: number): number {
  if (!m.jump || time <= m.jump.up || time >= m.jump.down) return 0
  const { up, down } = m.jump
  const height = (t: number) => -placed(m, poseAt(m, t)).hip.y
  const s = (time - up) / (down - up)
  return Math.max(0, lerp(height(up), height(down), s) + (GRAVITY / 2) * (time - up) * (down - time) - height(time))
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

/** Temasın gücü: süresince 1, öncesinde ve sonrasında yumuşakça 0'a iner. */
function gripAt(m: Motion, c: Contact, time: number): number {
  if (!c.during) return 1
  const duration = durationOf(m)
  let best = 0
  for (const i of c.during) {
    const start = timeOfFrame(m, i)
    const length = (m.frames[i]!.hold ?? 0) + m.frames[i]!.move
    const into = wrap(time - start, duration)
    if (into <= length + 1e-9) return 1
    const t = Math.max(0, 1 - Math.min(into - length, duration - into) / (BLEND * pace(m)))
    best = Math.max(best, t * t * (3 - 2 * t))
  }
  return best
}

export const mirrored = (m: Motion) =>
  (m.view === 'back' || m.view === 'stand' || m.view === 'front') && (!m.stance || m.stance.near.x === -m.stance.far.x) && m.frames.every(({ pose: p }) =>
    p.sway === 0 && p.shift === 0 && p.twist === 0 && p.flare === p.farFlare &&
    (['shoulder', 'elbow', 'wrist', 'hip', 'knee', 'ankle'] as const).every((k) =>
      p[k] === p[`far${k[0]!.toUpperCase()}${k.slice(1)}` as JointKey]))

export interface Sample {
  body: Body
  /** -1 ile 1 arası nefes; göğüs genişliğini hafifçe değiştirir. Tekrarla aynı ritimdedir. */
  breath: number
  /** O anda sabit duran noktalar */
  pinned: Part[]
  /** Ayakların yere basma gücü (0-1): parmak ucu buna göre yere yatar */
  planted: { near: number; far: number }
  /** Zıplarken kök noktanın yerden yüksekliği */
  lift: number
  /** Kök noktanın olması gereken yer */
  root: Vec
}

export function sample(m: Motion, seconds: number): Sample {
  const duration = durationOf(m)
  const time = wrap(seconds, duration)
  const lift = liftAt(m, time)
  const now = poseAt(m, time)
  let body = placed(m, now, lift)

  const pinned: Part[] = m.view === 'front' ? [m.root.part, 'hand', 'farHand'] : [m.root.part]
  // Havadayken parmak ucu yere yatmaz
  const flat = Math.max(0, 1 - lift / 5)
  const planted = { near: m.root.part === 'ball' ? flat : 0, far: m.root.part === 'farBall' || (m.jump && m.root.part === 'ball') ? flat : 0 }
  const targets = contactTargets(m)
  ;(m.contacts ?? []).forEach((c, i) => {
    const grip = gripAt(m, c, time)
    if (grip === 0) return
    const [free, target] = [partOf(body, c.part), targets[i]!]
    body = reach(body, c.part, { x: lerp(free.x, target.x, grip), y: lerp(free.y, target.y, grip) })
    if (grip === 1) pinned.push(c.part)
    if (c.part === 'ball') planted.near = Math.max(planted.near, grip)
    if (c.part === 'farBall') planted.far = Math.max(planted.far, grip)
  })
  if (m.quick && m.ground && m.view === 'side') {
    // Hızla geçen ayak yere yaklaşınca parmaklar esner, yere girmez
    const near = (y: number) => { const t = Math.max(0, Math.min(1, 1 + y / 9)); return t * t * (3 - 2 * t) }
    planted.near = Math.max(planted.near, near(body.near.leg.ball.y))
    planted.far = Math.max(planted.far, near(body.far.leg.ball.y))
  }
  // Arkadan görünümde sol yan, sağın birebir aynasıdır.
  if (mirrored(m) && m.view !== 'front') body = mirrorBody(body)
  // İnerken nefes alınır, yükselirken verilir.
  const breath = Math.sin((time / duration) * Math.PI * 2)
  return { body, breath, pinned, planted, lift, root: rootAt(m, now, lift) }
}

/** Kontrol için üç an: başlangıç, yolun ortası, en zor poz. */
export function checkpoints(m: Motion): [number, number, number] {
  if (m.still) return [0, durationOf(m) / 4, (durationOf(m) * 3) / 4]
  const end = timeOfFrame(m, m.peak)
  return [0, end / 2, end + (m.frames[m.peak]!.hold ?? 0) / 2]
}

/** Kütle payları (gövde ve baş omurga üzerinde): denge denetimi için yaklaşık ağırlık merkezi. */
export function centerOfMass(b: Body): Vec {
  const mid = (p: Vec, q: Vec, t = 0.45): Vec => ({ x: lerp(p.x, q.x, t), y: lerp(p.y, q.y, t) })
  const neck = b.near.arm.shoulder
  const parts: [Vec, number][] = [
    [mid(b.hip, neck, 0.5), 0.497],
    [mid(b.hip, neck, 1 + 22 / BONE.torso), 0.081],
    ...[b.near, b.far].flatMap(({ arm, leg }): [Vec, number][] => [
      [mid(arm.shoulder, arm.elbow), 0.028], [mid(arm.elbow, arm.wrist, 0.6), 0.022],
      [mid(leg.hip, leg.knee), 0.1], [mid(leg.knee, leg.ankle), 0.0465], [mid(leg.ankle, leg.ball, 0.5), 0.0145],
    ]),
  ]
  const total = parts.reduce((s, [, w]) => s + w, 0)
  return { x: parts.reduce((s, [p, w]) => s + p.x * w, 0) / total, y: parts.reduce((s, [p, w]) => s + p.y * w, 0) / total }
}
