import { Icon } from '../components/Icon'
import { Page } from '../components/Page'
import { GOAL_PRESETS } from '../logic/presets'
import { replace } from '../router'

/** Seçilen tür bu listenin yerine açılır: formdan geri dönünce liste değil, doğrudan hedefler gelir. */
export const NewGoal = () => (
  <Page title="Yeni hedef" back="/hedefler">
    <ul className="link-list">
      {GOAL_PRESETS.map((p) => (
        <li key={p.key}>
          <a href={`#/hedefler/yeni/${p.key}`} onClick={(e) => { e.preventDefault(); replace(`/hedefler/yeni/${p.key}`) }}>
            <b>{p.label}</b>
            <Icon name="next" />
          </a>
        </li>
      ))}
    </ul>
  </Page>
)
