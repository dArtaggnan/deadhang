import Dexie, { type Table } from 'dexie'
import type { Day } from '../logic/day'
import type { Entry, Goal, GoalVersion } from '../logic/goals'
import { linkByName } from '../logic/presets'
import type { Measurement, MetricId, Profile } from '../logic/profile'
import { applyTo, type Suggestion } from '../logic/progress'
import { DEFAULT_REMINDERS, type Reminders } from '../logic/reminders'
import { endEarly, startSession, type Change, type Session, type SetLog } from '../logic/session'
import { copyWorkout, workoutOn, type Item, type PlanDay, type Workout } from '../logic/workout'

class DeadhangDB extends Dexie {
  goals!: Table<Goal, string>
  goalVersions!: Table<GoalVersion, string>
  entries!: Table<Entry, string>
  planDays!: Table<PlanDay, string>
  sessions!: Table<Session, string>
  sets!: Table<SetLog, string>
  /** En çok bir satır: 'me' */
  profile!: Table<Profile, string>
  measurements!: Table<Measurement, string>
  /** En çok bir satır: 'me' */
  reminders!: Table<Reminders, string>

  constructor() {
    super('deadhang')
    this.version(1).stores({
      goals: 'id',
      goalVersions: 'id, goalId',
      entries: 'id, day, goalId',
    })
    this.version(2)
      .stores({ planDays: 'id, weekday', sessions: 'id, day, status', sets: 'id, day, sessionId, exerciseId' })
      .upgrade((tx) => tx.table<Goal>('goals').toCollection().modify((g) => { linkGoal(g) }))
    this.version(3).stores({ profile: 'id', measurements: 'id, metric' })
    this.version(4).stores({ reminders: 'id' })
  }
}

/** Eski sürümde hareket seçimi yoktu; "Şınav" adlı hedef şınav hareketine bağlanır. */
export function linkGoal(goal: Goal): void {
  if (goal.kind === 'movement' && goal.exerciseIds.length === 0) goal.exerciseIds = linkByName(goal.name)
}

export const db = new DeadhangDB()

export interface GoalDraft {
  kind: Goal['kind']
  name: string
  unit: string
  quickAdds: number[]
  exerciseIds: string[]
  target: number
  weekdays: number[]
}

export async function createGoal(draft: GoalDraft, today: Day): Promise<string> {
  const id = crypto.randomUUID()
  const { target, weekdays, ...rest } = draft
  await db.transaction('rw', db.goals, db.goalVersions, async () => {
    await db.goals.add({ ...rest, id, createdAt: Date.now(), archivedFrom: null })
    await db.goalVersions.add({ id: crypto.randomUUID(), goalId: id, from: today, target, weekdays })
  })
  return id
}

/** Hedef sayısı veya günler değiştiyse bugünden geçerli yeni sürüm açar; geçmiş günler eski sürümde kalır. */
export async function updateGoal(id: string, draft: GoalDraft, today: Day): Promise<void> {
  const { target, weekdays, ...rest } = draft
  await db.transaction('rw', db.goals, db.goalVersions, async () => {
    await db.goals.update(id, rest)
    const versions = await db.goalVersions.where('goalId').equals(id).toArray()
    const sameDay = versions.find((v) => v.from === today)
    if (sameDay) {
      await db.goalVersions.update(sameDay.id, { target, weekdays })
      return
    }
    const latest = versions.sort((a, b) => a.from.localeCompare(b.from)).at(-1)
    if (latest && latest.target === target && latest.weekdays.join() === weekdays.join()) return
    await db.goalVersions.add({ id: crypto.randomUUID(), goalId: id, from: today, target, weekdays })
  })
}

export const archiveGoal = (id: string, today: Day) => db.goals.update(id, { archivedFrom: today })
export const restoreGoal = (id: string) => db.goals.update(id, { archivedFrom: null })

export async function addEntry(goalId: string, day: Day, amount: number): Promise<string> {
  const id = crypto.randomUUID()
  await db.entries.add({ id, goalId, day, amount, at: Date.now() })
  return id
}

export const removeEntry = (id: string) => db.entries.delete(id)
export const putEntry = (entry: Entry) => db.entries.put(entry)

// --- Profil ve ölçümler ---

export type Values = Partial<Record<MetricId, number>>
const measurement = (metric: MetricId, value: number, day: Day): Measurement => ({ id: `${day}:${metric}`, day, metric, value })

/** Bilgileri kaydeder; `values` içindeki ölçüler bugünün ölçümü olur. */
export const saveProfile = (profile: Omit<Profile, 'id'>, values: Values, today: Day) =>
  db.transaction('rw', db.profile, db.measurements, async () => {
    await db.profile.put({ ...profile, id: 'me' })
    await db.measurements.bulkPut(Object.entries(values).map(([m, v]) => measurement(m as MetricId, v, today)))
  })
/** Aynı gün ikinci kez girilirse öncekinin yerine geçer; geri alma işlevi verir. */
export async function addMeasurement(metric: MetricId, value: number, day: Day): Promise<() => Promise<unknown>> {
  const row = measurement(metric, value, day)
  const before = await db.measurements.get(row.id)
  await db.measurements.put(row)
  return () => (before ? db.measurements.put(before) : db.measurements.delete(row.id))
}
export const removeMeasurement = (id: string) => db.measurements.delete(id)
export const putMeasurement = (m: Measurement) => db.measurements.put(m)

// --- Hatırlatmalar ---

