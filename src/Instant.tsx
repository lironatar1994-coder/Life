import { useContext, useState, type ReactNode } from 'react'
import { Plus, ChevronLeft } from 'lucide-react'
import { addDays, timed, counted, remaining, activeTimer, type Account, type Activity } from '../model.ts'
import { Badge, Dialog, InPlace, useLife, type Modal } from './common'
import { useLoose } from './keeping'
import { runTap } from './tap'
import { incrementCommand } from './achievementData'
import { useTheme } from './Appearance'
import { WinRow } from './Glow'
import { HorizonScene } from './HorizonScene'
import { dayWins } from './proud'

const titles = { check: 'סימון ביצוע', play: 'הפעלת סטופר', amount: 'הוספת כמות', note: 'הערה מהירה' }
export function draftKey(user: Account, day: string, id: string) {
  return 'life-draft-' + user.uid + '-' + day + '-' + id
}

export function AddButton({ className, children }: { className: string; children: ReactNode }) {
  const { open } = useLife()
  return (
    <button
      type="button"
      className={className}
      aria-label="הוספת פעילות"
      onClick={() => open({ kind: 'activity' })}
    >
      {children}
    </button>
  )
}

// A note, or one quick thing chosen from a list: what to mark, what to time, how much to add.
export function Instant({ modal }: { modal: Extract<Modal, { kind: 'instant' }> }) {
  const ctx = useLife()
  const { today, user, open, busy, stats } = ctx
  const { action } = modal
  const day = modal.day || today
  const a = user.activities.find((x) => x.id === modal.id)
  const close = () => open(null)
  if (action === 'note') return <Note memo={modal.memo} id={modal.id} day={day} />
  if (action === 'amount' && a) return <Amount a={a} day={day} />
  const list = user.activities.filter((x) => !x.archived && (action === 'play' ? timed(x) : true))
  return (
    <Dialog title={titles[action]} close={close}>
      <div className="menu">
        {list.map((item) => (
          <button
            key={item.id}
            disabled={busy}
            onClick={() => {
              close()
              if (action === 'play') ctx.play(item.id)
              else runTap(ctx, item, day, true)
            }}
          >
            <Badge item={item} />
            {item.name}
            {action === 'play' && activeTimer(user, item.id) ? (
              <small>פעיל</small>
            ) : action === 'check' && stats.entry(item.id, day).done ? (
              <small>הושלם</small>
            ) : (
              <ChevronLeft />
            )}
          </button>
        ))}
        {!list.length && (
          <button onClick={() => open({ kind: 'activity', tracking: action === 'play' ? 'timer' : 'check' })}>
            <Plus />
            הוספת פעילות מתאימה
          </button>
        )}
      </div>
    </Dialog>
  )
}
function Amount({ a, day }: { a: Activity; day: string }) {
  const { open, act, busy, stats } = useLife()
  const close = () => open(null)
  const [msg, warn] = useState('')
  const unit = a.unit || 'פעמים'
  async function increase(n: number) {
    if (!Number.isInteger(n) || n < 1 || n > 999999) return warn('יש לבחור כמות חיובית בטווח המותר')
    const cmd = incrementCommand(a, stats.entry(a.id, day), n, true)
    if (await act({ ...cmd, id: a.id, day }, a.name + ' · נוספו ' + n + ' ' + unit)) close()
  }
  return (
    <Dialog title={titles.amount} close={close}>
      <form
        className="form"
        onSubmit={(e) => {
          e.preventDefault()
          void increase(Number(new FormData(e.currentTarget).get('n')))
        }}
      >
        <div className="record-top">
          <Badge item={a} />
          <b>{a.name}</b>
        </div>
        <div className="quick-values">
          {[1, 2, 5].map((n) => (
            <button key={n} type="button" disabled={busy} onClick={() => increase(n)}>
              {n} {unit}
            </button>
          ))}
        </div>
        <label>
          כמות אחרת · {unit}
          <input type="number" name="n" inputMode="numeric" min="1" required max={999999} />
        </label>
        {msg && (
          <span className="error" role="alert">
            {msg}
          </span>
        )}
        <button className="primary" disabled={busy}>
          הוספה
        </button>
      </form>
    </Dialog>
  )
}

function Note({ memo: key = '', id = '', day }: { memo?: string; id?: string; day: string }) {
  const { user, open, act, busy } = useLife()
  const memo = user.notes?.find((x) => x.id === key)
  const a = user.activities.find((x) => x.id === id)
  const [deleting, arm] = useState(false)
  // In the page, a half-written note waits when its row is closed or the tab changes.
  const place = useContext(InPlace)
  const box = useLoose(user.uid + draftKey(user, day, 'quick-' + (id || key)), memo?.text ?? '', place)
  const close = () => {
    box.clear()
    open(null)
  }
  return (
    <Dialog title={titles.note} close={close}>
      <form
        className="form"
        onSubmit={async (event) => {
          event.preventDefault()
          const link = id || String(new FormData(event.currentTarget).get('link') || '')
          const body = { op: link ? 'jot' : 'memo', id: link || memo?.id, day, text: box.text }
          if (await act(body, 'ההערה נשמרה')) close()
        }}
      >
        {a && (
          <div className="record-top">
            <Badge item={a} />
            <b>{a.name}</b>
          </div>
        )}
        <label>
          {memo ? 'עריכת הערה' : 'הוספה להערות היום'}
          <textarea
            required
            name="text"
            rows={3}
            maxLength={4000}
            value={box.text}
            onChange={(e) => box.write(e.target.value)}
          />
        </label>
        {!a && !memo && (
          <select name="link" aria-label="שיוך הערה">
            <option value="">ליומן הכללי</option>
            {user.activities
              .filter((x) => !x.archived)
              .map((x) => (
                <option key={x.id} value={x.id}>
                  {x.name}
                </option>
              ))}
          </select>
        )}
        <button className="primary" disabled={busy}>
          שמירה
        </button>
        {memo && (
          <button
            type="button"
            className="text-btn center"
            disabled={busy}
            onClick={async () => {
              if (!deleting) return arm(true)
              if (await act({ op: 'memo', id: memo.id, remove: true }, 'ההערה הוסרה')) close()
            }}
          >
            {deleting ? 'אישור מחיקת ההערה' : 'מחיקת הערה'}
          </button>
        )}
      </form>
    </Dialog>
  )
}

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
                    if (counted(a)) open({ kind: 'instant', action: 'amount', id: a.id, day })
                    else runTap(ctx, a, day)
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
  return null
}
