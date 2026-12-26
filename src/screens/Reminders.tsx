import { useLiveQuery } from 'dexie-react-hooks'
import { useState } from 'react'
import { Page } from '../components/Page'
import { Stepper } from '../components/Stepper'
import { Switch } from '../components/Switch'
import { TimeField } from '../components/TimeField'
import { db, saveReminders, saveTime } from '../db/db'
import { WEEKDAYS, type Day } from '../logic/day'
import { formatNumber } from '../logic/number'
import { LEAD, WATER_FROM, WATER_TO } from '../logic/reminders'
import { disablePush, enablePush } from '../push'
import { usePush, useReminders } from '../useReminders'
import { useWeek } from './Program'

const formatGap = (minutes: number) => `${formatNumber(minutes / 60)} saat`

export function RemindersScreen({ today }: { today: Day }) {
  const settings = useReminders()
  const week = useWeek(today)
  const hasWater = useLiveQuery(async () => (await db.goals.toArray()).some((g) => g.kind === 'water' && (!g.archivedFrom || today < g.archivedFrom)), [today])
  if (!settings || !week || hasWater === undefined) return <Page title="Hatırlatmalar" back="/ayarlar">{null}</Page>
  const days = week.flatMap((w, d) => (w ? [{ d, name: w.name }] : []))

  return (
    <Page title="Hatırlatmalar" back="/ayarlar">
      <PushSection />

      <section className="settings">
        <h2>Neler hatırlatılsın?</h2>
        <div className="switch-group">
          <Switch
            label="Su" checked={settings.water} onChange={(water) => void saveReminders({ water })}
            note={hasWater ? `Bir süredir su girmediysen, ${WATER_FROM} ile ${WATER_TO} arasında.` : 'Su hedefin yok; ekleyince hatırlatılır.'}
          />
          {settings.water && (
            <Stepper
              label="Son sudan sonra" value={settings.waterGap} step={30} min={60} max={240} format={formatGap}
              onChange={(waterGap) => void saveReminders({ waterGap })}
            />
          )}
        </div>
        <div className="switch-group">
          <Switch
            label="Kalan hedefler" checked={settings.goals} onChange={(goals) => void saveReminders({ goals })}
            note="O gün eksik kalanlar tek bildirimde. Uyku hedefin varsa sabah 10:00'da sorulur."
          />
          {settings.goals && (
            <TimeField label="Saat" value={settings.goalsAt} onChange={(goalsAt) => goalsAt && void saveReminders({ goalsAt })} />
          )}
        </div>
        <div className="switch-group">
          <Switch
            label="Antrenman" checked={settings.workouts} onChange={(workouts) => void saveReminders({ workouts })}
            note={days.length > 0 ? `Seçtiğin saatten ${LEAD} dakika önce.` : 'Programında antrenman günü yok.'}
          />
          {settings.workouts && days.map(({ d, name }) => (
            <TimeField key={d} label={WEEKDAYS[d]!} note={name} value={settings.times[d]} onChange={(time) => void saveTime(d, time)} />
          ))}
        </div>
      </section>
    </Page>
  )
}

function PushSection() {
  const { status, failed } = usePush()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  async function run(action: () => Promise<void>) {
    setBusy(true)
    setError('')
    try {
      await action()
    } catch (e) {
      setError((e as Error).message)
    }
    setBusy(false)
  }

  return (
    <section className="settings">
      <h2>Bildirimler</h2>
      {status === 'no-server' && <p className="note">Bildirim sunucusu henüz bağlı değil. Ayarlarını şimdiden yapabilirsin; bağlanınca buradan açarsın.</p>}
      {status === 'install' && <p className="note">iPhone yalnızca ana ekrana eklenmiş uygulamaya bildirim izni verir. Uygulamayı ana ekrandaki simgesinden aç.</p>}
      {status === 'unsupported' && <p className="note">Bu tarayıcı bildirimleri desteklemiyor.</p>}
      {status === 'denied' && <p className="note">Bildirim izni kapalı. iPhone'da Ayarlar, Bildirimler, Deadhang yolundan izin verip buraya dön.</p>}
      {(status === 'off' || status === 'on') && (
        <>
          <p className="note">
            {status === 'on' ? 'Bu cihazda açık. ' : 'Bu cihazda kapalı. '}
            Bildirimi gönderen küçük sunucuya yalnızca hatırlatmaların metni ve saati gider; kayıtların cihazında kalır.
          </p>
          <button className={status === 'on' ? 'button' : 'button primary'} disabled={busy} onClick={() => void run(status === 'on' ? disablePush : enablePush)}>
            {status === 'on' ? 'Bildirimleri kapat' : 'Bildirimleri aç'}
          </button>
        </>
      )}
      {failed && <p className="note" role="status">Son değişiklik gönderilemedi. İnternet gelince kendiliğinden yeniden denenir.</p>}
      {error && <p className="error" role="alert">{error}</p>}
    </section>
  )
}
