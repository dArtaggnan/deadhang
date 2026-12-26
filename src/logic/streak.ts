import { addDays, weekdayOf, type Day } from './day'
import { progressOn, type Entry, type Goal, type GoalVersion } from './goals'
import type { Session, SetLog } from './session'
import { workoutOn, type PlanDay } from './workout'

/**
 * done: en az bir hedef veya antrenman tamamlandı.
 * rest: programda dinlenme günü ya da o güne planlı hiçbir şey yok; seriyi ne uzatır ne bozar.
 * open: planlı bir şey vardı, tamamlanan yok.
 */
export type DayMark = 'done' | 'rest' | 'open'

export interface HistoryData {
  goals: Goal[]
  versions: GoalVersion[]
  entries: Entry[]
  sets: SetLog[]
  plan: PlanDay[]
  sessions: Session[]
}

function groupByDay<T extends { day: Day }>(rows: T[]) {
  const map = new Map<Day, T[]>()
  for (const r of rows) {
    const list = map.get(r.day)
    if (list) list.push(r)
    else map.set(r.day, [r])
  }
  return map
}

/** Gün gün durum okuyucu; kayıtları bir kez gruplar, yıllar sonra da hızlı kalır. */
export function historyOf({ goals, versions, entries, sets, plan, sessions }: HistoryData) {
  const [entriesBy, setsBy] = [groupByDay(entries), groupByDay(sets)]
  const trained = new Set(sessions.filter((s) => s.status === 'done').map((s) => s.day))
  const first = [...versions.map((v) => v.from), ...plan.map((p) => p.from), ...entriesBy.keys(), ...trained]
    .reduce<Day | null>((min, d) => (min === null || d < min ? d : min), null)

  const goalsOn = (day: Day) => progressOn(goals, versions, entriesBy.get(day) ?? [], setsBy.get(day) ?? [], day)
  const hasWorkout = (weekday: number, day: Day) => !!workoutOn(plan, weekday, day)?.blocks.length

  function markOf(day: Day): DayMark {
    if (trained.has(day)) return 'done'
    const list = goalsOn(day)
    if (list.some((p) => p.done)) return 'done'
    const workout = hasWorkout(weekdayOf(day), day)
    const restDay = !workout && [0, 1, 2, 3, 4, 5, 6].some((d) => hasWorkout(d, day))
    return restDay || (!workout && list.length === 0) ? 'rest' : 'open'
  }

  /** Üst üste tamamlanan gün sayısı. Bugün henüz bitmediği için seriyi bozmaz. */
  function streak(today: Day): number {
    if (first === null) return 0
    let count = 0
    for (let day = today; day >= first; day = addDays(day, -1)) {
      const mark = markOf(day)
      if (mark === 'done') count++
      else if (mark === 'open' && day !== today) break
    }
    return count
  }

  /** Şimdiye kadarki en uzun seri; bugünkü de sayılır. */
  function longest(today: Day): number {
    let [best, count] = [0, 0]
    for (let day = first ?? addDays(today, 1); day <= today; day = addDays(day, 1)) {
      const mark = markOf(day)
      if (mark === 'done') best = Math.max(best, ++count)
      else if (mark === 'open' && day !== today) count = 0
    }
    return best
  }

  /** O gün planlı antrenman var mı, bir antrenman bitirildi mi */
  const workoutOnDay = (day: Day) => ({ planned: hasWorkout(weekdayOf(day), day), done: trained.has(day) })

  return { first, markOf, streak, longest, goalsOn, workoutOnDay }
}
