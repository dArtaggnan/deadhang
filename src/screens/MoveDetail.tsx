import { useState } from 'react'
import { Icon } from '../components/Icon'
import { Page } from '../components/Page'
import { CATEGORIES, EQUIPMENT, exerciseById, exerciseName } from '../data/exercises'
import { Figure } from '../skeleton/Figure'
import { timeOfFrame } from '../skeleton/motion'
import { MUSCLES, type Muscle } from '../skeleton/muscles'
import { useReducedMotion } from '../useReducedMotion'

const SLOW = 0.4
const muscleNames = (list: Muscle[]) => list.map((m) => MUSCLES[m]).join(', ')

export function MoveDetail({ id }: { id: string }) {
  const reduced = useReducedMotion()
  // Kullanıcı bir seçim yapana kadar sistemdeki "hareketi azalt" ayarı geçerlidir
  const [choice, setChoice] = useState<boolean | null>(null)
  const [slow, setSlow] = useState(false)
  const e = exerciseById(id)
  if (!e) return <Page title="Hareket bulunamadı" back="/hareketler">{null}</Page>
  const playing = choice ?? !reduced
  const at = reduced && choice === null ? timeOfFrame(e.motion, e.motion.peak) : undefined

  return (
    <Page title={e.name} subtitle={e.nameEn} back="/hareketler" wide>
      <div className="move">
        <div className="move-visual">
          <div className="stage">
            <Figure
              motion={e.motion} primary={e.primary} secondary={e.secondary}
              label={`${e.name} animasyonu`} playing={playing} speed={slow ? SLOW : 1} at={at}
            />
          </div>
          <div className="player">
            <button className="button" onClick={() => setChoice(!playing)}>
              <Icon name={playing ? 'pause' : 'play'} />
              {playing ? 'Durdur' : 'Oynat'}
            </button>
            <button className="button" aria-pressed={slow} onClick={() => setSlow(!slow)}>Yavaş</button>
          </div>
        </div>

        <div className="move-text">
          <dl className="facts">
            <div><dt>Kategori</dt><dd>{CATEGORIES[e.category]}</dd></div>
            <div>
              <dt>Zorluk</dt>
              <dd className="level" role="img" aria-label={`5 üzerinden ${e.difficulty}`}>
                {[1, 2, 3, 4, 5].map((n) => <i key={n} className={n <= e.difficulty ? 'on' : undefined} />)}
              </dd>
            </div>
            <div><dt>Ekipman</dt><dd>{EQUIPMENT[e.equipment]}</dd></div>
            <div><dt>Ölçü</dt><dd>{e.measure === 'reps' ? 'Tekrar' : 'Saniye'}</dd></div>
          </dl>

          <section>
            <h2>Çalışan kaslar</h2>
            <p className="muscle-key"><i className="primary" /><span><b>Ana:</b> {muscleNames(e.primary)}</span></p>
            {e.secondary.length > 0 && (
              <p className="muscle-key"><i className="secondary" /><span><b>Yardımcı:</b> {muscleNames(e.secondary)}</span></p>
            )}
          </section>
          <section>
            <h2>Yapılışı</h2>
            <ol className="steps">{e.steps.map((s) => <li key={s}>{s}</li>)}</ol>
          </section>
          <section>
            <h2>Sık yapılan hatalar</h2>
            <ul className="mistakes">{e.mistakes.map((s) => <li key={s}>{s}</li>)}</ul>
          </section>
          <section>
            <h2>Alternatifler</h2>
            <dl className="alternatives">
              <div><dt>Daha kolay</dt><dd>{e.easier ? <Alternative id={e.easier} /> : 'Bu, en kolay basamak'}</dd></div>
              <div><dt>Daha zor</dt><dd>{e.harder ? <Alternative id={e.harder} /> : 'Bu, en zor basamak'}</dd></div>
            </dl>
          </section>
        </div>
      </div>
    </Page>
  )
}

/** Henüz eklenmemiş hareketler bağlantısız yazılır. */
const Alternative = ({ id }: { id: string }) =>
  exerciseById(id) ? <a href={`#/hareketler/${id}`}>{exerciseName(id)}</a> : <>{exerciseName(id)}</>
