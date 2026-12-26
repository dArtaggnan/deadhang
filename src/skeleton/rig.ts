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
 *   clavicle  köprücük kemiğinin kalkması (yalnızca arkadan görünüm)
 *
 * `front`: yüzüstü duran kişiye başının çaprazından bakılır (geniş, elmas, archer şınav). Gövdeyi torso ve
 * sway belirler; eller yere sabittir, kollar üç boyutta çözülüp ekrana izdüşürülür:
 *   sway      gövdenin yana kayması (+ yakın yana)
 *   flare     dirseğin gövdeden açılması (0 ayaklara doğru, 90 tam yana)
 *
 * `stand`: ayakta duran kişiye önden bakılır (sumo squat, yan lunge). Ayaklar yere sabittir; kalçanın yolu
 * verilir, bacaklar üç boyutta çözülür:
 *   shift     kalçanın yana kayması, cm (+ yakın yana, ekranda sağa)
 *   drop      kalçanın ayakta duruştan (94 cm) aşağı inmesi, cm
 *   depth     kalçanın geriye gitmesi, cm
 *   torso     öne eğim, sway yana eğim
 *   step      ayakların `stance` yerinden dışa açılması, cm (jumping jack)
 *   rise      bileğin yerden yükselmesi, cm: ilk 6 cm topuğun kalkmasıdır, fazlasında ayak havadadır
 *
 * `sit`: oturan kişiye çaprazdan bakılır (russian twist). Kalça yerde, ayaklar havada sabittir:
 *   torso     geriye yatış (-), twist göğsün kalçaya göre dönmesi (+ yakın yana); birleşik eller biraz daha fazla döner
 *
 * `quarter`: ayakta duran kişiye çaprazdan bakılır (kol çevirme). Ayaklar yerde sabittir:
 *   shoulder  kolun yana kalkması (0 aşağı, 90 yatay), flare öne (+) ve arkaya (-) gitmesi
 *
 * `tilt`: yan yatan kişiye önden bakılır (yan plank). Bütün gövde sway kadar yana yatar; yakın kol dirsekten
 * yere basar, önkol izleyene doğru uzanır.
 */
export interface Vec { x: number; y: number }
export type View = 'side' | 'back' | 'front' | 'stand' | 'tilt' | 'sit' | 'quarter'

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
  sway: number; flare: number; farFlare: number
  shift: number; drop: number; depth: number; twist: number; step: number; rise: number
  shoulder: number; elbow: number; wrist: number
  hip: number; knee: number; ankle: number
  farShoulder: number; farElbow: number; farWrist: number
  farHip: number; farKnee: number; farAnkle: number
}
export type JointKey = keyof Pose

/** Eklem sınırları; negatif diz veya dirsek "ters bükülme" demektir. */
const ARM = { shoulder: [-75, 190], elbow: [0, 150], wrist: [-85, 100] } as const
const LEG = { hip: [-32, 140], knee: [0, 150], ankle: [-60, 45] } as const
export const LIMITS: Record<JointKey, readonly [number, number]> = {
  torso: [-180, 200], spine: [-35, 60], neck: [-60, 60], clavicle: [-10, 35],
  shift: [-45, 45], drop: [-30, 85], depth: [0, 50], twist: [-50, 50], step: [0, 40], rise: [0, 30],
  sway: [-20, 80], flare: [-40, 95], farFlare: [-40, 95],
  ...ARM, ...LEG,
  farShoulder: ARM.shoulder, farElbow: ARM.elbow, farWrist: ARM.wrist,
  farHip: LEG.hip, farKnee: LEG.knee, farAnkle: LEG.ankle,
}

type Side = Partial<Record<'shoulder' | 'elbow' | 'wrist' | 'hip' | 'knee' | 'ankle', number>>
type PoseInput = Partial<Pick<Pose, 'torso' | 'spine' | 'neck' | 'clavicle' | 'sway' | 'flare' | 'farFlare' | 'shift' | 'drop' | 'depth' | 'twist' | 'step' | 'rise'>> & Side & { far?: Side }

