import { useState } from 'react'
import { ChevronLeft, Plus, ChartNoAxesColumn, Pencil } from 'lucide-react'
import { clock, addDays, dateOf, range, sum, weekScore, adjustedTarget, type Measurement } from '../model.ts'
import { useLife, Dialog, shortDate, fullDate } from './common'

const durationLabel = (ms: number) => (ms > 0 && ms < 1000 ? '< 1s' : clock(ms))
function at(ms: number) {
  return new Date(ms).toLocaleTimeString('he-IL', { hour: '2-digit', minute: '2-digit', hourCycle: 'h23' })
}
export function Measurements({ id, day }: { id: string; day: string }) {
  const { user, open, stats, act, busy } = useLife()
  const e = stats.entry(id, day)
  const [edit, setEdit] = useState<Partial<Measurement> | null>(null)
  const [confirm, ask] = useState(false)
  const [error, warn] = useState('')
  const list = e.runs || []
  const other = e.ms - sum(list.map((x) => x.ms))
  const close = () => {
    setEdit(null)
    ask(false)
    warn('')
  }
  const save = async (fields: FormData | null) => {
    const duration = String(fields?.get('time') || '')
    const [h, m, s] = duration.split(':').map(Number)
    const ms = edit?.ms && duration === clock(edit.ms) ? edit.ms : ((h * 60 + m) * 60 + s) * 1000
    if (fields && (!/^\d{1,2}:[0-5]\d:[0-5]\d$/.test(duration) || !ms || ms > 86400000))
      return warn('יש להזין משך חיובי בפורמט 00:15:00')
    if (
      await act(
        {
          op: 'measurement',
          id,
          day,
          key: edit?.key,
          ms: fields ? ms : undefined,
          note: fields?.get('runNote'),
          remove: !fields,
        },
        fields ? 'המדידה נשמרה' : 'המדידה הוסרה',
      )
    )
      close()
  }
  if (edit)
    return (
      <Dialog key="edit" title={edit.key ? 'עריכת מדידה' : 'הוספת מדידה'} close={close}>
        <form
          className="form"
          onSubmit={(event) => {
            event.preventDefault()
            save(new FormData(event.currentTarget))
          }}
        >
          <label>
            משך המדידה בשעות, דקות ושניות
            <input dir="ltr" name="time" required defaultValue={clock(edit.ms || 900000)} />
          </label>
          <label>
            הערה למדידה
            <textarea name="runNote" rows={3} maxLength={500} defaultValue={edit.note} />
          </label>
          {error && (
            <p role="alert" className="error">
              {error}
            </p>
          )}
          <button disabled={busy} className="primary">
            שמירת מדידה
          </button>
          {edit.key && (
            <button
              type="button"
              disabled={busy}
              className="text-btn center"
              onClick={() => (confirm ? save(null) : ask(true))}
            >
              {confirm ? 'אישור מחיקת מדידה זו' : 'מחיקת מדידה'}
            </button>
          )}
        </form>
      </Dialog>
    )
  return (
    <Dialog
      key="list"
      title={user.activities.find((x) => x.id === id)?.name + ' · ' + shortDate(day)}
      close={() => open(null)}
    >
      <div className="form">
        <div className="measure-total">
          סה״כ זמן שנשמר <strong dir="ltr">{clock(e.ms)}</strong>
        </div>
        <div className="measure-list">
          {list.map((r, i) => (
            <button key={r.key} onClick={() => setEdit(r)} aria-label={'עריכת מדידה ' + (i + 1)}>
              <span>
                {r.start && r.end ? (
                  <bdi>
                    {at(r.start)} – {at(r.end)}
                  </bdi>
                ) : (
                  'זמן ידני'
                )}
                {r.note && <small>{r.note}</small>}
              </span>
              <bdi>{durationLabel(r.ms)}</bdi>
              <Pencil size={15} />
            </button>
          ))}
        </div>
        {!!other && (
          <small>
            זמן קודם או ידני ללא פירוט · <bdi>{clock(other)}</bdi>
          </small>
        )}
        <button className="primary" onClick={() => setEdit({})}>
          <Plus size={18} />
          הוספת מדידה
        </button>
        <button className="text-btn center" onClick={() => open({ kind: 'entry', id, day })}>
          פרטי היום
          <ChevronLeft size={16} />
        </button>
      </div>
    </Dialog>
  )
}

