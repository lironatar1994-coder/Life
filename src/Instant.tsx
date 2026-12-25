import { PlanLink } from './Plans'
import { Choices, useDropdown } from './Dropdown'
import { useContext, useState, useRef, useEffect, type ReactNode } from 'react'
import {
  Plus,
  Check,
  Play,
  NotebookPen,
  Clock3,
  ListChecks,
  Tally5,
  ChevronLeft,
  ChevronRight,
  Layers3,
} from 'lucide-react'
import {
  addActions,
  addDays,
  timed,
  counted,
  remaining,
  activeTimer,
  type Account,
  type AddAction,
  type Activity,
  type Entry,
} from '../model.ts'
import { Badge, Dialog, InPlace, useLife, type Modal } from './common'
import { useLoose } from './keeping'
import { runTap } from './Shortcuts'
import { incrementCommand } from './achievementData'
import { useTheme } from './Appearance'
import { WinRow } from './Glow'
import { HorizonScene } from './HorizonScene'
import { dayWins } from './proud'

export const addLabels = {
  check: 'סימון ביצוע',
  play: 'הפעלת סטופר',
  amount: 'הוספת כמות',
  note: 'הערה מהירה',
  minutes: 'הוספת זמן',
  task: 'משימה חדשה',
  activity: 'הוספת פעילות',
  menu: 'תפריט מהיר',
  none: 'ללא פעולה',
}
const symbols = {
  check: Check,
  play: Play,
  amount: Tally5,
  note: NotebookPen,
  minutes: Clock3,
  task: ListChecks,
  activity: Plus,
}
export function draftKey(user: Account, day: string, id: string) {
  return 'life-draft-' + user.uid + '-' + day + '-' + id
}
export function autofill(user: Account, id: string, day: string, e: Entry) {
  let book = e.book,
    page = e.page,
    note = e.note
  if (user.prefs?.autofill && !book && !page && !note) {
    const k = Object.keys(user.log)
      .filter((k) => k < day && user.log[k][id]?.book)
      .sort()
      .at(-1)
    if (k) {
      book = user.log[k][id].book
      const end = user.log[k][id].page?.match(/(\d{1,7})\s*$/)
      if (end) page = String(Number(end[1]) + 1)
    }
  }
  if (user.prefs?.drafts) {
    try {
      const draft = JSON.parse(localStorage.getItem(draftKey(user, day, id)) || 'null')
      if (draft && JSON.stringify(draft.base) === JSON.stringify([e.note, e.page, e.book]))
        return {
          book: draft.book ?? book,
          page: draft.page ?? page,
          note: draft.note ?? note,
          restored: true,
        }
    } catch {
      /* Keep the saved entry if a draft is unreadable. */
    }
  }
  return { book, page, note, restored: false }
}
export function commonDose(a: Activity) {
  const counts = new Map<number, number>()
  for (const n of a.doses || []) counts.set(n, (counts.get(n) || 0) + 1)
  return [...counts].filter(([, n]) => n >= 2).sort((a, b) => b[1] - a[1])[0]?.[0]
}
export function quickAction(ctx: ReturnType<typeof useLife>, a: Activity, day: string, action: string) {
  if (action === 'none') return
  if (action === 'check') return runTap(ctx, a, day, counted(a) ? 'add' : 'toggle')
  if (action === 'play' && timed(a) && day === ctx.today && !a.archived) return ctx.play(a.id)
  if (action === 'note' || (action === 'amount' && counted(a)) || (action === 'minutes' && timed(a)))
    return ctx.open({ kind: 'instant', action, id: a.id, day })
  ctx.open({ kind: 'entry', id: a.id, day })
}

function matchingActivities(user: Account, action: AddAction | 'menu') {
  return user.activities.filter(
    (a) =>
      !a.archived &&
      (action === 'play' || action === 'minutes' ? timed(a) : action === 'amount' ? counted(a) : true),
  )
}

