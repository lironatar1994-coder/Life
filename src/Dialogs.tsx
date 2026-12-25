import { Themes } from './Themes'
import { Year } from './Year'
import { InstallButton } from './Install'
import { Composer, ShareBook, ImportBook } from './Library'
import { JourneyDialog } from './Journey'
import { PlanGallery, PlanLink } from './Plans'
import { AlertList } from './Reminders'
import { Instant, Yesterday, draftKey } from './Instant'

import { DeviceSettings } from './Device'
import { Stopwatch } from './Tracker'
import { Welcome } from './Welcome'
import { SettingsMap } from './SettingsMap'
import { EditNote } from './EditNote'
import { FinishTimer, TimeSettings, TimeGoals, GoalProgress, WatchInfo } from './Time'
import { Rest } from './Rest'

import { Reminders } from './Reminders'
import { Review } from './Review'
import { Mood } from './Mood'
import { hourOf } from './proud'
import { pending, settle, touched, useField } from './keeping'
import { Order, WeeklyGoals } from './Extras'
import { useContext, useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react'
import {
  Archive,
  Check,
  Minus,
  ChevronDown,
  ChevronRight,
  Clock3,
  History as Past,
  Eye,
  EyeOff,
  Pencil,
  Plus,
  RotateCcw,
} from 'lucide-react'
import { SafeView } from './Door'
import { ActivityPreview, FormError, TemplateCards } from './Forms'
import {
  weeklyTarget,
  activeTimer,
  tableName,
  timed,
  counted,
  allDays,
  clock,
  colors,
  icons,
  shortDays,
  weekdays,
  dateOf,
  freshColor,
  type Activity,
} from '../model.ts'
import {
  Badge,
  CheckStroke,
  Dialog,
  InPlace,
  tinted,
  LeaveButton,
  DraftContext,
  pictures,
  readableTime,
  shortDate,
  useLife,
  type Modal,
  type Request,
} from './common'

type Close = () => void
function Save({ children }: { children: ReactNode }) {
  const { busy } = useLife()
  return (
    <button type="submit" className="primary save" disabled={busy}>
      {children}
    </button>
  )
}
function Password({
  current = false,
  label = 'סיסמה',
  placeholder,
  invalid = false,
}: {
  current?: boolean
  label?: string
  placeholder?: string
  invalid?: boolean
}) {
  const [show, setShow] = useState(false)
  const field = useRef<HTMLInputElement>(null)
  useEffect(() => {
    if (invalid) field.current?.select()
  }, [invalid])
  return (
    <label>
      {label}
      <span className="password">
        <input
          ref={field}
          type={show ? 'text' : 'password'}
          name={current ? 'current' : 'password'}
          // The length is a rule for a new password. A current one is only checked by the server.
          minLength={current ? undefined : 8}
          maxLength={128}
          required
          aria-invalid={invalid || undefined}
          autoComplete={current ? 'current-password' : 'new-password'}
          placeholder={placeholder ?? (current ? 'הסיסמה שלי' : undefined)}
        />
        <button
          type="button"
          className="icon"
          aria-label={show ? 'הסתרת סיסמה' : 'הצגת סיסמה'}
          onClick={() => setShow(!show)}
        >
          {show ? <EyeOff /> : <Eye />}
        </button>
      </span>
      {!current && <small>לפחות 8 תווים</small>}
    </label>
  )
}

export function Auth({
  mode,
  act,
  close,
  busy,
  guest,
  error,
}: {
  mode: 'register' | 'login'
  act: Request
  close?: Close
  busy: boolean
  guest: boolean
  error?: string
}) {
  const [reg, register] = useState(mode === 'register')
  const [template, setTemplate] = useState('general')
  const [chosen, setChosen] = useState(false)
  const [name, setName] = useState('')
  // An error stays until the form is sent again or switched, and moves the focus back to the password.
  const [tried, attempt] = useState(0)
  const [waiting, wait] = useState(false)
  const problem = tried && !waiting ? error : undefined
  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const form = new FormData(e.currentTarget)
    wait(true)
    const ok = await act(
      {
        name,
        password: form.get(reg ? 'password' : 'current'),
        copy: template === 'copy' && reg,
        template,
        chosen,
      },
      reg ? 'החשבון נוצר בהצלחה' : 'טוב שחזרת',
      reg ? 'register' : 'login',
    )
    wait(false)
    if (!ok) attempt((n) => n + 1)
    else if (!reg) close?.()
  }
  const form = (
    <form className="form nw-auth" data-ask onSubmit={submit}>
      <label>
        שם משתמש
        <input
          name="username"
          autoComplete="username"
          placeholder="שם לכניסה לחשבון"
          required
          maxLength={40}
          minLength={2}
          aria-invalid={!!problem || undefined}
          value={name}
          onChange={(e) => setName(e.target.value)}
        />
      </label>
      <Password key={String(reg)} current={!reg} invalid={!!problem} />
      {reg && (
        <TemplateCards
          value={template}
          guest={guest}
          pick={(key) => {
            setTemplate(key)
            setChosen(true)
          }}
        />
      )}
      <FormError>{problem}</FormError>
      <button type="submit" disabled={busy || waiting} className="primary">
        {waiting ? (reg ? 'רגע, פותחים חשבון' : 'רגע, נכנסים') : reg ? 'יצירת חשבון' : 'כניסה לחשבון'}
      </button>
      <button
        type="button"
        className="text-btn center"
        onClick={() => {
          attempt(0)
          register(!reg)
        }}
      >
        {reg ? 'כבר יש לך חשבון? כניסה' : 'עוד אין לך חשבון? הרשמה'}
      </button>
      {!guest && (
        <button type="button" className="secondary" disabled={busy} onClick={() => act({}, '', 'demo')}>
          התנסות במצב הדגמה
        </button>
      )}
      <div className="nw-aside">
        <InstallButton />
      </div>
    </form>
  )
  const title = reg ? 'הרשמה לקצב' : 'כניסה לקצב'
  return close ? (
    <Dialog close={close} title={title} ownErrors>
      {form}
    </Dialog>
  ) : (
    <div className="panel signin">
      <h2>{title}</h2>
      {form}
    </div>
  )
}

