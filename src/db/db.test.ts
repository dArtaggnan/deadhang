import 'fake-indexeddb/auto'
import Dexie from 'dexie'
import { beforeEach, describe, expect, it } from 'vitest'
import { createBackup, parseBackup, restoreBackup } from './backup'
import { finishSet, resume } from '../logic/session'
import { workoutOn } from '../logic/workout'
import { TEMPLATES } from '../data/templates'
import {
  activeSession, addEntry, adjustSet, beginSession, changeSession, createGoal, db, dropIfEmpty, planUndo, removeEntry, savePlanDay,
  acceptSuggestion, addMeasurement, declineSuggestion, undoDecline, saveProfile, saveReminders, saveTime, saveWeek, transferPlanDay, updateGoal, type GoalDraft,
} from './db'

const draft: GoalDraft = {
  kind: 'water', name: 'Su', unit: 'ml', quickAdds: [250], exerciseIds: [], target: 2000, weekdays: [0, 1, 2, 3, 4, 5, 6],
}
beforeEach(() => Promise.all(db.tables.map((t) => t.clear())))

describe('hedef sürümleri', () => {
  it('aynı gün düzenleme yeni sürüm açmaz, sonraki gün açar', async () => {
    const id = await createGoal(draft, '2026-12-01')
    await updateGoal(id, { ...draft, target: 2500 }, '2026-12-01')
    expect(await db.goalVersions.toArray()).toMatchObject([{ from: '2026-12-01', target: 2500 }])
    await updateGoal(id, { ...draft, target: 3000 }, '2026-12-05')
    expect(await db.goalVersions.count()).toBe(2)
  })
  it('yalnızca ad değişirse sürüm açmaz', async () => {
    const id = await createGoal(draft, '2026-12-01')
    await updateGoal(id, { ...draft, name: 'İçme suyu' }, '2026-12-05')
    expect(await db.goalVersions.count()).toBe(1)
    expect((await db.goals.get(id))?.name).toBe('İçme suyu')
  })
})

const [A, B] = TEMPLATES[0]!.workouts as [typeof TEMPLATES[0]['workouts'][0], typeof TEMPLATES[0]['workouts'][0]]
const nameOn = async (weekday: number, day: string) => workoutOn(await db.planDays.toArray(), weekday, day)?.name

describe('program', () => {
  it('kopya bağımsızdır; taşıma dolu günle yer değiştirir; geri alınır', async () => {
    await saveWeek({ 0: A, 2: B }, '2026-12-01')
    const undo = await planUndo()
    await transferPlanDay(0, 1, 'copy', '2026-12-05')
    await savePlanDay(1, { ...A, name: 'Değişti' }, '2026-12-05')
    expect(await nameOn(0, '2026-12-05')).toBe(A.name)
    await transferPlanDay(0, 2, 'move', '2026-12-05')
    expect([await nameOn(0, '2026-12-05'), await nameOn(2, '2026-12-05')]).toEqual([B.name, A.name])
    expect(await nameOn(2, '2026-12-04')).toBe(B.name) // geçmiş değişmedi
    await transferPlanDay(0, 6, 'move', '2026-12-05')
    expect(await nameOn(0, '2026-12-05')).toBeUndefined()
    await undo()
    expect([await nameOn(0, '2026-12-05'), await nameOn(1, '2026-12-05'), await nameOn(2, '2026-12-05')]).toEqual([A.name, undefined, B.name])
  })
})

describe('başlama saati', () => {
  const times = async () => (await db.reminders.get('me'))?.times
  it('güne aittir; kopyalanan günün saati yoksa kaynağınki alınır, varsa korunur', async () => {
    await saveWeek({ 0: A, 2: B }, '2026-12-01')
    await saveTime(0, '18:00')
    await saveTime(2, '07:30')
    await transferPlanDay(0, 1, 'copy', '2026-12-05')
    await transferPlanDay(0, 2, 'copy', '2026-12-05')
    expect(await times()).toEqual({ 0: '18:00', 1: '18:00', 2: '07:30' })
    await saveTime(1, null)
    expect(await times()).toEqual({ 0: '18:00', 2: '07:30' })
  })
})

