import { exerciseById } from '../data/exercises'
import type { Entry, Goal, GoalVersion } from '../logic/goals'
import type { Session, SetLog } from '../logic/session'
import { METRICS, type Measurement, type Profile } from '../logic/profile'
import { isTime as isClock, type Reminders } from '../logic/reminders'
import type { PlanDay } from '../logic/workout'
import { db, linkGoal } from './db'

/** 1: hedefler. 2: program, oturumlar ve setler eklendi. 3: profil ve ölçümler eklendi. 4: hatırlatma ayarları eklendi. */
export const BACKUP_FORMAT = 4

export interface Backup {
  app: 'deadhang'
  format: number
  exportedAt: string
  data: {
    goals: Goal[]; goalVersions: GoalVersion[]; entries: Entry[]
    planDays: PlanDay[]; sessions: Session[]; sets: SetLog[]
    profile: Profile[]; measurements: Measurement[]
    reminders: Reminders[]
  }
}

export async function createBackup(): Promise<Backup> {
  return db.transaction('r', db.tables, async () => ({
    app: 'deadhang' as const,
    format: BACKUP_FORMAT,
    exportedAt: new Date().toISOString(),
    data: {
      goals: await db.goals.toArray(),
      goalVersions: await db.goalVersions.toArray(),
      entries: await db.entries.toArray(),
      planDays: await db.planDays.toArray(),
      sessions: await db.sessions.toArray(),
      sets: await db.sets.toArray(),
      profile: await db.profile.toArray(),
      measurements: await db.measurements.toArray(),
      reminders: await db.reminders.toArray(),
    },
  }))
}

type Rec = Record<string, unknown>
const isRec = (v: unknown): v is Rec => typeof v === 'object' && v !== null && !Array.isArray(v)
const isStr = (v: unknown): v is string => typeof v === 'string'
const isNum = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v)
const isDay = (v: unknown) => isStr(v) && /^\d{4}-\d{2}-\d{2}$/.test(v)
const isNums = (v: unknown) => Array.isArray(v) && v.every(isNum)
const isStrs = (v: unknown) => Array.isArray(v) && v.every(isStr)

const KINDS = ['water', 'steps', 'walk', 'calories', 'sleep', 'movement', 'custom']
const isGoal = (v: unknown) =>
  isRec(v) && isStr(v.id) && isStr(v.kind) && KINDS.includes(v.kind) && isStr(v.name) && isStr(v.unit) &&
  isNums(v.quickAdds) && isStrs(v.exerciseIds) && isNum(v.createdAt) && (v.archivedFrom === null || isDay(v.archivedFrom))
const isVersion = (v: unknown) =>
  isRec(v) && isStr(v.id) && isStr(v.goalId) && isDay(v.from) && isNum(v.target) && v.target > 0 && isNums(v.weekdays)
const isEntry = (v: unknown) =>
  isRec(v) && isStr(v.id) && isStr(v.goalId) && isDay(v.day) && isNum(v.amount) && isNum(v.at)

const isTime = (v: unknown) => v === null || isNum(v)
const isCount = (v: unknown, min: number) => isNum(v) && v >= min
const isExercise = (v: unknown) => isStr(v) && !!exerciseById(v)
const isBlock = (v: unknown) =>
  isRec(v) && isStr(v.id) && ['single', 'superset', 'circuit'].includes(v.kind as string) && isCount(v.sets, 1) &&
  isCount(v.rest, 0) && isCount(v.transition, 0) && Array.isArray(v.items) && v.items.length > 0 &&
  v.items.every((i) => isRec(i) && isExercise(i.exerciseId) && isCount(i.target, 1))
const isWorkout = (v: unknown) =>
  isRec(v) && isStr(v.name) && isCount(v.warmup, 0) && Array.isArray(v.blocks) && v.blocks.every(isBlock)
const isPlanDay = (v: unknown) =>
  isRec(v) && isStr(v.id) && isNum(v.weekday) && v.weekday >= 0 && v.weekday <= 6 && isDay(v.from) &&
  (v.workout === null || isWorkout(v.workout))
