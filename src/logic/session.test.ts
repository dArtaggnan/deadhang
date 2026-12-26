import { describe, expect, it } from 'vitest'
import { exerciseById } from '../data/exercises'
import { TEMPLATES, WARMUP_MOVES } from '../data/templates'
import { progressOn, type Entry, type Goal, type GoalVersion } from './goals'
import {
  beginTimed, currentStep, endEarly, extendRest, finishSet, newRecords, pause, remainingMs, resume, settle, skip,
  startSession, stepsOf, summarize, type Session, type SetLog,
} from './session'
import { buildSteps, estimateSeconds, formatRest, workoutOn, type Block, type PlanDay, type Workout } from './workout'

const block = (over: Partial<Block> & Pick<Block, 'items'>): Block => ({ id: 'b', kind: 'single', sets: 2, rest: 60, transition: 10, ...over })
const pushups = block({ items: [{ exerciseId: 'sinav', target: 10 }] })
const plank = block({ items: [{ exerciseId: 'plank', target: 30 }], sets: 1 })
const workout = (blocks: Block[], warmup = 0): Workout => ({ name: 'Deneme', warmup, blocks })
const T = new Date(2026, 11, 28, 18, 0, 0).getTime()
const s = (n: number) => T + n * 1000
const start = (w: Workout) => startSession('o', w, T)
const show = (w: Workout) => buildSteps(w).map((x) => (x.type === 'set' ? `${x.exerciseId}${x.round}/${x.rounds}` : `${x.type}${x.seconds}`))

describe('adımlar', () => {
  it('tek hareket: setler arası ve blok sonrası dinlenme var, sonda yok', () =>
    expect(show(workout([pushups, plank], 120))).toEqual(['warmup120', 'sinav1/2', 'rest60', 'sinav2/2', 'rest60', 'plank1/1']))
  const two = [{ exerciseId: 'sinav', target: 10 }, { exerciseId: 'squat', target: 10 }]
  it('süper set: hareketler arasında dinlenme yok', () =>
    expect(show(workout([block({ kind: 'superset', items: two })]))).toEqual(['sinav1/2', 'squat1/2', 'rest60', 'sinav2/2', 'squat2/2']))
  it('devre: hareketler arasında kısa geçiş var', () =>
    expect(show(workout([block({ kind: 'circuit', items: two })]))).toEqual([
      'sinav1/2', 'rest10', 'squat1/2', 'rest60', 'sinav2/2', 'rest10', 'squat2/2']))
  it('dinlenme 0 ise adım açılmaz', () => expect(show(workout([{ ...pushups, rest: 0 }]))).toEqual(['sinav1/2', 'sinav2/2']))
  it('tahmini süre ısınma, set ve dinlenmeyi toplar', () =>
    expect(estimateSeconds(workout([pushups, plank], 120))).toBe(120 + 35 + 60 + 35 + 60 + 38))
  it('dinlenme yazımı', () => expect([45, 60, 90, 120].map(formatRest)).toEqual(['45 sn', '1 dk', '1:30 dk', '2 dk']))
})

describe('şablonlar', () => {
  it.each(TEMPLATES.map((t) => [t.name, t] as const))('%s geçerli', (_n, t) => {
    for (const w of t.workouts) {
      expect(buildSteps(w).length).toBeGreaterThan(5)
      expect(new Set(w.blocks.map((b) => b.id)).size).toBe(w.blocks.length)
    }
    for (const i of Object.values(t.days ?? {})) expect(t.workouts[i]).toBeDefined()
  })
  it('kısa antrenman yaklaşık 10 dakika, gün sayıları adındaki gibi', () => {
    const find = (id: string) => TEMPLATES.find((t) => t.id === id)!
    expect(Math.round(estimateSeconds(find('kisa').workouts[0]!) / 60)).toBe(10)
    expect(Object.keys(find('tum-vucut').days!)).toHaveLength(3)
    expect(Object.keys(find('ust-alt').days!)).toHaveLength(4)
    // Yazılan ekipman, hareketlerin gerçekten gerektirdiğiyle uyuşur
    const equipment = (id: string) => new Set(find(id).workouts.flatMap((w) => w.blocks.flatMap((x) => x.items.map((i) => exerciseById(i.exerciseId)!.equipment))))
    expect([...equipment('ekipmansiz')]).toEqual(['none'])
    expect([...equipment('kisa')]).toEqual(['none'])
    for (const id of ['tum-vucut', 'ust-alt']) expect([...equipment(id)].sort()).toEqual(['bar', 'none'])
    for (const id of WARMUP_MOVES) expect(exerciseById(id)?.category).toBe('mobility')
  })
})

