import {
  Check,
  CirclePlay,
  NotebookPen,
  StickyNote,
  Pause,
  Play,
  Plus,
  Timer,
  ChevronDown,
  Square,
  RotateCcw,
  ArrowLeft,
  Clock3,
  ListChecks,
  CirclePause,
} from 'lucide-react'
import { useState } from 'react'
import {
  allDays,
  addDays,
  dateOf,
  range,
  clock,
  due,
  hasNote,
  weekdays,
  shortDays,
  sum,
  type Activity,
} from '../model.ts'
import { Badge, fullDate, PeriodBar, pictures, shortDate, useLife } from './common'

export function Stopwatch({ compact = false }: { compact?: boolean }) {
  const { user, act, elapsed, play, open, busy } = useLife()
  const t = user.timer
  const item = user.activities.find((a) => a.id === user.selected)
  const Icon = item ? pictures[item.icon] : Plus
  const running = !!t && t.start !== null
  const toggle = () => (item ? play(item.id) : open({ kind: 'activity' }))
  if (compact && !t) return null
  return (
    <section className={'stopwatch' + (compact ? ' compact' : '')} aria-label="סטופר">
      <div className="watch-top">
        {!compact && (
          <h2>
            <Timer size={21} />
            סטופר
          </h2>
        )}
        <button
          className="choose"
          aria-label={'בחירת פעילות לסטופר, ' + (item?.name || '')}
          onClick={() => open({ kind: 'select' })}
        >
          <Icon size={17} />
          <span>{item?.name || 'בחירת פעילות'}</span>
          <ChevronDown size={16} />
        </button>
      </div>
      <div className="digits" dir="ltr" role="timer" aria-label="זמן במדידה הנוכחית">
        {clock(elapsed)}
      </div>
      <div className="watch-buttons">
        {t && (
          <button
            className="reset"
            title="ביטול המדידה"
            aria-label="ביטול המדידה"
            onClick={() => open({ kind: 'discard' })}
          >
            <RotateCcw size={17} />
          </button>
        )}
        <button
          className="start"
          onClick={toggle}
          disabled={busy}
          aria-label={running ? 'השהיה' : t ? 'המשך' : 'התחלה'}
        >
          {running ? <Pause size={16} fill="currentColor" /> : <Play size={16} fill="currentColor" />}
          <span>{running ? 'השהיה' : t ? 'המשך' : 'התחלה'}</span>
        </button>
        {t && (
          <button
            className="stop"
            disabled={busy}
            onClick={() => act({ op: 'stop' }, 'הזמן נשמר ביומן')}
            aria-label="סיום ושמירה"
            title="סיום ושמירה"
          >
            <Square size={13} fill="currentColor" />
            <span>סיום</span>
          </button>
        )}
      </div>
    </section>
  )
}

