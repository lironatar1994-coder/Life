import { allDays, flowOn, timed, counted, type AlertItem, weekdays } from '../model.ts'
import { useEffect, useRef, useState, Fragment, type ReactNode } from 'react'
import { Bell, BellOff, Check, History, X, Sunrise, Sun, Moon } from 'lucide-react'
import { Badge, Dialog, tinted, useLife } from './common'
import { minutesOf, quietAt, remindBefore, reminderTime, usualTime } from './habits'
import { PrefSwitch } from './Preferences'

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
      setError('לא הצלחנו לחבר את המכשיר. אפשר להמשיך לקבל תזכורות בתוך האפליקציה.')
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
function Explained({ children, text }: { children: ReactNode; text: ReactNode }) {
  return (
    <div className="nt-choice">
      {children}
      <small>{text}</small>
    </div>
  )
}
// The hour is saved as soon as it is chosen, also when the window closes right after.
function EveningHour() {
  const { user, act } = useLife()
  const saved = user.options?.evening || '20:30'
  const [draft, set] = useState('')
  const save = useRef(() => {})
  save.current = () => {
    if (!draft) return
    if (draft === saved) return set('')
    void act({ op: 'choice', key: 'evening', val: draft }, 'הסיכום יגיע ב־' + draft).then(
      (ok) => ok && set(''),
    )
  }
  useEffect(() => {
    if (!draft) return
    const id = window.setTimeout(() => save.current(), 700)
    return () => clearTimeout(id)
  }, [draft])
  useEffect(() => () => save.current(), [])
  return (
    <label className="nt-hour">
      <span>שעת הסיכום</span>
      <input type="time" data-instant value={draft || saved} onChange={(e) => set(e.target.value)} />
    </label>
  )
}
// Three quiet helpers. Each says what it does, and everything it needs opens right under it.
export function ReminderChoices() {
  const { user } = useLife()
  const p = user.prefs
  const evening = user.options?.evening || '20:30'
  return (
    <div className="nt-choices">
      <Explained text="אפשר לסמן, להוסיף יחידה או להתחיל מדידה בלי לפתוח את האפליקציה.">
        <PrefSwitch name="notifyActions" />
      </Explained>
      <Explained text="התזכורת מגיעה כ־10 דקות לפני השעה הרגילה, כשהיא קרובה לשעה שנבחרה. שעות לפי יום נשארות כמו שהן.">
        <PrefSwitch name="smartReminders" />
      </Explained>
      <Explained text="פעם ביום, רק אם הושלם משהו. יום שקט נשאר שקט.">
        <PrefSwitch name="eveningNote" />
      </Explained>
      {p?.eveningNote && (
        <div className="nt-evening">
          <EveningHour />
          {quietAt(user, minutesOf(evening)) && (
            <small>השעה הזו בתוך השעות השקטות, ולכן הסיכום לא יישלח.</small>
          )}
          {!user.push?.active && (
            <>
              {user.push && <small>הסיכום מגיע כהתראה, ולכן צריך להפעיל התראות במכשיר.</small>}
              <Device />
            </>
          )}
        </div>
      )}
    </div>
  )
}
export function Reminders() {
  const { user, open, busy, act, today } = useLife()
  const items = user.activities.filter((a) => !a.archived)
  const [times, setTimes] = useState<Record<string, string>>(() =>
    Object.fromEntries(items.map((a) => [a.id, a.reminder || ''])),
  )
  const [snooze, setSnooze] = useState(!!user.features?.snooze)
  const [target, pick] = useState('')
  const [custom, setCustom] = useState<Record<string, string[] | undefined>>(() =>
    Object.fromEntries(items.map((a) => [a.id, a.reminderDays])),
  )
  const [filled, tell] = useState(0)
  const habits = Object.fromEntries(items.map((a) => [a.id, usualTime(user, a.id, today)]))
  const known = items.filter((a) => habits[a.id])
  const vacant = known.filter((a) => (custom[a.id] ? custom[a.id]!.every((t) => !t) : !times[a.id]))
  // With hours by day, each day gets the hour that is usual on it.
  const suggested = (id: string) => ({
    time: remindBefore(user, habits[id]!),
    days: allDays.map((d) => remindBefore(user, usualTime(user, id, today, d)!)),
  })
  // Where the habit already moves the saved reminder, the real hour is told.
  function moved(a: (typeof items)[number]) {
    if (custom[a.id] || times[a.id] !== a.reminder) return
    const { chosen, time } = reminderTime(user, a, today)
    return time === chosen ? undefined : time
  }
  function follow(ids: string[]) {
    const nextTimes = { ...times },
      nextDays = { ...custom }
    for (const id of ids) {
      const { time, days } = suggested(id)
      if (custom[id]) nextDays[id] = days
      else nextTimes[id] = time
    }
    setTimes(nextTimes)
    setCustom(nextDays)
  }
  const changed = items.some(
    (a) =>
      (times[a.id] || '') !== (a.reminder || '') ||
      String(custom[a.id] ?? '') !== String(a.reminderDays ?? ''),
  )
  return (
    <Dialog title="תזכורות אישיות" changed={changed} close={() => open({ kind: 'extras' })}>
      <form
        className="form reminder-form"
        onSubmit={async (e) => {
          e.preventDefault()
          if (
            await act(
              {
                op: 'reminders',
                snooze,
                times: items.map((a) => ({
                  id: a.id,
                  time: custom[a.id] ? '' : times[a.id] || '',
                  days: custom[a.id],
                })),
              },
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
        {known.length ? (
          <div className="nt-fill">
            <button
              type="button"
              className="secondary"
              disabled={!vacant.length}
              onClick={() => {
                tell(vacant.length)
                follow(vacant.map((a) => a.id))
              }}
            >
              <History size={18} />
              למלא לפי ההרגל שלי
            </button>
            <small role="status">
              {filled
                ? (filled === 1 ? 'נוספה שעה אחת' : 'נוספו ' + filled + ' שעות') + '. השמירה בסוף החלון.'
                : '10 דקות לפני השעה הרגילה, רק בשורות הריקות.'}
            </small>
          </div>
        ) : (
          !!items.length && <small className="nt-later">אחרי כמה השלמות יופיעו כאן שעות לפי ההרגל שלי.</small>
        )}
        <div className="reminder-rows">
          {items.map((a) => (
            <Fragment key={a.id}>
              <div>
                <Badge item={a} />
                <button
                  className="time-switch"
                  type="button"
                  aria-label={'שעות לפי יום · ' + a.name}
                  onClick={() =>
                    setCustom({
                      ...custom,
                      [a.id]: custom[a.id] ? undefined : Array(7).fill(times[a.id] || ''),
                    })
                  }
                >
                  <span>{a.name}</span>
                  <small>{custom[a.id] ? 'חזרה לשעה אחידה' : 'שעות לפי יום'}</small>
                </button>
                {!custom[a.id] && (
                  <>
                    {flowOn(user.prefs) && !user.prefs?.plainChoices && (
                      <button
                        type="button"
                        className="icon flow-alert"
                        aria-expanded={target === a.id}
                        aria-label={'שעות מוצעות · ' + a.name}
                        onClick={() => pick(target === a.id ? '' : a.id)}
                      >
                        <Bell size={17} />
                      </button>
                    )}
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
                  </>
                )}
              </div>
              {habits[a.id] && (
                <button
                  type="button"
                  className="nt-habit"
                  {...tinted(a)}
                  aria-pressed={
                    custom[a.id]
                      ? String(custom[a.id]) === String(suggested(a.id).days)
                      : times[a.id] === suggested(a.id).time
                  }
                  onClick={() => follow([a.id])}
                >
                  <Check size={16} aria-hidden="true" />
                  <span>בדרך כלל ב־{habits[a.id]}</span>
                  <small>{custom[a.id] ? 'לכל הימים' : 'תזכורת ב־' + suggested(a.id).time}</small>
                </button>
              )}
              {moved(a) && <small className="nt-moved">לפי ההרגל, התזכורת מגיעה היום ב־{moved(a)}.</small>}
              {target === a.id && !custom[a.id] && (
                <section className="flow-presets">
                  {['08:00', '13:00', '20:00'].map((t, i) => {
                    const Icon = [Sunrise, Sun, Moon][i]
                    return (
                      <button
                        type="button"
                        key={t}
                        aria-pressed={times[a.id] === t}
                        onClick={() => {
                          setTimes({ ...times, [a.id]: t })
                          pick('')
                        }}
                      >
                        <Icon size={18} />
                        <bdi>{t}</bdi>
                      </button>
                    )
                  })}
                </section>
              )}
              {custom[a.id] && (
                <section className="by-day">
                  {weekdays.map((name, i) => (
                    <label key={name}>
                      {' '}
                      {name}
                      <input
                        type="time"
                        aria-label={a.name + ' · ' + name}
                        value={custom[a.id]![i]}
                        onChange={(e) =>
                          setCustom({
                            ...custom,
                            [a.id]: custom[a.id]!.map((v, j) => (j === i ? e.target.value : v)),
                          })
                        }
                      />
                    </label>
                  ))}
                </section>
              )}
            </Fragment>
          ))}
        </div>
        <label className="tick">
          <input type="checkbox" checked={snooze} onChange={(e) => setSnooze(e.target.checked)} />
          אפשרות לדחות בעשר דקות או בשעה
        </label>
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

function AlertActions({ item, dismiss }: { item: AlertItem; dismiss: () => void }) {
  const { user, act, busy } = useLife()
  const a = user.activities.find((a) => a.id === item.id)
  if (!a) return null
  const direct = user.prefs?.notifyActions
  const options = user.prefs?.snoozeCustom
    ? [user.options?.later || 15]
    : user.features?.snooze
      ? direct
        ? [10]
        : [10, 60]
      : []
  return (
    <>
      {direct && (
        <button
          className="later-btn"
          disabled={busy}
          onClick={async () => {
            if (
              await act(
                { op: 'alertAction', ...item, action: timed(a) ? 'play' : 'check' },
                timed(a) ? 'המדידה התחילה' : 'הפעילות עודכנה',
              )
            )
              dismiss()
          }}
        >
          {timed(a) ? 'התחלה' : counted(a) ? 'הוספת יחידה' : 'בוצע'}
        </button>
      )}
      {options.map((minutes) => (
        <button
          className="later-btn"
          key={minutes}
          disabled={busy}
          onClick={async () => {
            if (await act({ op: 'snooze', id: item.id, day: item.day, minutes }, 'התזכורת נדחתה')) dismiss()
          }}
        >
          {minutes === 60 ? 'שעה' : minutes + ' דק׳'}
        </button>
      ))}
    </>
  )
}
export function AlertList() {
  const { user, open } = useLife()
  const items = user.inbox || user.alerts || []
  return (
    <Dialog title="התזכורות שלי" close={() => open(null)}>
      <div className="alert-list">
        {items.map((item) => (
          <div key={item.id}>
            <button onClick={() => open({ kind: 'entry', id: item.id, day: item.day })}>{item.name}</button>
            <AlertActions
              item={item}
              dismiss={() => {
                if (items.length === 1) open(null)
              }}
            />
          </div>
        ))}
        {!items.length && (
          <div className="nw-calm">
            <i>
              <Bell size={26} />
            </i>
            <b>אין תזכורות פתוחות</b>
            {user.features?.reminders && (
              <button className="secondary" onClick={() => open({ kind: 'reminders' })}>
                בחירת שעות
              </button>
            )}
          </div>
        )}
      </div>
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
  const items = user.alerts?.filter((a) => !hidden.includes(token(a))) || []
  const item = items[0]
  const group = user.prefs?.bundle && items.length > 1
  if (!item) return null
  function dismiss() {
    if (!item) return
    const next = [
      ...hidden.filter((s) => s.startsWith(item.day)),
      ...(group ? items.map(token) : [token(item)]),
    ]
    setHidden(next)
    localStorage.setItem(key, JSON.stringify(next))
  }
  return (
    <div className="reminder-banner" role="status">
      <Bell size={18} />
      <button
        onClick={() => {
          if (group) return open({ kind: 'inbox' })
          dismiss()
          open({ kind: 'entry', id: item.id, day: item.day })
        }}
      >
        {group ? items.length + ' תזכורות · להצגה' : 'תזכורת · ' + item.name}
      </button>
      {!group && <AlertActions item={item} dismiss={dismiss} />}
      <button aria-label="סגירת תזכורת" className="icon" onClick={dismiss}>
        <X />
      </button>
    </div>
  )
}