function EntryDate({ id, day }: { id: string; day: string }) {
  const { today, open } = useLife()
  const leave = useContext(DraftContext)
  return (
    <label>
      תאריך
      <input
        required
        data-instant
        type="date"
        min="1900-01-01"
        max={today}
        value={day}
        onChange={(e) => {
          const next = e.target.value
          if (next && e.target.validity.valid && next !== day)
            leave(() => open({ kind: 'entry', id, day: next }))
        }}
      />
    </label>
  )
}
export function Detail({ id, day, close }: { id: string; day: string; close: Close }) {
  const { user, stats, open, act, today, play, busy } = useLife()
  const a = user.activities.find((x) => x.id === id)!
  const e = stats.entry(id, day)
  const [reps, setReps] = useState(e.reps ?? Number(e.done))
  const [done, setDone] = useState(e.done)
  const [editTime, setEditTime] = useState(false)
  const [duration, setDuration] = useState(clock(e.ms))

  const trackingNow = !!activeTimer(user, id)
  // A count on its way to the server. Quick taps join it instead of being dropped.
  const wanted = useRef<number | null>(null)
  // The row stays live while its details are open, so a tap on it reaches the form as well.
  useEffect(() => {
    if (wanted.current !== null) return
    setDone(e.done)
    setReps(e.reps ?? Number(e.done))
  }, [e.done, e.reps])
  useEffect(() => setDuration(clock(e.ms)), [e.ms])
  const [error, setError] = useState('')
  const place = useContext(InPlace)
  const waiting = user.uid + day + id
  const [kept] = useState(() => (place ? pending.get(waiting) : undefined))
  const note = useField(e.note, { kept: kept?.note, both: true })
  const page = useField(e.page, { kept: kept?.page })
  const title = useField(e.book, { kept: kept?.book })
  const km = useField(e.km ? String(e.km) : '', { kept: kept?.km, follow: true })
  const measured = String(Math.floor(e.ms / 60000))
  const time = useField(measured, { kept: kept?.minutes, follow: true })
  const minutes = time.text,
    setMinutes = time.write
  const [prior] = useState({
    book: title.text,
    page: page.text,
    restored: !!kept,
  })
  useEffect(() => {
    if (!place) return
    if ([note, page, title, km, time].some(touched))
      pending.set(waiting, { note, page, book: title, km, minutes: time })
    else pending.delete(waiting)
  })
  const isBook =
    !!(prior.book || prior.page || e.book || e.page) ||
    a.icon === 'read' ||
    (a.icon === 'study' && /לימוד|לקרוא|ספר|תורה/.test(a.name))
  const [book, setBook] = useState(isBook)

  const workout = a.icon === 'weight'

  const bookName = title.text,
    rename = title.write
  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const fields = Object.fromEntries(new FormData(event.currentTarget))
    if (editTime && !/^([01]?\d|2[0-3]):[0-5]\d:[0-5]\d$|^24:00:00$/.test(duration)) {
      setError('יש להזין זמן בשעות, דקות ושניות, למשל 00:25:00')
      return
    }
    const [h, m, s] = duration.split(':').map(Number)
    const ms = trackingNow
      ? undefined
      : editTime
        ? duration !== clock(e.ms)
          ? ((h * 60 + m) * 60 + s) * 1000
          : undefined
        : minutes !== '' && Number(minutes) !== Math.floor(e.ms / 60000)
          ? Number(minutes) * 60000
          : undefined
    if (
      await act(
        {
          op: 'entry',
          id,
          day,
          done: a.repeatLimit ? reps > 0 : done,
          reps,
          ms,
          km: fields.km === undefined ? undefined : Number(settle(km, e.km ? String(e.km) : '')),
          note: settle(note, e.note, true),
          book: settle(title, e.book),
          page: settle(page, e.page),
        },
        'הפרטים נשמרו',
      )
    ) {
      localStorage.removeItem(draftKey(user, day, id))
      pending.delete(waiting)
      close()
    }
  }
  // A plain check reads as an achievement, not as a form field.

  // A mark is a mark: here, as in the list, it is saved the moment it is tapped.
  async function saveCount(n: number) {
    setReps(n)

    const waitingAlready = wanted.current !== null
    wanted.current = n
    if (waitingAlready) return
    let ok = true
    for (let sent = NaN; ok && sent !== wanted.current;) {
      sent = wanted.current ?? n
      ok = await act({ op: 'tick', id, day, reps: sent, done: sent >= (a.goal || 1) })
    }
    wanted.current = null
    if (!ok) setReps(e.reps ?? Number(e.done))
  }
  const band = (
    <button
      type="button"
      className="did-band"
      data-instant
      disabled={busy}
      aria-pressed={done}
      {...tinted(a)}
      onClick={() => act({ op: 'tick', id, day, done: !done })}
    >
      <i className="disc" aria-hidden="true">
        {done && <CheckStroke size={24} />}
      </i>
      <span>
        <b>
          {done ? (day === today ? 'עשיתי את זה היום' : 'עשיתי את זה ב־' + shortDate(day)) : 'לסמן שעשיתי'}
        </b>
        {done && e.at && <small>ב־{hourOf(e.at)}</small>}
      </span>
    </button>
  )
  const timeLine = (timed(a) || e.ms > 0) && !trackingNow && !editTime && (
    <div className="time-line" {...tinted(a)}>
      <label>
        כמה זמן?
        <span>
          <input
            type="number"
            inputMode="numeric"
            aria-label="דקות שנמדדו"
            placeholder={measured}
            min="0"
            max="1440"
            value={minutes === '0' && !e.ms ? '' : minutes}
            onChange={(e) => setMinutes(e.target.value)}
          />
          דק׳
        </span>
      </label>
      {[5, 15, 30].map((n) => (
        <button
          key={n}
          type="button"
          data-edit
          aria-label={'הוספת ' + n + ' דקות'}
          onClick={() => setMinutes(String(Math.min(1440, Number(minutes === '' ? measured : minutes) + n)))}
        >
          <bdi dir="ltr">+{n}</bdi>
        </button>
      ))}
    </div>
  )
  const preciseButton = (timed(a) || !!e.ms) && !trackingNow && !editTime && e.ms > 0 && (
    <button type="button" className="text-btn center" aria-label="עריכת זמן" onClick={() => editPrecisely()}>
      <Clock3 size={17} />
      זמן מדויק
    </button>
  )
  function editPrecisely() {
    if (minutes !== '' && Number(minutes) !== Math.floor(e.ms / 60000)) setDuration(clock(+minutes * 60000))
    setEditTime(true)
  }
  const recordFields = (
    <div className="record-top">
      {a.repeatLimit ? (
        <div className="method session-total">
          <span>{'כמה פעמים?'}</span>
          <div className="segments" role="group" aria-label="מספר ביצועים">
            {Array.from({ length: a.repeatLimit + 1 }, (_, n) => (
              <button
                key={n}
                type="button"
                data-instant={true}
                aria-pressed={reps === n}
                onClick={() => saveCount(n)}
              >
                {n}
              </button>
            ))}
          </div>
          <small>
            {reps > a.repeatLimit
              ? 'כבר נרשמו ' + reps + ' פעמים'
              : reps
                ? 'היעד היומי הושג'
                : 'פעם אחת מספיקה להשלמת היום'}
          </small>
        </div>
      ) : counted(a) ? (
        <div className={'kc-stepper'}>
          <button
            type="button"
            data-instant={true}
            data-edit
            aria-label="הוספת יחידה"
            disabled={reps >= 999999}
            onClick={() => saveCount(reps + 1)}
          >
            <Plus />
          </button>

          <label>
            {a.unit || 'פעמים'} מתוך {a.goal}
            <input
              type="number"
              required
              min={0}
              max={999999}
              value={reps}
              onChange={(e) => setReps(+e.target.value)}
              onBlur={() => {
                const stored = e.reps ?? Number(e.done)
                if (reps !== stored && Number.isInteger(reps) && reps >= 0 && reps <= 999999)
                  void saveCount(reps)
              }}
            />
          </label>

          <button
            type="button"
            data-instant={true}
            data-edit
            aria-label="הפחתת יחידה"
            disabled={!reps}
            onClick={() => saveCount(reps - 1)}
          >
            <Minus />
          </button>
        </div>
      ) : (
        <label className="tick">
          <input type="checkbox" checked={done} onChange={(e) => setDone(e.target.checked)} />
          הושלם
        </label>
      )}
    </div>
  )
  const preciseFields = (
    <>
      {' '}
      {editTime && (
        <label>
          זמן כולל ליום הזה (שעות, דקות, שניות)
          <input
            dir="ltr"
            value={duration}
            onChange={(e) => {
              setError('')
              setDuration(e.target.value)
            }}
            maxLength={8}
          />
          {error && <span className="error">{error}</span>}
        </label>
      )}
    </>
  )
  const distanceField = (
    <>
      {' '}
      {!!e.km && (
        <label>
          מרחק בק״מ
          <input
            type="number"
            inputMode="decimal"
            min="0"
            max="99999"
            step="0.001"
            name="km"
            placeholder="0"
            value={km.text}
            onChange={(e) => km.write(e.target.value)}
          />
        </label>
      )}
    </>
  )
  const bookField = (
    <label>
      ספר או נושא
      <input
        name="book"
        value={bookName}
        onChange={(e) => rename(e.target.value)}
        maxLength={160}
        placeholder="שם הספר"
      />
    </label>
  )
  const pageField = (
    <label>
      עד איזה עמוד הגעת?
      <input
        name="page"
        autoComplete="off"
        data-initial={isBook && !place && !(e.done || prior.page) ? 'page' : undefined}
        value={page.text}
        onChange={(e) => page.write(e.target.value)}
        maxLength={100}
        placeholder={'למשל \u206632–40\u2069'}
      />
    </label>
  )

  const noteField = (
    <label>
      {workout ? 'מה היה באימון?' : 'הערה'}
      <textarea
        name="note"
        rows={3}
        value={note.text}
        onChange={(e) => note.write(e.target.value)}
        maxLength={4000}
        placeholder={book ? 'נקודות שחשוב לי לזכור…' : 'מה עשיתי היום?'}
      />
    </label>
  )

  const actions = (
    <div className={'kc-extra-actions'}>
      {day === today && (
        <details className="kc-entry-date">
          <summary>שינוי תאריך</summary>
          <EntryDate day={day} id={id} />
        </details>
      )}
      {day === today && !a.archived && timed(a) && (
        <LeaveButton
          type="button"
          className="text-btn center"
          onClick={() => {
            if (user.timer?.id === id) return open({ kind: 'fullWatch' })
            close()
            play(id)
          }}
        >
          <Clock3 size={17} />
          {user.timer?.id === id ? 'מדידה פעילה' : 'מדידה'}
        </LeaveButton>
      )}
    </div>
  )
  return (
    <Dialog
      actions={
        !a.archived && (
          <LeaveButton className="text-btn session-edit" onClick={() => open({ kind: 'activity', id })}>
            <Pencil size={15} />
            עריכה
          </LeaveButton>
        )
      }
      title={<>{a.name}</>}
      close={() => {
        // The panel's own X, after its question was answered, is a decision to let the text go.
        pending.delete(waiting)
        close()
      }}
    >
      <form
        className={'form kc-detail kc-brief' + ' did-form'}

        onSubmit={submit}
        onInput={() => {
          return
        }}
      >
        {prior.restored && (
          <small>
            {place ? 'טקסט שעוד לא נשמר' : 'טיוטה מהמכשיר'} ·{' '}
            <button
              type="button"
              className="text-btn"
              onClick={() => {
                localStorage.removeItem(draftKey(user, day, id))
                pending.delete(waiting)
                close()
              }}
            >
              {place ? 'ניקוי' : 'מחיקת טיוטה'}
            </button>
          </small>
        )}
        {day !== today && <EntryDate day={day} id={id} />}
        <GoalProgress a={a} day={day} />

        <>
          {counted(a) || a.repeatLimit ? recordFields : band}
          {book && (
            <div className="pair">
              {bookField}
              {pageField}
            </div>
          )}
          {timeLine}
          {preciseFields}
          {distanceField}
          {noteField}
          <Save>שמירה</Save>
          <details className="kc-more">
            <summary>
              עוד אפשרויות
              <ChevronDown size={16} />
            </summary>
            <div className="kc-extra-actions">
              {!book && (
                <button type="button" className="text-btn center" onClick={() => setBook(true)}>
                  <Plus size={16} />
                  ספר ועמוד
                </button>
              )}
              {preciseButton}
              <LeaveButton className="text-btn center" onClick={() => open({ kind: 'history', id })}>
                <Past size={17} />
                היסטוריה
              </LeaveButton>
              {actions}
            </div>
          </details>
        </>
      </form>
    </Dialog>
  )
}

