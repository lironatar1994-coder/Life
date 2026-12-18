import { useState } from 'react'
import {
  Bell,
  ChartNoAxesCombined,
  Smile,
  CalendarRange,
  GripVertical,
  ArrowUp,
  ArrowDown,
  ArrowLeft,
  ListOrdered,
} from 'lucide-react'
import { Badge, Dialog, useLife } from './common'
import { weeklyTarget } from '../model.ts'

const features = {
  reminders: { icon: Bell, name: 'תזכורות אישיות', hint: 'שעה לכל פעילות והתראות לבחירה במכשיר' },
  review: { icon: ChartNoAxesCombined, name: 'סיכום שבועי חכם', hint: 'השוואה לשבוע הקודם במסך הסטטיסטיקה' },
  weekly: {
    icon: CalendarRange,
    name: 'יעדים שבועיים גמישים',
    hint: 'בחירת מספר ימי פעילות בלי לקבוע באילו ימים',
  },
  mood: { icon: Smile, name: 'מצב רוח ואנרגיה', hint: 'דירוג יומי בלחיצה על הסמל ליד הכותרת' },
  order: { icon: ListOrdered, name: 'סידור פעילויות', hint: 'גרירה או הזזה בחצים לפי סדר עדיפות' },
}
export function Extras() {
  const { user, open, act, busy, today } = useLife()
  const enabled = user.features ?? {}
  return (
    <Dialog title="תוספות אישיות" close={() => open(null)}>
      <div className="customize extras">
        {(Object.keys(features) as (keyof typeof features)[]).map((key) => {
          const { name, hint, icon: Icon } = features[key]
          return (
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
                  checked={!!enabled[key]}
                  aria-label={name}
                  onChange={(e) => act({ op: 'feature', key, enabled: e.target.checked })}
                />
              </label>
              {enabled[key] && key === 'reminders' && (
                <button className="text-btn" onClick={() => open({ kind: 'reminders' })}>
                  הגדרת תזכורות
                  <ArrowLeft size={15} />
                </button>
              )}
              {enabled[key] && key === 'review' && (
                <button className="text-btn" onClick={() => open({ kind: 'review', day: today })}>
                  הסיכום שלי
                  <ArrowLeft size={15} />
                </button>
              )}
              {enabled[key] && key === 'weekly' && (
                <button className="text-btn" onClick={() => open({ kind: 'weekly' })}>
                  בחירת יעדים
                  <ArrowLeft size={15} />
                </button>
              )}
              {enabled[key] && key === 'mood' && (
                <button className="text-btn" onClick={() => open({ kind: 'mood', day: today })}>
                  דירוג והיסטוריה
                  <ArrowLeft size={15} />
                </button>
              )}
              {enabled[key] && key === 'order' && (
                <button className="text-btn" onClick={() => open({ kind: 'order' })}>
                  שינוי הסדר
                  <ArrowLeft size={15} />
                </button>
              )}
            </section>
          )
        })}
      </div>
    </Dialog>
  )
}

export function WeeklyGoals() {
  const { user, today, act, busy, open } = useLife()
  const items = user.activities.filter((a) => !a.archived)
  return (
    <Dialog title="יעדים שבועיים" close={() => open({ kind: 'extras' })}>
      <form
        className="form"
        onSubmit={async (e) => {
          e.preventDefault()
          const fields = new FormData(e.currentTarget)
          const targets = items.map((a) => ({ id: a.id, target: Number(fields.get(a.id)) }))
          if (await act({ op: 'weekly', targets }, 'היעדים נשמרו')) open(null)
        }}
      >
        <p>יעד גמיש מחליף את הימים הקבועים החל מהשבוע. כל יום שבו הושלם היעד היומי נספר פעם אחת.</p>
        {items.map((a) => (
          <label className="goal-choice" key={a.id}>
            <Badge item={a} />
            <span>{a.name}</span>
            <select
              name={a.id}
              defaultValue={weeklyTarget(user, a, today)}
              aria-label={'יעד שבועי · ' + a.name}
            >
              <option value="0">לפי התכנון הרגיל</option>
              {Array.from({ length: 7 }, (_, i) => (
                <option key={i} value={i + 1}>
                  {['יום אחד', 'יומיים', ...['3', '4', '5', '6', '7'].map((n) => n + ' ימים')][i]} בשבוע
                </option>
              ))}
            </select>
          </label>
        ))}
        {items.length ? (
          <button className="primary" disabled={busy}>
            שמירת יעדים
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

export function Order() {
  const { user, open, act, busy } = useLife()
  const [items, setItems] = useState(() => user.activities.filter((a) => !a.archived))
  const [drag, setDrag] = useState<{ from: number; to: number } | null>(null)
  const back = () => open({ kind: 'extras' })
  function move(from: number, to: number) {
    if (from === to || to < 0 || to >= items.length) return
    const next = [...items]
    const [picked] = next.splice(from, 1)
    next.splice(to, 0, picked)
    setItems(next)
  }
  return (
    <Dialog title="סדר הפעילויות" close={back}>
      <div className="form">
        <p>אפשר לגרור את הידית או להזיז פעילות בחצים.</p>
        <div className="sort-list">
          {items.map((a, i) => (
            <div
              key={a.id}
              className={
                drag?.from === i ? 'picked' : drag?.to === i ? (i < drag.from ? 'before' : 'after') : ''
              }
            >
              <span
                className="handle"
                aria-hidden="true"
                onPointerDown={(e) => {
                  if (!e.isPrimary || e.button !== 0) return
                  e.currentTarget.setPointerCapture(e.pointerId)
                  setDrag({ from: i, to: i })
                }}
                onPointerMove={(e) => {
                  if (!e.currentTarget.hasPointerCapture(e.pointerId)) return
                  const list = e.currentTarget.closest('.sort-list')!
                  const bounds = list.getBoundingClientRect()
                  if (e.clientY < bounds.top + 16) list.scrollTop -= 14
                  if (e.clientY > bounds.bottom - 16) list.scrollTop += 14
                  const index = Array.from(list.children).findIndex(
                    (x) => e.clientY < x.getBoundingClientRect().bottom,
                  )
                  setDrag({ from: i, to: index < 0 ? items.length - 1 : index })
                }}
                onPointerCancel={() => setDrag(null)}
                onPointerUp={(e) => {
                  if (drag && e.currentTarget.hasPointerCapture(e.pointerId)) {
                    move(i, drag.to)
                    setDrag(null)
                  }
                }}
              >
                <GripVertical size={20} />
              </span>
              <Badge item={a} />
              <span className="sort-name">{a.name}</span>
              <button
                className="icon"
                disabled={!i}
                aria-label={'העלאה · ' + a.name}
                onClick={() => move(i, i - 1)}
              >
                <ArrowUp />
              </button>
              <button
                className="icon"
                disabled={i === items.length - 1}
                aria-label={'הורדה · ' + a.name}
                onClick={() => move(i, i + 1)}
              >
                <ArrowDown />
              </button>
            </div>
          ))}
        </div>
        {items.length ? (
          <button
            className="primary"
            disabled={busy}
            onClick={async () => {
              if (await act({ op: 'order', ids: items.map((a) => a.id) }, 'הסדר נשמר')) open(null)
            }}
          >
            שמירת הסדר
          </button>
        ) : (
          <button className="primary" onClick={() => open({ kind: 'activity' })}>
            הוספת פעילות
          </button>
        )}
      </div>
    </Dialog>
  )
}
