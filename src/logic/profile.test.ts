import { describe, expect, it } from 'vitest'
import { exerciseById } from '../data/exercises'
import { DAY_OPTIONS, makePlan, type PlanInput } from './planner'
import { ageOn, latestOf, pointsOf, type Measurement, type MetricId } from './profile'
import type { SetLog } from './session'
import { estimateSeconds } from './workout'

const m = (day: string, metric: MetricId, value: number): Measurement => ({ id: `${day}:${metric}`, day, metric, value })
const set = (day: string, exerciseId: string, amount: number) => ({ id: day + amount, day, exerciseId, amount }) as SetLog

describe('ilerleme', () => {
  it('yaş, girildiği günün yıldönümünde artar', () => {
    const p = { age: 30, ageFrom: '2026-12-26' }
    expect([ageOn(p, '2026-12-27'), ageOn(p, '2027-12-25'), ageOn(p, '2027-12-26')]).toEqual([30, 30, 31])
  })
  it('antrenman seti yalnızca son değeri geçince eklenir', () => {
    const tests = [m('2026-12-10', 'sinav', 12), m('2026-12-01', 'sinav', 10), m('2026-12-01', 'weight', 80)]
    const sets = [set('2026-12-03', 'sinav', 8), set('2026-12-05', 'sinav', 11), set('2026-12-05', 'sinav', 9), set('2026-12-12', 'sinav', 12), set('2026-12-14', 'diz-sinavi', 40)]
    expect(pointsOf('sinav', tests, sets).map((p) => [p.day, p.value, p.from])).toEqual([
      ['2026-12-01', 10, 'test'], ['2026-12-05', 11, 'workout'], ['2026-12-10', 12, 'test'],
    ])
    expect(latestOf(tests, sets)).toEqual({ weight: 80, sinav: 12 })
  })
  it('hiç ölçüm yokken antrenman seti en fazla tekrar sayılmaz', () => {
    expect(pointsOf('squat', [], [set('2026-12-03', 'squat', 10)])).toEqual([])
  })
  it('aradan sonra düşük girilen değer geçerlidir, sonraki setler ona göre bakılır', () => {
    const points = pointsOf('sinav', [m('2026-12-01', 'sinav', 20), m('2027-03-01', 'sinav', 10)], [set('2027-03-05', 'sinav', 12)])
    expect(points.map((p) => p.value)).toEqual([20, 10, 12])
  })
})

const person: PlanInput = { age: 30, height: 178, equipment: ['bar'], days: 3, latest: { weight: 78, sinav: 12, barfiks: 3, squat: 25, plank: 40 } }
const items = (input: PlanInput) => Object.values(makePlan(input).week).flatMap((w) => w.blocks.flatMap((b) => b.items))

describe('kişiye göre program', () => {
  it('bilinen değerlerden doğru basamakta başlar', () => {
    expect(makePlan(person).starts.map((s) => [s.exerciseId, s.target])).toEqual([['sinav', 8], ['barfiks', 2], ['squat', 16], ['plank', 25]])
  })
  it('hiç yapamayan ve bilmeyen kolaydan başlar', () => {
    const first = (latest: PlanInput['latest']) => makePlan({ ...person, latest }).starts.map((s) => s.exerciseId)
    expect(first({})).toEqual(['egimli-sinav', 'negatif-barfiks', 'squat', 'plank'])
    expect(first({ sinav: 0, barfiks: 0, squat: 0, plank: 0 })).toEqual(['egimli-sinav', 'negatif-barfiks', 'duvar-oturusu', 'dead-bug'])
  })
  it('her seviyede ekipmana, güne, süreye ve kapasiteye uyar', () => {
    for (const days of DAY_OPTIONS) for (const equipment of [[], ['bar'], ['bar', 'parallel']] as PlanInput['equipment'][])
      for (const n of [0, 1, 3, 5, 9, 14, 15, 22, 29, 30, 44, 45, 80]) for (const age of [25, 55]) {
        const latest = { weight: 78, sinav: n, barfiks: Math.floor(n / 3), squat: n, plank: n * 2 }
        const input = { ...person, days, equipment, latest, age }
        const { week } = makePlan(input)
        expect(Object.keys(week)).toHaveLength(days)
        for (const w of Object.values(week)) {
          expect(estimateSeconds(w), `${days} gün, ${n}`).toBeLessThan(75 * 60)
          const ids = w.blocks.flatMap((b) => b.items.map((i) => i.exerciseId))
          expect(new Set(ids).size, ids.join()).toBe(ids.length)
        }
        for (const i of items(input)) {
          const e = exerciseById(i.exerciseId)!
          expect(e.equipment === 'none' || equipment.includes(e.equipment), e.id).toBe(true)
          expect(Number.isInteger(i.target) && i.target > 0).toBe(true)
          if (age >= 50) expect(e.id).not.toBe('jump-squat')
          const known = (latest as Record<string, number>)[e.id]
          if (known !== undefined) expect(i.target, `${e.id} ${known}`).toBeLessThan(known)
        }
      }
  })
  it('daha çok yapabilene daha kolay hareket vermez', () => {
    const level = (n: number) => exerciseById(makePlan({ ...person, latest: { sinav: n } }).starts[0]!.exerciseId)!.difficulty
    for (let n = 1; n <= 60; n++) expect(level(n)).toBeGreaterThanOrEqual(level(n - 1))
  })
})
