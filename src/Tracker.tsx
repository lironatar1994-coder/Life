import {
  CirclePlay,
  NotebookPen,
  StickyNote,
  Pause,
  Minus,
  Play,
  Plus,
  Tally5,
  Flame,
  CircleCheck,
  ChevronDown,
  Square,
  RotateCcw,
  ArrowLeft,
  Clock3,
  ListChecks,
  CirclePause,
  ChevronLeft,
  Star,
} from 'lucide-react'
import { PlanWorkshop, BoardLabel } from './Plans'
import { FirstStart } from './Starters'
import { ActivityPicker } from './ActivityPicker'
import { Mission } from './Journey'
import { enabled, activeBusy, lightDone } from './quests'
import { recentBook, nextPage } from './horizon'
import { tint, continuation, pagesRead, daysLabel, runFor } from './achievementData'
import { DayDots, DayPanel, WeekFoot, dayLevel } from './DayPanel'
import { Album } from './Album'
import { completions } from './proud'
import { TodayTool, recommendation } from './Today'
import { runTap, Shortcuts } from './Shortcuts'
import { useDropdown } from './Dropdown'
import { Quick, DailyTool } from './Daily'
import { EntryPlace, proudDay } from './TodayGlow'
import { Stamp } from './Glow'
import { FocusStar } from './Evening'
import { hourOf, milestone } from './proud'
import { Focus } from 'lucide-react'
import { quickAction } from './Instant'
import { createContext, useContext, Fragment, useState, useRef, useEffect, useMemo } from 'react'
import {
  blockOrders,
  flowOn,
  glowOn,
  horizonOn,
  lastRecord,
  type Tool,
  type BoardKey,
  type Difficulty,
  type Stats,
  type Account,
  defaultLayout,
  shift,
  remaining,
  resting,
  streakAt,
  timed,
  counted,
  repetitions,
  sessionLabel,
  allDays,
  addDays,
  dateOf,
  range,
  clock,
  available,
  weekScore,
  weeklyTarget,
  hasNote,
  weekdays,
  shortDays,
  sum,
  type Activity,
} from '../model.ts'
import { Counter, Tasks, Progress, ToolTitle } from './Tools'
import {
  Context,
  CheckStroke,
  Badge,
  fullDate,
  PeriodBar,
  shortDuration,
  shortDate,
  pictures,
  tinted,
  useLife,
} from './common'

export const InlineClock = createContext<(node: HTMLDivElement | null) => void>(() => {})
function inlineActive(user: Account, a: Activity, day: string, today: string) {
  const p = user.prefs
  return (
    horizonOn(p) &&
    !p?.externalClock &&
    !p?.hideActions &&
    !p?.bare &&
    !p?.dockWatch &&
    !p?.watchCard &&
    (user.layout?.tool !== 'countdown' || p?.rowCountdown) &&
    day === today &&
    user.timer?.id === a.id &&
    (!user.timer.limit || p?.rowCountdown) &&
    !user.timer.rest &&
    !user.others?.length
  )
}
export function Stopwatch({
  inline = false,
  compact = false,
  strip = false,
  expanded = false,
}: {
  inline?: boolean
  compact?: boolean
  strip?: boolean
  expanded?: boolean
}) {
  const { user, act, elapsed, play, open, busy, today: ctxToday } = useLife()
  const attach = useContext(InlineClock)
  const t = user.timer
  const item = user.activities.find((a) => a.id === user.selected)
  const countdown = t ? !!t.limit : user.layout?.tool === 'countdown'
  const limit = t?.limit ?? (user.countdown?.minutes || 25) * 60000
  const ended = !!t && countdown && elapsed >= limit
  const running = !!t && t.start !== null && !ended
  const ref = useRef<HTMLElement>(null)
  const [floating, float] = useState(false)
  const p = user.prefs
  const slim =
    !expanded &&
    !strip &&
    !compact &&
    (p?.watchSize === 'compact' || ((p?.watchSize === 'auto' || (!p?.watchSize && proudDay(p))) && !t))
  const dock = !expanded && !strip && !!p?.floatTimer && !!t && !p.dockWatch && !slim
  const swipe = useRef<[number, number] | null>(null)
  const swiped = useRef(0)
  const gestures = {
    onTouchStart: (ev: React.TouchEvent) => {
      const point = ev.touches[0]
      swipe.current =
        t && p?.switchSwipe && user.others?.length && ev.touches.length === 1
          ? [point.clientX, point.clientY]
          : null
    },
    onTouchCancel: () => {
      swipe.current = null
    },
    onTouchEnd: (ev: React.TouchEvent) => {
      const point = ev.changedTouches[0],
        start = swipe.current
      swipe.current = null
      if (!t || !start || !point || busy) return
      const dx = point.clientX - start[0]
      if (Math.abs(dx) < 55 || Math.abs(dx) < 2 * Math.abs(point.clientY - start[1])) return
      const list = user.activities.filter(
        (a) => a.id === t.id || user.others?.some((other) => other.id === a.id),
      )
      if (list.length < 2) return
      const next = (list.findIndex((a) => a.id === t.id) + (dx > 0 ? 1 : -1) + list.length) % list.length
      swiped.current = Date.now() + 380
      act({ op: 'foreground', id: list[next].id })
    },
    onClickCapture: (e: React.MouseEvent) => {
      if (e.detail && Date.now() < swiped.current) {
        e.stopPropagation()
        e.preventDefault()
      }
    },
  }
  useEffect(() => {
    if (!dock || !ref.current || !('IntersectionObserver' in window)) {
      float(false)
      return
    }
    const observer = new IntersectionObserver(([entry]) => float(!entry.isIntersecting), { threshold: 0 })
    observer.observe(ref.current)
    return () => observer.disconnect()
  }, [dock, compact, slim])
  const finish = () =>
    (user.prefs?.finishChoice || user.prefs?.runNotes) && !t?.rest
      ? open({ kind: 'finishTimer' })
      : act({ op: 'stop' }, t?.rest ? 'ההפסקה הסתיימה' : 'הזמן נשמר ביומן')
  const toggle = () => {
    if (!item) return open({ kind: 'activity', tracking: 'timer' })
    if (ended) return t.pomodoro ? act({ op: 'nextRound' }) : finish()
    if (countdown && !t) return act({ op: 'start', id: item.id, countdown: true })
    play(item.id)
  }
  const label = ended
    ? t.pomodoro
      ? t.rest
        ? 'סבב חדש'
        : 'הפסקה'
      : 'שמירה'
    : running
      ? 'השהיה'
      : t
        ? 'המשך'
        : countdown && user.countdown?.pomodoro
          ? 'פומודורו'
          : 'התחלה'
  if (compact && !t) return null
  const details = () => {
    if (t) open({ kind: 'watchInfo' })
    else if (countdown) open({ kind: 'timeSettings' })
    else if (item) open({ kind: p?.runs ? 'runs' : 'entry', day: ctxToday, id: item.id })
    else open({ kind: 'activity', tracking: 'timer' })
  }
  if (inline && t)
    return (
      <div className="hz-clock" ref={attach} role="group" aria-label="מדידה פעילה">
        <button aria-label={label} disabled={busy} onClick={toggle}>
          <span>
            {ended ? (
              <CheckStroke size={15} />
            ) : running ? (
              <Pause fill="currentColor" size={15} />
            ) : (
              <Play fill="currentColor" size={15} />
            )}
          </span>
        </button>
        {(!ended || t.pomodoro) && (
          <button className="hz-stop" aria-label="סיום ושמירה" disabled={busy} onClick={finish}>
            <span>
              <Square fill="currentColor" size={13} />
            </span>
          </button>
        )}
      </div>
    )
  if (strip && t) {
    const ms = countdown ? Math.max(0, Math.ceil((limit - elapsed) / 1000) * 1000) : elapsed
    return (
      <section className="kc-timer" aria-label="מדידה פעילה" {...gestures}>
        <button
          className="kc-open-clock"
          aria-label="פתיחת המדידה"
          onClick={() => open({ kind: 'fullWatch' })}
        >
          <strong>{t.rest ? 'הפסקה' : item?.name}</strong>
          {!!user.others?.length && <bdi>+{user.others.length}</bdi>}
          <bdi role="timer" dir="ltr">
            {ms >= 3600000 ? clock(ms) : clock(ms).slice(3)}
          </bdi>
        </button>
        <button className="kc-pause" aria-label={label} disabled={busy} onClick={toggle}>
          {ended ? (
            label
          ) : running ? (
            <Pause fill="currentColor" size={18} />
          ) : (
            <Play fill="currentColor" size={18} />
          )}
        </button>
        {(!ended || t.pomodoro) && (
          <button className="kc-stop" disabled={busy} aria-label="סיום ושמירה" onClick={finish}>
            סיום
          </button>
        )}
      </section>
    )
  }
  const short = (ms: number) => (proudDay(p) && ms < 3600000 ? clock(ms).slice(3) : clock(ms))
  if (slim)
    return (
      <section ref={ref} className="mini-clock" aria-label={countdown ? 'טיימר' : 'סטופר'} {...gestures}>
        <ActivityPicker item={item} slim />
        <button dir="ltr" className="mini-time" aria-label="פרטי המדידה" onClick={details}>
          <bdi role="timer">
            {short(countdown ? Math.max(0, Math.ceil((limit - elapsed) / 1000) * 1000) : elapsed)}
          </bdi>
        </button>
        <button className="mini-play" aria-label={label} onClick={toggle} disabled={busy}>
          {running ? <Pause size={16} fill="currentColor" /> : <Play size={16} fill="currentColor" />}
        </button>
        {t && (!ended || t.pomodoro) && (
          <button className="mini-stop" aria-label="סיום ושמירה" onClick={finish} disabled={busy}>
            <Square size={14} fill="currentColor" />
          </button>
        )}
      </section>
    )
  return (
    <>
      <section
        ref={ref}
        {...gestures}
        className={'stopwatch' + (compact ? ' compact' : '')}
        aria-label={countdown ? 'טיימר' : 'סטופר'}
      >
        <div className="watch-top">
          {!compact && <ToolTitle tool={countdown ? 'countdown' : 'timer'} />}
          {t?.limit && user.prefs?.extendTimer && !compact ? (
            <button
              aria-label="הוספת חמש דקות"
              className="five-more"
              dir="ltr"
              disabled={busy}
              onClick={() => act({ op: 'extendTimer' })}
            >
              +5
            </button>
          ) : null}
          <ActivityPicker item={item} />
        </div>
        <div className="digits" dir="ltr" role="timer" aria-label="זמן במדידה הנוכחית">
          {countdown && !t ? (
            <button
              className="edit-countdown"
              aria-label="הגדרת ספירה לאחור"
              onClick={() => open({ kind: 'timeSettings' })}
            >
              {clock(limit)}
            </button>
          ) : user.prefs?.timerEdit && t && !t.rest ? (
            <button
              className="edit-countdown"
              aria-label="תיקון מדידה"
              onClick={() => open({ kind: 'finishTimer' })}
            >
              {clock(countdown ? Math.max(0, Math.ceil((limit - elapsed) / 1000) * 1000) : elapsed)}
            </button>
          ) : p?.directRows || p?.watchSize === 'auto' || p?.phoneHome ? (
            <button className="edit-countdown" aria-label="פרטי המדידה" onClick={details}>
              {clock(countdown ? Math.max(0, Math.ceil((limit - elapsed) / 1000) * 1000) : elapsed)}
            </button>
          ) : (
            clock(countdown ? Math.max(0, Math.ceil((limit - elapsed) / 1000) * 1000) : elapsed)
          )}
        </div>
        <div className="watch-buttons">
          {t && !ended && (
            <button
              className="reset"
              title="ביטול המדידה"
              aria-label="ביטול המדידה"
              onClick={() => open({ kind: 'discard' })}
            >
              <RotateCcw size={17} />
            </button>
          )}
          <button className="start" onClick={toggle} disabled={busy} aria-label={label}>
            {running ? <Pause size={16} fill="currentColor" /> : <Play size={16} fill="currentColor" />}
            <span>{label}</span>
          </button>
          {t && (!ended || t.pomodoro) && (
            <button
              className="stop"
              disabled={busy}
              onClick={finish}
              aria-label="סיום ושמירה"
              title="סיום ושמירה"
            >
              <Square size={13} fill="currentColor" />
              <span>סיום</span>
            </button>
          )}
        </div>
      </section>
      {dock && floating && (
        <div className="floating-watch" aria-label="מדידה מוקטנת">
          <button onClick={() => ref.current?.scrollIntoView({ block: 'center' })}>
            <span>{t?.rest ? 'הפסקה' : item?.name}</span>
            <bdi>{clock(countdown ? Math.ceil((limit - elapsed) / 1000) * 1000 : elapsed)}</bdi>
          </button>
          <button disabled={busy} className="icon" aria-label={label + ' במדידה המוקטנת'} onClick={toggle}>
            {running ? <Pause /> : <Play />}
          </button>
          <button disabled={busy} className="icon" aria-label="סיום מדידה מוקטנת" onClick={finish}>
            <Square />
          </button>
        </div>
      )}
    </>
  )
}

