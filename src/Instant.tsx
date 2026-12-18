import { PlanLink } from './Plans'
import { useState } from 'react'
import { Plus, Check, Play, NotebookPen, Clock3, ListChecks, Tally5, ChevronLeft } from 'lucide-react'
import {
  addActions,
  addDays,
  timed,
  counted,
  repetitions,
  remaining,
  activeTimer,
  type Account,
  type Activity,
  type Entry,
} from '../model.ts'
import { Badge, Dialog, useLife, type Modal } from './common'
import { runTap } from './Shortcuts'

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
  const close = () => open(null)
  const a = user.activities.find((x) => x.id === id)
  const list = user.activities.filter(
    (x) =>
      !x.archived &&
      (action === 'play' || action === 'minutes' ? timed(x) : action === 'amount' ? counted(x) : true),
  )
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
    const reps = repetitions(e) + n
    if (!Number.isInteger(n) || n < 1 || n > (quantity ? 999999 : 1440))
      return warn('יש לבחור כמות חיובית בטווח המותר')
    const cmd = quantity
      ? { op: 'tick', reps, done: reps >= (a.goal || 1) }
      : user.prefs?.runs
        ? { op: 'measurement', ms: n * 60000 }
        : {
            op: 'entry',
            note: e.note,
            book: e.book,
            page: e.page,
            done: e.done,
            reps: repetitions(e),
            ms: e.ms + n * 60000,
          }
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
      close={close}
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
              {action === 'play' && activeTimer(user, item.id) ? <small>פעיל</small> : <ChevronLeft />}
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
                defaultValue={(user.prefs?.drafts ? localStorage.getItem(key) : null) ?? memo?.text ?? ''}
                onChange={(e) => {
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
    { user, today, open } = ctx
  const day = addDays(today, -1)
  const items = remaining(user, day)
  return (
    <Dialog title="השלמות מאתמול" close={() => open(null)}>
      <div className="menu">
        {items.map((a) => (
          <button
            key={a.id}
            onClick={() => {
              open(null)
              quickAction(ctx, a, day, counted(a) ? 'amount' : 'check')
            }}
          >
            <Badge item={a} />
            {a.name}
            {counted(a) ? <Plus /> : <Check />}
          </button>
        ))}
        {!items.length && <p>הכול הושלם</p>}
        <button
          className="text-btn"
          onClick={() => {
            ctx.go('track', 'day', day)
            open(null)
          }}
        >
          מעבר לאתמול <ChevronLeft />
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
        נשארו פעילויות מאתמול · להשלמה
      </button>
      <button aria-label="הסתרת השלמות" onClick={dismiss}>
        ×
      </button>
    </div>
  )
}
export function addTarget(user: Account, menu = false): Modal {
  const action = menu ? 'menu' : user.options?.primary || 'menu'
  return user.prefs?.fastAdd && action !== 'activity' ? { kind: 'instant', action } : { kind: 'activity' }
}
