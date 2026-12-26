import { describe, expect, it } from 'vitest'
import { addDays } from './day'
import type { Entry, Goal, GoalVersion } from './goals'
import type { Session } from './session'
import { historyOf, type HistoryData } from './streak'
import { newBlock, type PlanDay } from './workout'

// 26 Aralık 2026 Cumartesi
const today = '2026-12-26'
const back = (n: number) => addDays(today, -n)
const goal: Goal = { id: 'su', kind: 'water', name: 'Su', unit: 'ml', quickAdds: [], exerciseIds: [], createdAt: 0, archivedFrom: null }
const version = (from: string, target = 1000, weekdays = [0, 1, 2, 3, 4, 5, 6]): GoalVersion => ({ id: from, goalId: 'su', from, target, weekdays })
const drank = (...ago: number[]): Entry[] => ago.map((n) => ({ id: `e${n}`, goalId: 'su', day: back(n), amount: 1000, at: 0 }))
const trained = (...ago: number[]) => ago.map((n) => ({ id: `s${n}`, day: back(n), status: 'done' }) as Session)
/** Pazartesi, çarşamba, cuma antrenman; diğer günler dinlenme */
const program = (from: string): PlanDay[] => [0, 1, 2, 3, 4, 5, 6].map((weekday) => ({
  id: `${weekday}`, weekday, from, workout: weekday % 2 === 0 && weekday < 6 ? { name: 'A', warmup: 0, blocks: [newBlock('sinav')] } : null,
}))
const history = (data: Partial<HistoryData>) => historyOf({ goals: [], versions: [], entries: [], sets: [], plan: [], sessions: [], ...data })

describe('günlük seri', () => {
  it('kayıt yokken 0', () => expect(history({}).streak(today)).toBe(0))
  it('üst üste tamamlanan günleri sayar, boş günde durur', () => {
    const h = history({ goals: [goal], versions: [version(back(10))], entries: drank(0, 1, 2, 4, 5) })
    expect(h.streak(today)).toBe(3)
  })
  it('bugün henüz tamamlanmadıysa seri dünden sürer', () => {
    const h = history({ goals: [goal], versions: [version(back(10))], entries: drank(1, 2) })
    expect(h.streak(today)).toBe(2)
    expect(h.markOf(today)).toBe('open')
  })
  it('hedefe ulaşmayan giriş günü tamamlamaz', () => {
    const h = history({ goals: [goal], versions: [version(back(3), 2000)], entries: drank(0, 1) })
    expect(h.streak(today)).toBe(0)
  })
  it('planlı dinlenme günü seriyi bozmaz ve uzatmaz', () => {
    // Cuma, çarşamba, pazartesi yapıldı; aradaki günler dinlenme
    const h = history({ plan: program(back(20)), sessions: trained(1, 3, 5) })
    expect(h.markOf(back(2))).toBe('rest')
    expect(h.streak(today)).toBe(3)
  })
  it('kaçırılan antrenman günü seriyi bitirir', () =>
    expect(history({ plan: program(back(20)), sessions: trained(1, 5) }).streak(today)).toBe(1))
  it('antrenman gününde tamamlanan başka bir hedef seriyi sürdürür', () =>
    expect(history({ goals: [goal], versions: [version(back(20))], plan: program(back(20)), sessions: trained(1, 5), entries: drank(3) }).streak(today)).toBe(3))
  it('dinlenme gününde tamamlanan hedef sayılır', () =>
    expect(history({ goals: [goal], versions: [version(back(20))], plan: program(back(20)), sessions: trained(1), entries: drank(2, 3) }).streak(today)).toBe(3))
  it('hedefin planlı olmadığı gün atlanır', () => {
    const h = history({ goals: [goal], versions: [version(back(20), 1000, [0, 1, 2, 3, 4])], entries: drank(1, 2) })
    expect(h.markOf(today)).toBe('rest')
    expect(h.streak(today)).toBe(2)
  })
  it('kaldırılan hedefin geçmişi seride kalır', () => {
    const h = history({ goals: [{ ...goal, archivedFrom: today }], versions: [version(back(5))], entries: drank(1, 2) })
    expect(h.streak(today)).toBe(2)
  })
  it('hedef sonradan büyütülünce eski günler bozulmaz', () => {
    const h = history({ goals: [goal], versions: [version(back(5)), { ...version(today, 3000), id: 'v2' }], entries: drank(1, 2) })
    expect(h.streak(today)).toBe(2)
  })
  it('yarım kalan oturum günü tamamlamaz', () =>
    expect(history({ plan: program(back(3)), sessions: [{ ...trained(1)[0]!, status: 'active' }] }).streak(today)).toBe(0))
})
it('gün ekleme ay, yıl ve yaz saati sınırında doğru', () => {
  expect(addDays('2027-01-01', -1)).toBe('2026-12-31')
  expect(addDays('2028-02-28', 1)).toBe('2028-02-29')
  expect(addDays('2026-03-28', 2)).toBe('2026-03-30')
})
