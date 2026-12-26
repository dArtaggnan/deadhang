/**
 * İskelete giydirilen atletik gövde. Her parça kendi kemiğine bağlıdır ve eklemle döner;
 * kaslar ayrı şekillerdir, çalışan bölge renklendirilir.
 * Noktalar [kemik boyunca, öne] biçiminde, cm cinsindendir.
 */
import { circle, onBone, rims, smooth, type Pt } from './draw'
import { HANDS, type HandKind } from './hands'
import type { Muscle } from './muscles'
import { add, along, floorUnder, FOOT, lerp, seeFront, seeSit, spinePoint, type Arm, type Body, type Leg, type Solid, type Vec } from './rig'
import { blob, cross, fine, oblate, flat, minus, outline, patch, plus, rim, tube, unit, type Profile, type Ring, type V3 } from './solid'

/** shade: uzvun ışık almayan kenarı; kasın da üstüne biner. shadow: yere düşen gölge. fold: şortun kabaran yeri */
export type Tone = 'skin' | 'belly' | 'short' | 'shoe' | 'crease' | 'shade' | 'shadow' | 'fold'
/** merge: çevresine boşluk çizilmez, komşu grupla tek parça görünür */
export interface Shape { d: string; tone: Tone; muscle?: Muscle; merge?: boolean }
/** Aynı gruptaki parçalar tek siluet gibi çizilir; gruplar arasında ince boşluk kalır. */
export interface Group { id: string; far: boolean; shapes: Shape[] }

// --- Yandan görünüm ---
const S = {
  upperArm: [[-3, 4], [3, 6.3], [9, 6.9], [16, 6.6], [23, 5.2], [30, 4.4], [32, 0], [30, -4.5], [23, -5.5], [15, -6.9], [7, -7], [-1, -5]],
  frontDelt: [[-6, 0.4], [-4.6, 4.8], [1, 7.6], [8, 6.2], [14, 1.4], [6, 0.4]],
  rearDelt: [[-6, -0.6], [-4, -5], [2, -7.2], [8.6, -5.2], [14, 0.2], [6, -0.6]],
  biceps: [[9.5, 3.6], [14, 5.9], [20, 5.1], [26, 2.9], [20, 1.2], [13.5, 1.2]],
  triceps: [[8, -3.8], [13, -6.1], [19, -5.4], [25.5, -3.2], [20, -0.6], [13, -0.8]],
  forearm: [[-2, 3.6], [4, 5.3], [9, 5.2], [16, 4], [23, 2.9], [28, 2.6], [28, -2.6], [22, -3], [14, -4.4], [6, -5.2], [-1, -4]],
  flexor: [[2, 2], [6, 4.4], [12, 3.7], [20, 1.9], [13, 0.6], [6, 0.7]],
  extensor: [[2, -2.2], [6, -4.3], [12, -3.7], [20, -1.8], [13, -0.5], [6, -0.5]],
  thigh: [[-3, 7.5], [5, 9.8], [15, 10.4], [26, 9], [36, 7], [44, 6], [47.5, 1], [44, -5.3], [36, -6.4], [26, -8.2], [14, -9.8], [4, -10.2], [-3, -8]],
  quads: [[13, 7.6], [18, 9.2], [26, 7.8], [35, 5.6], [40.5, 3.6], [35, 1.5], [25, 0.8], [16, 1.6]],
  hamstrings: [[14, -5], [18, -8.2], [26, -7], [35, -5.2], [40, -3.6], [34, -1.3], [25, -0.7], [17, -1]],
  thighShort: [[-3, 8], [5, 10.4], [15, 11], [18.5, 0], [15, -10.3], [4, -10.8], [-3, -8.4]],
  shin: [[-2, 5], [6, 5.3], [16, 4.6], [30, 3.6], [40, 3.3], [45, 3], [45, -3.4], [36, -3.5], [27, -5], [17, -7.7], [8, -7.3], [0, -5.2]],
  calf: [[4, -3.2], [9, -6.2], [16, -6.6], [24, -4.6], [31, -2.8], [24, -1], [14, -0.4], [7, -0.8]],
  shinFront: [[6, 3.4], [14, 3.6], [25, 2.7], [33, 1.4], [24, 0.8], [13, 1.2]],
  knee: [[-3.5, 4.4], [0, 6.2], [4, 4.6], [3, 2], [-2.5, 2]],
} satisfies Record<string, Pt[]>

const TORSO = {
  outline: [[-7, 4], [0, 8.6], [8, 9.5], [18, 9.2], [28, 11], [37, 13.6], [45, 13], [51, 9.4], [57, 5.2], [60, 0], [57, -6.6], [51, -10.8], [43, -12.6], [33, -11.2], [23, -8.4], [15, -8.6], [7, -11.6], [-2, -12.2], [-9, -7.5], [-10, -1]],
  short: [[-7, 4], [0, 9], [7, 10], [13, 9.9], [13.4, 0], [13, -9.4], [7, -12.1], [-2, -12.6], [-9, -7.8], [-10, -1]],
  pec: [[33.5, 7], [36, 12], [43, 12.1], [49, 8.6], [48.5, 2.6], [41, 2], [36, 3.4]],
  abs1: [[14.5, 4.6], [15, 8.3], [21, 8.4], [21.4, 4.8], [18, 4]],
  abs2: [[22.4, 4.9], [22.4, 8.7], [27.5, 9.8], [28, 5.6], [25, 4.6]],
  abs3: [[29, 5.8], [29, 10.3], [32.8, 11.2], [33, 6.4], [31, 5.5]],
  obliques: [[14.5, -2], [14.5, 3.2], [22, 3.6], [31, 4.6], [31, 0], [23, -2.2], [18, -3.4]],
  lats: [[18, -5.6], [23, -7.4], [32, -10], [41, -11.2], [45.5, -6.5], [41, -1], [33, -1.4], [24, -3.9]],
  traps: [[44, -11], [50, -9.7], [56, -6], [60, -3.6], [57, -0.8], [50, -4.6], [46, -7]],
  lowerBack: [[14.6, -4.2], [14.6, -7.6], [20, -7.4], [17.4, -4.4]],
  hipFlexor: [[-3, 3.4], [1, 7.4], [8, 8.2], [11, 5.4], [6, 3], [0, 1.6]],
  glutes: [[-7.5, -5], [-3, -10.6], [5, -10.6], [10.4, -7.6], [9.5, -2], [2, 0], [-5, -1]],
} satisfies Record<string, Pt[]>

/** Baş: [yukarı, öne]. Profil siluet; yüz ayrıntısı yok. */
const HEAD: Pt[] = [
  [12, -1], [10.8, 4.2], [7, 7.6], [2, 8.6], [-3, 8.5], [-7.4, 7.6], [-9.8, 5.2],
  [-9, 1.4], [-6.6, -3.4], [-4, -7.4], [0.6, -9.8], [6, -9.3], [10.4, -5.8],
]

