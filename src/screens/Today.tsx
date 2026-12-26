import { useLiveQuery } from 'dexie-react-hooks'
import { useState } from 'react'
import { Icon } from '../components/Icon'
import { useToast } from '../components/Toast'
import { activeSession, addEntry, beginSession, changeSession, db, removeEntry } from '../db/db'
import { addDays, fromDay, WEEKDAYS, WEEKDAYS_SHORT, weekdayOf, type Day } from '../logic/day'
import { progressOn, type Goal, type GoalProgress } from '../logic/goals'
import { formatNumber } from '../logic/number'
import { currentStep, resume, summarize, type Session, type Summary } from '../logic/session'
import { historyOf, type DayMark } from '../logic/streak'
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
    const [goals, versions, allEntries, allSets, plan, active, sessions, profile, reminders] = await Promise.all([
      db.goals.toArray(),
      db.goalVersions.toArray(),
      db.entries.toArray(),
      db.sets.toArray(),
      db.planDays.toArray(),
      activeSession(),
      db.sessions.orderBy('day').toArray(),
      db.profile.count(),
      db.reminders.get('me'),
    ])
    const entries = allEntries.filter((e) => e.day === today)
    const sets = allSets.filter((s) => s.day === today)
    const finished = sessions.filter((s) => s.day === today && s.status === 'done').sort((a, b) => a.startedAt - b.startedAt)
    const history = historyOf({ goals, versions, entries: allEntries, sets: allSets, plan, sessions })
    const week = [6, 5, 4, 3, 2, 1, 0].map((back) => addDays(today, -back)).map((day) => ({
      day, mark: history.first !== null && day >= history.first ? history.markOf(day) : null,
    }))
    const hasGoals = goals.some((g) => !g.archivedFrom || today < g.archivedFrom)
    const last = finished.at(-1)
    const training: Training = {
      active,
      workout: workoutOn(plan, weekdayOf(today), today),
      time: reminders?.times[weekdayOf(today)],
      planned: plan.some((p) => p.workout),
      done: last && { session: last, summary: summarize(allSets.filter((s) => s.sessionId === last.id)) },
    }
    return { list: progressOn(goals, versions, entries, sets, today), entries, hasGoals, hasProfile: profile > 0, training, week, streak: history.streak(today) }
  }, [today])

  async function add(goal: Goal, amount: number) {
    const id = await addEntry(goal.id, today, amount)
    toast({ text: `${goal.name}: +${formatNumber(amount)} ${goal.unit}`, undo: () => removeEntry(id) })
  }

  const firstRun = data && !data.hasGoals && !data.hasProfile && !data.training.planned && !data.training.active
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
        {data && !firstRun && <Streak count={data.streak} week={data.week} today={today} />}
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
          ) : firstRun ? (
            <>
              <h2>Önce seni tanıyalım</h2>
              <p>Yaşını, boyunu, kilonu ve kaç şınav, barfiks çekebildiğini yaz; haftalık programın sana göre çıksın.</p>
              <a className="button primary" href="#/profil/bilgiler">Bilgilerimi gir</a>
              <a className="button" href="#/hedefler/yeni">Hedef ekle</a>
              <a className="button" href="#/program">Programı kendim kurayım</a>
            </>
          ) : (
            <>
              <h2>İlk hedefini ekle</h2>
              <p>Su, yürüyüş, uyku, şınav ya da kendi belirlediğin bir şey. İlerlemeni buradan tek dokunuşla eklersin.</p>
              <a className="button" href="#/hedefler/yeni">Hedef ekle</a>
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

const MARK_LABEL: Record<DayMark, string> = { done: 'tamam', rest: 'dinlenme', open: 'tamamlanan yok' }

/** Günlük seri ve son 7 gün. Boş kalan gün yalnızca boş görünür, uyarı veya kırık işareti yoktur. */
function Streak({ count, week, today }: { count: number; week: { day: Day; mark: DayMark | null }[]; today: Day }) {
  return (
    <div className="streak">
      <p>{count > 0 ? <><b>{count}</b> günlük seri</> : 'Son 7 gün'}</p>
      <ol aria-label="Son 7 gün">
        {week.map(({ day, mark }) => {
          const name = WEEKDAYS[weekdayOf(day)]
          const waiting = day === today && mark !== 'done'
          return (
            <li key={day} className={`${mark ?? 'rest'}${day === today ? ' now' : ''}`} aria-label={`${name}: ${waiting ? 'bugün' : mark ? MARK_LABEL[mark] : 'henüz kayıt yok'}`}>
              <i>{mark === 'done' && <Icon name="check" />}</i>
              <span aria-hidden="true">{WEEKDAYS_SHORT[weekdayOf(day)]}</span>
            </li>
          )
        })}
      </ol>
    </div>
  )
}

interface Training {
  active: Session | undefined
  workout: Workout | null
  /** Başlama saati, seçildiyse */
  time: string | undefined
  /** Haftada en az bir antrenman günü var mı */
  planned: boolean
  done: { session: Session; summary: Summary } | undefined
}

/** Günün antrenmanı: başlat, sürdür, bitti veya dinlenme. */
function TrainingCard({ active, workout, time, planned, done }: Training) {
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
        <div><h2>{workout.name}</h2><p>{time && `${time}, `}{workoutLine(workout)}</p></div>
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
