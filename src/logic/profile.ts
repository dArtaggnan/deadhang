import type { Day } from './day'
import type { SetLog } from './session'

/** Kişinin sabit bilgileri. Değişen değerler (kilo, en fazla tekrar) `measurements` içinde gün gün durur. */
export interface Profile {
  id: 'me'
  /** `ageFrom` günündeki yaş; bugünkü yaş `ageOn` ile bulunur */
  age: number
  ageFrom: Day
  /** Santimetre */
  height: number
  equipment: ('bar' | 'parallel')[]
  /** Haftada kaç gün antrenman */
  days: number
}

export const METRICS = [
  { id: 'weight', name: 'Kilo', unit: 'kg', min: 25, max: 300 },
  { id: 'sinav', name: 'Şınav', unit: 'tekrar', min: 0, max: 500 },
  { id: 'barfiks', name: 'Barfiks', unit: 'tekrar', min: 0, max: 200 },
  { id: 'squat', name: 'Squat', unit: 'tekrar', min: 0, max: 1000 },
  { id: 'plank', name: 'Plank', unit: 'saniye', min: 0, max: 3600 },
] as const
export type Metric = (typeof METRICS)[number]
export type MetricId = Metric['id']

/** Bir günün ölçümü; aynı gün yeniden girilirse öncekinin yerine geçer. */
export interface Measurement {
  /** `gün:ölçü` */
  id: string
  day: Day
  metric: MetricId
  value: number
}

export interface Point { day: Day; value: number; from: 'test' | 'workout' }

export const ageOn = (p: Pick<Profile, 'age' | 'ageFrom'>, day: Day) => {
  const years = Number(day.slice(0, 4)) - Number(p.ageFrom.slice(0, 4))
  return p.age + Math.max(0, day.slice(5) < p.ageFrom.slice(5) ? years - 1 : years)
}

/**
 * Bir ölçünün zaman içindeki değerleri. Girilen ölçümlere, antrenmanda son değeri geçen setler de eklenir;
 * geçmeyen setler eklenmez, çünkü antrenman seti en fazla tekrarı göstermez.
 */
export function pointsOf(metric: MetricId, measurements: Measurement[], sets: SetLog[]): Point[] {
  const tests = new Map(measurements.filter((m) => m.metric === metric).map((m) => [m.day, m.value]))
  const best = new Map<Day, number>()
  if (metric !== 'weight') {
    for (const s of sets) if (s.exerciseId === metric) best.set(s.day, Math.max(best.get(s.day) ?? 0, s.amount))
  }
  const points: Point[] = []
  for (const day of [...new Set([...tests.keys(), ...best.keys()])].sort()) {
    const [test, set] = [tests.get(day), best.get(day) ?? 0]
    const last = points.at(-1)
    if (test !== undefined && test >= set) points.push({ day, value: test, from: 'test' })
    else if (set > 0 && (test !== undefined || (last && set > last.value))) points.push({ day, value: set, from: 'workout' })
  }
  return points
}

/** Her ölçünün son değeri; hiç girilmediyse alan yoktur. */
export function latestOf(measurements: Measurement[], sets: SetLog[]): Partial<Record<MetricId, number>> {
  return Object.fromEntries(METRICS.flatMap(({ id }) => {
    const last = pointsOf(id, measurements, sets).at(-1)
    return last ? [[id, last.value]] : []
  }))
}