export function Insights() {
  const { user, today, period, anchor } = useLife()
  const [show, expand] = useState(false)
  const days = range(anchor, period)
  const [from, begin] = useState(days[0] > today ? today : days[0])
  const [to, end] = useState(days.at(-1)! > today ? today : days.at(-1)!)
  const [id, select] = useState('')
  return (
    <details className="insight-box adv" onToggle={(e) => expand(e.currentTarget.open)}>
      <summary>
        <ChartNoAxesColumn size={18} />
        דוח אישי
      </summary>
      {show && (
        <>
          <div className="insight-controls">
            <select aria-label="סינון פעילות" value={id} onChange={(e) => select(e.target.value)}>
              <option value="">כל הפעילויות</option>
              {user.activities.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.name}
                  {a.archived ? ' · ארכיון' : ''}
                </option>
              ))}
            </select>
            <div className="pair">
              <label>
                מתאריך
                <input
                  type="date"
                  aria-label="מתאריך"
                  min="1900-01-01"
                  max={today}
                  value={from}
                  onChange={(e) => begin(e.target.value)}
                />
              </label>
              <label>
                עד תאריך
                <input
                  type="date"
                  aria-label="עד תאריך"
                  min={from}
                  max={today}
                  value={to}
                  onChange={(e) => end(e.target.value)}
                />
              </label>
            </div>
          </div>
          {from && to && from <= to && to <= today && from >= '1900-01-01' ? (
            <Analysis id={id} from={from} to={to} />
          ) : (
            <p role="alert">יש לבחור טווח תקין עד היום.</p>
          )}
        </>
      )}
    </details>
  )
}

