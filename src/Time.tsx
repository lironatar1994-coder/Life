import { PrefSwitch } from './Preferences'
import { useState } from 'react'
import { Clock3, Target, Check, Coffee } from 'lucide-react'
import { Badge, Dialog, LeaveButton, useLife } from './common'
import { flowOn, timed, clock, pad, sum, range, type Activity, type Stats } from '../model.ts'
export function TimeSettings() {
  const { user, open, busy, act } = useLife()
  const [duration, setDuration] = useState(String(user.countdown?.minutes || 25))
  const [pomo, setPomo] = useState(!!user.countdown?.pomodoro)
  const boundary = user.boundary || 0
  const [alert, setAlert] = useState(!!user.checkAfter)
  return (
    <Dialog title="זמן ומדידה" close={() => open(null)}>
      <form
        className="form customize"
        onSubmit={async (e) => {
          e.preventDefault()
          const fields = new FormData(e.currentTarget)
          const [h, m] = String(fields.get('end')).split(':').map(Number)
          if (
            await act(
              {
                op: 'timeSettings',
                boundary: h * 60 + m,
                checkAfter: alert ? Number(fields.get('guard')) : 0,
                minutes: Number(fields.get('duration')),
                breakMinutes: Number(fields.get('break') || user.countdown?.breakMinutes || 5),
                pomodoro: pomo,
              },
              'העדפות הזמן נשמרו',
            )
          )
            open(null)
        }}
      >
        <section>
          <LeaveButton type="button" onClick={() => open({ kind: 'timeGoals' })} className="text-btn">
            <Target size={18} />
            הגדרת יעדי זמן לפעילויות
          </LeaveButton>
          <small>אפשר לבחור דקות ליום או לשבוע לכל פעילות עם סטופר.</small>
        </section>
        <section>
          <details className="clock-controls">
            <summary>אפשרויות הסטופר והטיימר</summary>
            <PrefSwitch name="floatTimer" />
            <PrefSwitch name="timerEdit" />
            <PrefSwitch name="extendTimer" />
            <PrefSwitch name="highlightRun" />
            <PrefSwitch name="finishChoice" />
          </details>
        </section>
        <section>
          <label>
            שעת סיום היום
            <input
              type="time"
              name="end"
              required
              min="00:00"
              max="12:00"
              defaultValue={pad(Math.floor(boundary / 60)) + ':' + pad(boundary % 60)}
            />
          </label>
          <small>
            חצות עד 12 בצהריים. ב־03:00 למשל, פעילות ב־01:00 תשויך לאתמול. רשומות קודמות יישמרו בתאריך המקורי.
          </small>
        </section>
        <section>
          <label className="tick">
            זיהוי סטופר שנשכח
            <input type="checkbox" checked={alert} onChange={(e) => setAlert(e.target.checked)} />
          </label>
          {alert && (
            <label>
              להציע תיקון אחרי כמה דקות?
              <input
                type="number"
                required
                name="guard"
                min="1"
                max="1440"
                defaultValue={user.checkAfter || 240}
              />
            </label>
          )}
        </section>
        <section>
          <label>
            ספירה לאחור בדקות
            <input
              type="number"
              required
              name="duration"
              min="1"
              max="720"
              value={duration}
              onChange={(e) => setDuration(e.target.value)}
            />
          </label>
          <div
            className="minute-choices"
            data-dials={(flowOn(user.prefs) && !user.prefs?.plainChoices) || undefined}
          >
            {[5, 10, 15, 25, 30, 60].map((n) => (
              <button
                type="button"
                key={n}
                aria-label={n + ' דקות'}
                aria-pressed={duration === String(n)}
                onClick={() => setDuration(String(n))}
              >
                {flowOn(user.prefs) && !user.prefs?.plainChoices && (
                  <i style={{ background: 'conic-gradient(currentColor ' + n * 6 + 'deg,var(--line) 0)' }} />
                )}
                {n}
              </button>
            ))}
          </div>
          <label className="tick">
            מצב פומודורו
            <input type="checkbox" checked={pomo} onChange={(e) => setPomo(e.target.checked)} />
          </label>
          {pomo && (
            <label>
              הפסקה בדקות
              <input
                type="number"
                required
                name="break"
                min="1"
                max="90"
                defaultValue={user.countdown?.breakMinutes || 5}
              />
            </label>
          )}
          <small>להפעלה בוחרים ״טיימר״ בהתאמת המסך. זמן הפסקה אינו נספר ביומן.</small>
        </section>
        <button className="primary" disabled={busy}>
          שמירת הגדרות זמן
        </button>
      </form>
    </Dialog>
  )
}
export function TimeGoals() {
  const { user, open, act, busy } = useLife()
  const items = user.activities.filter((a) => !a.archived && timed(a))
  return (
    <Dialog title="יעדי זמן" close={() => open({ kind: 'timeSettings' })}>
      <form
        className="form"
        onSubmit={async (e) => {
          e.preventDefault()
          const f = new FormData(e.currentTarget)
          const goals = items.map((a) => ({
            id: a.id,
            minutes: Number(f.get(a.id)),
            period: f.get('period-' + a.id),
          }))
          if (await act({ op: 'timeGoals', goals }, 'יעדי הזמן נשמרו')) open(null)
        }}
      >
        <p>היעד בדקות, בנפרד מסימון הווי. שדה ריק מבטל יעד. ההתקדמות מוצגת בכלי ״יעדים״ ובפרטי הפעילות.</p>
        {items.map((a) => (
          <div key={a.id} className="time-goal-row">
            <Badge item={a} />
            <span>{a.name}</span>
            <input
              type="number"
              aria-label={'דקות · ' + a.name}
              min={0}
              max={10080}
              name={a.id}
              defaultValue={a.timeGoal?.minutes}
              placeholder="דקות"
            />
            <select
              name={'period-' + a.id}
              aria-label={'תקופה · ' + a.name}
              defaultValue={a.timeGoal?.period || 'day'}
            >
              <option value="day">ליום</option>
              <option value="week">לשבוע</option>
            </select>
          </div>
        ))}
        {items.length ? (
          <button className="primary" disabled={busy}>
            שמירת יעדי זמן
          </button>
        ) : (
          <button type="button" className="primary" onClick={() => open({ kind: 'activity' })}>
            הוספת פעילות עם סטופר
          </button>
        )}
      </form>
    </Dialog>
  )
}
export function timeScore(a: Activity, day: string, stats: Stats) {
  const g = a.timeGoal!
  const ms = sum(range(day, g.period).map((k) => stats.time(a.id, k)))
  const remaining = Math.max(0, Math.ceil(g.minutes - ms / 60000))
  return { ms, remaining, percent: Math.min(100, ms / (600 * g.minutes)) }
}
export function GoalProgress({ a, day }: { a: Activity; day: string }) {
  const { stats } = useLife()
  if (!a.timeGoal || !timed(a)) return null
  const { ms, percent } = timeScore(a, day, stats)
  return (
    <div className="goal-progress">
      <div>
        <Clock3 size={14} />
        {a.timeGoal.period === 'day' ? 'היום' : 'השבוע'} · {Math.floor(ms / 60000)} מתוך {a.timeGoal.minutes}{' '}
        דק׳ {percent === 100 && <Check size={14} />}
      </div>
      <i>
        <i style={{ width: percent + '%' }} />
      </i>
    </div>
  )
}
export function TimerPrompt({ close }: { close: () => void }) {
  const { user, act, elapsed, busy, open } = useLife()
  const t = user.timer
  const [duration, setDuration] = useState(clock(elapsed))
  const [error, setError] = useState('')
  if (!t) return null
  if (t.limit)
    return (
      <Dialog title={t.rest ? 'ההפסקה הסתיימה' : 'הזמן הסתיים'} close={close}>
        <div className="form">
          <p>
            {t.rest
              ? 'אפשר לחזור לסבב נוסף. זמן ההפסקה לא נספר ביומן.'
              : 'המדידה נעצרה בדיוק בזמן שנקבע · ' + clock(t.limit)}
          </p>
          {user.prefs?.extendTimer && (
            <button
              className="secondary"
              disabled={busy}
              onClick={async () => {
                if (await act({ op: 'extendTimer' })) close()
              }}
            >
              הוספת חמש דקות
            </button>
          )}
          {t.pomodoro && (
            <button
              className="primary"
              disabled={busy}
              onClick={async () => {
                if (await act({ op: 'nextRound' }, t.rest ? 'התחלנו סבב חדש' : 'הזמן נשמר, עכשיו הפסקה'))
                  close()
              }}
            >
              <Coffee size={17} />
              {t.rest ? 'לסבב הבא' : 'שמירה והפסקה של ' + user.countdown?.breakMinutes + ' דק׳'}
            </button>
          )}
          <button
            className={t.pomodoro ? 'secondary' : 'primary'}
            disabled={busy}
            onClick={async () => {
              if ((user.prefs?.finishChoice || user.prefs?.runNotes) && !t.rest) {
                close()
                open({ kind: 'finishTimer' })
                return
              }
              if (await act({ op: 'stop' }, t.rest ? 'ההפסקה הסתיימה' : 'הזמן נשמר ביומן')) close()
            }}
          >
            {t.rest ? 'סיום' : 'שמירה וסיום'}
          </button>
        </div>
      </Dialog>
    )
  return (
    <Dialog title="הסטופר עדיין פועל" close={close}>
      <form
        className="form"
        onSubmit={async (e) => {
          e.preventDefault()
          const [h, m, s] = duration.split(':').map(Number)
          const ms = ((h * 60 + m) * 60 + s) * 1000
          if (!/^\d+:[0-5]\d:[0-5]\d$/.test(duration) || ms <= 0 || ms > elapsed)
            return setError('יש להזין זמן חיובי עד משך המדידה בפועל')
          if (await act({ op: 'stop', ms }, 'משך הפעילות נשמר')) close()
        }}
      >
        <p>
          חלפו <bdi>{clock(elapsed)}</bdi> מתחילת המדידה של {user.activities.find((a) => a.id === t.id)?.name}
          . שכחת לעצור?
        </p>
        <label>
          משך לשמירה (שעות, דקות, שניות)
          <input dir="ltr" value={duration} onChange={(e) => setDuration(e.target.value)} />
        </label>
        {error && <p className="error">{error}</p>}
        <button className="primary" disabled={busy}>
          תיקון ושמירה
        </button>
        <button type="button" className="text-btn center" onClick={close}>
          להמשיך למדוד
        </button>
      </form>
    </Dialog>
  )
}
export function FinishTimer() {
  const [runNote, setRunNote] = useState('')
  const { user, elapsed, act, open, busy } = useLife()
  const [change, setChange] = useState(false)
  const [duration, setDuration] = useState(clock(elapsed))
  const [error, setError] = useState('')
  const close = () => open(null)
  const t = user.timer
  const a = user.activities.find((a) => a.id === t?.id)
  if (!t || !a)
    return (
      <Dialog title="סיום מדידה" close={close}>
        <p>המדידה כבר הסתיימה</p>
      </Dialog>
    )
  async function save(mode?: string) {
    const [h, m, s] = duration.split(':').map(Number)
    const ms = ((h * 60 + m) * 60 + s) * 1000
    if (change && mode !== 'done' && (!/^\d+:[0-5]\d:[0-5]\d$/.test(duration) || ms <= 0 || ms > elapsed))
      return setError('יש לבחור משך חיובי עד הזמן שנמדד')
    if (
      await act(
        { op: 'stop', mode, runNote, ms: change && mode !== 'done' ? ms : undefined },
        mode === 'done' ? 'הביצוע סומן ללא הוספת זמן' : 'המדידה נשמרה',
      )
    )
      close()
  }
  return (
    <Dialog title="סיום מדידה" close={close}>
      <div className="form timer-save">
        <div className="record-top">
          <Badge item={a} />
          <b>{a.name}</b>
          <bdi>{clock(elapsed)}</bdi>
        </div>
        {user.prefs?.runNotes && (
          <label>
            הערה למדידה
            <input
              placeholder="לא חובה"
              value={runNote}
              maxLength={500}
              onChange={(e) => setRunNote(e.target.value)}
            />
          </label>
        )}
        {user.prefs?.timerEdit && (
          <label>
            זמן לשמירה (שעות, דקות, שניות)
            <input
              aria-label="משך מתוקן"
              dir="ltr"
              value={change ? duration : clock(elapsed)}
              onChange={(e) => {
                setDuration(e.target.value)
                setChange(true)
              }}
            />
          </label>
        )}
        {error && (
          <span role="alert" className="error">
            {error}
          </span>
        )}
        {user.prefs?.finishChoice ? (
          <>
            <button className="primary" disabled={busy} onClick={() => save('both')}>
              שמירת זמן וסימון ביצוע
            </button>
            <button className="secondary" disabled={busy} onClick={() => save('time')}>
              שמירת זמן בלבד
            </button>
            <button className="text-btn center" disabled={busy} onClick={() => save('done')}>
              סימון ביצוע בלבד ללא שמירת הזמן
            </button>
          </>
        ) : (
          <button className="primary" disabled={busy} onClick={() => save()}>
            שמירה וסיום
          </button>
        )}
      </div>
    </Dialog>
  )
}
