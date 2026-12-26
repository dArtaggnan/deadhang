/**
 * İskelete giydirilen atletik gövde. Her parça kendi kemiğine bağlıdır ve eklemle döner;
 * kaslar ayrı şekillerdir, çalışan bölge renklendirilir.
 * Noktalar [kemik boyunca, öne] biçiminde, cm cinsindendir.
 */
import { circle, onBone, smooth, type Pt } from './draw'
import { HANDS, type HandKind } from './hands'
import type { Muscle } from './muscles'
import { add, along, FOOT, lerp, spinePoint, type Arm, type Body, type Leg, type Vec } from './rig'

export type Tone = 'skin' | 'belly' | 'short' | 'shoe' | 'crease'
export interface Shape { d: string; tone: Tone; muscle?: Muscle }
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

function sideArm(arm: Arm, hand: HandKind): Shape[] {
  const upper = (p: Pt[]) => smooth(onBone(arm.shoulder, arm.a1, p))
  const lower = (p: Pt[]) => smooth(onBone(arm.elbow, arm.a2, p))
  return [
    ...handShapes(arm.wrist, arm.hand, hand),
    { d: upper(S.upperArm), tone: 'skin' },
    { d: circle(arm.shoulder, 6.2), tone: 'skin' },
    { d: circle(arm.elbow, 4.6), tone: 'skin' },
    { d: lower(S.forearm), tone: 'skin' },
    { d: lower(S.flexor), tone: 'belly', muscle: 'forearm' },
    { d: lower(S.extensor), tone: 'belly', muscle: 'forearm' },
    { d: upper(S.biceps), tone: 'belly', muscle: 'biceps' },
    { d: upper(S.triceps), tone: 'belly', muscle: 'triceps' },
    { d: upper(S.rearDelt), tone: 'belly', muscle: 'rearDelt' },
    { d: upper(S.frontDelt), tone: 'belly', muscle: 'frontDelt' },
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
  return [
    { d: upper(B.upperArm), tone: 'skin' },
    { d: circle(arm.elbow, 4.8), tone: 'skin' },
    { d: lower(B.forearm), tone: 'skin' },
    ...handShapes(arm.wrist, arm.hand, hand, arm.s),
    { d: lower(B.forearmOut), tone: 'belly', muscle: 'forearm' },
    { d: lower(B.forearmIn), tone: 'belly', muscle: 'forearm' },
    { d: upper(B.biceps), tone: 'belly', muscle: 'biceps' },
    { d: upper(B.triceps), tone: 'belly', muscle: 'triceps' },
    // Omuz kası kemiğin üstünü örter: kol kalkınca boyuna doğru toplanır.
    { d: smooth(onBone(arm.shoulder, arm.a1, B.deltoid, arm.s)), tone: 'belly', muscle: 'rearDelt' },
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
    { d: upper(B.short), tone: 'short' },
  ]
}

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
    { d: circle(at(1, 8.7, 76), 1.9), tone: 'skin' },
    { d: circle(at(-1, 8.7, 76), 1.9), tone: 'skin' },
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
    { d: smooth(both((s) => [at(s, 1, 13), at(s, 13.8, 13), at(s, 16.4, 6), at(s, 18.9, -2), at(s, 17.6, -10), at(s, 3, -11)]), 0.8), tone: 'short' },
    ...mirrored('short', 'glutes', (s) => [at(s, 1.4, -8), at(s, 9, -9.4), at(s, 14.6, -2), at(s, 12, 5), at(s, 3.4, 5.4), at(s, 1.2, 0)]),
  ]
}

// --- Önden (baş tarafından) görünüm: ayaklar en arkada, baş en önde ---
const oval = (c: Vec, pts: Pt[]) => smooth(pts.map(([x, y]) => add(c, { x, y })))
/** İki nokta arasında, uçları farklı kalınlıkta uzuv */
function limb(p: Vec, q: Vec, r1: number, r2: number): string {
  const len = Math.max(Math.hypot(q.x - p.x, q.y - p.y), 0.01)
  const [ux, uy] = [(q.x - p.x) / len, (q.y - p.y) / len]
  const at = (o: Vec, r: number, along: number, side: number) => ({ x: o.x + (ux * along - uy * side) * r, y: o.y + (uy * along + ux * side) * r })
  return smooth([at(p, r1, 0, 1), at(p, r1, -0.75, 0.7), at(p, r1, -1, 0), at(p, r1, -0.75, -0.7), at(p, r1, 0, -1), at(q, r2, 0, -1), at(q, r2, 0.75, -0.7), at(q, r2, 1, 0), at(q, r2, 0.75, 0.7), at(q, r2, 0, 1)])
}