const iconNames = [
  'זריחה',
  'שמש',
  'ירח',
  'לימוד',
  'משקולות',
  'ספר',
  'כתיבה',
  'הליכה',
  'קפה',
  'לב',
  'מוזיקה',
  'מטרה',
  'עבודה',
  'מים',
  'כוכב',
  'שינה',
  'אופניים',
  'תפוח',
  'מצלמה',
  'טלפון',
  'בית',
  'אוזניות',
  'כלב',
  'רכב',
]
const colorNames = [
  'צהוב',
  'כתום',
  'סגול',
  'כחול',
  'ורוד',
  'תכלת',
  'שזיף',
  'אפור',
  'יין',
  'טורקיז',
  'כחול כהה',
  'נחושת',
  'לבנדר',
  'אלמוג',
  'אינדיגו',
  'חול',
]
const iconRules: [RegExp, Activity['icon']][] = [
  [/שתייה|שתיה|מים|water/i, 'water'],
  [/קריא|ספר|read|book/i, 'read'],
  [/לימוד|ללמוד|שיעור|תורה|study/i, 'study'],
  [/ריצה|צעדים|הליכה|ללכת|walk|run/i, 'walk'],
  [/אימון|כושר|משקולות|ספורט|מתיחות|gym|workout/i, 'weight'],
  [/שינה|לישון|מנוחה|sleep/i, 'rest'],
  [/שחרית|בוקר/, 'dawn'],
  [/מנחה|צהריים/, 'sun'],
  [/ערבית|לילה/, 'moon'],
  [/תכנון|כתיבה|יומן|write|plan/i, 'pen'],
  [/קפה|coffee/i, 'coffee'],
  [/מוזיקה|נגינה|music/i, 'music'],
  [/עבודה|work/i, 'work'],
  [/מדיטציה|נשימות|בריאות/, 'heart'],
]
function EditActivity({ id, close, initial }: { id?: string; close: Close; initial?: Activity['tracking'] }) {
  const { user, act, open, today, plan, formError } = useLife()
  const a = user.activities.find((x) => x.id === id)

  const [tracking, setTracking] = useState(a?.tracking ?? initial ?? 'check')
  const [frequency, setFrequency] = useState<1 | 2 | 3 | 'required'>(
    a?.repeatLimit ?? (a && timed(a) && (a.goal || 1) > 1 ? 'required' : 1),
  )
  const requiredGoal = tracking === 'timer' && frequency === 'required'
  const repeatLimit = tracking !== 'count' && (frequency === 2 || frequency === 3) ? frequency : null
  const [picked, pick] = useState(false)
  const [icon, setIcon] = useState<Activity['icon']>(a?.icon || 'target')
  const [color, setColor] = useState<Activity['color']>(() => a?.color || freshColor(user.activities))
  const [name, rename] = useState(a?.name ?? '')
  const [target, aim] = useState(a?.goal || 1)
  const [unit, measure] = useState(a?.unit ?? '')
  const [iconsOpen, unfoldIcons] = useState(false)
  const [allColors, unfoldColors] = useState(true)
  const [days, setDays] = useState(a?.days || allDays)
  const [monthly, setMonthly] = useState(a?.monthly || (!a ? dateOf(today).getDate() : 1))
  const [schedule, setSchedule] = useState(
    a?.once ? 'once' : a?.monthly ? 'month' : days.length === 7 ? 'daily' : 'week',
  )
  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    const name = form.get('name')
    if (
      await act(
        {
          op: 'activity',
          board: !id && plan ? plan : undefined,
          id,
          name,
          icon,
          color,
          folder: form.get('folder') ?? undefined,
          slot: form.get('slot') ?? undefined,
          pinned: undefined,
          days: schedule === 'week' ? days : allDays,
          tracking,
          unit: form.get('unit') || 'פעמים',
          goal: Number(form.get('goal') || 1),
          repeatLimit,
          monthly: schedule === 'month' ? monthly : null,
          once: schedule === 'once',
        },
        id ? 'הפעילות עודכנה' : 'הפעילות נוספה',
      )
    )
      close()
  }

  const advanced = <> </>
  const method = (
    <>
      {' '}
      <div className="method">
        <span>איך לעקוב?</span>
        <div className="segments" role="group" aria-label="אופן המעקב">
          {(['check', 'timer', 'count'] as const).map((v, i) => (
            <button type="button" key={v} aria-pressed={v === tracking} onClick={() => setTracking(v)}>
              <>
                {[<Check size={16} />, <Clock3 size={16} />, <Plus size={16} />][i]}
                {['סימון', 'זמן', 'כמות'][i]}
              </>
            </button>
          ))}
        </div>
      </div>
      {tracking !== 'count' && (
        <div className="method session-frequency">
          <span>כמה פעמים ביום?</span>
          <div className="segments" role="group" aria-label="כמה פעמים ביום?">
            {([1, 2, 3] as const).map((n) => (
              <button
                key={n}
                type="button"
                aria-pressed={n === (repeatLimit ?? (requiredGoal ? 0 : 1))}
                onClick={() => setFrequency(n)}
              >
                {n === 1 ? 'פעם אחת' : 'עד ' + n}
              </button>
            ))}
            {tracking === 'timer' && (
              <button type="button" aria-pressed={requiredGoal} onClick={() => setFrequency('required')}>
                יעד קבוע
              </button>
            )}
          </div>
          {repeatLimit && (
            <small className="session-hint">
              <Check size={16} />
              {repeatLimit === 3 ? 'פעם אחת מספיקה. עוד שתיים לבחירה.' : 'פעם אחת מספיקה. השנייה לבחירה.'}
            </small>
          )}
        </div>
      )}
      {(tracking === 'count' || requiredGoal) && (
        <div key={tracking} className={tracking === 'count' ? 'pair' : ''}>
          <label>
            {tracking === 'count' ? 'יעד יומי' : 'מספר הפעמים הנדרש להשלמת היום'}
            <input
              type="number"
              name="goal"
              min={1}
              max={999999}
              required
              defaultValue={requiredGoal ? Math.max(2, a?.goal || 1) : a?.goal || 1}
              onChange={(e) => aim(Number(e.target.value) || 1)}
            />
          </label>
          {tracking === 'count' && (
            <label>
              יחידה
              <input
                name="unit"
                maxLength={16}
                defaultValue={a?.unit}
                required={false}
                placeholder={'פעמים'}
                onChange={(e) => measure(e.target.value)}
              />
            </label>
          )}
        </div>
      )}
    </>
  )
  const plans: [typeof schedule, string][] = [
    ['daily', 'כל יום'],
    ['week', 'ימים קבועים'],
    ...(!id || a?.once ? [['once', 'רק היום'] as [typeof schedule, string]] : []),
    ['month', 'פעם בחודש'],
  ]

  const count = tracking === 'count' || requiredGoal
  return (
    <Dialog title={a ? 'עריכת פעילות' : 'פעילות חדשה'} close={close} ownErrors>
      <form className="form nw-activity" onSubmit={submit} {...tinted({ color })}>
        <ActivityPreview
          key={tracking + repeatLimit + (count ? target : '')}
          item={{ icon, color, tracking }}
          name={name}
          goal={count ? (requiredGoal ? Math.max(2, target) : target) : 1}
          unit={unit}
          repeat={repeatLimit}
        />
        {!id && plan && <small>הפעילות תתווסף גם לטבלה ״{tableName(user, plan)}״</small>}
        <div className="nw-group">
          <label htmlFor="activity-name">שם הפעילות</label>
          <span className="nw-name">
            <button
              type="button"
              aria-label="בחירת סמל"
              aria-expanded={iconsOpen}
              onClick={() => unfoldIcons(!iconsOpen)}
            >
              <Badge item={{ icon, color }} />
              <ChevronDown size={14} />
            </button>
            <input
              id="activity-name"
              name="name"
              data-initial={!a ? 'name' : undefined}
              autoComplete="off"
              enterKeyHint="done"
              required
              maxLength={48}
              value={name}
              placeholder="למשל, מתיחות בבוקר"
              onChange={(event) => {
                rename(event.target.value)
                if (!a && !picked)
                  setIcon(iconRules.find(([re]) => re.test(event.target.value))?.[1] || 'target')
              }}
            />
          </span>
          {iconsOpen && (
            <div className="nw-icons" role="group" aria-label="סמל">
              {icons.map((i, n) => {
                const Icon = pictures[i]
                return (
                  <button
                    type="button"
                    key={i}
                    aria-label={iconNames[n]}
                    aria-pressed={icon === i}
                    onClick={() => {
                      pick(true)
                      setIcon(i)
                    }}
                  >
                    <Icon size={21} />
                  </button>
                )
              })}
            </div>
          )}
          <div className="nw-colors" role="group" aria-label="צבע">
            {colors.slice(0, allColors ? undefined : 7).map((c, n) => (
              <button
                type="button"
                key={c}
                {...tinted({ color: c })}
                aria-label={colorNames[n]}
                aria-pressed={color === c}
                onClick={() => setColor(c)}
              >
                <i>{color === c && <Check size={17} strokeWidth={3} />}</i>
              </button>
            ))}
            {!allColors && (
              <button
                type="button"
                className="nw-more-colors"
                aria-label="עוד צבעים"
                onClick={() => unfoldColors(true)}
              >
                <i>
                  <Plus size={16} />
                </i>
              </button>
            )}
          </div>
        </div>
        <div className="nw-group">
          <span id="activity-days">
            {a && weeklyTarget(user, a, today) ? 'תכנון רגיל כשהיעד הגמיש כבוי' : 'באילו ימים?'}
          </span>
          <div className="segments nw-plan" role="group" aria-labelledby="activity-days">
            {plans.map(([key, label]) => (
              <button
                key={key}
                type="button"
                aria-pressed={schedule === key}
                onClick={() => {
                  // Start from today, so choosing days is adding and not removing.
                  if (key === 'week' && schedule !== 'week' && days.length === 7)
                    setDays([dateOf(today).getDay()])
                  setSchedule(key)
                }}
              >
                {label}
              </button>
            ))}
          </div>
          {schedule === 'week' && (
            <div className="nw-days" role="group" aria-label="ימים בשבוע">
              {allDays.map((n) => (
                <button
                  type="button"
                  key={n}
                  aria-label={'יום ' + weekdays[n]}
                  aria-pressed={days.includes(n)}
                  onClick={() =>
                    setDays(
                      days.includes(n)
                        ? days.length > 1
                          ? days.filter((x) => x !== n)
                          : days
                        : [...days, n],
                    )
                  }
                >
                  {shortDays[n]}
                </button>
              ))}
            </div>
          )}
          {schedule === 'once' && a?.once && a.once !== today && <small>ליום {shortDate(a.once)}</small>}
          {schedule === 'month' && (
            <label className="nw-line">
              באיזה יום בחודש?
              <select value={monthly} onChange={(e) => setMonthly(+e.target.value)}>
                {Array.from({ length: 31 }, (_, i) => (
                  <option key={i}>{i + 1}</option>
                ))}
              </select>
            </label>
          )}
          {schedule === 'month' && monthly > 28 && <small>בחודש קצר הפעילות תופיע ביום האחרון.</small>}
        </div>
        {method}
        {!a && (
          <details
            className="kc-more"

            onInvalidCapture={(ev) => (ev.currentTarget.open = true)}
          >
            <summary>
              אפשרויות נוספות
              <ChevronDown size={18} />
            </summary>
            <div className="form">
              {advanced}
              {!a && <PlanLink />}
            </div>
          </details>
        )}
        {id && (
          <div className="nw-quiet">
            <LeaveButton
              className="text-btn"
              onClick={async () => {
                if (await act({ op: 'archive', id }, 'הפעילות עברה לארכיון')) open({ kind: 'manage' })
              }}
            >
              <Archive size={17} />
              העברה לארכיון
            </LeaveButton>
          </div>
        )}
        <div className="nw-save">
          <FormError>{formError}</FormError>
          <Save>{id ? 'שמירת שינויים' : a ? 'הוספת פעילות' : 'הוספה'}</Save>
        </div>
      </form>
    </Dialog>
  )
}

