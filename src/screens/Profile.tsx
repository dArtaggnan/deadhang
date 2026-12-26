import { useLiveQuery } from 'dexie-react-hooks'
import { useRef, useState, type FormEvent } from 'react'
import { Icon } from '../components/Icon'
import { Page } from '../components/Page'
import { Sheet } from '../components/Sheet'
import { useToast } from '../components/Toast'
import { formatDate, Sparkline, TrendChart } from '../components/TrendChart'
import { exerciseName } from '../data/exercises'
import { addMeasurement, db, planUndo, putMeasurement, removeMeasurement, saveProfile, saveWeek, type Values } from '../db/db'
import { WEEKDAYS, type Day } from '../logic/day'
import { formatNumber, parseNumber, toInput } from '../logic/number'
import { DAY_OPTIONS, makePlan } from '../logic/planner'
import { ageOn, latestOf, METRICS, pointsOf, type Metric, type MetricId, type Point, type Profile } from '../logic/profile'
import { estimateSeconds, formatMinutes, unitOf } from '../logic/workout'
import { goBack, replace, returnTo } from '../router'

const useProfile = () =>
  useLiveQuery(async () => {
    const [profile, measurements, sets] = await Promise.all([db.profile.get('me'), db.measurements.toArray(), db.sets.toArray()])
    return { profile: profile ?? null, measurements, sets, latest: latestOf(measurements, sets) }
  })

export function ProfileScreen({ today }: { today: Day }) {
  const data = useProfile()
  const [open, setOpen] = useState<MetricId | null>(null)
  if (!data) return null
  const { profile, measurements, sets } = data
  if (!profile) {
    return (
      <Page title="Profil">
        <section className="empty">
          <h2>Önce seni tanıyalım</h2>
          <p>Yaşını, boyunu, kilonu ve kaç şınav, barfiks çekebildiğini yaz. Buna göre haftalık programın çıksın, ilerlemeni buradan izle.</p>
          <a className="button primary" href="#/profil/bilgiler">Bilgilerimi gir</a>
        </section>
      </Page>
    )
  }
  const metric = METRICS.find((m) => m.id === open)
  return (
    <Page title="Profil" subtitle={`${ageOn(profile, today)} yaş, ${formatNumber(profile.height)} cm`}>
      <h2 className="page-heading">İlerleme</h2>
      <ul className="link-list metrics">
        {METRICS.map((m) => {
          const points = pointsOf(m.id, measurements, sets)
          return (
            <li key={m.id}>
              <button onClick={() => setOpen(m.id)} aria-label={`${m.name} ilerlemesini aç`}>
                <span><b>{m.name}</b><small>{changeText(points, m.unit)}</small></span>
                <Sparkline points={points} />
                {points.length > 0
                  ? <span className="metric-value"><b>{formatNumber(points.at(-1)!.value)}</b> {m.unit}</span>
                  : <span className="metric-value">Ekle</span>}
              </button>
            </li>
          )
        })}
      </ul>
      <p className="note">Antrenmanda son değerini geçersen buraya kendiliğinden eklenir.</p>
      <div className="stack">
        <a className="button primary" href="#/profil/plan">Bana göre program</a>
        <a className="button" href="#/profil/bilgiler">Bilgilerimi düzenle</a>
      </div>
      {metric && <MetricSheet key={metric.id} metric={metric} points={pointsOf(metric.id, measurements, sets)} today={today} onClose={() => setOpen(null)} />}
    </Page>
  )
}

/** Kilonun artması veya azalması iyi/kötü diye yorumlanmaz, yalnızca fark yazılır. */
function changeText(points: Point[], unit: string) {
  const [first, last] = [points[0], points.at(-1)]
  if (!first || !last) return 'Henüz ölçüm yok'
  if (points.length === 1) return `Başlangıç, ${formatDate(first.day)}`
  const change = Math.round((last.value - first.value) * 100) / 100
  return `Başlangıç ${formatNumber(first.value)}, ${change === 0 ? 'fark yok' : `${change > 0 ? '+' : '−'}${formatNumber(Math.abs(change))} ${unit}`}`
}

/** Sınırlar dışında veya sayı değilse gösterilecek mesaj; geçerliyse null */
const problemWith = (m: { min: number; max: number; unit: string }, value: number | null) =>
  value === null || value < m.min || value > m.max ? `${formatNumber(m.min)} ile ${formatNumber(m.max)} ${m.unit} arasında bir sayı yaz.`
    : m.unit !== 'kg' && !Number.isInteger(value) ? 'Tam sayı yaz.' : null

