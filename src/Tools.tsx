import { Pencil, Zap, Hourglass, Target, Lightbulb, ClipboardCheck, Compass } from 'lucide-react'
import { ListTodo, BookOpen, PanelRightClose } from 'lucide-react'
import { useRef, useState } from 'react'
import {
  ArrowLeft,
  ChevronDown,
  CircleCheck,
  Gauge,
  ListChecks,
  Minus,
  Plus,
  Settings2,
  Timer,
  Tally5,
  Trash2,
} from 'lucide-react'
import { counted, defaultLayout, repetitions, type Tool } from '../model.ts'
import { Choices, useDropdown } from './Dropdown'
import { ActivityPicker } from './ActivityPicker'
import { shortDate, Dialog, useLife } from './common'

export const tools = {
  mission: { label: 'משימה יומית', Icon: Target, description: 'משימה קטנה שמתאימה להתקדמות היום' },
  shortcuts: { label: 'קיצורים', Icon: Zap, description: 'עד שלוש פעולות לבחירה אישית במסך הבית' },
  timer: { label: 'סטופר', Icon: Timer, description: 'מדידת זמן לכל פעילות' },
  count: { label: 'מונה', Icon: Tally5, description: 'הוספה והפחתה של כוסות, עמודים או חזרות' },
  tasks: { label: 'משימות', Icon: ListChecks, description: 'רשימה קצרה של דברים לעשות פעם אחת' },
  pending: { label: 'מה נשאר', Icon: ListTodo, description: 'רק הפעילויות שעוד פתוחות להיום' },
  resume: { label: 'להמשיך', Icon: BookOpen, description: 'הספר, העמוד או פרטי האימון מהפעם האחרונה' },
  countdown: {
    label: 'טיימר',
    Icon: Hourglass,
    description: 'ספירה לאחור ופומודורו. לחיצה על הזמן משנה את האורך.',
  },
  targets: { label: 'יעדים', Icon: Target, description: 'התקדמות לעבר יעדי זמן יומיים ושבועיים' },
  recap: { label: 'סיכום יום', Icon: ClipboardCheck, description: 'מה הושלם היום, כמה זמן הושקע ומה נשאר' },
  suggest: { label: 'המלצה', Icon: Compass, description: 'מה כדאי לעשות היום לפי התכנון והיעדים' },
  insight: { label: 'תובנה', Icon: Lightbulb, description: 'מה אפשר ללמוד מהיומן ומהדירוגים האישיים' },
  none: {
    label: 'ללא כלי',
    Icon: PanelRightClose,
    description: 'הסתרת הכלי הראשי. מדידה תופיע רק בזמן פעילות.',
  },
  progress: { label: 'התקדמות', Icon: Gauge, description: 'כמה מהפעילויות של היום כבר הושלמו' },
}
const choices = Object.keys(tools) as Tool[]
type Close = { close: () => void }
export function ToolTitle({ tool }: { tool: Tool }) {
  const { user } = useLife()
  return (
    <h2>
      <ToolPicker tool={tool} />
      {user.timer?.start === null && <span className="sr-only">מושהה</span>}
    </h2>
  )
}

export function ToolPicker({ tool }: { tool?: Tool }) {
  const { user, busy, act, open } = useLife()
  const menu = useDropdown()
  const layout = user.layout ?? defaultLayout
  const { label, Icon } = tools[tool ?? layout.tool]
  const favorites = user.prefs?.favorites || []
  const list = [...favorites, ...choices.filter((id) => !favorites.includes(id))]
  const select = (id: Tool) => {
    menu.close()
    if (
      layout.tool === id &&
      (user.prefs?.classicView || (!user.prefs?.hideTool && (id !== 'timer' || user.prefs?.watchCard)))
    )
      return
    act(
      { op: 'layout', ...layout, tool: id, pickTool: true },
      user.timer ? 'הכלי יופיע בסיום המדידה' : undefined,
    )
  }
  return (
    <>
      <button
        type="button"
        className={tool ? (tool === 'mission' ? 'mission-title' : 'tool-title') : 'setting-line'}
        aria-label={tool ? 'החלפת כלי · ' + label : 'בחירת הכלי הראשי'}
        {...menu.trigger}
      >
        {tool ? (
          <>
            <Icon size={tool === 'mission' ? 18 : 20} />
            {label}
          </>
        ) : (
          'בחירת הכלי הראשי'
        )}
        <ChevronDown size={15} />
      </button>
      {menu.shown &&
        menu.panel(
          'בחירת כלי',
          <>
            <Choices
              searchLabel="חיפוש כלי"
              disabled={busy}
              items={list.map((id) => {
                const { label, Icon, description } = tools[id]
                return {
                  id,
                  name: label,
                  description,
                  selected: layout.tool === id,
                  icon: <Icon size={19} />,
                  meta: layout.tool !== id && favorites.includes(id) && 'מועדף',
                  pick: () => select(id),
                }
              })}
            />
            {user.timer && <small className="picker-info">עד סיום המדידה הסטופר יישאר גלוי.</small>}
            <button
              className="picker-footer"
              onClick={() => {
                menu.close()
                open({ kind: user.prefs?.legacyMenu ? 'layout' : 'studio' })
              }}
            >
              <Settings2 size={18} />
              התאמת המסך
            </button>
          </>,
          tool ? 'tool-popup compact-tools' : 'tool-popup',
        )}
    </>
  )
}

