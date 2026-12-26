/**
 * Ortak iskelet. Birim yaklaşık 1 cm, y aşağı doğru artar, zemin y = 0.
 *
 * Yandan görünümde kişi sağa bakar. Açılar derecedir ve komşu kemiğe görelidir:
 *   torso     gövdenin öne eğimi (0 dik, 90 yüzüstü yatay, -90 sırtüstü yatay)
 *   spine     belin bükülmesi, göğüs kafesi pelvise göre (+ öne)
 *   neck      başın gövdeye göre eğimi (+ öne)
 *   shoulder  0 kol gövde boyunca aşağıda, + öne/yukarı (önden görünümde yana/yukarı)
 *   elbow     bükülme, 0 düz
 *   wrist     0 el önkolla aynı doğrultuda, + avuç içine doğru
 *   hip       0 bacak gövdeyle aynı doğrultuda, + öne (önden görünümde yana)
 *   knee      bükülme, 0 düz
 *   ankle     0 ayak bacağa dik, + parmak ucu yukarı
 *   clavicle  köprücük kemiğinin kalkması (yalnızca önden görünüm)
 */
export interface Vec { x: number; y: number }
export type View = 'side' | 'back'

export const BONE = {
  torso: 50, neckBase: 56, upperArm: 30, forearm: 27, thigh: 44, shin: 43,
  clavicle: 19.5, hipHalf: 9,
} as const

/** Ayak: bilekten topuğa/parmak köküne uzaklık ve bileğin tabandan yüksekliği */
export const FOOT = { ball: 13, sole: 8 } as const
/** Yandan görünümde uzak kol ve bacağın kayması: derinlik hissi verir. Yatay duruşta yalnızca yana kayar. */
export const FAR: Vec = { x: 4, y: -2 }
export const FAR_LYING: Vec = { x: 4, y: 0 }

export interface Pose {
  torso: number; spine: number; neck: number; clavicle: number
  shoulder: number; elbow: number; wrist: number
  hip: number; knee: number; ankle: number
  farShoulder: number; farElbow: number; farWrist: number
  farHip: number; farKnee: number; farAnkle: number
}
export type JointKey = keyof Pose

/** Eklem sınırları; negatif diz veya dirsek "ters bükülme" demektir. */
const ARM = { shoulder: [-60, 190], elbow: [0, 150], wrist: [-80, 100] } as const
const LEG = { hip: [-30, 140], knee: [0, 150], ankle: [-60, 45] } as const
export const LIMITS: Record<JointKey, readonly [number, number]> = {
  torso: [-180, 180], spine: [-35, 60], neck: [-60, 60], clavicle: [-10, 35],
  ...ARM, ...LEG,
  farShoulder: ARM.shoulder, farElbow: ARM.elbow, farWrist: ARM.wrist,
  farHip: LEG.hip, farKnee: LEG.knee, farAnkle: LEG.ankle,
}

type Side = Partial<Record<'shoulder' | 'elbow' | 'wrist' | 'hip' | 'knee' | 'ankle', number>>
type PoseInput = Partial<Pick<Pose, 'torso' | 'spine' | 'neck' | 'clavicle'>> & Side & { far?: Side }

/** Yazılmayan açılar 0'dır; `far` verilmeyen uzuv yakın uzuvla aynı durur. */
export function pose({ far = {}, ...p }: PoseInput): Pose {
  const n = { shoulder: 0, elbow: 0, wrist: 0, hip: 0, knee: 0, ankle: 0, ...p }
  const f = { ...n, ...far }
  return {
    torso: 0, spine: 0, neck: 0, clavicle: 0, ...n,
    farShoulder: f.shoulder, farElbow: f.elbow, farWrist: f.wrist,
    farHip: f.hip, farKnee: f.knee, farAnkle: f.ankle,
  }
}

const RAD = Math.PI / 180
export const add = (a: Vec, b: Vec): Vec => ({ x: a.x + b.x, y: a.y + b.y })
export const sub = (a: Vec, b: Vec): Vec => ({ x: a.x - b.x, y: a.y - b.y })
export const dist = (a: Vec, b: Vec) => Math.hypot(a.x - b.x, a.y - b.y)
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t

/**
 * Bir noktanın kemik üzerindeki yeri: u kemik boyunca, v öne (veya dışa) doğru.
 * `a` kemiğin mutlak açısı: 0 aşağı, 90 öne. `s` = -1 aynalar (önden görünümün sol yanı).
 */
