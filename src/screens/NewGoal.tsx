import { Icon } from '../components/Icon'
import { Page } from '../components/Page'
import { GOAL_PRESETS } from '../logic/presets'

export const NewGoal = () => (
  <Page title="Yeni hedef" back="/hedefler">
    <ul className="link-list">
      {GOAL_PRESETS.map((p) => (
        <li key={p.key}>
          <a href={`#/hedefler/yeni/${p.key}`}>
            <b>{p.label}</b>
            <Icon name="next" />
          </a>
        </li>
      ))}
    </ul>
  </Page>
)