function Chart() {
  const { stats, today, go } = useLife()
  const days = allDays.map((i) => addDays(today, i - 6))
  const [point, setPoint] = useState('')
  const focus = point || today
  const max = Math.max(...days.map(stats.total), 1)
  return (
    <section className="panel chart">
      <div className="chart-heading">
        <h2>
          <Clock3 size={19} />
          {focus === today ? 'זמן פעילות היום' : shortDate(focus)}
        </h2>
        <button onClick={() => go('stats', 'day', today)} className="text-btn">
          פירוט
          <ArrowLeft size={16} />
        </button>
      </div>
      <b className="total-time" dir="ltr">
        {clock(stats.total(focus))}
      </b>
      <div className="bars" aria-label="זמן פעילות בשבעת הימים האחרונים" onMouseLeave={() => setPoint('')}>
        {days.map((k) => (
          <button
            key={k}
            className={'bar-col ' + (focus === k ? 'focus' : '')}
            aria-label={fullDate(k) + ' ' + clock(stats.total(k))}
            onFocus={() => setPoint(k)}
            onBlur={() => setPoint('')}
            onMouseEnter={() => setPoint(k)}
            onClick={() => go('stats', 'day', k)}
          >
            <span className="plot">
              <i style={{ height: (stats.total(k) / max) * 100 + '%' }} />
            </span>
            <span>{today === k ? 'היום' : shortDays[dateOf(k).getDay()]}</span>
          </button>
        ))}
      </div>
    </section>
  )
}
function Toggle({ a, k }: { a: Activity; k: string }) {
  const { stats, act, today, open } = useLife()
  const e = stats.entry(a.id, k)
  const title = `${a.name}, ${fullDate(k)}`
  const future = k > today
  const goal = a.goal || 1
  const reps = e.reps ?? Number(e.done)
  const off = !due(a, k) && !e.done && !e.ms && !hasNote(e)
  return (
    <button
      className={`checkcell${e.done ? ' done' : ''}${off ? ' off' : ''}`}
      type="button"
      disabled={future}
      aria-pressed={e.done}
      aria-label={goal > 1 ? title + ' · ' + reps + ' מתוך ' + goal : title}
      title={title + (off ? ' · מחוץ לתכנון' : '')}
      onClick={() =>
        goal > 1
          ? reps >= goal
            ? open({ kind: 'entry', id: a.id, day: k })
            : act(
                { op: 'tick', id: a.id, day: k, reps: reps + 1, done: reps + 1 >= goal },
                a.name + ' · ' + (reps + 1) + ' מתוך ' + goal,
              )
          : act({ op: 'tick', id: a.id, day: k, done: !e.done }, e.done ? 'הסימון הוסר' : 'הושלם · ' + a.name)
      }
    >
      <span className="box">
        {goal > 1 && !future && (!off || reps > 0) ? (
          <b
            dir="ltr"
            style={{ fontSize: goal >= 10 ? '10px' : '12px', color: reps >= goal ? 'white' : 'var(--brand)' }}
          >
            {reps >= goal ? '✓' + reps : reps + '/' + goal}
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
  const { open, stats, user, play, today } = useLife()
  const note = hasNote(stats.entry(a.id, k))
  const live = user.timer?.id === a.id && user.timer.start !== null
  const label = live ? 'השהיה' : user.timer?.id === a.id ? 'המשך מדידה' : 'הפעלת סטופר'
  const details = (note ? 'עריכת הערה' : 'הוספת הערה') + ' · ' + a.name
  return (
    <div className="row-actions">
      <button
        className={'icon row-play' + (live ? ' active' : '')}
        aria-label={label + ' · ' + a.name}
        title={label + ' היום · ' + a.name}
        onClick={() => play(a.id)}
        disabled={!!a.archived || k !== today}
      >
        {live ? <CirclePause /> : <CirclePlay />}
      </button>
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
function ActivityName({ a, k, dayView, ms }: { a: Activity; k: string; dayView: boolean; ms: number }) {
  const { open, stats, today } = useLife()
  const e = stats.entry(a.id, k)
  const text = [e.book, e.page, e.note].filter(Boolean).join(' · ')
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
        {dayView && text && <small>{text}</small>}
        {!dayView && (
          <small className="mobile-time" dir="ltr">
            {clock(ms)}
          </small>
        )}
      </span>
    </button>
  )
}
function Grid() {
  const { user, stats, today, anchor, period, setDate, open, go } = useLife()
  const week = period === 'week'
  const days = range(anchor, period)
  const k = days.includes(today) ? today : days.at(-1)! < today ? days.at(-1)! : days[0]
  const weeklyTotal = week && k !== today
  const duration = (id: string) => (weeklyTotal ? sum(days.map((d) => stats.time(id, d))) : stats.time(id, k))
  const activities = user.activities.filter((a) =>
    days.some(
      (d) =>
        (!a.archived && week) ||
        due(a, d) ||
        !!user.log[d]?.[a.id] ||
        (user.timer?.id === a.id && d === today),
    ),
  )
  const getClass = (key: string) => (key === today ? 'current-day' : '')
  return (
    <div className={'sheet ' + (week ? 'weekly' : 'daily')}>
      <table>
        <thead>
          <tr>
            <th scope="col" className="task-head">
              פעילות
            </th>
            {week ? (
              days.map((day, i) => (
                <th key={day} scope="col" className={getClass(day)}>
                  <button className="day-label" title={fullDate(day)} onClick={() => setDate(day, 'day')}>
                    <span className="long">{weekdays[i]}</span>
                    <span className="short">{shortDays[i]}</span>
                    <b>{dateOf(day).getDate()}</b>
                  </button>
                </th>
              ))
            ) : (
              <th scope="col">בוצע</th>
            )}
            <th className="duration" scope="col">
              {k === today ? 'זמן היום' : week ? 'זמן בשבוע' : 'זמן'}
            </th>
            <th className="tools-head" scope="col">
              <span className="sr-only">פעולות</span>
            </th>
          </tr>
        </thead>
        <tbody>
          {activities.map((a) => (
            <tr key={a.id}>
              <th scope="row">
                <ActivityName a={a} k={k} dayView={!week} ms={duration(a.id)} />
              </th>
              {days.map((day) => (
                <td key={day} className={week ? getClass(day) : ''}>
                  <Toggle a={a} k={day} />
                </td>
              ))}
              <td className={'duration' + (user.timer?.id === a.id ? ' measuring' : '')}>
                <button
                  onClick={() =>
                    weeklyTotal ? go('stats', 'week', k) : open({ kind: 'entry', id: a.id, day: k })
                  }
                  disabled={k > today}
                  dir="ltr"
                  title={weeklyTotal ? 'זמן בשבוע' : 'זמן · ' + shortDate(k)}
                >
                  {duration(a.id) ? clock(duration(a.id)) : '—'}
                </button>
              </td>
              <td className="tools">
                <Actions a={a} k={k} />
              </td>
            </tr>
          ))}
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
              <td className="duration" dir="ltr">
                {clock(weeklyTotal ? sum(days.map(stats.total)) : stats.total(k))}
              </td>
              <td className="tools">
                <button className="text-btn" onClick={() => open({ kind: 'manage' })}>
                  ניהול
                </button>
              </td>
            </tr>
          </tfoot>
        )}
      </table>
      {!activities.length && (
        <div className="empty">
          אין פעילויות מתוכננות {week ? 'לשבוע הזה' : 'ליום הזה'}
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
  const { period } = useLife()
  return (
    <div className="dashboard">
      <section className="panel board" aria-label="טבלת מעקב">
        <PeriodBar />
        {period === 'month' ? <Month /> : <Grid />}
      </section>
      <aside>
        <Stopwatch />
        <Chart />
      </aside>
    </div>
  )
}