function Analysis({ id, from, to }: { id: string; from: string; to: string }) {
  const { user, today, open } = useLife(),
    p = user.prefs!
  const activities = user.activities.filter((a) => !id || id === a.id)
  const entries = (d: string) =>
    Object.entries(user.log[d] || {})
      .filter(([k]) => !id || k === id)
      .map(([, e]) => e)
  const days = Object.keys(user.log)
    .sort()
    .filter((d) => from <= d && d <= to && entries(d).length)
  const total = (d: string) => sum(entries(d).map((e) => e.ms))
  const time = sum(days.map(total))
  const completed = sum(days.map((d) => entries(d).filter((e) => e.done).length))
  const runs = days.flatMap((d) => entries(d).flatMap((e) => e.runs || []))
  const hours = Array(24).fill(0)
  for (const run of runs) if (run.start) hours[new Date(run.start).getHours()]++
  const peak = hours.indexOf(Math.max(...hours))
  const best = [...days].sort((a, b) => total(b) - total(a))[0]
  const longest = Math.max(0, ...runs.map((r) => r.ms))
  const thisWeek = range(today, 'week').filter((d) => d <= today)
  const now = sum(thisWeek.map(total)),
    prev = sum(thisWeek.map((d) => total(addDays(d, -7))))
  const year = Array.from({ length: 365 }, (_, i) => addDays(to, i - 364))
  const levels = year.map((d) => entries(d).filter((e) => e.done).length)
  const max = Math.max(...levels, 1)
  const goals = activities.filter(
    (a) => !a.archived && (a.timeGoal?.period === 'week' || adjustedTarget(user, a, today)),
  )
  return (
    <div className="analysis">
      <div className="measure-total">
        <span>
          {completed} ביצועים · {days.length} ימי תיעוד
        </span>
        <strong dir="ltr">{clock(time)}</strong>
      </div>
      {p.averages && (
        <section>
          <h3>ממוצעים בטווח הנבחר</h3>
          {activities.map((a) => {
            const values = days.map((d) => user.log[d][a.id]).filter((e) => e?.ms)
            const list = values.flatMap((e) => e.runs || [])
            return values.length ? (
              <p key={a.id}>
                {a.name}
                <span>
                  <bdi>{clock(sum(values.map((e) => e.ms)) / values.length)}</bdi> ליום פעילות{' '}
                  {list.length > 0 && (
                    <>
                      {' '}
                      · <bdi>{durationLabel(sum(list.map((r) => r.ms)) / list.length)}</bdi> למדידה
                    </>
                  )}
                </span>
              </p>
            ) : null
          })}
          {!time && <small>עדיין אין זמן מתועד בתקופה הזו.</small>}
        </section>
      )}
      {p.popularHours && (
        <section>
          <h3>התחלות לפי שעה</h3>
          {hours[peak] ? (
            <>
              <div className="hour-strip" dir="ltr">
                {hours.map((n, i) => (
                  <i
                    key={i}
                    title={i + ':00 · ' + n}
                    style={{ height: Math.max(3, (n * 100) / hours[peak]) + '%' }}
                  />
                ))}
              </div>
              <small>
                הכי הרבה התחלות בשעה <bdi>{String(peak).padStart(2, '0')}:00</bdi> · {hours[peak]} מדידות
              </small>
            </>
          ) : (
            <small>החישוב זמין אחרי שמירת מדידות עם שעת התחלה.</small>
          )}
        </section>
      )}
      {p.records && (
        <section>
          <h3>שיאים בטווח הנבחר</h3>
          {best && time > 0 ? (
            <p>
              היום המוביל · {shortDate(best)}
              <bdi>{clock(total(best))}</bdi>
            </p>
          ) : (
            <small>אין זמן מתועד</small>
          )}
          {longest > 0 && (
            <p>
              המדידה הארוכה ביותר<bdi>{clock(longest)}</bdi>
            </p>
          )}
        </section>
      )}
      {p.heatmap && (
        <section>
          <h3>365 ימים עד {shortDate(to)}</h3>
          <div className="heat-scroll">
            <div
              className="heat"
              style={{
                gridTemplateColumns: 'repeat(' + Math.ceil((365 + dateOf(year[0]).getDay()) / 7) + ',1fr)',
              }}
            >
              {year.map((d, i) => (
                <i
                  key={d}
                  title={fullDate(d) + ' · ' + levels[i]}
                  style={{
                    gridRow: dateOf(d).getDay() + 1,
                    opacity: levels[i] ? 0.26 + (0.74 * levels[i]) / max : 0.08,
                  }}
                />
              ))}
            </div>
          </div>
          <small>
            {levels.filter(Boolean).length} ימים עם ביצוע · ככל שהצבע כהה יותר הושלמו יותר פעילויות
          </small>
        </section>
      )}
      {p.comparison && (
        <section>
          <h3>השבוע עד היום לעומת אותם ימים בשבוע הקודם</h3>
          <p>
            השבוע<bdi>{clock(now)}</bdi>
          </p>
          <p>
            בשבוע שעבר<bdi>{clock(prev)}</bdi>
          </p>
        </section>
      )}
      {p.forecast && (
        <section>
          <h3>תחזית השבוע לפי הקצב עד היום</h3>
          {goals.map((a) => {
            const goal = a.timeGoal?.period === 'week' ? a.timeGoal.minutes : 0
            const n = goal
              ? sum(thisWeek.map((d) => user.log[d]?.[a.id]?.ms || 0)) / 60000
              : weekScore(user, a, today).done
            return (
              <p key={a.id}>
                {a.name}
                <span>
                  {Math.round(((n * 7) / thisWeek.length) * 10) / 10} מתוך{' '}
                  {goal || adjustedTarget(user, a, today)} {goal ? 'דקות' : 'ימים'}
                </span>
              </p>
            )
          })}
          {!goals.length && (
            <button className="text-btn" onClick={() => open({ kind: 'timeGoals' })}>
              בחירת יעד זמן שבועי
            </button>
          )}
        </section>
      )}
      <small>הדוח מבוסס על נתונים שנשמרו. מדידות חופפות נספרות בנפרד.</small>
    </div>
  )
}
