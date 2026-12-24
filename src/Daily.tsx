import { useState } from 'react'
import {
  BookOpen,
  Clock3,
  Copy,
  Focus,
  Hand,
  CalendarOff,
  Undo2,
  ArrowLeft,
  Plus,
  ChevronLeft,
  NotebookPen,
  X,
  Check,
} from 'lucide-react'
import {
  lastRecord,
  clock,
  counted,
  timed,
  repetitions,
  resting,
  remaining,
  addDays,
  type Activity,
  type Feature,
  type Entry,
} from '../model.ts'
import { useLife, Badge, Dialog, shortDate, type Modal } from './common'
import { ToolTitle } from './Tools'

const options = [
  ['focus', Focus, 'מצב פוקוס', 'בטבלה יישאר רק מה שפתוח להיום. לחיצה על פוקוס מציגה הכול.'],
  ['continue', BookOpen, 'המשך מהפעם האחרונה', 'הצגת הספר, העמוד או האימון הקודם בפרטי הפעילות'],
  ['quick', Hand, 'פעולות מהירות', 'לחיצה ארוכה על משבצת או קליק ימני'],
  ['undo', Undo2, 'ביטול פעולה', 'אפשרות לחזור אחורה מתוך הודעת השמירה'],
  ['vacation', CalendarOff, 'חופשה ומנוחה', 'דילוג על יום או תקופה בלי לקטוע רצף'],
  ['duplicate', Copy, 'שכפול פעילות', 'העתקת ההגדרות בלי ביצועים, דרך עריכת הפעילות'],
] as const
export function DailySettings() {
  const { user, open, busy, act } = useLife()
  function link(key: Feature, kind: Modal['kind'], label: string) {
    return (
      user.features?.[key] && (
        <button className="text-btn" onClick={() => open({ kind } as Modal)}>
          {label}
          <ArrowLeft size={15} />
        </button>
      )
    )
  }
  return (
    <Dialog title="שגרת היום" close={() => open(null)}>
      <div className="customize extras">
        {options.map(([key, Icon, name, hint]) => (
          <section key={key}>
            <label className="tick">
              <Icon size={20} />
              <span>
                {name}
                <small>{hint}</small>
              </span>
              <input
                type="checkbox"
                disabled={busy}
                checked={!!user.features?.[key]}
                aria-label={name}
                onChange={(e) => act({ op: 'feature', key, enabled: e.target.checked })}
              />
            </label>
            {key === 'vacation' && link(key, 'rest', 'תכנון מנוחה')}
          </section>
        ))}
      </div>
    </Dialog>
  )
}
export function Rest() {
  const { user, open, act, today, busy } = useLife()
  const [from, setFrom] = useState(today)
  const [to, setTo] = useState(today)
  return (
    <Dialog title="חופשה ומנוחה" close={() => open({ kind: 'daily' })}>
      <form
        className="form"
        onSubmit={async (e) => {
          e.preventDefault()
          if (
            await act(
              { op: 'rest', from, to, id: new FormData(e.currentTarget).get('activity') },
              'המנוחה נשמרה',
            )
          )
            open(null)
        }}
      >
        <p>בימי מנוחה לא יישלחו תזכורות והיעדר ביצוע לא ייחשב כהחמצה. ביצועים שכבר נרשמו נשמרים.</p>
        <label>
          פעילות
          <select name="activity">
            <option value="">כל הפעילויות</option>
            {user.activities
              .filter((a) => !a.archived)
              .map((a) => (
                <option key={a.id} value={a.id}>
                  {a.name}
                </option>
              ))}
          </select>
        </label>
        <div className="pair">
          <label>
            מתאריך
            <input
              type="date"
              required
              min="1900-01-01"
              value={from}
              onChange={(e) => {
                setFrom(e.target.value)
                if (to < e.target.value || to === from) setTo(e.target.value)
              }}
            />
          </label>
          <label>
            עד כולל
            <input type="date" required min={from} value={to} onChange={(e) => setTo(e.target.value)} />
          </label>
        </div>
        <button className="primary" disabled={busy}>
          שמירת מנוחה
        </button>
      </form>
      {!!user.rests?.length && (
        <div className="menu recent-rests">
          {[...user.rests]
            .sort((a, b) => b.to.localeCompare(a.to))
            .map((r) => (
              <button key={r.key} onClick={() => act({ op: 'rest', remove: r.key }, 'המנוחה בוטלה')}>
                <span>
                  {user.activities.find((x) => x.id === r.id)?.name || 'כל הפעילויות'}
                  <small>
                    {shortDate(r.from)} {r.to !== r.from ? 'עד ' + shortDate(r.to) : ''} · {r.to.slice(0, 4)}
                  </small>
                </span>
                <X aria-label="ביטול מנוחה" />
              </button>
            ))}
        </div>
      )}
    </Dialog>
  )
}
export function Quick({ a, day, close }: { a: Activity; day: string; close: () => void }) {
  const { user, stats, act, open, busy } = useLife()
  const e = stats.entry(a.id, day)
  const reps = repetitions(e)
  const rest = user.rests?.find((r) => r.id === a.id && r.from === day && r.to === day)
  const add = async (values: Partial<Entry>) => {
    if (
      await act(
        {
          op: 'entry',
          day,
          id: a.id,
          done: e.done,
          note: e.note,
          page: e.page,
          book: e.book,
          reps,
          ...values,
        },
        'הפרטים נשמרו',
      )
    )
      close()
  }
  return (
    <div className="shortcuts">
      <div className="quick-title">
        <Badge item={a} />
        {a.name} · {shortDate(day)}
      </div>
      {timed(a) && user.timer?.id !== a.id && (
        <section>
          <h3>
            הוספת זמן · <bdi>{clock(e.ms)}</bdi>
          </h3>
          <div className="segments">
            {((user.prefs?.increments && user.options?.times) || [5, 15, 30]).map((m) => (
              <button
                key={m}
                disabled={busy || e.ms + m * 60000 > 86400000}
                onClick={() => add({ ms: e.ms + m * 60000 })}
              >
                <Plus size={14} />
                {m} דק׳
              </button>
            ))}
          </div>
        </section>
      )}
      {(counted(a) || a.repeatLimit) && (
        <section>
          <h3>
            {reps} {a.unit || 'פעמים'}
          </h3>
          <div className="segments">
            {(a.repeatLimit
              ? [-1, 1]
              : [-1, ...((user.prefs?.increments && user.options?.amounts) || [1, 5])]
            ).map((n) => (
              <button
                key={n}
                disabled={busy || reps + n < 0 || (n > 0 && reps + n > (a.repeatLimit ?? 999999))}
                dir="ltr"
                onClick={() => add({ reps: reps + n })}
              >
                {n > 0 ? '+' : ''}
                {n}
              </button>
            ))}
          </div>
        </section>
      )}
      <div className="menu">
        <button
          onClick={() => {
            close()
            open({ kind: 'entry', id: a.id, day })
          }}
        >
          <NotebookPen />
          {a.distance ? 'מרחק, הערה ופרטים' : 'הערה ופרטים'}
          <ChevronLeft />
        </button>
        {!counted(a) && !a.repeatLimit && (
          <button onClick={() => add({ done: !e.done })}>
            <Check />
            {e.done ? 'הסרת סימון' : 'סימון כהושלם'}
          </button>
        )}
        {user.features?.vacation && !e.done && !a.archived && (
          <button
            onClick={async () => {
              if (resting(user, a.id, day) && !rest) {
                close()
                return open({ kind: 'rest' })
              }
              if (
                await act(
                  { op: 'rest', id: a.id, from: day, to: day, remove: rest?.key },
                  rest ? 'הפעילות חזרה לתכנון' : 'נקבע יום מנוחה',
                )
              )
                close()
            }}
          >
            <CalendarOff />
            {rest ? 'ביטול הדילוג' : resting(user, a.id, day) ? 'ניהול ימי מנוחה' : 'דילוג על היום'}
          </button>
        )}
      </div>
    </div>
  )
}
function description(e: Entry) {
  return (
    [e.book, e.page ? 'עמ׳ ' + e.page : '', e.note, e.ms ? clock(e.ms) : ''].filter(Boolean).join(' · ') ||
    'הפעילות הושלמה'
  )
}
export function Previous({ id, day }: { id: string; day: string }) {
  const { user } = useLife()
  const last = lastRecord(user, id, addDays(day, -1), true)
  if (!last || (!last.e.note && !last.e.book && !last.e.page && !last.e.ms)) return null
  return (
    <details className="previous">
      <summary>
        בפעם הקודמת · {shortDate(last.day)}
        <span>{description(last.e)}</span>
      </summary>
      <p>{description(last.e)}</p>
    </details>
  )
}
export function DailyTool({ tool }: { tool: 'pending' | 'resume' }) {
  const { user, today, open, play, act, stats } = useLife()
  const resume = tool === 'resume'
  const list = resume
    ? user.activities
        .filter((a) => !a.archived)
        .map((a) => ({ a, last: lastRecord(user, a.id, today, true) }))
        .filter((x) => x.last)
        .sort(
          (a, b) =>
            Number(b.a.id === user.lastActivity) - Number(a.a.id === user.lastActivity) ||
            b.last!.day.localeCompare(a.last!.day),
        )
    : remaining(user, today).map((a) => ({ a, last: undefined }))
  return (
    <section className="panel tasks-tool day-tool">
      <div className="watch-top">
        <ToolTitle tool={tool} />
        <span>{list.length || ''}</span>
      </div>
      <div className="day-list">
        {list.length === 0 ? (
          <p>{resume ? 'כאן יופיעו הפעילויות האחרונות שלך' : 'אין עוד פעילויות להיום'}</p>
        ) : (
          list.map(({ a, last }) => {
            const n = repetitions(stats.entry(a.id, today))
            return (
              <div key={a.id}>
                <button onClick={() => open({ kind: 'entry', id: a.id, day: today })}>
                  <Badge item={a} />
                  <span>
                    {a.name}
                    {last ? (
                      <small>
                        {shortDate(last.day)} · {description(last.e)}
                      </small>
                    ) : counted(a) ? (
                      <small>
                        {n} מתוך {a.goal} {a.unit || 'פעמים'}
                      </small>
                    ) : null}
                  </span>
                </button>
                {timed(a) ? (
                  <button
                    className="text-btn"
                    aria-label={'התחלת מדידה · ' + a.name}
                    onClick={() => play(a.id)}
                  >
                    <Clock3 size={19} />
                  </button>
                ) : !resume ? (
                  <button
                    className="text-btn"
                    aria-label={'סימון · ' + a.name}
                    onClick={() =>
                      act({ op: 'tick', id: a.id, day: today, reps: n + 1, done: true }, 'הפעילות עודכנה')
                    }
                  >
                    {counted(a) ? <Plus size={19} /> : <Check size={19} />}
                  </button>
                ) : null}
              </div>
            )
          })
        )}
      </div>
    </section>
  )
}