function MetricSheet({ metric, points, today, onClose }: { metric: Metric; points: Point[]; today: Day; onClose: () => void }) {
  const input = useRef<HTMLInputElement>(null)
  const [text, setText] = useState('')
  const [error, setError] = useState('')
  const toast = useToast()

  async function submit(event: FormEvent) {
    event.preventDefault()
    const value = parseNumber(text)
    const problem = problemWith(metric, value)
    if (problem || value === null) return setError(problem ?? '')
    const undo = await addMeasurement(metric.id, value, today)
    setText('')
    toast({ text: `${metric.name}: ${formatNumber(value)} ${metric.unit}`, undo })
    onClose()
  }
  async function remove(p: Point) {
    const row = await db.measurements.get(`${p.day}:${metric.id}`)
    if (!row) return
    await removeMeasurement(row.id)
    toast({ text: `${formatDate(p.day)} ölçümü silindi`, undo: () => putMeasurement(row) })
  }

  return (
    <Sheet title={metric.name} onClose={onClose} focus={points.length === 0 ? input : undefined}>
      <TrendChart points={points} unit={metric.unit} name={metric.name} />
      <form className="amount-form" onSubmit={(e) => void submit(e)}>
        <label htmlFor="measure">{metric.id === 'weight' ? 'Bugünkü kilon (kg)' : `Bugün tek seferde en fazla (${metric.unit})`}</label>
        <input
          ref={input} id="measure" inputMode="decimal" autoComplete="off" value={text} aria-invalid={!!error}
          aria-describedby={error ? 'measure-error' : undefined}
          onChange={(e) => { setText(e.target.value); setError('') }}
        />
        <button className="button primary">Kaydet</button>
        {error && <p id="measure-error" className="error">{error}</p>}
      </form>
      {points.length > 0 && (
        <>
          <h3>Kayıtlar</h3>
          <ul className="entries">
            {[...points].reverse().map((p) => (
              <li key={p.day}>
                <span>{formatDate(p.day)}</span>
                <b>{formatNumber(p.value)} {metric.unit}</b>
                {p.from === 'workout'
                  ? <span className="from">Antrenmandan</span>
                  : <button onClick={() => void remove(p)} aria-label={`${formatDate(p.day)} ölçümünü sil`}>Sil</button>}
              </li>
            ))}
          </ul>
        </>
      )}
    </Sheet>
  )
}

const TESTS = METRICS.filter((m) => m.id !== 'weight')
const EQUIPMENT_OPTIONS = [['bar', 'Barfiks barı'], ['parallel', 'Paralel bar']] as const

export function ProfileForm({ today }: { today: Day }) {
  const data = useProfile()
  // İlk okunan hâliyle açılır; yazarken arkadaki değişiklik formu sıfırlamaz
  const initial = useRef<typeof data>(undefined)
  initial.current ??= data
  return (
    <Page title="Bilgilerim" back="/profil">
      {initial.current && <Form profile={initial.current.profile} latest={initial.current.latest} today={today} />}
    </Page>
  )
}

function Form({ profile, latest, today }: { profile: Profile | null; latest: Values; today: Day }) {
  const [values, setValues] = useState<Record<string, string>>({
    age: profile ? String(ageOn(profile, today)) : '',
    height: profile ? toInput(profile.height) : '',
    ...Object.fromEntries(METRICS.map((m) => [m.id, latest[m.id] === undefined ? '' : toInput(latest[m.id]!)])),
  })
  const [equipment, setEquipment] = useState<Profile['equipment']>(profile?.equipment ?? [])
  const [days, setDays] = useState(profile?.days ?? 3)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const form = useRef<HTMLFormElement>(null)

  async function submit(event: FormEvent) {
    event.preventDefault()
    const age = parseNumber(values.age!)
    const height = parseNumber(values.height!)
    const next: Record<string, string> = {}
    const check = (key: string, value: number | null, rule: Parameters<typeof problemWith>[0]) => {
      const problem = problemWith(rule, value)
      if (problem) next[key] = problem
    }
    check('age', age, { min: 10, max: 100, unit: 'yaş' })
    check('height', height, { min: 100, max: 250, unit: 'cm' })
    const measured: Values = {}
    for (const m of METRICS) {
      if (m.id !== 'weight' && !values[m.id]!.trim()) continue
      const value = parseNumber(values[m.id]!)
      check(m.id, value, m)
      // Değişmeyen değer yeni ölçüm sayılmaz
      if (value !== null && value !== latest[m.id]) measured[m.id] = value
    }
    setErrors(next)
    const first = Object.keys(next)[0]
    if (first || age === null || height === null) {
      form.current?.querySelector<HTMLInputElement>(`[name="${first}"]`)?.focus()
      return
    }
    const sameAge = profile && age === ageOn(profile, today)
    await saveProfile(
      { age: sameAge ? profile.age : age, ageFrom: sameAge ? profile.ageFrom : today, height, equipment, days },
      measured, today,
    )
    if (profile) returnTo('/profil')
    else replace('/profil/plan')
  }

  const field = (key: string, label: string) => (
    <div className="field">
      <label className="field">
        <span>{label}</span>
        <input
          name={key} inputMode="decimal" autoComplete="off" value={values[key]} aria-invalid={!!errors[key]}
          aria-describedby={errors[key] ? `${key}-error` : undefined}
          onChange={(e) => setValues((v) => ({ ...v, [key]: e.target.value }))}
        />
      </label>
      {errors[key] && <p id={`${key}-error`} className="error">{errors[key]}</p>}
    </div>
  )

  return (
    <form ref={form} className="form" onSubmit={(e) => void submit(e)} noValidate>
      <div className="three">
        {field('age', 'Yaş')}
        {field('height', 'Boy (cm)')}
        {field('weight', 'Kilo (kg)')}
      </div>
      <fieldset>
        <legend>Tek seferde en fazla kaç tane yapabiliyorsun?</legend>
        <p className="note">Hiç yapamıyorsan 0 yaz. Bilmediğini boş bırak, program orada kolaydan başlar.</p>
        <div className="two spaced">{TESTS.map((m) => <div key={m.id}>{field(m.id, `${m.name} (${m.unit})`)}</div>)}</div>
      </fieldset>
      <fieldset>
        <legend>Elinde ne var?</legend>
        <div className="chips">
          {EQUIPMENT_OPTIONS.map(([id, label]) => (
            <button key={id} type="button" aria-pressed={equipment.includes(id)}
              onClick={() => setEquipment((list) => (list.includes(id) ? list.filter((x) => x !== id) : [...list, id]))}>
              {label}
            </button>
          ))}
        </div>
      </fieldset>
      <fieldset>
        <legend>Haftada kaç gün çalışmak istersin?</legend>
        <div className="segmented four">
          {DAY_OPTIONS.map((d) => <button key={d} type="button" aria-pressed={days === d} onClick={() => setDays(d)}>{d} gün</button>)}
        </div>
      </fieldset>
      <p className="note">Bilgilerin yalnızca bu cihazda durur.</p>
      <button className="button primary">{profile ? 'Kaydet' : 'Programımı oluştur'}</button>
    </form>
  )
}

