/** Eksi/artı ile değer değiştirme. Yazı alanı açmadığı için tek elle kullanılır. */
export function Stepper({ label, value, unit, step = 1, min = 0, max, format = String, onChange }: {
  label: string
  value: number
  unit?: string
  step?: number
  min?: number
  max: number
  format?: (value: number) => string
  onChange: (value: number) => void
}) {
  return (
    <div className="stepper" role="group" aria-label={label}>
      <span className="stepper-label">{label}</span>
      <button type="button" disabled={value <= min} aria-label={`${label}: azalt`} onClick={() => onChange(Math.max(min, value - step))}>
        −
      </button>
      <output><b>{format(value)}</b>{unit && ` ${unit}`}</output>
      <button type="button" disabled={value >= max} aria-label={`${label}: artır`} onClick={() => onChange(Math.min(max, value + step))}>
        +
      </button>
    </div>
  )
}