/** Yazılmayan açılar 0'dır; `far` verilmeyen uzuv yakın uzuvla aynı durur. */
export function pose({ far = {}, ...p }: PoseInput): Pose {
  const n = { shoulder: 0, elbow: 0, wrist: 0, hip: 0, knee: 0, ankle: 0, ...p }
  const f = { ...n, ...far }
  return {
    torso: 0, spine: 0, neck: 0, clavicle: 0, sway: 0, flare: 0, farFlare: n.flare ?? 0, shift: 0, drop: 0, depth: 0, twist: 0, step: 0, rise: 0, ...n,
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

export interface Arm {
  shoulder: Vec; elbow: Vec; wrist: Vec; a1: number; a2: number; hand: number; s: number
  /** Yalnızca önden görünüm: eklemlerin derinliği (cm), gerçek dirsek açısı ve kemiklerin ekranda kısalma oranı */
  deep?: { z: [number, number, number]; flex: number; k1: number; k2: number }
}
export interface Leg {
  hip: Vec; knee: Vec; ankle: Vec; ball: Vec; a1: number; a2: number; foot: number; s: number
  /** Yalnızca ayakta önden görünüm: kolda olduğu gibi */
  deep?: Arm['deep']
}
export interface Body {
  view: View
  /** Kalça merkezi */
  hip: Vec
  torso: number
  spine: number
  /** Başın mutlak eğimi */
  head: number
  /** Yalnızca ayakta önden görünüm: kalçanın yolu */
  path?: { shift: number; drop: number; depth: number; twist: number; step: number; rise: number }
  near: { arm: Arm; leg: Leg }
  far: { arm: Arm; leg: Leg }
  /** Yalnızca çaprazdan görünümler (`front`, `sit`, `quarter`): üç boyutlu eklemler */
  solid?: Solid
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

/** Üç boyutta iki kemik: orta eklem `pole` yönüne düşer; sonuç ekrana izdüşürülür. */
function bend3(S: number[], T: number[], l1: number, l2: number, pole: number[], s: number) {
  const to = S.map((v, i) => T[i]! - v)
  const full = Math.hypot(...to)
  const d = Math.min(Math.max(full, Math.abs(l1 - l2) + 0.01), l1 + l2 - 0.001)
  const n = to.map((v) => v / full)
  const dot = pole.reduce((sum, v, i) => sum + v * n[i]!, 0)
  const out = pole.map((v, i) => v - dot * n[i]!)
  const size = Math.hypot(...out)
  const a = (l1 * l1 + d * d - l2 * l2) / (2 * d)
  const r = Math.sqrt(Math.max(0, l1 * l1 - a * a))
  const E = S.map((v, i) => v + n[i]! * a + (out[i]! / size) * r)
  const W = S.map((v, i) => v + n[i]! * d)
  const flat = (q: number[]): Vec => ({ x: q[0]!, y: q[1]! })
  const angle = (q: number[], w: number[]) => Math.atan2(s * (w[0]! - q[0]!), w[1]! - q[1]!) / RAD
  const deep: NonNullable<Arm['deep']> = {
    z: [S[2]!, E[2]!, W[2]!], flex: 180 - Math.acos((l1 * l1 + l2 * l2 - d * d) / (2 * l1 * l2)) / RAD,
    k1: dist(flat(S), flat(E)) / l1, k2: dist(flat(E), flat(W)) / l2,
  }
  return { from: flat(S), mid: flat(E), to: flat(W), a1: angle(S, E), a2: angle(E, W), deep }
}
function arm3(S: number[], H: number[], pole: number[], s: number): Arm {
  const b = bend3(S, H, BONE.upperArm, BONE.forearm, pole, s)
  return { shoulder: b.from, elbow: b.mid, wrist: b.to, a1: b.a1, a2: b.a2, hand: b.a2, s, deep: b.deep }
}

/** Ayakta önden görünüm. feet: bileğin orta çizgiden uzaklığı ve ayak ucunun dışa dönüklüğü (derece) */
export interface Stance {
  near: { x: number; turn: number }
  far: { x: number; turn: number }
  /** Eller göğsün önünde birleşik: göğüs merkezine göre yeri. Yoksa kollar açılarla çizilir. */
  clasp?: { x: number; y: number; z: number }
}
const STAND = 94
/** Parmak ucu yerdeyken topuğun kalkabileceği yükseklik */
export const HEEL = 6
export function buildStand(p: Pose, stance: Stance): Body {
  const [lean, tilt] = [p.torso * RAD, p.sway * RAD]
  const hip = [p.shift, -(STAND - p.drop), -p.depth] as const
  const chest = [hip[0] + 49 * Math.sin(tilt), hip[1] - 49 * Math.cos(lean) * Math.cos(tilt), hip[2] + 49 * Math.sin(lean)] as const
  const side = (s: 1 | -1) => {
    const { x: spot, turn } = s === 1 ? stance.near : stance.far
    const x = spot + s * p.step
    const t = turn * RAD
    const l = bend3(
      [hip[0] + s * BONE.hipHalf, hip[1], hip[2]], [x, -FOOT.sole - p.rise, 0], BONE.thigh, BONE.shin,
      [s * Math.sin(t), 0, Math.cos(t)], s,
    )
    const leg: Leg = {
      hip: l.from, knee: l.mid, ankle: l.to, ball: { x: x + s * FOOT.ball * Math.sin(t), y: -Math.max(0, p.rise - HEEL) }, a1: l.a1, a2: l.a2, foot: turn, s, deep: l.deep,
    }
    const c = p.clavicle * RAD
    const [w, rise] = [s * BONE.clavicle * Math.cos(c), BONE.clavicle * Math.sin(c)]
    const S = [chest[0] + w * Math.cos(tilt), chest[1] + w * Math.sin(tilt) - rise, chest[2]]
    const near = s === 1
    const hold = stance.clasp
    const arm = hold
      ? arm3(S, [chest[0] + s * hold.x, chest[1] + hold.y, chest[2] + hold.z], [s * 0.55, 0.8, -0.25], s)
      : makeArm({ x: S[0]!, y: S[1]! }, 0, near ? p.shoulder : p.farShoulder, near ? p.elbow : p.farElbow, near ? p.wrist : p.farWrist, s)
    return { arm, leg }
  }
  return {
    view: 'stand', hip: { x: hip[0], y: hip[1] }, torso: p.torso, spine: p.sway, head: p.neck, near: side(1), far: side(-1),
    path: { shift: p.shift, drop: p.drop, depth: p.depth, twist: 0, step: p.step, rise: p.rise },
  }
}

/** Önkol izleyene doğru uzanır: ekranda bu oranda kısalır */
const TOWARD = 0.4
/** Yan yatış: dik duran gövde kalça çevresinde sway kadar sağa yatırılır; yakın yan altta kalır. */
export function buildTilt(p: Pose, hip: Vec = { x: 0, y: 0 }): Body {
  const [sin, cos] = [Math.sin(p.sway * RAD), Math.cos(p.sway * RAD)]
  const turn = (x: number, up: number): Vec => ({ x: hip.x + x * cos + up * sin, y: hip.y - up * cos + x * sin })
  const side = (s: 1 | -1) => {
    const near = s === 1
    const base = -s * p.sway
    const h = turn(s * BONE.hipHalf, 0)
    const [a1, a2] = near ? [base + p.hip, base + p.hip - p.knee] : [base + p.farHip, base + p.farHip - p.farKnee]
    const knee = along(h, a1, BONE.thigh, 0, s)
    const ankle = along(knee, a2, BONE.shin, 0, s)
    const leg: Leg = { hip: h, knee, ankle, ball: ankle, a1, a2, foot: a2 + 90, s }
    const S = turn(s * BONE.clavicle, 49)
    if (!near) return { leg, arm: makeArm(S, base, p.farShoulder, p.farElbow, p.farWrist, s) }
    const elbow = { x: S.x, y: S.y + BONE.upperArm }
    const depth = BONE.forearm * Math.sqrt(1 - TOWARD ** 2)
    const arm: Arm = {
      shoulder: S, elbow, wrist: { x: elbow.x + BONE.forearm * TOWARD, y: elbow.y }, a1: 0, a2: 90, hand: 90, s,
      deep: { z: [0, 0, depth], flex: 90, k1: 1, k2: TOWARD },
    }
    return { leg, arm }
  }
  return { view: 'tilt', hip, torso: 0, spine: p.sway, head: p.neck, near: side(1), far: side(-1) }
}

/** Önden görünümde ellerin yeri: orta çizgiden uzaklık ve ayaklardan uzaklık */
export interface Grips { near: { x: number; z: number }; far: { x: number; z: number } }
const WRIST_HEIGHT = 4
const TOE_X = 7
/** Parmak ucunda duran bileğin yüksekliği */
const RAISED_ANKLE = 15

/** Bakış: başın çaprazından ve biraz yukarıdan. Yakın yan izleyene dönüktür, baş sağdadır. */
const [YAW, PITCH] = [50 * RAD, 19 * RAD]
/** Dünya noktasını (x yana, y aşağı, z ayaktan başa) bakış uzayına çevirir; boylar değişmez */
export function seeFront([x, y, z]: readonly [number, number, number], yaw = YAW): [number, number, number] {
  const depth = z * Math.cos(yaw) + x * Math.sin(yaw)
  return [z * Math.sin(yaw) - x * Math.cos(yaw), y * Math.cos(PITCH) + depth * Math.sin(PITCH), depth * Math.cos(PITCH) - y * Math.sin(PITCH)]
}
/** Bakış uzayındaki noktanın dikine altındaki zemin noktası */
export function floorUnder([x, y, z]: readonly [number, number, number]): [number, number, number] {
  const height = z * -Math.sin(PITCH) + y * Math.cos(PITCH)
  return [x, y - height * Math.cos(PITCH), z + height * Math.sin(PITCH)]
}
type Point3 = [number, number, number]
/** Çizim için bakış uzayında eklemler ve yönler */
export interface Solid {
  hip: Point3; chest: Point3; /** pelvisin sırt yönü ve yakın yanı */ back: Point3; side: Point3
  /** Göğsün dönüşü, radyan */
  twist: number
  /** Bacağın arka yüzünün baktığı yön */
  calf: Point3
  near: SolidSide; far: SolidSide
}
interface SolidSide { shoulder: Point3; elbow: Point3; wrist: Point3; pole: Point3; hip: Point3; knee: Point3; ankle: Point3 }

/** Yüzüstü gövde. Ayaklar arkada (0,0) noktasında, gövde düz bir çizgi. */
export function buildFront(p: Pose, grips: Grips): Body {
  const [slope, sway] = [(90 - p.torso) * RAD, p.sway * RAD]
  /** Bilekten u kadar yukarıdaki gövde noktası */
  const line = (u: number, x = 0): Point3 =>
    [u * Math.sin(sway) + x, -(RAISED_ANKLE + u * Math.sin(slope) * Math.cos(sway)), u * Math.cos(slope) * Math.cos(sway)]
  const [hipU, chestU] = [BONE.shin + BONE.thigh, BONE.shin + BONE.thigh + BONE.torso]
  const make = (s: 1 | -1) => {
    const grip = s === 1 ? grips.near : grips.far
    const flare = (s === 1 ? p.flare : p.farFlare) * RAD
    const S = seeFront(line(chestU, s * BONE.clavicle))
    // Dirsek, omuz-el doğrusunun çevresinde `flare` yönüne düşer
    const pole = seeFront([s * Math.sin(flare), -0.12, -Math.cos(flare)])
    const arm = arm3(S, seeFront([grip.x, -WRIST_HEIGHT, grip.z]), pole, -s)
    const [hip, knee, ankle] = [seeFront(line(hipU, s * BONE.hipHalf)), seeFront(line(BONE.shin, s * 8)), seeFront(line(0, s * TOE_X))]
    const ball = seeFront([s * TOE_X, 0, 0])
    const xy = (q: Point3): Vec => ({ x: q[0], y: q[1] })
    const leg: Leg = { hip: xy(hip), knee: xy(knee), ankle: xy(ankle), ball: xy(ball), a1: 0, a2: 0, foot: 90, s: -s }
    const deep = arm.deep!.z
    const solid: SolidSide = {
      shoulder: S, elbow: [arm.elbow.x, arm.elbow.y, deep[1]], wrist: [arm.wrist.x, arm.wrist.y, deep[2]], pole, hip, knee, ankle,
    }
    return { arm, leg, solid }
  }
  const [n, f] = [make(1), make(-1)]
  const hip = seeFront(line(hipU))
  return {
    view: 'front', hip: { x: hip[0], y: hip[1] }, torso: p.torso, spine: p.sway, head: p.neck,
    near: { arm: n.arm, leg: n.leg }, far: { arm: f.arm, leg: f.leg },
    solid: {
      hip, chest: seeFront(line(chestU)), back: seeFront([0, -Math.cos(slope), -Math.sin(slope)]), side: seeFront([1, 0, 0]), twist: 0,
      calf: seeFront([0, -Math.cos(slope), -Math.sin(slope)]),
      near: n.solid, far: f.solid,
    },
  }
}

/** Oturuşta sabit bilekler: orta çizgiden uzaklık, yükseklik, öne uzaklık. Eller göğse göre: yana, aşağı, öne. */
const SEAT = { hip: 12, ankle: [7, -23, 53], hold: [2.2, 20, 26] } as const
/** Oturan kişiye daha yandan bakılır: geriye yaslanan gövde ve dizler açıkça görünür */
const SIT_YAW = 57 * RAD
export const seeSit = (p: readonly [number, number, number]) => seeFront(p, SIT_YAW)
export function buildSit(p: Pose): Body {
  const [lean, twist] = [-p.torso * RAD, p.twist * RAD]
  // Gövdenin kendi eksenleri: yukarı, sırt, yakın yan
  const up: Point3 = [0, -Math.cos(lean), -Math.sin(lean)]
  const back: Point3 = [0, Math.sin(lean), -Math.cos(lean)]
  const hip: Point3 = [0, -SEAT.hip, 0]
  /** Göğse göre nokta; `t` kadar gövde ekseni çevresinde döner */
  const onChest = (x: number, down: number, front: number, t: number): Point3 => {
    const [across, behind] = [x * Math.cos(t) + front * Math.sin(t), x * Math.sin(t) - front * Math.cos(t)]
    return [across, hip[1] + up[1] * (49 - down) + back[1] * behind, up[2] * (49 - down) + back[2] * behind]
  }
  const xy = (q: Point3): Vec => ({ x: q[0], y: q[1] })
  const make = (s: 1 | -1) => {
    const S = seeSit(onChest(s * BONE.clavicle, 0, 0, twist))
    // Eller gövdeden biraz fazla döner; dizlerin üstünden yüksek geçer, yanda kalçaya doğru alçalır
    const T = seeSit(onChest(s * SEAT.hold[0], SEAT.hold[1] + 34 * Math.sin(twist) ** 2, SEAT.hold[2], twist * 1.3))
    const pole = seeSit([s * 0.9, 0.3, -0.25])
    const arm = arm3(S, T, pole, -s)
    const l = bend3(seeSit([s * BONE.hipHalf, hip[1], 0]), seeSit([s * SEAT.ankle[0], SEAT.ankle[1], SEAT.ankle[2]]), BONE.thigh, BONE.shin, seeSit([s * 0.12, -1, 0]), -s)
    const [z, az] = [l.deep.z, arm.deep!.z]
    const leg: Leg = { hip: l.from, knee: l.mid, ankle: l.to, ball: l.to, a1: l.a1, a2: l.a2, foot: 90, s: -s, deep: l.deep }
    const point = (q: Vec, d: number): Point3 => [q.x, q.y, d]
    const solid: SolidSide = {
      shoulder: S, elbow: point(arm.elbow, az[1]), wrist: point(arm.wrist, az[2]), pole,
      hip: point(l.from, z[0]), knee: point(l.mid, z[1]), ankle: point(l.to, z[2]),
    }
    return { arm, leg, solid }
  }
  const [n, f] = [make(1), make(-1)]
  const pelvis = seeSit(hip)
  return {
    view: 'sit', hip: xy(pelvis), torso: p.torso, spine: 0, head: p.neck, near: { arm: n.arm, leg: n.leg }, far: { arm: f.arm, leg: f.leg },
    solid: {
      hip: pelvis, chest: seeSit([0, hip[1] + up[1] * 49, up[2] * 49]), back: seeSit(back), side: seeSit([1, 0, 0]), twist,
      calf: seeSit([0, 1, -0.7]), near: n.solid, far: f.solid,
    },
  }
}
/** Oturan gövdenin sabit kalça noktası, ekranda */
export const SEAT_HIP: Vec = { x: seeSit([0, -SEAT.hip, 0])[0], y: seeSit([0, -SEAT.hip, 0])[1] }

/** Çaprazdan ayakta duruş: ayakların orta çizgiden uzaklığı, omuzdan bileğe uzanan kol boyu */
const POST = { hip: 94.2, foot: 11, arm: 56.7 } as const
export function buildQuarter(p: Pose): Body {
  const lean = p.torso * RAD
  const hip: Point3 = [0, -POST.hip, 0]
  const chest: Point3 = [0, hip[1] - 49 * Math.cos(lean), 49 * Math.sin(lean)]
  const xy = (q: Point3): Vec => ({ x: q[0], y: q[1] })
  const make = (s: 1 | -1) => {
    const near = s === 1
    const [raise, fore] = [((near ? p.shoulder : p.farShoulder) - 90) * RAD, (near ? p.flare : p.farFlare) * RAD]
    // Kol kalkarken omuz da biraz yükselir
    const S: Point3 = [s * BONE.clavicle, chest[1] - 3 * Math.sin(raise), chest[2] + 2 * Math.sin(fore)]
    const dir = [s * Math.cos(raise) * Math.cos(fore), -Math.sin(raise), Math.cos(raise) * Math.sin(fore)] as const
    const T: Point3 = [S[0] + dir[0] * POST.arm, S[1] + dir[1] * POST.arm, S[2] + dir[2] * POST.arm]
    const pole = seeFront([0, 0.6, -0.8])
    const shoulder = seeFront(S)
    const arm = arm3(shoulder, seeFront(T), pole, -s)
    const l = bend3(seeFront([s * BONE.hipHalf, hip[1], 0]), seeFront([s * POST.foot, -FOOT.sole, 0]), BONE.thigh, BONE.shin, seeFront([s * 0.2, 0, 1]), -s)
    const [z, az] = [l.deep.z, arm.deep!.z]
    const leg: Leg = { hip: l.from, knee: l.mid, ankle: l.to, ball: xy(seeFront([s * (POST.foot + 3), 0, FOOT.ball])), a1: l.a1, a2: l.a2, foot: 90, s: -s, deep: l.deep }
    const point = (q: Vec, d: number): Point3 => [q.x, q.y, d]
    const solid: SolidSide = {
      shoulder, elbow: point(arm.elbow, az[1]), wrist: point(arm.wrist, az[2]), pole,
      hip: point(l.from, z[0]), knee: point(l.mid, z[1]), ankle: point(l.to, z[2]),
    }
    return { arm, leg, solid }
  }
  const [n, f] = [make(1), make(-1)]
  const pelvis = seeFront(hip)
  const back = seeFront([0, Math.sin(lean), -Math.cos(lean)])
  return {
    view: 'quarter', hip: xy(pelvis), torso: p.torso, spine: 0, head: p.neck, near: { arm: n.arm, leg: n.leg }, far: { arm: f.arm, leg: f.leg },
    solid: { hip: pelvis, chest: seeFront(chest), back, side: seeFront([1, 0, 0]), twist: 0, calf: seeFront([0, 0, -1]), near: n.solid, far: f.solid },
  }
}
export const POST_HIP: Vec = { x: seeFront([0, -POST.hip, 0])[0], y: seeFront([0, -POST.hip, 0])[1] }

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
export type Part = 'hip' | 'shoulder' | 'hands' | 'hand' | 'elbow' | 'knee' | 'ankle' | 'ball' | 'farHand' | 'farElbow' | 'farAnkle' | 'farBall'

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
    case 'knee': return body.near.leg.knee
    case 'ankle': return body.near.leg.ankle
    case 'ball': return body.near.leg.ball
    case 'farHand': return body.far.arm.wrist
    case 'farElbow': return body.far.arm.elbow
    case 'farAnkle': return body.far.leg.ankle
    case 'farBall': return body.far.leg.ball
  }
}

/** a açısının, `near` açısına en yakın eşi: baş aşağı duruşta uzuv 360 derece dönmüş görünmesin */
const unwrap = (a: number, near: number) => a + 360 * Math.round((near - a) / 360)

/** Uzvu, ucu hedefe değecek şekilde yeniden çözer; el ve ayağın duruşu korunur. */
export function reach(body: Body, part: Part, target: Vec): Body {
  const side = part.startsWith('far') ? 'far' : 'near'
  const { arm, leg } = body[side]
  if (part === 'hand' || part === 'farHand') {
    const { a1: line, flex } = twoBone(arm.shoulder, target, BONE.upperArm, BONE.forearm, 1, arm.s)
    const a1 = unwrap(line, arm.a1)
    const next = makeArm(arm.shoulder, 0, a1, flex, arm.hand - (a1 + flex), arm.s)
    return { ...body, [side]: { arm: next, leg } }
  }
  if (part === 'ball' || part === 'farBall' || part === 'ankle' || part === 'farAnkle') {
    const ankle = part.endsWith('nkle') ? target : add(target, sub(leg.ankle, leg.ball))
    const { a1: line, flex } = twoBone(leg.hip, ankle, BONE.thigh, BONE.shin, -1, leg.s)
    const a1 = unwrap(line, leg.a1)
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
  if (b.view === 'front') {
    // Kollar eklem açısıyla değil, yerdeki ellerle belirlenir; yalnızca gerçek dirsek açısı okunur.
    return { ...pose({ torso: b.torso, sway: b.spine, neck: b.head, elbow: b.near.arm.deep!.flex, far: { elbow: b.far.arm.deep!.flex } }) }
  }
  if (b.view === 'sit') {
    const flex = (l: Leg | Arm) => l.deep!.flex
    return pose({
      torso: b.torso, twist: b.solid!.twist / RAD, neck: b.head, elbow: flex(b.near.arm), knee: flex(b.near.leg),
      far: { elbow: flex(b.far.arm), knee: flex(b.far.leg) },
    })
  }
  if (b.view === 'quarter') {
    const flex = (l: Leg | Arm) => l.deep!.flex
    return pose({ torso: b.torso, neck: b.head, elbow: flex(b.near.arm), knee: flex(b.near.leg), far: { elbow: flex(b.far.arm), knee: flex(b.far.leg) } })
  }
  if (b.view === 'tilt') return pose({ sway: b.spine, neck: b.head })
  if (b.view === 'stand') {
    const flex = (l: Leg | Arm) => l.deep?.flex ?? l.a2 - l.a1
    return pose({
      torso: b.torso, sway: b.spine, neck: b.head, ...b.path, elbow: flex(b.near.arm), knee: flex(b.near.leg),
      far: { elbow: flex(b.far.arm), knee: flex(b.far.leg) },
    })
  }
  const chest = b.view === 'side' ? b.torso + b.spine : 0
  const pelvis = b.view === 'side' ? b.torso : 0
  const arm = (a: Arm) => [a.a1 + chest, a.deep?.flex ?? a.a2 - a.a1, a.hand - a.a2] as const
  const leg = (l: Leg) => [l.a1 + pelvis, l.a1 - l.a2, l.foot - l.a2 - 90] as const
  const [shoulder, elbow, wrist] = arm(b.near.arm)
  const [farShoulder, farElbow, farWrist] = arm(b.far.arm)
  const [hip, knee, ankle] = leg(b.near.leg)
  const [farHip, farKnee, farAnkle] = leg(b.far.leg)
  return {
    torso: b.torso, spine: b.spine, neck: b.head - chest, clavicle: 0, sway: 0, flare: 0, farFlare: 0, shift: 0, drop: 0, depth: 0, twist: 0, step: 0, rise: 0,
    shoulder, elbow, wrist, hip, knee, ankle, farShoulder, farElbow, farWrist, farHip, farKnee, farAnkle,
  }
}
