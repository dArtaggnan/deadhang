import { Page } from '../components/Page'
import { CATEGORIES, EXERCISES } from '../data/exercises'
import { Figure } from '../skeleton/Figure'
import { timeOfFrame } from '../skeleton/motion'

export const Moves = () => (
  <Page title="Hareketler" wide>
    <ul className="moves">
      {EXERCISES.map((e) => (
        <li key={e.id}>
          <a href={`#/hareketler/${e.id}`}>
            <span className="stage">
              <Figure motion={e.motion} primary={e.primary} secondary={e.secondary} label="" at={timeOfFrame(e.motion, e.motion.peak)} />
            </span>
            <b>{e.name}</b>
            <small>{CATEGORIES[e.category]}</small>
          </a>
        </li>
      ))}
    </ul>
    <a className="text-link" href="#/onizleme">Bütün animasyonları yan yana gör</a>
  </Page>
)
