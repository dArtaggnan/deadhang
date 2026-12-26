import { useRegisterSW } from 'virtual:pwa-register/react'

export function UpdateBanner() {
  const {
    needRefresh: [needRefresh, setNeedRefresh],
    updateServiceWorker,
  } = useRegisterSW()
  if (!needRefresh) return null
  return (
    <div className="update" role="status">
      <span>Yeni sürüm hazır.</span>
      <button onClick={() => setNeedRefresh(false)}>Sonra</button>
      <button className="strong" onClick={() => void updateServiceWorker(true)}>
        Yenile
      </button>
    </div>
  )
}
