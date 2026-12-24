import { useState } from 'react'
import { Check, Plus, Play, BookOpen, Settings2, CalendarClock } from 'lucide-react'
import {
  actionList,
  counted,
  timed,
  tapFor,
  repetitions,
  sessionLabel,
  addDays,
  defaultLayout,
  lastRecord,
  type Activity,
  type Tap,
} from '../model.ts'
import { Badge, Dialog, useLife } from './common'
import { ToolTitle } from './Tools'
import { PrefSwitch } from './Preferences'

const labels = { toggle: 'סימון וי', add: 'הוספת יחידה', start: 'סטופר', entry: 'פתיחת פרטים' }
const icons = { toggle: Check, add: Plus, start: Play, entry: BookOpen }
export function runTap(ctx: ReturnType<typeof useLife>, a: Activity, day: string, choice?: Tap) {
  const { user, today, open, play, stats, act, busy } = ctx
  if (busy || day > today) return
  const action = tapFor(a, choice)
  const entry = () => open({ kind: 'entry', id: a.id, day })
  const e = stats.entry(a.id, day)
  const n = repetitions(e),
    goal = a.goal || 1
  if (action === 'entry') return entry()
  if (action === 'start') {
    if (day !== today || a.archived) return entry()
    if (user.timer?.id === a.id && user.timer.limit) return entry()
    return play(a.id)
  }
  if (action === 'add') {
    if (a.repeatLimit ? n >= a.repeatLimit : n >= 999999 || (!choice && n >= goal)) return entry()
    return act(
      { op: 'tick', id: a.id, day, reps: n + 1, done: n + 1 >= goal },
      a.name + ' · ' + (a.repeatLimit ? sessionLabel(n + 1) : n + 1 + ' מתוך ' + goal),
    )
  }
  return act({ op: 'tick', id: a.id, day, done: !e.done }, e.done ? 'הסימון הוסר' : 'הושלם · ' + a.name)
}
function HoldChoice({ a }: { a: Activity }) {
  const { act, busy } = useLife()
  const [custom, setCustom] = useState(false)
  const [step, change] = useState(String(a.step || 2))
  return (
    <div className="hold-choice">
      <label className="choice-line">
        {a.name}
        <select
          aria-label={'לחיצה ארוכה · ' + a.name}
          disabled={busy}
          value={custom ? 'plus' : a.hold || 'quick'}
          onChange={(e) => {
            const hold = e.target.value
            setCustom(hold === 'plus')
            if (hold !== 'plus') act({ op: 'tap', id: a.id, hold })
          }}
        >
          <option value="quick">ברירת המחדל</option>
          <option value="entry">פרטי היום</option>
          <option value="note">עריכת הערה</option>
          {counted(a) && (
            <>
              <option value="plus">הוספת כמות קבועה</option>
              <option value="amount">בחירת כמות</option>
            </>
          )}
          {timed(a) && (
            <>
              <option value="start">הפעלה או השהיה</option>
              <option value="minutes">הוספת זמן</option>
            </>
          )}
          <option value="edit">עריכת הפעילות</option>
        </select>
      </label>
      {(custom || a.hold === 'plus') && (
        <form
          className="inline-edit"
          onSubmit={async (e) => {
            e.preventDefault()
            if (await act({ op: 'tap', id: a.id, hold: 'plus', step: Number(step) }, 'הכמות נשמרה'))
              setCustom(false)
          }}
        >
          <input
            name="step"
            min="1"
            max="999999"
            required
            type="number"
            inputMode="numeric"
            aria-label={'כמות קבועה · ' + a.name}
            value={step}
            onChange={(e) => change(e.target.value)}
          />
          <span>{a.unit || 'פעמים'}</span>
          <button className="text-btn" disabled={busy || (!custom && Number(step) === a.step)}>
            שמירת כמות
          </button>
        </form>
      )}
    </div>
  )
}
export function TapSettings() {
  const { user, open, act, busy } = useLife()
  const activities = user.activities.filter((a) => !a.archived)
  const list = (user.shortcuts || []).flatMap((row) => {
    const a = activities.find((x) => x.id === row.id)
    return a ? [{ id: row.id, action: tapFor(a, row.action) }] : []
  })
  const [pinned, setPinned] = useState(user.layout?.tool === 'shortcuts')
  const save = (items: typeof list) => act({ op: 'shortcuts', items })
  const setTool = async () => {
    if (
      await act(
        { op: 'layout', ...(user.layout || defaultLayout), tool: 'shortcuts' },
        'הקיצורים יופיעו במסך הבית',
      )
    )
      open(null)
  }
  return (
    <Dialog title="לחיצות וקיצורים" close={() => open(null)}>
      <div className="customize preference-form tap-config">
        <div className="segments">
          <button aria-pressed={!pinned} onClick={() => setPinned(false)}>
            בלחיצה בטבלה
          </button>
          <button aria-pressed={pinned} onClick={() => setPinned(true)}>
            קיצורים אישיים
          </button>
        </div>
        {pinned ? (
          <>
            <small>עד שלושה קיצורים לפי סדר הבחירה. אפשר לבחור להם פעולה שונה מהלחיצה בטבלה.</small>
            <div className="pin-options">
              {activities.map((a) => {
                const chosen = list.some((x) => x.id === a.id)
                return (
                  <button
                    disabled={busy || (!chosen && list.length === 3)}
                    key={a.id}
                    aria-pressed={chosen}
                    onClick={() =>
                      save(
                        chosen
                          ? list.filter((x) => x.id !== a.id)
                          : [
                              ...list,
                              {
                                id: a.id,
                                action:
                                  a.icon === 'read' ? 'entry' : a.icon === 'weight' ? 'start' : tapFor(a),
                              },
                            ].map((r) => ({
                              id: r.id,
                              action: tapFor(
                                activities.find((x) => x.id === r.id)!,
                                r.action as Tap,
                              ),
                            })),
                      )
                    }
                  >
                    <Badge item={a} />
                    <span>{a.name}</span>
                    {chosen && <Check size={15} />}
                  </button>
                )
              })}
            </div>
            {list.map((row, i) => {
              const a = activities.find((x) => x.id === row.id)!
              return (
                <label className="choice-line" key={a.id}>
                  {i + 1}. {a.name}
                  <select
                    disabled={busy}
                    aria-label={'קיצור · ' + a.name}
                    value={row.action}
                    onChange={(e) =>
                      save(list.map((x) => (x.id === a.id ? { ...x, action: e.target.value as Tap } : x)))
                    }
                  >
                    {actionList(a).map((action) => (
                      <option value={action} key={action}>
                        {labels[action]}
                      </option>
                    ))}
                  </select>
                </label>
              )
            })}
            <button className="primary" disabled={busy || !list.length} onClick={setTool}>
              הצגה במקום הכלי הראשי
            </button>
          </>
        ) : (
          <>
            <small>בחירת פעולה לכל משבצת. מדידה מתחילה רק בלחיצה על היום. בימים קודמים ייפתחו הפרטים.</small>
            <div>
              {activities.map((a) => (
                <div key={a.id} className="tap-row">
                  <Badge item={a} />
                  <span>{a.name}</span>
                  <select
                    aria-label={'לחיצה · ' + a.name}
                    value={tapFor(a)}
                    disabled={busy}
                    onChange={(e) => act({ op: 'tap', id: a.id, action: e.target.value })}
                  >
                    {actionList(a).map((action) => (
                      <option key={action} value={action}>
                        {labels[action]}
                      </option>
                    ))}
                  </select>
                </div>
              ))}
            </div>
            <details className="adv">
              <summary>פעולה שנייה בלחיצה ארוכה</summary>
              <small>בחירת פעולה לכל פעילות. לחיצה ארוכה על משבצת מפעילה אותה פעם אחת.</small>
              {activities.map((a) => (
                <HoldChoice a={a} key={a.id} />
              ))}
            </details>
            <details>
              <summary>מעקב מרחק בק״מ</summary>
              <small>הצגת שדה מרחק בפרטי הפעילות וסיכום בתקופה הנבחרת</small>
              {activities.map((a) => (
                <label key={a.id} className="tick">
                  {a.name}
                  <input
                    aria-label={'מרחק · ' + a.name}
                    type="checkbox"
                    checked={!!a.distance}
                    disabled={busy}
                    onChange={(e) => act({ op: 'tap', id: a.id, distance: e.target.checked })}
                  />
                </label>
              ))}
            </details>
            <section>
              <PrefSwitch name="hideActions" />
              <PrefSwitch name="taskEditing" />
              <small>לחיצה ארוכה על משימה או לחיצה על העיפרון תאפשר לערוך אותה ולבחור תאריך חדש.</small>
            </section>
          </>
        )}
        {!activities.length && (
          <button className="text-btn" onClick={() => open({ kind: 'activity' })}>
            הוספת פעילות ראשונה
          </button>
        )}
      </div>
    </Dialog>
  )
}
export function Shortcuts() {
  const ctx = useLife()
  const { user, today, open, stats, busy } = ctx
  const list = (user.shortcuts || []).filter((row) =>
    user.activities.some((a) => a.id === row.id && !a.archived),
  )
  const setup = () => open({ kind: 'taps' })
  return (
    <section className="panel tasks-tool pinned">
      <div className="watch-top">
        <ToolTitle tool="shortcuts" />
        <button aria-label="עריכת קיצורים" className="icon" onClick={setup}>
          <Settings2 />
        </button>
      </div>
      {!list.length ? (
        <button className="text-btn" onClick={setup}>
          <Plus size={17} />
          בחירת קיצורים
        </button>
      ) : (
        <div>
          {list.map((row) => {
            const a = user.activities.find((a) => a.id === row.id)!
            const action = tapFor(a, row.action),
              Icon = icons[action]
            const e = stats.entry(a.id, today)
            const last = action === 'entry' ? lastRecord(user, a.id, today, true)?.e : null
            const hint =
              action === 'add'
                ? repetitions(e) + ' ' + (a.unit || 'פעמים')
                : action === 'entry'
                  ? [last?.book, last?.page, last?.note].filter(Boolean).join(' · ') || 'המשך מהפעם האחרונה'
                  : action === 'start'
                    ? 'התחלת מדידה'
                    : e.done
                      ? 'בוצע היום'
                      : 'סימון וי'
            return (
              <button
                key={a.id}
                aria-label={a.name + ' · ' + labels[action]}
                disabled={busy}
                onClick={() => runTap(ctx, a, today, action)}
              >
                <Badge item={a} />
                <span>
                  {a.name}
                  <small>{hint}</small>
                </span>
                <Icon size={19} />
              </button>
            )
          })}
        </div>
      )}
    </section>
  )
}
export function TaskEdit({ id }: { id: string }) {
  const { user, today, busy, open, act } = useLife()
  const t = user.tasks?.find((x) => x.id === id)
  const [day, setDay] = useState(t?.postponed && t.postponed > today ? t.postponed : '')
  return (
    <Dialog title="עריכת משימה" close={() => open(null)}>
      {t ? (
        <form
          className="form"
          onSubmit={async (e) => {
            e.preventDefault()
            if (
              await act(
                { op: 'task', id, text: new FormData(e.currentTarget).get('text'), postponed: day },
                day ? 'המשימה נדחתה' : 'המשימה עודכנה',
              )
            )
              open(null)
          }}
        >
          <label>
            שם המשימה
            <input required maxLength={120} name="text" defaultValue={t.text} />
          </label>
          <label>
            להציג מתאריך
            <input type="date" value={day} min={today} onChange={(e) => setDay(e.target.value)} />
          </label>
          <div className="pair">
            <button type="button" data-edit className="text-btn" onClick={() => setDay(addDays(today, 1))}>
              <CalendarClock size={17} />
              דחייה למחר
            </button>
            <button type="button" data-edit className="text-btn" onClick={() => setDay('')}>
              הצגה היום
            </button>
          </div>
          <button className="primary" disabled={busy}>
            שמירת משימה
          </button>
        </form>
      ) : (
        <p>המשימה הוסרה.</p>
      )}
    </Dialog>
  )
}
