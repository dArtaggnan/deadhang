import { useLiveQuery } from 'dexie-react-hooks'
import { Page } from '../components/Page'
import { Suggestions } from '../components/Suggestions'
import { exerciseName } from '../data/exercises'
import { db, rateSession } from '../db/db'
import type { Day } from '../logic/day'
import { formatNumber } from '../logic/number'
import { newRecords, summarize, type Rating } from '../logic/session'
import { formatClock, unitOf } from '../logic/workout'
import { returnTo } from '../router'
import { Adjust } from './Session'

const RATINGS: [Rating, string][] = [['easy', 'Kolay'], ['right', 'Tam'], ['hard', 'Zor']]

export function SummaryScreen({ id, today }: { id: string; today: Day }) {
  const data = useLiveQuery(async () => {
    const session = await db.sessions.get(id)
    if (!session) return null
    const logs = await db.sets.where('sessionId').equals(id).sortBy('step')
    const ids = [...new Set(logs.map((l) => l.exerciseId))]
    const earlier = (await db.sets.where('exerciseId').anyOf(ids).toArray())
      .filter((l) => l.sessionId !== id && l.at < session.startedAt)
    return { session, logs, records: newRecords(logs, earlier) }
  }, [id])
  if (data === undefined) return null
  if (!data) return <Page title="Antrenman bulunamadı" back="/">{null}</Page>

  const { session, logs, records } = data
  const { sets, reps, seconds } = summarize(logs)
  const last = logs.at(-1)
  return (
    <Page title="Antrenman bitti" subtitle={session.workout.name}>
      <div className="summary">
        <dl className="totals">
          <div><dt>Süre</dt><dd>{formatClock(Math.round(session.activeMs / 1000))}</dd></div>
          <div><dt>Set</dt><dd>{sets}</dd></div>
          <div><dt>Tekrar</dt><dd>{formatNumber(reps)}</dd></div>
          {seconds > 0 && <div><dt>Sabit duruş</dt><dd>{formatClock(seconds)}</dd></div>}
        </dl>
        {last && <Adjust id={last.id} />}

        {records.length > 0 && (
          <section>
            <h2>Kişisel rekor</h2>
            <ul className="records">
              {records.map((r) => (
                <li key={r.exerciseId}>
                  <b>{exerciseName(r.exerciseId)}</b>
                  <span>{r.amount} {unitOf(r.exerciseId)} <small>önceki {r.before}</small></span>
                </li>
              ))}
            </ul>
          </section>
        )}

        <section>
          <h2>Nasıldı?</h2>
          <div className="segmented">
            {RATINGS.map(([value, label]) => (
              <button key={value} aria-pressed={session.rating === value} onClick={() => void rateSession(id, value)}>{label}</button>
            ))}
          </div>
        </section>
        {/* Değerlendirmeden önce gösterilmez: "Zor" denirse öneri yoktur */}
        {session.rating && <Suggestions today={today} from={session.workout} />}
        <button className="button primary big" onClick={() => returnTo('/')}>Tamam</button>
      </div>
    </Page>
  )
}