/** Yuvarlak uçlu parmak; uca yakın ek noktalar kavisin köşelenmesini önler */
function finger(p: Vec, q: Vec, r1: number, r2: number): string {
  const len = Math.max(Math.hypot(q.x - p.x, q.y - p.y), 0.01)
  const [ux, uy] = [(q.x - p.x) / len, (q.y - p.y) / len]
  const at = (t: number, r: number, turn: number): Vec => {
    const [u, v] = [t * len + Math.cos(turn) * r, Math.sin(turn) * r]
    return { x: p.x + ux * u - uy * v, y: p.y + uy * u + ux * v }
  }
  const cap = [-90, -45, 0, 45, 90].map((d) => (d * Math.PI) / 180)
  const side = (v: 1 | -1, t: number) => at(t, lerp(r1, r2, t), (v * Math.PI) / 2)
  return smooth([side(-1, 0.4), side(-1, 0.85), ...cap.map((d) => at(1, r2, d)), side(1, 0.85), side(1, 0.4), ...cap.map((d) => at(0, r1, d + Math.PI))])
}

/** Bilekten başlayan el: önce avuç, üstüne parmaklar ve aralarındaki çizgiler. */
function handShapes(wrist: Vec, angle: number, kind: HandKind, s = 1): Shape[] {
  const { palm, fingers, creases = [], curled } = HANDS[kind]
  const at = ([u, v]: Pt) => along(wrist, angle, u, v, s)
  return [
    { d: smooth(palm.map(at)), tone: 'skin' },
    ...fingers.map(([p, q, a, b]): Shape => ({ d: finger(at(p), at(q), a, b), tone: curled ? 'belly' : 'skin' })),
    ...creases.map(([p, q]): Shape => ({ d: limb(at(p), at(q), 0.24, 0.24), tone: 'crease' })),
  ]
}

/** Kemiğe bağlı uzvun gölgeli kenarları. `k`: ekranda kısalma */
const boneShade = (origin: Vec, a: number, pts: readonly Pt[], s = 1, k = 1): Shape => ({ d: rims(pts, (u, v) => along(origin, a, u * k, v, s)), tone: 'shade' })

function sideArm(arm: Arm, hand: HandKind): Shape[] {
  const upper = (p: Pt[]) => smooth(onBone(arm.shoulder, arm.a1, p))
  const lower = (p: Pt[]) => smooth(onBone(arm.elbow, arm.a2, p))
  return [
    ...handShapes(arm.wrist, arm.hand, hand),
    { d: upper(S.upperArm), tone: 'skin' },
    { d: circle(arm.shoulder, 7.6), tone: 'skin' },
    { d: circle(arm.elbow, 4.6), tone: 'skin' },
    { d: lower(S.forearm), tone: 'skin' },
    { d: lower(S.flexor), tone: 'belly', muscle: 'forearm' },
    { d: lower(S.extensor), tone: 'belly', muscle: 'forearm' },
    { d: upper(S.biceps), tone: 'belly', muscle: 'biceps' },
    { d: upper(S.triceps), tone: 'belly', muscle: 'triceps' },
    { d: upper(S.rearDelt), tone: 'belly', muscle: 'rearDelt' },
    { d: upper(S.frontDelt), tone: 'belly', muscle: 'frontDelt' },
    boneShade(arm.elbow, arm.a2, S.forearm),
    boneShade(arm.shoulder, arm.a1, S.upperArm),
  ]
}

function sideFoot(leg: Leg, planted: number): Shape {
  // Ayak ucu yere basıyorsa topuk kalksa da parmaklar yere yatık kalır.
  const toe = lerp(leg.foot, 90, planted)
  const at = (u: number, v: number) => along(leg.ankle, leg.foot, u, v)
  const tip = (u: number, v: number) => along(leg.ball, toe, u, v)
  return {
    tone: 'shoe',
    d: smooth([
      at(-4.6, 4), at(3.6, 4), at(8, 0.4), tip(2, 4.6), tip(7, 3), tip(8.4, 0.9), tip(6.5, 0), tip(0, 0),
      at(5, -FOOT.sole + 0.5), at(-5, -FOOT.sole), at(-7.4, -4.6), at(-6, 0),
    ], 0.8),
  }
}

function sideLeg(leg: Leg, planted: number): Shape[] {
  const upper = (p: Pt[]) => smooth(onBone(leg.hip, leg.a1, p))
  const lower = (p: Pt[]) => smooth(onBone(leg.knee, leg.a2, p))
  return [
    { d: lower(S.shin), tone: 'skin' },
    { d: sideFoot(leg, planted).d, tone: 'shoe' },
    { d: circle(leg.knee, 5.9), tone: 'skin' },
    { d: upper(S.thigh), tone: 'skin' },
    { d: lower(S.calf), tone: 'belly', muscle: 'calves' },
    { d: lower(S.shinFront), tone: 'belly' },
    { d: upper(S.quads), tone: 'belly', muscle: 'quads' },
    { d: upper(S.hamstrings), tone: 'belly', muscle: 'hamstrings' },
    { d: lower(S.knee), tone: 'belly' },
    boneShade(leg.knee, leg.a2, S.shin),
    boneShade(leg.hip, leg.a1, S.thigh),
    { d: circle(leg.hip, 10.9), tone: 'short' },
    { d: upper(S.thighShort), tone: 'short' },
  ]
}

function sideTorso(b: Body, breath: number): Shape[] {
  // Nefes yalnızca göğüs ve karın hattını kımıldatır; kemikler oynamaz.
  const swell = (u: number, v: number) => (u > 14 && u < 52 ? v * (1 + breath * (v > 0 ? 0.05 : 0.02)) : v)
  const on = (pts: Pt[]) => smooth(pts.map(([u, v]) => spinePoint(b.hip, b.torso, b.spine, u, swell(u, v))))
  const neck = spinePoint(b.hip, b.torso, b.spine, 55, -1)
  const up = 180 - b.head
  const headAt = (u: number, v: number) => along(along(neck, up, 19, -2.6), up, u, -v)
  const neckAt = (u: number, v: number) => along(neck, up, u, -v)
  return [
    { d: smooth([neckAt(-3, 5.6), neckAt(4, 4.8), neckAt(10, 5), neckAt(16, 4), neckAt(17, -4), neckAt(11, -5.4), neckAt(5, -5.8), neckAt(-4, -8)]), tone: 'skin' },
    { d: smooth(HEAD.map(([u, v]) => headAt(u, v))), tone: 'skin' },
    { d: on(TORSO.outline), tone: 'skin' },
    { d: on(TORSO.traps), tone: 'belly', muscle: 'traps' },
    { d: on(TORSO.lats), tone: 'belly', muscle: 'lats' },
    { d: on(TORSO.lowerBack), tone: 'belly', muscle: 'lowerBack' },
    { d: on(TORSO.obliques), tone: 'belly', muscle: 'obliques' },
    { d: on(TORSO.abs1), tone: 'belly', muscle: 'abs' },
    { d: on(TORSO.abs2), tone: 'belly', muscle: 'abs' },
    { d: on(TORSO.abs3), tone: 'belly', muscle: 'abs' },
    { d: on(TORSO.pec), tone: 'belly', muscle: 'chest' },
    { d: rims(TORSO.outline, (u, v) => spinePoint(b.hip, b.torso, b.spine, u, swell(u, v))), tone: 'shade' },
    { d: rims(HEAD, headAt), tone: 'shade' },
    { d: on(TORSO.short), tone: 'short' },
  ]
}

