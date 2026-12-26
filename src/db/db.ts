import Dexie, { type Table } from 'dexie'
import type { Day } from '../logic/day'
import type { Entry, Goal, GoalVersion } from '../logic/goals'

class DeadhangDB extends Dexie {
  goals!: Table<Goal, string>
  goalVersions!: Table<GoalVersion, string>
  entries!: Table<Entry, string>

  constructor() {
    super('deadhang')
    this.version(1).stores({
      goals: 'id',
      goalVersions: 'id, goalId',
      entries: 'id, day, goalId',
    })
  }
}

export const db = new DeadhangDB()

export interface GoalDraft {
  kind: Goal['kind']
  name: string
  unit: string
  quickAdds: number[]
  target: number
  weekdays: number[]
}

export async function createGoal(draft: GoalDraft, today: Day): Promise<string> {
  const id = crypto.randomUUID()
  const { target, weekdays, ...rest } = draft
  await db.transaction('rw', db.goals, db.goalVersions, async () => {
    await db.goals.add({ ...rest, id, exerciseIds: [], createdAt: Date.now(), archivedFrom: null })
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