type ListAction = 'check' | 'play' | 'amount' | 'minutes' | 'menu'
export function AddButton({
  className,
  children,
  journal = false,
}: {
  className: string
  children: ReactNode
  journal?: boolean
}) {
  const { user, open } = useLife()
  const menu = useDropdown()
  const [step, select] = useState<ListAction>('menu')
  const held = useRef(false)
  const timeout = useRef(0)
  const cancel = () => clearTimeout(timeout.current)
  useEffect(() => cancel, [])
  const primary = user.prefs?.fastAdd ? user.options?.primary || 'menu' : journal ? 'note' : 'activity'
  function launch(button: HTMLButtonElement, action: AddAction | 'menu') {
    if (action === 'activity') return open({ kind: 'activity' })
    if (action === 'task' || action === 'note') return open({ kind: 'instant', action })
    select(action)
    menu.show(button)
  }
  const hold = (button: HTMLButtonElement) => {
    cancel()
    if (held.current) return
    held.current = true
    launch(button, 'menu')
  }
  return (
    <>
      <button
        type="button"
        className={className}
        aria-label={addLabels[primary]}
        {...(user.prefs?.fastAdd || journal ? menu.link : {})}
        onClick={(e) => {
          e.preventDefault()
          if (!held.current || !e.detail) {
            if (menu.shown) menu.close()
            else launch(e.currentTarget, primary)
          }
          held.current = false
        }}
        onPointerDown={(e) => {
          held.current = false
          const button = e.currentTarget
          if ((user.prefs?.fastAdd || journal) && e.button === 0)
            timeout.current = window.setTimeout(() => hold(button), 500)
        }}
        onPointerUp={cancel}
        onPointerLeave={cancel}
        onPointerCancel={cancel}
        onContextMenu={(e) => {
          if (user.prefs?.fastAdd || journal) {
            e.preventDefault()
            hold(e.currentTarget)
          }
        }}
      >
        {children}
      </button>
      {menu.panel('הוספה מהירה', <QuickAdd initial={step} close={menu.close} />, 'add-popup')}
    </>
  )
}

function QuickAdd({ initial, close }: { initial: ListAction; close: () => void }) {
  const ctx = useLife()
  const { user, today, open, busy } = ctx
  const [action, choose] = useState(initial)
  const back = useRef<HTMLButtonElement>(null)
  const root = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const target = action === 'menu' ? root.current?.querySelector('button') : back.current
    target?.focus({ preventScroll: true })
  }, [action])
  if (action === 'menu')
    return (
      <>
        <div className="quick-actions" ref={root}>
          {(user.options?.add || addActions).map((id) => {
            const Icon = symbols[id]
            return (
              <button
                type="button"
                key={id}
                onClick={() => {
                  if (id === 'activity' || id === 'note' || id === 'task') {
                    close()
                    open(id === 'activity' ? { kind: 'activity' } : { kind: 'instant', action: id })
                  } else choose(id)
                }}
              >
                <Icon size={18} />
                {addLabels[id]}
                {id !== 'activity' && id !== 'note' && id !== 'task' && <ChevronLeft size={15} />}
              </button>
            )
          })}
        </div>
        <button
          type="button"
          className="picker-footer"
          onClick={() => {
            close()
            open({ kind: 'plans' })
          }}
        >
          <Layers3 size={18} />
          תבניות מעקב
        </button>
      </>
    )
  const list = matchingActivities(user, action)
  return (
    <>
      <button
        type="button"
        className="picker-back"
        aria-label="חזרה לתפריט מהיר"
        ref={back}
        onClick={() => choose('menu')}
      >
        <ChevronRight size={18} />
        {addLabels[action]}
      </button>
      {list.length ? (
        <Choices
          searchLabel="חיפוש פעילות"
          disabled={busy}
          items={list.map((a) => ({
            id: a.id,
            name: a.name,
            icon: <Badge item={a} />,
            meta: action === 'play' && activeTimer(user, a.id) && 'פעיל',
            pick: () => {
              close()
              quickAction(ctx, a, today, action)
            },
          }))}
        />
      ) : (
        <button
          type="button"
          className="picker-footer"
          onClick={() => {
            close()
            open({
              kind: 'activity',
              tracking: action === 'amount' ? 'count' : action === 'check' ? 'check' : 'timer',
            })
          }}
        >
          <Plus size={18} />
          הוספת פעילות מתאימה
        </button>
      )}
    </>
  )
}