export function along(origin: Vec, a: number, u: number, v = 0, s = 1): Vec {
  const sin = Math.sin(a * RAD)
  const cos = Math.cos(a * RAD)
  return { x: origin.x + s * (sin * u + cos * v), y: origin.y + cos * u - sin * v }
}

export interface Arm { shoulder: Vec; elbow: Vec; wrist: Vec; a1: number; a2: number; hand: number; s: number }
export interface Leg { hip: Vec; knee: Vec; ankle: Vec; ball: Vec; a1: number; a2: number; foot: number; s: number }
export interface Body {
  view: View
  /** Kalça merkezi */
  hip: Vec
  torso: number
  spine: number
  /** Başın mutlak eğimi */
  head: number
  near: { arm: Arm; leg: Leg }
  far: { arm: Arm; leg: Leg }
}

/** Omurga üzerindeki nokta; bel büküldüğünde yay boyunca ilerler, boy değişmez. */
export function spinePoint(hip: Vec, torso: number, spine: number, u: number, v: number): Vec {
  const t = Math.max(0, Math.min(1, u / BONE.torso))
  const end = torso + spine * t
  const chordAngle = torso + (spine * t) / 2
  const half = ((spine * t) / 2) * RAD
  const chord = Math.min(Math.max(u, 0), BONE.torso) * (half === 0 ? 1 : Math.sin(half) / half)
  const base = along(hip, chordAngle, 0)
  const p = { x: base.x + Math.sin(chordAngle * RAD) * chord, y: base.y - Math.cos(chordAngle * RAD) * chord }
  const extra = u < 0 ? u : Math.max(0, u - BONE.torso)
  return {
    x: p.x + Math.sin(end * RAD) * extra + Math.cos(end * RAD) * v,
    y: p.y - Math.cos(end * RAD) * extra + Math.sin(end * RAD) * v,
  }
}

function makeArm(shoulder: Vec, base: number, sh: number, el: number, wr: number, s: number): Arm {
  const a1 = base + sh
  const a2 = a1 + el
  const elbow = along(shoulder, a1, BONE.upperArm, 0, s)
  return { shoulder, elbow, wrist: along(elbow, a2, BONE.forearm, 0, s), a1, a2, hand: a2 + wr, s }
}

function makeLeg(hip: Vec, base: number, h: number, k: number, an: number, s: number, view: View): Leg {
  const a1 = base + h
  const a2 = a1 - k
  const knee = along(hip, a1, BONE.thigh, 0, s)
  const ankle = along(knee, a2, BONE.shin, 0, s)
  const foot = a2 + 90 + an
  return { hip, knee, ankle, ball: view === 'side' ? ballFrom(ankle, foot) : ankle, a1, a2, foot, s }
}

export const ballFrom = (ankle: Vec, foot: number) => along(ankle, foot, FOOT.ball, -FOOT.sole)

/** İleri kinematik: açılar ve kalça noktasından bütün eklemler. */
export function buildBody(p: Pose, view: View, hip: Vec = { x: 0, y: 0 }, far: Vec = FAR): Body {
  const { torso, spine } = p
  const chest = torso + spine
  if (view === 'side') {
    const shoulder = spinePoint(hip, torso, spine, BONE.torso, 0)
    return {
      view, hip, torso, spine, head: chest + p.neck,
      near: {
        arm: makeArm(shoulder, -chest, p.shoulder, p.elbow, p.wrist, 1),
        leg: makeLeg(hip, -torso, p.hip, p.knee, p.ankle, 1, view),
      },
      far: {
        arm: makeArm(add(shoulder, far), -chest, p.farShoulder, p.farElbow, p.farWrist, 1),
        leg: makeLeg(add(hip, far), -torso, p.farHip, p.farKnee, p.farAnkle, 1, view),
      },
    }
  }
  const side = (s: 1 | -1) => {
    const c = p.clavicle * RAD
    const shoulder = { x: hip.x + s * BONE.clavicle * Math.cos(c), y: hip.y - 49 - BONE.clavicle * Math.sin(c) }
    const near = s === 1
    return {
      arm: makeArm(shoulder, 0, near ? p.shoulder : p.farShoulder, near ? p.elbow : p.farElbow, near ? p.wrist : p.farWrist, s),
      leg: makeLeg({ x: hip.x + s * BONE.hipHalf, y: hip.y }, 0, near ? p.hip : p.farHip, near ? p.knee : p.farKnee, near ? p.ankle : p.farAnkle, s, view),
    }
  }
  return { view, hip, torso, spine, head: p.neck, near: side(1), far: side(-1) }
}