describe('ilerleme önerisi', () => {
  it('onaylanınca bugünden geçerli olur ve geri alınır; "şimdi değil" yedekte kalır', async () => {
    const w = { name: 'A', warmup: 0, blocks: [{ id: 'b', kind: 'single' as const, sets: 3, rest: 60, transition: 15, items: [{ exerciseId: 'sinav', target: 10 }] }] }
    await saveWeek({ 0: w, 2: w, 4: B }, '2026-12-01')
    await beginSession(w)
    const { id } = (await activeSession())!
    const s = { id: 'sinav:10', exerciseId: 'sinav', target: 10, weekdays: [0, 2], options: [], sessionId: id }
    const target = async (weekday: number, day: string) => workoutOn(await db.planDays.toArray(), weekday, day)!.blocks[0]!.items[0]!.target
    const undo = await acceptSuggestion(s, { exerciseId: 'sinav', target: 12 }, '2026-12-10')
    expect([await target(0, '2026-12-10'), await target(2, '2026-12-10'), await target(0, '2026-12-09')]).toEqual([12, 12, 10])
    expect(await nameOn(4, '2026-12-10')).toBe(B.name)
    await undo()
    expect([await target(0, '2026-12-10'), await target(2, '2026-12-10')]).toEqual([10, 10])

    await declineSuggestion(s)
    await declineSuggestion(s)
    await restoreBackup(parseBackup(JSON.stringify(await createBackup())))
    expect((await db.sessions.get(id))!.declined).toEqual(['sinav:10'])
    await undoDecline(s)
    expect((await db.sessions.get(id))!.declined).toEqual([])
  })
})

describe('oturum kaydı', () => {
  it('ikinci oturum açılmaz, çift dokunma seti iki kez yazmaz, tekrar düzeltilir', async () => {
    await beginSession({ ...A, warmup: 0 })
    await beginSession(B)
    expect(await db.sessions.count()).toBe(1)
    const { id } = (await activeSession())!
    await Promise.all([changeSession(id, 0, finishSet), changeSession(id, 0, finishSet)])
    expect(await db.sets.toArray()).toMatchObject([{ exerciseId: 'squat', amount: 10 }])
    expect((await activeSession())!.step).toBe(1)
    await Promise.all([1, 2, 3].map(() => adjustSet(`${id}:0`, -1)))
    await changeSession(id, 1, resume)
    expect((await db.sets.get(`${id}:0`))!.amount).toBe(7)
    expect(await dropIfEmpty(id)).toBe(false)
    await adjustSet(`${id}:0`, -99)
    expect(await dropIfEmpty(id)).toBe(true)
    expect([await db.sessions.count(), await db.sets.count()]).toEqual([0, 0])
  })
})

describe('1. sürümden geçiş', () => {
  const goal = (id: string, kind: string, name: string) =>
    ({ id, kind, name, unit: 'tekrar', quickAdds: [], exerciseIds: [], createdAt: 1, archivedFrom: null })
  it('eski yedek açılır, şınav hedefi harekete bağlanır', async () => {
    const old = { app: 'deadhang', format: 1, exportedAt: '2026-12-26T10:00:00Z', data: {
      goals: [goal('a', 'movement', 'şınav'), goal('b', 'water', 'Şınav'), goal('c', 'movement', 'Dip')], goalVersions: [], entries: [],
    } }
    await restoreBackup(parseBackup(JSON.stringify(old)))
    expect((await db.goals.toArray()).map((g) => g.exerciseIds)).toEqual([['sinav'], [], []])
  })
  it('cihazdaki eski veritabanı güncellenir, kayıtlar durur', async () => {
    db.close()
    await Dexie.delete('deadhang')
    const old = new Dexie('deadhang')
    old.version(1).stores({ goals: 'id', goalVersions: 'id, goalId', entries: 'id, day, goalId' })
    await old.table('goals').add(goal('a', 'movement', 'Barfiks'))
    await old.table('entries').add({ id: 'e', goalId: 'a', day: '2026-12-26', amount: 5, at: 1 })
    old.close()
    await db.open()
    expect((await db.goals.get('a'))!.exerciseIds).toEqual(['barfiks'])
    expect(await db.entries.count()).toBe(1)
    expect(await db.sets.count()).toBe(0)
  })
})

