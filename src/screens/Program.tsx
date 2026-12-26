import { useLiveQuery } from 'dexie-react-hooks'
import { useState } from 'react'
import { Icon } from '../components/Icon'
import { Page } from '../components/Page'
import { Suggestions } from '../components/Suggestions'
import { Sheet } from '../components/Sheet'
import { useToast } from '../components/Toast'
import { TEMPLATES, type Template } from '../data/templates'
import { db, planUndo, savePlanDay, saveWeek } from '../db/db'
import { WEEKDAYS, WEEKDAYS_SHORT, weekdayOf, type Day } from '../logic/day'
import { estimateSeconds, exerciseCount, formatMinutes, workoutOn, copyWorkout, type Workout } from '../logic/workout'
import { returnTo } from '../router'
import { useReminders } from '../useReminders'

export const ALL_DAYS = [0, 1, 2, 3, 4, 5, 6]
export const workoutLine = (w: Workout) =>
  w.blocks.length === 0 ? 'Henüz hareket yok' : `${exerciseCount(w)} hareket, ${formatMinutes(estimateSeconds(w))}`

/** Haftanın bugünkü geçerli hâli: gün -> antrenman veya null (dinlenme) */
export const useWeek = (today: Day) =>
  useLiveQuery(async () => {
    const plan = await db.planDays.toArray()
    return ALL_DAYS.map((d) => workoutOn(plan, d, today))
  }, [today])

export function Program({ today }: { today: Day }) {
  const week = useWeek(today)
  const times = useReminders()?.times
  const empty = week?.every((w) => !w)
  return (
    <Page title="Program">
      {week && (
        <>
          <Suggestions today={today} />
          <ul className="link-list week">
            {week.map((w, d) => (
              <li key={d} className={d === weekdayOf(today) ? 'today' : undefined}>
                <a href={`#/program/${d}`} aria-label={`${WEEKDAYS[d]}: ${w ? w.name : 'Dinlenme'}`}>
                  <span className="week-day">{WEEKDAYS_SHORT[d]}</span>
                  <span>
                    {w ? <b>{w.name}</b> : <span className="note">Dinlenme</span>}
                    {w && <small>{times?.[d] && `${times[d]}, `}{workoutLine(w)}</small>}
                  </span>
                  <Icon name="next" />
                </a>
              </li>
            ))}
          </ul>
          <div className="stack">
            <a className={empty ? 'button primary' : 'button'} href="#/profil/plan">Bana göre program</a>
            <a className="button" href="#/program/hazir">Hazır programlar</a>
          </div>
        </>
      )}
    </Page>
  )
}

export function Templates({ today }: { today: Day }) {
  const week = useWeek(today)
  const [picking, setPicking] = useState<Workout | null>(null)
  const toast = useToast()

  async function applyWeek(t: Template) {
    const undo = await planUndo()
    await saveWeek(Object.fromEntries(Object.entries(t.days!).map(([d, i]) => [d, t.workouts[i]!])), today)
    returnTo('/program')
    toast({ text: 'Haftalık program değişti', undo })
  }

  async function applyDay(workout: Workout, weekday: number) {
    const undo = await planUndo()
    await savePlanDay(weekday, copyWorkout(workout), today)
    setPicking(null)
    returnTo('/program')
    toast({ text: `${WEEKDAYS[weekday]}: ${workout.name}`, undo })
  }

  return (
    <Page title="Hazır programlar" back="/program">
      <p className="note">Kullandığın programın her gününü sonradan düzenleyebilirsin.</p>
      <ul className="templates">
        {TEMPLATES.map((t) => (
          <li key={t.id}>
            <h2>{t.name}</h2>
            <p className="note">{t.description}</p>
            <ul>
              {t.days
                ? Object.entries(t.days).map(([d, i]) => (
                    <li key={d}><b>{WEEKDAYS_SHORT[Number(d)]}</b> {t.workouts[i]!.name}, {formatMinutes(estimateSeconds(t.workouts[i]!))}</li>
                  ))
                : <li>{workoutLine(t.workouts[0]!)}</li>}
            </ul>
            {t.days ? (
              <>
                {week?.some((w) => w) && <p className="note">Şu anki haftanın tamamının yerine geçer.</p>}
                <button className="button" onClick={() => void applyWeek(t)} aria-label={`${t.name} programını kullan`}>Bu programı kullan</button>
              </>
            ) : (
              <button className="button" onClick={() => setPicking(t.workouts[0]!)}>Gün seç</button>
            )}
          </li>
        ))}
      </ul>
      {picking && week && (
        <DaySheet title="Hangi güne?" week={week} onPick={(d) => void applyDay(picking, d)} onClose={() => setPicking(null)} replaces />
      )}
    </Page>
  )
}

/** Kopyalama, taşıma ve hazır antrenman için gün seçimi. */
export const DaySheet = ({ title, week, except, replaces, onPick, onClose }: {
  title: string
  week: (Workout | null)[]
  except?: number
  /** Dolu günün antrenmanı silinip yerine yenisi mi gelir */
  replaces?: boolean
  onPick: (weekday: number) => void
  onClose: () => void
}) => (
  <Sheet title={title} onClose={onClose}>
    <ul className="link-list pick">
      {ALL_DAYS.filter((d) => d !== except).map((d) => (
        <li key={d}>
          <button onClick={() => onPick(d)}>
            <b>{WEEKDAYS[d]}</b>
            <small>{!week[d] ? 'Dinlenme' : replaces ? `${week[d].name} yerine geçer` : `${week[d].name} ile yer değiştirir`}</small>
          </button>
        </li>
      ))}
    </ul>
  </Sheet>
)