function frontLegs(b: Body): Shape[] {
  const legs = [b.far.leg, b.near.leg].flatMap((l): Shape[] => [
    { d: smooth(([[-4.6, 0], [-5, -5], [-4.2, -14], [0, -17], [4.2, -14], [5, -5], [4.6, 0], [0, 0.4]] as Pt[]).map(([x, y]) => add(l.ball, { x, y }))), tone: 'shoe' },
    { d: limb(l.knee, l.ankle, 6.4, 4.4), tone: 'skin' },
    { d: limb(l.hip, l.knee, 9.4, 6.6), tone: 'skin' },
    { d: limb(l.hip, { x: lerp(l.hip.x, l.knee.x, 0.5), y: lerp(l.hip.y, l.knee.y, 0.5) }, 10.2, 9), tone: 'short' },
  ])
  return [
    ...legs,
    { d: oval(b.hip, [[0, -11], [10, -10.4], [17, -4], [17, 4], [11, 9], [0, 10], [-11, 9], [-17, 4], [-17, -4], [-10, -10.4]]), tone: 'short' },
  ]
}

function frontTorso(b: Body, breath: number): Shape[] {
  const chest: Vec = { x: (b.near.arm.shoulder.x + b.far.arm.shoulder.x) / 2, y: b.near.arm.shoulder.y }
  const waist: Vec = { x: lerp(b.hip.x, chest.x, 0.35), y: lerp(b.hip.y, chest.y, 0.35) }
  const w = 1 + breath * 0.02
  const both = (make: (s: 1 | -1) => Shape): Shape[] => [make(1), make(-1)]
  return [
    { d: oval(waist, [[0, -10], [10, -9], [14.4, -2], [13, 6], [6, 9.6], [0, 10], [-6, 9.6], [-13, 6], [-14.4, -2], [-10, -9]]), tone: 'skin' },
    // Sırt üstte, göğüs altta: yere bakan taraf göğüstür
    { d: oval(chest, [[0, -12.4], [9, -12], [17.4, -8.4], [21 * w, -1], [19 * w, 6.4], [12, 12.6], [4, 13.2], [0, 12], [-4, 13.2], [-12, 12.6], [-19 * w, 6.4], [-21 * w, -1], [-17.4, -8.4], [-9, -12]]), tone: 'skin' },
    ...both((s) => ({ d: oval(chest, ([[1.2, 3], [8, 1.6], [16, 1.2], [18.2, 5], [12.4, 11.4], [5, 12.2], [1.4, 10.4]] as Pt[]).map(([x, y]) => [s * x, y] as Pt)), tone: 'belly', muscle: 'chest' })),
    ...both((s) => ({ d: oval(chest, ([[1, -11.4], [8, -11], [15, -7.6], [12, -4.4], [5, -4.6], [1, -5.4]] as Pt[]).map(([x, y]) => [s * x, y] as Pt)), tone: 'belly', muscle: 'traps' })),
  ]
}

/** Omuz başı: kol boyunca incelen damla */
const FRONT_DELT: Pt[] = [[-5.6, 0], [-4, 4.8], [1.5, 6], [7, 4.4], [12.5, 0.4], [7, -3.6], [1, -5.4], [-4, -4.4]]

function frontArm(arm: Arm): Shape[] {
  const { k1, k2 } = arm.deep!
  const upper = (p: Pt[]) => smooth(onBone(arm.shoulder, arm.a1, p.map(([u, v]) => [u * k1, v] as Pt), arm.s))
  const lower = (p: Pt[]) => smooth(onBone(arm.elbow, arm.a2, p.map(([u, v]) => [u * k2, v] as Pt), arm.s))
  const palm: Vec = { x: arm.wrist.x, y: 0 }
  return [
    ...handShapes(palm, 180, 'front', -arm.s),
    { d: lower(B.forearm), tone: 'skin' },
    { d: circle(arm.elbow, 4.8), tone: 'skin' },
    { d: upper(B.upperArm), tone: 'skin' },
    { d: circle(arm.shoulder, 7.2), tone: 'skin' },
    { d: lower(B.forearmOut), tone: 'belly', muscle: 'forearm' },
    { d: lower(B.forearmIn), tone: 'belly', muscle: 'forearm' },
    { d: upper(B.triceps), tone: 'belly', muscle: 'triceps' },
    { d: upper(B.biceps), tone: 'belly', muscle: 'biceps' },
    { d: smooth(onBone(arm.shoulder, arm.a1, FRONT_DELT.map(([u, v]) => [u > 0 ? u * k1 : u, v] as Pt), arm.s)), tone: 'belly', muscle: 'frontDelt' },
  ]
}

