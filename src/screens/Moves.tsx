import { exerciseLine, ExerciseSearch } from '../components/ExerciseSearch'
import { Page } from '../components/Page'
import { NO_FILTER } from '../logic/search'
import { Figure } from '../skeleton/Figure'
import { timeOfFrame } from '../skeleton/motion'

/** Bir harekete bakıp geri dönünce süzgeç ve listedeki yer kaldığı gibi durur. */
export const movesView = { filter: NO_FILTER, scroll: 0 }

export const Moves = () => (
  <Page title="Hareketler" wide>
    <ExerciseSearch kept={movesView}>
      {(list) => (
        <ul className="moves">
          {list.map((e) => (
            <li key={e.id}>
              <a href={`#/hareketler/${e.id}`} onClick={() => { movesView.scroll = window.scrollY }}>
                <span className="stage">
                  <Figure motion={e.motion} primary={e.primary} secondary={e.secondary} label="" at={timeOfFrame(e.motion, e.motion.peak)} />
                </span>
                <b>{e.name}</b>
                <small>{exerciseLine(e)}</small>
              </a>
            </li>
          ))}
        </ul>
      )}
    </ExerciseSearch>
    <a className="text-link" href="#/onizleme">Bütün animasyonları yan yana gör</a>
  </Page>
)
