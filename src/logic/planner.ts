import type { MetricId } from './profile'
import type { Block, Item, Workout } from './workout'

export interface PlanInput {
  age: number
  height: number
  equipment: ('bar' | 'parallel')[]
  days: number
  /** Ölçülerin son değerleri; bilinmeyen hareket en kolay basamaktan başlar */
  latest: Partial<Record<MetricId, number>>
}
export interface MadePlan {
  week: Record<number, Workout>
  /** Her bilinen değerin programda hangi harekete dönüştüğü */
  starts: { metric: MetricId; known: number | undefined; exerciseId: string; target: number }[]
  notes: string[]
}

/** Setler en fazla tekrarın yaklaşık üçte ikisinden başlar; her sette biraz pay kalır. */
const EFFORT = 0.65

/**
 * `factor`: hareketin, bilinen harekete göre yaklaşık zorluk payı (elmas şınavda yapılabilen tekrar ≈ şınavın 0,7'si).
 */
const share = (max: number, factor: number, low: number, high: number) =>
  Math.min(high, Math.max(low, Math.round(max * factor * EFFORT)))
/** Saniyeler 5'in katına yuvarlanır */
const hold = (max: number, factor: number, low: number, high: number) =>
  Math.min(high, Math.max(low, Math.round((max * factor * EFFORT) / 5) * 5))

const it = (exerciseId: string, target: number): Item => ({ exerciseId, target })

/** Her listede hareketler önem sırasıyla durur: ilki asıl, sonrakiler tamamlayıcı. */
function pushMoves(max: number, parallel: boolean): Item[] {
  const dip = parallel && max >= 20 ? [it('paralel-dip', share(max, 0.5, 4, 15))] : []
  if (max < 1) return [it('egimli-sinav', 6), it('duvar-sinavi', 10)]
  if (max < 5) return [it('diz-sinavi', share(max, 2, 4, 10)), it('egimli-sinav', 8)]
  if (max < 15) return [it('sinav', share(max, 1, 3, 10)), it('egimli-sinav', share(max, 1.8, 8, 15)), it('bench-dip', share(max, 0.9, 5, 12))]
  if (max < 30) return [it('sinav', share(max, 1, 9, 20)), ...dip, it('genis-sinav', share(max, 0.9, 8, 18)), it('bench-dip', share(max, 0.8, 8, 15))]
  if (max < 45) return [it('elmas-sinav', share(max, 0.7, 10, 20)), ...dip, it('decline-sinav', share(max, 0.75, 10, 20)), it('pike-sinav', share(max, 0.4, 6, 12))]
  return [it('archer-sinav', share(max, 0.3, 6, 12)), ...dip, it('decline-sinav', share(max, 0.75, 15, 25)), it('pike-sinav', share(max, 0.4, 8, 15))]
}

function pullMoves(max: number, bar: boolean): Item[] {
  if (!bar) return [it('superman', 10), it('bird-dog', 10)]
  if (max < 1) return [it('negatif-barfiks', 3), it('scapular-pull-up', 6), it('dead-hang', 15)]
  if (max < 3) return [it('negatif-barfiks', 4), it('scapular-pull-up', 8), it('dead-hang', 20)]
  if (max < 8) return [it('barfiks', share(max, 1, 2, 5)), it('chin-up', share(max, 1.1, 2, 6)), it('scapular-pull-up', 8)]
  if (max < 15) return [it('barfiks', share(max, 1, 5, 10)), it('chin-up', share(max, 1.1, 5, 10)), it('genis-barfiks', share(max, 0.8, 4, 8))]
  return [it('genis-barfiks', share(max, 0.8, 7, 15)), it('l-sit-barfiks', share(max, 0.6, 5, 12)), it('chin-up', share(max, 1.1, 9, 15))]
}

function legMoves(known: number | undefined, calm: boolean): Item[] {
  const max = known ?? 10
  if (max < 5) return [it('duvar-oturusu', 15), it('glute-bridge', 8), it('calf-raise', 10)]
  if (max < 15) return [it('squat', share(max, 1, 3, 10)), it('glute-bridge', 10), it('calf-raise', 12)]
  if (max < 40) return [it('squat', share(max, 1, 10, 20)), it('geri-lunge', share(max, 0.5, 6, 12)), it('glute-bridge', 15), it('calf-raise', 15)]
  return [
    it('bulgarian-split-squat', share(max, 0.25, 6, 12)),
    calm ? it('yan-lunge', share(max, 0.35, 8, 14)) : it('jump-squat', share(max, 0.3, 8, 15)),
    it('tek-bacak-glute-bridge', 10), it('calf-raise', 20),
  ]
}

