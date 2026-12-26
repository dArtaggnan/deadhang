import { useLiveQuery } from 'dexie-react-hooks'
import { useMemo, useState } from 'react'
import { Icon } from '../components/Icon'
import { Sheet } from '../components/Sheet'
import { formatDate, Sparkline, TrendChart } from '../components/TrendChart'
import { exerciseName } from '../data/exercises'
import { db } from '../db/db'
import { addDays, fromDay, WEEKDAYS, WEEKDAYS_SHORT, type Day } from '../logic/day'
import { addMonths, monthGrid, monthOf, movesHistory, setsByMove, weeklyRates, type MoveHistory, type Week } from '../logic/history'
import { formatNumber } from '../logic/number'
import { historyOf, type DayMark, type HistoryData } from '../logic/streak'
import { formatClock, unitOf } from '../logic/workout'

const monthFormat = new Intl.DateTimeFormat('tr-TR', { month: 'long', year: 'numeric' })
const dayFormat = new Intl.DateTimeFormat('tr-TR', { day: 'numeric', month: 'long', weekday: 'long' })
const WEEKS = 8
/** Listede ilk bakışta görünen hareket sayısı */
const FEW = 6
type Reader = ReturnType<typeof historyOf>

export function History({ today }: { today: Day }) {
  const data = useLiveQuery(async (): Promise<HistoryData> => {
    const [goals, versions, entries, sets, plan, sessions] = await Promise.all([
      db.goals.toArray(), db.goalVersions.toArray(), db.entries.toArray(), db.sets.toArray(), db.planDays.toArray(), db.sessions.toArray(),
    ])
    return { goals, versions, entries, sets, plan, sessions }
  })
  const reader = useMemo(() => data && historyOf(data), [data])
  if (!data || !reader) return null
  const streak = reader.streak(today)
  const longest = reader.longest(today)

  return (
    <>
      <header className="hero">
        <div className="hero-row"><h1>Geçmiş</h1></div>
        {longest > 0 && (
          <div className="history-streak">
            <p><b>{streak}</b> günlük seri</p>
            <p><b>{longest}</b> en uzun seri</p>
          </div>
        )}
      </header>
      <main className="page narrow">
        {reader.first === null ? (
          <section className="empty">
            <h2>Burası kayıtlarınla dolacak</h2>
            <p>Bir hedef veya antrenman tamamladıkça takvimin, haftalık oranın ve rekorların burada görünür.</p>
            <a className="button" href="#/">Bugüne git</a>
          </section>
        ) : (
          <div className="history">
            <Calendar reader={reader} data={data} first={reader.first} today={today} />
            <Weeks weeks={weeklyRates(reader, today, WEEKS)} today={today} />
            <Moves list={movesHistory(data.sets)} />
          </div>
        )}
      </main>
    </>
  )
}

const MARKS: Record<DayMark, string> = { done: 'tamam', rest: 'dinlenme', open: 'tamamlanan yok' }

function Calendar({ reader, data, first, today }: { reader: Reader; data: HistoryData; first: Day; today: Day }) {
  const [month, setMonth] = useState(monthOf(today))
  const [picked, setPicked] = useState<Day | null>(null)
  const name = monthFormat.format(fromDay(`${month}-01`))
  return (
    <section aria-label="Takvim">
      <div className="month-head">
        <h2 aria-live="polite">{name}</h2>
        <button className="icon-button" aria-label="Önceki ay" disabled={month <= monthOf(first)} onClick={() => setMonth(addMonths(month, -1))}><Icon name="back" /></button>
        <button className="icon-button" aria-label="Sonraki ay" disabled={month >= monthOf(today)} onClick={() => setMonth(addMonths(month, 1))}><Icon name="next" /></button>
      </div>
      <table className="calendar">
        <thead><tr>{WEEKDAYS_SHORT.map((d, i) => <th key={d} scope="col" abbr={WEEKDAYS[i]}>{d}</th>)}</tr></thead>
        <tbody>
          {monthGrid(month).map((week, i) => (
            <tr key={i}>
              {week.map((day, k) => {
                if (!day) return <td key={k} />
                const date = Number(day.slice(8))
                if (day < first || day > today) return <td key={k}><span>{date}</span></td>
                const mark = reader.markOf(day)
                const waiting = day === today && mark !== 'done'
                return (
                  <td key={k}>
                    <button className={day === today ? `${mark} now` : mark} onClick={() => setPicked(day)} aria-label={`${dayFormat.format(fromDay(day))}: ${waiting ? 'bugün' : MARKS[mark]}`}>
                      {date}
                    </button>
                  </td>
                )
              })}
            </tr>
          ))}
        </tbody>
      </table>
      <ul className="calendar-key">
        <li><i className="done" />Tamam</li>
        <li><i className="open" />Boş</li>
        <li><i />Dinlenme</li>
      </ul>
      {picked && <DaySheet day={picked} reader={reader} data={data} onClose={() => setPicked(null)} />}
    </section>
  )
}