// --- Arkadan görünüm: v ekseni vücudun dışına doğru ---
const B = {
  upperArm: [[-2, 5.4], [5, 7], [13, 6.6], [22, 5.2], [30, 4.7], [32, 0], [30, -4.7], [22, -5.4], [13, -6.6], [5, -6.4], [-2, -5]],
  deltoid: [[-6, 0], [-4, 5.4], [2, 7.7], [8, 6.6], [14, 1.6], [9, -4], [2, -6.6], [-4, -5]],
  triceps: [[8, 2.6], [12, 5.4], [19, 4.5], [26, 2.6], [22, -0.6], [13, -1.4]],
  biceps: [[9, -3], [14, -5.6], [21, -4.6], [26, -2.8], [20, -1.8], [13, -2.4]],
  forearm: [[-2, 4.2], [5, 5.6], [12, 4.8], [21, 3.2], [28, 2.8], [28, -2.8], [21, -3.2], [12, -4.8], [5, -5.6], [-2, -4.2]],
  forearmOut: [[2, 2.4], [6, 4.5], [13, 3.6], [20, 1.9], [13, 0.6], [6, 0.8]],
  forearmIn: [[2, -2.4], [6, -4.5], [13, -3.6], [20, -1.9], [13, -0.6], [6, -0.8]],
  thigh: [[-4, 7.4], [4, 9.6], [14, 9.4], [26, 7.8], [37, 6], [44, 5.8], [47, 0], [44, -5.4], [37, -5.6], [26, -7], [14, -8], [4, -8.4], [-4, -7]],
  hamOut: [[17, 5], [20, 7.4], [28, 5.9], [38, 3.8], [40, 2.2], [30, 0.9], [20, 1]],
  hamIn: [[17, -5], [20, -6.4], [28, -5.4], [38, -3.6], [40, -2], [30, -0.7], [20, -0.6]],
  short: [[-4, 8], [4, 10.2], [15, 10], [18, 0], [15, -8.6], [4, -9], [-4, -7.4]],
  shin: [[-2, 5], [6, 6.6], [14, 6.9], [24, 5], [35, 3.4], [44, 3.2], [44, -3.2], [35, -3.4], [24, -4.8], [14, -6.4], [6, -6], [-2, -4.8]],
  calfOut: [[4, 3], [9, 5.7], [15, 5.5], [22, 3], [24, 1.2], [14, 0.6], [7, 0.8]],
  calfIn: [[4, -3], [10, -5.4], [17, -5.1], [25, -2.6], [26, -1], [15, -0.5], [7, -0.7]],
  foot: [[-2, 3.4], [4, 4.6], [10, 5], [16, 3.6], [18, 0], [16, -3.4], [10, -4.2], [4, -3.8], [-2, -3.2]],
} satisfies Record<string, Pt[]>

function backArm(arm: Arm, hand: HandKind): Shape[] {
  const upper = (p: Pt[]) => smooth(onBone(arm.shoulder, arm.a1, p.map(([u, v]) => [u, -v] as Pt), arm.s))
  const lower = (p: Pt[]) => smooth(onBone(arm.elbow, arm.a2, p.map(([u, v]) => [u, -v] as Pt), arm.s))
  const deltoid = smooth(onBone(arm.shoulder, arm.a1, B.deltoid, arm.s))
  return [
    { d: upper(B.upperArm), tone: 'skin' },
    { d: deltoid, tone: 'skin' },
    { d: circle(arm.elbow, 4.8), tone: 'skin' },
    { d: lower(B.forearm), tone: 'skin' },
    ...handShapes(arm.wrist, arm.hand, hand, arm.s),
    { d: lower(B.forearmOut), tone: 'belly', muscle: 'forearm' },
    { d: lower(B.forearmIn), tone: 'belly', muscle: 'forearm' },
    { d: upper(B.biceps), tone: 'belly', muscle: 'biceps' },
    { d: upper(B.triceps), tone: 'belly', muscle: 'triceps' },
    // Omuz kası kemiğin üstünü örter: kol kalkınca boyuna doğru toplanır.
    { d: deltoid, tone: 'belly', muscle: 'rearDelt' },
    boneShade(arm.elbow, arm.a2, B.forearm, arm.s),
    boneShade(arm.shoulder, arm.a1, B.upperArm, arm.s),
  ]
}

function backLeg(leg: Leg): Shape[] {
  const upper = (p: Pt[]) => smooth(onBone(leg.hip, leg.a1, p, leg.s))
  const lower = (p: Pt[]) => smooth(onBone(leg.knee, leg.a2, p, leg.s))
  return [
    { d: lower(B.shin), tone: 'skin' },
    { d: smooth(onBone(leg.ankle, leg.a2, B.foot, leg.s)), tone: 'shoe' },
    { d: circle(leg.knee, 5.4), tone: 'skin' },
    { d: upper(B.thigh), tone: 'skin' },
    { d: lower(B.calfOut), tone: 'belly', muscle: 'calves' },
    { d: lower(B.calfIn), tone: 'belly', muscle: 'calves' },
    { d: upper(B.hamOut), tone: 'belly', muscle: 'hamstrings' },
    { d: upper(B.hamIn), tone: 'belly', muscle: 'hamstrings' },
    boneShade(leg.knee, leg.a2, B.shin, leg.s),
    boneShade(leg.hip, leg.a1, B.thigh, leg.s),
    { d: upper(B.short), tone: 'short' },
  ]
}

/** Gövdenin yan hattı, arkadan ve önden: [kalçadan yukarı, yana] */
const FLANK: Pt[] = [1, -1].flatMap((s) => ([[12, 13.6], [17, 13.2], [27, 15.6], [38, 18.6]] as Pt[]).map(([u, v]) => [u, v * s] as Pt))

/** Başa yapışık, ince kulak: siluetten yalnızca biraz taşar */
const ear = (c: Vec): Shape => ({ d: smooth([[0, -2.6], [0.9, -1.5], [1, 0.4], [0, 2.6], [-1, 0.4], [-0.9, -1.5]].map(([x, y]) => add(c, { x: x!, y: y! }))), tone: 'skin' })

