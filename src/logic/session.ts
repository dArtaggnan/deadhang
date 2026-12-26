import { toDay, type Day } from './day'
import { round2 } from './number'
import { buildSteps, isTimed, type Step, type Workout } from './workout'

/** Süreli harekette "Başlat"tan sonraki hazırlık */
export const PREP_MS = 3000
/** Uygulama saatlerce açık unutulursa toplam süre şişmesin: bir adım en çok bu kadar sayılır */
const STEP_CAP_MS = 10 * 60_000

export type Rating = 'easy' | 'right' | 'hard'

/**
 * Oturumun tüm durumu. Kalan süreler saklanmaz; hep zaman damgalarından hesaplanır, böylece ekran
 * kilitlense veya uygulama kapansa da sayaç şaşmaz.
 */
export interface Session {
  id: string
  status: 'active' | 'done'
  day: Day
  startedAt: number
  finishedAt: number | null
  rating: Rating | null
  /** Bu antrenmandan sonra "şimdi değil" denen öneriler (`Suggestion.id`); sonraki antrenmanda yeniden sorulabilir */
  declined?: string[]
  /** Başladığı andaki kopya; program sonradan değişse de oturum değişmez */
  workout: Workout
  step: number
  /** Şu anki adımın başladığı an */
  stepAt: number
  /** Süreli sette "Başlat"a basılan an */
  begunAt: number | null
  pausedAt: number | null
  /** Dinlenmeye eklenen süre, ms */
  extra: number
  /** Biten adımların toplam süresi, ms (duraklamalar hariç) */
  activeMs: number
}

/** Yapılan bir set. Hedefler tekrarları buradan okur; `entries` tablosuna kopyalanmaz. */
export interface SetLog {
  id: string
  sessionId: string
  day: Day
  exerciseId: string
  step: number
  target: number
  amount: number
  at: number
}

export interface Change { session: Session; logs: SetLog[] }

const cache = new WeakMap<Workout, Step[]>()
export function stepsOf(s: Session): Step[] {
  let steps = cache.get(s.workout)
  if (!steps) cache.set(s.workout, (steps = buildSteps(s.workout)))
  return steps
}
export const currentStep = (s: Session) => stepsOf(s)[s.step]
export const logId = (s: Session, step: number) => `${s.id}:${step}`

export const startSession = (id: string, workout: Workout, now: number): Session => ({
  id, status: 'active', day: toDay(new Date(now)), startedAt: now, finishedAt: null, rating: null, workout,
  step: 0, stepAt: now, begunAt: null, pausedAt: null, extra: 0, activeMs: 0,
})

const spent = (s: Session, at: number) => Math.min(Math.max(0, (s.pausedAt ?? at) - s.stepAt), STEP_CAP_MS)

function advance(s: Session, at: number): Session {
  const next: Session = {
    ...s, step: s.step + 1, stepAt: at, begunAt: null, pausedAt: null, extra: 0, activeMs: s.activeMs + spent(s, at),
  }
  return next.step >= stepsOf(s).length ? { ...next, status: 'done', finishedAt: at } : next
}

function logOf(s: Session, amount: number, at: number): SetLog {
  const step = currentStep(s)
  if (step?.type !== 'set') throw new Error('Bu adım bir set değil')
  return {
    id: logId(s, s.step), sessionId: s.id, day: toDay(new Date(at)), exerciseId: step.exerciseId,
    step: s.step, target: step.target, amount, at,
  }
}

/** Adımın kendiliğinden biteceği an; kullanıcıyı bekleyen setlerde null. */
export function deadline(s: Session): number | null {
  const step = currentStep(s)
  if (!step) return null
  if (step.type !== 'set') return s.stepAt + step.seconds * 1000 + s.extra
  return step.timed && s.begunAt !== null ? s.begunAt + PREP_MS + step.target * 1000 : null
}

export const remainingMs = (s: Session, now: number) => {
  const end = deadline(s)
  return end === null ? null : Math.max(0, end - (s.pausedAt ?? now))
}

/** Süresi dolan adımları, tam doldukları anda bitmiş sayarak ilerletir (arka planda geçen süre dahil). */
export function settle(session: Session, now: number): Change {
  let s = session
  const logs: SetLog[] = []
  while (s.status === 'active' && s.pausedAt === null) {
    const end = deadline(s)
    if (end === null || end > now) break
    const step = currentStep(s)!
    if (step.type === 'set') logs.push(logOf(s, step.target, end))
    s = advance(s, end)
  }
  return { session: s, logs }
}

/** Setin bittiğini kaydeder. Süreli set erken biterse tutulan saniye yazılır. */
export function finishSet(s: Session, now: number): Change {
  const step = currentStep(s)
  if (s.status !== 'active' || step?.type !== 'set') return { session: s, logs: [] }
  const held = s.begunAt === null ? 0 : Math.floor((now - s.begunAt - PREP_MS) / 1000)
  const amount = step.timed ? Math.min(step.target, Math.max(0, held)) : step.target
  return { session: advance(s, now), logs: [logOf(s, amount, now)] }
}

export const beginTimed = (s: Session, now: number): Session => {
  const step = currentStep(s)
  return step?.type === 'set' && step.timed && s.begunAt === null ? { ...s, begunAt: now } : s
}

/** Dinlenmeyi veya ısınmayı atlar. */
export const skip = (s: Session, now: number): Session => (currentStep(s)?.type === 'set' ? s : advance(s, now))

export const extendRest = (s: Session, seconds: number): Session =>
  currentStep(s)?.type === 'rest' ? { ...s, extra: s.extra + seconds * 1000 } : s

/** Süreli set yarıda bırakılırsa baştan başlatılır; ortasından sürdürmek anlamsız. */
export const pause = (s: Session, now: number): Session =>
  s.pausedAt === null ? { ...s, pausedAt: now, begunAt: null } : s

export const resume = (s: Session, now: number): Session =>
  s.pausedAt === null ? s : { ...s, stepAt: s.stepAt + (now - s.pausedAt), pausedAt: null }

export const endEarly = (s: Session, now: number): Session => ({
  ...s, status: 'done', finishedAt: now, activeMs: s.activeMs + spent(s, now), pausedAt: null, begunAt: null,
})

export interface Summary { sets: number; reps: number; seconds: number }
export function summarize(logs: SetLog[]): Summary {
  const done = logs.filter((l) => l.amount > 0)
  const total = (timed: boolean) => round2(done.filter((l) => isTimed(l.exerciseId) === timed).reduce((n, l) => n + l.amount, 0))
  return { sets: done.length, reps: total(false), seconds: total(true) }
}

export interface PersonalRecord { exerciseId: string; amount: number; before: number }
/** Tek sette önceki en iyiyi geçen hareketler. İlk kez yapılan hareket rekor sayılmaz. */
export function newRecords(logs: SetLog[], earlier: SetLog[]): PersonalRecord[] {
  const best = (list: SetLog[], id: string) => Math.max(0, ...list.filter((l) => l.exerciseId === id).map((l) => l.amount))
  return [...new Set(logs.map((l) => l.exerciseId))].flatMap((exerciseId) => {
    const [amount, before] = [best(logs, exerciseId), best(earlier, exerciseId)]
    return before > 0 && amount > before ? [{ exerciseId, amount, before }] : []
  })
}
