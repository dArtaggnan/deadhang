import { useEffect, useRef, type ReactNode, type RefObject } from 'react'
import { Icon } from './Icon'

/** Alttan açılan pencere. `focus` verilirse açılınca o alana odaklanır. */
export function Sheet({ title, onClose, focus, children }: {
  title: string
  onClose: () => void
  focus?: RefObject<HTMLElement | null>
  children: ReactNode
}) {
  const ref = useRef<HTMLDialogElement>(null)

  useEffect(() => {
    const dialog = ref.current
    if (!dialog || dialog.open) return
    dialog.showModal()
    ;(focus?.current ?? dialog).focus()
  }, [focus])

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

  return (
    <dialog
      ref={ref}
      tabIndex={-1}
      className="sheet"
      aria-label={title}
      onClose={onClose}
      onClick={(e) => e.target === ref.current && onClose()}
    >
      <div className="sheet-body">
        <header>
          <h2>{title}</h2>
          <button className="icon-button" onClick={onClose} aria-label="Kapat">
            <Icon name="close" />
          </button>
        </header>
        {children}
      </div>
    </dialog>
  )
}
