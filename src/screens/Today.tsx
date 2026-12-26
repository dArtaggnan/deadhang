import { useLiveQuery } from 'dexie-react-hooks'
import { useState } from 'react'
import { Icon } from '../components/Icon'
import { useToast } from '../components/Toast'
import { addEntry, db, removeEntry } from '../db/db'
import { fromDay, WEEKDAYS, weekdayOf, type Day } from '../logic/day'
import { progressOn, type Goal, type GoalProgress } from '../logic/goals'
import { formatNumber } from '../logic/number'
import { EntrySheet } from './EntrySheet'

const dateFormat = new Intl.DateTimeFormat('tr-TR', { day: 'numeric', month: 'long' })

export function Today({ today }: { today: Day }) {
  const [sheet, setSheet] = useState<{ id: string; typing: boolean } | null>(null)
  const toast = useToast()
  const data = useLiveQuery(async () => {
    const [goals, versions, entries] = await Promise.all([
      db.goals.toArray(),
      db.goalVersions.toArray(),
      db.entries.where('day').equals(today).toArray(),
    ])
    const hasGoals = goals.some((g) => !g.archivedFrom || today < g.archivedFrom)
    return { list: progressOn(goals, versions, entries, today), entries, hasGoals }
  }, [today])

  async function add(goal: Goal, amount: number) {
    const id = await addEntry(goal.id, today, amount)
    toast({ text: `${goal.name}: +${formatNumber(amount)} ${goal.unit}`, undo: () => removeEntry(id) })
  }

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
              <a className="button primary" href="#/hedefler/yeni">Hedef ekle</a>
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
