/** Ana ekrandan mı açıldı */
export const isInstalled = () =>
  window.matchMedia('(display-mode: standalone)').matches || (navigator as { standalone?: boolean }).standalone === true

/**
 * iPhone, ana ekrandan açılan uygulamada ekranı bazen durum çubuğu kadar kısa sayar (WebKit 313800); alttaki sekmeler
 * o kadar yukarıda kalır. İçerik ekrandan uzun olduğunda ve sayfa yeniden yerleştiğinde doğru boya döner.
 * Bu yüzden gövde en az gerçek ekran boyu tutulur ve kısa kalınca yerleşim yeniden hesaplatılır.
 */
export function screenHeight(): number | null {
  // Yalnızca iPhone ve iPad'in tam ekran penceresi; Mac'te pencere ekrandan küçüktür
  if (!isInstalled() || (navigator as { standalone?: boolean }).standalone === undefined || navigator.maxTouchPoints < 2) return null
  const [short, long] = [Math.min(screen.width, screen.height), Math.max(screen.width, screen.height)]
  if (window.innerWidth === short) return long
  return window.innerWidth === long ? short : null
}

const typing = () => document.activeElement?.matches('input, select, textarea') ?? false
const isShort = () => {
  const full = screenHeight()
  return full !== null && !typing() && window.innerHeight < full - 4
}

function remeasure() {
  const full = screenHeight()
  const { style } = document.documentElement
  if (full === null) style.removeProperty('--screen')
  else style.setProperty('--screen', `${full}px`)
  if (!isShort()) return
  const root = document.getElementById('root')
  const y = window.scrollY
  if (root && !document.querySelector('dialog[open]')) {
    root.style.display = 'none'
    void root.offsetHeight
    root.style.display = ''
  }
  window.scrollTo(0, y + 1)
  window.scrollTo(0, y)
}

export function keepViewportFull() {
  let timers: number[] = []
  const check = () => {
    timers.forEach(clearTimeout)
    // iOS doğru boyu açılıştan biraz sonra bildirebilir; düzelince diğer denemeler bir şey yapmaz
    timers = [0, 100, 350, 1000].map((ms) => window.setTimeout(remeasure, ms))
  }
  remeasure()
  check()
  window.addEventListener('pageshow', check)
  window.addEventListener('orientationchange', check)
  window.addEventListener('focusout', check)
  document.addEventListener('visibilitychange', () => { if (!document.hidden) check() })
}