function coreMoves(known: number | undefined, bar: boolean): Item[] {
  const max = known ?? 15
  if (max < 10) return [it('dead-bug', 8), it('crunch', 8)]
  if (max < 20) return [it('plank', hold(max, 1, 5, 15)), it('dead-bug', 8)]
  if (max < 60) return [it('plank', hold(max, 1, 15, 40)), it('leg-raise', 8)]
  if (max < 120) return [it('hollow-hold', hold(max, 0.35, 15, 30)), it('leg-raise', 12)]
  return [it('hollow-hold', hold(max, 0.35, 25, 45)), bar ? it('asili-diz-cekme', 8) : it('leg-raise', 15)]
}

/** Haftada gün sayısı -> hangi günler (0 = Pazartesi) */
const DAYS: Record<number, number[]> = { 2: [0, 3], 3: [0, 2, 4], 4: [0, 1, 3, 4], 5: [0, 1, 2, 4, 5] }
export const DAY_OPTIONS = Object.keys(DAYS).map(Number)

/** Eklemlere daha nazik program: zıplama yok, dinlenme ve ısınma uzun */
export const isCalm = ({ age, height, weight }: { age: number; height: number; weight: number | undefined }) =>
  age >= 50 || (!!weight && weight / (height / 100) ** 2 >= 30)

/**
 * Kişinin bilgilerinden haftalık program çıkarır. Rastgelelik yoktur: aynı bilgi aynı programı verir.
 * Kilo ve boy yalnızca zıplamayı ve dinlenmeyi ayarlar; kilo verme amacı güdülmez.
 */
export function makePlan(input: PlanInput): MadePlan {
  const { latest, equipment, age, height } = input
  const [bar, parallel] = [equipment.includes('bar'), equipment.includes('parallel')]
  const calm = isCalm({ age, height, weight: latest.weight })
  const [pushups, pullups, squats] = [latest.sinav ?? 0, latest.barfiks ?? 0, latest.squat ?? 0]
  const push = pushMoves(pushups, parallel)
  const pull = pullMoves(pullups, bar)
  const legs = legMoves(latest.squat, calm)
  const core = coreMoves(latest.plank, bar)

  const extra = calm ? 30 : 0
  const single = (item: Item, sets: number, rest: number): Block => ({
    id: item.exerciseId, kind: 'single', sets, rest: rest + extra, transition: 15, items: [item],
  })
  const warmup = calm ? 300 : 180
  /** Yeni başlayanda haftalık yük düşük tutulur */
  const sets = pushups < 5 || squats < 15 ? 3 : 4
  const full = (label: string, i: 0 | 1): Workout => ({
    name: `Tüm vücut ${label}`, warmup,
    blocks: [single(legs[i]!, 3, 75), single(push[i]!, 3, 75), single(pull[i]!, 3, 90), single(core[i]!, 3, 45)],
  })
  const upper: Workout = {
    name: 'Üst vücut', warmup,
    blocks: [
      single(pull[0]!, sets, 105), single(push[0]!, sets, 90), single(pull[1]!, 3, 90), single(push[1]!, 3, 75),
      ...(push[2] && sets === 4 ? [single(push[2], 2, 75)] : []),
    ],
  }
  const lower: Workout = {
    name: 'Alt vücut ve karın', warmup,
    blocks: [
      single(legs[0]!, sets, 90), single(legs[1]!, 3, 75), single(legs[2]!, 3, 60),
      { id: 'karin', kind: 'superset', sets: 3, rest: 60 + extra, transition: 15, items: [core[1]!, core[0]!] },
    ],
  }

  const on = DAYS[input.days] ?? DAYS[3]!
  const [a, b] = [full('A', 0), full('B', 1)]
  const order = { 2: [a, b], 3: [a, b, a], 4: [upper, lower, upper, lower], 5: [upper, lower, a, upper, lower] }[on.length]!

  const starts = ([['sinav', push], ['barfiks', pull], ['squat', legs], ['plank', core]] as const).flatMap(([metric, moves]) =>
    metric === 'barfiks' && !bar ? [] : [{ metric, known: latest[metric], ...moves[0]! }])
  const notes = [
    ...(bar ? [] : ['Barfiks barı işaretli olmadığı için sırt yerde çalışıyor. Bar edinince bilgilerinden işaretle.']),
    ...(calm ? ['Zıplama yok; ısınma ve dinlenme daha uzun.'] : []),
  ]
  return { week: Object.fromEntries(on.map((d, i) => [d, order[i]!])), starts, notes }
}
