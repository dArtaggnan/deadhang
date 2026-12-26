import type { Block, Item, Workout } from '../logic/workout'

/**
 * Hazır programlar. Şimdilik ilk 6 hareketle kurulu; 4. aşamada yeni hareketlerle tamamlanacak.
 * `days` anahtarı haftanın günüdür (0 = Pazartesi). `days` yoksa tek antrenmandır, günü kullanıcı seçer.
 */
export interface Template {
  id: string
  name: string
  description: string
  workouts: Workout[]
  /** gün -> workouts sırası */
  days?: Record<number, number>
}

const it = (exerciseId: string, target: number): Item => ({ exerciseId, target })
const single = (exerciseId: string, sets: number, target: number, rest: number): Block => ({
  id: exerciseId, kind: 'single', sets, rest, transition: 15, items: [it(exerciseId, target)],
})
const group = (kind: 'superset' | 'circuit', sets: number, rest: number, transition: number, items: Item[]): Block => ({
  id: items.map((i) => i.exerciseId).join('+'), kind, sets, rest, transition, items,
})

export const TEMPLATES: Template[] = [
  {
    id: 'tum-vucut', name: 'Tüm vücut, başlangıç', description: 'Haftada 3 gün. Barfiks barı gerekir.',
    workouts: [
      {
        name: 'Tüm vücut A', warmup: 180,
        blocks: [single('squat', 3, 10, 60), single('sinav', 3, 8, 75), single('barfiks', 3, 3, 90), single('plank', 3, 20, 45)],
      },
      {
        name: 'Tüm vücut B', warmup: 180,
        blocks: [single('lunge', 3, 10, 60), single('barfiks', 3, 3, 90), single('sinav', 3, 8, 75), single('leg-raise', 3, 8, 45)],
      },
    ],
    days: { 0: 0, 2: 1, 4: 0 },
  },
  {
    id: 'ust-alt', name: 'Üst / alt vücut', description: 'Haftada 4 gün. Barfiks barı gerekir.',
    workouts: [
      {
        name: 'Üst vücut', warmup: 180,
        blocks: [single('barfiks', 4, 5, 120), single('sinav', 4, 12, 75), single('plank', 3, 30, 45)],
      },
      {
        name: 'Alt vücut', warmup: 180,
        blocks: [single('squat', 4, 15, 75), single('lunge', 3, 12, 75), group('superset', 3, 60, 15, [it('leg-raise', 10), it('plank', 30)])],
      },
    ],
    days: { 0: 0, 1: 1, 3: 0, 4: 1 },
  },
  {
    id: 'ekipmansiz', name: 'Ekipmansız', description: 'Haftada 3 gün. Yalnızca zemin yeter.',
    workouts: [
      {
        name: 'Ekipmansız', warmup: 180,
        blocks: [
          single('squat', 3, 15, 60), single('sinav', 3, 10, 75), single('lunge', 3, 12, 60),
          group('superset', 3, 60, 15, [it('leg-raise', 10), it('plank', 30)]),
        ],
      },
    ],
    days: { 0: 0, 2: 0, 4: 0 },
  },
  {
    id: 'kisa', name: '10 dakikalık kısa antrenman', description: 'Tek antrenman, 3 turluk devre. Gününü sen seçersin.',
    workouts: [
      {
        name: '10 dakika', warmup: 60,
        blocks: [group('circuit', 3, 45, 10, [it('squat', 12), it('sinav', 8), it('lunge', 8), it('plank', 20)])],
      },
    ],
  },
]
