import { exerciseById } from '../data/exercises'
import type { Day } from './day'

/** single: tek hareket. superset: hareketler ara vermeden. circuit: hareketler arasında kısa geçiş. */
export type BlockKind = 'single' | 'superset' | 'circuit'

export interface Item {
  exerciseId: string
  /** Tekrar veya saniye; hangisi olduğunu hareketin ölçüsü belirler */
  target: number
}

export interface Block {
  id: string
  kind: BlockKind
  /** Set sayısı; süper set ve devrede tur sayısı */
  sets: number
  /** Setler veya turlar arası dinlenme, saniye. Bloktan sonraki bloğa geçerken de uygulanır. */
  rest: number
  /** Devrede hareketler arası geçiş, saniye */
  transition: number
  items: Item[]
}

export interface Workout {
  name: string
  /** Isınma süresi, saniye; 0 ise ısınma adımı yok */
  warmup: number
  blocks: Block[]
}

/** Haftanın bir gününün planı, yürürlüğe girdiği günle birlikte. workout null ise dinlenme. */
export interface PlanDay {
  id: string
  /** 0 = Pazartesi ... 6 = Pazar */
  weekday: number
  from: Day
  workout: Workout | null
}

export interface SetStep {
  type: 'set'
  exerciseId: string
  target: number
  timed: boolean
  round: number
  rounds: number
  kind: BlockKind
}
export type Step = SetStep | { type: 'warmup' | 'rest'; seconds: number }

export const isTimed = (exerciseId: string) => exerciseById(exerciseId)?.measure === 'seconds'
export const unitOf = (exerciseId: string) => (isTimed(exerciseId) ? 'saniye' : 'tekrar')

/** Antrenmanı sırayla oynatılacak adımlara açar. Son setten sonra dinlenme yoktur. */
export function buildSteps(w: Workout): Step[] {
  const steps: Step[] = []
  if (w.warmup > 0) steps.push({ type: 'warmup', seconds: w.warmup })
  for (const b of w.blocks) {
    for (let round = 1; round <= b.sets; round++) {
      b.items.forEach((item, i) => {
        steps.push({
          type: 'set', exerciseId: item.exerciseId, target: item.target, timed: isTimed(item.exerciseId),
          round, rounds: b.sets, kind: b.kind,
        })
        const seconds = i === b.items.length - 1 ? b.rest : b.kind === 'circuit' ? b.transition : 0
        if (seconds > 0) steps.push({ type: 'rest', seconds })
      })
    }
  }
  if (steps.at(-1)?.type === 'rest') steps.pop()
  return steps
}

/** Bir tekrar yaklaşık 3 sn; yerleşme payı set başına 5 sn; süreli harekette 3 sn hazırlık. */
const REP_SECONDS = 3
const SETUP_SECONDS = 5
const PREP_SECONDS = 3

export const estimateSeconds = (w: Workout) =>
  buildSteps(w).reduce((sum, s) => {
    if (s.type !== 'set') return sum + s.seconds
    return sum + SETUP_SECONDS + (s.timed ? PREP_SECONDS + s.target : s.target * REP_SECONDS)
  }, 0)

export const exerciseCount = (w: Workout) => new Set(w.blocks.flatMap((b) => b.items.map((i) => i.exerciseId))).size

/** O gün, haftanın o gününde geçerli antrenman; dinlenme veya plan yoksa null. */
export function workoutOn(plan: PlanDay[], weekday: number, day: Day): Workout | null {
  let found: PlanDay | undefined
  for (const p of plan) if (p.weekday === weekday && p.from <= day && (!found || p.from > found.from)) found = p
  return found?.workout ?? null
}

export const newBlock = (exerciseId: string): Block => ({
  id: crypto.randomUUID(), kind: 'single', sets: 3, rest: 60, transition: 15,
  items: [newItem(exerciseId)],
})
export const newItem = (exerciseId: string): Item => ({ exerciseId, target: isTimed(exerciseId) ? 30 : 10 })

/** Bağımsız kopya: birini düzenlemek diğerini değiştirmez. */
export const copyWorkout = (w: Workout): Workout => ({
  ...w, blocks: w.blocks.map((b) => ({ ...b, id: crypto.randomUUID(), items: b.items.map((i) => ({ ...i })) })),
})

export const formatMinutes = (seconds: number) => `yaklaşık ${Math.max(1, Math.round(seconds / 60))} dk`
export const formatClock = (seconds: number) => `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`
/** 45 -> "45 sn", 60 -> "1 dk", 90 -> "1:30 dk" */
export const formatRest = (seconds: number) =>
  seconds < 60 ? `${seconds} sn` : seconds % 60 === 0 ? `${seconds / 60} dk` : `${formatClock(seconds)} dk`
