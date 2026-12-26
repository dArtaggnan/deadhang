import { describe, expect, it } from 'vitest'
import { fromDay, msUntilNextDay, toDay, weekdayOf } from './day'
import { progressOn, sumFor, versionOn, type Entry, type Goal, type GoalVersion } from './goals'
import { formatNumber, parseNumber, toInput } from './number'

const goal = (id: string, extra: Partial<Goal> = {}): Goal => ({
  id, kind: 'water', name: id, unit: 'ml', quickAdds: [], exerciseIds: [], createdAt: 0, archivedFrom: null, ...extra,
})
const version = (goalId: string, from: string, target: number, weekdays = [0, 1, 2, 3, 4, 5, 6]): GoalVersion => ({
  id: `${goalId}-${from}`, goalId, from, target, weekdays,
})
let n = 0
const entry = (goalId: string, day: string, amount: number): Entry => ({ id: String(n++), goalId, day, amount, at: n })

describe('gün', () => {
  it('gece yarısı civarında yerel günü verir', () => {
    expect(toDay(new Date(2026, 11, 26, 0, 1))).toBe('2026-12-26')
    expect(toDay(new Date(2026, 11, 26, 23, 59))).toBe('2026-12-26')
  })
  it('haftayı pazartesiden başlatır', () => {
    expect(weekdayOf('2026-12-26')).toBe(5)
    expect(weekdayOf('2026-12-27')).toBe(6)
    expect(weekdayOf('2026-12-28')).toBe(0)
  })
  it('gidiş dönüşte günü korur', () => expect(toDay(fromDay('2028-02-29'))).toBe('2028-02-29'))
  it('sonraki güne kalan süreyi yıl sonunda da bulur', () =>
    expect(msUntilNextDay(new Date(2026, 11, 31, 23, 59, 0))).toBe(60_000))
})

describe('sayı girişi', () => {
  it.each([
    ['7,5', 7.5], ['7.5', 7.5], ['1.250', 1250], ['1.250,5', 1250.5], ['12 000', 12000], ['0.125', 0.13], ['250', 250],
  ])('%s', (text, value) => expect(parseNumber(text)).toBe(value))
  it.each(['', '-5', 'on', '1,2,3', '.', '1e5'])('geçersiz: "%s"', (text) => expect(parseNumber(text)).toBeNull())
  it('Türkçe biçimler', () => {
    expect(formatNumber(8000.5)).toBe('8.000,5')
    expect(toInput(0.5)).toBe('0,5')
  })
})

describe('hedef toplama', () => {
  const day = '2026-12-26'
  it('yalnızca o hedefin o günkü kayıtlarını toplar', () => {
    const entries = [entry('su', day, 250), entry('su', day, 500), entry('su', '2026-12-25', 900), entry('uyku', day, 7)]
    expect(sumFor(entries, 'su', day)).toBe(750)
  })
  it('ondalık artığı bırakmaz', () =>
    expect(sumFor([entry('u', day, 0.1), entry('u', day, 0.2)], 'u', day)).toBe(0.3))

  it('hedef değişince geçmiş gün eski sayıyla kalır', () => {
    const versions = [version('su', '2026-12-01', 2000), version('su', '2026-12-20', 3000)]
    expect(versionOn(versions, 'su', '2026-12-19')?.target).toBe(2000)
    expect(versionOn(versions, 'su', '2026-12-20')?.target).toBe(3000)
    expect(versionOn(versions, 'su', '2026-11-30')).toBeUndefined()
  })
  it('planlı olmayan günde ve kaldırıldıktan sonra görünmez', () => {
    const versions = [version('a', '2026-12-01', 10, [0, 2, 4]), version('b', '2026-12-01', 10)]
    const goals = [goal('a'), goal('b', { archivedFrom: day })]
    expect(progressOn(goals, versions, [], [], day)).toEqual([])
    expect(progressOn(goals, versions, [], [], '2026-12-25').map((p) => p.goal.id)).toEqual(['a', 'b'])
  })
  it('hedefi aşınca çubuk 1 üzerine çıkmaz, toplam gerçek kalır', () => {
    const [p] = progressOn([goal('su')], [version('su', day, 1000)], [entry('su', day, 1500)], [], day)
    expect(p).toMatchObject({ total: 1500, ratio: 1, done: true })
  })
})
