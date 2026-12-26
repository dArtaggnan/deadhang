import { weekdayOf, type Day } from './day'
import { round2 } from './number'
import type { SetLog } from './session'

export type GoalKind = 'water' | 'steps' | 'walk' | 'calories' | 'sleep' | 'movement' | 'custom'

export interface Goal {
  id: string
  kind: GoalKind
  name: string
  unit: string
  /** Hızlı ekleme miktarları, en fazla 3 */
  quickAdds: number[]
  /** Antrenmandan bu hedefe sayılacak hareketler (yalnızca movement) */
  exerciseIds: string[]
  createdAt: number
  /** Bu günden itibaren görünmez; geçmiş korunur */
  archivedFrom: Day | null
}

/** Hedef sayısı ve günleri, yürürlüğe girdiği günle birlikte saklanır. */
export interface GoalVersion {
  id: string
  goalId: string
  from: Day
  target: number
  /** 0 = Pazartesi ... 6 = Pazar */
  weekdays: number[]
}

export interface Entry {
  id: string
  goalId: string
  day: Day
  amount: number
  at: number
}

export interface GoalProgress {
  goal: Goal
  target: number
  total: number
  /** Toplamın antrenman setlerinden gelen kısmı */
  fromWorkout: number
  /** 0-1 arası, çubuk için */
  ratio: number
  done: boolean
}

/** Verilen günde geçerli olan sürüm; hedef o gün henüz yoksa undefined. */
export function versionOn(versions: GoalVersion[], goalId: string, day: Day): GoalVersion | undefined {
  let found: GoalVersion | undefined
  for (const v of versions) {
    if (v.goalId === goalId && v.from <= day && (!found || v.from > found.from)) found = v
  }
  return found
}

export function sumFor(entries: Entry[], goalId: string, day: Day): number {
  let total = 0
  for (const e of entries) if (e.goalId === goalId && e.day === day) total += e.amount
  return round2(total)
}

/** Hedefe sayılan antrenman tekrarları. Kopyalanmaz, her seferinde set kayıtlarından okunur. */
export function workoutSum(goal: Goal, sets: SetLog[], day: Day): number {
  if (goal.kind !== 'movement') return 0
  let total = 0
  for (const s of sets) if (s.day === day && goal.exerciseIds.includes(s.exerciseId)) total += s.amount
  return total
}

/** O gün planlı hedefler ve ilerlemeleri, oluşturulma sırasıyla. */
export function progressOn(
  goals: Goal[],
  versions: GoalVersion[],
  entries: Entry[],
  sets: SetLog[],
  day: Day,
): GoalProgress[] {
  const weekday = weekdayOf(day)
  return goals
    .filter((g) => !g.archivedFrom || day < g.archivedFrom)
    .sort((a, b) => a.createdAt - b.createdAt)
    .flatMap((goal) => {
      const version = versionOn(versions, goal.id, day)
      if (!version || !version.weekdays.includes(weekday)) return []
      const fromWorkout = workoutSum(goal, sets, day)
      const total = round2(sumFor(entries, goal.id, day) + fromWorkout)
      return [
        {
          goal,
          target: version.target,
          total,
          fromWorkout,
          ratio: Math.min(1, total / version.target),
          done: total >= version.target,
        },
      ]
    })
}
