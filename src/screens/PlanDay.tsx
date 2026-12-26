import { useEffect, useRef, useState } from 'react'
import { exerciseLine, ExerciseSearch } from '../components/ExerciseSearch'
import { Icon } from '../components/Icon'
import { Page } from '../components/Page'
import { Sheet } from '../components/Sheet'
import { Stepper } from '../components/Stepper'
import { TimeField } from '../components/TimeField'
import { useToast } from '../components/Toast'
import { exerciseName } from '../data/exercises'
import { TEMPLATES } from '../data/templates'
import { planUndo, savePlanDay, saveTime, transferPlanDay } from '../db/db'
import { WEEKDAYS, type Day } from '../logic/day'
import {
  copyWorkout, estimateSeconds, formatMinutes, formatRest, isTimed, newBlock, newItem, unitOf,
  type Block, type Workout,
} from '../logic/workout'
import { LEAD } from '../logic/reminders'
import { replace } from '../router'
import { DaySheet, useWeek, workoutLine } from './Program'
import { usePush, useReminders } from '../useReminders'

const READY = TEMPLATES.flatMap((t) => t.workouts)
const KIND_LABEL = { superset: 'Süper set', circuit: 'Devre' } as const

export function PlanDay({ weekday, today }: { weekday: number; today: Day }) {
  const week = useWeek(today)
  const toast = useToast()
  const title = WEEKDAYS[weekday]
  if (!title) return <Page title="Gün bulunamadı" back="/program">{null}</Page>
  if (!week) return <Page title={title} back="/program">{null}</Page>
  const workout = week[weekday]
  const add = (w: Workout) => void savePlanDay(weekday, copyWorkout(w), today)

  async function clear() {
    const undo = await planUndo()
    await savePlanDay(weekday, null, today)
    toast({ text: `${title} dinlenme günü oldu`, undo })
  }

  if (workout) {
    return (
      <Page title={title} subtitle={formatMinutes(estimateSeconds(workout))} back="/program">
        <Editor weekday={weekday} workout={workout} week={week} today={today} onClear={() => void clear()} />
      </Page>
    )
  }
  return (
    <Page title={title} subtitle="Dinlenme günü" back="/program">
      <section className="plan-section">
        <h2>Hazır antrenman ekle</h2>
        <ul className="link-list pick">
          {READY.map((w) => (
            <li key={w.name}>
              <button onClick={() => add(w)}><b>{w.name}</b><small>{workoutLine(w)}</small></button>
            </li>
          ))}
        </ul>
        <button className="button" onClick={() => add({ name: 'Antrenman', warmup: 180, blocks: [] })}>Boş antrenman</button>
      </section>
    </Page>
  )
}

