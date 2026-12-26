/**
 * Hareketlerin anahtar pozları: yalnızca eklem açıları ve sabit temas noktaları.
 * Açıların anlamı src/skeleton/rig.ts başında, hesaplama yardımcısı scripts/solve-pose.mjs.
 * Ara pozlarda figür durmaz, hızını koruyarak geçer; `hold` yalnızca dönüş noktalarında ve kısa verilir.
 */
import type { Motion } from '../skeleton/motion'
import { pose } from '../skeleton/rig'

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
    view: 'back', bar: -4, hand: 'fist', peak: 3,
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
      { pose: pose({ torso: -89, spine: -1, neck: 8, shoulder: -7, elbow: 7, wrist: 4, hip: 6, knee: 5, ankle: -34 }), hold: 0.08, move: 0.5 },
      { pose: pose({ torso: -91, spine: 1, neck: 9, shoulder: -7, elbow: 7, wrist: 4, hip: 46, knee: 11, ankle: -30 }), move: 0.5 },
      { pose: pose({ torso: -96, spine: 6, neck: 10, shoulder: -7, elbow: 7, wrist: 4, hip: 82, knee: 5, ankle: -26 }), hold: 0.1, move: 0.75 },
      { pose: pose({ torso: -91, spine: 1, neck: 9, shoulder: -7, elbow: 7, wrist: 4, hip: 45, knee: 4, ankle: -30 }), move: 0.85 },
    ],
  },
} satisfies Record<string, Motion>

export type MotionId = keyof typeof MOTIONS