function backTorso(b: Body): Shape[] {
  const at = (s: number, x: number, up: number): Vec => ({ x: b.hip.x + s * x, y: b.hip.y - up })
  const both = (make: (s: 1 | -1, arm: Arm) => Vec[]) => [...make(1, b.near.arm), ...make(-1, b.far.arm).reverse()]
  /** Koltuk altı: kol kalkınca sırt kasıyla birlikte uzar */
  const armpit = (s: number, arm: Arm, u: number, v: number) => along(arm.shoulder, arm.a1, u, -v, s)
  const mirrored = (tone: Tone, muscle: Muscle, make: (s: 1 | -1, arm: Arm) => Vec[]): Shape[] => [
    { d: smooth(make(1, b.near.arm)), tone, muscle },
    { d: smooth(make(-1, b.far.arm)), tone, muscle },
  ]
  const headAt = add(b.hip, { x: 0, y: -76 })
  const outline = both((s, arm) => [
    at(s, 5.6, 64),
    at(s, 7, 58.5),
    add(arm.shoulder, { x: -s * 7, y: -5.4 }),
    add(arm.shoulder, { x: s * 1, y: -4 }),
    armpit(s, arm, 6, -6),
    at(s, 18.8, 38),
    at(s, 15.6, 27),
    at(s, 13.2, 17),
    at(s, 14.6, 8),
    at(s, 16.6, 0),
    at(s, 14, -8),
    at(s, 3, -10),
  ])
  return [
    { d: smooth([[5.4, 56], [5.2, 66], [6, 71], [0, 74], [-6, 71], [-5.2, 66], [-5.4, 56]].map(([x, u]) => at(1, x!, u!))), tone: 'skin' },
    { d: smooth(outline), tone: 'skin' },
    ear(add(headAt, { x: 8.2, y: 0.6 })),
    ear(add(headAt, { x: -8.2, y: 0.6 })),
    { d: smooth([[0, -12], [6, -10], [8.7, -3], [8, 5], [4.6, 10.6], [0, 12], [-4.6, 10.6], [-8, 5], [-8.7, -3], [-6, -10]].map(([x, y]) => add(headAt, { x: x!, y: y! }))), tone: 'skin' },
    ...mirrored('belly', 'lats', (s, arm) => [
      at(s, 2, 17), at(s, 10.6, 17), at(s, 14, 27), at(s, 17, 37), armpit(s, arm, 7, -4), at(s, 12.5, 41), at(s, 6.6, 35), at(s, 2, 27),
    ]),
    ...mirrored('belly', 'rearDelt', (s, arm) => [
      at(s, 8, 42), add(arm.shoulder, { x: -s * 5.4, y: 1.6 }), add(arm.shoulder, { x: -s * 3, y: 6 }), at(s, 12.6, 42.6), at(s, 9, 39.4),
    ]),
    ...mirrored('belly', 'traps', (s, arm) => [
      at(s, 0.6, 64), at(s, 4.4, 62), at(s, 6.4, 57), add(arm.shoulder, { x: -s * 5, y: -3 }), at(s, 8.4, 46), at(s, 4, 36), at(s, 0.6, 28),
    ]),
    { d: rims(FLANK, (u, v) => at(1, v, u)), tone: 'shade' },
    { d: smooth(both((s) => [at(s, 1, 13), at(s, 13.8, 13), at(s, 16.4, 6), at(s, 18.9, -2), at(s, 17.6, -10), at(s, 3, -11)]), 0.8), tone: 'short' },
    ...mirrored('short', 'glutes', (s) => [at(s, 1.4, -8), at(s, 9, -9.4), at(s, 14.6, -2), at(s, 12, 5), at(s, 3.4, 5.4), at(s, 1.2, 0)]),
  ]
}

// --- Ortak yardımcılar ---
/** İki nokta arasında, uçları farklı kalınlıkta uzuv */
function limb(p: Vec, q: Vec, r1: number, r2: number): string {
  const len = Math.max(Math.hypot(q.x - p.x, q.y - p.y), 0.01)
  const [ux, uy] = [(q.x - p.x) / len, (q.y - p.y) / len]
  const at = (o: Vec, r: number, along: number, side: number) => ({ x: o.x + (ux * along - uy * side) * r, y: o.y + (uy * along + ux * side) * r })
  return smooth([at(p, r1, 0, 1), at(p, r1, -0.75, 0.7), at(p, r1, -1, 0), at(p, r1, -0.75, -0.7), at(p, r1, 0, -1), at(q, r2, 0, -1), at(q, r2, 0.75, -0.7), at(q, r2, 1, 0), at(q, r2, 0.75, 0.7), at(q, r2, 0, 1)])
}

/** Omuz başı: kol boyunca incelen damla */
const FRONT_DELT: Pt[] = [[-5.6, 0], [-4, 4.8], [1.5, 6], [7, 4.4], [12.5, 0.4], [7, -3.6], [1, -5.4], [-4, -4.4]]

// --- Yüzüstü, çaprazdan görünüm: üç boyutlu parçalar ---
/** Gövde: [kalçadan uzaklık, yarı genişlik, yarı kalınlık, sırta kayma] */
const TRUNK: Profile = fine([
  [-11, 8, 6.5], [-6, 13.6, 9.4, 0.6], [0, 15.8, 10.4, 0.8], [6, 15.2, 9.9, 0.5], [13, 13.9, 9, 0], [20, 13.2, 8.8, -0.2], [28, 14.8, 9.9, -0.2],
  [36, 17.6, 11.2, -0.2], [43, 18.6, 11.4, 0], [49, 17, 10, 0.8], [54, 11.5, 7.6, 1.6], [58, 6.6, 6.2, 1.6], [64, 5.8, 5.8, 1], [68, 5.2, 5.2, 0.6], [72, 3, 3, 0.2],
])
const TRUNK_SHORT: Profile = TRUNK.slice(0, 12).map(([u, a, b, c]) => [u, a + 0.5, b + 0.5, c] as const)
/** Baş: çene yere bakar */
const SKULL: Profile = fine([[-10, 3, 3, -4.4], [-8, 5.4, 5.6, -3.2], [-4, 7.2, 8, -1.4], [0, 7.9, 9, -0.2], [4, 7.9, 9, 0.4], [8, 6.6, 7.4, 0.4], [10.6, 4.4, 5, 0.2], [12, 1.6, 2, 0]])
const UPPER_ARM: Profile = fine([[-7.4, 1, 1], [-6.4, 3.4, 3.6], [-3.8, 6, 6.2], [1, 7.1, 7.2], [6, 6.8, 7], [13, 5.7, 6.4], [21, 4.9, 5.4], [28, 4.4, 4.6], [31.5, 3.9, 4.1], [34, 1.2, 1.2]])
const FOREARM: Profile = fine([[-4, 1.2, 1.2], [-2.4, 3.6, 3.8], [1, 4.6, 4.7], [6, 5.3, 4.8], [12, 4.8, 4.2], [20, 3.4, 2.9], [27, 2.9, 2.3], [28.5, 2.4, 2]])
const THIGH: Profile = fine([[0, 9.4, 9.8], [10, 9.6, 10], [22, 8.4, 8.8], [34, 6.6, 6.9], [42, 5.8, 6.1], [46, 5, 5.2]])
const THIGH_SHORT: Profile = fine([[-9, 4, 4.4], [-6.5, 7.6, 8], [-2, 9.8, 10.2], [6, 10.2, 10.6], [13, 9.9, 10.3]])
const SHIN: Profile = fine([[-3, 4.8, 5], [2, 5.6, 5.6], [10, 5.9, 5.9, 1.2], [17, 5.4, 5.4, 1.2], [27, 4.2, 4.2, 0.5], [38, 3.3, 3.4], [43, 3.3, 3.5]])