function Editor({ weekday, workout: stored, week, today, onClear }: {
  weekday: number
  workout: Workout
  week: (Workout | null)[]
  today: Day
  onClear: () => void
}) {
  // Değişiklik önce ekranda, sonra veritabanında: hızlı art arda dokunuşlarda hiçbiri kaybolmaz.
  const [workout, setWorkout] = useState(stored)
  const latest = useRef(stored)
  const writing = useRef(0)
  useEffect(() => {
    if (writing.current > 0) return // kendi yazdığımızın eski bir yankısı
    latest.current = stored
    setWorkout(stored)
    setName(stored.name)
  }, [stored])
  const [name, setName] = useState(stored.name)
  const [open, setOpen] = useState<string | null>(null)
  /** 'new': yeni blok; blok kimliği: o bloğa hareket ekle */
  const [adding, setAdding] = useState<string | null>(null)
  const [transfer, setTransfer] = useState<'copy' | 'move' | null>(null)
  const toast = useToast()
  const time = useReminders()?.times[weekday]
  const push = usePush()
  async function save(change: Partial<Workout>) {
    latest.current = { ...latest.current, ...change }
    setWorkout(latest.current)
    writing.current++
    await savePlanDay(weekday, latest.current, today)
    writing.current--
  }
  const setBlocks = (blocks: Block[]) => void save({ blocks })
  const patch = (id: string, change: Partial<Block>) =>
    setBlocks(latest.current.blocks.map((b) => (b.id === id ? { ...b, ...change } : b)))

  const block = workout.blocks.find((b) => b.id === open)
  const index = block ? workout.blocks.indexOf(block) : -1

  function shift(by: 1 | -1) {
    const blocks = [...workout.blocks]
    const [moved] = blocks.splice(index, 1)
    blocks.splice(index + by, 0, moved!)
    setBlocks(blocks)
  }

  function removeBlock(b: Block) {
    setOpen(null)
    setBlocks(workout.blocks.filter((x) => x.id !== b.id))
    toast({ text: `${blockTitle(b)} çıkarıldı`, undo: () => save({ blocks: workout.blocks }) })
  }

  function removeItem(b: Block, i: number) {
    const items = b.items.filter((_, k) => k !== i)
    patch(b.id, { items, kind: items.length === 1 ? 'single' : b.kind })
  }

  function add(exerciseId: string) {
    if (adding === 'new') setBlocks([...workout.blocks, newBlock(exerciseId)])
    const target = workout.blocks.find((b) => b.id === adding)
    if (target) patch(target.id, { items: [...target.items, newItem(exerciseId)], kind: target.kind === 'single' ? 'superset' : target.kind })
    setAdding(null)
  }

  async function transferTo(day: number) {
    const undo = await planUndo()
    await transferPlanDay(weekday, day, transfer!, today)
    toast({ text: transfer === 'copy' ? `${WEEKDAYS[day]} gününe kopyalandı` : `${WEEKDAYS[day]} gününe taşındı`, undo })
    setTransfer(null)
    if (transfer === 'move') replace(`/program/${day}`)
  }

  return (
    <div className="plan-editor">
      <label className="field">
        <span>Ad</span>
        <input
          value={name}
          autoComplete="off"
          onChange={(e) => setName(e.target.value)}
          onBlur={() => (name.trim() ? void save({ name: name.trim() }) : setName(workout.name))}
        />
      </label>
      <Stepper
        label="Isınma" value={workout.warmup} step={60} max={600} format={(v) => (v === 0 ? 'Yok' : formatRest(v))}
        onChange={(warmup) => void save({ warmup })}
      />
      <TimeField label="Başlama saati" note={`${LEAD} dakika önce haber verir`} value={time} onChange={(t) => void saveTime(weekday, t)} />
      {time && push.status !== 'on' && <p className="note">Bildirimler kapalı. <a href="#/hatirlatmalar">Hatırlatmaları aç</a></p>}

      <section className="plan-section">
        <h2>Hareketler</h2>
        {workout.blocks.length > 0 && (
          <ul className="link-list pick">
            {workout.blocks.map((b) => (
              <li key={b.id}>
                <button onClick={() => setOpen(b.id)}>
                  <b>{blockTitle(b)}</b>
                  <small>{blockLine(b)}</small>
                </button>
              </li>
            ))}
          </ul>
        )}
        <button className={workout.blocks.length ? 'button' : 'button primary'} onClick={() => setAdding('new')}>Hareket ekle</button>
      </section>

      <section className="plan-section">
        <h2>Bu gün</h2>
        <div className="two">
          <button className="button" onClick={() => setTransfer('copy')}>Kopyala</button>
          <button className="button" onClick={() => setTransfer('move')}>Taşı</button>
        </div>
        <button className="button" onClick={onClear}>Dinlenme günü yap</button>
      </section>

      {block && !adding && (
        <Sheet title={blockTitle(block)} onClose={() => setOpen(null)}>
          {block.kind !== 'single' && (
            <div className="segmented two-options">
              {(['superset', 'circuit'] as const).map((kind) => (
                <button key={kind} aria-pressed={block.kind === kind} onClick={() => patch(block.id, { kind })}>{KIND_LABEL[kind]}</button>
              ))}
            </div>
          )}
          <Stepper label={block.kind === 'single' ? 'Set' : 'Tur'} value={block.sets} min={1} max={10} onChange={(sets) => patch(block.id, { sets })} />
          {block.items.map((item, i) => (
            <div key={i} className="block-item">
              <Stepper
                label={block.kind === 'single' ? 'Hedef' : exerciseName(item.exerciseId) ?? ''} unit={isTimed(item.exerciseId) ? 'sn' : 'tekrar'} value={item.target}
                step={isTimed(item.exerciseId) ? 5 : 1} min={isTimed(item.exerciseId) ? 5 : 1} max={isTimed(item.exerciseId) ? 600 : 100}
                onChange={(target) => patch(block.id, { items: block.items.map((x, k) => (k === i ? { ...x, target } : x)) })}
              />
              {block.kind !== 'single' && (
                <button className="icon-button" aria-label={`${exerciseName(item.exerciseId)} hareketini gruptan çıkar`} onClick={() => removeItem(block, i)}>
                  <Icon name="close" />
                </button>
              )}
            </div>
          ))}
          {block.kind === 'circuit' && (
            <Stepper label="Hareket arası" value={block.transition} step={5} max={120} format={formatRest} onChange={(transition) => patch(block.id, { transition })} />
          )}
          <Stepper
            label={block.kind === 'single' ? 'Set arası dinlenme' : 'Tur arası dinlenme'} value={block.rest} step={15} max={300} format={formatRest}
            onChange={(rest) => patch(block.id, { rest })}
          />
          <button className="button" onClick={() => setAdding(block.id)}>
            {block.kind === 'single' ? 'Süper set veya devre yap' : 'Gruba hareket ekle'}
          </button>
          <div className="two">
            <button className="button" disabled={index === 0} onClick={() => shift(-1)}>Yukarı al</button>
            <button className="button" disabled={index === workout.blocks.length - 1} onClick={() => shift(1)}>Aşağı al</button>
          </div>
          <button className="button danger" onClick={() => removeBlock(block)}>Çıkar</button>
        </Sheet>
      )}

      {adding && (
        <Sheet title={adding === 'new' ? 'Hareket ekle' : 'Gruba hareket ekle'} onClose={() => setAdding(null)}>
          <ExerciseSearch>
            {(list) => (
              <ul className="link-list pick">
                {list.map((e) => (
                  <li key={e.id}>
                    <button onClick={() => add(e.id)}><b>{e.name}</b><small>{exerciseLine(e)}</small></button>
                  </li>
                ))}
              </ul>
            )}
          </ExerciseSearch>
        </Sheet>
      )}

      {transfer && (
        <DaySheet
          title={transfer === 'copy' ? 'Hangi güne kopyalansın?' : 'Hangi güne taşınsın?'}
          week={week} except={weekday} replaces={transfer === 'copy'}
          onPick={(d) => void transferTo(d)} onClose={() => setTransfer(null)}
        />
      )}
    </div>
  )
}

const blockTitle = (b: Block) => b.items.map((i) => exerciseName(i.exerciseId)).join(' + ')
function blockLine(b: Block) {
  const rest = b.rest ? `${formatRest(b.rest)} dinlenme` : 'dinlenme yok'
  const [first] = b.items
  if (b.kind === 'single') return `${b.sets} × ${first!.target} ${unitOf(first!.exerciseId)}, ${rest}`
  const targets = b.items.map((i) => `${i.target}${isTimed(i.exerciseId) ? ' sn' : ''}`).join(' + ')
  return `${KIND_LABEL[b.kind]}, ${b.sets} tur × ${targets}, ${rest}`
}
