import { useLiveQuery } from 'dexie-react-hooks'
import { useEffect, useRef, useState } from 'react'
import { Icon } from '../components/Icon'
import { Sheet } from '../components/Sheet'
import { Stepper } from '../components/Stepper'
import { exerciseById, exerciseName } from '../data/exercises'
import { WARMUP_MOVES } from '../data/templates'
import { activeSession, adjustSet, changeSession, db, stopSession } from '../db/db'
import {
  beginTimed, currentStep, extendRest, finishSet, logId, pause, remainingMs, resume, settle, skip, stepsOf,
  type Session, type SetLog,
} from '../logic/session'
import { formatClock, unitOf, type SetStep } from '../logic/workout'
import { replace } from '../router'
import { Figure } from '../skeleton/Figure'
import { timeOfFrame } from '../skeleton/motion'
import { beep, unlockSound } from '../sound'
import { useReducedMotion } from '../useReducedMotion'
import { useWakeLock } from '../useWakeLock'

/** Yeni adımın butonu, çift dokunmayla hemen basılmasın */
const GUARD_MS = 600

export function SessionScreen() {
  const session = useLiveQuery(async () => (await activeSession()) ?? null, [])
  const lastId = useRef<string | null>(null)
  useEffect(() => {
    if (session) lastId.current = session.id
    // Oturum bitti: kaydedildiyse özetine, kaydedilmediyse veya hiç yoksa Bugün'e
    if (session === null) {
      const id = lastId.current
      void (id ? db.sessions.get(id) : Promise.resolve(undefined)).then((s) => replace(s ? `/ozet/${s.id}` : '/'))
    }
  }, [session])
  if (!session) return null
  return <Running session={session} />
}

function useNow() {
  const [now, setNow] = useState(Date.now)
  useEffect(() => {
    const tick = () => setNow(Date.now())
    tick()
    const timer = setInterval(tick, 100)
    document.addEventListener('visibilitychange', tick)
    return () => {
      clearInterval(timer)
      document.removeEventListener('visibilitychange', tick)
    }
  }, [])
  return now
}

