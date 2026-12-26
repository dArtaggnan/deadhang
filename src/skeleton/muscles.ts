/** Çizimde ayrı ayrı renklendirilebilen kas bölgeleri. */
export const MUSCLES = {
  chest: 'Göğüs',
  frontDelt: 'Ön omuz',
  rearDelt: 'Arka omuz',
  triceps: 'Arka kol',
  biceps: 'Pazı',
  forearm: 'Önkol',
  lats: 'Kanat',
  traps: 'Trapez',
  lowerBack: 'Bel',
  abs: 'Karın',
  obliques: 'Yan karın',
  hipFlexor: 'Kalça bükücü',
  glutes: 'Kalça',
  quads: 'Ön bacak',
  hamstrings: 'Arka bacak',
  calves: 'Baldır',
} as const
export type Muscle = keyof typeof MUSCLES
