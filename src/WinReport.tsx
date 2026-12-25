import { useState, type CSSProperties } from 'react'
import {
  ArrowLeftRight,
  ChartNoAxesColumn,
  ChartPie,
  ChevronDown,
  ChevronLeft,
  Flame,
  Star,
  TrendingUp,
  X,
} from 'lucide-react'
import { addDays, counted, dateOf, range, repetitions, shortDays, sum, type Activity } from '../model.ts'
import { Badge, fullDate, tinted, useLife } from './common'
import { compactTime, WinScene } from './Achievements'
import { DayPanel, Here } from './DayPanel'
import { YearEntry } from './Year'
import { achievements, highlightFor, pagesLabel, weekFacts, inDays } from './achievementData'
import { activeDay, completions, fullDay, spoken, amountOf } from './proud'

// One picture of the period and one list. Every completion is a brick in the color of its activity.
export function WinReport({
  rollingStart,
  selectWeek,
}: {
  rollingStart?: string
  selectWeek: (day: string) => void
}) {
  const { user, stats, today, anchor, period, go, setDate } = useLife()
  const showTime = !user.prefs?.hideDailyTotal
  const interval = rollingStart
    ? Array.from({ length: 7 }, (_, i) => addDays(rollingStart, i))
    : range(anchor, period)
  const days = interval.filter((k) => k <= today)
  const data = achievements(user, stats, days)
  const measured = showTime && data.ms >= 60000
  const scope = period + anchor + rollingStart
  const [timeWanted, wantTime] = useState(false)
  const [round, showRound] = useState(false)
  // What is open belongs to the period on screen.
  const [state, setState] = useState({ scope, id: '', history: '', day: '', moments: false, insight: false })
  const now =
    state.scope === scope ? state : { scope, id: '', history: '', day: '', moments: false, insight: false }
  const set = (values: Partial<typeof state>) => setState({ ...now, scope, ...values })
  const byTime = measured && (timeWanted || period === 'day')
  const ring = period === 'day' ? measured : round
  const rows = data.rows
    .map((row) => ({ ...row, value: byTime ? row.ms : row.times }))
    .filter((row) => row.times || row.ms >= 60000)
    .sort((a, b) => b.value - a.value || b.times - a.times || b.ms - a.ms)
  const drawn = rows.filter((r) => r.value > 0)
  const total = sum(drawn.map((r) => r.value))
  const focus = drawn.find((r) => r.a.id === now.id)
  const active = days.filter((d) => activeDay(user, stats, d))
  const insight = days.length ? highlightFor(user, stats, days, today) : undefined
  const month = days.includes(today) ? ' החודש' : ' בחודש הזה'
  const story =
    period === 'month' && data.pages >= 100
      ? { a: insight?.a, text: pagesLabel(data.pages) + month, streak: 0, record: false }
      : insight
  const value = (day: string, a: Activity) =>
    day > today ? 0 : byTime ? stats.time(a.id, day) : Number(stats.entry(a.id, day).done)
  const buckets =
    period === 'month'
      ? interval.reduce<string[][]>((out, day) => {
          if (!out.length || !dateOf(day).getDay()) out.push([])
          out[out.length - 1].push(day)
          return out
        }, [])
      : interval.map((d) => [d])
  const columns = buckets.map((ds) => {
    const items = drawn.map(({ a }) => ({ a, v: sum(ds.map((d) => value(d, a))) })).filter((s) => s.v)
    const n = sum(items.filter(({ a }) => !focus || a === focus.a).map((s) => s.v))
    return { ds, items, n, total: sum(items.map((s) => s.v)) }
  })
  const peak = Math.max(1, ...columns.map((c) => c.total))
  const flip = () => {
    wantTime(!byTime)
    set({ id: '' })
  }
  const nothing = !rows.length
  if (nothing) {
    const fresh = !Object.keys(user.log).length
    return (
      <div className="flow-stats win-report" data-empty>
        <p>
          {fresh
            ? 'הנתונים הראשונים יופיעו אחרי הסימון הראשון'
            : anchor > today
              ? 'התקופה הזאת עוד לפנינו'
              : 'אין סימונים בתקופה הזאת'}
        </p>
        <button className="soft-button" onClick={() => setDate(today, 'day')}>
          להיום שלי <ChevronLeft size={16} />
        </button>
        <YearEntry season={false} />
      </div>
    )
  }
  let offset = 0
  const heading = (
    <div className="chart-tools">
      <button
        className="chart-total"
        disabled={!focus && !measured}
        onClick={() => (focus ? set({ id: '' }) : flip())}
        aria-label={focus ? 'כל הפעילויות' : 'החלפת מדד בתרשים'}
      >
        <strong>
          {byTime ? spoken(focus?.value ?? total) : <b>{focus?.value ?? data.count}</b>}
          {!byTime && <span>{(focus?.value ?? data.count) === 1 ? 'השלמה' : 'השלמות'}</span>}
          {focus && <X size={17} />}
        </strong>
        <small>
          {focus
            ? focus.a.name
            : [
                period === 'day' ? '' : inDays(active.length),
                byTime ? completions(data.count) : measured ? spoken(data.ms) : '',
              ]
                .filter(Boolean)
                .join(' · ')}
        </small>
      </button>
      {period !== 'day' && (
        <>
          <button aria-label="גרף עמודות" aria-pressed={!round} onClick={() => showRound(false)}>
            <ChartNoAxesColumn size={20} />
          </button>
          <button aria-label="תרשים טבעת" aria-pressed={round} onClick={() => showRound(true)}>
            <ChartPie size={20} />
          </button>
        </>
      )}
    </div>
  )
  const chart = ring ? (
    <div className="flow-wheel">
      <svg viewBox="0 0 220 220" className="win-strip" aria-hidden="true" fill="none">
        {drawn.map(({ a, value }) => {
          const size = (value / total) * 100
          const gap = drawn.length === 1 ? 0 : Math.min(0.9, size * 0.18)
          const start = offset + gap / 2
          offset += size
          return (
            <circle
              key={a.id}
              r="97"
              cx="110"
              cy="110"
              transform="rotate(-90 110 110)"
              pathLength="100"
              {...tinted(a)}
              strokeDasharray={size - gap + ' 100'}
              strokeDashoffset={-start}
              strokeWidth={focus?.a.id === a.id ? 26 : 20}
              onClick={() => set({ id: a.id === now.id ? '' : a.id })}
            />
          )
        })}
      </svg>
      <button
        className="flow-center"
        aria-live="polite"
        disabled={!focus}
        aria-label={focus ? focus.a.name + ' · כל הפעילויות' : undefined}
        onClick={() => set({ id: '' })}
      >
        <strong dir="ltr">
          {byTime ? compactTime(focus?.value ?? total, user.prefs?.preciseTotal) : (focus?.value ?? total)}
        </strong>
        <span>{focus?.a.name || (byTime ? 'שעות פעילות' : 'השלמות')}</span>
        {focus && <bdi>{Math.round((focus.value / total) * 100)}%</bdi>}
      </button>
    </div>
  ) : period === 'day' ? null : (
    <div className="moment-graph bricks" data-period={period} data-focus={!!focus || undefined}>
      {columns.map(({ ds, items, n, total }, i) => {
        const day = ds[0],
          last = ds[ds.length - 1]
        const label =
          period === 'month'
            ? dateOf(day).getDate() + (day === last ? '' : '–' + dateOf(last).getDate())
            : shortDays[dateOf(day).getDay()]
        const name = fullDate(day) + (period === 'month' ? ' עד ' + fullDate(last) : '')
        return (
          <button
            key={day}
            aria-label={name + (n ? ' · ' + (byTime ? spoken(n) || 'פחות מדקה' : completions(n)) : '')}
            aria-expanded={period === 'week' && n ? now.day === day : undefined}
            disabled={day > today || !total}
            data-now={ds.includes(today) || undefined}
            onClick={() => (period === 'month' ? selectWeek(day) : set({ day: now.day === day ? '' : day }))}
          >
            {n > 0 && <bdi dir="ltr">{byTime ? compactTime(n) : n}</bdi>}
            {period === 'week' && !byTime && !focus && fullDay(user, stats, day, today) && (
              <Star className="gold-star" size={11} fill="currentColor" />
            )}
            {total > 0 && (
              <span style={{ height: Math.max(5, (74 * total) / peak) + '%', '--i': i } as CSSProperties}>
                {items.map(({ a, v }) => (
                  <i
                    key={a.id}
                    data-rest={(focus && focus.a !== a) || undefined}
                    {...tinted(a)}
                    style={{ ...tinted(a).style, flexGrow: v }}
                  />
                ))}
              </span>
            )}
            <small dir="ltr">{label}</small>
          </button>
        )
      })}
    </div>
  )
  const week = weekFacts(user, stats, anchor, today)
  return (
    <div className="flow-stats win-report">
      <div className="report-chart">
        {heading}
        {chart}
        {now.day && <DayPanel day={now.day} close={() => set({ day: '' })} />}
      </div>
      <div className="report-list">
        {story && (
          <div {...(story.a ? tinted(story.a) : {})}>
            <button
              className="flow-insight"
              aria-expanded={now.insight}
              onClick={() => (story.a ? set({ insight: !now.insight }) : go('journal'))}
            >
              {story.streak ? <Flame size={19} /> : <TrendingUp size={19} />}
              <span>{story.text}</span>
              {story.record && <Star className="gold-star" size={14} fill="currentColor" />}
              <ChevronDown size={16} />
            </button>
            {now.insight && story.a && (
              <Here modal={{ kind: 'history', id: story.a.id }} close={() => set({ insight: false })} />
            )}
          </div>
        )}
        <div className="flow-line">
          <h2>לפי פעילות</h2>
          {measured && period !== 'day' && (
            <button onClick={flip} aria-label="החלפת מדד לפי פעילות">
              {byTime ? 'זמן' : 'השלמות'} <ArrowLeftRight size={15} />
            </button>
          )}
        </div>
        {rows.map(({ a, times, ms, pages, value }) => {
          const reps = counted(a) ? sum(days.map((d) => repetitions(stats.entry(a.id, d)))) : 0
          const time = showTime && ms >= 60000 ? spoken(ms) : ''
          const shown =
            byTime && time ? time : times ? (period === 'day' ? 'הושלם' : completions(times)) : time
          const detail = [
            byTime && time && times ? (period === 'day' ? 'הושלם' : completions(times)) : '',
            !byTime && shown !== time ? time : '',
            pages ? pagesLabel(pages) : '',
            reps ? amountOf(reps, a.unit) : '',
          ].filter(Boolean)
          return (
            <div className="report-item" key={a.id} {...tinted(a)}>
              <div>
                <button
                  className="flow-row"
                  aria-pressed={now.id === a.id}
                  onClick={() => set({ id: now.id === a.id ? '' : a.id })}
                >
                  <Badge item={a} />
                  <span>
                    <b>{a.name}</b>
                    {detail.length > 0 && <small>{detail.join(' · ')}</small>}
                  </span>
                  <strong>{shown}</strong>
                  <i aria-hidden="true">
                    <i style={{ width: (100 * value) / Math.max(1, drawn[0]?.value || 1) + '%' }} />
                  </i>
                </button>
                <button
                  className="icon"
                  aria-label={'ההיסטוריה של ' + a.name}
                  aria-expanded={now.history === a.id}
                  onClick={() => set({ history: now.history === a.id ? '' : a.id })}
                >
                  <ChevronDown size={18} />
                </button>
              </div>
              {now.history === a.id && (
                <Here
                  modal={
                    period === 'day'
                      ? { kind: 'entry', id: a.id, day: anchor }
                      : { kind: 'history', id: a.id }
                  }
                  close={() => set({ history: '' })}
                />
              )}
            </div>
          )
        })}
      </div>
      {!user.prefs?.hideMoments && days.length > 0 && week.count > 0 && (
        <div className="report-moments">
          {now.moments ? (
            <Here modal={{ kind: 'moments', day: anchor }} close={() => set({ moments: false })} />
          ) : (
            <button className="moments-card" onClick={() => set({ moments: true })}>
              <span className="flow-scene">
                <WinScene count={week.count} rate={week.rate} wide />
              </span>
              <span>
                <b>הרגעים שלי השבוע</b>
                <small>{completions(week.count)}</small>
              </span>
              <ChevronDown size={18} />
            </button>
          )}
        </div>
      )}
      <YearEntry season={false} />
    </div>
  )
}
