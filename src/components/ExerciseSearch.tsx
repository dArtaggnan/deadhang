import { useEffect, useState, type ReactNode } from 'react'
import { CATEGORIES, EQUIPMENT, EXERCISES, type Exercise } from '../data/exercises'
import { findExercises, NO_FILTER, type Filter } from '../logic/search'

export const exerciseLine = (e: Exercise) => `${CATEGORIES[e.category]}, zorluk ${e.difficulty}/5`

/** Yalnızca listede karşılığı olan seçenekler gösterilir. */
const present = <T extends string>(labels: Record<T, string>, key: (e: Exercise) => T) =>
  (Object.entries(labels) as [T, string][]).filter(([k]) => EXERCISES.some((e) => key(e) === k))
const CATEGORY = present(CATEGORIES, (e) => e.category)
const TOOLS = present(EQUIPMENT, (e) => e.equipment)

/**
 * Hareket arama ve süzme; hem kütüphanede hem antrenmana hareket eklerken kullanılır.
 * `kept` verilirse süzgeç orada saklanır ve ekran yeniden açılınca kaldığı gibi gelir.
 */
export function ExerciseSearch({ kept, children }: { kept?: { filter: Filter }; children: (list: Exercise[]) => ReactNode }) {
  const [filter, setFilter] = useState<Filter>(kept?.filter ?? NO_FILTER)
  useEffect(() => {
    if (kept) kept.filter = filter
  }, [kept, filter])
  const set = (change: Partial<Filter>) => setFilter((f) => ({ ...f, ...change }))
  const list = findExercises(EXERCISES, filter)
  const active = filter.text !== '' || !!(filter.category || filter.difficulty || filter.equipment)

  return (
    <>
      <div className="search">
        <input
          type="search" enterKeyHint="search" autoComplete="off" autoCorrect="off" placeholder="Hareket ara" aria-label="Hareket ara"
          value={filter.text} onChange={(e) => set({ text: e.target.value })}
        />
        <div className="filters">
          <Select label="Kategori" value={filter.category} options={CATEGORY} onChange={(category) => set({ category })} />
          <Select
            label="Zorluk" value={filter.difficulty === null ? null : String(filter.difficulty)}
            options={['1', '2', '3', '4', '5'].map((n) => [n, `Zorluk ${n}`])}
            onChange={(v) => set({ difficulty: v === null ? null : (Number(v) as Exercise['difficulty']) })}
          />
          <Select label="Ekipman" value={filter.equipment} options={TOOLS} onChange={(equipment) => set({ equipment })} />
        </div>
        {active && (
          <p className="search-count" role="status">
            {list.length} hareket <button onClick={() => setFilter(NO_FILTER)}>Temizle</button>
          </p>
        )}
      </div>
      {children(list)}
    </>
  )
}

/** Telefonun kendi seçicisi: tek elle kullanılır ve ekranda az yer tutar. */
function Select<T extends string>({ label, value, options, onChange }: {
  label: string
  value: T | null
  options: (readonly [T, string])[] | [T, string][]
  onChange: (value: T | null) => void
}) {
  return (
    <select aria-label={label} className={value ? 'on' : undefined} value={value ?? ''} onChange={(e) => onChange((e.target.value || null) as T | null)}>
      <option value="">{label}</option>
      {options.map(([v, text]) => <option key={v} value={v}>{text}</option>)}
    </select>
  )
}
