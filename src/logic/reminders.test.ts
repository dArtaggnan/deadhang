import { describe, expect, it } from 'vitest'
import type { Goal, GoalVersion } from './goals'
import { DEFAULT_REMINDERS, planReminders, type ReminderData, type Reminders } from './reminders'
import type { Session } from './session'
import { newBlock } from './workout'

// 26 Aralık 2026 Cumartesi
const at = (time: string, day = 26) => new Date(2026, 11, day, Number(time.slice(0, 2)), Number(time.slice(3))).getTime()
const clock = (ms: number) => { const d = new Date(ms); return `${d.getDate()} ${d.toTimeString().slice(0, 5)}` }

const goal = (id: string, kind: Goal['kind'], name: string, unit: string): Goal =>
  ({ id, kind, name, unit, quickAdds: [], exerciseIds: [], createdAt: 0, archivedFrom: null })
const version = (goalId: string, target: number): GoalVersion =>
  ({ id: goalId, goalId, from: '2026-12-01', target, weekdays: [0, 1, 2, 3, 4, 5, 6] })
const empty: ReminderData = { goals: [], versions: [], entries: [], sets: [], plan: [], sessions: [] }
const water: ReminderData = { ...empty, goals: [goal('su', 'water', 'Su', 'ml')], versions: [version('su', 2000)] }
const drink = (time: string, amount = 250) => ({ id: time, goalId: 'su', day: '2026-12-26', amount, at: at(time) })
const plan = (data: ReminderData, now: number, settings: Partial<Reminders> = {}) => planReminders({ ...DEFAULT_REMINDERS, ...settings }, data, now)
const times = (data: ReminderData, now: number, settings: Partial<Reminders> = {}, day = 26) =>
  plan(data, now, settings).map((i) => clock(i.at)).filter((t) => t.startsWith(`${day} `)).map((t) => t.slice(3))

describe('su', () => {
  it('son kayıttan sonra ayarlanan süre geçince gelir, girilmedikçe tekrarlar', () => {
    expect(times({ ...water, entries: [drink('13:00')] }, at('13:01'))).toEqual(['15:30', '18:00', '20:30'])
    expect(times({ ...water, entries: [drink('13:00'), drink('15:00')] }, at('15:01'))).toEqual(['17:30', '20:00'])
  })
  it('gece gelmez: gün 09:00-21:00 arasındadır', () => {
    expect(times({ ...water, entries: [drink('01:00')] }, at('01:01'))).toEqual(['11:30', '14:00', '16:30', '19:00'])
    expect(times({ ...water, entries: [drink('20:00')] }, at('20:01'))).toEqual([])
    expect(times(water, at('20:01'), {}, 27)[0]).toBe('11:30')
  })
  it('hedef dolunca o gün susar, ertesi gün sürer', () => {
    const done = { ...water, entries: [drink('13:00', 2000)] }
    expect(times(done, at('13:01'))).toEqual([])
    expect(times(done, at('13:01'), {}, 27)).toHaveLength(4)
  })
  it('kapatılınca veya hedef yoksa gelmez', () => {
    expect(plan(water, at('08:00'), { water: false })).toEqual([])
    expect(plan(empty, at('08:00'))).toEqual([])
  })
})

describe('kalan hedefler', () => {
  const data: ReminderData = {
    ...empty,
    goals: [goal('a', 'steps', 'Yürüyüş', 'adım'), goal('b', 'movement', 'Şınav', 'tekrar'), goal('c', 'sleep', 'Uyku', 'saat'), goal('d', 'calories', 'Kalori', 'kcal')],
    versions: [version('a', 8000), version('b', 50), version('c', 8), version('d', 2200)],
    entries: [{ id: '1', goalId: 'b', day: '2026-12-26', amount: 20, at: at('09:00') }, { id: '2', goalId: 'd', day: '2026-12-26', amount: 600, at: at('09:00') }],
  }
  it('tek bildirimde toplanır; uyku sabah sorulur, girilmiş kalori anılmaz', () => {
    const today = plan(data, at('09:30')).filter((i) => i.at < at('00:00', 27))
    expect(today.map((i) => [clock(i.at), i.tag])).toEqual([['26 10:00', 'uyku'], ['26 19:00', 'hedef']])
    expect(today[1]!.body).toBe('Yürüyüş: 8.000 adım kaldı, Şınav: 30 tekrar kaldı.')
  })
  it('saat ayarlanır; uygulama açılmazsa üç gün sonra susar', () => {
    const all = plan(data, at('00:01'), { goalsAt: '20:30' }).filter((i) => i.tag === 'hedef')
    expect(all.map((i) => clock(i.at))).toEqual(['26 20:30', '27 20:30', '28 20:30'])
  })
})

describe('antrenman', () => {
  const workout = { name: 'Tüm vücut A', warmup: 0, blocks: [newBlock('sinav')] }
  const data: ReminderData = { ...empty, plan: [{ id: '5', weekday: 5, from: '2026-12-01', workout }, { id: '0', weekday: 0, from: '2026-12-01', workout: null }] }
  const settings = { times: { 5: '18:00', 0: '18:00', 1: '18:00' } }
  it('seçilen saatten 5 dakika önce gelir; dinlenme gününde gelmez', () => {
    const items = plan(data, at('12:00'), settings)
    expect(items.map((i) => new Date(i.at).toString().slice(4, 21))).toEqual(['Dec 26 2026 17:55', 'Jan 02 2027 17:55'])
    expect(items[0]).toMatchObject({ title: 'Antrenman 5 dakika sonra' })
    expect(items[0]!.body).toContain('Tüm vücut A, saat 18:00')
  })
  it('o gün başladıysa, saat seçilmediyse veya kapalıysa gelmez', () => {
    const started = { ...data, sessions: [{ id: 's', day: '2026-12-26', status: 'active' } as Session] }
    expect(plan(started, at('12:00'), settings)).toHaveLength(1)
    expect(plan(data, at('12:00'))).toEqual([])
    expect(plan(data, at('12:00'), { ...settings, workouts: false })).toEqual([])
  })
})