export const saveReminders = (change: Partial<Reminders> | ((r: Reminders) => Partial<Reminders>)) =>
  db.transaction('rw', db.reminders, async () => {
    const now = (await db.reminders.get('me')) ?? DEFAULT_REMINDERS
    await db.reminders.put({ ...now, ...(typeof change === 'function' ? change(now) : change) })
  })
/** Haftanın o gününün başlama saati; null saati kaldırır. */
export const saveTime = (weekday: number, time: string | null) =>
  saveReminders(({ times: { [weekday]: _, ...rest } }) => ({ times: time ? { ...rest, [weekday]: time } : rest }))

// --- Haftalık program ---

/** Değişiklik bugünden başlar; geçmiş günlerin planı olduğu gibi kalır. */
const planRow = (weekday: number, workout: Workout | null, today: Day): PlanDay => ({
  id: `${weekday}-${today}`, weekday, from: today, workout,
})
export const savePlanDay = (weekday: number, workout: Workout | null, today: Day) =>
  db.planDays.put(planRow(weekday, workout, today))

/** Bütün haftayı değiştirir; verilmeyen günler dinlenme olur. */
export const saveWeek = (week: Record<number, Workout>, today: Day) =>
  db.planDays.bulkPut([0, 1, 2, 3, 4, 5, 6].map((d) => planRow(d, week[d] ? copyWorkout(week[d]) : null, today)))

/** Kopyalar veya taşır. Taşınan günde antrenman varsa iki gün yer değiştirir; hiçbiri silinmez. */
export const transferPlanDay = (from: number, to: number, mode: 'copy' | 'move', today: Day) =>
  db.transaction('rw', db.planDays, db.reminders, async () => {
    const plan = await db.planDays.toArray()
    const [source, target] = [workoutOn(plan, from, today), workoutOn(plan, to, today)]
    if (!source) return
    await savePlanDay(to, mode === 'copy' ? copyWorkout(source) : source, today)
    if (mode === 'move') await savePlanDay(from, target, today)
    // Başlama saati güne aittir; gidilen günün saati yoksa bu günün saati alınır
    const times = (await db.reminders.get('me'))?.times
    if (times?.[from] && !times[to]) await saveTime(to, times[from])
  })

/** Geri alma için: programın o anki hâline döndüren işlev verir. */
export async function planUndo(): Promise<() => Promise<unknown>> {
  const rows = await db.planDays.toArray()
  return () => db.transaction('rw', db.planDays, async () => {
    await db.planDays.clear()
    await db.planDays.bulkAdd(rows)
  })
}

// --- İlerleme önerileri ---

/** Onaylanan öneriyi, hareketin o hedefle bulunduğu bütün günlere bugünden geçerli olarak yazar; geri alma işlevi verir. */
export const acceptSuggestion = async (s: Suggestion, choice: Item, today: Day) => {
  const undo = await planUndo()
  await db.transaction('rw', db.planDays, async () => {
    const plan = await db.planDays.toArray()
    for (const weekday of s.weekdays) {
      const workout = workoutOn(plan, weekday, today)
      if (workout) await savePlanDay(weekday, applyTo(workout, s, choice), today)
    }
  })
  return undo
}
/** "Şimdi değil": aynı hareket bir sonraki antrenmana kadar yeniden önerilmez. */
export const declineSuggestion = (s: Suggestion) =>
  db.sessions.where('id').equals(s.sessionId).modify((row) => { row.declined = [...new Set([...(row.declined ?? []), s.id])] })
export const undoDecline = (s: Suggestion) =>
  db.sessions.where('id').equals(s.sessionId).modify((row) => { row.declined = row.declined?.filter((id) => id !== s.id) })

// --- Oturum ---

export const activeSession = () => db.sessions.where('status').equals('active').first()

/** Süren bir oturum varsa yenisini açmaz. */
export const beginSession = (workout: Workout) =>
  db.transaction('rw', db.sessions, async () => {
    if (await activeSession()) return
    await db.sessions.add(startSession(crypto.randomUUID(), copyWorkout(workout), Date.now()))
  })

/**
 * Oturumu veritabanındaki son hâlinden ilerletir. `step` o an ekranda görünen adımdır; bu arada
 * adım değiştiyse (çift dokunma, süre dolması) işlem yapılmaz.
 */
export const changeSession = (id: string, step: number, change: (s: Session, now: number) => Session | Change) =>
  db.transaction('rw', db.sessions, db.sets, async () => {
    const session = await db.sessions.get(id)
    if (!session || session.status !== 'active' || session.step !== step) return
    const result = change(session, Date.now())
    const { session: next, logs } = 'session' in result ? result : { session: result, logs: [] }
    if (next === session) return
    await db.sessions.put(next)
    await db.sets.bulkPut(logs)
  })

/** Biten setin gerçek tekrarını düzeltir. */
export const adjustSet = (id: string, by: number) =>
  db.sets.where('id').equals(id).modify((l) => { l.amount = Math.max(0, l.amount + by) })
export const rateSession = (id: string, rating: Session['rating']) => db.sessions.update(id, { rating })

/** Antrenmanı o an bitirir; hiç set yapılmadıysa kaydetmez. */
export const stopSession = (id: string, step: number) =>
  db.transaction('rw', db.sessions, db.sets, async () => {
    await changeSession(id, step, endEarly)
    await dropIfEmpty(id)
  })

export const dropIfEmpty = (id: string) =>
  db.transaction('rw', db.sessions, db.sets, async () => {
    const logs = await db.sets.where('sessionId').equals(id).toArray()
    if (logs.some((l) => l.amount > 0)) return false
    await db.sets.bulkDelete(logs.map((l) => l.id))
    await db.sessions.delete(id)
    return true
  })
