import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react'

/** Sayfa değiştiren eylemin kendi bildirimi, o geçişle birlikte kapanmasın. */
const KEEP_MS = 500

interface ToastData {
  text: string
  undo?: () => unknown
}

const ToastContext = createContext<(toast: ToastData) => void>(() => {})
export const useToast = () => useContext(ToastContext)

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toast, setToast] = useState<ToastData | null>(null)
  const show = useCallback((t: ToastData) => setToast(t), [])

  useEffect(() => {
    if (!toast) return
    const shownAt = Date.now()
    const timer = setTimeout(() => setToast(null), 6000)
    // Başka ekrana geçilince kapanır; formdaki butonların üstünü örtmesin.
    const onRoute = () => Date.now() - shownAt > KEEP_MS && setToast(null)
    window.addEventListener('hashchange', onRoute)
    return () => {
      clearTimeout(timer)
      window.removeEventListener('hashchange', onRoute)
    }
  }, [toast])

  return (
    <ToastContext value={show}>
      {children}
      <div className="toast-area" role="status">
        {toast && (
          <div className="toast">
            <span>{toast.text}</span>
            {toast.undo && (
              <button
                onClick={() => {
                  void toast.undo?.()
                  setToast(null)
                }}
              >
                Geri al
              </button>
            )}
          </div>
        )}
      </div>
    </ToastContext>
  )
}
