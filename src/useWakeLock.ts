import { useEffect } from 'react'

/** Oturumda ekran kendiliğinden kapanmasın. Desteklenmiyorsa sayaç yine doğru kalır. */
export function useWakeLock() {
  useEffect(() => {
    let lock: WakeLockSentinel | null = null
    let gone = false
    const request = async () => {
      if (document.visibilityState !== 'visible') return
      try {
        lock = await navigator.wakeLock?.request('screen')
        if (gone) void lock?.release()
      } catch {
        // Düşük pil modunda reddedilebilir
      }
    }
    void request()
    // Uygulama arkaya geçince tarayıcı kilidi bırakır; öne gelince yeniden alınır.
    document.addEventListener('visibilitychange', request)
    return () => {
      gone = true
      document.removeEventListener('visibilitychange', request)
      void lock?.release()
    }
  }, [])
}
