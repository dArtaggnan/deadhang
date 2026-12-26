import { Page } from '../components/Page'
import { EXERCISES } from '../data/exercises'
import { Figure } from '../skeleton/Figure'
import { checkpoints, timeOfFrame } from '../skeleton/motion'
import { useReducedMotion } from '../useReducedMotion'

const LABELS = ['başlangıç', 'orta', 'bitiş']

/** Bütün animasyonlar yan yana. `/onizleme/pozlar` her hareketin üç sabit pozunu gösterir. */
export function Preview({ still }: { still: boolean }) {
  const reduced = useReducedMotion()
  return (
  <Page title="Önizleme" back="/hareketler" wide>
    <div className="preview-grid">
      {EXERCISES.flatMap((e) =>
        (still ? checkpoints(e.motion) : [reduced ? timeOfFrame(e.motion, e.motion.peak) : undefined]).map((at, i) => (
          <figure key={`${e.id}-${i}`} data-testid={still ? `${e.id}-${i}` : e.id}>
            <div className="stage">
              <Figure motion={e.motion} primary={e.primary} secondary={e.secondary} label={`${e.name} animasyonu`} at={at} />
            </div>
            <figcaption>{e.name}{still && `, ${LABELS[i]}`}</figcaption>
          </figure>
        )),
      )}
    </div>
  </Page>
  )
}
