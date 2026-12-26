import { useSyncExternalStore } from 'react'

const subscribe = (cb: () => void) => {
  window.addEventListener('hashchange', cb)
  return () => window.removeEventListener('hashchange', cb)
}

/** "#/hedefler/yeni" -> "/hedefler/yeni" */
export const useRoute = () =>
  useSyncExternalStore(subscribe, () => decodeURIComponent(location.hash.slice(1)) || '/')

export const go = (path: string) => {
  location.hash = path
}

/** Geri tuşunda kapanmış forma dönülmesin diye geçmişe eklemeden gider. */
export const replace = (path: string) => location.replace(`#${path}`)