describe('profil', () => {
  it('aynı gün ikinci ölçüm öncekinin yerine geçer, geri alınır', async () => {
    await addMeasurement('sinav', 10, '2026-12-01')
    const undo = await addMeasurement('sinav', 12, '2026-12-01')
    expect((await db.measurements.toArray()).map((m) => m.value)).toEqual([12])
    await undo()
    expect((await db.measurements.toArray()).map((m) => m.value)).toEqual([10])
  })
  it('2. biçimdeki yedek açılır, profil boş kalır', async () => {
    const old = { app: 'deadhang', format: 2, exportedAt: '2026-12-26T10:00:00Z', data: { goals: [], goalVersions: [], entries: [], planDays: [], sessions: [], sets: [] } }
    await restoreBackup(parseBackup(JSON.stringify(old)))
    expect([await db.profile.count(), await db.measurements.count()]).toEqual([0, 0])
  })
})

describe('yedek', () => {
  it('dışa ve içe aktarma veriyi aynen geri getirir, sonradan eklenenin yerine geçer', async () => {
    const id = await createGoal(draft, '2026-12-01')
    await addEntry(id, '2026-12-01', 250)
    await savePlanDay(0, TEMPLATES[1]!.workouts[1]!, '2026-12-01')
    await beginSession(TEMPLATES[3]!.workouts[0]!)
    await saveProfile({ age: 30, ageFrom: '2026-12-01', height: 178, equipment: ['bar'], days: 3 }, { weight: 78.5, sinav: 12 }, '2026-12-01')
    await saveReminders({ waterGap: 120 })
    await saveTime(0, '18:30')
    const text = JSON.stringify(await createBackup())
    const extra = await addEntry(id, '2026-12-02', 999)
    await createGoal({ ...draft, name: 'Fazla' }, '2026-12-02')
    await restoreBackup(parseBackup(text))
    expect((await createBackup()).data).toEqual(JSON.parse(text).data)
    await removeEntry(extra)
    expect(await db.entries.count()).toBe(1)
  })
  it('hatırlatması olmayan eski yedek açılır; bozuk saat reddedilir', async () => {
    await saveTime(0, '18:30')
    const backup = JSON.parse(JSON.stringify(await createBackup()))
    const { reminders, ...old } = backup.data
    expect(parseBackup(JSON.stringify({ ...backup, format: 3, data: old })).data.reminders).toEqual([])
    const broken = { ...backup, data: { ...old, reminders: [{ ...reminders[0], times: { 0: '25:00' } }] } }
    expect(() => parseBackup(JSON.stringify(broken))).toThrow(/bozuk/)
  })
  it.each([
    ['bozuk metin', 'abc', /okunamadı/],
    ['başka uygulama', '{"app":"x"}', /yedeği değil/],
    ['yeni sürüm', '{"app":"deadhang","format":99,"data":{}}', /güncelle/],
    ['eksik alan', '{"app":"deadhang","format":1,"data":{"goals":[{"id":"a"}],"goalVersions":[],"entries":[]}}', /bozuk/],
    ['bozuk program', '{"app":"deadhang","format":2,"data":{"goals":[],"goalVersions":[],"entries":[],"sessions":[],"sets":[],"planDays":[{"id":"x","weekday":0,"from":"2026-12-01","workout":{"name":"a","warmup":0,"blocks":[{"id":"b"}]}}]}}', /bozuk/],
  ])('reddeder: %s', (_ad, text, message) => expect(() => parseBackup(text)).toThrow(message))
})