export function Settings({ kind, close: shut }: { kind: string; close?: Close }) {
  const { user, act, open } = useLife()
  // Inside a settings row, closing means folding that row.
  const close = shut ?? (() => open(null))
  const back = () => open({ kind: 'settings', group: 'account' })
  if (kind === 'profile')
    return (
      <Dialog title="הפרופיל שלי" close={back}>
        <form
          className="form"
          onSubmit={async (e) => {
            e.preventDefault()
            const form = new FormData(e.currentTarget)
            if (
              await act(
                { op: 'profile', name: form.get('display'), autoDone: !!form.get('auto') },
                'ההגדרות נשמרו',
              )
            )
              close()
          }}
        >
          {user.username && <p>שם משתמש לכניסה · {user.username}</p>}
          <label>
            שם לתצוגה
            <input name="display" maxLength={40} defaultValue={user.name} required />
          </label>
          <label className="tick">
            <input type="checkbox" name="auto" defaultChecked={user.autoDone} />
            סימון וי אוטומטי בסיום מדידה
          </label>
          <Save>שמירת שינויים</Save>
        </form>
      </Dialog>
    )
  if (kind === 'password')
    return (
      <Dialog title="שינוי סיסמה" close={back}>
        <form
          className="form"
          onSubmit={async (e) => {
            e.preventDefault()
            if (await act(Object.fromEntries(new FormData(e.currentTarget)), 'הסיסמה שונתה', 'password'))
              close()
          }}
        >
          <Password current label="סיסמה נוכחית" />
          <Password label="סיסמה חדשה" />
          <Save>שמירת הסיסמה</Save>
        </form>
      </Dialog>
    )
  if (kind === 'manage')
    return (
      <Dialog title="ניהול פעילויות" close={close}>
        <div className="menu">
          {user.activities
            .filter((a) => !a.archived)
            .map((a) => (
              <button key={a.id} onClick={() => open({ kind: 'activity', id: a.id })}>
                <Badge item={a} />
                {a.name}
                <Pencil />
              </button>
            ))}
          <button className="text-btn nw-add-row" onClick={() => open({ kind: 'activity' })}>
            <i>
              <Plus size={18} />
            </i>
            הוספת פעילות
          </button>
          {user.activities.some((a) => a.archived) && <h3>ארכיון</h3>}
          {user.activities
            .filter((a) => a.archived)
            .map((a) => (
              <button key={a.id} onClick={() => act({ op: 'archive', id: a.id }, 'הפעילות חזרה למעקב')}>
                <Badge item={a} />
                {a.name}
                <RotateCcw aria-label="שחזור" />
              </button>
            ))}
        </div>
      </Dialog>
    )
  return null
}
function History(props: { id: string; close: Close }) {
  return <ActivityStory {...props} />
}

