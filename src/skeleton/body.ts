/**
 * İskelete giydirilen atletik gövde. Her parça kendi kemiğine bağlıdır ve eklemle döner;
 * kaslar ayrı şekillerdir, çalışan bölge renklendirilir.
 * Noktalar [kemik boyunca, öne] biçiminde, cm cinsindendir.
 */
import { circle, onBone, smooth, type Pt } from './draw'
import type { Muscle } from './muscles'
import { add, along, FOOT, lerp, spinePoint, type Arm, type Body, type Leg, type Vec } from './rig'

export type Tone = 'skin' | 'belly' | 'short' | 'shoe'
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
  fist: [[-1, 3], [4, 4.6], [8.5, 3.8], [9.5, 0], [8, -3.8], [3, -4], [-1, -2.7]],
  flatHand: [[-2, 3.4], [5, 3.2], [13, 0.6], [17, -1.4], [17, -3.2], [6, -3.8], [-3, -3.6]],
  relaxedHand: [[-1, 2.7], [5, 3.9], [10, 3.2], [15, 1.8], [16, -0.4], [10, -2.6], [4, -3.2], [-1, -2.6]],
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

function sideArm(arm: Arm, hand: 'fist' | 'flat' | 'relaxed'): Shape[] {
  const upper = (p: Pt[]) => smooth(onBone(arm.shoulder, arm.a1, p))
  const lower = (p: Pt[]) => smooth(onBone(arm.elbow, arm.a2, p))
  const shape = { fist: S.fist, flat: S.flatHand, relaxed: S.relaxedHand }[hand]
  return [
    { d: smooth(onBone(arm.wrist, arm.hand, shape)), tone: 'skin' },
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
  fist: [[-2, 3], [2, 5], [7, 5], [9, 2], [9, -2], [7, -4.6], [2, -4.6], [-2, -3]],
} satisfies Record<string, Pt[]>

function backArm(arm: Arm): Shape[] {
  const upper = (p: Pt[]) => smooth(onBone(arm.shoulder, arm.a1, p.map(([u, v]) => [u, -v] as Pt), arm.s))
  const lower = (p: Pt[]) => smooth(onBone(arm.elbow, arm.a2, p.map(([u, v]) => [u, -v] as Pt), arm.s))
  return [
    { d: upper(B.upperArm), tone: 'skin' },
    { d: circle(arm.elbow, 4.8), tone: 'skin' },
    { d: lower(B.forearm), tone: 'skin' },
    { d: smooth(onBone(arm.wrist, arm.hand, B.fist, arm.s)), tone: 'skin' },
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

/** Arkadan öne doğru sıralı çizim grupları. Sıra ve parça sayısı her karede aynıdır. */
export function drawBody(b: Body, opts: { breath?: number; hand?: 'fist' | 'flat' | 'relaxed'; planted?: { near: number; far: number } } = {}): Group[] {
  const { breath = 0, hand = 'relaxed', planted = { near: 0, far: 0 } } = opts
  if (b.view === 'back') {
    return [
      {
        id: 'body', far: false,
        shapes: [...backLeg(b.far.leg), ...backLeg(b.near.leg), ...backArm(b.far.arm), ...backArm(b.near.arm), ...backTorso(b)],
      },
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