function DaySheet({ day, reader, data, onClose }: { day: Day; reader: Reader; data: HistoryData; onClose: () => void }) {
  const goals = reader.goalsOn(day)
  const sessions = data.sessions.filter((s) => s.day === day && s.status === 'done').sort((a, b) => a.startedAt - b.startedAt)
  return (
    <Sheet title={dayFormat.format(fromDay(day))} onClose={onClose}>
      {goals.length + sessions.length === 0 && <p className="note">{reader.markOf(day) === 'rest' ? 'Dinlenme günü.' : 'Bu gün için kayıt yok.'}</p>}
      <ul className="day-list">
        {sessions.map((s) => (
          <li key={s.id}>
            <div className="row"><b>{s.workout.name}</b><span>{formatClock(Math.round(s.activeMs / 1000))}</span></div>
            {setsByMove(data.sets.filter((l) => l.sessionId === s.id)).map((m) => (
              <small key={m.exerciseId}>{exerciseName(m.exerciseId)}: {m.amounts.join(', ')} {unitOf(m.exerciseId)}</small>
            ))}
          </li>
        ))}
        {goals.map((p) => (
          <li key={p.goal.id} className="row">
            <b>{p.goal.name}</b>
            <span>{formatNumber(p.total)} / {formatNumber(p.target)} {p.goal.unit}</span>
          </li>
        ))}
      </ul>
    </Sheet>
  )
}

const percent = (w: Week) => (w.rate === null ? 'planlı bir şey yok' : `%${Math.round(w.rate * 100)}`)

/** Haftalık tamamlama oranı. Dokunulan haftanın değeri üstte yazar. */
function Weeks({ weeks, today }: { weeks: Week[]; today: Day }) {
  const [picked, setPicked] = useState(weeks.length - 1)
  const shown = weeks[picked]!
  const last = addDays(shown.from, 6)
  const title = picked === weeks.length - 1 ? 'Bu hafta' : `${formatDate(shown.from)} - ${formatDate(last > today ? today : last)}`
  return (
    <section>
      <h2>Haftalık tamamlama</h2>
      <figure className="weeks">
        <figcaption>
          <b>{shown.rate === null ? '–' : percent(shown)}</b>
          <span>{title}{shown.rate !== null && `, ${shown.done} / ${shown.planned} tamam`}</span>
        </figcaption>
        <ol>
          {weeks.map((w, i) => (
            <li key={w.from}>
              <button aria-pressed={i === picked} onClick={() => setPicked(i)} aria-label={`${formatDate(w.from)} haftası: ${percent(w)}`}>
                <span>{w.rate !== null && <i style={{ height: `${w.rate * 100}%` }} />}</span>
                {formatDate(w.from)}
              </button>
            </li>
          ))}
        </ol>
      </figure>
    </section>
  )
}

function Moves({ list }: { list: MoveHistory[] }) {
  const [open, setOpen] = useState<string | null>(null)
  const [all, setAll] = useState(false)
  const move = list.find((m) => m.exerciseId === open)
  return (
    <section>
      <h2>Hareketler ve rekorlar</h2>
      <p className="note">{list.length ? 'Antrenmanlarda tek sette yaptığın en iyi değerler.' : 'Antrenman yaptıkça her hareketin gelişimi ve rekoru burada görünür.'}</p>
      {list.length > 0 && (
        <ul className="link-list metrics spaced-list">
          {(all ? list : list.slice(0, FEW)).map(({ exerciseId, points, record }) => (
            <li key={exerciseId}>
              <button onClick={() => setOpen(exerciseId)} aria-label={`${exerciseName(exerciseId)} geçmişini aç`}>
                <span><b>{exerciseName(exerciseId)}</b><small>Rekor, {formatDate(record.day)}</small></span>
                <Sparkline points={points} />
                <span className="metric-value"><b>{formatNumber(record.value)}</b> {unitOf(exerciseId)}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
      {!all && list.length > FEW && <button className="button" onClick={() => setAll(true)}>Tümünü göster ({list.length})</button>}
      {move && (
        <Sheet title={exerciseName(move.exerciseId)!} onClose={() => setOpen(null)}>
          <TrendChart points={move.points} unit={unitOf(move.exerciseId)} name={exerciseName(move.exerciseId)!} />
          <p className="note">Rekor: {formatNumber(move.record.value)} {unitOf(move.exerciseId)}, {formatDate(move.record.day)}. Her günün en iyi seti gösterilir.</p>
          <ul className="entries">
            {[...move.points].reverse().map((p) => (
              <li key={p.day}><span className="entry-day">{formatDate(p.day)}</span><b>{formatNumber(p.value)} {unitOf(move.exerciseId)}</b></li>
            ))}
          </ul>
          <a className="button" href={`#/hareketler/${move.exerciseId}`}>Harekete git</a>
        </Sheet>
      )}
    </section>
  )
}
