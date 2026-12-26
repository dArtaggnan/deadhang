import { exerciseLine, ExerciseSearch } from '../components/ExerciseSearch'
import { Page } from '../components/Page'
import { Figure } from '../skeleton/Figure'
import { timeOfFrame } from '../skeleton/motion'

export const Moves = () => (
  <Page title="Hareketler" wide>
    <ExerciseSearch>
      {(list) => (
        <ul className="moves">
          {list.map((e) => (
            <li key={e.id}>
              <a href={`#/hareketler/${e.id}`}>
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
