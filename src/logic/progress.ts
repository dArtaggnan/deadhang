import { exerciseById } from '../data/exercises'
import type { Day } from './day'
import { isCalm } from './planner'
import type { Profile } from './profile'
import { logId, stepsOf, type Session, type SetLog } from './session'
import { isTimed, workoutOn, type Item, type PlanDay, type Workout } from './workout'

/** Kaç antrenman üst üste tamamlanınca önerilir */
const TIMES = 2
/** Bu hedefe gelince artırmak yerine zor alternatif öne geçer */
const ceiling = (id: string) => (isTimed(id) ? 60 : ['push', 'pull'].includes(exerciseById(id)!.category) ? 15 : 20)
/** Zorluk bundan fazla birden artmaz (ör. glute bridge'den nordic curl'e geçilmez) */
const MAX_GAP = 2
/** Program düzenleyicideki üst sınırlar */
const limit = (id: string) => (isTimed(id) ? 600 : 100)

export interface Suggestion {
  /** `hareket:hedef` */
  id: string
  exerciseId: string
  /** Programdaki şimdiki hedef */
  target: number
  /** Bu hedefin bulunduğu günler */
  weekdays: number[]
  /** Öne çıkan seçenek ilk sıradadır */
  options: Item[]
  /** "Şimdi değil" bu oturuma yazılır */
  sessionId: string
}

export interface ProgressData {
  plan: PlanDay[]
  sessions: Session[]
  sets: SetLog[]
  profile: Profile | null
  weight: number | undefined
}

/** Oturumda hareketin en düşük hedefi ve bütün setlerinin tamamlanıp tamamlanmadığı; hareket yoksa null. */
function resultOf(s: Session, exerciseId: string, amounts: Map<string, number>) {
  let [target, full] = [Infinity, true]
  stepsOf(s).forEach((step, i) => {
    if (step.type !== 'set' || step.exerciseId !== exerciseId) return
    target = Math.min(target, step.target)
    if ((amounts.get(logId(s, i)) ?? 0) < step.target) full = false
  })
  return target === Infinity ? null : { target, full }
}

const step = (id: string, target: number) => (isTimed(id) ? 5 : target < 10 ? 1 : 2)

/** Zor hareketin ilk hedefi: bilinçli olarak düşük; kullanıcı programda değiştirebilir. */
function startOf(from: string, to: string, target: number): number {
  if (isTimed(to)) return isTimed(from) ? Math.min(30, Math.max(10, Math.round(target / 10) * 5)) : 10
  if (isTimed(from)) return 6
  const gap = exerciseById(to)!.difficulty - exerciseById(from)!.difficulty
  return Math.min(10, Math.max(3, Math.round(target / (gap > 1 ? 3 : 2))))
}

/**
 * Programdaki bir hareketin bütün setleri üst üste iki antrenmanda tamamlandıysa küçük bir artış,
 * hedef yeterince büyüdüyse zor alternatif önerir. Araya eksik kalan veya "zor" denen antrenman girerse öneri çıkmaz.
 * Hiçbir şeyi kendisi değiştirmez.
 */
export function suggestionsFor({ plan, sessions, sets, profile, weight }: ProgressData, today: Day): Suggestion[] {
  const amounts = new Map(sets.map((l) => [l.id, l.amount]))
  const newest = sessions.filter((s) => s.status === 'done').sort((a, b) => b.startedAt - a.startedAt)
  const week = [0, 1, 2, 3, 4, 5, 6].map((d) => workoutOn(plan, d, today))
  const found = new Map<string, Suggestion>()

  week.forEach((w, weekday) => {
    for (const { exerciseId, target } of w?.blocks.flatMap((b) => b.items) ?? []) {
      const id = `${exerciseId}:${target}`
      const known = found.get(id)
      if (known) {
        if (!known.weekdays.includes(weekday)) known.weekdays.push(weekday)
        continue
      }
      if (exerciseById(exerciseId)?.category === 'mobility') continue
      const last = ready(exerciseId, target)
      if (last && !last.declined?.includes(id)) found.set(id, { id, exerciseId, target, weekdays: [weekday], options: [], sessionId: last.id })
    }
  })

  /** Koşul sağlandıysa hareketin geçtiği son oturum */
  function ready(exerciseId: string, target: number): Session | null {
    let [count, last] = [0, null as Session | null]
    for (const s of newest) {
      const result = resultOf(s, exerciseId, amounts)
      if (!result) continue
      last ??= s
      if (!result.full || s.rating === 'hard') return null
      if (result.target >= target && ++count === TIMES) return last
    }
    return null
  }

  const calm = !!profile && isCalm({ age: profile.age, height: profile.height, weight })
  function harderThan(exerciseId: string, weekdays: number[]) {
    const from = exerciseById(exerciseId)!
    const taken = new Set(weekdays.flatMap((d) => week[d]!.blocks.flatMap((b) => b.items.map((i) => i.exerciseId))))
    for (let next = exerciseById(from.harder ?? ''); next; next = exerciseById(next.harder ?? '')) {
      if (next.difficulty > from.difficulty + MAX_GAP) return null
      const has = next.equipment === 'none' || next.equipment === from.equipment || profile?.equipment.includes(next.equipment)
      if (has && !(calm && next.motion.jump) && !taken.has(next.id)) return next.id
    }
    return null
  }

  return [...found.values()].flatMap((s) => {
    const more = s.target + step(s.exerciseId, s.target)
    const options: Item[] = more <= limit(s.exerciseId) ? [{ exerciseId: s.exerciseId, target: more }] : []
    const harder = s.target >= ceiling(s.exerciseId) ? harderThan(s.exerciseId, s.weekdays) : null
    if (harder) options.unshift({ exerciseId: harder, target: startOf(s.exerciseId, harder, s.target) })
    return options.length ? [{ ...s, options }] : []
  })
}

/** Onaylanan seçeneği antrenmana uygular; set, dinlenme ve sıra aynı kalır. */
export const applyTo = (w: Workout, { exerciseId, target }: Suggestion, choice: Item): Workout => ({
  ...w,
  blocks: w.blocks.map((b) => ({
    ...b, items: b.items.map((i) => (i.exerciseId === exerciseId && i.target === target ? { ...choice } : i)),
  })),
})
