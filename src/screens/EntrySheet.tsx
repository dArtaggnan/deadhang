import { useEffect, useRef, useState, type FormEvent } from 'react'
import { Icon } from '../components/Icon'
import { useToast } from '../components/Toast'
import { putEntry, removeEntry } from '../db/db'
import type { Entry, GoalProgress } from '../logic/goals'
import { formatNumber, parseNumber } from '../logic/number'

const timeFormat = new Intl.DateTimeFormat('tr-TR', { hour: '2-digit', minute: '2-digit' })

/** Başka miktar girme ve günün kayıtlarını silme penceresi. */
export function EntrySheet({ progress, entries, typing, onAdd, onClose }: {
  progress: GoalProgress
  /** Açılınca doğrudan miktar alanına odaklanılsın mı */
  typing: boolean
  entries: Entry[]
  onAdd: (amount: number) => void
  onClose: () => void
}) {
  const { goal, total, target } = progress
  const ref = useRef<HTMLDialogElement>(null)
  const input = useRef<HTMLInputElement>(null)
  const [text, setText] = useState('')
  const [error, setError] = useState('')
  const toast = useToast()

  useEffect(() => {
    const dialog = ref.current
    if (!dialog || dialog.open) return
    dialog.showModal()
    if (typing) input.current?.focus()
    else dialog.focus()
  }, [typing])

  // iOS klavyesi sayfayı küçültmez, üstünü örter; pencere klavyenin üstünde kalan alana oturtulur.
  useEffect(() => {
    const viewport = window.visualViewport
    if (!viewport) return
    const place = () => {
      const covered = Math.max(0, window.innerHeight - viewport.height - viewport.offsetTop)
      ref.current?.style.setProperty('--keyboard', `${covered}px`)
    }
    place()
    viewport.addEventListener('resize', place)
    viewport.addEventListener('scroll', place)
    return () => {
      viewport.removeEventListener('resize', place)
      viewport.removeEventListener('scroll', place)
    }
  }, [])

  function submit(event: FormEvent) {
    event.preventDefault()
    const amount = parseNumber(text)
    if (!amount) return setError('Sıfırdan büyük bir sayı yaz.')
    onAdd(amount)
    onClose()
  }

  async function remove(entry: Entry) {
    await removeEntry(entry.id)
    toast({ text: `${formatNumber(entry.amount)} ${goal.unit} silindi`, undo: () => putEntry(entry) })
  }

  return (
    <dialog
      ref={ref}
      tabIndex={-1}
      className="sheet"
      aria-label={goal.name}
      onClose={onClose}
      onClick={(e) => e.target === ref.current && onClose()}
    >
      <div className="sheet-body">
        <header>
          <h2>{goal.name}</h2>
          <button className="icon-button" onClick={onClose} aria-label="Kapat">
            <Icon name="close" />
          </button>
        </header>
        <p className="sheet-total">
          Bugün {formatNumber(total)} / {formatNumber(target)} {goal.unit}
        </p>
        <form className="amount-form" onSubmit={submit}>
          <label htmlFor="amount">Miktar ({goal.unit})</label>
          <input
            ref={input}
            id="amount"
            inputMode="decimal"
            autoComplete="off"
            value={text}
            aria-invalid={!!error}
            aria-describedby={error ? 'amount-error' : undefined}
            onChange={(e) => {
              setText(e.target.value)
              setError('')
            }}
          />
          <button className="button primary">Ekle</button>
          {error && <p id="amount-error" className="error">{error}</p>}
        </form>
        {entries.length > 0 && (
          <>
            <h3>Bugünün kayıtları</h3>
            <ul className="entries">
              {[...entries].sort((a, b) => b.at - a.at).map((e) => (
                <li key={e.id}>
                  <span>{timeFormat.format(e.at)}</span>
                  <b>+{formatNumber(e.amount)} {goal.unit}</b>
                  <button onClick={() => void remove(e)} aria-label={`${formatNumber(e.amount)} ${goal.unit} kaydını sil`}>
                    Sil
                  </button>
                </li>
              ))}
            </ul>
          </>
        )}
        <a className="button" href={`#/hedefler/${goal.id}`}>Hedefi düzenle</a>
      </div>
    </dialog>
  )
}
