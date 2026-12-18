import { useState } from 'react'
import { Bell, BellOff, X } from 'lucide-react'
import { Badge, Dialog, useLife } from './common'

function Device() {
  const { user, act, busy } = useLife()
  const [waiting, setWaiting] = useState(false)
  const [error, setError] = useState('')
  const push = user.push
  const supported = 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window
  async function connect() {
    if (!push) return
    setError('')
    setWaiting(true)
    try {
      if (push.active) {
        await act({ subscription: null }, 'התראות המכשיר כובו', 'device')
        return
      }
      if ((await Notification.requestPermission()) !== 'granted') {
        setError('אין הרשאה להתראות במכשיר. אפשר לשנות זאת בהגדרות האתר בדפדפן.')
        return
      }
      const base = new URL(import.meta.env.BASE_URL, location.href)
      const registration = await navigator.serviceWorker.register(new URL('life-worker.js', base), {
        scope: base.href,
      })
      const ready = await navigator.serviceWorker.ready
      if (ready.scope !== registration.scope) throw new Error('Unexpected scope')
      const subscription = await registration.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: push.publicKey,
      })
      await act({ subscription: subscription.toJSON() }, 'התראות המכשיר הופעלו', 'device')
    } catch {
      setError('חיבור המכשיר נכשל. אפשר להמשיך לקבל תזכורות בתוך האפליקציה.')
    } finally {
      setWaiting(false)
    }
  }
  return (
    <div className="device">
      {push && (supported || push.active) ? (
        <>
          <button type="button" className="text-btn" disabled={busy || waiting} onClick={connect}>
            {push.active ? <BellOff size={16} /> : <Bell size={16} />}
            {waiting ? 'מתבצע חיבור…' : push.active ? 'כיבוי התראות במכשיר הזה' : 'הפעלת התראות במכשיר הזה'}
          </button>
          <small>
            {push.active
              ? 'התראות פעילות עד ליציאה מהחשבון או לסיום החיבור.'
              : 'באישור הדפדפן, שם הפעילות יופיע בהתראה גם כשהאתר סגור.'}
          </small>
        </>
      ) : (
        <small>
          {!user.username
            ? 'התראות מחוץ לאפליקציה זמינות לאחר כניסה לחשבון.'
            : 'הדפדפן הזה אינו תומך כרגע בהתראות מחוץ לאפליקציה.'}
        </small>
      )}
      {error && (
        <p role="alert" className="error">
          {error}
        </p>
      )}
    </div>
  )
}
export function Reminders() {
  const { user, open, busy, act } = useLife()
  const items = user.activities.filter((a) => !a.archived)
  const [times, setTimes] = useState<Record<string, string>>(() =>
    Object.fromEntries(items.map((a) => [a.id, a.reminder || ''])),
  )
  return (
    <Dialog title="תזכורות אישיות" close={() => open({ kind: 'extras' })}>
      <form
        className="form reminder-form"
        onSubmit={async (e) => {
          e.preventDefault()
          if (
            await act(
              { op: 'reminders', times: items.map((a) => ({ id: a.id, time: times[a.id] || '' })) },
              'התזכורות נשמרו',
            )
          )
            open(null)
        }}
      >
        <p>
          תזכורת באפליקציה בימי הפעילות לפי שעון ישראל, רק אם הפעילות עדיין לא הושלמה. שעה ריקה מכבה את
          התזכורת.
        </p>
        <div className="reminder-rows">
          {items.map((a) => (
            <div key={a.id}>
              <Badge item={a} />
              <span>{a.name}</span>
              <input
                type="time"
                aria-label={'שעת תזכורת · ' + a.name}
                value={times[a.id] || ''}
                onChange={(e) => setTimes({ ...times, [a.id]: e.target.value })}
              />
              <button
                type="button"
                className="icon"
                aria-label={'מחיקת שעה · ' + a.name}
                disabled={!times[a.id]}
                onClick={() => setTimes({ ...times, [a.id]: '' })}
              >
                <X />
              </button>
            </div>
          ))}
        </div>
        <Device />
        {items.length ? (
          <button type="submit" className="primary" disabled={busy}>
            שמירת תזכורות
          </button>
        ) : (
          <button type="button" className="primary" onClick={() => open({ kind: 'activity' })}>
            הוספת פעילות
          </button>
        )}
      </form>
    </Dialog>
  )
}

export function ReminderBanner() {
  const { user, open } = useLife()
  const key = 'life-dismissed-' + user.uid
  const [hidden, setHidden] = useState<string[]>(() => {
    try {
      const list = JSON.parse(localStorage.getItem(key) || '[]')
      return Array.isArray(list) ? list : []
    } catch {
      return []
    }
  })
  const token = (a: { day: string; id: string; time: string }) => [a.day, a.id, a.time].join('/')
  const item = user.alerts?.find((a) => !hidden.includes(token(a)))
  if (!item) return null
  function dismiss() {
    if (!item) return
    const next = [...hidden.filter((s) => s.startsWith(item.day)), token(item)]
    setHidden(next)
    localStorage.setItem(key, JSON.stringify(next))
  }
  return (
    <div className="reminder-banner" role="status">
      <Bell size={18} />
      <button
        onClick={() => {
          dismiss()
          open({ kind: 'entry', id: item.id, day: item.day })
        }}
      >
        תזכורת · {item.name}
      </button>
      <button aria-label="סגירת תזכורת" className="icon" onClick={dismiss}>
        <X />
      </button>
    </div>
  )
}
