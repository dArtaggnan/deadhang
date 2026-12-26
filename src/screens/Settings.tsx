import { useRef, useState, type ChangeEvent } from 'react'
import { Page } from '../components/Page'
import { useToast } from '../components/Toast'
import { createBackup, parseBackup, restoreBackup, type Backup } from '../db/backup'
import type { Day } from '../logic/day'
import { formatNumber } from '../logic/number'
import { usePush } from '../useReminders'
import { Icon } from '../components/Icon'
import { isInstalled } from '../viewport'
import { readTheme, saveTheme, type Theme } from '../theme'

const THEMES: [Theme, string][] = [['system', 'Sistem'], ['light', 'Açık'], ['dark', 'Koyu']]
const dateFormat = new Intl.DateTimeFormat('tr-TR', { dateStyle: 'long', timeStyle: 'short' })

export function Settings({ today }: { today: Day }) {
  const [theme, setTheme] = useState(readTheme)
  const [pending, setPending] = useState<Backup | null>(null)
  const [error, setError] = useState('')
  const input = useRef<HTMLInputElement>(null)
  const toast = useToast()
  const push = usePush()

  async function exportData() {
    setError('')
    const file = new File([JSON.stringify(await createBackup(), null, 2)], `deadhang-${today}.json`, { type: 'application/json' })
    // iPhone'da paylaşım menüsü "Dosyalara Kaydet" seçeneğini sunar; bilgisayarda doğrudan indirilir.
    if (matchMedia('(pointer: coarse)').matches && navigator.canShare?.({ files: [file] })) {
      try {
        await navigator.share({ files: [file] })
        return
      } catch (e) {
        if ((e as Error).name === 'AbortError') return
      }
    }
    const url = URL.createObjectURL(file)
    const a = document.createElement('a')
    a.href = url
    a.download = file.name
    a.click()
    setTimeout(() => URL.revokeObjectURL(url), 10_000)
  }

  async function pick(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return
    setError('')
    setPending(null)
    try {
      setPending(parseBackup(await file.text()))
    } catch (e) {
      setError((e as Error).message)
    }
  }

  async function restore() {
    if (!pending) return
    try {
      await restoreBackup(pending)
      setPending(null)
      toast({ text: 'Yedek yüklendi' })
    } catch {
      setError('Yedek yüklenemedi. Verilerin değiştirilmedi.')
    }
  }

  return (
    <Page title="Ayarlar" back="/">
      <section className="settings">
        <h2>Tema</h2>
        <div className="segmented">
          {THEMES.map(([value, label]) => (
            <button key={value} aria-pressed={theme === value} onClick={() => { saveTheme(value); setTheme(value) }}>
              {label}
            </button>
          ))}
        </div>
      </section>

      <ul className="link-list settings-link">
        <li>
          <a href="#/hatirlatmalar">
            <span><b>Hatırlatmalar</b><small>{push.status === 'on' ? 'Bildirimler açık' : 'Bildirimler kapalı'}</small></span>
            <Icon name="next" />
          </a>
        </li>
      </ul>

      <section className="settings">
        <h2>Yedek</h2>
        <p className="note">
          Kayıtların yalnızca bu cihazda durur. Yedek dosyasını saklar veya başka bir cihazda açarsın.
        </p>
        <button className="button" onClick={() => void exportData()}>Yedeği dışa aktar</button>
        <button className="button" onClick={() => input.current?.click()}>Yedekten yükle</button>
        <input ref={input} type="file" accept=".json,application/json" hidden onChange={(e) => void pick(e)} />
        {error && <p className="error" role="alert">{error}</p>}
        {pending && (
          <div className="confirm" role="alertdialog" aria-label="Yedekten yükle">
            <p>
              <b>{dateFormat.format(new Date(pending.exportedAt))}</b> tarihli yedekte {formatNumber(pending.data.goals.length)} hedef,{' '}
              {formatNumber(pending.data.entries.length)} kayıt ve{' '}
              {formatNumber(pending.data.sessions.length)} antrenman var. Bu cihazdaki tüm verinin yerine geçecek; bu işlem geri alınamaz.
            </p>
            <button className="button primary" onClick={() => void restore()}>Verimin yerine koy</button>
            <button className="button" onClick={() => setPending(null)}>Vazgeç</button>
          </div>
        )}
      </section>

      {!isInstalled() && (
        <section className="settings">
          <h2>Ana ekrana ekle</h2>
          <p className="note">
            iPhone ve iPad: Safari'de Paylaş, sonra Ana Ekrana Ekle. Mac: Safari'de Dosya, sonra Dock'a Ekle.
            Ana ekrandaki uygulamanın kayıtları Safari'dekinden ayrıdır; önce ekle, sonra veri gir.
          </p>
        </section>
      )}
    </Page>
  )
}