import { ContinueReading } from './FlowReports'
import { DailyWins, WeekMoments } from './Achievements'
import { ActivityStory } from './ActivityStory'

// Deleting measured time is the last answer here, and never the filled button.
function Discard({ close }: { close: Close }) {
  const { user, act, open, busy, elapsed } = useLife()
  const timer = user.timer
  const item = user.activities.find((a) => a.id === timer?.id)
  if (!timer)
    return (
      <Dialog title="המדידה הסתיימה" close={close}>
        <p>הזמן שנמדד שמור ביומן.</p>
      </Dialog>
    )
  const spent = elapsed >= 60000 ? readableTime(elapsed) : 'פחות מדקה'
  return (
    <Dialog title="מה לעשות עם הזמן שנמדד?" close={close}>
      <div className="form nw-discard">
        <p>
          {timer.rest
            ? 'ההפסקה עדיין פועלת. זמן ההפסקה לא נספר ביומן.'
            : 'נמדדו ' + spent + (item ? ' של ' + item.name : '') + '.'}
        </p>
        {!timer.rest && (
          <button className="primary" disabled={busy} onClick={() => open({ kind: 'finishTimer' })}>
            <Check size={18} />
            שמירת הזמן
          </button>
        )}
        <button className={timer.rest ? 'primary' : 'secondary'} onClick={close}>
          המשך מדידה
        </button>
        <button
          className="text-btn center nw-danger"
          disabled={busy}
          onClick={async () => {
            if (await act({ op: 'discard' }, 'המדידה נמחקה')) close()
          }}
        >
          מחיקת המדידה
        </button>
      </div>
    </Dialog>
  )
}