function solidLeg(leg: Solid['near'], back: V3, shoe: (readonly [V3, number])[]): Shape[] {
  const thigh = tube(leg.hip, leg.knee, back, THIGH)
  const shin = tube(leg.knee, leg.ankle, back, SHIN)
  return [
    { d: blob(shoe), tone: 'shoe' },
    { d: outline(shin), tone: 'skin' },
    { d: outline(thigh), tone: 'skin' },
    { d: patch(shin, [[4, -60], [11, -72], [20, -50], [26, 0], [20, 50], [11, 72], [4, 60], [7, 0]]), tone: 'belly', muscle: 'calves' },
    { d: patch(thigh, [[17, -70], [27, -64], [38, -44], [34, -8], [18, -8]]), tone: 'belly', muscle: 'hamstrings' },
    { d: patch(thigh, [[17, 8], [34, 8], [38, 44], [27, 64], [17, 70]]), tone: 'belly', muscle: 'hamstrings' },
    { d: patch(thigh, [[17, 95], [28, 88], [40, 110], [36, 170], [17, 176]]), tone: 'belly', muscle: 'quads' },
    { d: patch(thigh, [[17, -95], [28, -88], [40, -110], [36, -170], [17, -176]]), tone: 'belly', muscle: 'quads' },
    { d: rim(shin, 3) + rim(thigh, 12), tone: 'shade' },
    { d: outline(tube(leg.hip, leg.knee, back, THIGH_SHORT)), tone: 'short', merge: true },
  ]
}

/** Yerdeki el: parmaklar başa doğru, `tuck` kadar içe dönük */
function floorHand(arm: Solid['near'], s: 1 | -1, tuck: number): Shape[] {
  const [sin, cos] = [Math.sin(tuck), Math.cos(tuck)]
  const at = (out: number, up: number, on: number): V3 =>
    plus(arm.wrist, seeFront([s * (out * cos - on * sin), -up, on * cos + out * sin]))
  const digit = (p: V3, q: V3, r1: number, r2: number): Shape => ({ d: finger(flat(p), flat(q), r1, r2), tone: 'skin' })
  return [
    digit(at(-2.4, -1.4, 1), at(-7.2, -2.8, 5.4), 1.7, 1.15),
    ...([[-3.3, -4.2, 15], [-1.1, -1.4, 16.6], [1.1, 1.5, 15.8], [3.2, 4.4, 13.2]] as const).map(([p, q, z]) => digit(at(p, -1.6, 7.4), at(q, -3, z), 1.35, 0.95)),
    { d: blob([[at(0, 0, -1), 2.7], [at(-2.6, -1.6, 2), 2], [at(2.8, -1.8, 2), 1.9], [at(-3, -1.6, 7.6), 1.7], [at(3, -1.8, 7), 1.6]]), tone: 'skin' },
    ...([[-2.3, -2.8, 13.6], [0, 0, 14.6], [2.2, 3, 12.6]] as const).map(([p, q, z]): Shape => ({ d: limb(flat(at(p, -0.7, 7)), flat(at(q, -2.3, z)), 0.24, 0.24), tone: 'crease' })),
  ]
}
/** Yumruk. `dir`: elin baktığı yön; verilmezse önkolun uzantısı */
function fistHand(arm: Solid['near'], dir: V3 = unit(minus(arm.wrist, arm.elbow))): Shape[] {
  const up = unit(plus([0, -1, 0], dir, dir[1]))
  const at = (on: number, rise: number): V3 => plus(plus(arm.wrist, dir, on), up, rise)
  return [
    { d: blob([[arm.wrist, 2.7], [at(3, 1.4), 3.1], [at(3, -1.4), 3.1], [at(7, 1.6), 2.6], [at(7, -1.6), 2.6]]), tone: 'skin' },
    ...[3, 1, -1, -3].map((k): Shape => ({ d: finger(flat(at(6.4, k)), flat(at(9, k * 0.9)), 1.15, 1.05), tone: 'skin' })),
    ...[2, 0, -2].map((k): Shape => ({ d: limb(flat(at(5.8, k)), flat(at(9.6, k * 0.9)), 0.24, 0.24), tone: 'crease' })),
  ]
}

/** `out`: kol yana açık, omuz başının önü izleyene dönük */
function solidArm(arm: Solid['near'], s: 1 | -1, hand: Shape[], out = false): Shape[] {
  // Açı 0: dirseğin baktığı yan (arka kol). Kolun büküldüğü düzlemden bulunur; `pole` ile kemik
  // aynı yöne gelse de ters dönmez.
  const hinge = cross(minus(arm.wrist, arm.shoulder), arm.pole)
  const upper = tube(arm.shoulder, arm.elbow, cross(hinge, minus(arm.elbow, arm.shoulder)), UPPER_ARM)
  const fore = tube(arm.elbow, arm.wrist, cross(hinge, minus(arm.wrist, arm.elbow)), FOREARM)
  return [
    ...hand,
    { d: outline(fore), tone: 'skin' },
    { d: outline(upper), tone: 'skin' },
    { d: patch(fore, [[2, 20], [7, 8], [14, 16], [21, 40], [14, 80], [6, 84]]), tone: 'belly', muscle: 'forearm' },
    { d: patch(fore, [[2, -20], [7, -8], [14, -16], [21, -40], [14, -80], [6, -84]]), tone: 'belly', muscle: 'forearm' },
    { d: patch(fore, [[3, 110], [8, 100], [18, 130], [22, 180], [12, 200], [5, 190]]), tone: 'belly', muscle: 'forearm' },
    { d: patch(upper, [[8, -62], [14, -72], [21, -48], [27, 0], [21, 48], [14, 72], [8, 62], [10, 0]]), tone: 'belly', muscle: 'triceps' },
    { d: patch(upper, [[10, 120], [16, 108], [25, 140], [28, 180], [25, 220], [16, 252], [10, 240], [8, 180]]), tone: 'belly', muscle: 'biceps' },
    ...(out ? [
      { d: patch(upper, [[-4, 60], [2, 74], [8, 50], [12, 0], [8, -50], [2, -74], [-4, -60]]), tone: 'belly', muscle: 'rearDelt' },
      { d: patch(upper, [[-4, 112], [2, 98], [9, 126], [14, 180], [9, 234], [2, 262], [-4, 248]]), tone: 'belly', muscle: 'frontDelt' },
    ] as Shape[] : [
      { d: patch(upper, [[-3, 20], [2, 14], [8, 30], [12, 55], [8, 84], [2, 90], [-3, 80]]), tone: 'belly', muscle: s === 1 ? 'rearDelt' : 'frontDelt' },
      { d: patch(upper, [[-3, -20], [2, -14], [8, -30], [12, -55], [8, -84], [2, -90], [-3, -80]]), tone: 'belly', muscle: s === 1 ? 'frontDelt' : 'rearDelt' },
    ] as Shape[]),
    { d: rim(fore, 1) + rim(upper, 2, 29), tone: 'shade' },
  ]
}

