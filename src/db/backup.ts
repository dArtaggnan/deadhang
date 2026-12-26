import { db } from './db'
import type { Entry, Goal, GoalVersion } from '../logic/goals'

export const BACKUP_FORMAT = 1

export interface Backup {
  app: 'deadhang'
  format: number
  exportedAt: string
  data: { goals: Goal[]; goalVersions: GoalVersion[]; entries: Entry[] }
}

export async function createBackup(): Promise<Backup> {
  return db.transaction('r', db.goals, db.goalVersions, db.entries, async () => ({
    app: 'deadhang' as const,
    format: BACKUP_FORMAT,
    exportedAt: new Date().toISOString(),
    data: {
      goals: await db.goals.toArray(),
      goalVersions: await db.goalVersions.toArray(),
      entries: await db.entries.toArray(),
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
  const { goals, goalVersions, entries } = raw.data
  const valid =
    Array.isArray(goals) && goals.every(isGoal) &&
    Array.isArray(goalVersions) && goalVersions.every(isVersion) &&
    Array.isArray(entries) && entries.every(isEntry)
  if (!valid) throw new Error('Yedek dosyası bozuk görünüyor. Verilerin değiştirilmedi.')
  return raw as unknown as Backup
}

/** Cihazdaki verinin yerine yedeği koyar. Hata olursa işlem geri alınır, eski veri kalır. */
export async function restoreBackup(backup: Backup): Promise<void> {
  await db.transaction('rw', db.goals, db.goalVersions, db.entries, async () => {
    await Promise.all([db.goals.clear(), db.goalVersions.clear(), db.entries.clear()])
    await db.goals.bulkAdd(backup.data.goals)
    await db.goalVersions.bulkAdd(backup.data.goalVersions)
    await db.entries.bulkAdd(backup.data.entries)
  })
}
