/**
 * Hareketlerin anahtar pozları: yalnızca eklem açıları ve sabit temas noktaları.
 * Açıların anlamı src/skeleton/rig.ts başında, hesaplama yardımcısı scripts/solve-pose.mjs.
 * Ara pozlarda figür durmaz, hızını koruyarak geçer; `hold` yalnızca dönüş noktalarında ve kısa verilir.
 */
import type { Frame, Motion } from '../skeleton/motion'
import { pose, POST_HIP, SEAT_HIP, seeFront, type Pose } from '../skeleton/rig'

/** Çaprazdan görünümde yakın ayağın ekrandaki yeri */
const FRONT_BALL = { x: seeFront([7, 0, 0])[0], y: seeFront([7, 0, 0])[1] }

const PULL_SIDE: Frame[] = [
  { pose: pose({ clavicle: 20, shoulder: 134.9, elbow: 12.8, wrist: 32.3, hip: 1 }), hold: 0.1, move: 0.5 },
  { pose: pose({ clavicle: 6, shoulder: 102.7, elbow: 89.4, wrist: -12.1, hip: 1.5, far: { shoulder: 117.3, elbow: 18.1, wrist: 44.6 } }), move: 0.5 },
  { pose: pose({ clavicle: -3, shoulder: 73.7, elbow: 138.2, wrist: -31.9, hip: 2, far: { shoulder: 97.1, elbow: 16.4, wrist: 66.5 } }), hold: 0.1, move: 0.6 },
  { pose: pose({ clavicle: 4, shoulder: 99.7, elbow: 96.3, wrist: -16, hip: 1.5, far: { shoulder: 114.7, elbow: 18.5, wrist: 46.8 } }), move: 0.62 },
]
/** Aynı pozun öbür yana yapılmışı */
const swap = (p: Pose): Pose => ({
  ...p, shoulder: p.farShoulder, elbow: p.farElbow, wrist: p.farWrist, farShoulder: p.shoulder, farElbow: p.elbow, farWrist: p.wrist,
  hip: p.farHip, knee: p.farKnee, ankle: p.farAnkle, farHip: p.hip, farKnee: p.knee, farAnkle: p.ankle,
})
/** Barda asılı duruş: gövde ve kollar ortak, bacaklar [kalça, diz, ayak bileği] olarak verilir */
const hanging = (legs: [number, number, number][]): Frame[] => {
  const trunk = [
    { torso: 2, neck: -3, shoulder: 171.1, elbow: 18.8, wrist: -7.9, far: { shoulder: 167.2, elbow: 35.9, wrist: -21 } },
    { torso: -5, spine: 5, neck: -1, shoulder: 166.6, elbow: 19.7, wrist: -6.3, far: { shoulder: 162.4, elbow: 37.3, wrist: -19.7 } },
    { torso: -15, spine: 15, neck: 2, shoulder: 163.6, elbow: 19.5, wrist: -3.1, far: { shoulder: 158.6, elbow: 38.5, wrist: -17.1 } },
    { torso: -7, spine: 7, shoulder: 165.5, elbow: 19.8, wrist: -5.3, far: { shoulder: 161.1, elbow: 37.8, wrist: -18.9 } },
  ]
  const time = [{ hold: 0.12, move: 0.44 }, { move: 0.44 }, { hold: 0.12, move: 0.7 }, { move: 0.8 }]
  return trunk.map((p, i) => ({ pose: pose({ ...p, hip: legs[i]![0], knee: legs[i]![1], ankle: legs[i]![2] }), ...time[i]! }))
}
const bothSides = (frames: Frame[]): Frame[] => [...frames, ...frames.map((f) => ({ ...f, pose: swap(f.pose) }))]

/** Yan lunge: kalçanın yolu; ikinci yarı ilkinin aynasıdır */
const SIDE_LUNGE: Frame[] = [1, -1].flatMap((s): Frame[] => [
  { pose: pose({ torso: 4, drop: 10 }), hold: 0.06, move: 0.56 },
  { pose: pose({ torso: 20, sway: 3 * s, shift: 17 * s, drop: 26, depth: 14 }), move: 0.54 },
  { pose: pose({ torso: 33, sway: 5 * s, shift: 32 * s, drop: 46, depth: 28 }), hold: 0.1, move: 0.44 },
  { pose: pose({ torso: 23, sway: 3 * s, shift: 18 * s, drop: 28, depth: 15 }), move: 0.6 },
])

