import {
  Check,
  CirclePlay,
  NotebookPen,
  StickyNote,
  Pause,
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
} from 'lucide-react'
import { TodayTool } from './Today'
import { runTap, Shortcuts } from './Shortcuts'
import { DailyTool } from './Daily'
import { Focus } from 'lucide-react'
import { quickAction } from './Instant'
import { Fragment, useState, useRef, useEffect } from 'react'
import {
  defaultLayout,
  shift,
  remaining,
  resting,
  streakAt,
  timed,
  counted,
  repetitions,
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
import { Badge, fullDate, PeriodBar, pictures, shortDate, useLife } from './common'

export function Stopwatch({ compact = false }: { compact?: boolean }) {
  const { user, act, elapsed, play, open, busy } = useLife()
  const t = user.timer
  const item = user.activities.find((a) => a.id === user.selected)
  const Icon = item ? pictures[item.icon] : Plus
  const countdown = t ? !!t.limit : user.layout?.tool === 'countdown'
  const limit = t?.limit ?? (user.countdown?.minutes || 25) * 60000
  const ended = !!t && countdown && elapsed >= limit
  const running = !!t && t.start !== null && !ended
  const ref = useRef<HTMLElement>(null)
  const [floating, float] = useState(false)
  const dock = !!user.prefs?.floatTimer && !!t
  useEffect(() => {
    if (!dock || !ref.current || !('IntersectionObserver' in window)) {
      float(false)
      return
    }
    const observer = new IntersectionObserver(([entry]) => float(!entry.isIntersecting), { threshold: 0 })
    observer.observe(ref.current)
    return () => observer.disconnect()
  }, [dock, compact])
  const finish = () =>
    (user.prefs?.finishChoice || user.prefs?.runNotes) && !t?.rest
      ? open({ kind: 'finishTimer' })
      : act({ op: 'stop' }, t?.rest ? 'ההפסקה הסתיימה' : 'הזמן נשמר ביומן')
  const toggle = () => {
    if (!item) return open({ kind: 'activity' })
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
  return (
    <>
      <section
        ref={ref}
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
          <button
            className="choose"
            aria-label={'בחירת פעילות לסטופר, ' + (item?.name || '')}
            onClick={() => open({ kind: 'select' })}
          >
            <Icon size={17} />
            <span>{t?.rest ? 'הפסקה' : item?.name || 'בחירת פעילות'}</span>
            {!!user.others?.length && <bdi>+{user.others.length}</bdi>}
            <ChevronDown size={16} />
          </button>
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

function Chart() {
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
function Toggle({ a, k }: { a: Activity; k: string }) {
  const ctx = useLife()
  const { stats, today, open, user } = ctx
  const e = stats.entry(a.id, k)
  const press = useRef(0)
  const suppress = useRef(false)
  const start = useRef([0, 0])
  const cancel = () => clearTimeout(press.current)
  useEffect(() => cancel, [])
  const quick = () => {
    cancel()
    suppress.current = true
    open({ kind: 'quick', id: a.id, day: k })
  }
  const rest = resting(user, a.id, k)
  const title = `${a.name}, ${fullDate(k)}`
  const future = k > today
  const goal = a.goal || 1
  const reps = e.reps ?? Number(e.done)
  const off = !available(user, a, k) && !reps && !e.done && !e.ms && !hasNote(e)
  return (
    <button
      className={`checkcell${e.done ? ' done' : ''}${off ? ' off' : ''}`}
      type="button"
      disabled={future}
      aria-pressed={e.done}
      aria-label={counted(a) ? title + ' · ' + reps + ' מתוך ' + goal : title}
      title={
        title +
        (rest ? ' · מנוחה' : off ? ' · מחוץ לתכנון' : '') +
        (user.features?.quick ? ' · לחיצה ארוכה לפעולות' : '')
      }
      onPointerDown={(ev) => {
        suppress.current = false
        if (user.features?.quick && ev.button === 0 && !future) {
          cancel()
          start.current = [ev.clientX, ev.clientY]
          press.current = window.setTimeout(quick, 520)
        }
      }}
      onPointerMove={(ev) => {
        if (Math.hypot(ev.clientX - start.current[0], ev.clientY - start.current[1]) > 9) cancel()
      }}
      onPointerLeave={cancel}
      onPointerUp={cancel}
      onPointerCancel={cancel}
      onContextMenu={(ev) => {
        if (user.features?.quick && !future) {
          ev.preventDefault()
          quick()
        }
      }}
      onClick={(ev) => {
        if (!suppress.current || !ev.detail) runTap(ctx, a, k)
      }}
    >
      <span className="box">
        {user.prefs?.bars && counted(a) && !future && (
          <i aria-hidden className="amount-bar" style={{ width: Math.min(100, (100 * reps) / goal) + '%' }} />
        )}
        {counted(a) && !future && (!off || reps > 0) ? (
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
          <Check size={17} strokeWidth={3.2} />
        ) : off ? (
          '–'
        ) : null}
      </span>
      {hasNote(e) && <i className="note-dot" />}
    </button>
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
        onClick={() => open({ kind: 'entry', id: a.id, day: k })}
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
  summary,
  streak,
}: {
  a: Activity
  k: string
  dayView: boolean
  summary: string
  streak: number | null
}) {
  const { open, stats, today, user } = useLife()
  const score = weeklyTarget(user, a, k) ? weekScore(user, a, k, today) : null
  const e = stats.entry(a.id, k)
  const text = [e.km ? e.km + ' ק״מ' : '', e.book, e.page, e.note].filter(Boolean).join(' · ')
  return (
    <button
      className="activity"
      disabled={k > today}
      title={'פרטי הפעילות · ' + a.name}
      onClick={() => open({ kind: 'entry', id: a.id, day: k })}
    >
      <Badge item={a} />
      <span className="activity-text">
        <strong>{a.name}</strong>
        {score && (
          <small className="flex-goal" title="ימי פעילות השבוע">
            <bdi dir="ltr">
              {score.done}/{score.target}
            </bdi>{' '}
            השבוע
          </small>
        )}
        {!score && dayView && text && <small>{text}</small>}
        <small className="mobile-time">
          {!score && !dayView && summary && <bdi>{summary}</bdi>}
          {streak !== null && (
            <span className="streak" title="רצף">
              <Flame size={12} />
              {streak}
            </span>
          )}
        </small>
      </span>
    </button>
  )
}
function Grid() {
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
  const focus = user.features?.focus && k === today
  const hasActive = user.activities.some((a) => !a.archived)
  useEffect(() => show(false), [user.features?.focus, today])
  const scheduledRows =
    focus && !showAll
      ? remaining(user, today)
      : user.activities.filter((a) =>
          days.some(
            (d) =>
              (!a.archived && week) ||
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
    Number(p.sortDone && k === today && (p.delayDone ? snapshot.has(a.id) : stats.entry(a.id, k).done))
  activities.sort(
    (a, b) =>
      (Number(!!b.pinned) - Number(!!a.pinned)) * Number(!!p.pinRows) ||
      titles.indexOf(divider(a)) - titles.indexOf(divider(b)) ||
      done(a) - done(b),
  )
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
    streak: layout.streak && k <= today ? streakAt(user, a, k, today) : null,
  }))
  const getClass = (key: string) => (key === today ? 'current-day' : key > today ? 'future-day' : '')
  return (
    <div className={'sheet ' + (week ? 'weekly' : 'daily')}>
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
        className={
          (layout.streak ? 'has-streak' : '') + (user.prefs?.hideActions || p.bare ? ' hide-actions' : '')
        }
      >
        <thead>
          <tr>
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
                  <button className="day-label" title={fullDate(day)} onClick={() => setDate(day, 'day')}>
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
            ) : (
              <th scope="col">בוצע</th>
            )}
            {layout.summary && (
              <th className="duration" scope="col">
                {k === today ? 'היום' : week ? 'השבוע' : 'סיכום'}
              </th>
            )}
            {layout.streak && (
              <th className="streak-column" scope="col" title="מספר הימים המתוכננים שהושלמו ברצף">
                רצף
              </th>
            )}
            <th className="tools-head" scope="col">
              <span className="sr-only">פעולות</span>
            </th>
          </tr>
        </thead>
        <tbody>
          {rows.map(({ a, detail, streak }, i) => {
            const group = divider(a)
            return (
              <Fragment key={a.id}>
                {group && (!i || divider(rows[i - 1].a) !== group) && (
                  <tr className="group-row">
                    <th colSpan={days.length + 2 + Number(layout.summary) + Number(layout.streak)}>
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
                      k === today && stats.entry(a.id, k).done && 'completed-row',
                      user.prefs?.highlightRun &&
                        (user.timer?.id === a.id || user.others?.some((x) => x.id === a.id)) &&
                        'live-row',
                    ]
                      .filter(Boolean)
                      .join(' ')}
                  >
                    <th scope="row">
                      <ActivityName a={a} k={k} dayView={!week} summary={detail} streak={streak} />
                    </th>
                    {days.map((day) => (
                      <td key={day} className={week ? getClass(day) : ''}>
                        <Toggle a={a} k={day} />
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
                            aria-label={'רצף של ' + streak + (weeklyTarget(user, a, k) ? ' שבועות' : ' ימים')}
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
                  </tr>
                )}
              </Fragment>
            )
          })}
        </tbody>
        {!!activities.length && (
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
                    {d <= today && count > 0 ? (
                      <div className="complete">
                        <b dir="ltr">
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
              {layout.summary && (
                <td className="duration" dir="ltr">
                  {activities.some(timed)
                    ? clock(weeklyTotal ? sum(days.map(stats.total)) : stats.total(k))
                    : null}
                </td>
              )}
              {layout.streak && <td className="streak-column" />}
              <td className="tools">
                <button className="text-btn" onClick={() => open({ kind: 'manage' })}>
                  ניהול
                </button>
              </td>
            </tr>
          </tfoot>
        )}
      </table>
      {!activities.length && !hasActive && (
        <div className="empty empty-start">
          <p>אחרי מה נעקוב היום?</p>
          <button className="primary" onClick={() => open({ kind: 'activity' })}>
            הוספת פעילות ראשונה
          </button>
          {!!user.activities.length && (
            <button className="text-btn" onClick={() => open({ kind: 'manage' })}>
              החזרה מהארכיון
            </button>
          )}
        </div>
      )}
      {!activities.length && hasActive && (
        <div className="empty">
          {focus && !showAll
            ? 'אין עוד פעילויות להיום'
            : 'אין פעילויות מתוכננות ' + (week ? 'לשבוע הזה' : 'ליום הזה')}
          <button className="text-btn" onClick={() => open({ kind: 'manage' })}>
            ניהול פעילויות
          </button>
        </div>
      )}
    </div>
  )
}
function Month() {
  const { anchor, stats, today, setDate } = useLife()
  const days = range(anchor, 'month')
  return (
    <div className="month">
      {weekdays.map((d) => (
        <b key={d}>{d}</b>
      ))}
      {days.map((k, i) => {
        const { count, done } = stats.progress(k)
        return (
          <button
            key={k}
            className={k === today ? 'now' : k > today ? 'later' : ''}
            onClick={() => setDate(k, 'day')}
            style={i === 0 ? { gridColumnStart: dateOf(k).getDay() + 1 } : undefined}
            aria-label={fullDate(k)}
          >
            <strong>{i + 1}</strong>
            {k <= today && (count > 0 || stats.total(k) > 0) && (
              <>
                <span dir="ltr">
                  {done}/{count}
                </span>
                <small dir="ltr">{clock(stats.total(k))}</small>
              </>
            )}
          </button>
        )
      })}
    </div>
  )
}
export function Tracker() {
  const { period, user, anchor, setDate } = useLife()
  const finger = useRef<{ x: number; y: number } | null>(null)
  const swiping = !!user.prefs?.swipe && period === 'week'
  const chart = !user.prefs?.hideChart && !user.prefs?.bare
  const tool = user.timer ? 'timer' : user.prefs?.bare ? 'none' : (user.layout ?? defaultLayout).tool
  return (
    <div
      className={[
        'dashboard',
        tool === 'none' && 'no-tool',
        !chart && 'no-chart',
        'order-' + (user.prefs?.order || 'default'),
      ]
        .filter(Boolean)
        .join(' ')}
    >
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
        <PeriodBar />
        {period === 'month' ? <Month /> : <Grid key={anchor + period + String(user.prefs?.delayDone)} />}
      </section>
      <aside>
        {tool === 'shortcuts' ? (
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
        {chart && <Chart />}
      </aside>
    </div>
  )
}