/** Bilgilerden çıkan programın önizlemesi; kullanıcı onaylamadan haftaya yazılmaz. */
export function PersonalPlan({ today }: { today: Day }) {
  const data = useProfile()
  const planned = useLiveQuery(() => db.planDays.filter((p) => !!p.workout).count())
  const toast = useToast()
  if (!data || planned === undefined) return null
  const { profile, latest } = data
  if (!profile) {
    return <Page title="Bana göre program" back="/profil"><a className="button primary" href="#/profil/bilgiler">Önce bilgilerimi gir</a></Page>
  }
  const plan = makePlan({ ...profile, age: ageOn(profile, today), latest })

  async function apply() {
    const undo = await planUndo()
    await saveWeek(plan.week, today)
    returnTo('/program')
    toast({ text: 'Haftalık programın hazır', undo })
  }

  return (
    <Page title="Bana göre program" subtitle={`Haftada ${profile.days} gün`} back="/profil">
      <div className="form">
        <section className="levels">
          <h2>Başlangıç noktan</h2>
          <ul>
            {plan.starts.map((s) => (
              <li key={s.metric}>
                <span>{METRICS.find((m) => m.id === s.metric)!.name}<small>{s.known === undefined ? 'bilinmiyor' : `en fazla ${formatNumber(s.known)}`}</small></span>
                <Icon name="next" />
                <span><b>{exerciseName(s.exerciseId)}</b><small>set başına {s.target} {unitOf(s.exerciseId)}</small></span>
              </li>
            ))}
          </ul>
          {plan.notes.map((n) => <p key={n} className="note">{n}</p>)}
        </section>
        <ul className="templates">
          {Object.entries(plan.week).map(([d, w]) => (
            <li key={d}>
              <h2>{WEEKDAYS[Number(d)]}</h2>
              <p className="note">{w.name}, {formatMinutes(estimateSeconds(w))}</p>
              <ul className="moves-of-day">
                {w.blocks.flatMap((b) => b.items.map((i) => (
                  <li key={b.id + i.exerciseId}><span>{exerciseName(i.exerciseId)}</span><span>{b.sets} × {i.target}{unitOf(i.exerciseId) === 'saniye' ? ' sn' : ''}</span></li>
                )))}
              </ul>
            </li>
          ))}
        </ul>
        <p className="note">
          Sayılar başlangıç tahminidir; her günü Program ekranında değiştirebilirsin. Ağrın veya sağlık sorunun varsa önce doktoruna danış.
        </p>
        {planned > 0 && <p className="note">Şu anki haftanın tamamının yerine geçer. Geçmiş kayıtların durur.</p>}
        <button className="button primary" onClick={() => void apply()}>Bu programı kullan</button>
        <button type="button" className="button" onClick={() => goBack('/profil')}>Şimdi değil</button>
      </div>
    </Page>
  )
}
