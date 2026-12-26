import { describe, expect, it } from 'vitest'
import { addDays } from './day'
import type { Goal } from './goals'
import { addMonths, monthGrid, movesHistory, setsByMove, weeklyRates } from './history'
import type { Session, SetLog } from './session'
import { historyOf, type HistoryData } from './streak'
import { newBlock } from './workout'

// 26 Aralık 2026 Cumartesi; haftası 21 Aralık Pazartesi başlar
const today = '2026-12-26'
const history = (data: Partial<HistoryData>) => historyOf({ goals: [], versions: [], entries: [], sets: [], plan: [], sessions: [], ...data })
const goal: Goal = { id: 'su', kind: 'water', name: 'Su', unit: 'ml', quickAdds: [], exerciseIds: [], createdAt: 0, archivedFrom: null }
const water = (from: string, days: string[]): Partial<HistoryData> => ({
  goals: [goal], versions: [{ id: 'v', goalId: 'su', from, target: 1000, weekdays: [0, 1, 2, 3, 4, 5, 6] }],
  entries: days.map((day) => ({ id: day, goalId: 'su', day, amount: 1000, at: 0 })),
})
const plan = [0, 1, 2, 3, 4, 5, 6].map((weekday) => ({ id: `${weekday}`, weekday, from: '2026-12-01', workout: [0, 2, 4].includes(weekday) ? { name: 'A', warmup: 0, blocks: [newBlock('sinav')] } : null }))
const trained = (...days: string[]) => days.map((day) => ({ id: day, day, status: 'done' }) as Session)

describe('takvim', () => {
  it('pazartesiyle başlar, artık yılı ve ay boyunu bilir', () => {
    const grid = monthGrid('2026-12')
    expect(grid).toHaveLength(5)
    expect(grid[0]).toEqual([null, '2026-12-01', '2026-12-02', '2026-12-03', '2026-12-04', '2026-12-05', '2026-12-06'])
    expect(grid.at(-1)!.slice(3)).toEqual(['2026-12-31', null, null, null])
    expect(monthGrid('2028-02').flat().filter(Boolean)).toHaveLength(29)
    expect(monthGrid('2027-02')).toHaveLength(4) // 1 Şubat 2027 Pazartesi
  })
  it('ay geçişi yıl sınırında doğru', () =>
    expect([addMonths('2026-12', 1), addMonths('2027-01', -1), addMonths('2026-05', -17)]).toEqual(['2027-01', '2026-12', '2024-12']))
})

describe('haftalık oran', () => {
  const last = (data: Partial<HistoryData>) => weeklyRates(history(data), today, 1)[0]
  it('bugünün eksiği orana girmez, tamamlananı girer', () => {
    const days = ['2026-12-21', '2026-12-22', '2026-12-23', '2026-12-24']
    expect(last(water('2026-12-01', days))).toMatchObject({ from: '2026-12-21', planned: 5, done: 4, rate: 0.8 })
    expect(last(water('2026-12-01', [...days, today]))).toMatchObject({ planned: 6, done: 5 })
  })
  it('hedef hafta ortasında başladıysa önceki günler sayılmaz', () =>
    expect(last(water('2026-12-24', ['2026-12-24', '2026-12-25']))).toMatchObject({ planned: 2, done: 2, rate: 1 }))
  it('dinlenme günü sayılmaz; başka güne kayan antrenman yapılmış sayılır, fazlası oranı şişirmez', () => {
    expect(last({ plan, sessions: trained('2026-12-21', '2026-12-24') })).toMatchObject({ planned: 3, done: 2 })
    expect(last({ plan, sessions: trained('2026-12-21', '2026-12-22', '2026-12-23', '2026-12-24', '2026-12-25') })).toMatchObject({ planned: 3, done: 3, rate: 1 })
  })
  it('planlı bir şey yoksa oran da yok', () => {
    expect(weeklyRates(history({}), today, 3).map((w) => w.rate)).toEqual([null, null, null])
    expect(weeklyRates(history(water('2026-12-21', [])), today, 2).map((w) => w.rate)).toEqual([null, 0])
  })
})

it('en uzun seri: dinlenme bozmaz, bugün bitmediyse dünkü sayılır', () => {
  const done = [1, 2, 3, 8, 9, 10, 11].map((n) => addDays(today, -n))
  const h = history(water('2026-12-01', done))
  expect([h.streak(today), h.longest(today)]).toEqual([3, 4])
  const w = history({ plan, sessions: trained('2026-12-21', '2026-12-23', '2026-12-25') })
  expect(w.longest(today)).toBe(3)
  expect(history({}).longest(today)).toBe(0)
})

describe('hareket geçmişi', () => {
  const set = (day: string, exerciseId: string, amount: number, step = 0): SetLog => ({ id: `${day}${exerciseId}${step}`, sessionId: day, day, exerciseId, step, target: 10, amount, at: 0 })
  it('günün en iyi setini çizer; rekor ilk yapıldığı günde kalır', () => {
    const [plank, sinav] = movesHistory([
      set('2026-12-03', 'sinav', 12), set('2026-12-01', 'sinav', 8), set('2026-12-01', 'sinav', 10, 1), set('2026-12-05', 'sinav', 12),
      set('2026-12-06', 'plank', 30), set('2026-12-07', 'sinav', 0),
    ])
    expect(plank).toMatchObject({ exerciseId: 'plank', record: { value: 30 } })
    expect(sinav!.points.map((p) => p.value)).toEqual([10, 12, 12])
    expect(sinav!.record).toMatchObject({ value: 12, day: '2026-12-03' })
  })
  it('oturum setleri yapılış sırasıyla gruplanır', () =>
    expect(setsByMove([set('a', 'plank', 30, 5), set('a', 'sinav', 8, 2), set('a', 'sinav', 10, 0)]))
      .toEqual([{ exerciseId: 'sinav', amounts: [10, 8] }, { exerciseId: 'plank', amounts: [30] }]))
})
