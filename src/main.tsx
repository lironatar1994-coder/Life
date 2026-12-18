import { useCallback, useEffect, useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import {
  BookOpenText,
  CalendarDays,
  ChartNoAxesColumn,
  Check,
  ChevronDown,
  CircleAlert,
  LayoutGrid,
  Plus,
  Settings,
  SlidersHorizontal,
  UserRound,
} from 'lucide-react'
import '@fontsource-variable/heebo/wght.css'
import '@fontsource-variable/rubik/wght.css'
import '@fontsource-variable/dm-sans/wght.css'
import './style.css'
import './extras.css'
import './responsive.css'
import './personal.css'
import './optional.css'
import './daily.css'
import './device.css'
import './looks.css'
import './mobile.css'
import './more.css'
import { initialPeriod, visualClasses } from './Preferences'
import { prepareFeedback, feedback } from './feedback'
import { request, cacheShell, type ResponseData, type Connection } from './connection'
import { TimerPrompt } from './Time'
import { ReminderBanner } from './Reminders'
import { MoodButton } from './Mood'
import { defaultLayout, dayAt, partsAt, statsFor, sum, type Account, type Period } from '../model.ts'
import { brand, Context, fullDate, hebrewDate, type Modal, type Request, type View } from './common'
import { Auth, Dialogs } from './Dialogs'
import { Tracker, Stopwatch } from './Tracker'
import { Reports, Journal } from './Reports'

const links = [
  { key: 'track', label: 'המעקב שלי', Icon: LayoutGrid },
  { key: 'stats', label: 'סטטיסטיקה', Icon: ChartNoAxesColumn },
  { key: 'journal', label: 'יומן', Icon: BookOpenText },
] as const
function App() {
  const [connection, setConnection] = useState<Connection>({ enabled: false, pending: 0, offline: false })
  const [user, setUser] = useState<Account | null>()
  const [now, setNow] = useState(Date.now())
  const [view, setView] = useState<View>('track')
  const [period, setPeriod] = useState<Period>('week')
  const [anchor, setAnchor] = useState('')
  const [modal, open] = useState<Modal | null>(null)
  const [busy, setBusy] = useState(false)
  const [notice, toast] = useState<{ message: string; error: boolean; detail?: Modal; undo?: number } | null>(
    null,
  )
  const [failed, setFailed] = useState(false)
  const [formError, setError] = useState('')
  const state = useRef<Account | null>(null)
  const offset = useRef(0)
  const pending = useRef(false)
  const generation = useRef(0)
  const today = dayAt(now, user?.boundary)
  const [ack, setAck] = useState('')
  const sync = useCallback((payload: ResponseData) => {
    const next = payload.user
    setConnection(payload.connection ?? { enabled: false, pending: 0, offline: false })
    if (next?.uid !== state.current?.uid) {
      open(null)
      setView('track')
      setPeriod(initialPeriod(next))
      toast(null)
      setAnchor('')
      setError('')
    }
    if (
      payload.connection ||
      !next ||
      next.uid !== state.current?.uid ||
      next.revision >= state.current.revision
    ) {
      state.current = next
      setUser(next)
    }
    offset.current = payload.now - Date.now()
    setNow(payload.now)
  }, [])
  const refresh = useCallback(
    async (initial = false) => {
      if (pending.current) return
      const version = ++generation.current
      try {
        let payload = await request('state')
        if (!payload.user && initial && !localStorage.getItem('ketzev-visited'))
          payload = await request('demo', {})
        if (version !== generation.current) return
        sync(payload)
        if (initial && payload.connection?.enabled && !payload.connection.offline)
          void cacheShell().catch(() => {})
        localStorage.setItem('ketzev-visited', 'yes')
        setFailed(false)
      } catch {
        if (initial) setFailed(true)
      }
    },
    [sync],
  )
  useEffect(() => {
    refresh(true)
    const visibility = () => {
      if (!document.hidden) refresh()
    }
    const online = () => refresh()
    window.addEventListener('online', online)
    window.addEventListener('offline', online)
    document.addEventListener('visibilitychange', visibility)
    const id = window.setInterval(visibility, 30000)
    return () => {
      clearInterval(id)
      window.removeEventListener('online', online)
      window.removeEventListener('offline', online)
      document.removeEventListener('visibilitychange', visibility)
    }
  }, [refresh])
  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now() + offset.current), user?.timer ? 300 : 10000)
    return () => clearInterval(id)
  }, [user?.timer])
  useEffect(() => {
    if (!notice) return
    const id = window.setTimeout(() => toast(null), notice.undo ? 6500 : notice.error ? 4500 : 2400)
    return () => clearTimeout(id)
  }, [notice])
  useEffect(() => setError(''), [modal])
  const act: Request = async (body, message, endpoint = 'action') => {
    if (pending.current) return false
    const signal = endpoint === 'action' && ((body.op === 'tick' && body.done) || body.op === 'stop')
    if (signal && user?.prefs?.tones) prepareFeedback()
    pending.current = true
    generation.current++
    setBusy(true)
    setError('')
    try {
      const payload = await request(endpoint, {
        ...body,
        revision: state.current?.revision,
        uid: state.current?.uid,
      })
      if (body.op === 'pref' && body.key === 'start' && body.val === 'last' && payload.user)
        localStorage.setItem('life-view-' + payload.user.uid, period)
      sync(payload)
      const detail: Modal | undefined =
        body.op === 'tick' && body.done
          ? { kind: 'entry', day: String(body.day), id: String(body.id) }
          : undefined
      const undo =
        endpoint === 'action' &&
        payload.user?.features?.undo &&
        [
          'tick',
          'entry',
          'measurement',
          'rating',
          'activity',
          'task',
          'rest',
          'archive',
          'stop',
          'discard',
          'start',
          'pause',
          'resume',
        ].includes(String(body.op))
          ? payload.user.revision
          : undefined
      if (payload.connection?.conflict) message = 'יש שינויים שממתינים לבחירה בהגדרות המכשיר'
      if (signal) feedback(payload.user?.prefs)
      const level = payload.user?.prefs?.messages
      const quiet =
        !payload.connection?.conflict &&
        (level === 'quiet' ||
          (level === 'useful' &&
            ['tick', 'counter', 'pause', 'start', 'resume', 'layout', 'pref'].includes(String(body.op))))
      if ((!quiet && message) || undo)
        toast({
          message: quiet ? '' : message || 'השינוי נשמר',
          error: false,
          detail: quiet ? undefined : detail,
          undo,
        })
      else toast(null)
      return true
    } catch (e) {
      const err = e as Error & { status?: number }
      const message = err.status ? err.message : 'לא הצלחנו להתחבר לשרת. אפשר לנסות שוב'
      if (modal || !user) setError(message)
      else toast({ message, error: true })
      if ((endpoint === 'action' || endpoint === 'password') && (err.status === 409 || err.status === 401)) {
        try {
          sync(await request('state'))
        } catch {
          /* keep the last loaded state */
        }
      }
      return false
    } finally {
      pending.current = false
      setBusy(false)
    }
  }
  if (user === undefined)
    return (
      <div className="loading">
        {brand}
        {failed && (
          <>
            <p>אין חיבור לשרת</p>
            <button className="primary" onClick={() => refresh(true)}>
              ניסיון חוזר
            </button>
          </>
        )}
      </div>
    )
  if (!user)
    return (
      <div className="loading">
        {brand}
        <Auth mode="login" act={act} busy={busy} guest={false} />
        {formError && (
          <p role="alert" className="error">
            {formError}
          </p>
        )}
      </div>
    )
  function setDate(k: string, p?: Period) {
    setAnchor(k === today ? '' : k)
    if (p) {
      setPeriod(p)
      if (user?.prefs?.start === 'last') localStorage.setItem('life-view-' + user.uid, p)
    }
  }
  function go(v: View, p: Period = v === 'track' ? initialPeriod(user) : 'week', day: string = today) {
    setView(v)
    setDate(day, p)
  }
  const live = user.timer ? partsAt(user.timer, now) : {}
  const stats = statsFor(user, live, now)
  const timer = user.timer
  const prompt =
    timer &&
    timer.start !== null &&
    (timer.limit
      ? sum(Object.values(live)) >= timer.limit
      : user.checkAfter && sum(Object.values(live)) >= user.checkAfter * 60000)
  const alertKey = prompt ? timer.id + '-' + timer.start : ''
  function play(id: string) {
    const t = user?.timer
    if (t && t.id !== id) {
      if (user?.others?.some((item) => item.id === id)) return act({ op: 'foreground', id })
      if (user?.prefs?.parallel && !t.limit) return act({ op: 'start', id, parallel: true })
      if (user?.prefs?.autoSwitch && !t.rest)
        return act({ op: 'start', id, replace: true }, 'הזמן נשמר והמדידה החדשה התחילה')
      return open({ kind: 'switch', id })
    }
    act({ op: t ? (t.start === null ? 'resume' : 'pause') : 'start', id })
  }
  const guest = !user.username
  return (
    <Context.Provider
      value={{
        user,
        connection,
        stats,
        elapsed: sum(Object.values(live)),
        busy,
        today,
        go,
        period,
        anchor: anchor || today,
        setDate,
        open,
        act,
        play,
        formError,
      }}
    >
      <div className={'appearance ' + visualClasses(user.prefs)}>
        <header className="top">
          <div className="wrap top-inner">
            <button onClick={() => go('track')} aria-label="קצב, חזרה למעקב">
              {brand}
            </button>
            <nav aria-label="ניווט ראשי">
              {links.map(({ key, label, Icon }) => (
                <button
                  key={key}
                  aria-label={label}
                  aria-current={view === key ? 'page' : undefined}
                  onClick={() => go(key)}
                >
                  <Icon size={19} />
                  {key === 'track' && user.prefs?.oneHand ? (
                    <>
                      <span className="long-label">{label}</span>
                      <span className="short-label">מעקב</span>
                    </>
                  ) : (
                    label
                  )}
                </button>
              ))}
              {user.prefs?.oneHand && (
                <>
                  <button
                    className="hand-action add-mobile"
                    aria-label="הוספת פעילות"
                    onClick={() => open({ kind: 'activity' })}
                  >
                    <Plus size={20} />
                    הוספה
                  </button>
                  <button
                    className="hand-action"
                    aria-label="הגדרות"
                    onClick={() => open({ kind: 'settings' })}
                  >
                    <Settings size={19} />
                    הגדרות
                  </button>
                </>
              )}
            </nav>
            <div className="account">
              {connection.offline || connection.pending ? (
                <button className="network" onClick={() => open({ kind: 'device' })}>
                  {connection.conflict
                    ? 'נדרש סנכרון'
                    : connection.pending
                      ? 'לסנכרון · ' + connection.pending
                      : 'ללא רשת'}
                </button>
              ) : (
                guest && <span className="demo">מצב הדגמה</span>
              )}
              <button className="icon gear" aria-label="הגדרות" onClick={() => open({ kind: 'settings' })}>
                <Settings />
              </button>
              <span className="rule" />
              {guest ? (
                <button className="login" onClick={() => open({ kind: 'auth', mode: 'register' })}>
                  <span className="avatar">
                    <UserRound size={18} />
                  </span>
                  כניסה / הרשמה
                </button>
              ) : (
                <button className="login" onClick={() => open({ kind: 'settings' })}>
                  <span className="avatar">{user.name.charAt(0)}</span>
                  <strong>{user.name}</strong>
                  <ChevronDown size={16} />
                </button>
              )}
            </div>
          </div>
        </header>
        <main className="wrap">
          <div className="intro">
            <div>
              {(view !== 'track' || !user.prefs?.hideHello) && (
                <h1>
                  {view === 'track' ? (
                    <>
                      <span>{guest ? 'היום שלי' : 'שלום ' + user.name}</span>
                      {user.features?.mood ? (
                        <MoodButton />
                      ) : (
                        <img src={import.meta.env.BASE_URL + 'sun.svg'} alt="" />
                      )}
                    </>
                  ) : view === 'stats' ? (
                    'סטטיסטיקה'
                  ) : (
                    'יומן הפעילויות'
                  )}
                </h1>
              )}
              {(view !== 'track' || !user.prefs?.hideDate) && (
                <p>
                  <CalendarDays size={16} />
                  {fullDate(today)}{' '}
                  {(user.layout ?? defaultLayout).hebrew && (
                    <>
                      <i /> {hebrewDate(today)}
                    </>
                  )}
                </p>
              )}
            </div>
            {view === 'track' && (
              <div className="main-actions">
                <button
                  className="layout-btn"
                  title="התאמת המסך"
                  aria-label="התאמת המסך"
                  onClick={() => open({ kind: 'layout' })}
                >
                  <SlidersHorizontal size={18} />
                  <span>התאמת המסך</span>
                </button>
                <button className="primary add" onClick={() => open({ kind: 'activity' })}>
                  <Plus size={19} />
                  הוספת פעילות
                </button>
              </div>
            )}
            {view !== 'track' && <Stopwatch compact />}
          </div>
          {view === 'track' ? <Tracker /> : view === 'stats' ? <Reports /> : <Journal />}
        </main>
        {!modal && alertKey && ack !== alertKey && <TimerPrompt close={() => setAck(alertKey)} />}
        {modal && <Dialogs modal={modal} key={JSON.stringify(modal)} />}
        {!modal && !notice && user.features?.reminders && <ReminderBanner key={user.uid} />}
        {notice && (
          <div className={'toast' + (notice.error ? ' danger' : '')} role="status">
            {notice.error ? <CircleAlert /> : <Check />}
            {notice.message && <span>{notice.message}</span>}
            {notice.undo && notice.undo === user.revision && (
              <button onClick={() => act({ op: 'undo', expected: notice.undo }, 'הפעולה בוטלה')}>
                ביטול
              </button>
            )}
            {notice.detail && (
              <button
                onClick={() => {
                  open(notice.detail!)
                  toast(null)
                }}
              >
                הוספת הערה
              </button>
            )}
          </div>
        )}
      </div>
    </Context.Provider>
  )
}

createRoot(document.getElementById('root')!).render(<App />)