// A window that fails to draw closes on its own terms. The page behind it stays as it was.
export function Dialogs({ modal }: { modal: Modal }) {
  const { open } = useLife()
  return (
    <SafeView
      fallback={
        <Dialog title="החלון לא נפתח" close={() => open(null)}>
          <div className="form">
            <p>משהו השתבש בתצוגה. הנתונים שמורים.</p>
            <button className="primary" onClick={() => open(null)}>
              חזרה
            </button>
          </div>
        </Dialog>
      }
    >
      <OpenWindow modal={modal} />
    </SafeView>
  )
}
function OpenWindow({ modal: m }: { modal: Modal }) {
  const { user, act, open, busy, formError } = useLife()
  const close = () => open(null)
  if (m.kind === 'continueReading') return <ContinueReading id={m.id} day={m.day} />
  if (m.kind === 'wins') return <DailyWins day={m.day} />
  if (m.kind === 'moments') return <WeekMoments day={m.day} />
  if (m.kind === 'year') return <Year year={m.year} />
  if (m.kind === 'themes') return <Themes startOnWalls={m.walls} startOnText={m.text} />
  if (m.kind === 'book') return <Composer source={m.source} suggested={m.suggested} />
  if (m.kind === 'importBook') return <ImportBook />
  if (m.kind === 'shareBook') return <ShareBook source={m.key} />
  if (['journey', 'motivation', 'weeklyGame', 'challenges', 'rewards', 'busyDay'].includes(m.kind))
    return <JourneyDialog screen={m.kind} />
  if (m.kind === 'plans') return <PlanGallery />
  if (m.kind === 'welcome') return <Welcome />
  if (m.kind === 'fullWatch')
    return (
      <Dialog title="מדידה" close={close}>
        <div className="kc-expanded-watch">
          <Stopwatch expanded />
          {user.timer && (
            <button className="text-btn center" onClick={() => open({ kind: 'watchInfo' })}>
              פרטי המדידה
            </button>
          )}
        </div>
      </Dialog>
    )
  if (m.kind === 'watchInfo') return <WatchInfo />
  if (m.kind === 'editNote') return <EditNote id={m.id} day={m.day} />
  if (m.kind === 'finishTimer') return <FinishTimer />
  if (m.kind === 'device') return <DeviceSettings />
  if (m.kind === 'timeSettings') return <TimeSettings />
  if (m.kind === 'timeGoals') return <TimeGoals />
  if (m.kind === 'rest') return <Rest />
  if (m.kind === 'reminders') return <Reminders />
  if (m.kind === 'review') return <Review day={m.day} />
  if (m.kind === 'mood') return <Mood day={m.day} />
  if (m.kind === 'weekly') return <WeeklyGoals />
  if (m.kind === 'order') return <Order />
  if (m.kind === 'inbox') return <AlertList />
  if (m.kind === 'instant') return <Instant modal={m} />
  if (m.kind === 'yesterday') return <Yesterday />
  if (m.kind === 'history') return <History id={m.id} close={close} />
  if (m.kind === 'entry') return <Detail day={m.day} id={m.id} close={close} />
  if (m.kind === 'activity') return <EditActivity id={m.id} initial={m.tracking} close={close} />
  if (m.kind === 'auth')
    return <Auth mode={m.mode} act={act} close={close} busy={busy} guest={!user.username} error={formError} />
  if (m.kind === 'discard') return <Discard close={close} />
  if (m.kind === 'switch')
    return (
      <Dialog title="מעבר לפעילות אחרת" close={close}>
        <div className="form">
          <p>
            {'לשמור את הזמן שנמדד ולהתחיל למדוד את הפעילות ' +
              user.activities.find((a) => a.id === m.id)?.name +
              '?'}
          </p>
          <button
            className="primary"
            disabled={busy}
            onClick={async () => {
              if (
                await act(
                  { op: 'start', id: m.id, replace: true, countdown: m.countdown },
                  'הזמן נשמר והמדידה החדשה התחילה',
                )
              )
                close()
            }}
          >
            שמירה והתחלה
          </button>
          <button className="text-btn center" onClick={close}>
            <ChevronRight size={16} />
            חזרה
          </button>
        </div>
      </Dialog>
    )
  if (m.kind === 'settings') return <SettingsMap group={m.group} />
  return <Settings kind={m.kind} close={close} />
}
