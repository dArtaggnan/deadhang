/** Saat seçme satırı; telefonun kendi saat seçicisi açılır. Boş bırakılınca `null` verir. */
export const TimeField = ({ label, note, value, onChange }: {
  label: string
  note?: string
  value: string | undefined
  onChange: (time: string | null) => void
}) => (
  <label className="time-field">
    <span>{label}{note && <small>{note}</small>}</span>
    <span className={value ? 'time' : 'time none'}>
      <input type="time" aria-label={label} value={value ?? ''} onChange={(e) => onChange(e.target.value || null)} />
    </span>
  </label>
)