export function Customize({ close }: Close) {
  const { user, busy, act, open } = useLife()
  const layout = user.layout ?? defaultLayout
  const setLayout = (next: typeof layout, pickTool = false) => act({ op: 'layout', ...next, pickTool })
  const toggles = { summary: 'סיכום לכל פעילות', streak: 'רצף ביצועים', hebrew: 'תאריך עברי' }
  return (
    <Dialog title="התאמת המסך" close={close}>
      <div className="form customize layout-settings">
        <button className="text-btn" onClick={() => open({ kind: 'home' })}>
          <Settings2 size={16} />
          מסך הבית ומועדפים
        </button>
        <section>
          <h3>הכלי הראשי</h3>
          <div className="tool-choices">
            {choices.map((id) => {
              const { Icon, label } = tools[id]
              return (
                <button
                  type="button"
                  key={id}
                  disabled={busy}
                  aria-pressed={id === layout.tool}
                  onClick={() => setLayout({ ...layout, tool: id }, true)}
                >
                  <Icon size={22} />
                  {label}
                </button>
              )
            })}
          </div>
          <small>{user.timer ? 'עד סיום המדידה הסטופר יישאר גלוי.' : tools[layout.tool].description}</small>
        </section>
        <section>
          <h3>הגרף השבועי</h3>
          <div className="segments">
            {(['time', 'progress'] as const).map((key) => (
              <button
                type="button"
                key={key}
                disabled={busy}
                aria-pressed={layout.graph === key}
                onClick={() => setLayout({ ...layout, graph: key })}
              >
                {key === 'time' ? 'זמן פעילות' : 'אחוז השלמה'}
              </button>
            ))}
          </div>
        </section>
        <section>
          <h3>בטבלת המעקב</h3>
          {(Object.keys(toggles) as (keyof typeof toggles)[]).map((k) => (
            <label key={k} className="tick">
              <span>{toggles[k]}</span>
              <input
                disabled={busy}
                type="checkbox"
                checked={layout[k]}
                onChange={(e) => setLayout({ ...layout, [k]: e.target.checked })}
              />
            </label>
          ))}
          <small>רצף נספר רק בימים שתוכננו לפעילות. יום מנוחה לא קוטע אותו.</small>
        </section>
      </div>
    </Dialog>
  )
}