export const MOTIONS = {
  // Kontrollü iniş, güçlü itiş; yukarıda kürek kemikleri açılır, sırt hafif yuvarlanır.
  sinav: {
    view: 'side', ground: true, lying: true, hand: 'flat', peak: 2,
    root: { part: 'ball', at: { x: 0, y: 0 } },
    contacts: [{ part: 'hand', at: 0 }, { part: 'farBall', at: 0 }, { part: 'farHand', at: 0 }],
    frames: [
      { pose: pose({ torso: 68.2, spine: 5, neck: -14.5, shoulder: 63.8, elbow: 18, wrist: 81.4, hip: -2.5, ankle: 2.7 }), hold: 0.12, move: 0.62 },
      { pose: pose({ torso: 76.9, spine: 1, neck: -13.5, shoulder: 30, elbow: 87.2, wrist: 50.6, hip: -0.5, ankle: 9.9 }), move: 0.58 },
      { pose: pose({ torso: 87.4, spine: -3, neck: -12.5, shoulder: 3.8, elbow: 134, wrist: 36.6, hip: 1.5, ankle: 18.9 }), hold: 0.08, move: 0.38 },
      { pose: pose({ torso: 80, spine: -1, neck: -9.5, shoulder: 22.7, elbow: 100.5, wrist: 45.8, hip: 0.5, ankle: 12 }), move: 0.6 },
    ],
  },
  // Önce kürek kemikleri iner, sonra dirsekler bükülür; iniş çıkıştan yavaştır.
  barfiks: {
    view: 'back', bar: -4, hand: 'over', peak: 3,
    root: { part: 'hands', at: { x: 0, y: 0 } },
    contacts: [{ part: 'hand', at: 0 }, { part: 'farHand', at: 0 }],
    frames: [
      { pose: pose({ clavicle: 24, shoulder: 147.4, elbow: 19.6, wrist: 12.9, hip: 0.5 }), hold: 0.12, move: 0.3 },
      { pose: pose({ clavicle: 12, shoulder: 138.7, elbow: 39, wrist: 2.4, hip: 1 }), move: 0.45 },
      { pose: pose({ clavicle: 2, shoulder: 106.1, elbow: 91.8, wrist: -17.9, hip: 2.5, knee: 2 }), move: 0.42 },
      { pose: pose({ clavicle: -4, shoulder: 66.2, elbow: 128.6, wrist: -14.8, hip: 2, knee: 1 }), hold: 0.14, move: 0.62 },
      { pose: pose({ clavicle: 6, shoulder: 104.2, elbow: 94.1, wrist: -18.3, hip: 1 }), move: 0.72 },
    ],
  },
  // Kalça önce geriye gider; kollar denge için öne süzülür; çıkışta gövde biraz daha eğik kalır.
  squat: {
    view: 'side', ground: true, hand: 'relaxed', peak: 2,
    root: { part: 'ball', at: { x: 13, y: 0 } },
    contacts: [{ part: 'farBall', at: 0 }],
    frames: [
      { pose: pose({ spine: 2, shoulder: 4, elbow: 14, wrist: 4, hip: 4, knee: 8, ankle: 4 }), hold: 0.14, move: 0.68 },
      { pose: pose({ torso: 28, spine: -3, neck: -14, shoulder: 74, elbow: 18, wrist: 2, hip: 75.6, knee: 74.6, ankle: 27 }), move: 0.6 },
      { pose: pose({ torso: 41, spine: -4, neck: -24, shoulder: 122, elbow: 10, wrist: -4, hip: 128.4, knee: 118.1, ankle: 30.7 }), hold: 0.08, move: 0.42 },
      { pose: pose({ torso: 38, spine: -4, neck: -20, shoulder: 104, elbow: 12, wrist: -6, hip: 98.5, knee: 90.2, ankle: 29.7 }), move: 0.68 },
    ],
  },
  // Sabit duruş: yalnızca nefesle bel hafifçe kavislenir. Omuz, dirsek ve ayak yerinde kalır.
  plank: {
    view: 'side', ground: true, lying: true, hand: 'fist', peak: 0, still: true,
    root: { part: 'ball', at: { x: 0, y: 0 } },
    contacts: [{ part: 'farBall', at: 0 }],
    frames: [
      { pose: pose({ torso: 80.9, spine: 2, neck: -15, shoulder: 82.9, elbow: 90, hip: -1, ankle: 15.9 }), move: 1.7 },
      { pose: pose({ torso: 82.9, spine: -2, neck: -12, shoulder: 80.9, elbow: 90, hip: 1, ankle: 15.9 }), move: 2.1 },
    ],
  },
  // Ağırlık öne geçer, topuk kalkar, ayak savrulur, basar, iner; sonra ön ayaktan itip geri dönülür.
  lunge: {
    view: 'side', ground: true, hand: 'relaxed', peak: 4,
    root: { part: 'farBall', at: { x: 17, y: -2 } },
    contacts: [{ part: 'ball', at: 0, during: [7, 0] }, { part: 'ball', at: 3, during: [3, 4] }],
    frames: [
      { pose: pose({ spine: 2, shoulder: 2, elbow: 18, hip: 4, knee: 8, ankle: 4, far: { shoulder: 4 } }), hold: 0.1, move: 0.26 },
      { pose: pose({ torso: 2, spine: 2, neck: -2, shoulder: -6, elbow: 26, hip: 26.7, knee: 49.8, ankle: -7, far: { shoulder: 10, elbow: 30, hip: 10.2, knee: 26.8, ankle: 14.6 } }), move: 0.32 },
      { pose: pose({ torso: 4, spine: 2, neck: -4, shoulder: -20, elbow: 42, hip: 50.3, knee: 58.6, ankle: 12.3, far: { shoulder: 20, elbow: 40, hip: 8.7, knee: 42.4, ankle: 13.6 } }), move: 0.3 },
      { pose: pose({ torso: 7, spine: 1, neck: -6, shoulder: -32, elbow: 54, hip: 56.9, knee: 22.4, ankle: -27.5, far: { shoulder: 30, elbow: 48, hip: 5.3, knee: 66.9, ankle: 24.5 } }), move: 0.5 },
      { pose: pose({ torso: 9, neck: -7, shoulder: -26, elbow: 62, hip: 98.3, knee: 90.7, ankle: 1.3, far: { shoulder: 34, elbow: 56, hip: 3.2, knee: 94.3, ankle: 37 } }), hold: 0.08, move: 0.42 },
      { pose: pose({ torso: 9, neck: -7, shoulder: -30, elbow: 50, hip: 58.9, knee: 22.4, ankle: -27.5, far: { shoulder: 29, elbow: 46, hip: 7.3, knee: 66.9, ankle: 24.5 } }), move: 0.32 },
      { pose: pose({ torso: 5, spine: 2, neck: -4, shoulder: -12, elbow: 36, hip: 44.6, knee: 59, ankle: 21.4, far: { shoulder: 18, elbow: 36, hip: 11.6, knee: 41.3, ankle: 14.8 } }), move: 0.3 },
      { pose: pose({ torso: 1, spine: 2, neck: -1, shoulder: 2, elbow: 24, hip: 21.1, knee: 40.2, ankle: 6.1, far: { shoulder: 8, elbow: 26, hip: 9.3, knee: 21.8, ankle: 11.5 } }), move: 0.24 },
    ],
  },
  // Tepede kuyruk sokumu hafifçe kıvrılır, bel yere yapışır; bacaklar kontrollü iner.
  'leg-raise': {
    view: 'side', ground: true, lying: true, hand: 'flat', peak: 2,
    root: { part: 'shoulder', at: { x: -50, y: -12.6 } },
    frames: [
      { pose: pose({ torso: -89, spine: -1, neck: 8, shoulder: -14, elbow: 11.4, wrist: 2.6, hip: 6, knee: 5, ankle: -34 }), hold: 0.08, move: 0.5 },
      { pose: pose({ torso: -91, spine: 1, neck: 9, shoulder: -14, elbow: 11.4, wrist: 2.6, hip: 46, knee: 11, ankle: -30 }), move: 0.5 },
      { pose: pose({ torso: -96, spine: 6, neck: 10, shoulder: -14, elbow: 11.4, wrist: 2.6, hip: 82, knee: 5, ankle: -26 }), hold: 0.1, move: 0.75 },
      { pose: pose({ torso: -91, spine: 1, neck: 9, shoulder: -14, elbow: 11.4, wrist: 2.6, hip: 45, knee: 4, ankle: -30 }), move: 0.85 },
    ],
  },

  // --- İtiş, 1. grup ---
  // Eller göğüs hizasında duvarda; gövde ayak ucundan tek parça eğilir, topuk hafif kalkar.
  'duvar-sinavi': {
    view: 'side', ground: true, lying: true, hand: 'flat', peak: 2, props: [{ kind: 'wall', x: 70 }],
    root: { part: 'ball', at: { x: 0, y: 0 } },
    contacts: [{ part: 'hand', at: 0 }, { part: 'farBall', at: 0 }, { part: 'farHand', at: 0 }],
    frames: [
      { pose: pose({ torso: 8, spine: 4, neck: -6, shoulder: 82.6, elbow: 21.5, wrist: 87.8, hip: -2, ankle: 10 }), hold: 0.12, move: 0.6 },
      { pose: pose({ torso: 15.7, spine: 1, neck: -5.5, shoulder: 57.1, elbow: 88.2, wrist: 51.5, hip: -0.5, ankle: 14.2 }), move: 0.56 },
      { pose: pose({ torso: 23.8, spine: -2, neck: -5, shoulder: 50.2, elbow: 128.3, wrist: 23.3, hip: 1, ankle: 16.8 }), hold: 0.08, move: 0.4 },
      { pose: pose({ torso: 17.4, neck: -4, shoulder: 54.3, elbow: 96.6, wrist: 46.5, ankle: 14.4 }), move: 0.6 },
    ],
  },
  // Eller sehpanın üstünde; göğüs sehpanın kenarına iner.
  'egimli-sinav': {
    view: 'side', ground: true, lying: true, hand: 'flat', peak: 2, props: [{ kind: 'bench', x: 108, w: 62, top: 42 }],
    root: { part: 'ball', at: { x: 0, y: 0 } },
    contacts: [{ part: 'hand', at: 0 }, { part: 'farBall', at: 0 }, { part: 'farHand', at: 0 }],
    frames: [
      { pose: pose({ torso: 50.1, spine: 5, neck: -14.5, shoulder: 68.4, elbow: 18.1, wrist: 58.6, hip: -2.5, ankle: 4.6 }), hold: 0.12, move: 0.62 },
      { pose: pose({ torso: 58.7, spine: 1, neck: -13.5, shoulder: 35.3, elbow: 88.2, wrist: 26.2, hip: -0.5, ankle: 10.2 }), move: 0.58 },
      { pose: pose({ torso: 68.7, spine: -3, neck: -12.5, shoulder: 12.7, elbow: 133.9, wrist: 9.1, hip: 1.5, ankle: 16.2 }), hold: 0.08, move: 0.38 },
      { pose: pose({ torso: 61.4, spine: -1, neck: -9.5, shoulder: 29.7, elbow: 99.2, wrist: 21.5, hip: 0.5, ankle: 11.9 }), move: 0.6 },
    ],
  },
  // Dizler yerde, ayaklar havada; omuzdan dize düz çizgi.
  'diz-sinavi': {
    view: 'side', ground: true, lying: true, hand: 'flat', peak: 2,
    root: { part: 'knee', at: { x: 0, y: -5.9 } },
    contacts: [{ part: 'hand', at: 0 }, { part: 'farHand', at: 0 }],
    frames: [
      { pose: pose({ torso: 52.5, spine: 5, neck: -14.5, shoulder: 56.1, elbow: 18.1, wrist: 73.3, hip: -2.5, knee: 70, ankle: -28 }), hold: 0.12, move: 0.62 },
      { pose: pose({ torso: 64.9, spine: 1, neck: -13.5, shoulder: 22.7, elbow: 88.2, wrist: 45.1, hip: -0.5, knee: 59.6, ankle: -28 }), move: 0.58 },
      { pose: pose({ torso: 79.8, spine: -3, neck: -12.5, shoulder: -4, elbow: 133.9, wrist: 36.9, hip: 1.5, knee: 46.7, ankle: -28 }), hold: 0.08, move: 0.38 },
      { pose: pose({ torso: 68.7, spine: -1, neck: -9.5, shoulder: 16.5, elbow: 99.2, wrist: 41.9, hip: 0.5, knee: 56.8, ankle: -28 }), move: 0.6 },
    ],
  },
  // Önden: eller omuzdan geniş, dirsekler dışa açılır.
  'genis-sinav': {
    view: 'front', ground: true, hand: 'flat', peak: 2, grips: { near: { x: 44, z: 131 }, far: { x: -44, z: 131 } },
    root: { part: 'ball', at: FRONT_BALL },
    frames: [
      { pose: pose({ torso: 73.2, flare: 72 }), hold: 0.12, move: 0.62 },
      { pose: pose({ torso: 79.1, flare: 74 }), move: 0.58 },
      { pose: pose({ torso: 85.8, flare: 76 }), hold: 0.08, move: 0.38 },
      { pose: pose({ torso: 80.3, flare: 74 }), move: 0.6 },
    ],
  },
  // Önden: eller göğsün altında birleşik, dirsekler gövdeye yakın kalır.
  'elmas-sinav': {
    view: 'front', ground: true, hand: 'flat', peak: 2, grips: { near: { x: 9.4, z: 118 }, far: { x: -9.4, z: 118 } },
    root: { part: 'ball', at: FRONT_BALL },
    frames: [
      { pose: pose({ torso: 72.1, flare: 42 }), hold: 0.12, move: 0.66 },
      { pose: pose({ torso: 78.2, flare: 42 }), move: 0.6 },
      { pose: pose({ torso: 85, flare: 42 }), hold: 0.08, move: 0.42 },
      { pose: pose({ torso: 79.5, flare: 42 }), move: 0.64 },
    ],
  },
  // Ayaklar sehpada; gövde baş aşağı eğimli iner.
  'decline-sinav': {
    view: 'side', ground: true, lying: true, hand: 'flat', peak: 2, props: [{ kind: 'bench', x: -46, w: 62, top: 40 }],
    root: { part: 'ball', at: { x: 0, y: -40 } },
    contacts: [{ part: 'hand', at: 0 }, { part: 'farBall', at: 0 }, { part: 'farHand', at: 0 }],
    frames: [
      { pose: pose({ torso: 84.9, spine: 5, neck: -18.5, shoulder: 73.7, elbow: 21.6, wrist: 84.7, hip: -2.5, ankle: 1.4 }), hold: 0.12, move: 0.64 },
      { pose: pose({ torso: 93.1, spine: 1, neck: -17.5, shoulder: 43.5, elbow: 88.2, wrist: 52.5, hip: -0.5, ankle: 3.6 }), move: 0.6 },
      { pose: pose({ torso: 102, spine: -3, neck: -16.5, shoulder: 26.3, elbow: 130.5, wrist: 32.2, hip: 1.5, ankle: 5.5 }), hold: 0.08, move: 0.4 },
      { pose: pose({ torso: 95.7, spine: -1, neck: -13.5, shoulder: 38.3, elbow: 99.2, wrist: 47.2, hip: 0.5, ankle: 4.2 }), move: 0.62 },
    ],
  },
  // Önden: gövde bir elin üstüne kayar, öbür kol düz uzanır; sonra diğer yana.
  'archer-sinav': {
    view: 'front', ground: true, twoSided: true, hand: 'flat', peak: 2, grips: { near: { x: 50, z: 131 }, far: { x: -50, z: 131 } },
    root: { part: 'ball', at: FRONT_BALL },
    frames: [
      { pose: pose({ torso: 75, flare: 70 }), hold: 0.08, move: 0.6 },
      { pose: pose({ torso: 80.3, sway: 4.6, flare: 60, farFlare: 80 }), move: 0.55 },
      { pose: pose({ torso: 86, sway: 9.25, flare: 50, farFlare: 85 }), hold: 0.08, move: 0.42 },
      { pose: pose({ torso: 81.1, sway: 5, flare: 60, farFlare: 80 }), move: 0.6 },
      { pose: pose({ torso: 75, flare: 70 }), hold: 0.08, move: 0.6 },
      { pose: pose({ torso: 80.3, sway: -4.6, flare: 80, farFlare: 60 }), move: 0.55 },
      { pose: pose({ torso: 86, sway: -9.25, flare: 85, farFlare: 50 }), hold: 0.08, move: 0.42 },
      { pose: pose({ torso: 81.1, sway: -5, flare: 80, farFlare: 60 }), move: 0.6 },
    ],
  },
  // Ters V: kalça yukarıda kalır, baş ellerin biraz önüne iner.
  'pike-sinav': {
    view: 'side', ground: true, lying: true, hand: 'flat', peak: 2,
    root: { part: 'ball', at: { x: 0, y: 0 } },
    contacts: [{ part: 'hand', at: 0 }, { part: 'farBall', at: 0 }, { part: 'farHand', at: 0 }],
    frames: [
      { pose: pose({ torso: 146.2, neck: -6, shoulder: 167.9, elbow: 23.2, wrist: 45.1, hip: 123.1, knee: 7.8, ankle: -19.2 }), hold: 0.12, move: 0.66 },
      { pose: pose({ torso: 150.6, neck: -10, shoulder: 144.9, elbow: 75.9, wrist: 19.8, hip: 119.7, knee: 7.8, ankle: -14.4 }), move: 0.62 },
      { pose: pose({ torso: 150.1, neck: -16, shoulder: 116.9, elbow: 112.8, wrist: 10.5, hip: 109.7, knee: 7.8, ankle: -7.8 }), hold: 0.08, move: 0.42 },
      { pose: pose({ torso: 148.9, neck: -10, shoulder: 137, elbow: 82.1, wrist: 19.8, hip: 116.7, knee: 7.8, ankle: -13.9 }), move: 0.64 },
    ],
  },
  // Eller arkadaki sehpanın kenarında; kalça sehpanın hemen önünden iner, dirsekler arkaya bükülür.
  'bench-dip': {
    view: 'side', ground: true, lying: true, hand: 'flat', peak: 2, props: [{ kind: 'bench', x: -58, w: 62, top: 44 }],
    root: { part: 'hand', at: { x: -10, y: -48 } },
    contacts: [{ part: 'farHand', at: 0 }, { part: 'ball', at: 0 }, { part: 'farBall', at: 0 }],
    frames: [
      { pose: pose({ torso: -10, neck: 4, shoulder: -33.1, elbow: 22.5, wrist: 90.5, hip: 73.6, knee: 63.8, ankle: -19.8 }), hold: 0.12, move: 0.6 },
      { pose: pose({ torso: -9, neck: 4, shoulder: -55.1, elbow: 60.2, wrist: 75.9, hip: 85.7, knee: 78, ankle: -16.7 }), move: 0.56 },
      { pose: pose({ torso: -7, neck: 2, shoulder: -72.4, elbow: 81, wrist: 74.4, hip: 99.8, knee: 92.3, ankle: -14.5 }), hold: 0.08, move: 0.4 },
      { pose: pose({ torso: -9, neck: 4, shoulder: -59.7, elbow: 66.3, wrist: 74.5, hip: 88.6, knee: 82, ankle: -15.6 }), move: 0.58 },
    ],
  },
  // Paralel barda: gövde iki barın arasında inerken öne eğilir, dirsekler arkaya bükülür.
  'paralel-dip': {
    view: 'side', ground: true, hand: 'grip', peak: 2, props: [{ kind: 'rail', x: -62, w: 124, top: 92.3 }],
    root: { part: 'hand', at: { x: 0, y: -94.6 } },
    contacts: [{ part: 'farHand', at: 0 }],
    frames: [
      { pose: pose({ torso: 7, neck: -4, shoulder: -6.5, elbow: 19.9, wrist: -6.4, hip: 12, knee: 78, ankle: -25 }), hold: 0.12, move: 0.62 },
      { pose: pose({ torso: 17, neck: -10, shoulder: -31.2, elbow: 75.4, wrist: -27.3, hip: 16, knee: 82, ankle: -25 }), move: 0.6 },
      { pose: pose({ torso: 25, neck: -16, shoulder: -52.5, elbow: 107, wrist: -29.5, hip: 20, knee: 86, ankle: -25 }), hold: 0.08, move: 0.42 },
      { pose: pose({ torso: 20, neck: -10, shoulder: -33.5, elbow: 80.1, wrist: -26.6, hip: 17, knee: 82, ankle: -25 }), move: 0.62 },
    ],
  },

  // --- 2. grup: iki ileri itiş ve çekiş ---
  // Eller bel hizasında, parmaklar ayaklara dönük; omuzlar baştan sona ellerin önünde kalır.
  'pseudo-planche-sinav': {
    view: 'side', ground: true, lying: true, hand: 'flatBack', peak: 2,
    root: { part: 'ball', at: { x: 0, y: 0 } },
    contacts: [{ part: 'hand', at: 0 }, { part: 'farBall', at: 0 }, { part: 'farHand', at: 0 }],
    frames: [
      { pose: pose({ torso: 72.6, spine: 6, neck: -15, shoulder: 30, elbow: 27.5, wrist: -68.9, hip: -3, ankle: 7.6 }), hold: 0.12, move: 0.66 },
      { pose: pose({ torso: 79.6, spine: 3, neck: -14.5, shoulder: 3.6, elbow: 66.2, wrist: -77.2, hip: -1.5, ankle: 11.1 }), move: 0.62 },
      { pose: pose({ torso: 88.1, neck: -14, shoulder: -21.3, elbow: 89.4, wrist: -70, ankle: 16.1 }), hold: 0.08, move: 0.44 },
      { pose: pose({ torso: 81.6, spine: 2, neck: -11, shoulder: -2.1, elbow: 72.8, wrist: -77.1, hip: -1, ankle: 12.6 }), move: 0.64 },
    ],
  },
  // Baş aşağı: sırt duvara dönük, yalnızca topuklar değer. Nefesle bel hafifçe oynar.
  'amuda-durus': {
    view: 'side', ground: true, lying: true, hand: 'flat', peak: 0, still: true, props: [{ kind: 'wall', x: 21 }],
    root: { part: 'hand', at: { x: 0, y: -4 } },
    contacts: [{ part: 'farHand', at: 0 }, { part: 'ankle', at: 0 }, { part: 'farAnkle', at: 0 }],
    frames: [
      { pose: pose({ torso: 185.5, spine: -5, neck: -22, shoulder: 172.6, elbow: 8.1, wrist: 89.8, hip: 2.3, knee: 0.5, ankle: -24.2 }), move: 1.7 },
      { pose: pose({ torso: 184, spine: -2, neck: -22, shoulder: 173.9, elbow: 8.5, wrist: 89.6, hip: 0.8, knee: 0.5, ankle: -24.2 }), move: 2.1 },
    ],
  },
  // Sabit asılma: nefesle omuzlar çok az oynar.
  'dead-hang': {
    view: 'back', bar: -4, hand: 'over', peak: 0, still: true,
    root: { part: 'hands', at: { x: 0, y: 0 } },
    contacts: [{ part: 'hand', at: 0 }, { part: 'farHand', at: 0 }],
    frames: [
      { pose: pose({ clavicle: 28, shoulder: 166.1, elbow: 8.3, wrist: 5.5, hip: 1 }), move: 1.7 },
      { pose: pose({ clavicle: 25, shoulder: 166.6, elbow: 8.3, wrist: 5.1, hip: 1 }), move: 2.1 },
    ],
  },
  // Kollar düz kalır; gövde yalnızca kürek kemiklerinin inmesiyle yükselir.
  'scapular-pull-up': {
    view: 'back', bar: -4, hand: 'over', peak: 2,
    root: { part: 'hands', at: { x: 0, y: 0 } },
    contacts: [{ part: 'hand', at: 0 }, { part: 'farHand', at: 0 }],
    frames: [
      { pose: pose({ clavicle: 30, shoulder: 160.6, elbow: 8.3, wrist: 11, hip: 1 }), hold: 0.14, move: 0.36 },
      { pose: pose({ clavicle: 14, shoulder: 162.8, elbow: 8.3, wrist: 8.9, hip: 1 }), move: 0.36 },
      { pose: pose({ clavicle: -8, shoulder: 163.2, elbow: 8.3, wrist: 8.5, hip: 1 }), hold: 0.15, move: 0.5 },
      { pose: pose({ clavicle: 12, shoulder: 162.9, elbow: 8.3, wrist: 8.8, hip: 1 }), move: 0.5 },
    ],
  },
  // Topuklar yerde, bar alçakta; tek parça gövde göğüs bara değene kadar yükselir.
  'avustralya-barfiksi': {
    view: 'side', ground: true, lying: true, hand: 'hook', peak: 2, props: [{ kind: 'barEnd', x: -96.5, top: 91.2 }],
    root: { part: 'ankle', at: { x: 0, y: -8.7 } },
    contacts: [{ part: 'hand', at: 0 }, { part: 'farHand', at: 0 }, { part: 'farAnkle', at: 0 }],
    frames: [
      { pose: pose({ torso: -75.7, neck: 6, shoulder: 55.8, elbow: 19.2, wrist: 29.2, ankle: -15.7 }), hold: 0.12, move: 0.42 },
      { pose: pose({ torso: -68.7, neck: 6, shoulder: 22.1, elbow: 88.2, wrist: 1, ankle: -8.7 }), move: 0.44 },
      { pose: pose({ torso: -56.5, neck: 6, shoulder: -24.1, elbow: 145.4, wrist: 2.2, ankle: 3.5 }), hold: 0.14, move: 0.62 },
      { pose: pose({ torso: -67.2, neck: 6, shoulder: 17.6, elbow: 96.6, wrist: -1.4, ankle: -7.2 }), move: 0.66 },
    ],
  },
  // Basamaktan yukarıda başlar; iniş bilerek yavaştır, çıkışta ayaklar basamaktan iter.
  'negatif-barfiks': {
    view: 'back', ground: true, bar: -233, hand: 'over', peak: 1, props: [{ kind: 'bench', x: -26, w: 52, top: 16 }],
    root: { part: 'hands', at: { x: 0, y: -229 } },
    contacts: [{ part: 'hand', at: 0 }, { part: 'farHand', at: 0 }],
    frames: [
      { pose: pose({ clavicle: -4, shoulder: 66.2, elbow: 128.6, wrist: -14.8, hip: 2, knee: 1 }), hold: 0.15, move: 1 },
      { pose: pose({ clavicle: 5, shoulder: 104.2, elbow: 94.1, wrist: -18.3, hip: 1 }), move: 1 },
      { pose: pose({ clavicle: 14, shoulder: 138.7, elbow: 39, wrist: 2.4, hip: 1 }), move: 0.42 },
      { pose: pose({ clavicle: 24, shoulder: 147.4, elbow: 19.6, wrist: 12.9, hip: 0.5 }), hold: 0.12, move: 0.42 },
      { pose: pose({ clavicle: 5, shoulder: 106.1, elbow: 91.8, wrist: -17.9, hip: 1.5 }), move: 0.46 },
    ],
  },
  // Avuçlar yüze dönük: dirsekler önden aşağı iner. Yandan görünür, bar ucundan bakılır.
  'chin-up': {
    view: 'side', hand: 'hookUnder', peak: 3, props: [{ kind: 'barEnd', x: -0.6, top: 5.2 }],
    root: { part: 'hand', at: { x: 0, y: 0 } },
    contacts: [{ part: 'farHand', at: 0 }],
    frames: [
      { pose: pose({ torso: 2, neck: -4, shoulder: 171.1, elbow: 18.8, wrist: -7.9, hip: 6, knee: 24, ankle: -28 }), hold: 0.12, move: 0.32 },
      { pose: pose({ torso: -4, neck: -2, shoulder: 130.7, elbow: 77.3, wrist: -32, hip: 8, knee: 28, ankle: -28 }), move: 0.38 },
      { pose: pose({ torso: -10, neck: 2, shoulder: 92.5, elbow: 114.7, wrist: -37.1, hip: 12, knee: 34, ankle: -28 }), move: 0.4 },
      { pose: pose({ torso: -12, neck: 4, shoulder: 52.7, elbow: 138.5, wrist: -23.2, hip: 14, knee: 36, ankle: -28 }), hold: 0.14, move: 0.62 },
      { pose: pose({ torso: -9, shoulder: 95.1, elbow: 112.5, wrist: -36.6, hip: 12, knee: 32, ankle: -28 }), move: 0.74 },
    ],
  },
  'genis-barfiks': {
    view: 'back', bar: -4, hand: 'over', peak: 3,
    root: { part: 'hands', at: { x: 0, y: 0 } },
    contacts: [{ part: 'hand', at: 0 }, { part: 'farHand', at: 0 }],
    frames: [
      { pose: pose({ clavicle: 22, shoulder: 127.3, elbow: 18.7, wrist: 33.9, hip: 0.5 }), hold: 0.12, move: 0.3 },
      { pose: pose({ clavicle: 10, shoulder: 112.4, elbow: 45.7, wrist: 21.9, hip: 1 }), move: 0.42 },
      { pose: pose({ clavicle: 2, shoulder: 92, elbow: 71.8, wrist: 16.2, hip: 2 }), move: 0.42 },
      { pose: pose({ clavicle: -4, shoulder: 66.3, elbow: 91.8, wrist: 21.9, hip: 2 }), hold: 0.14, move: 0.6 },
      { pose: pose({ clavicle: 5, shoulder: 92.1, elbow: 71.6, wrist: 16.3, hip: 1 }), move: 0.7 },
    ],
  },
  // Bacaklar baştan sona öne uzanmış kalır.
  'l-sit-barfiks': {
    view: 'side', hand: 'hook', peak: 3, props: [{ kind: 'barEnd', x: 0.6, top: 5.2 }],
    root: { part: 'hand', at: { x: 0, y: 0 } },
    contacts: [{ part: 'farHand', at: 0 }],
    frames: [
      { pose: pose({ torso: -4, neck: -2, shoulder: 160.9, elbow: 19, wrist: -3.9, hip: 82, knee: 3, ankle: -30 }), hold: 0.12, move: 0.34 },
      { pose: pose({ torso: -8, shoulder: 124.7, elbow: 76.1, wrist: -28.9, hip: 81, knee: 3, ankle: -30 }), move: 0.4 },
      { pose: pose({ torso: -12, neck: 4, shoulder: 89.2, elbow: 113.6, wrist: -34.8, hip: 78, knee: 3, ankle: -30 }), move: 0.42 },
      { pose: pose({ torso: -14, neck: 6, shoulder: 52.7, elbow: 136.3, wrist: -23, hip: 76, knee: 3, ankle: -30 }), hold: 0.12, move: 0.64 },
      { pose: pose({ torso: -12, neck: 3, shoulder: 90.9, elbow: 111.4, wrist: -34.4, hip: 77, knee: 3, ankle: -30 }), move: 0.74 },
    ],
  },
  // Gövde bir ele doğru çekilir, öbür kol bar boyunca düz uzanır; sonra diğer yana.
  'archer-barfiks': {
    view: 'back', bar: -4, hand: 'over', peak: 2,
    root: { part: 'hands', at: { x: 0, y: 0 } },
    contacts: [{ part: 'hand', at: 0 }, { part: 'farHand', at: 0 }],
    twoSided: true, frames: bothSides(PULL_SIDE),
  },
  // --- 3. grup: bacak ---
  // Önden: ayaklar geniş, parmak uçları dışa dönük; dizler ayak yönünde açılır.
  'sumo-squat': {
    view: 'stand', ground: true, hand: 'fist', peak: 2,
    stance: { near: { x: 34, turn: 48 }, far: { x: -34, turn: 48 }, clasp: { x: 5, y: 12, z: 21 } },
    root: { part: 'ball', at: { x: 43.66, y: 0 } },
    frames: [
      { pose: pose({ torso: 2, drop: 4 }), hold: 0.12, move: 0.66 },
      { pose: pose({ torso: 9, drop: 24, depth: 8 }), move: 0.6 },
      { pose: pose({ torso: 15, drop: 44, depth: 12 }), hold: 0.1, move: 0.44 },
      { pose: pose({ torso: 13, drop: 27, depth: 9 }), move: 0.62 },
    ],
  },
  // Çöküş, itiş, uçuş ve dizlerle yumuşak iniş; kollar iterken öne savrulur.
  'jump-squat': {
    view: 'side', ground: true, hand: 'relaxed', peak: 5, jump: { up: 0.94, down: 1.43 },
    root: { part: 'ball', at: { x: 13, y: 0 } },
    frames: [
      { pose: pose({ spine: 2, hip: 3.8, knee: 7.8, ankle: 3.9, shoulder: 4, elbow: 14 }), hold: 0.1, move: 0.36 },
      { pose: pose({ torso: 30, spine: -2, hip: 80, knee: 78.7, ankle: 28.8, shoulder: 0, elbow: 18 }), move: 0.26 },
      { pose: pose({ torso: 42, spine: -3, hip: 122.5, knee: 111.8, ankle: 31.4, shoulder: -8, elbow: 22 }), hold: 0.04, move: 0.16 },
      { pose: pose({ torso: 27, spine: -2, hip: 72.5, knee: 73.9, ankle: 22.4, shoulder: 42, elbow: 30 }), move: 0.11 },
      { pose: pose({ torso: 8, hip: 21.7, knee: 21.4, ankle: -34.3, shoulder: 72, elbow: 24 }), move: 0.18 },
      { pose: pose({ torso: 3, spine: -2, hip: 15.6, knee: 17.6, ankle: -49, shoulder: 112, elbow: 20 }), move: 0.18 },
      { pose: pose({ torso: 10, hip: 32.4, knee: 39.3, ankle: -11.1, shoulder: 94, elbow: 24 }), move: 0.13 },
      { pose: pose({ torso: 33, spine: -2, hip: 91.1, knee: 89.4, ankle: 31.3, shoulder: 58, elbow: 28 }), hold: 0.04, move: 0.5 },
    ],
  },
  // Öndeki ayak yerinden oynamaz; arkadaki geriye uzanır, parmak ucuna basar, dizle iner.
  'geri-lunge': {
    view: 'side', ground: true, hand: 'relaxed', peak: 4,
    root: { part: 'ball', at: { x: 13, y: 0 } },
    contacts: [{ part: 'farBall', at: 0, during: [7, 0] }, { part: 'farBall', at: 3, during: [3, 4] }],
    frames: [
      { pose: pose({ spine: 2, hip: 3.8, knee: 7.8, ankle: 3.9, shoulder: 2, elbow: 18, far: { hip: 3.8, knee: 7.8, ankle: 3.9, shoulder: 4, elbow: 18 } }), hold: 0.1, move: 0.26 },
      { pose: pose({ torso: 2, spine: 2, hip: 10.6, knee: 17.4, ankle: 8.8, shoulder: -4, elbow: 24, far: { hip: 18.9, knee: 40, ankle: 0, shoulder: 8, elbow: 26 } }), move: 0.3 },
      { pose: pose({ torso: 5, spine: 1, hip: 26.4, knee: 33.6, ankle: 12.2, shoulder: -16, elbow: 38, far: { hip: 9.3, knee: 58, ankle: 11.7, shoulder: 18, elbow: 38 } }), move: 0.3 },
      { pose: pose({ torso: 8, hip: 66.7, knee: 70.2, ankle: 11.5, shoulder: -28, elbow: 50, far: { hip: -7.4, knee: 53.4, ankle: 20.8, shoulder: 28, elbow: 46 } }), move: 0.46 },
      { pose: pose({ torso: 10, hip: 99.1, knee: 94.4, ankle: 5.3, shoulder: -26, elbow: 60, far: { hip: 17.3, knee: 107.2, ankle: 36.9, shoulder: 34, elbow: 56 } }), hold: 0.08, move: 0.42 },
      { pose: pose({ torso: 11, hip: 72.6, knee: 73.4, ankle: 11.7, shoulder: -26, elbow: 50, far: { hip: -2.7, knee: 58.3, ankle: 25.9, shoulder: 29, elbow: 46 } }), move: 0.32 },
      { pose: pose({ torso: 6, spine: 1, hip: 25.7, knee: 31.6, ankle: 11.9, shoulder: -10, elbow: 36, far: { hip: 6, knee: 49.7, ankle: 17.7, shoulder: 18, elbow: 36 } }), move: 0.3 },
      { pose: pose({ torso: 2, spine: 2, hip: 9.7, knee: 15.6, ankle: 7.9, shoulder: 2, elbow: 24, far: { hip: 17.4, knee: 34.4, ankle: 9.1, shoulder: 8, elbow: 26 } }), move: 0.24 },
    ],
  },
  // Önden: kalça bir yana ve geriye kayar, öbür bacak düz kalır; sonra diğer yana.
  'yan-lunge': {
    view: 'stand', ground: true, hand: 'fist', peak: 2,
    stance: { near: { x: 47, turn: 28 }, far: { x: -47, turn: 28 }, clasp: { x: 5, y: 12, z: 21 } },
    root: { part: 'ball', at: { x: 53.103, y: 0 } },
    twoSided: true, frames: SIDE_LUNGE,
  },
  // Arka ayağın üstü sehpada; gövde öndeki bacağın üstünde dik iner.
  'bulgarian-split-squat': {
    view: 'side', ground: true, hand: 'fist', peak: 2, props: [{ kind: 'bench', x: -132, w: 62, top: 42 }],
    root: { part: 'ball', at: { x: 13, y: 0 } },
    contacts: [{ part: 'farAnkle', at: 0 }],
    frames: [
      { pose: pose({ torso: 6, neck: -3, hip: 25.8, knee: 27.6, ankle: 7.9, shoulder: 34, elbow: 118, far: { hip: -28.1, knee: 45.8, ankle: -58.1, shoulder: 38, elbow: 118 } }), hold: 0.12, move: 0.62 },
      { pose: pose({ torso: 11, neck: -5.5, hip: 65.4, knee: 74.5, ankle: 20.1, shoulder: 36, elbow: 118, far: { hip: -8.7, knee: 91.3, ankle: -27, shoulder: 40, elbow: 118 } }), move: 0.6 },
      { pose: pose({ torso: 15, neck: -7.5, hip: 103.8, knee: 100.8, ankle: 12.1, shoulder: 38, elbow: 118, far: { hip: -10.2, knee: 123.6, ankle: 10.9, shoulder: 42, elbow: 118 } }), hold: 0.08, move: 0.42 },
      { pose: pose({ torso: 14, neck: -7, hip: 73.1, knee: 79.1, ankle: 20.1, shoulder: 36, elbow: 118, far: { hip: -4.9, knee: 96.8, ankle: -22.3, shoulder: 40, elbow: 118 } }), move: 0.6 },
    ],
  },
  // Sırt duvarda, uyluklar yere paralel; yalnızca nefes.
  'duvar-oturusu': {
    view: 'side', ground: true, hand: 'relaxed', peak: 0, still: true, props: [{ kind: 'wall', x: -13, left: true }],
    root: { part: 'ball', at: { x: 57, y: 0 } },
    frames: [
      { pose: pose({ shoulder: 8, elbow: 14, wrist: 2, hip: 90, knee: 90 }), move: 1.7 },
      { pose: pose({ spine: 1.5, neck: -0.5, shoulder: 9, elbow: 14, wrist: 2, hip: 90, knee: 90 }), move: 2.1 },
    ],
  },
  // Omuzlar ve ayaklar yerde; omuzdan dize düz çizgi olana kadar kalça yükselir.
  'glute-bridge': {
    view: 'side', ground: true, lying: true, hand: 'flat', peak: 2,
    root: { part: 'shoulder', at: { x: -50, y: -12.6 } },
    contacts: [{ part: 'ball', at: 0 }, { part: 'farBall', at: 0 }, { part: 'hand', at: 0 }, { part: 'farHand', at: 0 }],
    frames: [
      { pose: pose({ torso: -89, spine: -1, neck: 6, shoulder: -14, elbow: 11.4, wrist: 2.6, hip: 57.3, knee: 127.9, ankle: -18.5 }), hold: 0.12, move: 0.4 },
      { pose: pose({ torso: -99, spine: 2, neck: 13, shoulder: -21, elbow: 11.4, wrist: 2.6, hip: 35.5, knee: 125, ankle: -9.5 }), move: 0.42 },
      { pose: pose({ torso: -114, spine: 1, neck: 29, shoulder: -37, elbow: 11.4, wrist: 2.6, hip: 0.7, knee: 111.8, ankle: -2.9 }), hold: 0.15, move: 0.6 },
      { pose: pose({ torso: -101, spine: 3, neck: 14, shoulder: -22, elbow: 11.4, wrist: 2.6, hip: 31.4, knee: 124.1, ankle: -8.3 }), move: 0.62 },
    ],
  },
  // Bir ayak yerde; öbür bacak uyluklar yan yana kalacak biçimde düz uzanır.
  'tek-bacak-glute-bridge': {
    view: 'side', ground: true, lying: true, hand: 'flat', peak: 2,
    root: { part: 'shoulder', at: { x: -50, y: -12.6 } },
    contacts: [{ part: 'ball', at: 0 }, { part: 'hand', at: 0 }, { part: 'farHand', at: 0 }],
    frames: [
      { pose: pose({ torso: -89, spine: -1, neck: 6, shoulder: -14, elbow: 11.4, wrist: 2.6, hip: 57.3, knee: 127.9, ankle: -18.5, far: { hip: 57.3, knee: 4, ankle: -16 } }), hold: 0.12, move: 0.4 },
      { pose: pose({ torso: -99, spine: 2, neck: 13, shoulder: -21, elbow: 11.4, wrist: 2.6, hip: 35.5, knee: 125, ankle: -9.5, far: { hip: 35.5, knee: 4, ankle: -16 } }), move: 0.42 },
      { pose: pose({ torso: -114, spine: 1, neck: 29, shoulder: -37, elbow: 11.4, wrist: 2.6, hip: 0.7, knee: 111.8, ankle: -2.9, far: { hip: 0.7, knee: 4, ankle: -16 } }), hold: 0.15, move: 0.6 },
      { pose: pose({ torso: -101, spine: 3, neck: 14, shoulder: -22, elbow: 11.4, wrist: 2.6, hip: 31.4, knee: 124.1, ankle: -8.3, far: { hip: 31.4, knee: 4, ankle: -16 } }), move: 0.62 },
    ],
  },
  // Parmak kökleri basamağın kenarında: topuk önce basamağın altına iner, sonra yükselir.
  'calf-raise': {
    view: 'side', ground: true, hand: 'relaxed', peak: 2, props: [{ kind: 'bench', x: 6, w: 44, top: 14 }],
    root: { part: 'ball', at: { x: 13, y: -14 } },
    contacts: [{ part: 'farBall', at: 0 }],
    frames: [
      { pose: pose({ torso: 1, spine: 2, neck: -2, hip: -1.8, knee: 8.7, ankle: 27.5, shoulder: 3, elbow: 12 }), hold: 0.1, move: 0.34 },
      { pose: pose({ torso: 1, spine: 2, neck: -2, hip: -0.8, knee: 7.8, ankle: -2.4, shoulder: 3, elbow: 12 }), move: 0.36 },
      { pose: pose({ torso: 1, spine: 2, neck: -2, hip: 2.8, knee: 6.7, ankle: -39.1, shoulder: 3, elbow: 12 }), hold: 0.15, move: 0.55 },
      { pose: pose({ torso: 1, spine: 2, neck: -2, hip: -0.3, knee: 7.8, ankle: -6.9, shoulder: 3, elbow: 12 }), move: 0.5 },
    ],
  },
  // Eller göğüs hizasındaki bara tutunur; tek bacakla çökerken öbür bacak önde düz kalır.
  'destekli-pistol-squat': {
    view: 'side', ground: true, hand: 'hook', peak: 2, props: [{ kind: 'barEnd', x: 48.1, top: 107.0 }],
    root: { part: 'ball', at: { x: 13, y: 0 } },
    contacts: [{ part: 'hand', at: 0 }, { part: 'farHand', at: 0 }],
    frames: [
      { pose: pose({ torso: 1, neck: -0.6, shoulder: 38.6, elbow: 24.2, wrist: 33.1, hip: 7.1, knee: 12.3, ankle: 6.2, far: { hip: 25, knee: 4, ankle: 8, shoulder: 38.6, elbow: 24.2, wrist: 33.1 } }), hold: 0.12, move: 0.7 },
      { pose: pose({ torso: 12, neck: -7.2, shoulder: 49.9, elbow: 73.3, wrist: -16.2, hip: 61.8, knee: 81.5, ankle: 31.7, far: { hip: 60, knee: 4, ankle: 8, shoulder: 49.9, elbow: 73.3, wrist: -16.2 } }), move: 0.66 },
      { pose: pose({ torso: 22, neck: -13.2, shoulder: 108.9, elbow: 58.5, wrist: -50.5, hip: 116.5, knee: 126.6, ankle: 32.1, far: { hip: 104, knee: 4, ankle: 8, shoulder: 108.9, elbow: 58.5, wrist: -50.5 } }), hold: 0.1, move: 0.46 },
      { pose: pose({ torso: 17, neck: -10.2, shoulder: 56.6, elbow: 84.9, wrist: -29.5, hip: 73.7, knee: 90.2, ankle: 33.6, far: { hip: 73, knee: 4, ankle: 8, shoulder: 56.6, elbow: 84.9, wrist: -29.5 } }), move: 0.66 },
    ],
  },
// Tek bacakla tam çömelme: öbür bacak önde düz, kollar denge için öne uzanır.
  'pistol-squat': {
    view: 'side', ground: true, hand: 'relaxed', peak: 2,
    root: { part: 'ball', at: { x: 13, y: 0 } },
    frames: [
      { pose: pose({ torso: 1, neck: -0.5, shoulder: 42, elbow: 12, hip: 7.1, knee: 12.3, ankle: 6.2, far: { hip: 23, knee: 3, ankle: 6 } }), hold: 0.06, move: 0.72 },
      { pose: pose({ torso: 24, neck: -13.2, shoulder: 84, elbow: 8, hip: 74.9, knee: 83.4, ankle: 32.6, far: { hip: 74, knee: 3, ankle: 6 } }), move: 0.68 },
      { pose: pose({ torso: 40, neck: -22, shoulder: 122, elbow: 6, hip: 134, knee: 129.4, ankle: 35.4, far: { hip: 128, knee: 3, ankle: 6 } }), hold: 0.06, move: 0.5 },
      { pose: pose({ torso: 34, neck: -18.7, shoulder: 100, elbow: 8, hip: 92.1, knee: 94.2, ankle: 36.1, far: { hip: 94, knee: 3, ankle: 6 } }), move: 0.72 },
    ],
  },
  // Topuklar barın altında sabit. Dizden omza düz gövde yavaşça iner; sonunda eller yeri yakalar ve iterek döner.
  'nordic-curl': {
    view: 'side', ground: true, lying: true, hand: 'flat', peak: 3, props: [{ kind: 'barEnd', x: -37, top: 12.6 }],
    root: { part: 'knee', at: { x: 0, y: -5.9 } },
    contacts: [{ part: 'hand', at: 3, during: [3] }, { part: 'farHand', at: 3, during: [3] }],
    frames: [
      { pose: pose({ torso: 2, neck: -0.2, shoulder: 26, elbow: 112, wrist: -20, knee: 88, ankle: -60 }), hold: 0.06, move: 0.9 },
      { pose: pose({ torso: 32, neck: -3.8, shoulder: 32, elbow: 108, wrist: -20, knee: 58, ankle: -60 }), move: 0.8 },
      { pose: pose({ torso: 56, neck: -6.7, shoulder: 44, elbow: 88, wrist: 5, knee: 34, ankle: -60 }), move: 0.5 },
      { pose: pose({ torso: 73, neck: -8.8, shoulder: 35.4, elbow: 115.6, wrist: 12, knee: 17, ankle: -60, far: { shoulder: 27.2, elbow: 117.5, wrist: 18.3, knee: 17, ankle: -60 } }), hold: 0.08, move: 0.42 },
      { pose: pose({ torso: 63, neck: -7.6, shoulder: 48, elbow: 69.7, wrist: 35.3, knee: 27, ankle: -60, far: { shoulder: 41.5, elbow: 73.4, wrist: 38.1, knee: 27, ankle: -60 } }), move: 0.78 },
      { pose: pose({ torso: 26, neck: -3, shoulder: 42, elbow: 82, wrist: 0, knee: 64, ankle: -60 }), move: 0.6 },
    ],
  },
  // Çapraz kol ve bacak birlikte uzanır, gövde kımıldamaz; sonra öbür çapraz.
  'bird-dog': {
    view: 'side', ground: true, lying: true, hand: 'flat', peak: 1, twoSided: true,
    root: { part: 'hip', at: { x: 0, y: -49.9 } },
    contacts: [{ part: 'hand', at: 0, during: [2, 3] }, { part: 'farHand', at: 0, during: [0, 1] }],
    frames: [
      { pose: pose({ torso: 80, neck: -10, shoulder: 79.2, elbow: 25.2, wrist: 65.6, hip: 80, knee: 90, ankle: -60, far: { shoulder: 72.6, elbow: 30.5, wrist: 66.9 } }), hold: 0.06, move: 0.85 },
      { pose: pose({ torso: 80, neck: -14, shoulder: 170, elbow: 6, wrist: 2, hip: 80, knee: 90, ankle: -60, far: { shoulder: 72.6, elbow: 30.5, wrist: 66.9, hip: -10, knee: 3, ankle: -28 } }), hold: 0.14, move: 0.85 },
      { pose: pose({ torso: 80, neck: -10, shoulder: 79.2, elbow: 25.2, wrist: 65.6, hip: 80, knee: 90, ankle: -60, far: { shoulder: 72.6, elbow: 30.5, wrist: 66.9 } }), hold: 0.06, move: 0.85 },
      { pose: pose({ torso: 80, neck: -14, shoulder: 79.2, elbow: 25.2, wrist: 65.6, hip: -10, knee: 3, ankle: -28, far: { shoulder: 170, elbow: 6, wrist: 2, hip: 80, knee: 90, ankle: -60 } }), hold: 0.14, move: 0.85 },
    ],
  },
  // Bel yerde; çapraz kol ve bacak birlikte uzanır, sonra öbür çapraz.
  'dead-bug': {
    view: 'side', ground: true, lying: true, hand: 'relaxed', peak: 1, twoSided: true,
    root: { part: 'shoulder', at: { x: -50, y: -12.6 } },
    frames: bothSides([
      { pose: pose({ torso: -89, spine: -1, neck: 8, shoulder: 90, elbow: 4, hip: 90, knee: 90, ankle: 0 }), hold: 0.06, move: 0.85 },
      { pose: pose({ torso: -90, neck: 8, shoulder: 160, elbow: 6, hip: 90, knee: 90, ankle: 0, far: { shoulder: 90, elbow: 4, hip: 12, knee: 6, ankle: -20 } }), hold: 0.12, move: 0.85 },
    ]),
  },
  // Sabit duruş: bel yere yapışık, omuzlar ve bacaklar hafifçe havada.
  'hollow-hold': {
    view: 'side', ground: true, lying: true, hand: 'relaxed', peak: 0, still: true,
    root: { part: 'hip', at: { x: 0, y: -11.8 } },
    frames: [
      { pose: pose({ torso: -90, spine: 25, neck: 8, shoulder: 156, elbow: 4, hip: 18, knee: 2, ankle: -36 }), move: 1.7 },
      { pose: pose({ torso: -90, spine: 27, neck: 9, shoulder: 157, elbow: 4, hip: 20, knee: 2, ankle: -36 }), move: 2.1 },
    ],
  },
  // Ayaklar ve bel yerde kalır; kürek kemikleri yerden kalkana kadar kıvrılır.
  crunch: {
    view: 'side', ground: true, lying: true, hand: 'relaxed', peak: 2,
    root: { part: 'hip', at: { x: 0, y: -11 } },
    frames: [
      { pose: pose({ torso: -90, spine: 1, neck: 8, shoulder: 98, elbow: 138, hip: 58.7, knee: 129.5, ankle: -19.2 }), hold: 0.12, move: 0.42 },
      { pose: pose({ torso: -90, spine: 19, neck: 10, shoulder: 96, elbow: 138, hip: 58.7, knee: 129.5, ankle: -19.2 }), move: 0.42 },
      { pose: pose({ torso: -90, spine: 38, neck: 11, shoulder: 95, elbow: 138, hip: 58.7, knee: 129.5, ankle: -19.2 }), hold: 0.14, move: 0.6 },
      { pose: pose({ torso: -90, spine: 18, neck: 10, shoulder: 96, elbow: 138, hip: 58.7, knee: 129.5, ankle: -19.2 }), move: 0.66 },
    ],
  },
  // Oturarak, çaprazdan: ayaklar havada, göğüs ve birleşik eller iki yana döner.
  'russian-twist': {
    view: 'sit', ground: true, hand: 'fist', peak: 1, twoSided: true,
    root: { part: 'hip', at: SEAT_HIP },
    frames: [
      { pose: pose({ torso: -36, neck: 10, twist: -44 }), hold: 0.08, move: 0.8 },
      { pose: pose({ torso: -36, neck: 10, twist: 44 }), hold: 0.08, move: 0.8 },
    ],
  },
  // Önden: dirsek omzun altında, gövde ve üst üste ayaklar düz bir çizgide.
  'yan-plank': {
    view: 'tilt', ground: true, hand: 'relaxed', peak: 0, still: true,
    root: { part: 'elbow', at: { x: 0, y: -4.8 } },
    frames: [
      { pose: pose({ sway: 70.8, hip: -3.3, far: { hip: -3.3, shoulder: 109, elbow: 4 } }), move: 1.7 },
      { pose: pose({ sway: 71.5, hip: -3, far: { hip: -3.6, shoulder: 108.3, elbow: 4 } }), move: 2.1 },
    ],
  },
  // Kalça hafifçe kıvrılarak dizler göğse gelir; gövde sallanmaz.
  'asili-diz-cekme': {
    view: 'side', hand: 'hook', peak: 2, props: [{ kind: 'barEnd', x: 0.6, top: 5.2 }],
    root: { part: 'hand', at: { x: 0, y: 0 } },
    contacts: [{ part: 'farHand', at: 0 }],
    frames: hanging([[2, 6, -28], [58, 70, -18], [124, 120, -12], [52, 64, -18]]),
  },
  // Bacaklar düz kalkar, inişte kontrollü yavaşlar.
  'asili-bacak-kaldirma': {
    view: 'side', hand: 'hook', peak: 2, props: [{ kind: 'barEnd', x: 0.6, top: 5.2 }],
    root: { part: 'hand', at: { x: 0, y: 0 } },
    contacts: [{ part: 'farHand', at: 0 }],
    frames: hanging([[2, 4, -30], [46, 8, -28], [92, 4, -28], [48, 4, -28]]),
  },
  // --- 5. grup ---
  // Yüzüstü: göğüs, kollar ve bacaklar birlikte kalkar, karın yerde kalır.
  superman: {
    view: 'side', ground: true, lying: true, hand: 'relaxed', peak: 2,
    root: { part: 'hip', at: { x: 0, y: -11 } },
    frames: [
      { pose: pose({ torso: 88, neck: -6, shoulder: 163.6, elbow: 11.6, wrist: 2.8, hip: 2, ankle: -58 }), hold: 0.1, move: 0.5 },
      { pose: pose({ torso: 88, spine: -12, neck: -4, shoulder: 172, elbow: 5, wrist: 2, hip: -6, knee: 1, ankle: -52 }), move: 0.46 },
      { pose: pose({ torso: 87, spine: -23, neck: -3, shoulder: 172, elbow: 5, wrist: 2, hip: -15, knee: 2, ankle: -52 }), hold: 0.15, move: 0.6 },
      { pose: pose({ torso: 88, spine: -11, neck: -4, shoulder: 172, elbow: 5, wrist: 2, hip: -6, knee: 1, ankle: -52 }), move: 0.62 },
    ],
  },
  // Kollar düz, omuzlar aşağıda; bacaklar yere paralel. Yalnızca nefes.
  'l-sit': {
    view: 'side', ground: true, hand: 'grip', peak: 0, still: true, props: [{ kind: 'rail', x: -14, w: 28, top: 22 }],
    root: { part: 'hand', at: { x: 0, y: -24.3 } },
    contacts: [{ part: 'farHand', at: 0 }],
    frames: [
      { pose: pose({ torso: 8, neck: -3, shoulder: 11.2, elbow: 10.4, wrist: -13.6, hip: 99, knee: 2, ankle: -32 }), move: 1.7 },
      { pose: pose({ torso: 7, neck: -3, shoulder: 10.2, elbow: 10.4, wrist: -13.6, hip: 99, knee: 2, ankle: -32 }), move: 2.1 },
    ],
  },
  // Omuzlar ellerin önünde: ağırlık merkezi tam ellerin üstüne düşer, ayaklar havada kalır.
  'tuck-planche': {
    view: 'side', ground: true, lying: true, hand: 'flatBack', peak: 0, still: true,
    root: { part: 'hand', at: { x: 0, y: -4 } },
    contacts: [{ part: 'farHand', at: 0 }],
    frames: [
      { pose: pose({ torso: 82, spine: 14, neck: -22, shoulder: 72.8, elbow: 7.8, wrist: -74.6, hip: 120, knee: 138, ankle: -45, far: { ankle: -48 } }), move: 1.7 },
      { pose: pose({ torso: 82, spine: 14, neck: -22, shoulder: 71.7, elbow: 9.3, wrist: -74.9, hip: 121, knee: 138, ankle: -45, far: { ankle: -48 } }), move: 2.1 },
    ],
  },
  // İki küçük sıçrama: ayaklar yalnızca havadayken açılıp kapanır, dizler inişi yumuşatır.
  'jumping-jack': {
    view: 'stand', ground: true, quick: true, travel: true, hand: 'edge', peak: 4,
    stance: { near: { x: 9, turn: 7 }, far: { x: -9, turn: 7 } },
    root: { part: 'hip', at: { x: 0, y: -94 } },
    frames: [
      { pose: pose({ torso: 3, drop: 6, shoulder: 11, elbow: 3, wrist: -9 }), hold: 0.04, move: 0.13 },
      { pose: pose({ torso: 1, drop: -3, rise: 5, clavicle: 2, shoulder: 42, elbow: 10, wrist: -6 }), move: 0.12 },
      { pose: pose({ drop: -8, step: 12.5, rise: 15, clavicle: 10, shoulder: 98, elbow: 20, wrist: -8 }), move: 0.12 },
      { pose: pose({ torso: 1, drop: 0, step: 25, rise: 4, clavicle: 20, shoulder: 146, elbow: 34, wrist: -16 }), move: 0.12 },
      { pose: pose({ torso: 3, drop: 8, step: 25, clavicle: 26, shoulder: 166, elbow: 46, wrist: -26 }), hold: 0.04, move: 0.13 },
      { pose: pose({ torso: 1, drop: 0, step: 25, rise: 5, clavicle: 20, shoulder: 142, elbow: 32, wrist: -16 }), move: 0.12 },
      { pose: pose({ drop: -7, step: 12.5, rise: 15, clavicle: 10, shoulder: 90, elbow: 18, wrist: -8 }), move: 0.12 },
      { pose: pose({ torso: 1, drop: -2, rise: 4, clavicle: 2, shoulder: 37, elbow: 9, wrist: -6 }), move: 0.12 },
    ],
  },
  // Şınav duruşunda dizler sırayla göğse; ayaklar havada yer değiştirirken kalça hafifçe yükselir.
  'mountain-climber': {
    view: 'side', ground: true, lying: true, quick: true, twoSided: true, hand: 'flat', peak: 1,
    root: { part: 'hand', at: { x: 0, y: -4 } },
    contacts: [{ part: 'farHand', at: 0 }, { part: 'ball', at: 0, during: [0] }, { part: 'farBall', at: 3, during: [3] }],
    frames: bothSides([
      { pose: pose({ torso: 75, neck: -12, shoulder: 62.2, elbow: 20.6, wrist: 82.2, hip: 19.5, knee: 25.1, ankle: 14.6, far: { hip: 129, knee: 141, ankle: -44 } }), move: 0.12 },
      { pose: pose({ torso: 77, neck: -12, shoulder: 63.5, elbow: 19.9, wrist: 83.6, hip: 18.2, knee: 16.5, ankle: 9.4, far: { hip: 134, knee: 143, ankle: -44 } }), move: 0.18 },
      { pose: pose({ torso: 84, neck: -14, shoulder: 71.2, elbow: 20.6, wrist: 82.2, hip: 90, knee: 111, ankle: -38, far: { hip: 100, knee: 116 } }), move: 0.18 },
    ]),
  },
  // Yerinde koşu: basan ayağın parmak ucundan itilir, kollar bacaklara çapraz çalışır.
  'high-knees': {
    view: 'side', ground: true, quick: true, travel: true, twoSided: true, hand: 'fist', peak: 1,
    root: { part: 'hip', at: { x: 0, y: -94.8 } },
    contacts: [{ part: 'ball', at: 0, during: [0] }, { part: 'farBall', at: 3, during: [3] }],
    frames: bothSides([
      { pose: pose({ torso: 3, neck: -3, drop: 2.8, shoulder: 22, elbow: 88, wrist: 4, hip: 20.5, knee: 37.9, ankle: 12.4, far: { shoulder: -24, hip: 75, knee: 98, ankle: 2 } }), move: 0.13 },
      { pose: pose({ torso: 4, neck: -4, drop: -2.7, shoulder: 42, elbow: 88, wrist: 4, hip: 21.4, knee: 30.7, ankle: -18.6, far: { shoulder: -44, hip: 98, knee: 96, ankle: 4 } }), move: 0.12 },
      { pose: pose({ torso: 4, neck: -4, drop: -3.7, shoulder: 14, elbow: 88, wrist: 4, hip: 18, knee: 52, ankle: -16, far: { shoulder: -14, hip: 66, knee: 78, ankle: -4 } }), move: 0.11 },
    ]),
  },
  // Çömel, elleri yere koy, ayakları geri at, geri topla, zıpla; iniş dizlerle yumuşar.
  burpee: {
    view: 'side', ground: true, quick: true, travel: true, hand: 'flat', peak: 6, jump: { up: 2.1, down: 2.48 },
    root: { part: 'hip', at: { x: 0, y: -94.8 } },
    contacts: [
      { part: 'hand', at: 2, during: [2, 3, 4, 5, 6, 7] }, { part: 'farHand', at: 2, during: [2, 3, 4, 5, 6, 7] },
      { part: 'ball', at: 0, during: [12, 13, 0, 1, 2, 8, 9] }, { part: 'farBall', at: 0, during: [12, 13, 0, 1, 2, 8, 9] },
      { part: 'ball', at: 5, during: [5] }, { part: 'farBall', at: 5, during: [5] },
    ],
    frames: [
      { pose: pose({ spine: 2, shoulder: 4, elbow: 14, hip: 3.8, knee: 7.8, ankle: 3.9 }), hold: 0.05, move: 0.32 },
      { pose: pose({ torso: 40, spine: 4, neck: -14, shift: -11, drop: 23.8, shoulder: 62, elbow: 18, wrist: 10, hip: 92.7, knee: 86.1, ankle: 31.5 }), move: 0.26 },
      { pose: pose({ torso: 57, spine: 30, neck: -22, shift: 1, drop: 50.3, shoulder: 75.7, elbow: 23.8, wrist: 77.5, hip: 131.8, knee: 137.4, ankle: 34.6 }), move: 0.12 },
      { pose: pose({ torso: 60, spine: 28, neck: -22, shift: 5, drop: 48.3, shoulder: 75, elbow: 17.6, wrist: 85.4, hip: 131.3, knee: 136.4, ankle: 27.1 }), move: 0.16 },
      { pose: pose({ torso: 80, spine: 10, neck: -18, shift: 2, drop: 40.8, shoulder: 69.9, elbow: 34.2, wrist: 75.9, hip: 86.3, knee: 120.4, ankle: 42.1 }), move: 0.17 },
      { pose: pose({ torso: 72, neck: -14, shift: 3, drop: 49.8, shoulder: 62.3, elbow: 15.1, wrist: 84.7, hip: 13.4, knee: 22.2, ankle: 14.7 }), move: 0.13 },
      { pose: pose({ torso: 68, neck: -10, shift: 4, drop: 53.3, shoulder: 57, elbow: 18.3, wrist: 82.8, hip: 5.9, knee: 20.2, ankle: 18.3 }), hold: 0.08, move: 0.18 },
      { pose: pose({ torso: 78, spine: 12, neck: -18, shift: 2, drop: 41.4, shoulder: 70.8, elbow: 32.4, wrist: 76.7, hip: 104, knee: 134.9, ankle: 24.9 }), move: 0.18 },
      { pose: pose({ torso: 57, spine: 30, neck: -22, shift: 4.5, drop: 49.8, shoulder: 75.4, elbow: 16.9, wrist: 84.7, hip: 129.4, knee: 138.3, ankle: 29.9 }), move: 0.22 },
      { pose: pose({ torso: 38, spine: 2, neck: -14, shift: -13, drop: 24.8, shoulder: 44, elbow: 24, wrist: 6, hip: 93.2, knee: 87.3, ankle: 30.1 }), move: 0.22 },
      { pose: pose({ torso: 7, neck: -4, shift: 3, drop: -5.7, shoulder: 112, elbow: 22, hip: 19.2, knee: 17, ankle: -37.2 }), move: 0.2 },
      { pose: pose({ torso: 3, spine: -2, shift: 6, drop: -6.2, shoulder: 168, elbow: 10, hip: 15.9, knee: 17.5, ankle: -51.4 }), move: 0.2 },
      { pose: pose({ torso: 10, neck: -4, shift: 1, drop: -1.2, shoulder: 132, elbow: 18, hip: 29.4, knee: 34, ankle: -11.4 }), move: 0.17 },
      { pose: pose({ torso: 26, neck: -10, shift: -9, drop: 14.8, shoulder: 80, elbow: 24, hip: 66.2, knee: 67, ankle: 26.8 }), move: 0.36 },
    ],
  },
  // Çapraz el ve ayak birlikte adım atar: iki adım ileri, iki adım geri; dizler yere değmez.
  'bear-crawl': {
    view: 'side', ground: true, lying: true, quick: true, travel: true, hand: 'flat', peak: 2,
    root: { part: 'hip', at: { x: 0, y: -53 } },
    contacts: [
      { part: 'hand', at: 0, during: [6, 7] }, { part: 'hand', at: 2, during: [2, 3] },
      { part: 'farBall', at: 0, during: [6, 7] }, { part: 'farBall', at: 2, during: [2, 3] },
      { part: 'farHand', at: 0, during: [0, 1] }, { part: 'farHand', at: 4, during: [4, 5] },
      { part: 'ball', at: 0, during: [0, 1] }, { part: 'ball', at: 4, during: [4, 5] },
    ],
    frames: [
      { pose: pose({ torso: 84, neck: -14, shift: -10, shoulder: 74.8, elbow: 33.5, wrist: 65.7, hip: 87.9, knee: 101.3, ankle: 22.4 }), hold: 0.05, move: 0.26 },
      { pose: pose({ torso: 84, neck: -14, shift: -5, shoulder: 67.6, elbow: 63.3, wrist: 31.1, hip: 81.4, knee: 94.9, ankle: 22.5, far: { shoulder: 68.4, elbow: 35.8, wrist: 69.8, hip: 102.7, knee: 119.9, ankle: -2.8 } }), move: 0.26 },
      { pose: pose({ torso: 84, neck: -14, shoulder: 94.4, elbow: 13.3, wrist: 66.3, hip: 74.9, knee: 87.7, ankle: 21.8, far: { shoulder: 63.5, elbow: 35.1, wrist: 75.4, hip: 101.5, knee: 112.3, ankle: 19.8 } }), move: 0.26 },
      { pose: pose({ torso: 84, neck: -14, shift: 5, shoulder: 82.8, elbow: 27.4, wrist: 63.8, hip: 88.7, knee: 108.9, ankle: 0.2, far: { shoulder: 53.5, elbow: 68.1, wrist: 40.3, hip: 94.6, knee: 107.1, ankle: 21.5 } }), move: 0.26 },
      { pose: pose({ torso: 84, neck: -14, shift: 10, shoulder: 74.8, elbow: 33.5, wrist: 65.7, hip: 87.9, knee: 101.3, ankle: 22.4 }), hold: 0.05, move: 0.26 },
      { pose: pose({ torso: 84, neck: -14, shift: 5, shoulder: 53.5, elbow: 68.1, wrist: 40.3, hip: 94.6, knee: 107.1, ankle: 21.5, far: { shoulder: 82.8, elbow: 27.4, wrist: 63.8, hip: 88.7, knee: 108.9, ankle: 0.2 } }), move: 0.26 },
      { pose: pose({ torso: 84, neck: -14, shoulder: 63.5, elbow: 35.1, wrist: 75.4, hip: 101.5, knee: 112.3, ankle: 19.8, far: { shoulder: 94.4, elbow: 13.3, wrist: 66.3, hip: 74.9, knee: 87.7, ankle: 21.8 } }), move: 0.26 },
      { pose: pose({ torso: 84, neck: -14, shift: -5, shoulder: 68.4, elbow: 35.8, wrist: 69.8, hip: 102.7, knee: 119.9, ankle: -2.8, far: { shoulder: 67.6, elbow: 63.3, wrist: 31.1, hip: 81.4, knee: 94.9, ankle: 22.5 } }), move: 0.26 },
    ],
  },
  // Çaprazdan: kollar yana açık, eller öne doğru daireler çizer.
  'kol-cevirme': {
    view: 'quarter', ground: true, hand: 'fist', peak: 0,
    root: { part: 'hip', at: POST_HIP },
    frames: [
      { pose: pose({ torso: 1, shoulder: 116 }), move: 0.4 },
      { pose: pose({ torso: 1, shoulder: 90, flare: 27 }), move: 0.4 },
      { pose: pose({ torso: 1, shoulder: 64 }), move: 0.4 },
      { pose: pose({ torso: 1, shoulder: 90, flare: -25 }), move: 0.4 },
    ],
  },
  // Emekleme duruşu: avuçlar yerde sabit, omuzlar ellerin önüne ve arkasına kayar.
  'bilek-isinmasi': {
    view: 'side', ground: true, lying: true, hand: 'flat', peak: 2,
    root: { part: 'knee', at: { x: 0, y: -5.9 } },
    contacts: [{ part: 'hand', at: 0 }, { part: 'farHand', at: 0 }, { part: 'ankle', at: 0 }, { part: 'farAnkle', at: 0 }],
    frames: [
      { pose: pose({ torso: 76.9, neck: -10, shoulder: 82.9, elbow: 13.6, wrist: 70.4, hip: 93.8, knee: 110.4, ankle: -50.5 }), hold: 0.08, move: 0.6 },
      { pose: pose({ torso: 78.1, neck: -10, shoulder: 68.8, elbow: 19.2, wrist: 80, hip: 79, knee: 94.4, ankle: -50.5 }), move: 0.6 },
      { pose: pose({ torso: 79, neck: -10, shoulder: 54.7, elbow: 27.3, wrist: 87.1, hip: 65.9, knee: 80.3, ankle: -50.6 }), hold: 0.12, move: 0.6 },
      { pose: pose({ torso: 78.1, neck: -10, shoulder: 69.6, elbow: 19.2, wrist: 79.2, hip: 80, knee: 95.4, ankle: -50.5 }), move: 0.62 },
    ],
  },
  // --- 6. grup ---
  // Eller ve dizler yerde: sırt sırayla yukarı kamburlaşır, aşağı çukurlaşır; baş omurgayı izler.
  'kedi-deve': {
    view: 'side', ground: true, lying: true, hand: 'flat', peak: 0,
    root: { part: 'knee', at: { x: 0, y: -5.9 } },
    contacts: [{ part: 'hand', at: 0 }, { part: 'farHand', at: 0 }, { part: 'ankle', at: 0 }, { part: 'farAnkle', at: 0 }],
    frames: [
      { pose: pose({ torso: 51, spine: 54, neck: 24, shoulder: 97.7, elbow: 21.6, wrist: 75.7, hip: 51, knee: 90, ankle: -60 }), hold: 0.15, move: 0.8 },
      { pose: pose({ torso: 73, spine: 10, neck: -2, shoulder: 75.6, elbow: 18.1, wrist: 79.3, hip: 73, knee: 90, ankle: -60 }), move: 0.8 },
      { pose: pose({ torso: 95, spine: -34, neck: -22, shoulder: 53.6, elbow: 19.6, wrist: 77.8, hip: 95, knee: 90, ankle: -60 }), hold: 0.15, move: 0.8 },
      { pose: pose({ torso: 73, spine: 10, neck: -2, shoulder: 75.6, elbow: 18.1, wrist: 79.3, hip: 73, knee: 90, ankle: -60 }), move: 0.8 },
    ],
  },
  // Arka diz ve ön ayak yerde: kalça yavaşça öne kayar, gövde dik kalır.
  'kalca-acma': {
    view: 'side', ground: true, lying: true, hand: 'relaxed', peak: 2,
    root: { part: 'knee', at: { x: 0, y: -5.9 } },
    contacts: [{ part: 'ankle', at: 0 }, { part: 'farBall', at: 0 }],
    frames: [
      { pose: pose({ torso: 6, spine: 3, neck: -2, shoulder: 4.7, elbow: 62.5, wrist: 36.9, hip: 6, knee: 90, ankle: -50, far: { hip: 93.9, knee: 67.4, ankle: -20.5 } }), hold: 0.12, move: 0.75 },
      { pose: pose({ torso: 4, neck: -2, shoulder: 2.6, elbow: 66.7, wrist: 29.8, hip: -10.5, knee: 75.5, ankle: -50, far: { hip: 97, knee: 87.6, ankle: -5.4 } }), move: 0.75 },
      { pose: pose({ torso: 2, spine: -5, neck: -2, shoulder: 0.2, elbow: 69.1, wrist: 22.8, hip: -28, knee: 60, ankle: -50, far: { hip: 100.5, knee: 107.2, ankle: 8.7 } }), hold: 0.15, move: 0.8 },
      { pose: pose({ torso: 4, neck: -2, shoulder: 2.6, elbow: 66.7, wrist: 29.8, hip: -10.5, knee: 75.5, ankle: -50, far: { hip: 97, knee: 87.6, ankle: -5.4 } }), move: 0.85 },
    ],
  },
  // Oturarak öne uzanma: bacaklar düz, gövde kalçadan eğilir, eller ayak bileğine kayar.
  'hamstring-esnetme': {
    view: 'side', ground: true, lying: true, hand: 'relaxed', peak: 2,
    root: { part: 'hip', at: { x: 0, y: -11 } },
    frames: [
      { pose: pose({ torso: 6, spine: 6, neck: -2, shoulder: 41.1, elbow: 31.7, wrist: 34.2, hip: 93, ankle: -8 }), hold: 0.12, move: 0.8 },
      { pose: pose({ torso: 24, spine: 18, neck: 2, shoulder: 74, elbow: 42.3, wrist: 20.7, hip: 111, ankle: -8 }), move: 0.75 },
      { pose: pose({ torso: 42, spine: 30, neck: 8, shoulder: 113, elbow: 54.8, wrist: -0.8, hip: 129, ankle: -8 }), hold: 0.15, move: 0.85 },
      { pose: pose({ torso: 24, spine: 18, neck: 2, shoulder: 74, elbow: 42.3, wrist: 20.7, hip: 111, ankle: -8 }), move: 0.9 },
    ],
  },
  // Eller arkada kenetli: kollar geriye ve yukarı kalkar, göğüs açılır.
  'gogus-omuz-esnetme': {
    view: 'side', ground: true, hand: 'fist', peak: 2,
    root: { part: 'ball', at: { x: 13, y: 0 } },
    contacts: [{ part: 'farBall', at: 0 }],
    frames: [
      { pose: pose({ torso: 1, spine: 2, shoulder: -19, elbow: 14, hip: 1 }), hold: 0.12, move: 0.65 },
      { pose: pose({ torso: 1, spine: -4, neck: -2, shoulder: -40, elbow: 8, hip: 1 }), move: 0.65 },
      { pose: pose({ torso: 2, spine: -10, neck: -4, shoulder: -62, elbow: 3, hip: 2 }), hold: 0.15, move: 0.75 },
      { pose: pose({ torso: 1, spine: -4, neck: -2, shoulder: -40, elbow: 8, hip: 1 }), move: 0.8 },
    ],
  },
} satisfies Record<string, Motion>

export type MotionId = keyof typeof MOTIONS