const isSession = (v: unknown) =>
  isRec(v) && isStr(v.id) && ['active', 'done'].includes(v.status as string) && isDay(v.day) && isNum(v.startedAt) &&
  isTime(v.finishedAt) && [null, 'easy', 'right', 'hard'].includes(v.rating as string | null) && isWorkout(v.workout) &&
  isCount(v.step, 0) && isNum(v.stepAt) && isTime(v.begunAt) && isTime(v.pausedAt) && isNum(v.extra) && isNum(v.activeMs) && (v.declined === undefined || isStrs(v.declined))
const isSet = (v: unknown) =>
  isRec(v) && isStr(v.id) && isStr(v.sessionId) && isDay(v.day) && isExercise(v.exerciseId) && isCount(v.step, 0) &&
  isNum(v.target) && isCount(v.amount, 0) && isNum(v.at)
const isProfile = (v: unknown) =>
  isRec(v) && v.id === 'me' && isCount(v.age, 1) && isDay(v.ageFrom) && isCount(v.height, 1) && isCount(v.days, 1) &&
  Array.isArray(v.equipment) && v.equipment.every((e) => e === 'bar' || e === 'parallel')
const isMeasurement = (v: unknown) =>
  isRec(v) && isStr(v.id) && isDay(v.day) && METRICS.some((m) => m.id === v.metric) && isCount(v.value, 0)
const isReminders = (v: unknown) =>
  isRec(v) && v.id === 'me' && typeof v.water === 'boolean' && typeof v.goals === 'boolean' && typeof v.workouts === 'boolean' &&
  isCount(v.waterGap, 60) && isClock(v.goalsAt) && isRec(v.times) &&
  Object.entries(v.times).every(([day, time]) => /^[0-6]$/.test(day) && isClock(time))
const all = (v: unknown, check: (x: unknown) => boolean) => Array.isArray(v) && v.every(check)

/** Dosyayı denetler; sorun varsa kullanıcıya gösterilecek Türkçe mesajla hata fırlatır. */
export function parseBackup(text: string): Backup {
  let raw: unknown
  try {
    raw = JSON.parse(text)
  } catch {
    throw new Error('Bu dosya okunamadı. Deadhang yedeği olan .json dosyasını seç.')
  }
  if (!isRec(raw) || raw.app !== 'deadhang' || !isNum(raw.format) || !isRec(raw.data)) {
    throw new Error('Bu dosya bir Deadhang yedeği değil.')
  }
  if (raw.format > BACKUP_FORMAT) {
    throw new Error('Bu yedek daha yeni bir sürümden alınmış. Önce uygulamayı güncelle.')
  }
  const old = raw.format < 2
  if (old) raw.data = { ...raw.data, planDays: [], sessions: [], sets: [] }
  if (raw.format < 3) raw.data = { ...(raw.data as Rec), profile: [], measurements: [] }
  if (raw.format < 4) raw.data = { ...(raw.data as Rec), reminders: [] }
  const { goals, goalVersions, entries, planDays, sessions, sets, profile, measurements, reminders } = raw.data as Rec
  const valid =
    all(goals, isGoal) && all(goalVersions, isVersion) && all(entries, isEntry) &&
    all(planDays, isPlanDay) && all(sessions, isSession) && all(sets, isSet) &&
    all(profile, isProfile) && all(measurements, isMeasurement) && all(reminders, isReminders)
  if (!valid) throw new Error('Yedek dosyası bozuk görünüyor. Verilerin değiştirilmedi.')
  const backup = raw as unknown as Backup
  if (old) backup.data.goals.forEach(linkGoal)
  return backup
}

/** Cihazdaki verinin yerine yedeği koyar. Hata olursa işlem geri alınır, eski veri kalır. */
export async function restoreBackup(backup: Backup): Promise<void> {
  await db.transaction('rw', db.tables, async () => {
    await Promise.all(db.tables.map((t) => t.clear()))
    await db.goals.bulkAdd(backup.data.goals)
    await db.goalVersions.bulkAdd(backup.data.goalVersions)
    await db.entries.bulkAdd(backup.data.entries)
    await db.planDays.bulkAdd(backup.data.planDays)
    await db.sessions.bulkAdd(backup.data.sessions)
    await db.sets.bulkAdd(backup.data.sets)
    await db.profile.bulkAdd(backup.data.profile)
    await db.measurements.bulkAdd(backup.data.measurements)
    await db.reminders.bulkAdd(backup.data.reminders)
  })
}
