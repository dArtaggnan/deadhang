import { useLiveQuery } from 'dexie-react-hooks'
import { Icon } from '../components/Icon'
import { Page } from '../components/Page'
import { db } from '../db/db'
import { WEEKDAYS_SHORT, type Day } from '../logic/day'
import { versionOn } from '../logic/goals'
import { formatNumber } from '../logic/number'

const daysText = (days: number[]) =>
  days.length === 7 ? 'Her gün' : days.map((d) => WEEKDAYS_SHORT[d]).join(', ')

export function Goals({ today }: { today: Day }) {
  const rows = useLiveQuery(async () => {
    const [goals, versions] = await Promise.all([db.goals.toArray(), db.goalVersions.toArray()])
    return goals
      .filter((g) => !g.archivedFrom || today < g.archivedFrom)
      .sort((a, b) => a.createdAt - b.createdAt)
      .map((goal) => ({ goal, version: versionOn(versions, goal.id, today) }))
  }, [today])

  return (
    <Page title="Hedefler" back="/">
      {rows && rows.length > 0 && (
        <ul className="link-list">
          {rows.map(({ goal, version }) => (
            <li key={goal.id}>
              <a href={`#/hedefler/${goal.id}`}>
                <span>
                  <b>{goal.name}</b>
                  {version && <small>{formatNumber(version.target)} {goal.unit}, {daysText(version.weekdays)}</small>}
                </span>
                <Icon name="next" />
              </a>
            </li>
          ))}
        </ul>
      )}
      {rows?.length === 0 && <p className="note">Henüz hedefin yok.</p>}
      <a className="button primary" href="#/hedefler/yeni">Hedef ekle</a>
    </Page>
  )
}