export function Chart() {
  const { stats, today, go, user } = useLife()
  const completion = (user.layout ?? defaultLayout).graph === 'progress'
  const value = (k: string) => {
    if (!completion) return stats.total(k)
    const { done, count } = stats.progress(k)
    return count ? Math.round((done / count) * 100) : 0
  }
  const format = (k: string) => (completion ? value(k) + '%' : clock(value(k)))
  const days = allDays.map((i) => addDays(today, i - 6))
  const [point, setPoint] = useState('')
  const focus = point || today
  const max = completion ? 100 : Math.max(...days.map(value), 1)
  return (
    <section className="panel chart">
      <div className="chart-heading">
        <h2>
          {completion ? <CircleCheck size={19} /> : <Clock3 size={19} />}
          {focus === today ? (completion ? 'השלמה היום' : 'זמן פעילות היום') : shortDate(focus)}
        </h2>
        <button onClick={() => go('stats', 'day', today)} className="text-btn">
          פירוט
          <ArrowLeft size={16} />
        </button>
      </div>
      <b className="total-time" dir="ltr">
        {format(focus)}
      </b>
      <div
        className="bars"
        aria-label={completion ? 'השלמה בשבעת הימים האחרונים' : 'זמן פעילות בשבעת הימים האחרונים'}
        onMouseLeave={() => setPoint('')}
      >
        {days.map((k) => (
          <button
            key={k}
            className={'bar-col ' + (focus === k ? 'focus' : '')}
            aria-label={fullDate(k) + ' ' + format(k)}
            onFocus={() => setPoint(k)}
            onBlur={() => setPoint('')}
            onMouseEnter={() => setPoint(k)}
            onClick={() => go('stats', 'day', k)}
          >
            <span className="plot">
              <i style={{ height: (value(k) / max) * 100 + '%' }} />
            </span>
            <span>{today === k ? 'היום' : shortDays[dateOf(k).getDay()]}</span>
          </button>
        ))}
      </div>
    </section>
  )
}
function Toggle({ a, k, ink, simple = false }: { a: Activity; k: string; ink: boolean; simple?: boolean }) {
  const ctx = useLife()
  const { stats, today, open, user } = ctx
  const e = stats.entry(a.id, k)
  const press = useRef(0)
  const suppress = useRef(false)
  const start = useRef([0, 0])
  const cancel = () => clearTimeout(press.current)
  useEffect(() => cancel, [])
  const hold = a.hold && a.hold !== 'quick' ? a.hold : user.features?.quick ? 'quick' : null
  const menu = useDropdown()
  const quick = (button: HTMLButtonElement) => {
    cancel()
    if (suppress.current || ctx.busy || !hold) return
    suppress.current = true
    const id = a.id,
      day = k
    if (hold === 'plus' && counted(a)) {
      const reps = repetitions(e) + (a.step || 1)
      if (reps > 999999) return open({ kind: 'entry', id, day })
      return ctx.act(
        { op: 'tick', id, day, reps, done: reps >= (a.goal || 1) },
        a.name + ' · ' + reps + ' ' + (a.unit || 'פעמים'),
      )
    }
    if (hold === 'edit') return open({ kind: 'activity', id })
    if (hold === 'note') return open({ kind: 'editNote', id, day })
    if (hold === 'entry') return open({ kind: 'entry', id, day })
    if (hold === 'start') return runTap(ctx, a, k, 'start')
    if (hold === 'amount' || hold === 'minutes') return quickAction(ctx, a, k, hold)
    menu.show(button)
  }
  const rest = resting(user, a.id, k)
  const title = `${a.name}, ${fullDate(k)}`
  const future = k > today
  const goal = a.goal || 1
  const reps = e.reps ?? Number(e.done)
  const off = !available(user, a, k) && !reps && !e.done && !e.ms && !hasNote(e)
  return (
    <>
      <button
        {...(hold === 'quick' ? menu.link : {})}
        className={`${simple ? 'kc-check' : 'checkcell'}${e.done ? ' done' : ''}${off ? ' off' : ''}${!e.done && activeBusy(user, k) && lightDone(a, e) ? ' partial-hit' : ''}`}
        type="button"
        disabled={future}
        data-ink={(ink && e.done) || undefined}
        style={{ '--check-color': tint(a) } as React.CSSProperties}
        aria-pressed={e.done}
        aria-label={
          a.repeatLimit
            ? title + ' · ' + sessionLabel(reps)
            : counted(a)
              ? title + ' · ' + reps + ' מתוך ' + goal
              : title
        }
        title={
          title + (rest ? ' · מנוחה' : off ? ' · מחוץ לתכנון' : '') + (hold ? ' · לחיצה ארוכה לפעולות' : '')
        }
        onPointerDown={(ev) => {
          suppress.current = false
          if (hold && ev.button === 0 && !future) {
            cancel()
            start.current = [ev.clientX, ev.clientY]
            const button = ev.currentTarget
            press.current = window.setTimeout(() => quick(button), 520)
          }
        }}
        onPointerMove={(ev) => {
          if (Math.hypot(ev.clientX - start.current[0], ev.clientY - start.current[1]) > 9) cancel()
        }}
        onPointerLeave={cancel}
        onPointerUp={cancel}
        onPointerCancel={cancel}
        onContextMenu={(ev) => {
          if (hold && !future) {
            ev.preventDefault()
            quick(ev.currentTarget)
          }
        }}
        onClick={(ev) => {
          if (suppress.current && ev.detail) return ev.preventDefault()
          if (
            simple &&
            (user.prefs?.tapGoal || (e.done && horizonOn(user.prefs))) &&
            ctx.period === 'day' &&
            counted(a) &&
            !a.tap &&
            !ctx.busy
          ) {
            const previous = ctx.beforeGoal
            if (
              e.done &&
              (!previous ||
                previous.uid !== user.uid ||
                previous.revision !== user.revision ||
                previous.id !== a.id ||
                previous.day !== k ||
                reps > goal)
            )
              return open({ kind: 'entry', id: a.id, day: k })
            const value = e.done ? (previous?.n ?? 0) : goal
            return ctx.act(
              { op: 'tick', id: a.id, day: k, reps: value, done: value >= goal },
              e.done ? 'הסימון הוסר' : 'הושלם · ' + a.name,
            )
          }
          runTap(ctx, a, k)
        }}
      >
        {simple ? (
          future ? (
            <span className="kc-future">·</span>
          ) : off ? (
            <span className="kc-off">–</span>
          ) : e.done ? (
            <span className="kc-disk full">
              {a.repeatLimit && ctx.period === 'week' && reps > 1 ? (
                <span className="session-number">{reps}</span>
              ) : (
                <CheckStroke size={16} />
              )}
            </span>
          ) : counted(a) && reps > 0 ? (
            ctx.period === 'week' && (!flowOn(user.prefs) || user.prefs?.plainCalendar) ? (
              <bdi className="kc-fraction" dir="ltr">
                {goal > 99 ? (reps > 999 ? '…' : reps) : reps + '/' + goal}
              </bdi>
            ) : (
              <span
                className="kc-disk partial"
                style={{
                  ['--fill' as string]: Math.min(100, (reps / goal) * 100) + '%',
                  background: `conic-gradient(var(--partial-color,var(--brand)) ${Math.min(100, (reps / goal) * 100)}%,var(--line) 0)`,
                }}
              >
                <i />
                {user.prefs?.bars && (
                  <span className="amount-bar" style={{ width: (reps / goal) * 100 + '%' }} />
                )}
              </span>
            )
          ) : (
            <span className="kc-disk" />
          )
        ) : (
          <>
            <span className="box">
              {user.prefs?.bars && counted(a) && !future && (
                <i
                  aria-hidden
                  className="amount-bar"
                  style={{ width: Math.min(100, (100 * reps) / goal) + '%' }}
                />
              )}
              {a.repeatLimit && reps > 1 && !future ? (
                <span className="session-number">{reps}</span>
              ) : counted(a) && !future && (!off || reps > 0) ? (
                <b dir="ltr" key={reps} className={'quantity' + (goal >= 10 || reps >= 10 ? ' large' : '')}>
                  {reps > 999
                    ? e.done
                      ? '✓'
                      : '…'
                    : goal >= 10 || reps >= 10
                      ? reps
                      : e.done
                        ? '✓' + reps
                        : reps + '/' + goal}
                </b>
              ) : e.done ? (
                <CheckStroke size={17} />
              ) : off ? (
                '–'
              ) : null}
            </span>
            {hasNote(e) && <i className="note-dot" />}
          </>
        )}
      </button>
      {menu.shown && menu.panel('פעולות מהירות', <Quick a={a} day={k} close={menu.close} />, 'cell-popup')}
    </>
  )
}
function Actions({ a, k }: { a: Activity; k: string }) {
  const { open, stats, user, play, today, act } = useLife()
  const note = hasNote(stats.entry(a.id, k))
  const live = user.timer?.id === a.id && user.timer.start !== null
  const other = user.others?.find((x) => x.id === a.id)
  const label = other ? 'הצגת סטופר' : live ? 'השהיה' : user.timer?.id === a.id ? 'המשך מדידה' : 'הפעלת סטופר'
  const details = (note ? 'עריכת הערה' : 'הוספת הערה') + ' · ' + a.name
  return (
    <div className="row-actions">
      {timed(a) ? (
        <button
          className={'icon row-play' + (live || other ? ' active' : '')}
          aria-label={label + ' · ' + a.name}
          title={label + ' היום · ' + a.name}
          onClick={() => play(a.id)}
          disabled={!!a.archived || k !== today}
        >
          {live ? <CirclePause /> : <CirclePlay />}
        </button>
      ) : counted(a) && user.prefs?.directRows && k <= today && !a.archived ? (
        <button
          className="icon row-play"
          aria-label={'הוספת כמות · ' + a.name}
          onClick={() => open({ kind: 'instant', action: 'amount', id: a.id, day: k })}
        >
          <Tally5 />
        </button>
      ) : counted(a) && k === today && !a.archived && !user.timer ? (
        <button
          className="icon row-play"
          aria-label={'פתיחת מונה · ' + a.name}
          title="פתיחת מונה"
          onClick={() => act({ op: 'counter', id: a.id, show: true })}
        >
          <Tally5 />
        </button>
      ) : null}
      <button
        className={'icon row-note' + (note ? ' active' : '')}
        aria-label={details}
        title={details}
        disabled={k > today}
        onClick={() =>
          open(
            user.prefs?.directRows
              ? { kind: 'editNote', id: a.id, day: k }
              : { kind: 'entry', id: a.id, day: k },
          )
        }
      >
        {note ? <NotebookPen /> : <StickyNote />}
      </button>
    </div>
  )
}
function ActivityName({
  a,
  k,
  dayView,
  simple = false,
  summary,
  streak,
  expanded,
  toggle,
}: {
  a: Activity
  k: string
  dayView: boolean
  simple?: boolean
  expanded?: boolean
  toggle?: () => void
  summary: string
  streak: number | null
}) {
  const { open, stats, today, user, elapsed } = useLife()
  const horizon = simple && dayView && horizonOn(user.prefs)
  const active = horizon && inlineActive(user, a, k, today)
  const displayTime =
    active && user.timer?.limit ? Math.max(0, Math.ceil((user.timer.limit - elapsed) / 1000) * 1000) : elapsed
  const timer = useRef(0),
    held = useRef(false),
    pos = useRef([0, 0])
  const cancel = () => clearTimeout(timer.current)
  useEffect(() => cancel, [])
  const direct = user.prefs?.directRows && !a.archived
  function edit() {
    cancel()
    held.current = true
    open({ kind: 'activity', id: a.id })
  }
  const score = weeklyTarget(user, a, k) ? weekScore(user, a, k, today) : null
  const e = stats.entry(a.id, k)
  const pageLabel = (page?: string) =>
    page && simple ? 'עמ׳ ' + (/^\d+\s*[-–]\s*\d+$/.test(page) ? '\u2066' + page + '\u2069' : page) : page
  const previousBook = useMemo(() => {
    if (
      !simple ||
      !dayView ||
      user.prefs?.hideRowDetails ||
      k !== today ||
      e.book ||
      e.page ||
      e.note ||
      !['read', 'study'].includes(a.icon)
    )
      return ''
    const last = recentBook(user, a.id, k)
    if (!last) return ''
    if (horizon) {
      const page = nextPage(last.page)
      return [last.book, page ? 'מעמ׳ ' + page : pageLabel(last.page)].filter(Boolean).join(' · ')
    }
    return 'בפעם האחרונה · ' + [last.book, pageLabel(last.page)].filter(Boolean).join(' · ')
  }, [
    simple,
    dayView,
    user.log,
    a.id,
    a.icon,
    k,
    today,
    e.book,
    e.page,
    e.note,
    user.prefs?.hideRowDetails,
    horizon,
  ])
  const text =
    [
      e.km ? e.km + ' ק״מ' : '',
      e.book,
      simple && dayView && flowOn(user.prefs) && user.prefs?.journalSteps && pagesRead(e.page)
        ? pagesRead(e.page) === 1
          ? 'עמוד אחד'
          : pagesRead(e.page) + ' עמודים'
        : pageLabel(e.page),
      simple && (e.book || e.page) && !user.prefs?.bookNotes ? '' : e.note,
    ]
      .filter(Boolean)
      .join(' · ') || previousBook
  const context = useMemo(() => {
    if (
      !horizon ||
      k !== today ||
      e.done ||
      !timed(a) ||
      user.prefs?.hideRowDetails ||
      user.prefs?.fewNumbers
    )
      return ''
    if (a.timeGoal)
      return 'יעד ' + a.timeGoal.minutes + ' דק׳ ' + (a.timeGoal.period === 'day' ? 'ביום' : 'בשבוע')
    if (text) return ''
    const prev = lastRecord(user, a.id, addDays(today, -1))
    return prev?.e.ms ? shortDuration(prev.e.ms) + ' בפעם האחרונה' : ''
  }, [horizon, k, today, e.done, a, user.log, user.prefs?.hideRowDetails, text])
  const line = a.repeatLimit
    ? [
        !simple || user.prefs?.hideActions || user.prefs?.bare ? sessionLabel(repetitions(e)) : '',
        simple && user.layout?.summary !== false && e.ms && !user.prefs?.timeDetails
          ? shortDuration(e.ms)
          : '',
        user.prefs?.hideRowDetails ? '' : text || (!e.done ? 'פעם אחת מספיקה' : ''),
      ]
        .filter(Boolean)
        .join(' · ')
    : simple
      ? counted(a)
        ? repetitions(e) + ' מתוך ' + (a.goal || 1) + ' ' + (a.unit || 'פעמים')
        : user.prefs?.hideRowDetails
          ? ''
          : [text, context].filter(Boolean).join(' · ')
      : text
  // How many days it was done in the week on screen.
  const weekDays =
    simple && !dayView && glowOn(user.prefs) && !score
      ? range(k, 'week').filter((d) => stats.entry(a.id, d).done).length
      : 0
  const round = useMemo(
    () => (toggle && e.done ? milestone(user, a.id, k) : 0),
    [!!toggle, e.done, user.log, a.id, k],
  )
  const total = toggle && e.done && !a.repeatLimit ? stats.time(a.id, k) : 0
  const spent = total >= 60000 && user.layout?.summary !== false ? shortDuration(total) : ''
  // A finished row says when it was done: a small, true detail of the day.
  const shownLine =
    toggle && e.done && user.prefs?.fewNumbers
      ? [e.book, e.note].filter(Boolean).join(' · ')
      : toggle && e.done
        ? [e.at ? 'ב־' + hourOf(e.at) : '', spent, line].filter(Boolean).join(' · ')
        : line
  const inline =
    !simple && direct && summary && (timed(a) || counted(a)) && !dayView && !score && !user.prefs?.bare
  return (
    <div className={simple ? 'kc-text' : inline ? 'activity-wrap has-value' : 'activity-wrap'}>
      <button
        className={simple ? 'kc-name' : 'activity'}
        aria-expanded={expanded}
        onPointerDown={(ev) => {
          held.current = false
          cancel()
          pos.current = [ev.clientX, ev.clientY]
          if (direct && ev.button === 0) timer.current = window.setTimeout(edit, 500)
        }}
        onPointerMove={(ev) => {
          if (Math.hypot(ev.clientX - pos.current[0], ev.clientY - pos.current[1]) > 9) cancel()
        }}
        onPointerCancel={cancel}
        onPointerUp={cancel}
        onPointerLeave={cancel}
        onContextMenu={(ev) => {
          if (direct) {
            ev.preventDefault()
            if (!held.current) edit()
          }
        }}
        disabled={k > today}
        title={'פרטי הפעילות · ' + a.name}
        onClick={(event) => {
          if (!held.current || !event.detail) {
            if (
              !active &&
              simple &&
              dayView &&
              k === today &&
              flowOn(user.prefs) &&
              user.prefs?.journalSteps &&
              !a.archived &&
              continuation(e, e, true)
            )
              return open({ kind: 'continueReading', id: a.id, day: k })
            if (toggle && !active) return toggle()
            open(active ? { kind: 'fullWatch' } : { kind: 'entry', id: a.id, day: k })
          }
        }}
      >
        {(!simple || user.prefs?.showActivityIcons) && <Badge item={a} />}
        <span className={simple ? 'kc-label' : 'activity-text'}>
          <strong>
            {a.name}
            {round > 0 && !user.prefs?.fewNumbers && <Stamp n={round} />}
            {toggle && user.focus?.[k] === a.id && <FocusStar />}
          </strong>
          {score && !active && (
            <small className="flex-goal" title="ימי פעילות השבוע">
              <bdi dir="ltr">
                {score.done}/{score.target}
              </bdi>{' '}
              השבוע
            </small>
          )}
          {weekDays > 0 && (
            <small className="week-count" {...tinted(a)}>
              {daysLabel(weekDays)}
            </small>
          )}
          {active ? (
            <small className="hz-time">
              <bdi dir="ltr" role="timer">
                {displayTime >= 3600000 ? clock(displayTime) : clock(displayTime).slice(3)}
              </bdi>
              {a.timeGoal && !user.prefs?.hideRowDetails && ' · יעד ' + a.timeGoal.minutes + ' דק׳'}
            </small>
          ) : (
            (!score || simple) && dayView && shownLine && <small>{shownLine}</small>
          )}
          {simple ? (
            streak !== null && (
              <small className="streak">
                <Flame size={12} />
                {streak}
              </small>
            )
          ) : (
            <small className="mobile-time">
              {!inline && !score && !dayView && summary && <bdi>{summary}</bdi>}
              {streak !== null && (
                <span className="streak" title="רצף">
                  <Flame size={12} />
                  {streak}
                </span>
              )}
            </small>
          )}
        </span>
      </button>
      {inline && (
        <button
          className="inline-value"
          disabled={k > today}
          aria-label={(timed(a) ? 'זמן' : 'כמות') + ' · ' + a.name}
          onClick={() =>
            open(
              k !== today
                ? { kind: 'history', id: a.id }
                : counted(a) && !timed(a)
                  ? { kind: 'instant', action: 'amount', id: a.id, day: k }
                  : user.prefs?.runs && timed(a)
                    ? { kind: 'runs', id: a.id, day: k }
                    : { kind: 'entry', id: a.id, day: k },
            )
          }
        >
          <bdi>{summary}</bdi>
        </button>
      )}
    </div>
  )
}
function DailyAction({ a, day, primary }: { a: Activity; day: string; primary: boolean }) {
  const ctx = useLife()
  const { stats, play, user, open, busy, today } = ctx
  const e = stats.entry(a.id, day)
  const time = stats.time(a.id, day)
  const active = user.timer?.id === a.id
  const running = active && user.timer?.start !== null
  const parallel = user.others?.some((t) => t.id === a.id)
  const showTime = () => open({ kind: user.prefs?.runs ? 'runs' : 'entry', id: a.id, day })
  const timer = timed(a) && !a.archived && day === today && (!e.done || active || parallel)
  const again =
    timed(a) && day === today && !a.archived && !user.prefs?.timeDetails && e.done && !active && !parallel
  const count = counted(a) && !e.done
  const countdown =
    !active &&
    !parallel &&
    !user.others?.length &&
    user.layout?.tool === 'countdown' &&
    user.prefs?.rowCountdown &&
    horizonOn(user.prefs)
  const begin = () => play(a.id, countdown)
  if (inlineActive(user, a, day, today)) return <Stopwatch inline />
  if (primary && !count && !timer && !a.repeatLimit)
    return (
      <button
        className="hz-suggest-check"
        disabled={busy}
        onClick={() => runTap(ctx, a, day, 'toggle')}
        aria-label={'סימון · ' + a.name}
      >
        סימון
      </button>
    )
  const resume = primary && (time > 0 || (['read', 'study'].includes(a.icon) && recentBook(user, a.id, day)))
  const n = repetitions(e)
  return (
    <div className="kc-buttons">
      {a.repeatLimit && (
        <div className="session-counter" dir="ltr" role="group" aria-label={'ביצועים · ' + a.name}>
          <button
            aria-label={'הפחתת ביצוע · ' + a.name}
            disabled={busy || day > today || !n || !!a.archived}
            onClick={() => {
              ctx.act(
                { op: 'tick', id: a.id, day, reps: n - 1, done: n > 1 },
                a.name + ' · ' + sessionLabel(n - 1),
              )
            }}
          >
            <Minus size={16} />
          </button>
          <b aria-live="polite">{n}</b>
          <button
            aria-label={'הוספת ביצוע · ' + a.name}
            disabled={busy || day > today || n >= a.repeatLimit || !!a.archived}
            onClick={() => runTap(ctx, a, day, 'add')}
          >
            <Plus size={17} />
          </button>
        </div>
      )}
      {count && (
        <button
          disabled={busy || day > today}
          className={primary && !timer ? 'kc-action hz-next' : 'kc-action'}
          aria-label={'הוספה · ' + a.name}
          onClick={() => runTap(ctx, a, day, 'add')}
        >
          <span>
            <Plus size={15} />
            {a.unit === 'כוסות' ? 'כוס' : '1'}
          </span>
        </button>
      )}
      {again ? (
        <button
          className="kc-minutes kc-again"
          disabled={busy}
          aria-label={'מדידה נוספת · ' + a.name}
          onClick={begin}
        >
          {!a.repeatLimit && time > 0 && !user.prefs?.fewNumbers && user.layout?.summary !== false && (
            <bdi>{shortDuration(time)}</bdi>
          )}
          <Play size={15} fill="currentColor" />
        </button>
      ) : timer ? (
        <button
          disabled={busy}
          className={primary && !a.repeatLimit ? 'kc-action kc-play hz-next' : 'kc-action kc-play'}
          aria-label={
            (parallel
              ? 'הצגת סטופר'
              : running
                ? 'השהיה'
                : active
                  ? 'המשך מדידה'
                  : countdown
                    ? 'הפעלת טיימר'
                    : 'הפעלת סטופר') +
            ' · ' +
            a.name
          }
          onClick={() => (active && user.timer?.limit ? open({ kind: 'fullWatch' }) : begin())}
        >
          <span>
            {running ? <Pause fill="currentColor" size={15} /> : <Play fill="currentColor" size={14} />}
            {countdown && !primary && !a.repeatLimit && <bdi>{user.countdown?.minutes || 25}:00</bdi>}
            {primary && !a.repeatLimit && (resume ? 'להמשיך' : 'התחלה')}
          </span>
        </button>
      ) : time > 0 && !count && !user.prefs?.fewNumbers && user.layout?.summary !== false ? (
        <button className="kc-minutes" onClick={showTime} aria-label={'זמן · ' + a.name}>
          <bdi>{shortDuration(time)}</bdi>
        </button>
      ) : null}
    </div>
  )
}
function TilePicture({ a }: { a: Activity }) {
  const Icon = pictures[a.icon]
  return (
    <span className="tile-picture" aria-hidden="true">
      <Icon strokeWidth={1.7} />
    </span>
  )
}
export function Grid(props: { simple?: boolean; pendingOnly?: boolean } = {}) {
  const ctx = useLife()
  const [expanded, expand] = useState('')
  const day = ctx.anchor
  const proud = !!props.simple && ctx.period === 'day' && proudDay(ctx.user.prefs)
  if (!proud) return <Rows {...props} />
  // Whatever asks for a row's details, they open under that row instead of in a window.
  const open = (next: Parameters<typeof ctx.open>[0]) =>
    next?.kind === 'entry' && next.day === day ? expand(next.id) : ctx.open(next)
  return (
    <Context.Provider value={{ ...ctx, open }}>
      <Rows {...props} proud expanded={expanded} expand={expand} leave={ctx.open} />
    </Context.Provider>
  )
}
function Rows({
  simple = false,
  pendingOnly,
  proud = false,
  expanded = '',
  expand = () => {},
  leave,
}: {
  simple?: boolean
  pendingOnly?: boolean
  proud?: boolean
  expanded?: string
  expand?: (id: string) => void
  leave?: ReturnType<typeof useLife>['open']
}) {
  const ctx = useLife()
  const { user, stats, today, anchor, period, setDate, open, go } = ctx
  const p = user.prefs || {}
  const layout = p.bare ? { ...user.layout, summary: false, streak: false } : (user.layout ?? defaultLayout)
  const [collapsed, fold] = useState<string[]>([])
  const [allSlots, showSlots] = useState(false)
  const startSwipe = useRef<[number, number] | null>(null)
  const preventTap = useRef(0)
  const [snapshot] = useState(
    () => new Set(user.activities.filter((a) => stats.entry(a.id, today).done).map((a) => a.id)),
  )
  const week = period === 'week'
  const days = range(anchor, period)
  const k = days.includes(today) ? today : days.at(-1)! < today ? days.at(-1)! : days[0]
  const weeklyTotal = week && k !== today
  const duration = (id: string) => (weeklyTotal ? sum(days.map((d) => stats.time(id, d))) : stats.time(id, k))
  const [showAll, show] = useState(false)
  const focus = pendingOnly === undefined && user.features?.focus && k === today
  const hasActive = user.activities.some((a) => !a.archived)
  useEffect(() => show(false), [user.features?.focus, today])
  // Keep a newly completed row in the filtered list just long enough to see the
  // stroke. Exclude older marks when switching views or returning to this board.
  const [onOpen] = useState(ctx.marks)
  const recent = ctx.marks.filter((mark) => !onOpen.includes(mark))
  const ink = (a: Activity, day: string) => recent.some((mark) => mark.key === day + ':' + a.id)
  const pendingRows = pendingOnly || (focus && !showAll) ? new Set(remaining(user, k)) : null
  const scheduledRows = pendingRows
    ? user.activities.filter(
        (a) => pendingRows.has(a) || (!a.archived && ink(a, k) && stats.entry(a.id, k).done),
      )
    : user.activities.filter((a) =>
        days.some(
          (d) =>
            (!a.archived && week && !a.once) ||
            available(user, a, d) ||
            !!user.log[d]?.[a.id] ||
            (user.timer?.id === a.id && d === today),
        ),
      )
  const hour = new Date().getHours()
  const slot = hour >= 5 && hour < 12 ? 'morning' : hour >= 12 && hour < 18 ? 'noon' : 'night'
  const bySlot = p.dayParts && k === today && scheduledRows.some((a) => a.slot && a.slot !== 'all')
  const activities = scheduledRows.filter(
    (a) =>
      !bySlot ||
      allSlots ||
      !a.slot ||
      a.slot === 'all' ||
      a.slot === slot ||
      user.timer?.id === a.id ||
      user.others?.some((x) => x.id === a.id),
  )
  const folders = !!p.groups && activities.some((a) => a.folder)
  const divider = (a: Activity) =>
    p.pinRows && a.pinned ? 'נעוצות' : folders ? a.folder || 'ללא תיקייה' : ''
  const titles = [...new Set(activities.map(divider))]
  const done = (a: Activity) =>
    Number(
      p.sortDone &&
        k === today &&
        (p.delayDone ? snapshot.has(a.id) : !ink(a, k) && stats.entry(a.id, k).done),
    )
  activities.sort(
    (a, b) =>
      (Number(!!b.pinned) - Number(!!a.pinned)) * Number(!!p.pinRows) ||
      titles.indexOf(divider(a)) - titles.indexOf(divider(b)) ||
      done(a) - done(b),
  )
  const nextAction = () => {
    if (!simple || week || !p.smartNext || !horizonOn(p) || user.timer || k !== today) return
    const visible = activities.filter((a) => !collapsed.includes(divider(a)))
    const data = { ...user, activities: visible }
    const list = remaining(data, today)
    return (
      list.find((a) => a.pinned) ??
      list.find((a) => stats.time(a.id, k) > 0 || repetitions(stats.entry(a.id, k)) > 0) ??
      recommendation({ ...data, activities: list }, today, stats).a
    )
  }
  const next = nextAction()
  const progress = stats.progress(today)
  function summary(a: Activity) {
    if (!layout.summary || k > today) return ''
    if (timed(a)) return duration(a.id) ? clock(duration(a.id)) : '—'
    const amount = weeklyTotal
      ? sum(days.map((d) => repetitions(stats.entry(a.id, d))))
      : repetitions(stats.entry(a.id, k))
    return counted(a) || weeklyTotal ? amount + ' ' + (a.unit || 'פעמים') : amount ? 'בוצע' : '—'
  }
  const rows = activities.map((a) => ({
    a,
    detail: summary(a),
    streak:
      layout.streak && k <= today
        ? proud
          ? runFor(user, a, k, today).n
          : streakAt(user, a, k, today)
        : null,
  }))
  // A counted goal fills its tile little by little.
  const tile = (a: Activity) => {
    const e = stats.entry(a.id, k)
    const part = !e.done && counted(a) ? Math.min(1, repetitions(e) / (a.goal || 1)) : 0
    const { style, ...tint } = tinted(a)
    return {
      ...tint,
      'data-part': part > 0 || undefined,
      'data-live': user.timer?.id === a.id || undefined,
      style: { ...style, '--part': part * 100 + '%' } as React.CSSProperties,
    }
  }
  const getClass = (key: string) => (key === today ? 'current-day' : key > today ? 'future-day' : '')
  return (
    <div
      className={
        simple ? 'kc-grid ' + (week ? 'kc-week' : 'kc-list') : 'sheet ' + (week ? 'weekly' : 'daily')
      }
    >
      {bySlot && (
        <button
          className="text-btn slot-filter"
          aria-pressed={!allSlots}
          onClick={() => showSlots(!allSlots)}
        >
          {allSlots
            ? 'חזרה לשעה הנוכחית'
            : (slot === 'morning' ? 'בוקר' : slot === 'noon' ? 'צהריים' : 'ערב') + ' · הצגת כל היום'}
        </button>
      )}
      <table
        data-tiles={(proud && !p.plainTiles) || undefined}
        data-lines={(proud && !!p.plainTiles) || undefined}
        data-count={proud ? (rows.length > 9 ? 'many' : rows.length > 6 ? 'more' : undefined) : undefined}
        style={proud ? ({ '--n': rows.length } as React.CSSProperties) : undefined}
        className={
          simple
            ? 'kc-rows'
            : (layout.streak ? 'has-streak' : '') + (user.prefs?.hideActions || p.bare ? ' hide-actions' : '')
        }
      >
        <thead className={simple && !week && !focus ? 'sr-only' : ''}>
          <tr>
            {simple && !week && <th scope="col">בוצע</th>}
            <th scope="col" className="task-head">
              {focus ? (
                <button className="focus-filter" aria-pressed={!showAll} onClick={() => show(!showAll)}>
                  <Focus size={15} />
                  {showAll ? 'הכול' : 'פוקוס'}
                </button>
              ) : (
                'פעילות'
              )}
            </th>
            {week ? (
              days.map((day, i) => (
                <th key={day} scope="col" className={getClass(day)}>
                  <button
                    className={simple ? 'kc-week-label' : 'day-label'}
                    title={fullDate(day)}
                    onClick={() => setDate(day, 'day')}
                  >
                    <span className="long">{weekdays[i]}</span>
                    <span className="short">{shortDays[i]}</span>
                    <b
                      className={p.ring && day === today ? 'ring-day' : ''}
                      style={
                        p.ring && day === today
                          ? ({
                              '--done': (100 * progress.done) / Math.max(1, progress.count) + '%',
                            } as React.CSSProperties)
                          : undefined
                      }
                    >
                      {dateOf(day).getDate()}
                    </b>
                  </button>
                </th>
              ))
            ) : simple ? (
              !p.hideActions && !p.bare && <th scope="col">פעולה</th>
            ) : (
              <th scope="col">בוצע</th>
            )}
            {!simple && layout.summary && (
              <th className="duration" scope="col">
                {k === today ? 'היום' : week ? 'השבוע' : 'סיכום'}
              </th>
            )}
            {!simple && layout.streak && (
              <th className="streak-column" scope="col" title="מספר הימים המתוכננים שהושלמו ברצף">
                רצף
              </th>
            )}
            {!simple && (
              <th className="tools-head" scope="col">
                <span className="sr-only">פעולות</span>
              </th>
            )}
          </tr>
        </thead>
        <tbody>
          {rows.map(({ a, detail, streak }, i) => {
            const group = divider(a)
            return (
              <Fragment key={a.id}>
                {group && (!i || divider(rows[i - 1].a) !== group) && (
                  <tr className="group-row">
                    <th
                      colSpan={
                        simple
                          ? week
                            ? 8
                            : 3
                          : days.length + 2 + Number(layout.summary) + Number(layout.streak)
                      }
                    >
                      <button
                        aria-expanded={!collapsed.includes(group)}
                        onClick={() =>
                          fold(
                            collapsed.includes(group)
                              ? collapsed.filter((x) => x !== group)
                              : [...collapsed, group],
                          )
                        }
                      >
                        {group} <small>{activities.filter((x) => divider(x) === group).length}</small>
                        <ChevronDown size={17} />
                      </button>
                    </th>
                  </tr>
                )}
                {!collapsed.includes(group) && (
                  <tr
                    data-row={a.id}
                    data-open={expanded === a.id || undefined}
                    {...(proud ? tile(a) : simple && week && glowOn(p) ? tinted(a) : {})}
                    onTouchStart={(ev) => {
                      if (!p.swipeRows) return
                      ev.stopPropagation()
                      startSwipe.current =
                        ev.touches.length === 1 ? [ev.touches[0].clientX, ev.touches[0].clientY] : null
                    }}
                    onTouchCancel={() => {
                      startSwipe.current = null
                    }}
                    onTouchEnd={(ev) => {
                      if (!p.swipeRows) return
                      ev.stopPropagation()
                      const pos = startSwipe.current
                      startSwipe.current = null
                      if (!pos || ev.touches.length || k > today) return
                      const dx = ev.changedTouches[0].clientX - pos[0]
                      const dy = ev.changedTouches[0].clientY - pos[1]
                      if (Math.abs(dx) < 64 || Math.abs(dx) < 2.4 * Math.abs(dy)) return
                      preventTap.current = Date.now() + 360
                      quickAction(
                        ctx,
                        a,
                        k,
                        dx > 0 ? user.options?.right || 'check' : user.options?.left || 'note',
                      )
                    }}
                    onClickCapture={(e) => {
                      if (e.detail && Date.now() < preventTap.current) {
                        e.preventDefault()
                        e.stopPropagation()
                      }
                    }}
                    className={[
                      (simple || k === today) && stats.entry(a.id, k).done && 'completed-row',
                      user.prefs?.highlightRun &&
                        (user.timer?.id === a.id || user.others?.some((x) => x.id === a.id)) &&
                        'live-row',
                    ]
                      .filter(Boolean)
                      .join(' ')}
                  >
                    {simple ? (
                      <>
                        {!week && (
                          <td className="kc-first">
                            {proud && <TilePicture a={a} />}
                            <Toggle a={a} k={k} simple ink={ink(a, k)} />
                          </td>
                        )}
                        <th scope="row">
                          <ActivityName
                            a={a}
                            k={k}
                            dayView={!week}
                            summary={detail}
                            streak={streak}
                            simple
                            expanded={proud ? expanded === a.id : undefined}
                            toggle={proud ? () => expand(expanded === a.id ? '' : a.id) : undefined}
                          />
                        </th>
                        {week
                          ? days.map((day) => (
                              <td key={day} className={getClass(day)}>
                                <Toggle a={a} k={day} simple ink={ink(a, day)} />
                              </td>
                            ))
                          : !p.hideActions &&
                            !p.bare && (
                              <td className="kc-side">
                                <DailyAction a={a} day={k} primary={next === a} />
                              </td>
                            )}
                      </>
                    ) : (
                      <>
                        <th scope="row">
                          <ActivityName a={a} k={k} dayView={!week} summary={detail} streak={streak} />
                        </th>
                        {days.map((day) => (
                          <td key={day} className={week ? getClass(day) : ''}>
                            <Toggle a={a} k={day} ink={ink(a, day)} />
                          </td>
                        ))}
                        {layout.summary && (
                          <td className={'duration' + (user.timer?.id === a.id ? ' measuring' : '')}>
                            <button
                              onClick={() =>
                                weeklyTotal
                                  ? go('stats', 'week', k)
                                  : user.prefs?.runs && timed(a)
                                    ? open({ kind: 'runs', id: a.id, day: k })
                                    : open({ kind: 'entry', id: a.id, day: k })
                              }
                              disabled={k > today}
                              title={detail}
                            >
                              <bdi>{detail || '—'}</bdi>
                            </button>
                          </td>
                        )}
                        {layout.streak && (
                          <td className="streak-column">
                            {k <= today ? (
                              <span
                                className="streak"
                                aria-label={
                                  'רצף של ' + streak + (weeklyTarget(user, a, k) ? ' שבועות' : ' ימים')
                                }
                              >
                                <Flame size={16} />
                                {streak}
                                {weeklyTarget(user, a, k) ? ' שב׳' : ''}
                              </span>
                            ) : (
                              '—'
                            )}
                          </td>
                        )}
                        <td className="tools">
                          <Actions a={a} k={k} />
                        </td>
                      </>
                    )}
                  </tr>
                )}
                {proud && expanded === a.id && !collapsed.includes(group) && (
                  <tr
                    className="place-row"
                    {...tinted(a)}
                    style={{ ...tinted(a).style, '--i': i } as React.CSSProperties}
                  >
                    <td colSpan={3}>
                      <Context.Provider value={{ ...ctx, open: leave ?? ctx.open }}>
                        <EntryPlace id={a.id} day={k} close={() => expand('')} />
                      </Context.Provider>
                    </td>
                  </tr>
                )}
              </Fragment>
            )
          })}
        </tbody>
        {!!activities.length && simple && week && glowOn(p) && !p.hideDayProgress ? (
          <WeekFoot days={days} day={getClass} />
        ) : (
          !!activities.length &&
          (!simple || week) && (
            <tfoot>
              <tr>
                <th scope="row">
                  <ListChecks size={19} />
                  הושלמו
                </th>
                {days.map((d) => {
                  const { count, done } = stats.progress(d)
                  return (
                    <td key={d} className={week ? getClass(d) : ''}>
                      {simple &&
                      week &&
                      flowOn(p) &&
                      p.compactBoard &&
                      !p.hideDayProgress &&
                      d <= today &&
                      count > 0 ? (
                        <button
                          className="moment-day"
                          onClick={() => open({ kind: 'wins', day: d })}
                          aria-label={'סיכום ' + fullDate(d) + ' · ' + done + ' השלמות'}
                        >
                          <b>{done}</b>
                        </button>
                      ) : d <= today && count > 0 ? (
                        <div className="complete">
                          <b dir="ltr" data-long={count >= 10 ? true : undefined}>
                            {done}
                            <span>/{count}</span>
                          </b>
                          <i>
                            <i style={{ width: (done / count) * 100 + '%' }} />
                          </i>
                        </div>
                      ) : (
                        '—'
                      )}
                    </td>
                  )
                })}
                {!simple && layout.summary && (
                  <td className="duration" dir="ltr">
                    {activities.some(timed)
                      ? clock(weeklyTotal ? sum(days.map(stats.total)) : stats.total(k))
                      : null}
                  </td>
                )}
                {!simple && layout.streak && <td className="streak-column" />}
                {!simple && (
                  <td className="tools">
                    <button className="text-btn" onClick={() => open({ kind: 'manage' })}>
                      ניהול
                    </button>
                  </td>
                )}
              </tr>
            </tfoot>
          )
        )}
      </table>
      <FirstStart empty={!activities.length && !hasActive} />
      {!activities.length && hasActive && (
        <div className="empty">
          {pendingOnly || (focus && !showAll)
            ? k === today
              ? 'אין עוד פעילויות להיום'
              : 'אין עוד פעילויות ליום הזה'
            : 'אין פעילויות מתוכננות ' + (week ? 'לשבוע הזה' : 'ליום הזה')}
          {!pendingOnly && (
            <button className="text-btn" onClick={() => open({ kind: 'manage' })}>
              ניהול פעילויות
            </button>
          )}
        </div>
      )}
    </div>
  )
}
export function Month() {
  const { user, anchor, stats, today, setDate, open } = useLife()
  const [chosen, choose] = useState(anchor)
  const [picked, reveal] = useState(false)
  const pick = (day: string) => {
    choose(day)
    reveal(true)
  }
  const simple = !user.prefs?.classicView && !user.prefs?.monthTimes
  const days = range(anchor, 'month')
  const heat =
    simple &&
    flowOn(user.prefs) &&
    !user.prefs?.plainCalendar &&
    !user.prefs?.plainStats &&
    !user.prefs?.hideDayProgress
  const selected = days.includes(chosen) ? chosen : anchor
  const hits = stats.progress(selected).done
  const time = stats.total(selected)
  const glow = heat && glowOn(user.prefs)
  const peak = heat ? Math.max(1, ...days.filter((d) => d <= today).map((d) => stats.progress(d).done)) : 1
  const grid = (
    <div
      className={simple ? 'month kc-month' : 'month'}
      data-heat={heat || undefined}
      data-glow={glow || undefined}
    >
      {weekdays.map((d, i) => (
        <b key={d}>{heat ? shortDays[i] : d}</b>
      ))}
      {days.map((k, i) => {
        const { count, done } = stats.progress(k)
        const level = glow && k <= today ? dayLevel(user, stats, k, today) : 0
        return (
          <button
            key={k}
            data-level={level || undefined}
            className={k === today ? 'now' : k > today ? 'later' : ''}
            data-complete={simple && count > 0 && done === count && k <= today ? true : undefined}
            data-active={(heat && k <= today && !!done) || undefined}
            data-high={(heat && k <= today && done / peak >= 0.72) || undefined}
            aria-pressed={heat ? k === selected : undefined}
            onClick={() => (heat && k <= today && (glow || k !== selected) ? pick(k) : setDate(k, 'day'))}
            style={{
              gridColumnStart: i === 0 ? dateOf(k).getDay() + 1 : undefined,
              ...(heat
                ? {
                    '--heat':
                      Math.round(done / peak >= 0.72 ? 86 + (14 * done) / peak : 12 + (53 * done) / peak) +
                      '%',
                  }
                : {}),
              ...(simple && !user.prefs?.previousLook && count && k <= today
                ? { '--kc-completed': Math.round((22 * done) / count) + '%' }
                : {}),
            }}
            aria-label={
              fullDate(k) +
              (glow
                ? done
                  ? ' · ' + completions(done) + (level === 3 ? ' · יום מלא' : '')
                  : ''
                : simple && k <= today
                  ? ' · ' + done + ' מתוך ' + count + ' · ' + clock(stats.total(k))
                  : '')
            }
          >
            <strong>{i + 1}</strong>
            {level === 3 && <Star className="gold-star" size={11} fill="currentColor" aria-hidden="true" />}
            {glow
              ? level > 0 && <DayDots user={user} stats={stats} day={k} />
              : k <= today &&
                (count > 0 || stats.total(k) > 0) && (
                  <>
                    {heat ? (
                      <span className="heat-dots" aria-hidden="true">
                        {Array.from({ length: Math.min(6, done) }, (_, i) => (
                          <i key={i} />
                        ))}
                      </span>
                    ) : (
                      <span dir="ltr" data-long={count >= 10 ? true : undefined}>
                        {done}/{count}
                      </span>
                    )}
                    {!simple && <small dir="ltr">{clock(stats.total(k))}</small>}
                  </>
                )}
          </button>
        )
      })}
      {heat && !glow && selected <= today && (
        <div className="flow-day-detail">
          <button
            onClick={() =>
              user.prefs?.compactBoard ? open({ kind: 'wins', day: selected }) : setDate(selected, 'day')
            }
          >
            <b>{dateOf(selected).toLocaleDateString('he-IL', { day: 'numeric', month: 'long' })}</b>
            <span>
              {hits === 1 ? 'השלמה אחת' : hits + ' השלמות'}
              {time > 0 && !user.prefs?.hideDailyTotal && (
                <>
                  {' '}
                  ·{' '}
                  <bdi>
                    {user.prefs?.preciseTotal
                      ? clock(time)
                      : time >= 3600000
                        ? clock(time).slice(0, -3).replace(/^0/, '') + ' ש׳'
                        : shortDuration(time)}
                  </bdi>
                </>
              )}
            </span>
            <ChevronLeft size={16} />
          </button>
        </div>
      )}
    </div>
  )
  if (!glow) return grid
  return (
    <>
      {user.prefs?.monthAlbum ? <Album days={days} chosen={selected} pick={pick} /> : grid}
      {selected <= today && <DayPanel key={selected} day={selected} reveal={picked} />}
    </>
  )
}
export function Tracker({
  build,
  cancel,
  scope,
}: {
  build: { key: BoardKey; registered?: boolean; difficulty?: Difficulty } | null
  cancel: () => void
  scope: { user: Account; stats: Stats }
}) {
  const ctx = useLife()
  const { period, user, anchor, setDate, plan } = ctx
  const table = { ...ctx, ...scope }
  const finger = useRef<{ x: number; y: number } | null>(null)
  const swiping = !!user.prefs?.swipe && period === 'week'
  const chart = !user.prefs?.hideChart && !user.prefs?.bare
  const tool = user.timer
    ? 'timer'
    : enabled(user, 'mission')
      ? 'mission'
      : user.prefs?.bare || user.prefs?.hideTool
        ? 'none'
        : (user.layout ?? defaultLayout).tool
  const board = !!build || !!plan || !user.prefs?.hideBoard || user.prefs?.bare || (!chart && tool === 'none')
  const order = blockOrders[user.prefs?.order || 'default']
  return (
    <div
      className={[
        'dashboard',
        build && 'building',
        plan && 'viewing-plan',
        !board && 'no-board',
        (user.prefs?.dockWatch ||
          user.prefs?.phoneHome ||
          user.prefs?.watchSize === 'compact' ||
          user.prefs?.watchSize === 'auto' ||
          ['toolChart', 'chartTool', 'boardChart'].includes(user.prefs?.order || '')) &&
          'sorted-home',
        tool === 'none' && 'no-tool',
        !chart && 'no-chart',
        'order-' + (user.prefs?.order || 'default'),
      ]
        .filter(Boolean)
        .join(' ')}
      style={
        {
          '--o-board': order.indexOf('board') + 1,
          '--o-chart': order.indexOf('chart') + 1,
          '--o-tool': order.indexOf('tool') + 1,
        } as React.CSSProperties
      }
    >
      {build ? (
        <PlanWorkshop
          key={build.key}
          difficulty={build.difficulty}
          template={build.key}
          registered={build.registered}
          cancel={cancel}
        />
      ) : (
        board && (
          <Context.Provider value={table}>
            <section
              className={'panel board' + (swiping ? ' can-swipe' : '')}
              aria-label="טבלת מעקב"
              onTouchStart={(ev) => {
                const t = ev.touches[0]
                finger.current = swiping && ev.touches.length === 1 ? { x: t.clientX, y: t.clientY } : null
              }}
              onTouchCancel={() => (finger.current = null)}
              onTouchEnd={(ev) => {
                const start = finger.current
                finger.current = null
                if (!start || !swiping || ev.touches.length) return
                const dx = ev.changedTouches[0].clientX - start.x
                const dy = ev.changedTouches[0].clientY - start.y
                if (Math.abs(dx) > 55 && Math.abs(dx) > 2.2 * Math.abs(dy))
                  setDate(shift(anchor, 'week', dx > 0 ? 1 : -1))
              }}
            >
              {plan && <BoardLabel />}
              <PeriodBar />
              {period === 'month' ? (
                <Month />
              ) : (
                <Grid key={anchor + period + String(user.prefs?.delayDone)} />
              )}
            </section>
          </Context.Provider>
        )
      )}
      <aside>
        <MainTool tool={tool} />
        {chart && (
          <Context.Provider value={table}>
            <Chart />
          </Context.Provider>
        )}
      </aside>
    </div>
  )
}
export function MainTool({ tool }: { tool: Tool }) {
  return (
    <>
      {tool === 'mission' ? (
        <Mission />
      ) : tool === 'shortcuts' ? (
        <Shortcuts />
      ) : tool === 'suggest' || tool === 'recap' || tool === 'insight' || tool === 'targets' ? (
        <TodayTool tool={tool} />
      ) : tool === 'none' ? null : tool === 'resume' || tool === 'pending' ? (
        <DailyTool tool={tool} />
      ) : tool === 'count' ? (
        <Counter />
      ) : tool === 'progress' ? (
        <Progress />
      ) : tool === 'tasks' ? (
        <Tasks />
      ) : (
        <Stopwatch />
      )}
    </>
  )
}
