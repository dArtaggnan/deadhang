/** Açma kapama satırı. */
export const Switch = ({ label, note, checked, onChange }: {
  label: string
  note?: string
  checked: boolean
  onChange: (checked: boolean) => void
}) => (
  <button type="button" role="switch" className="switch" aria-checked={checked} aria-label={label} onClick={() => onChange(!checked)}>
    <span><b>{label}</b>{note && <small>{note}</small>}</span>
    <i aria-hidden="true" />
  </button>
)
