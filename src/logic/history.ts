import { addDays, weekdayOf, type Day } from './day'
import type { Point } from './profile'
import type { SetLog } from './session'
import type { historyOf } from './streak'

type History = ReturnType<typeof historyOf>

/** '2026-12' */
export type Month = string
export const monthOf = (day: Day): Month => day.slice(0, 7)
export function addMonths(month: Month, by: number): Month {
  const [y = 0, m = 1] = month.split('-').map(Number)
  const at = y * 12 + m - 1 + by
  return `${Math.floor(at / 12)}-${String((at % 12) + 1).padStart(2, '0')}`
}

/** Ayın günleri, pazartesiyle başlayan haftalar hâlinde; ay dışında kalan yerler null. */
export function monthGrid(month: Month): (Day | null)[][] {
  const cells: (Day | null)[] = Array(weekdayOf(`${month}-01`)).fill(null)
  for (let day = `${month}-01`; monthOf(day) === month; day = addDays(day, 1)) cells.push(day)
  while (cells.length % 7) cells.push(null)
  return Array.from({ length: cells.length / 7 }, (_, i) => cells.slice(i * 7, i * 7 + 7))
}

export interface Week {
  /** Haftanın pazartesisi */
  from: Day
  planned: number
  done: number
  /** 0-1; o hafta planlı bir şey yoksa null */
  rate: number | null
}

/**
 * Son haftaların tamamlama oranı: her günün her planlı hedefi ve her planlı antrenman bir iş sayılır.
 * Bugün henüz bitmediği için bugünün eksikleri orana girmez. Başka güne kayan antrenman o haftada yapılmış sayılır.
 */
export function weeklyRates(h: History, today: Day, count: number): Week[] {
  const monday = addDays(today, -weekdayOf(today))
  return Array.from({ length: count }, (_, i) => {
    const from = addDays(monday, (i - count + 1) * 7)
    let [planned, done, workouts, trained] = [0, 0, 0, 0]
    for (let d = 0; d < 7; d++) {
      const day = addDays(from, d)
      if (h.first === null || day < h.first || day > today) continue
      for (const g of h.goalsOn(day)) {
        if (g.done) done++
        if (g.done || day !== today) planned++
      }
      const w = h.workoutOnDay(day)
      if (w.planned && (w.done || day !== today)) workouts++
      if (w.done) trained++
    }
    planned += workouts
    done += Math.min(workouts, trained)
    return { from, planned, done, rate: planned ? done / planned : null }
  })
}

export interface MoveHistory {
  exerciseId: string
  /** Her antrenman gününün tek setteki en iyisi */
  points: Point[]
  /** En iyi değer ve ilk yapıldığı gün */
  record: Point
}

/** Antrenmanda yapılan hareketler; en son yapılan önce. */
export function movesHistory(sets: SetLog[]): MoveHistory[] {
  const best = new Map<string, Map<Day, number>>()
  for (const { exerciseId, day, amount } of sets) {
    if (amount <= 0) continue
    let days = best.get(exerciseId)
    if (!days) best.set(exerciseId, (days = new Map()))
    days.set(day, Math.max(days.get(day) ?? 0, amount))
  }
  return [...best].map(([exerciseId, days]) => {
    const points = [...days].map(([day, value]): Point => ({ day, value, from: 'workout' })).sort((a, b) => a.day.localeCompare(b.day))
    return { exerciseId, points, record: points.reduce((top, p) => (p.value > top.value ? p : top)) }
  }).sort((a, b) => b.points.at(-1)!.day.localeCompare(a.points.at(-1)!.day))
}

/** Bir oturumun setleri, hareket hareket: "Şınav 10, 10, 8" */
export function setsByMove(sets: SetLog[]): { exerciseId: string; amounts: number[] }[] {
  const moves = new Map<string, number[]>()
  for (const s of [...sets].sort((a, b) => a.step - b.step)) {
    if (s.amount > 0) moves.set(s.exerciseId, [...(moves.get(s.exerciseId) ?? []), s.amount])
  }
  return [...moves].map(([exerciseId, amounts]) => ({ exerciseId, amounts }))
}
