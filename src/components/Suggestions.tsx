import { useLiveQuery } from 'dexie-react-hooks'
import { useState } from 'react'
import { exerciseName } from '../data/exercises'
import { acceptSuggestion, db, declineSuggestion, undoDecline } from '../db/db'
import { WEEKDAYS_SHORT, type Day } from '../logic/day'
import { latestOf } from '../logic/profile'
import { suggestionsFor, type Suggestion } from '../logic/progress'
import { isTimed, unitOf, type Item, type Workout } from '../logic/workout'
import { Icon } from './Icon'
import { useToast } from './Toast'

const amount = (i: Item) => `${i.target} ${isTimed(i.exerciseId) ? 'sn' : unitOf(i.exerciseId)}`

/** Programdaki hareketler için ilerleme önerileri. `from` verilirse yalnızca o antrenmandaki hareketler. */
export function Suggestions({ today, from }: { today: Day; from?: Workout }) {
  const toast = useToast()
  /** Program ekranında kapalı başlar; haftayı aşağı itmesin */
  const [open, setOpen] = useState(!!from)
  const list = useLiveQuery(async () => {
    const [plan, sessions, sets, profile, measurements] = await Promise.all([
      db.planDays.toArray(), db.sessions.toArray(), db.sets.toArray(), db.profile.get('me'), db.measurements.toArray(),
    ])
    return suggestionsFor({ plan, sessions, sets, profile: profile ?? null, weight: latestOf(measurements, []).weight }, today)
  }, [today])
  const ids = from && new Set(from.blocks.flatMap((b) => b.items.map((i) => i.exerciseId)))
  const shown = list?.filter((s) => !ids || ids.has(s.exerciseId)) ?? []
  if (shown.length === 0) return null

  async function accept(s: Suggestion, choice: Item) {
    const undo = await acceptSuggestion(s, choice, today)
    toast({ text: `Programda: ${exerciseName(choice.exerciseId)}, ${amount(choice)}`, undo })
  }
  async function decline(s: Suggestion) {
    await declineSuggestion(s)
    toast({ text: 'Bir sonraki antrenmandan sonra yeniden bakarız', undo: () => undoDecline(s) })
  }

  return (
    <section className="suggestions" aria-label="İlerleme önerileri">
      {from ? <h2>Bir adım ileri</h2> : (
        <button className="suggestions-toggle" aria-expanded={open} onClick={() => setOpen(!open)}>
          <span><b>Bir adım ileri</b><small>{shown.length} hareket için öneri var</small></span>
          <Icon name="next" />
        </button>
      )}
      {open && <ul>
        {shown.map((s) => {
          const [main, other] = s.options
          const name = exerciseName(s.exerciseId)
          const label = (i: Item) => (i.exerciseId === s.exerciseId ? `${amount(i)} yap` : `${exerciseName(i.exerciseId)}, ${amount(i)}`)
          return (
            <li key={s.id}>
              <div>
                <b>{name}, {amount(s)}</b>
                <small>
                  Son iki antrenmanda bütün setleri tamamladın.{' '}
                  {main!.exerciseId === s.exerciseId ? 'Hedefi biraz artırabilirsin.' : 'Daha zor harekete geçebilirsin.'}{' '}
                  Değişen: {s.weekdays.map((d) => WEEKDAYS_SHORT[d]).join(', ')}.
                </small>
              </div>
              <button className="button" onClick={() => void accept(s, main!)} aria-label={`${name}: ${label(main!)}`}>{label(main!)}</button>
              <div className="links">
                {other && <button onClick={() => void accept(s, other)} aria-label={`${name}: ${label(other)}`}>Aynı hareket, {amount(other)}</button>}
                <button onClick={() => void decline(s)} aria-label={`${name}: şimdi değil`}>Şimdi değil</button>
              </div>
            </li>
          )
        })}
      </ul>}
    </section>
  )
}
