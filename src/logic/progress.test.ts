import { describe, expect, it } from 'vitest'
import type { Profile } from './profile'
import { applyTo, suggestionsFor, type ProgressData } from './progress'
import { stepsOf, type Rating, type Session, type SetLog } from './session'
import type { PlanDay, Workout } from './workout'

const today = '2026-12-26'
const workout = (...items: [string, number][]): Workout => ({
  name: 'A', warmup: 60, blocks: items.map(([exerciseId, target], i) => ({ id: `${i}`, kind: 'single', sets: 3, rest: 60, transition: 15, items: [{ exerciseId, target }] })),
})
const planOf = (week: Record<number, Workout>): PlanDay[] => Object.entries(week).map(([d, w]) => ({ id: d, weekday: Number(d), from: '2026-12-01', workout: w }))
/** Her oturum: antrenman, değerlendirme ve hedeften eksik kalan tekrar */
function done(...runs: [Workout, Rating | null, number?][]) {
  const sessions: Session[] = []
  const sets: SetLog[] = []
  runs.forEach(([w, rating, less = 0], n) => {
    const s = { id: `s${n}`, status: 'done', day: `2026-12-${10 + n}`, startedAt: n, rating, workout: w } as Session
    sessions.push(s)
    stepsOf(s).forEach((step, i) => {
      if (step.type === 'set') sets.push({ id: `s${n}:${i}`, sessionId: s.id, day: s.day, exerciseId: step.exerciseId, step: i, target: step.target, amount: step.target - less, at: n })
    })
  })
  return { sessions, sets }
}
const profile = (change: Partial<Profile> = {}): Profile => ({ id: 'me', age: 25, ageFrom: today, height: 180, equipment: [], days: 3, ...change })
const suggest = (week: Record<number, Workout>, runs: ReturnType<typeof done>, more: Partial<ProgressData> = {}) =>
  suggestionsFor({ plan: planOf(week), profile: null, weight: undefined, ...runs, ...more }, today)

const A = workout(['sinav', 10])

describe('ilerleme önerisi', () => {
  it('iki antrenman üst üste tamamlanınca küçük artış önerir', () => {
    expect(suggest({ 0: A, 4: A }, done([A, 'right'], [A, 'easy']))).toEqual([
      { id: 'sinav:10', exerciseId: 'sinav', target: 10, weekdays: [0, 4], options: [{ exerciseId: 'sinav', target: 12 }], sessionId: 's1' },
    ])
    expect(suggest({ 0: workout(['plank', 30]) }, done([workout(['plank', 30]), null], [workout(['plank', 30]), null]))[0]!.options).toEqual([{ exerciseId: 'plank', target: 35 }])
  })
  it('tek antrenman yetmez; eksik set veya "zor" öneriyi durdurur', () => {
    expect(suggest({ 0: A }, done([A, 'easy']))).toEqual([])
    expect(suggest({ 0: A }, done([A, 'easy'], [A, 'easy', 1]))).toEqual([])
    expect(suggest({ 0: A }, done([A, 'easy', 1], [A, 'easy']))).toEqual([])
    expect(suggest({ 0: A }, done([A, 'easy'], [A, 'hard']))).toEqual([])
    expect(suggest({ 0: A }, done([A, 'hard'], [A, 'easy']))).toEqual([])
    expect(suggest({ 0: A }, done([A, 'hard'], [A, 'easy'], [A, 'right']))).toHaveLength(1)
  })
  it('hareketin olmadığı antrenman arayı bozmaz', () =>
    expect(suggest({ 0: A }, done([A, 'easy'], [workout(['squat', 10]), 'hard'], [A, 'easy']))).toHaveLength(1))
  it('yarıda bırakılıp yapılmayan setler eksik sayılır', () => {
    const runs = done([A, 'easy'], [A, 'easy'])
    expect(suggest({ 0: A }, { ...runs, sets: runs.sets.slice(0, -1) })).toEqual([])
  })
  it('hedef artınca yeni hedef iki kez tamamlanmadan yeniden önermez', () => {
    const next = workout(['sinav', 12])
    expect(suggest({ 0: next }, done([A, 'easy'], [A, 'easy']))).toEqual([])
    expect(suggest({ 0: next }, done([A, 'easy'], [A, 'easy'], [next, 'easy'], [next, 'easy']))).toHaveLength(1)
  })
  it('günlerin hedefi farklıysa her hedef kendi geçmişiyle değerlendirilir', () => {
    const B = workout(['sinav', 8])
    expect(suggest({ 0: A, 2: B }, done([A, 'easy'], [B, 'easy'])).map((s) => s.id)).toEqual(['sinav:8'])
    expect(suggest({ 0: A, 2: B }, done([A, 'easy'], [B, 'easy'], [A, 'easy'])).map((s) => s.id)).toEqual(['sinav:10', 'sinav:8'])
  })
  it('programdan çıkan ve esneme hareketi için önermez', () => {
    expect(suggest({ 0: workout(['squat', 10]) }, done([A, 'easy'], [A, 'easy']))).toEqual([])
    const stretch = workout(['kedi-deve', 10])
    expect(suggest({ 0: stretch }, done([stretch, 'easy'], [stretch, 'easy']))).toEqual([])
  })
  it('"şimdi değil" denince sonraki antrenmana kadar susar', () => {
    const runs = done([A, 'easy'], [A, 'easy'])
    runs.sessions[1]!.declined = ['sinav:10']
    expect(suggest({ 0: A }, runs)).toEqual([])
    const more = done([A, 'easy'], [A, 'easy'], [A, 'easy'])
    more.sessions[1]!.declined = ['sinav:10']
    expect(suggest({ 0: A }, more)).toHaveLength(1)
  })
})