function solidTrunk({ hip, chest, back, twist }: Solid, neck: number, breath: number, front = false): Shape[] {
  const w = 1 + breath * 0.02
  // Açı 0 sırt, 90 yakın yan, 180 göğüs
  // Dönüş kalçadan omuza doğru artar
  const turned = (r: Ring): Ring => {
    const t = twist * Math.max(0, Math.min(1, (r.u - 4) / 42))
    const [ra, rb] = [Math.hypot(...r.b), Math.hypot(...r.a)]
    const spin = (p: V3, q: V3, k: number, size: number): V3 => {
      const v = plus([0, 0, 0], p, Math.cos(t) / Math.hypot(...p))
      return plus([0, 0, 0], plus(v, q, (k * Math.sin(t)) / Math.hypot(...q)), size)
    }
    return { ...r, a: spin(r.a, r.b, -1, rb), b: spin(r.b, r.a, 1, ra) }
  }
  const trunk = tube(hip, chest, back, TRUNK.map(([u, a, b, c]) => [u, u > 24 && u < 50 ? a * w : a, u > 24 && u < 50 ? b * w : b, c] as const), -1).map(turned)
  const dir = unit(minus(chest, hip))
  const tip = (neck * Math.PI) / 180
  const up = unit(plus(plus([0, 0, 0], dir, Math.cos(tip)), back, -Math.sin(tip)))
  const skull = plus(plus(hip, dir, 68), up, 9)
  const head = tube(skull, plus(skull, up, 10), back, SKULL, -1)
  const pair = (muscle: Muscle, tone: Tone, pts: readonly Pt[]): Shape[] =>
    [1, -1].map((s) => ({ d: patch(trunk, pts.map(([u, a]) => [u, a * s] as Pt)), tone, muscle }))
  return [
    { d: outline(trunk), tone: 'skin' },
    ...pair('lowerBack', 'belly', [[13, 6], [22, 7], [27, 12], [21, 28], [13, 32]]),
    ...pair('lats', 'belly', [[16, 48], [25, 22], [33, 28], [40, 50], [44, 76], [38, 92], [28, 84], [20, 70]]),
    ...pair('traps', 'belly', [[29, 3], [39, 22], [47, 48], [52, 50], [59, 26], [62, 6], [46, 3]]),
    ...pair('rearDelt', 'belly', [[41, 44], [46, 56], [49, 74], [45, 74], [41, 58]]),
    ...pair('obliques', 'belly', [[14, 84], [22, 90], [30, 98], [29, 122], [20, 126], [14, 118]]),
    ...(front ? ([[10, 17], [18.4, 24.4], [25.8, 31.6]] as const).flatMap(([lo, hi]) => pair('abs', 'belly', [[lo, 176], [hi, 176], [hi, 150], [lo, 151]])) : []),
    ...pair('chest', 'belly', [[34, 118], [39, 98], [46, 96], [52, 112], [53, 150], [48, 174], [37, 174], [32, 150]]),
    { d: rim(trunk, 8, 56), tone: 'shade' },
    { d: outline(tube(hip, chest, back, TRUNK_SHORT, -1)), tone: 'short' },
    ...pair('glutes', 'fold', [[-8, 12], [-6, 44], [1, 58], [8, 40], [9, 14], [0, 6]]),
    { d: outline(head), tone: 'skin' },
    // Yüzüstüyken yüz gölgede kalır
    { d: front ? rim(head, -7, 9) : patch(head, [[-9, 150], [-5, 112], [1, 104], [7, 118], [10.5, 160], [8, 200], [0, 210], [-7, 200]]), tone: 'shade' },
  ]
}

// --- Ayakta önden görünüm: v ekseni vücudun dışına doğru ---
const F = {
  quadOut: [[8, 3.4], [14, 7], [24, 6.6], [34, 4.6], [39, 2.4], [30, 0.9], [18, 0.8]],
  quadIn: [[14, -1], [20, -5.6], [30, -5.8], [38, -4.6], [41, -2], [32, -0.6], [22, -0.2]],
  calfOut: [[5, 3.2], [10, 5.6], [17, 4.8], [24, 2.6], [15, 2], [8, 1.8]],
  calfIn: [[5, -3], [11, -5.3], [18, -4.7], [26, -2.3], [16, -1.8], [8, -1.6]],
  biceps: [[7, -3], [12, -4.6], [20, -4], [26, -1.8], [21, 2], [13, 2.6], [8, 1]],
  triceps: [[11, 3.6], [15, 5.2], [21, 4.3], [25, 3], [20, 2.8], [14, 3.2]],
} satisfies Record<string, Pt[]>

function frontShoe({ ankle, ball }: Leg): Shape[] {
  const toe = { x: ball.x, y: ball.y - 5 }
  const cap = (r: number, lift: number) => smooth([[-1, 0.1], [-0.72, -0.62], [0, -0.92], [0.72, -0.62], [1, 0.1], [0.7, 0.62], [0, 0.8], [-0.7, 0.62]].map(([x, y]) => ({ x: toe.x + x! * r, y: toe.y + lift + y! * r })))
  return [
    { d: finger({ x: ankle.x, y: ankle.y + 1.6 }, toe, 4.6, 5), tone: 'shoe' },
    { d: circle(toe, 5), tone: 'shoe' },
    { d: cap(3.7, 0.5), tone: 'fold' },
  ]
}

function standLeg(leg: Leg): Shape[] {
  const { k1, k2 } = leg.deep ?? { k1: 1, k2: 1 }
  const upper = (p: Pt[]) => smooth(onBone(leg.hip, leg.a1, p.map(([u, v]) => [u * k1, v] as Pt), leg.s))
  const lower = (p: Pt[]) => smooth(onBone(leg.knee, leg.a2, p.map(([u, v]) => [u * k2, v] as Pt), leg.s))
  return [
    { d: lower(B.shin), tone: 'skin' },
    // Önden bakınca ayakkabının burnu izleyene yakındır: topuktan geniş ve daha aşağıda. Yan yatışta ayak bacağın ucundadır.
    ...(leg.deep ? frontShoe(leg) : [{ d: smooth(onBone(leg.ankle, leg.a2, [[-2.4, 4], [3, 4.8], [8, 4.6], [9.6, 2], [9.6, -2], [8, -4.6], [3, -4.8], [-2.4, -4]], leg.s)), tone: 'shoe' } as Shape]),
    { d: circle(leg.hip, 8.6), tone: 'skin' },
    { d: upper(B.thigh), tone: 'skin' },
    { d: lower(F.calfOut), tone: 'belly', muscle: 'calves' },
    { d: lower(F.calfIn), tone: 'belly', muscle: 'calves' },
    { d: upper(F.quadOut), tone: 'belly', muscle: 'quads' },
    { d: upper(F.quadIn), tone: 'belly', muscle: 'quads' },
    { d: circle(leg.hip, 9.4), tone: 'short' },
    { d: upper(B.short), tone: 'short' },
    // Çömelince diz izleyene yaklaşır ve şortun önünde kalır
    { d: circle(leg.knee, 5.9), tone: 'skin' },
    { d: circle(leg.knee, 2.9), tone: 'belly' },
    boneShade(leg.knee, leg.a2, B.shin, leg.s, k2),
  ]
}

