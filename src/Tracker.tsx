import { Pause, Minus, Play, Plus, Flame, Hourglass, Timer, Square, RotateCcw, Star } from 'lucide-react'

import { FirstStart } from './Starters'
import { ActivityPicker } from './ActivityPicker'

import { activeBusy, lightDone } from './quests'
import { recentBook, nextPage } from './horizon'
import { tint, daysLabel, runFor } from './achievementData'
import { DayDots, DayPanel, WeekFoot, dayLevel } from './DayPanel'
import { Album } from './Album'
import { completions } from './proud'
import { runTap } from './tap'

import { EntryPlace } from './TodayGlow'
import { Stamp } from './Glow'
import { FocusStar } from './Evening'
import { hourOf, milestone } from './proud'

import { createContext, useContext, Fragment, useState, useMemo, type CSSProperties } from 'react'
import {
  lastRecord,
  type Account,
  remaining,
  resting,
  streakAt,
  timed,
  counted,
  repetitions,
  sessionLabel,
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
  type Activity,
} from '../model.ts'
import { Context, CheckStroke, fullDate, shortDuration, pictures, tinted, useLife } from './common'

export const InlineClock = createContext<(node: HTMLDivElement | null) => void>(() => {})
function inlineActive(user: Account, a: Activity, day: string, today: string) {
  const p = user.prefs
  return (
    !p?.watchCard &&
    user.layout?.tool !== 'countdown' &&
    day === today &&
    user.timer?.id === a.id &&
    !user.timer.limit &&
    !user.timer.rest &&
    !user.others?.length
  )
}
export function Stopwatch({
  inline = false,
  strip = false,
  expanded = false,
}: {
  inline?: boolean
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
  const finish = () => act({ op: 'stop' }, t?.rest ? 'ההפסקה הסתיימה' : 'הזמן נשמר ביומן')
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
  const details = () => {
    if (t) open({ kind: 'watchInfo' })
    else if (countdown) open({ kind: 'timeSettings' })
    else if (item) open({ kind: 'entry', day: ctxToday, id: item.id })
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
      <section className="kc-timer" aria-label="מדידה פעילה">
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
  const short = (ms: number) => (ms < 3600000 ? clock(ms).slice(3) : clock(ms))
  if (!t && !expanded)
    return (
      <section className="mini-clock" aria-label={countdown ? 'טיימר' : 'סטופר'}>
        <ActivityPicker item={item} slim />
        <button dir="ltr" className="mini-time" aria-label="פרטי המדידה" onClick={details}>
          <bdi role="timer">
            {short(countdown ? Math.max(0, Math.ceil((limit - elapsed) / 1000) * 1000) : elapsed)}
          </bdi>
        </button>
        <button className="mini-play" aria-label={label} onClick={toggle} disabled={busy}>
          <Play size={16} fill="currentColor" />
        </button>
      </section>
    )
  return (
    <>
      <section className="stopwatch" aria-label={countdown ? 'טיימר' : 'סטופר'}>
        <div className="watch-top">
          <h2 className="tool-title">
            {countdown ? <Hourglass size={20} /> : <Timer size={20} />}
            {countdown ? 'טיימר' : 'סטופר'}
            {t?.start === null && <span className="sr-only">מושהה</span>}
          </h2>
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
    </>
  )
}

function Toggle({ a, k, ink }: { a: Activity; k: string; ink: boolean }) {
  const ctx = useLife()
  const { stats, today, open, user } = ctx
  const e = stats.entry(a.id, k)
  const title = `${a.name}, ${fullDate(k)}`
  const future = k > today
  const goal = a.goal || 1
  const reps = e.reps ?? Number(e.done)
  const off = !available(user, a, k) && !reps && !e.done && !e.ms && !hasNote(e)
  const part = Math.min(100, (reps / goal) * 100) + '%'
  return (
    <button
      className={`kc-check${e.done ? ' done' : ''}${off ? ' off' : ''}${!e.done && activeBusy(user, k) && lightDone(a, e) ? ' partial-hit' : ''}`}
      type="button"
      disabled={future}
      data-ink={(ink && e.done) || undefined}
      style={{ '--check-color': tint(a) } as CSSProperties}
      aria-pressed={e.done}
      aria-label={
        a.repeatLimit
          ? title + ' · ' + sessionLabel(reps)
          : counted(a)
            ? title + ' · ' + reps + ' מתוך ' + goal
            : title
      }
      title={title + (resting(user, a.id, k) ? ' · מנוחה' : off ? ' · מחוץ לתכנון' : '')}
      onClick={() => {
        if (!e.done || ctx.period !== 'day' || !counted(a) || ctx.busy) return runTap(ctx, a, k)
        // A counted goal returns to the amount before its last mark, right after it, and otherwise opens.
        const previous = ctx.beforeGoal
        if (
          previous?.uid !== user.uid ||
          previous.revision !== user.revision ||
          previous.id !== a.id ||
          previous.day !== k ||
          reps > goal
        )
          return open({ kind: 'entry', id: a.id, day: k })
        ctx.act({ op: 'tick', id: a.id, day: k, reps: previous.n, done: previous.n >= goal }, 'הסימון הוסר')
      }}
    >
      {future ? (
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
        <span
          className="kc-disk partial"
          style={
            {
              '--fill': part,
              background: `conic-gradient(var(--partial-color,var(--brand)) ${part},var(--line) 0)`,
            } as CSSProperties
          }
        >
          <i />
        </span>
      ) : (
        <span className="kc-disk" />
      )}
    </button>
  )
}
function ActivityName({
  a,
  k,
  streak,
  expanded,
  toggle,
}: {
  a: Activity
  k: string
  streak: number | null
  expanded?: boolean
  // On the day itself the details open and fold under the activity.
  toggle?: () => void
}) {
  const { open, stats, today, user, elapsed } = useLife()
  const day = !!toggle
  const few = user.prefs?.fewNumbers
  const summary = user.layout?.summary !== false
  const active = day && inlineActive(user, a, k, today)
  const score = weeklyTarget(user, a, k) ? weekScore(user, a, k, today) : null
  const e = stats.entry(a.id, k)
  const previousBook = useMemo(() => {
    if (!day || k !== today || e.book || e.page || e.note || !['read', 'study'].includes(a.icon)) return ''
    const last = recentBook(user, a.id, k)
    if (!last) return ''
    const page = nextPage(last.page)
    return [last.book, page ? 'מעמ׳ ' + page : pageLabel(last.page)].filter(Boolean).join(' · ')
  }, [day, user.log, a.id, a.icon, k, today, e.book, e.page, e.note])
  const text =
    [e.km ? e.km + ' ק״מ' : '', e.book, pageLabel(e.page), e.book || e.page ? '' : e.note]
      .filter(Boolean)
      .join(' · ') || previousBook
  const context = useMemo(() => {
    if (!day || k !== today || e.done || !timed(a) || few) return ''
    if (a.timeGoal)
      return 'יעד ' + a.timeGoal.minutes + ' דק׳ ' + (a.timeGoal.period === 'day' ? 'ביום' : 'בשבוע')
    if (text) return ''
    const prev = lastRecord(user, a.id, addDays(today, -1))
    return prev?.e.ms ? shortDuration(prev.e.ms) + ' בפעם האחרונה' : ''
  }, [day, k, today, e.done, a, user.log, few, text])
  const line = (
    a.repeatLimit
      ? [summary && e.ms ? shortDuration(e.ms) : '', text || (e.done ? '' : 'פעם אחת מספיקה')]
      : counted(a)
        ? [repetitions(e) + ' מתוך ' + (a.goal || 1) + ' ' + (a.unit || 'פעמים')]
        : [text, context]
  )
    .filter(Boolean)
    .join(' · ')
  // How many days it was done in the week on screen.
  const weekDays = day || score ? 0 : range(k, 'week').filter((d) => stats.entry(a.id, d).done).length
  const round = useMemo(
    () => (day && e.done ? milestone(user, a.id, k) : 0),
    [day, e.done, user.log, a.id, k],
  )
  const total = day && e.done && !a.repeatLimit ? stats.time(a.id, k) : 0
  // A finished tile says when it was done: a small, true detail of the day.
  const shown = !day
    ? ''
    : !e.done
      ? line
      : few
        ? [e.book, e.note].filter(Boolean).join(' · ')
        : [e.at ? 'ב־' + hourOf(e.at) : '', total >= 60000 && summary ? shortDuration(total) : '', line]
            .filter(Boolean)
            .join(' · ')
  const left =
    active && user.timer?.limit ? Math.max(0, Math.ceil((user.timer.limit - elapsed) / 1000) * 1000) : elapsed
  return (
    <div className="kc-text">
      <button
        className="kc-name"
        aria-expanded={expanded}
        disabled={k > today}
        title={'פרטי הפעילות · ' + a.name}
        onClick={() =>
          active ? open({ kind: 'fullWatch' }) : toggle ? toggle() : open({ kind: 'entry', id: a.id, day: k })
        }
      >
        <span className="kc-label">
          <strong>
            {a.name}
            {round > 0 && !few && <Stamp n={round} />}
            {day && user.focus?.[k] === a.id && <FocusStar />}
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
                {left >= 3600000 ? clock(left) : clock(left).slice(3)}
              </bdi>
              {a.timeGoal && ' · יעד ' + a.timeGoal.minutes + ' דק׳'}
            </small>
          ) : (
            shown && <small>{shown}</small>
          )}
          {streak !== null && (
            <small className="streak">
              <Flame size={12} />
              {streak}
            </small>
          )}
        </span>
      </button>
    </div>
  )
}
const pageLabel = (page?: string) =>
  page && 'עמ׳ ' + (/^\d+\s*[-–]\s*\d+$/.test(page) ? '\u2066' + page + '\u2069' : page)