function frontHead(b: Body): Shape[] {
  const [n, f] = [b.near.arm.shoulder, b.far.arm.shoulder]
  // Baş gövde doğrultusunda omuzların önündedir; bakış yere doğru
  const up = Math.cos((b.torso * Math.PI) / 180) * 20
  const c: Vec = { x: (n.x + f.x) / 2 + Math.sin((b.spine * Math.PI) / 180) * 20, y: n.y - up - 2 }
  return [
    { d: oval(c, [[0, -10.6], [5.4, -9.4], [8.6, -4], [8.4, 2.4], [5.8, 8], [0, 10.6], [-5.8, 8], [-8.4, 2.4], [-8.6, -4], [-5.4, -9.4]]), tone: 'skin' },
    { d: circle(add(c, { x: 8.8, y: 0.4 }), 1.8), tone: 'skin' },
    { d: circle(add(c, { x: -8.8, y: 0.4 }), 1.8), tone: 'skin' },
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

function standLeg(leg: Leg): Shape[] {
  const { k1, k2 } = leg.deep!
  const upper = (p: Pt[]) => smooth(onBone(leg.hip, leg.a1, p.map(([u, v]) => [u * k1, v] as Pt), leg.s))
  const lower = (p: Pt[]) => smooth(onBone(leg.knee, leg.a2, p.map(([u, v]) => [u * k2, v] as Pt), leg.s))
  return [
    { d: lower(B.shin), tone: 'skin' },
    { d: finger({ x: leg.ankle.x, y: -5.4 }, { x: leg.ball.x, y: -4.4 }, 5.4, 4.4), tone: 'shoe' },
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
    ...handShapes(arm.wrist, arm.hand, hand, arm.s),
  ]
}

function standTorso(b: Body, breath: number): Shape[] {
  // Öne eğilen gövde önden bakınca kısalır; yana eğim bütün gövdeyi döndürür
  const k = Math.cos((b.torso * Math.PI) / 180)
  const at = (x: number, up: number) => along(b.hip, 180 - b.spine, up * k, -x)
  const w = 1 + breath * 0.02
  const both = (make: (s: 1 | -1) => Pt[]) => smooth([...make(1), ...make(-1).reverse()].map(([x, u]) => at(x, u)))
  const pair = (muscle: Muscle, pts: Pt[]): Shape[] =>
    ([1, -1] as const).map((s) => ({ d: smooth(pts.map(([x, u]) => at(s * x, u))), tone: 'belly', muscle }))
  // Baş öne eğilse de boyu kısalmaz
  const neck = at(0, 56)
  const head = add(neck, { x: Math.sin((b.spine * Math.PI) / 180) * 18, y: -20 * Math.sqrt(k) })
  return [
    { d: limb(add(neck, { x: 0, y: 4 }), head, 6.4, 5.2), tone: 'skin' },
    { d: both((s) => [
      [s * 6, 60], [s * 11, 55.5], [s * 19, 52.5], [s * 21 * w, 46], [s * 18.6 * w, 38], [s * 15.6, 27], [s * 13.2, 17], [s * 14.4, 8], [s * 16.4, 0], [s * 13, -7], [s * 3, -9],
    ]), tone: 'skin' },
    { d: circle(add(head, { x: 8.8, y: 0.4 }), 1.8), tone: 'skin' },
    { d: circle(add(head, { x: -8.8, y: 0.4 }), 1.8), tone: 'skin' },
    { d: oval(head, [[0, -11.6], [5.8, -9.8], [8.7, -3.6], [8, 3.4], [5, 9.4], [0, 11.8], [-5, 9.4], [-8, 3.4], [-8.7, -3.6], [-5.8, -9.8]]), tone: 'skin' },
    ...pair('traps', [[3.4, 58.6], [9, 56], [15, 53.6], [9, 52.8], [4, 54]]),
    ...pair('chest', [[1, 51], [8, 52], [15.4, 49.6], [17.4, 44], [13, 38.4], [6, 37], [1, 38.6]]),
    ...pair('obliques', [[9, 34], [14.6, 32], [13, 24], [11.6, 16], [12.6, 11], [9.4, 13], [8.6, 24]]),
    ...pair('abs', [[0.7, 34.6], [6.6, 34], [7, 30], [6.4, 28], [0.7, 28]]),
    ...pair('abs', [[0.7, 26.8], [6.4, 26.8], [6.6, 23], [6, 20.8], [0.7, 20.6]]),
    ...pair('abs', [[0.7, 19.4], [6, 19.6], [6, 15], [4.4, 11.4], [0.7, 10.6]]),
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
    return [
      { id: 'legs', far: false, shapes: frontLegs(b) },
      { id: 'body', far: false, shapes: frontTorso(b, breath) },
      { id: 'farArm', far: false, shapes: frontArm(b.far.arm) },
      { id: 'arm', far: false, shapes: frontArm(b.near.arm) },
      { id: 'head', far: false, shapes: frontHead(b) },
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