function standArm(arm: Arm, hand: HandKind): Shape[] {
  const { k1, k2 } = arm.deep ?? { k1: 1, k2: 1 }
  const upper = (p: Pt[]) => smooth(onBone(arm.shoulder, arm.a1, p.map(([u, v]) => [u > 0 ? u * k1 : u, v] as Pt), arm.s))
  const lower = (p: Pt[]) => smooth(onBone(arm.elbow, arm.a2, p.map(([u, v]) => [u * k2, v] as Pt), arm.s))
  return [
    { d: upper(B.upperArm), tone: 'skin' },
    { d: circle(arm.shoulder, 6.6), tone: 'skin' },
    { d: circle(arm.elbow, 4.8), tone: 'skin' },
    { d: upper(F.triceps), tone: 'belly', muscle: 'triceps' },
    { d: upper(F.biceps), tone: 'belly', muscle: 'biceps' },
    { d: upper(FRONT_DELT), tone: 'belly', muscle: 'frontDelt' },
    { d: lower(B.forearm), tone: 'skin' },
    { d: lower(B.forearmOut), tone: 'belly', muscle: 'forearm' },
    { d: lower(B.forearmIn), tone: 'belly', muscle: 'forearm' },
    boneShade(arm.shoulder, arm.a1, B.upperArm, arm.s, k1),
    boneShade(arm.elbow, arm.a2, B.forearm, arm.s, k2),
    ...handShapes(arm.wrist, arm.hand, hand, arm.s),
  ]
}

function standTorso(b: Body, breath: number): Shape[] {
  // Öne eğilen gövde önden bakınca kısalır; yana eğim bütün gövdeyi döndürür
  const mid: Vec = { x: (b.near.arm.shoulder.x + b.far.arm.shoulder.x) / 2, y: (b.near.arm.shoulder.y + b.far.arm.shoulder.y) / 2 }
  const k = Math.hypot(mid.x - b.hip.x, mid.y - b.hip.y) / 49
  const at = (x: number, up: number) => along(b.hip, 180 - b.spine, up * k, -x)
  const w = 1 + breath * 0.02
  const both = (make: (s: 1 | -1) => Pt[]) => smooth([...make(1), ...make(-1).reverse()].map(([x, u]) => at(x, u)))
  const pair = (muscle: Muscle, pts: Pt[]): Shape[] =>
    ([1, -1] as const).map((s) => ({ d: smooth(pts.map(([x, u]) => at(s * x, u))), tone: 'belly', muscle }))
  // Baş öne eğilse de boyu kısalmaz
  const neck = at(0, 56)
  // Yan yatışta baş omurganın uzantısındadır; ayakta yana eğilirken dik kalmaya çalışır
  const lying = b.view === 'tilt' ? ((b.spine - 4) * Math.PI) / 180 : 0
  const [sin, cos] = [Math.sin(lying), Math.cos(lying)]
  const head = lying ? add(neck, { x: sin * 20, y: -cos * 20 }) : add(neck, { x: Math.sin((b.spine * Math.PI) / 180) * 18, y: -20 * Math.sqrt(k) })
  const onHead = ([x, y]: Pt): Vec => add(head, { x: x * cos - y * sin, y: x * sin + y * cos })
  return [
    { d: limb(add(neck, { x: 0, y: 4 }), head, 6.4, 5.2), tone: 'skin' },
    { d: both((s) => [
      [s * 6, 60], [s * 11, 55.5], [s * 19, 52.5], [s * 21 * w, 46], [s * 18.6 * w, 38], [s * 15.6, 27], [s * 13.2, 17], [s * 14.4, 8], [s * 16.4, 0], [s * 13, -7], [s * 3, -9],
    ]), tone: 'skin' },
    ear(onHead([8.2, 0.6])),
    ear(onHead([-8.2, 0.6])),
    { d: smooth(([[0, -11.6], [5.8, -9.8], [8.7, -3.6], [8, 3.4], [5, 9.4], [0, 11.8], [-5, 9.4], [-8, 3.4], [-8.7, -3.6], [-5.8, -9.8]] as Pt[]).map(onHead)), tone: 'skin' },
    ...pair('traps', [[3.4, 58.6], [9, 56], [15, 53.6], [9, 52.8], [4, 54]]),
    ...pair('chest', [[1, 51], [8, 52], [15.4, 49.6], [17.4, 44], [13, 38.4], [6, 37], [1, 38.6]]),
    ...pair('obliques', [[9, 34], [14.6, 32], [13, 24], [11.6, 16], [12.6, 11], [9.4, 13], [8.6, 24]]),
    ...pair('abs', [[0.7, 34.6], [6.6, 34], [7, 30], [6.4, 28], [0.7, 28]]),
    ...pair('abs', [[0.7, 26.8], [6.4, 26.8], [6.6, 23], [6, 20.8], [0.7, 20.6]]),
    ...pair('abs', [[0.7, 19.4], [6, 19.6], [6, 15], [4.4, 11.4], [0.7, 10.6]]),
    { d: rims(FLANK, (u, v) => at(v, u)), tone: 'shade' },
    { d: both((s) => [[s * 1, 12], [s * 13.4, 13], [s * 15.8, 6], [s * 17.4, -1], [s * 14, -8], [s * 3, -10]]), tone: 'short' },
  ]
}

