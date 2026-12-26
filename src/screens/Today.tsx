import { useLiveQuery } from 'dexie-react-hooks'
import { useState } from 'react'
import { Icon } from '../components/Icon'
import { useToast } from '../components/Toast'
import { activeSession, addEntry, beginSession, changeSession, db, removeEntry } from '../db/db'
import { fromDay, WEEKDAYS, weekdayOf, type Day } from '../logic/day'
import { progressOn, type Goal, type GoalProgress } from '../logic/goals'
import { formatNumber } from '../logic/number'
import { currentStep, resume, summarize, type Session, type Summary } from '../logic/session'
import { formatClock, workoutOn, type Workout } from '../logic/workout'
import { go } from '../router'
import { unlockSound } from '../sound'
import { EntrySheet } from './EntrySheet'
import { workoutLine } from './Program'

const dateFormat = new Intl.DateTimeFormat('tr-TR', { day: 'numeric', month: 'long' })

export function Today({ today }: { today: Day }) {
  const [sheet, setSheet] = useState<{ id: string; typing: boolean } | null>(null)
  const toast = useToast()
  const data = useLiveQuery(async () => {
    const [goals, versions, entries, sets, plan, active, finished] = await Promise.all([
      db.goals.toArray(),
      db.goalVersions.toArray(),
      db.entries.where('day').equals(today).toArray(),
      db.sets.where('day').equals(today).toArray(),
      db.planDays.toArray(),
      activeSession(),
      db.sessions.where('day').equals(today).filter((s) => s.status === 'done').sortBy('startedAt'),
    ])
    const hasGoals = goals.some((g) => !g.archivedFrom || today < g.archivedFrom)
    const last = finished.at(-1)
    const training: Training = {
      active,
      workout: workoutOn(plan, weekdayOf(today), today),
      planned: plan.some((p) => p.workout),
      done: last && { session: last, summary: summarize(await db.sets.where('sessionId').equals(last.id).toArray()) },
    }
    return { list: progressOn(goals, versions, entries, sets, today), entries, hasGoals, training }
  }, [today])

  async function add(goal: Goal, amount: number) {
    const id = await addEntry(goal.id, today, amount)
    toast({ text: `${goal.name}: +${formatNumber(amount)} ${goal.unit}`, undo: () => removeEntry(id) })
  }

  const firstRun = data && !data.hasGoals && !data.training.planned && !data.training.active
  const list = data?.list ?? []
  const open = list.find((p) => p.goal.id === sheet?.id)
  const done = list.filter((p) => p.done).length

  return (
    <>
      <header className="hero today-hero">
        <div className="hero-row">
          <div>
            <p>{dateFormat.format(fromDay(today))}</p>
            <h1>{WEEKDAYS[weekdayOf(today)]}</h1>
          </div>
          <a className="icon-button" href="#/ayarlar" aria-label="Ayarlar">
            <Icon name="settings" />
          </a>
        </div>
        {list.length > 0 && (
          <div className="day-bar">
            <div aria-hidden="true">
              {list.map((p) => (
                <span key={p.goal.id}><i style={{ transform: `scaleX(${p.ratio})` }} /></span>
              ))}
            </div>
            <p>{done} / {list.length} hedef tamam</p>
          </div>
        )}
      </header>
      <main className="page">
        {data && !firstRun && <TrainingCard {...data.training} />}
      {data && list.length > 0 && (
        <>
          <div className="section-head">
            <h2>Hedefler</h2>
            <a href="#/hedefler">Düzenle</a>
          </div>
          <ul className="goals">
            {list.map((p) => (
              <GoalRow key={p.goal.id} progress={p} onAdd={add} onOpen={(typing) => setSheet({ id: p.goal.id, typing })} />
            ))}
          </ul>
        </>
      )}

      {data && list.length === 0 && (
        <section className="empty">
          {data.hasGoals ? (
            <>
              <h2>Bugün için planlı hedef yok</h2>
              <a className="button" href="#/hedefler">Hedefleri gör</a>
            </>
          ) : (
            <>
              <h2>İlk hedefini ekle</h2>
              <p>Su, yürüyüş, uyku, şınav ya da kendi belirlediğin bir şey. İlerlemeni buradan tek dokunuşla eklersin.</p>
              <a className={firstRun ? 'button primary' : 'button'} href="#/hedefler/yeni">Hedef ekle</a>
              {firstRun && <a className="button" href="#/program">Haftalık program kur</a>}
            </>
          )}
        </section>
      )}

      {open && sheet && (
        <EntrySheet
          progress={open}
          typing={sheet.typing}
          entries={(data?.entries ?? []).filter((e) => e.goalId === open.goal.id)}
          onAdd={(amount) => add(open.goal, amount)}
          onClose={() => setSheet(null)}
        />
      )}
      </main>
    </>
  )
}

