import { useLiveQuery } from 'dexie-react-hooks'
import { useState, type FormEvent } from 'react'
import { Page } from '../components/Page'
import { useToast } from '../components/Toast'
import { archiveGoal, createGoal, db, restoreGoal, updateGoal } from '../db/db'
import { WEEKDAYS, WEEKDAYS_SHORT, type Day } from '../logic/day'
import { versionOn, type GoalKind } from '../logic/goals'
import { parseNumber, toInput } from '../logic/number'
import { countableFor, GOAL_PRESETS } from '../logic/presets'
import { goBack, returnTo } from '../router'

interface FormValues {
  kind: GoalKind
  name: string
  unit: string
  target: string
  quick: string[]
  weekdays: number[]
  exerciseIds: string[]
}

const ALL_DAYS = [0, 1, 2, 3, 4, 5, 6]
const threeInputs = (amounts: number[]) => [0, 1, 2].map((i) => (amounts[i] === undefined ? '' : toInput(amounts[i])))

export function GoalForm({ goalId, presetKey, today }: { goalId?: string; presetKey?: string; today: Day }) {
  const initial = useLiveQuery(async (): Promise<FormValues | null> => {
    if (!goalId) {
      const p = GOAL_PRESETS.find((x) => x.key === presetKey)
      if (!p) return null
      return {
        kind: p.kind, name: p.name, unit: p.unit, weekdays: ALL_DAYS,
        target: p.target === null ? '' : toInput(p.target), quick: threeInputs(p.quickAdds),
        exerciseIds: p.exerciseIds ?? [],
      }
    }
    const goal = await db.goals.get(goalId)
    const version = versionOn(await db.goalVersions.where('goalId').equals(goalId).toArray(), goalId, today)
    if (!goal || !version || goal.archivedFrom) return null
    return {
      kind: goal.kind, name: goal.name, unit: goal.unit, weekdays: version.weekdays,
      target: toInput(version.target), quick: threeInputs(goal.quickAdds),
      exerciseIds: goal.exerciseIds,
    }
  }, [goalId, presetKey])

  const title = goalId ? 'Hedefi düzenle' : 'Yeni hedef'
  return (
    <Page title={title} back="/hedefler">
      {initial === null && <p className="note">Bu hedef bulunamadı.</p>}
      {initial && <Form initial={initial} goalId={goalId} today={today} />}
    </Page>
  )
}

function Form({ initial, goalId, today }: { initial: FormValues; goalId?: string; today: Day }) {
  const [values, setValues] = useState(initial)
  const [errors, setErrors] = useState<Partial<Record<'name' | 'unit' | 'target' | 'quick' | 'weekdays', string>>>({})
  const toast = useToast()
  const set = (patch: Partial<FormValues>) => setValues((v) => ({ ...v, ...patch }))

  async function submit(event: FormEvent) {
    event.preventDefault()
    const name = values.name.trim()
    const unit = values.unit.trim()
    const target = parseNumber(values.target)
    const amounts = values.quick.filter((q) => q.trim()).map(parseNumber)
    const next: typeof errors = {}
    if (!name) next.name = 'Hedefe bir ad ver.'
    if (!unit) next.unit = 'Birim yaz; örneğin sayfa, dakika, tekrar.'
    if (!target) next.target = 'Sıfırdan büyük bir sayı yaz.'
    if (amounts.some((a) => !a)) next.quick = 'Miktarlar sıfırdan büyük sayı olmalı; kullanmadığını boş bırak.'
    if (values.weekdays.length === 0) next.weekdays = 'En az bir gün seç.'
    setErrors(next)
    if (Object.keys(next).length > 0 || !target) return

    const draft = {
      kind: values.kind, name, unit, target,
      quickAdds: [...new Set(amounts as number[])],
      weekdays: [...values.weekdays].sort(),
      exerciseIds: countable.filter((e) => values.exerciseIds.includes(e.id)).map((e) => e.id),
    }
    if (goalId) {
      await updateGoal(goalId, draft, today)
      goBack('/hedefler')
    } else {
      await createGoal(draft, today)
      returnTo('/hedefler')
    }
  }

  async function archive() {
    if (!goalId) return
    await archiveGoal(goalId, today)
    toast({ text: `${initial.name} kaldırıldı`, undo: () => restoreGoal(goalId) })
    returnTo('/hedefler')
  }

  const countable = values.kind === 'movement' ? countableFor(values.unit) : []
  const toggleExercise = (id: string) =>
    set({ exerciseIds: values.exerciseIds.includes(id) ? values.exerciseIds.filter((x) => x !== id) : [...values.exerciseIds, id] })

  const toggleDay = (d: number) =>
    set({ weekdays: values.weekdays.includes(d) ? values.weekdays.filter((x) => x !== d) : [...values.weekdays, d] })

  return (
    <form className="form" onSubmit={(e) => void submit(e)} noValidate>
      <Field label="Ad" error={errors.name}>
        <input value={values.name} onChange={(e) => set({ name: e.target.value })} autoComplete="off" />
      </Field>
      <div className="two">
        <Field label="Günlük hedef" error={errors.target}>
          <input inputMode="decimal" value={values.target} onChange={(e) => set({ target: e.target.value })} autoComplete="off" />
        </Field>
        <Field label="Birim" error={errors.unit}>
          <input value={values.unit} onChange={(e) => set({ unit: e.target.value })} autoComplete="off" autoCapitalize="none" />
        </Field>
      </div>

      <fieldset>
        <legend>Günler</legend>
        <div className="days">
          {WEEKDAYS_SHORT.map((label, d) => (
            <button key={d} type="button" aria-pressed={values.weekdays.includes(d)} aria-label={WEEKDAYS[d]} onClick={() => toggleDay(d)}>
              {label}
            </button>
          ))}
        </div>
        {errors.weekdays && <p className="error">{errors.weekdays}</p>}
      </fieldset>

      {countable.length > 0 && (
        <fieldset>
          <legend>Antrenmandan sayılacak hareketler</legend>
          <div className="chips">
            {countable.map((e) => (
              <button key={e.id} type="button" aria-pressed={values.exerciseIds.includes(e.id)} onClick={() => toggleExercise(e.id)}>
                {e.name}
              </button>
            ))}
          </div>
          <p className="note">Bu hareketlerin tekrarları antrenmandan kendiliğinden eklenir; ayrıca elle girme.</p>
        </fieldset>
      )}

      <fieldset>
        <legend>Hızlı ekleme butonları</legend>
        <div className="three">
          {values.quick.map((q, i) => (
            <input
              key={i}
              inputMode="decimal"
              aria-label={`${i + 1}. buton miktarı`}
              value={q}
              autoComplete="off"
              onChange={(e) => set({ quick: values.quick.map((x, j) => (j === i ? e.target.value : x)) })}
            />
          ))}
        </div>
        {errors.quick && <p className="error">{errors.quick}</p>}
      </fieldset>

      {goalId && <p className="note">Hedef sayısı ve günlerdeki değişiklik bugünden başlar; önceki günler değişmez.</p>}
      <button className="button primary">Kaydet</button>
      {goalId && (
        <button type="button" className="button" onClick={() => void archive()}>
          Hedefi kaldır
        </button>
      )}
    </form>
  )
}

const Field = ({ label, error, children }: { label: string; error?: string; children: React.ReactNode }) => (
  <label className="field">
    <span>{label}</span>
    {children}
    {error && <span className="error">{error}</span>}
  </label>
)