describe('sayaç', () => {
  const resting = () => finishSet(start(workout([pushups, plank])), s(20)).session

  it('kalan süre zaman damgasından hesaplanır', () => {
    const r = resting()
    expect(remainingMs(r, s(20))).toBe(60_000)
    expect(remainingMs(r, s(65.4))).toBe(14_600)
    expect(remainingMs(r, s(500))).toBe(0)
  })
  it('+15 sn uzatır, duraklatma süreyi dondurur, sürdürünce kaldığı yerden akar', () => {
    let r = extendRest(resting(), 15)
    expect(remainingMs(r, s(30))).toBe(65_000)
    r = pause(r, s(30))
    expect(remainingMs(r, s(900))).toBe(65_000)
    expect(settle(r, s(900)).session).toBe(r)
    r = resume(r, s(900))
    expect(remainingMs(r, s(910))).toBe(55_000)
  })
  it('atlayınca sıradaki sete geçer; sette atlama bir şey yapmaz', () => {
    const next = skip(resting(), s(25))
    expect(currentStep(next)).toMatchObject({ type: 'set', round: 2 })
    expect(skip(next, s(26))).toBe(next)
  })
  it('süre dolunca kendiliğinden ilerler, tekrarlı sette kullanıcıyı bekler', () => {
    const { session, logs } = settle(resting(), s(4000))
    expect(currentStep(session)).toMatchObject({ type: 'set', round: 2 })
    expect(session.stepAt).toBe(s(80)) // tam dolduğu an
    expect(logs).toEqual([])
  })
  it('süreli set: hazırlık 3 sn, sonra geri sayım, bitince kayıt ve dinlenme', () => {
    const w = workout([{ ...plank, sets: 2 }])
    const begun = beginTimed(start(w), s(5))
    expect(remainingMs(start(w), s(5))).toBeNull()
    expect(remainingMs(begun, s(5))).toBe(33_000)
    expect(settle(begun, s(37.9)).logs).toEqual([])
    // Ekran 60 saniye kilitli kaldı: plank 38'de bitti, dinlenme o andan sayılıyor
    const { session, logs } = settle(begun, s(65))
    expect(logs).toMatchObject([{ exerciseId: 'plank', amount: 30, at: s(38) }])
    expect(remainingMs(session, s(65))).toBe(33_000)
  })
  it('süreli set erken biterse tutulan süre yazılır; hazırlıkta biterse 0', () => {
    const begun = beginTimed(start(workout([plank])), s(0))
    expect(finishSet(begun, s(15.8)).logs[0]!.amount).toBe(12)
    expect(finishSet(begun, s(2)).logs[0]!.amount).toBe(0)
  })
  it('duraklatılan süreli set baştan başlar', () => {
    const p = pause(beginTimed(start(workout([plank])), s(0)), s(10))
    expect(resume(p, s(50)).begunAt).toBeNull()
  })
})

describe('oturum sonu', () => {
  it('son setle biter; toplam süre duraklamayı ve açık unutmayı saymaz', () => {
    let x: Session = start(workout([pushups]))
    x = finishSet(x, s(30)).session // 30 sn
    x = resume(pause(x, s(40)), s(1040)) // 10 sn dinlendi, duraklattı
    x = skip(x, s(1050)) // 10 sn daha: toplam 50
    x = finishSet(x, s(1050 + 7200)).session // telefon 2 saat açık kaldı: en çok 10 dk
    expect(x).toMatchObject({ status: 'done', activeMs: (50 + 600) * 1000, finishedAt: s(8250) })
    expect(settle(x, s(9999)).session).toBe(x)
    expect(stepsOf(x)[x.step]).toBeUndefined()
  })
  it('erken bitirme o ana kadarki süreyi korur', () =>
    expect(endEarly(start(workout([pushups])), s(90))).toMatchObject({ status: 'done', activeMs: 90_000 }))

  const log = (exerciseId: string, amount: number, day = '2026-12-28'): SetLog =>
    ({ id: `${Math.random()}`, sessionId: 'o', day, exerciseId, step: 0, target: 10, amount, at: 0 })
  it('özet tekrar ve saniyeyi ayrı toplar, yapılmayan seti saymaz', () =>
    expect(summarize([log('sinav', 10), log('sinav', 8), log('plank', 30), log('squat', 0)])).toEqual({ sets: 3, reps: 18, seconds: 30 }))
  it('rekor yalnızca önceki en iyi geçilince', () => {
    const earlier = [log('sinav', 12), log('plank', 40)]
    expect(newRecords([log('sinav', 14), log('sinav', 13), log('plank', 40), log('squat', 20)], earlier))
      .toEqual([{ exerciseId: 'sinav', amount: 14, before: 12 }])
  })

  it('antrenman tekrarı hedefe bir kez, yalnızca seçilen harekete ve güne göre sayılır', () => {
    const goal: Goal = { id: 'g', kind: 'movement', name: 'Şınav', unit: 'tekrar', quickAdds: [], exerciseIds: ['sinav'], createdAt: 0, archivedFrom: null }
    const version: GoalVersion = { id: 'v', goalId: 'g', from: '2026-12-01', target: 50, weekdays: [0, 1, 2, 3, 4, 5, 6] }
    const entry: Entry = { id: 'e', goalId: 'g', day: '2026-12-28', amount: 10, at: 0 }
    const sets = [log('sinav', 12), log('sinav', 8), log('squat', 15), log('sinav', 99, '2026-12-27')]
    expect(progressOn([goal], [version], [entry], sets, '2026-12-28')).toMatchObject([{ total: 30, fromWorkout: 20, done: false }])
    expect(progressOn([{ ...goal, kind: 'custom' }], [version], [entry], sets, '2026-12-28')).toMatchObject([{ total: 10 }])
  })
})

describe('program', () => {
  it('değişiklik bugünden başlar, geçmiş gün eski antrenmanı gösterir', () => {
    const plan: PlanDay[] = [
      { id: '1', weekday: 0, from: '2026-12-01', workout: workout([pushups]) },
      { id: '2', weekday: 0, from: '2026-12-20', workout: null },
      { id: '3', weekday: 1, from: '2026-12-01', workout: workout([plank]) },
    ]
    expect(workoutOn(plan, 0, '2026-12-14')?.blocks[0]).toBe(pushups)
    expect(workoutOn(plan, 0, '2026-12-28')).toBeNull()
    expect(workoutOn(plan, 0, '2026-11-30')).toBeNull()
  })
})