export function Counter() {
  const { user, stats, today, act, open, busy } = useLife()
  const items = user.activities.filter((a) => !a.archived && counted(a))
  const item = items.find((a) => a.id === user.counterId) ?? items[0]
  const n = item ? repetitions(stats.entry(item.id, today)) : 0
  const goal = item?.goal ?? 1
  const add = () => open({ kind: 'activity', tracking: 'count' })
  const change = (amount: number) =>
    act(
      { op: 'tick', id: item.id, day: today, reps: n + amount, done: n + amount >= goal },
      n + amount === goal ? 'הגעת ליעד של היום' : undefined,
    )
  return (
    <section className="stopwatch counter" aria-label="מונה">
      <div className="watch-top">
        <ToolTitle tool="count" />
        <ActivityPicker item={item} counter />
      </div>
      {item ? (
        <>
          <button
            className="digits counter-value"
            data-long={goal > 99 || n > 99}
            aria-label="עריכת כמות"
            onClick={() => open({ kind: 'entry', id: item.id, day: today })}
          >
            <span dir="ltr" key={n}>
              {n}
              <em> / {goal}</em>
            </span>
            <small>{item.unit || 'פעמים'}</small>
          </button>
          <div className="watch-buttons count-buttons">
            <button
              className="start"
              aria-label="הוספה למונה"
              disabled={busy || n >= 999999}
              onClick={() => change(1)}
            >
              <Plus size={18} />1
            </button>
            <button
              className="reset"
              aria-label="הפחתה מהמונה"
              disabled={busy || !n}
              onClick={() => change(-1)}
            >
              <Minus size={18} />
            </button>
          </div>
        </>
      ) : (
        <button className="new-counter" onClick={add}>
          מה נרצה לספור היום?
        </button>
      )}
    </section>
  )
}
export function Progress() {
  const { today, go, stats } = useLife()
  const { count, done } = stats.progress(today)
  const pct = count ? Math.round((done / count) * 100) : 0
  return (
    <section className="stopwatch progress-tool">
      <div className="watch-top">
        <ToolTitle tool="progress" />
        <span className="done-count">
          <CircleCheck size={16} />
          {done} מתוך {count}
        </span>
      </div>
      <div className="digits" dir="ltr">
        {pct}%
      </div>
      <div className="watch-buttons">
        <button className="start" onClick={() => go('track', 'day', today)}>
          למעקב היומי
          <ArrowLeft size={16} />
        </button>
      </div>
    </section>
  )
}
export function Tasks() {
  const { user, act, busy, open, today } = useLife()
  const editing = user.prefs?.taskEditing
  const [later, showLater] = useState(false)
  const deferred = (t: { postponed?: string }) => !!(editing && t.postponed && t.postponed > today)
  const queued = (user.tasks || []).filter(deferred)
  const show = !!queued.length && later
  const tasks = (user.tasks || []).filter((t) => deferred(t) === show)
  const hold = useRef(0)
  const clear = () => clearTimeout(hold.current)
  const held = useRef(false)
  const edit = (id: string) => {
    clear()
    held.current = true
    open({ kind: 'taskEdit', id })
  }
  const list = useRef<HTMLDivElement>(null)
  const [text, setText] = useState('')
  return (
    <section className="panel tasks-tool">
      <div className="watch-top">
        <ToolTitle tool="tasks" />
        {queued.length ? (
          <button className="text-btn" onClick={() => showLater(!show)}>
            {show ? 'להיום' : 'נדחו · ' + queued.length}
          </button>
        ) : (
          <span>
            {tasks.filter((t) => t.done).length} מתוך {tasks.length}
          </span>
        )}
      </div>
      <form
        onSubmit={async (e) => {
          e.preventDefault()
          if (text.trim() && (await act({ op: 'task', text }))) {
            showLater(false)
            setText('')
            list.current?.scrollTo(0, 0)
          }
        }}
      >
        <input
          maxLength={120}
          required
          value={text}
          disabled={busy}
          aria-label="משימה חדשה"
          placeholder="משימה חדשה…"
          onChange={(e) => setText(e.target.value)}
        />
        <button aria-label="הוספת משימה" disabled={busy || !text.trim()}>
          <Plus size={18} />
        </button>
      </form>
      <div ref={list} className="short-list">
        {!tasks.length && <small>כאן אפשר להוסיף משימות חד־פעמיות.</small>}
        {tasks.map((t) => (
          <div key={t.id}>
            <label
              className="tick"
              onPointerDown={(ev) => {
                held.current = false
                if (editing && ev.button === 0) {
                  clear()
                  hold.current = window.setTimeout(() => edit(t.id), 520)
                }
              }}
              onPointerUp={clear}
              onPointerCancel={clear}
              onPointerLeave={clear}
              onContextMenu={(ev) => {
                if (editing) {
                  ev.preventDefault()
                  edit(t.id)
                }
              }}
              onClick={(ev) => {
                if (held.current && ev.detail) ev.preventDefault()
              }}
            >
              <input
                type="checkbox"
                disabled={busy}
                checked={t.done}
                onChange={() => act({ op: 'task', id: t.id, done: !t.done })}
              />
              <span>
                {t.text}
                {show && t.postponed && <small> · {shortDate(t.postponed)}</small>}
              </span>
            </label>
            {editing && (
              <button className="icon" aria-label={'עריכת משימה · ' + t.text} onClick={() => edit(t.id)}>
                <Pencil />
              </button>
            )}
            <button
              className="icon"
              disabled={busy}
              aria-label={'מחיקת משימה · ' + t.text}
              onClick={() => act({ op: 'task', id: t.id, remove: true }, 'המשימה נמחקה')}
            >
              <Trash2 />
            </button>
          </div>
        ))}
      </div>
    </section>
  )
}