export function Instant({ modal }: { modal: Extract<Modal, { kind: 'instant' }> }) {
  const ctx = useLife()
  const { today, user, open, act, busy, stats } = ctx
  const [action, choose] = useState(modal.action || 'menu')
  const [id, select] = useState(modal.id)
  const [deleting, arm] = useState(false)
  const memo = user.notes?.find((x) => x.id === modal.memo)
  const day = modal.day || today
  const key = draftKey(user, day, (action === 'task' ? 'task' : 'quick-') + (id || modal.memo || ''))
  const [msg, warn] = useState('')
  // In the page, a half-written note waits when its row is closed or the tab changes.
  const place = useContext(InPlace)
  const box = useLoose(
    user.uid + key,
    (user.prefs?.drafts ? localStorage.getItem(key) : null) ?? memo?.text ?? '',
    place,
  )
  const close = () => open(null)
  const a = user.activities.find((x) => x.id === id)
  const list = matchingActivities(user, action)
  function pick(item: Activity) {
    if (action === 'play' || action === 'check') {
      close()
      quickAction(ctx, item, day, action)
    } else select(item.id)
  }
  const quantity = action === 'amount'
  const popular = a && user.prefs?.typical && quantity ? commonDose(a) : undefined
  const amounts = quantity
    ? (user.prefs?.increments && user.options?.amounts) || [1, 2, 5]
    : (user.prefs?.increments && user.options?.times) || [5, 15, 30]
  async function increase(n: number) {
    if (!a || busy) return
    const e = stats.entry(a.id, day)
    if (!Number.isInteger(n) || n < 1 || n > (quantity ? 999999 : 1440))
      return warn('יש לבחור כמות חיובית בטווח המותר')
    const cmd = incrementCommand(a, e, n, quantity, user.prefs?.runs)
    if (
      await act(
        { ...cmd, id: a.id, day },
        a.name + ' · נוספו ' + n + ' ' + (quantity ? a.unit || 'פעמים' : 'דקות'),
      )
    )
      close()
  }
  const text = action === 'note' || action === 'task'
  const unit = quantity ? a?.unit || 'פעמים' : 'דקות'
  return (
    <Dialog
      key={action + (id || '')}
      title={action === 'menu' ? 'הוספה מהירה' : addLabels[action]}
      close={() => {
        box.clear()
        close()
      }}
    >
      {action === 'menu' && <PlanLink />}
      {action === 'menu' ? (
        <div className="instant-grid">
          {(user.options?.add || addActions).map((k) => {
            const Icon = symbols[k]
            return (
              <button key={k} onClick={() => (k === 'activity' ? open({ kind: 'activity' }) : choose(k))}>
                <Icon size={22} />
                {addLabels[k]}
              </button>
            )
          })}
        </div>
      ) : !a && action !== 'task' && action !== 'note' ? (
        <div className="menu">
          {list.map((item) => (
            <button key={item.id} onClick={() => pick(item)}>
              <Badge item={item} />
              {item.name}
              {action === 'play' && activeTimer(user, item.id) ? (
                <small>פעיל</small>
              ) : action === 'check' && user.log[day]?.[item.id]?.done ? (
                <small>הושלם</small>
              ) : (
                <ChevronLeft />
              )}
            </button>
          ))}
          {!list.length && (
            <button
              onClick={() =>
                open({
                  kind: 'activity',
                  tracking: quantity
                    ? 'count'
                    : action === 'play' || action === 'minutes'
                      ? 'timer'
                      : 'check',
                })
              }
            >
              <Plus />
              הוספת פעילות מתאימה
            </button>
          )}
        </div>
      ) : (
        <form
          className="form"
          data-draft={user.prefs?.drafts && text ? key : undefined}
          onSubmit={async (event) => {
            event.preventDefault()
            const f = new FormData(event.currentTarget)
            if (!text) return increase(Number(f.get('n')))
            const link = a?.id || String(f.get('link') || '')
            if (
              await act(
                {
                  op: action === 'task' ? 'task' : link ? 'jot' : 'memo',
                  id: link || modal.memo,
                  day,
                  text: f.get('text'),
                },
                action === 'task' ? 'המשימה נוספה' : 'ההערה נשמרה',
              )
            ) {
              localStorage.removeItem(key)
              box.clear()
              close()
            }
          }}
        >
          {a && (
            <div className="record-top">
              <Badge item={a} />
              <b>{a.name}</b>
            </div>
          )}
          {text ? (
            <label>
              {action === 'task' ? 'מה צריך לעשות?' : memo ? 'עריכת הערה' : 'הוספה להערות היום'}
              <textarea
                required
                name="text"
                rows={3}
                maxLength={action === 'task' ? 120 : 4000}
                value={box.text}
                onChange={(e) => {
                  box.write(e.target.value)
                  if (user.prefs?.drafts) localStorage.setItem(key, e.target.value)
                }}
              />
            </label>
          ) : (
            <>
              <div className="quick-values">
                {[...new Set([...(popular ? [popular] : []), ...amounts])].map((n) => (
                  <button key={n} type="button" disabled={busy} onClick={() => increase(n)}>
                    {n} {unit}
                    {n === popular && <small>כרגיל</small>}
                  </button>
                ))}
              </div>
              <label>
                כמות אחרת · {unit}
                <input
                  type="number"
                  name="n"
                  inputMode="numeric"
                  min="1"
                  required
                  max={quantity ? 999999 : 1440}
                />
              </label>
            </>
          )}
          {action === 'note' && !a && !modal.memo && (
            <select name="link" aria-label="שיוך הערה">
              <option value="">ליומן הכללי</option>
              {list.map((x) => (
                <option key={x.id} value={x.id}>
                  {x.name}
                </option>
              ))}
            </select>
          )}
          {msg && (
            <span className="error" role="alert">
              {msg}
            </span>
          )}
          <button className="primary" disabled={busy}>
            {text ? 'שמירה' : 'הוספה'}
          </button>
          {memo && (
            <button
              type="button"
              className="text-btn center"
              disabled={busy}
              onClick={async () => {
                if (!deleting) return arm(true)
                if (await act({ op: 'memo', id: memo.id, remove: true }, 'ההערה הוסרה')) {
                  localStorage.removeItem(key)
                  close()
                }
              }}
            >
              {deleting ? 'אישור מחיקת ההערה' : 'מחיקת הערה'}
            </button>
          )}
        </form>
      )}
    </Dialog>
  )
}
export const yesterdayKey = (user: Account, today: string) => 'life-yesterday-' + user.uid + '-' + today
export function Yesterday() {
  const ctx = useLife(),
    { user, today, open, stats } = ctx
  const { wallpaper } = useTheme()
  const day = addDays(today, -1)
  const items = remaining(user, day)
  const wins = dayWins(user, stats, day)
  const list = [...wins.done, ...wins.started]
  const all = !items.length && wins.count > 0
  return (
    <Dialog title={all ? 'אתמול עשיתי את הכול' : 'השלמות מאתמול'} close={() => open(null)}>
      <div className="nw-yesterday">
        {all && wallpaper !== 'none' && (
          <div className="nw-scene">
            <HorizonScene rate={1} lights={wins.count} studio />
          </div>
        )}
        {!!list.length && (
          <section>
            {!all && <h3>מה שכבר נרשם</h3>}
            <div>
              {list.map((win) => (
                <WinRow key={win.a.id} win={win} day={day} />
              ))}
            </div>
          </section>
        )}
        {!!items.length && (
          <section>
            <h3>{list.length ? 'אפשר להוסיף גם' : 'עשיתי אתמול משהו? אפשר להוסיף'}</h3>
            <div className="menu">
              {items.map((a) => (
                <button
                  key={a.id}
                  onClick={() => {
                    // The window stays open, so a few activities can be added one after the other.
                    if (counted(a)) open(null)
                    quickAction(ctx, a, day, counted(a) ? 'amount' : 'check')
                  }}
                >
                  <Badge item={a} />
                  <span>{a.name}</span>
                  <Plus aria-label="הוספה" />
                </button>
              ))}
            </div>
          </section>
        )}
        {!items.length && !list.length && <p className="nw-none">לא תוכננו פעילויות לאתמול</p>}
        <button
          className="text-btn center"
          onClick={() => {
            ctx.go('track', 'day', day)
            open(null)
          }}
        >
          מעבר לאתמול <ChevronLeft size={16} />
        </button>
      </div>
    </Dialog>
  )
}
export function YesterdayHint() {
  const { user, today, open } = useLife()
  const key = yesterdayKey(user, today)
  const [hidden, hide] = useState('')
  if (
    !user.prefs?.yesterday ||
    hidden === key ||
    localStorage.getItem(key) ||
    !remaining(user, addDays(today, -1)).length
  )
    return null
  function dismiss() {
    localStorage.setItem(key, '1')
    hide(key)
  }
  return (
    <div className="yesterday">
      <button
        onClick={() => {
          dismiss()
          open({ kind: 'yesterday' })
        }}
      >
        עשיתי אתמול עוד משהו? אפשר להוסיף
      </button>
      <button aria-label="הסתרת השלמות" onClick={dismiss}>
        ×
      </button>
    </div>
  )
}
