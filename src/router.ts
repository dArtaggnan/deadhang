import { useSyncExternalStore } from 'react'

const current = () => decodeURIComponent(location.hash.slice(1)) || '/'

/**
 * Tarayıcı geçmişinin uygulamadaki karşılığı. Geri dönüşler yeni sayfa eklemez, geçmişte geri gider;
 * böylece iPhone'da kenardan kaydırınca kapanmış formlar yeniden açılmaz.
 * Her kaydın sırası `history.state.i` içinde, yolları `stack` içinde durur (sayfa yenilense de kalır).
 */
const KEY = 'route-stack'
let stack: string[] = []
let index = 0
const listeners = new Set<() => void>()
/** Geri gidilirken varılması beklenen sayfa */
let expected: string | null = null

const stateIndex = () => (history.state as { i?: number } | null)?.i
function mark(path = current()) {
  stack = [...stack.slice(0, index), path]
  history.replaceState({ i: index }, '')
  save()
}
const save = () => { try { sessionStorage.setItem(KEY, JSON.stringify(stack)) } catch { /* gizli kip */ } }

function sync() {
  const i = stateIndex()
  if (i !== undefined) index = i
  else {
    // Aynı bağlantıya yeniden dokunmak kaydın işaretini siler ama yeni kayıt açmaz
    if (stack[index] !== current()) index++
    mark()
  }
  // Tarayıcı aynı adresi iki kez yazdıysa geri gitmek yetmez; beklenen sayfa doğrudan açılır
  const target = expected
  expected = null
  if (target !== null && current() !== target) return replace(target)
  listeners.forEach((l) => l())
}

export function startRouter() {
  history.scrollRestoration = 'manual'
  const i = stateIndex()
  if (i === undefined) mark()
  else {
    index = i
    try { stack = JSON.parse(sessionStorage.getItem(KEY) ?? '[]') as string[] } catch { stack = [] }
    stack[index] = current()
  }
  window.addEventListener('popstate', sync)
  window.addEventListener('hashchange', sync)
}

const subscribe = (cb: () => void) => {
  listeners.add(cb)
  return () => { listeners.delete(cb) }
}

/** "#/hedefler/yeni" -> "/hedefler/yeni" */
export const useRoute = () => useSyncExternalStore(subscribe, current)

export const go = (path: string) => {
  location.hash = path
}

/** Bulunulan sayfanın yerine geçer; geri dönünce o sayfa açılmaz. */
export function replace(path: string) {
  history.replaceState({ i: index }, '', `#${path}`)
  stack[index] = path
  save()
  listeners.forEach((l) => l())
}

function travel(at: number) {
  expected = stack[at] ?? null
  history.go(at - index)
}

/** Geçmişte varsa o sayfaya geri gider, aradakiler kapanır; yoksa bulunulan sayfanın yerine açar. */
export function returnTo(path: string) {
  const at = stack.slice(0, index).lastIndexOf(path)
  if (at >= 0) travel(at)
  else replace(path)
}

/**
 * Geri düğmesi: gelinen sayfaya döner. Aynı bölümün ayrıntı sayfaları atlanır (hareketten harekete
 * geçilmişse doğrudan listeye); geçmişte dönülecek sayfa yoksa üst sayfa açılır.
 */
export function goBack(parent: string) {
  const here = current()
  const inside = (path: string) => path === here || path.startsWith(`${here}/`) || (parent !== '/' && path.startsWith(`${parent}/`))
  let at = index - 1
  while (at >= 0 && inside(stack[at] ?? here)) at--
  if (at >= 0) travel(at)
  else replace(parent)
}
