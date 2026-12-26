import { addDays, fromDay, toDay, weekdayOf, type Day } from './day'
import { progressOn, type Entry, type Goal, type GoalProgress, type GoalVersion } from './goals'
import { formatNumber } from './number'
import type { Session, SetLog } from './session'
import { estimateSeconds, formatMinutes, workoutOn, type PlanDay } from './workout'

/** Hatırlatma ayarları; tek satır. Bildirimin açık olması cihaza özeldir, burada durmaz (`push.ts`). */
export interface Reminders {
  id: 'me'
  water: boolean
  /** Son su kaydından sonra beklenecek süre, dakika */
  waterGap: number
  goals: boolean
  /** Günün kalan hedeflerinin hatırlatılacağı saat, SS:DD */
  goalsAt: string
  workouts: boolean
  /** Haftanın günü -> antrenmanın başlama saati, SS:DD */
  times: Partial<Record<number, string>>
}

export const DEFAULT_REMINDERS: Reminders = {
  id: 'me', water: true, waterGap: 150, goals: true, goalsAt: '19:00', workouts: true, times: {},
}

/** Su bu saatler arasında hatırlatılır; gece bildirim gelmez */
export const WATER_FROM = '09:00'
export const WATER_TO = '21:00'
const SLEEP_AT = '10:00'
/** Antrenmandan kaç dakika önce */
export const LEAD = 5
/** Uygulama hiç açılmazsa hedef hatırlatmaları 3, antrenmanlar 14 gün sonra kendiliğinden susar */
const GOAL_DAYS = 3
const WORKOUT_DAYS = 14

export interface ReminderItem {
  at: number
  title: string
  body: string
  tag: string
  path: string
}

export interface ReminderData {
  goals: Goal[]
  versions: GoalVersion[]
  entries: Entry[]
  sets: SetLog[]
  plan: PlanDay[]
  sessions: Session[]
}

export const isTime = (v: unknown): v is string => typeof v === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(v)

/** Günün verilen yerel saati */
function momentOf(day: Day, time: string): number {
  const [h = 0, m = 0] = time.split(':').map(Number)
  const date = fromDay(day)
  date.setHours(h, m, 0, 0)
  return date.getTime()
}

const remaining = ({ goal, total, target }: GoalProgress) =>
  goal.kind === 'calories' ? `${goal.name}: henüz kayıt yok` : `${goal.name}: ${formatNumber(target - total)} ${goal.unit} kaldı`

/**
 * Bundan sonra gösterilecek bildirimler, zaman sırasıyla. Her kayıtta baştan hesaplanır:
 * su girilince sıradaki su hatırlatması ileri kayar, hedef tamamlanınca o günkü hatırlatması düşer.
 */
export function planReminders(settings: Reminders, data: ReminderData, now: number): ReminderItem[] {
  const { goals, versions, entries, sets, plan, sessions } = data
  const today = toDay(new Date(now))
  const items: ReminderItem[] = []

  for (let ahead = 0; ahead < WORKOUT_DAYS; ahead++) {
    const day = addDays(today, ahead)
    const weekday = weekdayOf(day)
    const time = settings.times[weekday]
    const workout = workoutOn(plan, weekday, day)
    if (settings.workouts && time && workout?.blocks.length && !sessions.some((s) => s.day === day)) {
      items.push({
        at: momentOf(day, time) - LEAD * 60_000, title: `Antrenman ${LEAD} dakika sonra`,
        body: `${workout.name}, saat ${time}, ${formatMinutes(estimateSeconds(workout))}.`, tag: 'antrenman', path: '/',
      })
    }
    if (ahead >= GOAL_DAYS) continue

    const open = progressOn(goals, versions, entries, sets, day).filter((p) => !p.done)
    const water = open.find((p) => p.goal.kind === 'water')
    if (settings.water && water) {
      const last = entries.reduce((max, e) => (e.day === day && e.goalId === water.goal.id ? Math.max(max, e.at) : max), 0)
      const end = momentOf(day, WATER_TO)
      const gap = settings.waterGap * 60_000
      for (let at = Math.max(last, momentOf(day, WATER_FROM)) + gap; at <= end; at += gap) {
        items.push({
          at, title: 'Su molası', tag: 'su', path: '/',
          body: water.total > 0
            ? `Bir süredir su girmedin. Bugün ${formatNumber(water.total)} / ${formatNumber(water.target)} ${water.goal.unit}.`
            : 'Bugün henüz su girmedin. Bir bardakla başlayabilirsin.',
        })
      }
    }
    if (!settings.goals) continue
    const sleep = open.find((p) => p.goal.kind === 'sleep' && p.total === 0)
    if (sleep) items.push({ at: momentOf(day, SLEEP_AT), title: 'Dün gece kaç saat uyudun?', body: 'Uykunu girmek için dokun.', tag: 'uyku', path: '/' })
    // Yemek yemeye veya yememeye yönlendirilmez: kalori yalnızca hiç kayıt yoksa anılır
    const rest = open.filter((p) => p.goal.kind !== 'water' && p.goal.kind !== 'sleep' && (p.goal.kind !== 'calories' || p.total === 0))
    if (rest.length > 0) {
      const more = rest.length > 3 ? ` ve ${rest.length - 3} hedef daha` : ''
      items.push({ at: momentOf(day, settings.goalsAt), title: 'Bugünün hedefleri', body: `${rest.slice(0, 3).map(remaining).join(', ')}${more}.`, tag: 'hedef', path: '/' })
    }
  }
  return items.filter((i) => i.at > now).sort((a, b) => a.at - b.at)
}
