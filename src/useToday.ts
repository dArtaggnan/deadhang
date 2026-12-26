import { useEffect, useState } from 'react'
import { msUntilNextDay, toDay } from './logic/day'

/** Gece yarısında ve uygulama öne geldiğinde güncellenen bugünün tarihi. */
export function useToday() {
  const [today, setToday] = useState(() => toDay(new Date()))
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>
    const refresh = () => {
      clearTimeout(timer)
      setToday(toDay(new Date()))
      timer = setTimeout(refresh, msUntilNextDay(new Date()) + 500)
    }
    refresh()
    document.addEventListener('visibilitychange', refresh)
    window.addEventListener('pageshow', refresh)
    return () => {
      clearTimeout(timer)
      document.removeEventListener('visibilitychange', refresh)
      window.removeEventListener('pageshow', refresh)
    }
  }, [])
  return today
}
