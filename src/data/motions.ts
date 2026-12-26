/**
 * Hareketlerin anahtar pozları: yalnızca eklem açıları ve sabit temas noktaları.
 * Açıların anlamı src/skeleton/rig.ts başında, hesaplama yardımcısı scripts/solve-pose.mjs.
 */
import type { Motion } from '../skeleton/motion'
import { pose } from '../skeleton/rig'

const squatArms = { shoulder: 132, elbow: 0, wrist: 0 }

export const MOTIONS = {
  sinav: {
    view: 'side', ground: true, hand: 'flat', peak: 1,
    root: { part: 'ball', at: { x: 0, y: 0 } },
    contacts: [{ part: 'hand', at: 0 }, { part: 'farBall', at: 0 }, { part: 'farHand', at: 0 }],
    frames: [
      { pose: pose({ torso: 70.7, neck: -12, shoulder: 61.4, elbow: 17.9, wrist: 81.4, ankle: 2.7 }), hold: 0.3, move: 1.3 },
      { pose: pose({ torso: 85.4, neck: -12, shoulder: 6, elbow: 131.8, wrist: 37.6, ankle: 17.4 }), hold: 0.25, move: 1 },
    ],
  },
  barfiks: {
    view: 'back', bar: -4, hand: 'fist', peak: 1,
    root: { part: 'hands', at: { x: 0, y: 0 } },
    contacts: [{ part: 'hand', at: 0 }, { part: 'farHand', at: 0 }],
    frames: [
      { pose: pose({ clavicle: 22, shoulder: 149.5, elbow: 16.2, wrist: 14.3, hip: 1 }), hold: 0.4, move: 1.2 },
      { pose: pose({ clavicle: -2, shoulder: 68.6, elbow: 127.4, wrist: -15.9, hip: 1 }), hold: 0.35, move: 1.6 },
    ],
  },
  squat: {
    view: 'side', ground: true, hand: 'relaxed', peak: 1,
    root: { part: 'ball', at: { x: 13, y: 0 } },
    contacts: [{ part: 'farBall', at: 0 }],
    frames: [
      { pose: pose({ shoulder: 8, elbow: 12 }), hold: 0.35, move: 1.4 },
      { pose: pose({ torso: 40, neck: -22, hip: 130, knee: 122, ankle: 32, ...squatArms }), hold: 0.25, move: 1.1 },
    ],
  },
  plank: {
    view: 'side', ground: true, hand: 'fist', peak: 0, still: true,
    root: { part: 'ball', at: { x: 0, y: 0 } },
    contacts: [{ part: 'farBall', at: 0 }],
    frames: [{ pose: pose({ torso: 81.9, neck: -14, shoulder: 81.9, elbow: 90, ankle: 15.9 }), move: 0 }],
  },
  lunge: {
    view: 'side', ground: true, hand: 'relaxed', peak: 3,
    root: { part: 'farBall', at: { x: 17, y: -2 } },
    contacts: [{ part: 'ball', at: 2, during: [2, 3] }],
    frames: [
      { pose: pose({ shoulder: 5, elbow: 14, hip: 2.7, knee: 5.5, ankle: 2.8 }), hold: 0.4, move: 0.45 },
      { pose: pose({ torso: 2, shoulder: -6, elbow: 22, hip: 53.2, knee: 54.3, ankle: -0.9, far: { shoulder: 16, elbow: 24, hip: 8.3, knee: 42.7, ankle: 8.4 } }), move: 0.45 },
      { pose: pose({ torso: 4, shoulder: -10, elbow: 28, hip: 58.8, knee: 35.7, ankle: -19.1, far: { shoulder: 22, elbow: 30, hip: 1.7, knee: 67.5, ankle: 15.8 } }), move: 0.7 },
      { pose: pose({ torso: 5, shoulder: -12, elbow: 34, hip: 93.7, knee: 88.7, far: { shoulder: 26, elbow: 36, hip: 0.6, knee: 95.1, ankle: 36.5 } }), hold: 0.25, move: 0.6 },
      { pose: pose({ torso: 4, shoulder: -10, elbow: 28, hip: 58.8, knee: 35.7, ankle: -19.1, far: { shoulder: 22, elbow: 30, hip: 1.7, knee: 67.5, ankle: 15.8 } }), move: 0.45 },
      { pose: pose({ torso: 2, shoulder: -6, elbow: 22, hip: 53.2, knee: 54.3, ankle: -0.9, far: { shoulder: 16, elbow: 24, hip: 8.3, knee: 42.7, ankle: 8.4 } }), move: 0.45 },
    ],
  },
  'leg-raise': {
    view: 'side', ground: true, hand: 'flat', peak: 1,
    root: { part: 'hip', at: { x: 0, y: -12.6 } },
    frames: [
      { pose: pose({ torso: -90, neck: 8, shoulder: -7, elbow: 7, wrist: 4, hip: 5, knee: 4, ankle: -30 }), hold: 0.25, move: 1.3 },
      { pose: pose({ torso: -90, neck: 8, shoulder: -7, elbow: 7, wrist: 4, hip: 88, knee: 6, ankle: -30 }), hold: 0.25, move: 1.6 },
    ],
  },
} satisfies Record<string, Motion>

export type MotionId = keyof typeof MOTIONS