interface Training {
  active: Session | undefined
  workout: Workout | null
  /** Haftada en az bir antrenman günü var mı */
  planned: boolean
  done: { session: Session; summary: Summary } | undefined
}

/** Günün antrenmanı: başlat, sürdür, bitti veya dinlenme. */
function TrainingCard({ active, workout, planned, done }: Training) {
  async function start(w: Workout) {
    unlockSound()
    await beginSession(w)
    go('/antrenman')
  }
  async function proceed(s: Session) {
    unlockSound()
    // Sayaçlı adım, kullanıcı burada "Devam et" dediği an akmaya başlar
    if (currentStep(s)) await changeSession(s.id, s.step, resume)
    go('/antrenman')
  }

  if (active) {
    return (
      <section className="training">
        <div><h2>{active.workout.name}</h2><p>Yarım kalan antrenman</p></div>
        <button className="button primary big" onClick={() => void proceed(active)}>Devam et</button>
      </section>
    )
  }
  if (done) {
    const { session, summary } = done
    return (
      <section className="training done">
        <a href={`#/ozet/${session.id}`}>
          <span className="goal-icon"><Icon name="check" /></span>
          <span>
            <b>{session.workout.name}</b>
            <small>{formatClock(Math.round(session.activeMs / 1000))}, {summary.sets} set, {formatNumber(summary.reps)} tekrar</small>
          </span>
          <Icon name="next" />
        </a>
        {workout && workout.blocks.length > 0 && (
          <button className="button" onClick={() => void start(workout)}>Yeniden başlat</button>
        )}
      </section>
    )
  }
  if (workout && workout.blocks.length > 0) {
    return (
      <section className="training">
        <div><h2>{workout.name}</h2><p>{workoutLine(workout)}</p></div>
        <button className="button primary big" onClick={() => void start(workout)}>Başlat</button>
      </section>
    )
  }
  return (
    <section className="training rest">
      <a href="#/program">
        <span>{workout ? `${workout.name}: hareket ekle` : planned ? 'Bugün dinlenme günü' : 'Haftalık program kur'}</span>
        <Icon name="next" />
      </a>
    </section>
  )
}

function GoalRow({ progress, onAdd, onOpen }: {
  progress: GoalProgress
  onAdd: (goal: Goal, amount: number) => void
  onOpen: (typing: boolean) => void
}) {
  const { goal, total, target, ratio, done } = progress
  return (
    <li className={done ? 'goal done' : 'goal'}>
      <button className="goal-info" onClick={() => onOpen(false)} aria-label={`${goal.name} kayıtlarını aç`}>
        <span className="goal-icon"><Icon name={done ? 'check' : goal.kind} /></span>
        <span className="goal-name">{goal.name}</span>
        <span className="goal-total">
          <b>{formatNumber(total)}</b> / {formatNumber(target)} {goal.unit}
        </span>
      </button>
      <div
        className="bar"
        role="progressbar"
        aria-label={goal.name}
        aria-valuemin={0}
        aria-valuemax={target}
        aria-valuenow={Math.min(total, target)}
        aria-valuetext={`${formatNumber(total)} / ${formatNumber(target)} ${goal.unit}`}
      >
        <span style={{ transform: `scaleX(${ratio})` }} />
      </div>
      <div className="quick">
        {goal.quickAdds.map((amount) => (
          <button key={amount} onClick={() => onAdd(goal, amount)} aria-label={`${goal.name} +${formatNumber(amount)} ${goal.unit}`}>
            +{formatNumber(amount)}
          </button>
        ))}
        <button className="other" onClick={() => onOpen(true)} aria-label={`${goal.name} için başka miktar`}>
          Başka
        </button>
      </div>
    </li>
  )
}