describe('zor alternatif', () => {
  const twice = (w: Workout, more: Partial<ProgressData> = {}) => suggest({ 0: w }, done([w, 'easy'], [w, 'easy']), more)[0]!.options
  it('hedef yeterince büyüyünce öne geçer, artış seçeneği de kalır', () =>
    expect(twice(workout(['sinav', 15]))).toEqual([{ exerciseId: 'elmas-sinav', target: 8 }, { exerciseId: 'sinav', target: 17 }]))
  it('olmayan ekipmanı istemez', () => {
    expect(twice(workout(['bench-dip', 15]), { profile: profile({ equipment: ['parallel'] }) })[0]!.exerciseId).toBe('paralel-dip')
    expect(twice(workout(['barfiks', 15]), { profile: profile() })[0]!.exerciseId).toBe('genis-barfiks')
  })
  it('zorluk birden sıçrayacaksa yalnızca artış önerir', () => {
    expect(twice(workout(['bench-dip', 15]), { profile: profile() })).toEqual([{ exerciseId: 'bench-dip', target: 17 }])
    expect(twice(workout(['tek-bacak-glute-bridge', 20]))).toEqual([{ exerciseId: 'tek-bacak-glute-bridge', target: 22 }])
  })
  it('zıplama önerilmemesi gerekene zıplama önermez', () => {
    const w = workout(['squat', 20])
    expect(twice(w, { profile: profile() })[0]!.exerciseId).toBe('jump-squat')
    expect(twice(w, { profile: profile({ age: 55 }) })[0]!.exerciseId).toBe('bulgarian-split-squat')
  })
  it('aynı antrenmanda zaten olan hareketi önermez', () =>
    expect(twice(workout(['sinav', 15], ['elmas-sinav', 8]))[0]!.exerciseId).toBe('archer-sinav'))
  it('en zor basamakta yalnızca artış önerir', () =>
    expect(twice(workout(['pistol-squat', 20]))).toEqual([{ exerciseId: 'pistol-squat', target: 22 }]))
})

it('uygulama yalnızca o hareketi ve hedefi değiştirir', () => {
  const w = workout(['sinav', 10], ['sinav', 8], ['squat', 10])
  const [s] = suggest({ 0: A }, done([A, 'easy'], [A, 'easy']))
  const next = applyTo(w, s!, s!.options[0]!)
  expect(next.blocks.map((b) => b.items[0])).toEqual([{ exerciseId: 'sinav', target: 12 }, { exerciseId: 'sinav', target: 8 }, { exerciseId: 'squat', target: 10 }])
  expect(next.blocks[0]).toMatchObject({ sets: 3, rest: 60 })
  expect(w.blocks[0]!.items[0]!.target).toBe(10)
})