/** İki kemikli ters kinematik: kemik boyları sabit, eklem yalnızca doğru yöne bükülür. */
function twoBone(from: Vec, to: Vec, l1: number, l2: number, bend: 1 | -1, s: number) {
  const dx = s * (to.x - from.x)
  const dy = to.y - from.y
  const d = Math.min(Math.max(Math.hypot(dx, dy), Math.abs(l1 - l2) + 0.01), l1 + l2 - 0.001)
  const line = Math.atan2(dx, dy) / RAD
  const inner = Math.acos((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d)) / RAD
  const flex = 180 - Math.acos((l1 * l1 + l2 * l2 - d * d) / (2 * l1 * l2)) / RAD
  return { a1: line - bend * inner, flex }
}

/** `hands`: iki elin ortası; arkadan görünümde gövdenin yana kaymasını önler. */
export type Part = 'hip' | 'shoulder' | 'hands' | 'hand' | 'elbow' | 'ball' | 'farHand' | 'farElbow' | 'farBall'

export function partOf(body: Body, part: Part): Vec {
  switch (part) {
    case 'hip': return body.hip
    case 'shoulder': return body.near.arm.shoulder
    case 'hands': {
      const [a, b] = [body.near.arm.wrist, body.far.arm.wrist]
      return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }
    }
    case 'hand': return body.near.arm.wrist
    case 'elbow': return body.near.arm.elbow
    case 'ball': return body.near.leg.ball
    case 'farHand': return body.far.arm.wrist
    case 'farElbow': return body.far.arm.elbow
    case 'farBall': return body.far.leg.ball
  }
}

/** Uzvu, ucu hedefe değecek şekilde yeniden çözer; el ve ayağın duruşu korunur. */
export function reach(body: Body, part: Part, target: Vec): Body {
  const side = part.startsWith('far') ? 'far' : 'near'
  const { arm, leg } = body[side]
  if (part === 'hand' || part === 'farHand') {
    const { a1, flex } = twoBone(arm.shoulder, target, BONE.upperArm, BONE.forearm, 1, arm.s)
    const next = makeArm(arm.shoulder, 0, a1, flex, arm.hand - (a1 + flex), arm.s)
    return { ...body, [side]: { arm: next, leg } }
  }
  if (part === 'ball' || part === 'farBall') {
    const ankle = add(target, sub(leg.ankle, leg.ball))
    const { a1, flex } = twoBone(leg.hip, ankle, BONE.thigh, BONE.shin, -1, leg.s)
    const next = makeLeg(leg.hip, 0, a1, flex, leg.foot - (a1 - flex) - 90, leg.s, body.view)
    return { ...body, [side]: { arm, leg: next } }
  }
  return body
}

/** Uzak yanı, yakın yanın gövde eksenine göre birebir aynası yapar (arkadan görünüm). */
export function mirrorBody(body: Body): Body {
  const flip = (p: Vec): Vec => ({ x: 2 * body.hip.x - p.x, y: p.y })
  const { arm, leg } = body.near
  return {
    ...body,
    far: {
      arm: { ...arm, shoulder: flip(arm.shoulder), elbow: flip(arm.elbow), wrist: flip(arm.wrist), s: -arm.s },
      leg: { ...leg, hip: flip(leg.hip), knee: flip(leg.knee), ankle: flip(leg.ankle), ball: flip(leg.ball), s: -leg.s },
    },
  }
}

/** Çözülmüş gövdeden göreli açıları geri okur (sınır denetimi için). */
export function anglesOf(b: Body): Pose {
  const chest = b.view === 'side' ? b.torso + b.spine : 0
  const pelvis = b.view === 'side' ? b.torso : 0
  const arm = (a: Arm) => [a.a1 + chest, a.a2 - a.a1, a.hand - a.a2] as const
  const leg = (l: Leg) => [l.a1 + pelvis, l.a1 - l.a2, l.foot - l.a2 - 90] as const
  const [shoulder, elbow, wrist] = arm(b.near.arm)
  const [farShoulder, farElbow, farWrist] = arm(b.far.arm)
  const [hip, knee, ankle] = leg(b.near.leg)
  const [farHip, farKnee, farAnkle] = leg(b.far.leg)
  return {
    torso: b.torso, spine: b.spine, neck: b.head - chest, clavicle: 0,
    shoulder, elbow, wrist, hip, knee, ankle, farShoulder, farElbow, farWrist, farHip, farKnee, farAnkle,
  }
}
