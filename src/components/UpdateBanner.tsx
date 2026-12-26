import { useRegisterSW } from 'virtual:pwa-register/react'

/** Antrenman sürerken gösterilmez; oturumdan çıkınca sorar. */
export function UpdateBanner({ hidden }: { hidden: boolean }) {
  const {
    needRefresh: [needRefresh, setNeedRefresh],
    updateServiceWorker,
  } = useRegisterSW()
  if (!needRefresh || hidden) return null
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