/** Arkadan öne doğru sıralı çizim grupları. Sıra ve parça sayısı her karede aynıdır. */
export function drawBody(b: Body, opts: { breath?: number; hand?: HandKind; planted?: { near: number; far: number } } = {}): Group[] {
  const { breath = 0, hand = 'relaxed', planted = { near: 0, far: 0 } } = opts
  if (b.view === 'back') {
    return [
      {
        id: 'body', far: false,
        shapes: [...backLeg(b.far.leg), ...backLeg(b.near.leg), ...backArm(b.far.arm, hand), ...backArm(b.near.arm, hand), ...backTorso(b)],
      },
    ]
  }
  if (b.view === 'front') {
    const solid = b.solid!
    const shoe = (side: Solid['near']) => ([[0, 0, -2.6, 3.6], [0, 1, 2, 3.2], [0, 10.6, -1, 3], [0, 11.8, 2.6, 3], [0, 13, 6.8, 1.9]] as const)
      .map(([x, y, z, r]) => [plus(side.ankle, seeFront([x, y, z])), r] as const)
    // Eller birbirine yaklaştıkça parmaklar içe döner (elmas)
    const apart = Math.hypot(...minus(solid.near.wrist, solid.far.wrist))
    const tuck = Math.max(0, Math.min(1, (40 - apart) / 28)) * 0.6
    return [
      { id: 'farArm', far: false, shapes: solidArm(solid.far, -1, floorHand(solid.far, -1, tuck)) },
      {
        id: 'body', far: false,
        shapes: [...solidLeg(solid.far, solid.calf, shoe(solid.far)), ...solidLeg(solid.near, solid.calf, shoe(solid.near)), ...solidTrunk(solid, b.head, breath)],
      },
      { id: 'arm', far: false, shapes: solidArm(solid.near, 1, floorHand(solid.near, 1, tuck)) },
    ]
  }
  if (b.view === 'sit') {
    const solid = b.solid!
    const shoe = (side: Solid['near']) => ([[0, 0, 0, 3.7], [0, 5.6, 0.6, 3.4], [0, 2, 8, 3], [0, -5, 13.6, 2.2], [0, -3, 9, 2.6]] as const)
      .map(([x, y, z, r]) => [plus(side.ankle, seeSit([x, y, z])), r] as const)
    const legs = [solidLeg(solid.far, solid.calf, shoe(solid.far)), solidLeg(solid.near, solid.calf, shoe(solid.near))] as const
    // Eller uzak yandayken bacakların arkasında, yakın yandayken önünde kalır. Ortadan geçerken bacaklara değmezler.
    const fore = (a: Solid['near']) => unit(minus(a.wrist, a.elbow))
    // Eller kenetli: ikisi de iki önkolun ortasına bakar
    const clasp = unit(plus(fore(solid.near), fore(solid.far)))
    const arms = [solidArm(solid.far, -1, fistHand(solid.far, clasp)), solidArm(solid.near, 1, fistHand(solid.near, clasp))] as const
    // Uzak kolun dirseği yakın dizin arkasından daha geç çıkar.
    const [behind, farBehind] = [solid.twist < 0, solid.twist < 0.3]
    const nothing = `M${b.hip.x.toFixed(2)} ${b.hip.y.toFixed(2)}Z`
    const when = (on: boolean, shapes: Shape[]) => (on ? shapes : shapes.map((s) => ({ ...s, d: nothing })))
    return [
      { id: 'body', far: false, shapes: solidTrunk(solid, b.head, breath, true) },
      { id: 'farArmBack', far: false, shapes: when(farBehind, arms[0]) },
      { id: 'armBack', far: false, shapes: when(behind, arms[1]) },
      { id: 'farLeg', far: false, shapes: legs[0] },
      { id: 'leg', far: false, shapes: legs[1] },
      { id: 'farArm', far: false, shapes: when(!farBehind, arms[0]) },
      { id: 'arm', far: false, shapes: when(!behind, arms[1]) },
    ]
  }
  if (b.view === 'quarter') {
    const solid = b.solid!
    const shoe = (side: Solid['near'], s: 1 | -1) => ([[0, 0, 0, 3.7], [0, 3.6, -2.4, 3.9], [0.8, 3.8, 4, 3.9], [2.4, 4.6, 11, 3.3], [3.2, 5.4, 16, 2.4]] as const)
      .map(([x, y, z, r]) => [plus(side.ankle, seeFront([s * x, y, z])), r] as const)
    return [
      { id: 'farArm', far: false, shapes: solidArm(solid.far, -1, fistHand(solid.far), true) },
      { id: 'farLeg', far: false, shapes: solidLeg(solid.far, solid.calf, shoe(solid.far, -1)) },
      { id: 'body', far: false, shapes: [...solidTrunk(solid, b.head, breath, true), ...solidLeg(solid.near, solid.calf, shoe(solid.near, 1))] },
      { id: 'arm', far: false, shapes: solidArm(solid.near, 1, fistHand(solid.near), true) },
    ]
  }
  if (b.view === 'tilt') {
    return [
      { id: 'farArm', far: false, shapes: standArm(b.far.arm, hand) },
      { id: 'body', far: false, shapes: [...standTorso(b, breath), ...standLeg(b.near.leg)] },
      { id: 'farLeg', far: false, shapes: standLeg(b.far.leg) },
      { id: 'arm', far: false, shapes: standArm(b.near.arm, 'fist') },
    ]
  }
  if (b.view === 'stand') {
    return [
      { id: 'body', far: false, shapes: [...standTorso(b, breath), ...standLeg(b.far.leg), ...standLeg(b.near.leg)] },
      { id: 'farArm', far: false, shapes: standArm(b.far.arm, hand) },
      { id: 'arm', far: false, shapes: standArm(b.near.arm, hand) },
    ]
  }
  const glute: Shape = {
    d: smooth(TORSO.glutes.map(([u, v]) => spinePoint(b.hip, b.torso, b.spine, u, v))), tone: 'short', muscle: 'glutes',
  }
  const flexor: Shape = {
    d: smooth(TORSO.hipFlexor.map(([u, v]) => spinePoint(b.hip, b.torso, b.spine, u, v))), tone: 'short', muscle: 'hipFlexor',
  }
  return [
    { id: 'farArm', far: true, shapes: sideArm(b.far.arm, hand) },
    { id: 'farLeg', far: true, shapes: sideLeg(b.far.leg, planted.far) },
    { id: 'body', far: false, shapes: [...sideTorso(b, breath), ...sideLeg(b.near.leg, planted.near), glute, flexor] },
    { id: 'arm', far: false, shapes: sideArm(b.near.arm, hand) },
  ]
}

const dropPoints = (b: Body): Vec[] => [b.near, b.far].flatMap(({ arm, leg }) => [arm.shoulder, arm.elbow, arm.wrist, leg.hip, leg.knee, leg.ankle, leg.ball])
/** Yere düşen gölge: yere yakın eklemin altında geniş, yükseldikçe küçülür */
export function drawShadow(b: Body): Group {
  let d: string
  if (b.solid) {
    const { hip, chest, near, far } = b.solid
    const drop = (p: V3, r: number) => [floorUnder(p), r] as const
    const limb = (p: V3, q: V3, r1: number, r2: number) => oblate([drop(p, r1), drop(q, r2)])
    // Bacakların arası da dolu: ince boşluk yerde çizik gibi görünür
    d = oblate([drop(hip, 15), drop(chest, 18)]) + oblate([drop(chest, 13), drop(plus(chest, minus(chest, hip), 0.45), 8)]) +
      oblate([near, far].flatMap((s) => [drop(s.hip, 9), drop(s.knee, 7)])) + oblate([near, far].flatMap((s) => [drop(s.knee, 7), drop(s.ankle, 6)])) +
      [near, far].map((s) => limb(s.shoulder, s.elbow, 8, 5) + limb(s.elbow, s.wrist, 5, 5)).join('')
  } else {
    d = dropPoints(b).map((p) => {
      const k = Math.max(0.05, 1 + p.y / 170)
      const [rx, ry] = [13 * k, 2.1 * k]
      return smooth([[1, 0], [0.7, 0.7], [0, 1], [-0.7, 0.7], [-1, 0], [-0.7, -0.7], [0, -1], [0.7, -0.7]].map(([x, y]) => ({ x: p.x + 1 + x! * rx, y: 2.4 + y! * ry })))
    }).join('')
  }
  return { id: 'shadow', far: false, shapes: [{ d, tone: 'shadow' }] }
}