function Running({ session }: { session: Session }) {
  useWakeLock()
  // Sayaç en son 0,1 sn önce okunmuş olabilir; adımın başlangıcından geride kalıp "2:01" göstermesin
  const now = Math.max(useNow(), session.stepAt, session.begunAt ?? 0)
  const [leaving, setLeaving] = useState(false)
  const steps = stepsOf(session)
  const step = currentStep(session)!
  const paused = session.pausedAt !== null
  const left = remainingMs(session, now)
  const act = (change: Parameters<typeof changeSession>[2]) => {
    unlockSound()
    void changeSession(session.id, session.step, change)
  }

  // Süresi dolan adımı ilerlet (ekran kilitliyken dolmuş olanlar dahil)
  const over = left === 0 && !paused
  useEffect(() => {
    if (over) void changeSession(session.id, session.step, settle)
  }, [over, session.id, session.step])

  // "Sonra devam et" ile çıkılmışsa: sayaçlı adım duraklamış gelir, set doğrudan sürer
  useEffect(() => {
    if (step.type === 'set' && paused && !leaving) void changeSession(session.id, session.step, resume)
  }, [step.type, paused, leaving, session.id, session.step])

  // Hazırlıkta ve son 3 saniyede uyarı
  const prepLeft = step.type === 'set' && left !== null ? left - step.target * 1000 : 0
  const second = left === null || paused ? null : Math.ceil((prepLeft > 0 ? prepLeft : left) / 1000)
  const heard = useRef('')
  useEffect(() => {
    if (second === null || second > 3 || second < 1) return
    const key = `${session.step}:${prepLeft > 0 ? 'p' : 'r'}${second}`
    if (heard.current === key || document.visibilityState !== 'visible') return
    heard.current = key
    beep(false)
  }, [second, prepLeft, session.step])
  const phase = `${session.step}:${prepLeft > 0}`
  const lastPhase = useRef(phase)
  useEffect(() => {
    // Hazırlık veya geri sayım tamamlandı: uzun ses. Elle atlanan adımda çalmaz.
    if (lastPhase.current !== phase && heard.current === `${lastPhase.current.split(':')[0]}:${lastPhase.current.endsWith('true') ? 'p' : 'r'}1`) beep(true)
    lastPhase.current = phase
  }, [phase])

  const setsTotal = steps.filter((s) => s.type === 'set').length
  const setsDone = steps.slice(0, session.step).filter((s) => s.type === 'set').length
  const next = steps.slice(session.step + 1).find((s) => s.type === 'set') as SetStep | undefined
  const previous = steps[session.step - 1]?.type === 'set' ? logId(session, session.step - 1) : null
  const guarded = now - session.stepAt < GUARD_MS && !paused

  return (
    <div className="session" onPointerDown={unlockSound}>
      <header className="hero session-head">
        <div className="hero-row">
          <button className="icon-button" aria-label="Oturumdan çık" onClick={() => setLeaving(true)}><Icon name="close" /></button>
          <h1>{session.workout.name}</h1>
        </div>
        <div>
          <div className="bar" role="progressbar" aria-label="Biten setler" aria-valuemin={0} aria-valuemax={setsTotal} aria-valuenow={setsDone}>
            <span style={{ transform: `scaleX(${setsDone / setsTotal})` }} />
          </div>
        </div>
      </header>

      {step.type === 'set' ? (
        <main className="session-body">
          <Move id={step.exerciseId} />
          <div className="session-text">
            <h2>{exerciseName(step.exerciseId)}</h2>
            <p className="session-round">
              {step.kind === 'single' ? 'Set' : 'Tur'} {step.round}/{step.rounds}
              {step.kind === 'superset' && ', süper set'}{step.kind === 'circuit' && ', devre'}
            </p>
          </div>
          {left === null ? (
            <p className="session-target"><b>{step.target}</b> {unitOf(step.exerciseId)}</p>
          ) : prepLeft > 0 ? (
            <p className="session-target" role="timer"><b>{Math.ceil(prepLeft / 1000)}</b> hazırlan</p>
          ) : (
            <p className="session-target" role="timer"><b className={left <= 3000 ? 'ending' : undefined}>{formatClock(Math.ceil(left / 1000))}</b></p>
          )}
          {previous && left === null && <Adjust id={previous} />}
          <Next step={next} />
          {step.timed && left === null ? (
            <button className="button primary big" disabled={guarded} onClick={() => act(beginTimed)}>Başlat</button>
          ) : (
            <button className="button primary big" disabled={guarded} onClick={() => act(finishSet)}>Seti bitir</button>
          )}
        </main>
      ) : (
        <main className="session-body">
          {step.type === 'warmup' && <Move id={warmupMove(step.seconds, left!)} />}
          <div className={step.type === 'warmup' ? 'session-warmup' : 'session-rest'}>
            <h2>{step.type === 'warmup' ? 'Isınma' : 'Dinlen'}</h2>
            <p className="countdown" role="timer" data-paused={paused || undefined}>
              <b className={left! <= 3000 ? 'ending' : undefined}>{formatClock(Math.ceil(left! / 1000))}</b>
            </p>
            {step.type === 'warmup' && (
              <p className="note">{exerciseName(warmupMove(step.seconds, left!))}: yavaşça, zorlamadan.</p>
            )}
            {previous && <Adjust id={previous} />}
          </div>
          {step.type === 'warmup' && <Next step={next} />}
          {step.type === 'rest' && next && (
            <div className="next-card">
              <Move id={next.exerciseId} />
              <div>
                <small>Sıradaki</small>
                <b>{exerciseName(next.exerciseId)}</b>
                <span>{next.kind === 'single' ? 'Set' : 'Tur'} {next.round}/{next.rounds}, {next.target} {unitOf(next.exerciseId)}</span>
              </div>
            </div>
          )}
          <div className={step.type === 'rest' ? 'two' : undefined}>
            <button className="button tall" onClick={() => act(paused ? resume : pause)}>
              <Icon name={paused ? 'play' : 'pause'} />{paused ? 'Sürdür' : 'Duraklat'}
            </button>
            {step.type === 'rest' && <button className="button tall" onClick={() => act((s) => extendRest(s, 15))}>+15 sn</button>}
          </div>
          <button className="button primary big" disabled={guarded} onClick={() => act(skip)}>
            {step.type === 'rest' ? 'Dinlenmeyi atla' : 'Isınmayı atla'}
          </button>
        </main>
      )}

      {leaving && (
        <Sheet title="Antrenmandan çık" onClose={() => setLeaving(false)}>
          <p className="note">Yaptığın setler kayıtlı. Sonra kaldığın yerden sürdürebilir veya burada bitirebilirsin.</p>
          <button
            className="button primary"
            onClick={() => void changeSession(session.id, session.step, pause).then(() => replace('/'))}
          >
            Sonra devam et
          </button>
          <button className="button" onClick={() => void stopSession(session.id, session.step)}>Burada bitir</button>
        </Sheet>
      )}
    </div>
  )
}

/** Isınma süresi hareketler arasında eşit bölünür */
function warmupMove(seconds: number, left: number) {
  const part = Math.floor((1 - left / (seconds * 1000)) * WARMUP_MOVES.length)
  return WARMUP_MOVES[Math.min(WARMUP_MOVES.length - 1, Math.max(0, part))]!
}

function Move({ id }: { id: string }) {
  const reduced = useReducedMotion()
  const e = exerciseById(id)!
  return (
    <div className="stage">
      <Figure
        key={id} motion={e.motion} primary={e.primary} secondary={e.secondary} label={`${e.name} animasyonu`}
        at={reduced ? timeOfFrame(e.motion, e.motion.peak) : undefined}
      />
    </div>
  )
}

const Next = ({ step }: { step: SetStep | undefined }) => (
  <p className="session-next">
    {step ? <>Sıradaki: <b>{exerciseName(step.exerciseId)}</b>, {step.target} {unitOf(step.exerciseId)}</> : 'Son set'}
  </p>
)

/** Az önce biten setin gerçek tekrarını düzeltir. */
export function Adjust({ id }: { id: string }) {
  const log: SetLog | undefined = useLiveQuery(() => db.sets.get(id), [id])
  if (!log) return null
  const timed = unitOf(log.exerciseId) === 'saniye'
  return (
    <Stepper
      label={`Yaptığın: ${exerciseName(log.exerciseId)}`} value={log.amount} max={999} unit={timed ? 'sn' : undefined}
      onChange={(v) => void adjustSet(id, v - log.amount)}
    />
  )
}