// The keys of one activity: count one more, or start and pause its clock.
function DailyAction({ a, day }: { a: Activity; day: string }) {
  const ctx = useLife()
  const { stats, play, user, open, busy, today } = ctx
  const e = stats.entry(a.id, day)
  const time = stats.time(a.id, day)
  const active = user.timer?.id === a.id
  const running = active && user.timer?.start !== null
  const parallel = user.others?.some((t) => t.id === a.id)
  const clockable = timed(a) && day === today && !a.archived
  const n = repetitions(e)
  if (inlineActive(user, a, day, today)) return <Stopwatch inline />
  return (
    <div className="kc-buttons">
      {a.repeatLimit && (
        <div className="session-counter" dir="ltr" role="group" aria-label={'ביצועים · ' + a.name}>
          <button
            aria-label={'הפחתת ביצוע · ' + a.name}
            disabled={busy || day > today || !n || !!a.archived}
            onClick={() =>
              ctx.act(
                { op: 'tick', id: a.id, day, reps: n - 1, done: n > 1 },
                a.name + ' · ' + sessionLabel(n - 1),
              )
            }
          >
            <Minus size={16} />
          </button>
          <b aria-live="polite">{n}</b>
          <button
            aria-label={'הוספת ביצוע · ' + a.name}
            disabled={busy || day > today || n >= a.repeatLimit || !!a.archived}
            onClick={() => runTap(ctx, a, day, true)}
          >
            <Plus size={17} />
          </button>
        </div>
      )}
      {counted(a) && !e.done && (
        <button
          disabled={busy || day > today}
          className="kc-action"
          aria-label={'הוספה · ' + a.name}
          onClick={() => runTap(ctx, a, day, true)}
        >
          <span>
            <Plus size={15} />
            {a.unit === 'כוסות' ? 'כוס' : '1'}
          </span>
        </button>
      )}
      {clockable && e.done && !active && !parallel ? (
        <button
          className="kc-minutes kc-again"
          disabled={busy}
          aria-label={'מדידה נוספת · ' + a.name}
          onClick={() => play(a.id)}
        >
          <Play size={15} fill="currentColor" />
        </button>
      ) : clockable ? (
        <button
          disabled={busy}
          className="kc-action kc-play"
          aria-label={
            (parallel ? 'הצגת סטופר' : running ? 'השהיה' : active ? 'המשך מדידה' : 'הפעלת סטופר') +
            ' · ' +
            a.name
          }
          onClick={() => (active && user.timer?.limit ? open({ kind: 'fullWatch' }) : play(a.id))}
        >
          <span>
            {running ? <Pause fill="currentColor" size={15} /> : <Play fill="currentColor" size={14} />}
          </span>
        </button>
      ) : time > 0 && !counted(a) && !user.prefs?.fewNumbers && user.layout?.summary !== false ? (
        <button
          className="kc-minutes"
          onClick={() => open({ kind: 'entry', id: a.id, day })}
          aria-label={'זמן · ' + a.name}
        >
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
// The activities of one day as tiles, or of one week as a table.
export function Grid({ pendingOnly }: { pendingOnly?: boolean }) {
  const ctx = useLife()
  const { user, stats, today, anchor, period, setDate } = ctx
  const [expanded, expand] = useState('')
  const lines = !!user.prefs?.plainTiles
  const day = period === 'day'
  const days = range(anchor, period)
  const k = days.includes(today) ? today : days.at(-1)! < today ? days.at(-1)! : days[0]
  // Whatever asks for an activity's details on its day, they open under it instead of in a window.
  const open: typeof ctx.open = (next) =>
    day && next?.kind === 'entry' && next.day === anchor ? expand(next.id) : ctx.open(next)
  // Keep a newly completed row in the filtered list just long enough to see the
  // stroke. Exclude older marks when switching views or returning to this board.
  const [onOpen] = useState(ctx.marks)
  const recent = ctx.marks.filter((mark) => !onOpen.includes(mark))
  const ink = (a: Activity, d: string) => recent.some((mark) => mark.key === d + ':' + a.id)
  const waiting = pendingOnly ? new Set(remaining(user, k)) : null
  const activities = user.activities.filter((a) =>
    waiting
      ? waiting.has(a) || (!a.archived && ink(a, k) && stats.entry(a.id, k).done)
      : days.some(
          (d) =>
            (!a.archived && !day && !a.once) ||
            available(user, a, d) ||
            !!user.log[d]?.[a.id] ||
            (user.timer?.id === a.id && d === today),
        ),
  )
  const hasActive = user.activities.some((a) => !a.archived)
  // A counted goal fills its tile little by little.
  const tile = (a: Activity) => {
    const e = stats.entry(a.id, k)
    const part = !e.done && counted(a) ? Math.min(1, repetitions(e) / (a.goal || 1)) : 0
    const { style, ...tint } = tinted(a)
    return {
      ...tint,
      'data-part': part > 0 || undefined,
      'data-live': user.timer?.id === a.id || undefined,
      style: { ...style, '--part': part * 100 + '%' } as CSSProperties,
    }
  }
  const streak = (a: Activity) =>
    user.layout?.streak && k <= today
      ? day
        ? runFor(user, a, k, today).n
        : streakAt(user, a, k, today)
      : null
  const getClass = (d: string) => (d === today ? 'current-day' : d > today ? 'future-day' : '')
  return (
    <Context.Provider value={{ ...ctx, open }}>
      <div className={'kc-grid ' + (day ? 'kc-list' : 'kc-week')}>
        <table
          data-tiles={(day && !lines) || undefined}
          data-lines={(day && lines) || undefined}
          data-count={
            !day ? undefined : activities.length > 9 ? 'many' : activities.length > 6 ? 'more' : undefined
          }
          style={day ? ({ '--n': activities.length } as CSSProperties) : undefined}
          className="kc-rows"
        >
          <thead className={day ? 'sr-only' : ''}>
            <tr>
              {day && <th scope="col">בוצע</th>}
              <th scope="col" className="task-head">
                פעילות
              </th>
              {day ? (
                <th scope="col">פעולה</th>
              ) : (
                days.map((d, i) => (
                  <th key={d} scope="col" className={getClass(d)}>
                    <button className="kc-week-label" title={fullDate(d)} onClick={() => setDate(d, 'day')}>
                      <span className="long">{weekdays[i]}</span>
                      <span className="short">{shortDays[i]}</span>
                      <b>{dateOf(d).getDate()}</b>
                    </button>
                  </th>
                ))
              )}
            </tr>
          </thead>
          <tbody>
            {activities.map((a, i) => (
              <Fragment key={a.id}>
                <tr
                  data-row={a.id}
                  data-open={expanded === a.id || undefined}
                  {...(day ? tile(a) : tinted(a))}
                  className={stats.entry(a.id, k).done ? 'completed-row' : ''}
                >
                  {day && (
                    <td className="kc-first">
                      <TilePicture a={a} />
                      <Toggle a={a} k={k} ink={ink(a, k)} />
                    </td>
                  )}
                  <th scope="row">
                    <ActivityName
                      a={a}
                      k={k}
                      streak={streak(a)}
                      expanded={day ? expanded === a.id : undefined}
                      toggle={day ? () => expand(expanded === a.id ? '' : a.id) : undefined}
                    />
                  </th>
                  {day ? (
                    <td className="kc-side">
                      <DailyAction a={a} day={k} />
                    </td>
                  ) : (
                    days.map((d) => (
                      <td key={d} className={getClass(d)}>
                        <Toggle a={a} k={d} ink={ink(a, d)} />
                      </td>
                    ))
                  )}
                </tr>
                {expanded === a.id && (
                  <tr
                    className="place-row"
                    {...tinted(a)}
                    style={{ ...tinted(a).style, '--i': i } as CSSProperties}
                  >
                    <td colSpan={3}>
                      <Context.Provider value={ctx}>
                        <EntryPlace id={a.id} day={k} close={() => expand('')} />
                      </Context.Provider>
                    </td>
                  </tr>
                )}
              </Fragment>
            ))}
          </tbody>
          {!day && activities.length > 0 && <WeekFoot days={days} day={getClass} />}
        </table>
        <FirstStart empty={!activities.length && !hasActive} />
        {!activities.length && hasActive && (
          <div className="empty">
            {pendingOnly
              ? k === today
                ? 'אין עוד פעילויות להיום'
                : 'אין עוד פעילויות ליום הזה'
              : 'אין פעילויות מתוכננות ' + (day ? 'ליום הזה' : 'לשבוע הזה')}
            {!pendingOnly && (
              <button className="text-btn" onClick={() => open({ kind: 'manage' })}>
                ניהול פעילויות
              </button>
            )}
          </div>
        )}
      </div>
    </Context.Provider>
  )
}
export function Month() {
  const { user, anchor, stats, today, setDate } = useLife()
  const [chosen, choose] = useState(anchor)
  const [picked, reveal] = useState(false)
  const pick = (day: string) => {
    choose(day)
    reveal(true)
  }
  const days = range(anchor, 'month')
  const selected = days.includes(chosen) ? chosen : anchor
  return (
    <>
      {user.prefs?.monthAlbum ? (
        <Album days={days} chosen={selected} pick={pick} />
      ) : (
        <div className="month kc-month" data-heat data-glow>
          {shortDays.map((d) => (
            <b key={d}>{d}</b>
          ))}
          {days.map((k, i) => {
            const { done } = stats.progress(k)
            const level = k <= today ? dayLevel(user, stats, k, today) : 0
            return (
              <button
                key={k}
                data-level={level || undefined}
                className={k === today ? 'now' : k > today ? 'later' : ''}
                aria-pressed={k === selected}
                onClick={() => (k <= today ? pick(k) : setDate(k, 'day'))}
                style={i === 0 ? { gridColumnStart: dateOf(k).getDay() + 1 } : undefined}
                aria-label={
                  fullDate(k) + (done ? ' · ' + completions(done) + (level === 3 ? ' · יום מלא' : '') : '')
                }
              >
                <strong>{i + 1}</strong>
                {level === 3 && (
                  <Star className="gold-star" size={11} fill="currentColor" aria-hidden="true" />
                )}
                {level > 0 && <DayDots user={user} stats={stats} day={k} />}
              </button>
            )
          })}
        </div>
      )}
      {selected <= today && <DayPanel key={selected} day={selected} reveal={picked} />}
    </>
  )
}
