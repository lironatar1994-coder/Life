import { WeeklyCoach } from './HorizonTools'
import { ActivityRing, BookCard, JournalSteps } from './FlowReports'
import { WinReport } from './WinReport'
import { YearEntry } from './Year'
import { Diary } from './Diary'
import { WinTotals } from './Achievements'
import { achievements, pagesRead, tint } from './achievementData'
import { ActivityFilter } from './ActivityPicker'
import { Insights } from './Measurements'
import { Fragment, useRef, useState } from 'react'
import { CheckCheck, ChevronLeft, Clock3, NotebookPen, Search, Timer, X } from 'lucide-react'
import {
  addDays,
  flowOn,
  glowOn,
  horizonOn,
  defaultLayout,
  timed,
  planned,
  sessionLabel,
  repetitions,
  adjustedTarget,
  clock,
  dateOf,
  hasNote,
  range,
  sum,
  shortDays,
  type Activity,
} from '../model.ts'
import { completions, amountOf } from './proud'
import { Badge, readableTime, fullDate, PeriodBar, useLife } from './common'

export function Reports() {
  const { user, today, stats, period, anchor, setDate, open, rollingReport } = useLife()
  const rhythm = !user.prefs?.classicView && !user.prefs?.previousLook
  const days = range(anchor, period)
  const [mode, setMode] = useState((user.layout ?? defaultLayout).graph)
  const [expanded, setExpanded] = useState(false)
  const horizon = horizonOn(user.prefs)
  const showcase = horizon && !user.prefs?.plainStats
  const ring =
    showcase &&
    flowOn(user.prefs) &&
    !user.prefs?.plainRing &&
    !user.prefs?.hideDayProgress &&
    !user.prefs?.hideDailyTotal
  const glow = showcase && glowOn(user.prefs) && !user.prefs?.plainRing && !user.prefs?.hideDayProgress
  const inline = ring && !!user.prefs?.inlineCharts
  const [rolling, roll] = useState(!!rollingReport)
  const rollingStart =
    inline && !expanded && rolling && period === 'week'
      ? addDays(anchor > today ? today : anchor, -6)
      : undefined
  const totals = days.map(stats.total)
  const total = sum(totals)
  // Without measured time there is nothing to show but what was done.
  const progressMode = mode === 'progress' || !total
  const progress = days.map(stats.progress)
  const pastDays = days.filter((k) => k <= today)
  const ratio = (n: number, base: number) => (base ? Math.round((n / base) * 100) : 0)
  const heights = progressMode ? progress.map((p) => ratio(p.done, p.count)) : totals
  const max = progressMode ? 100 : Math.max(...totals, 1)
  const textAt = (i: number) => (progressMode ? heights[i] + '%' : clock(totals[i]))
  const barLabel = (i: number) => {
    if (progressMode) return textAt(i)
    if (totals[i] > 0 && totals[i] < 60000) return '<1′'
    return clock(totals[i]).slice(0, -3)
  }
  const rows = user.activities
    .map((a) => ({
      a,
      expected:
        (period === 'week' && pastDays.length ? adjustedTarget(user, a, days[6]) : 0) ||
        pastDays.filter((k) => planned(user, a, k)).length,
      ms: sum(days.map((d) => stats.time(a.id, d))),
      km: sum(days.map((d) => stats.entry(a.id, d).km || 0)),
      reps: sum(days.map((d) => stats.entry(a.id, d).reps ?? Number(stats.entry(a.id, d).done))),
      times: days.filter((d) => stats.entry(a.id, d).done).length,
    }))
    .filter((r) => !r.a.archived || r.ms || r.times || r.reps)
    .sort((a, b) => (progressMode ? b.times - a.times : b.ms - a.ms))
  const visibleRows = rows.filter(({ a, ms }) => !horizon || progressMode || expanded || timed(a) || ms)
  const overall = sum(rows.map((r) => r.expected))
  const completed = sum(rows.map((r) => Math.min(r.expected, r.times)))
  const [focus, highlight] = useState('')
  const detailGrid = useRef<HTMLDivElement>(null)
  return (
    <section className="panel reports" data-inline={inline || undefined} data-glow={glow || undefined}>
      {glow && !expanded && <YearEntry season />}
      <PeriodBar rollingStart={rollingStart} roll={inline && !expanded ? roll : undefined} />
      {user.prefs?.insights && <Insights key={period + anchor + rollingStart} start={rollingStart} />}
      {glow && !expanded && (
        <WinReport
          rollingStart={rollingStart}
          selectWeek={(day) => {
            roll(false)
            setDate(day, 'week')
          }}
        />
      )}
      {ring && !glow && (!inline || !expanded) && (
        <ActivityRing
          key={inline ? 'inline' : period + anchor}
          rollingStart={rollingStart}
          selectWeek={(day) => {
            roll(false)
            setDate(day, 'week')
          }}
          initialCount={progressMode}
          change={(n) => setMode(n ? 'progress' : 'time')}
        />
      )}
      {inline && (
        <button
          className="flow-chart"
          aria-expanded={expanded}
          onClick={() => {
            setExpanded(!expanded)
            requestAnimationFrame(() => window.scrollTo({ top: 0, behavior: 'instant' }))
          }}
        >
          {expanded ? 'חזרה לתרשים' : 'דוח מפורט לפי תקופה'}
          <ChevronLeft size={15} />
        </button>
      )}
      {ring && !glow && !inline && !expanded && (
        <button
          className="flow-chart"
          onClick={() => {
            setExpanded(true)
            requestAnimationFrame(() =>
              detailGrid.current?.scrollIntoView({ block: 'start', behavior: 'instant' }),
            )
          }}
          aria-expanded={false}
        >
          הצגת גרף
        </button>
      )}
      {(ring || glow) &&
        !expanded &&
        (user.prefs?.coaching || user.prefs?.suggestRoutine) &&
        days.includes(today) && <WeeklyCoach key={user.uid + today} />}
      {showcase && !glow && pastDays.length > 0 && (
        <>
          {!ring && !user.prefs?.hideDayProgress && !user.prefs?.hideDailyTotal && (
            <WinTotals data={achievements(user, stats, pastDays)} />
          )}
          <div className="win-links report-links">
            {period === 'day' && (
              <button onClick={() => open({ kind: 'wins', day: anchor })}>
                <CheckCheck size={17} />
                סיכום היום
              </button>
            )}
            {!user.prefs?.hideMoments && (
              <button onClick={() => open({ kind: 'moments', day: anchor })}>
                <NotebookPen size={17} />
                הרגעים שלי השבוע
                <ChevronLeft size={16} />
              </button>
            )}
          </div>
        </>
      )}
      {(glow ? expanded : !ring || expanded) && (
        <div
          ref={detailGrid}
          className="report-grid"
          data-expanded={expanded}
          data-wins={(showcase && pastDays.length > 0) || undefined}
        >
          <div className="summary" data-time={!progressMode || undefined}>
            {total > 0 && (
              <div className="segments report-metric">
                <button aria-pressed={!progressMode} onClick={() => setMode('time')}>
                  <Clock3 size={16} /> זמן כולל
                </button>
                <button aria-pressed={progressMode} onClick={() => setMode('progress')}>
                  <CheckCheck size={16} /> השלמה
                </button>
              </div>
            )}
            <strong dir={horizon && !progressMode && !user.prefs?.preciseTotal ? 'rtl' : 'ltr'}>
              {progressMode
                ? ratio(completed, overall) + '%'
                : horizon && !user.prefs?.preciseTotal
                  ? readableTime(total)
                  : clock(total)}
            </strong>
            <p>
              <CheckCheck size={19} />
              הושלמו {completed} מתוך {overall} פעילויות
            </p>
            {horizon && !inline && (
              <button
                className="hz-chart-toggle"
                aria-expanded={expanded}
                onClick={() => setExpanded((v) => !v)}
              >
                {expanded ? 'הסתרת הגרף' : 'הצגת גרף'} <ChevronLeft size={15} />
              </button>
            )}
            {period === 'day' ? (
              <div
                className="wheel"
                style={{
                  background: progressMode
                    ? `conic-gradient(var(--brand) ${ratio(completed, overall)}%,var(--line) 0)`
                    : donut(rows, total),
                }}
              >
                <div>{progressMode ? <CheckCheck size={34} /> : <Timer size={34} />}</div>
              </div>
            ) : (
              <div className="history">
                <span>
                  {days.includes(focus)
                    ? fullDate(focus)
                    : progressMode
                      ? 'אחוז השלמה לפי יום'
                      : 'זמן לפי יום'}{' '}
                  {days.includes(focus) && <b dir="ltr">{textAt(days.indexOf(focus))}</b>}
                </span>
                <div className="bars" onMouseLeave={() => highlight('')}>
                  {days.map((k, i) => (
                    <button
                      key={k}
                      className={'bar-col ' + ((focus || today) === k ? 'focus' : '')}
                      onClick={() => setDate(k, 'day')}
                      onMouseEnter={() => highlight(k)}
                      onFocus={() => highlight(k)}
                      onBlur={() => highlight('')}
                      aria-label={fullDate(k) + ' ' + textAt(i)}
                    >
                      <span className="plot">
                        <i style={{ height: (heights[i] / max) * 100 + '%' }}>
                          {rhythm && period === 'week' && k <= today && (
                            <bdi aria-hidden="true" dir="ltr">
                              {barLabel(i)}
                            </bdi>
                          )}
                        </i>
                      </span>
                      <span>
                        {period === 'week' ? shortDays[dateOf(k).getDay()] : i % 5 === 0 ? i + 1 : ' '}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
          <div className="breakdown">
            {user.features?.review && period === 'week' && pastDays.length > 0 && (
              <button className="text-btn review-open" onClick={() => open({ kind: 'review', day: anchor })}>
                סיכום שבועי
                <ChevronLeft size={16} />
              </button>
            )}
            <h2>{progressMode ? 'עמידה ביעדים' : 'סיכום לפי פעילות'}</h2>
            {visibleRows.map(({ a, ms, times, reps, expected, km }) => (
              <button
                className={'report-row ' + a.color}
                key={a.id}
                onClick={() =>
                  open(
                    period === 'day'
                      ? { kind: 'entry', id: a.id, day: anchor }
                      : { kind: 'history', id: a.id },
                  )
                }
                disabled={days[0] > today}
              >
                <Badge item={a} />
                <span className="report-name">
                  <b>{a.name}</b>
                  <small>
                    {a.tracking === 'count'
                      ? amountOf(reps, a.unit)
                      : a.repeatLimit || (a.goal || 1) > 1 || reps > times
                        ? 'ביצועים · ' + reps
                        : period === 'day'
                          ? times
                            ? 'הושלמה'
                            : 'טרם הושלמה'
                          : times === 1
                            ? 'יום פעילות אחד'
                            : times + ' ימי פעילות'}
                    {km > 0 && ' · ' + +km.toFixed(3) + ' ק״מ'}
                  </small>
                </span>
                <span className="line" data-empty={(!progressMode && !ms) || undefined}>
                  <i
                    style={{
                      ...(showcase ? { background: tint(a) } : {}),
                      width: (progressMode ? Math.min(100, ratio(times, expected)) : ratio(ms, total)) + '%',
                    }}
                  />
                </span>
                <strong dir={horizon && !progressMode && !user.prefs?.preciseTotal ? 'rtl' : 'ltr'}>
                  {progressMode
                    ? times + '/' + expected
                    : ms
                      ? horizon && !user.prefs?.preciseTotal
                        ? readableTime(ms)
                        : clock(ms)
                      : times
                        ? completions(times)
                        : '—'}
                </strong>
                <ChevronLeft size={16} />
              </button>
            ))}
            {(user.prefs?.coaching || user.prefs?.suggestRoutine) && days.includes(today) && (
              <WeeklyCoach key={user.uid + today} />
            )}
            {!visibleRows.length && (
              <div className="empty">
                {rows.length
                  ? 'אין מדידות זמן בטווח הזה. אפשר לבחור השלמה כדי לראות את כל הפעילויות.'
                  : 'עדיין אין פעילויות בטווח הזה'}
              </div>
            )}
          </div>
        </div>
      )}
    </section>
  )
}
function donut(rows: { a: Pick<Activity, 'color'>; ms: number }[], total: number) {
  let degree = 0
  if (!total) return 'var(--line)'
  return (
    'conic-gradient(' +
    rows
      .filter((row) => row.ms)
      .map(({ a, ms }) => {
        const start = degree
        degree += (ms / total) * 360
        return `${tint(a)} ${start}deg ${degree}deg`
      })
      .join(',') +
    ')'
  )
}

export function Journal() {
  const p = useLife().user.prefs
  // The diary of what was done. Choosing the earlier journal options brings the earlier journal back.
  return glowOn(p) && !p?.plainNotes && !p?.plainBooks && !p?.flatJournal ? <Diary /> : <Notes />
}
function Notes() {
  const { user, open, today } = useLife()
  const [finding, show] = useState(false)
  const input = useRef<HTMLInputElement>(null)
  const grouped = !user.prefs?.classicView && !user.prefs?.flatJournal
  const compact = !user.prefs?.classicView && !user.prefs?.previousLook
  const yesterday = addDays(today, -1)
  const [filter, setFilter] = useState('')
  const [search, setSearch] = useState('')
  const memos = (user.notes || []).filter(
    (m) =>
      (!filter || filter === 'general') &&
      [m.text, m.day, fullDate(m.day)].join(' ').toLowerCase().includes(search.trim().toLowerCase()),
  )
  const notes = Object.keys(user.log)
    .sort()
    .reverse()
    .flatMap((day) =>
      user.activities.flatMap((a) => {
        const e = user.log[day][a.id]
        if (
          !hasNote(e) ||
          (filter && a.id !== filter) ||
          ![e.book, e.page, e.note, a.name, day, fullDate(day), ...(e.runs?.map((r) => r.note) || [])]
            .join(' ')
            .toLowerCase()
            .includes(search.trim().toLowerCase())
        )
          return []
        return [{ a, day, e }]
      }),
    )
  const timeline = grouped && horizonOn(user.prefs) && !user.prefs?.plainNotes
  const cards = timeline && flowOn(user.prefs) && !user.prefs?.plainBooks
  const latestBook = new Map<string, string>()
  if (cards)
    for (const day of Object.keys(user.log).sort())
      for (const [id, e] of Object.entries(user.log[day])) if (e.page || e.book) latestBook.set(id, day)
  const todayBooks = notes.filter(({ day, e }) => day === today && pagesRead(e.page) > 0)
  const pages = sum(todayBooks.map(({ e }) => pagesRead(e.page)))
  return (
    <section className="panel journal" data-timeline={timeline || undefined} data-books={cards || undefined}>
      {cards && (
        <button
          className="flow-find"
          aria-label="חיפוש וסינון ביומן"
          aria-expanded={finding}
          onClick={() => {
            if (finding) {
              show(false)
              setSearch('')
            } else {
              show(true)
              requestAnimationFrame(() => input.current?.focus())
            }
          }}
        >
          {finding ? <X size={20} /> : <Search size={19} />}
        </button>
      )}
      <div className="filters" data-collapsed={(cards && !finding) || undefined}>
        <label>
          <Search />
          <input
            ref={input}
            type="search"
            aria-label="חיפוש ביומן"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={compact ? 'חיפוש ביומן' : 'חיפוש בפעילויות ובהערות'}
          />
        </label>
        <ActivityFilter value={filter} change={setFilter} journal />
      </div>
      {timeline && !cards && pages > 0 && (
        <button className="reading-win" onClick={() => open({ kind: 'wins', day: today })}>
          <strong>{pages === 1 ? 'עמוד אחד היום' : pages + ' עמודים היום'}</strong>
          {todayBooks.length === 1 && (
            <span>
              {todayBooks[0].e.book || todayBooks[0].a.name} · עמ׳ <bdi dir="ltr">{todayBooks[0].e.page}</bdi>
            </span>
          )}
          <ChevronLeft size={18} />
        </button>
      )}
      {filter && compact && (
        <button className="kc-clear-filter" aria-label="הסרת סינון לפי פעילות" onClick={() => setFilter('')}>
          <span>
            {filter === 'general' ? 'הערות כלליות' : user.activities.find((a) => a.id === filter)?.name}
          </span>
          <X size={15} />
        </button>
      )}
      {[...memos, ...notes]
        .sort((a, b) => b.day.localeCompare(a.day))
        .map((row, index, entries) => {
          const heading =
            grouped && entries[index - 1]?.day !== row.day ? (
              <h2 className="kc-log-date">
                {row.day === today ? 'היום' : row.day === yesterday ? 'אתמול' : fullDate(row.day)}
                {cards &&
                  (row.day === today || row.day === yesterday) &&
                  ' · ' + dateOf(row.day).toLocaleDateString('he-IL', { day: 'numeric', month: 'long' })}
              </h2>
            ) : null
          if ('text' in row)
            return (
              <Fragment key={row.id}>
                {heading}
                <button
                  className="journal-entry"
                  onClick={() => open({ kind: 'instant', memo: row.id, action: 'note' })}
                >
                  <NotebookPen size={21} />
                  <div>
                    <h3>הערה כללית {!grouped && <small>{fullDate(row.day)}</small>}</h3>
                    <p>{row.text}</p>
                  </div>
                  <span />
                  <ChevronLeft />
                </button>
              </Fragment>
            )
          const { a, day, e } = row
          if (
            cards &&
            (e.page || e.book) &&
            (a.icon === 'read' || pagesRead(e.page) > 0 || !!(e.book && e.page))
          )
            return (
              <Fragment key={day + a.id}>
                {heading}
                <BookCard a={a} e={e} day={day} latest={latestBook.get(a.id) === day} />
              </Fragment>
            )
          return (
            <Fragment key={day + a.id}>
              {heading}
              <button className="journal-entry" onClick={() => open({ kind: 'entry', id: a.id, day })}>
                <Badge item={a} />
                <div>
                  <h3>
                    {a.name} {!grouped && <small>{fullDate(day)}</small>}
                    {a.repeatLimit && <small> · {sessionLabel(repetitions(e))}</small>}
                  </h3>
                  {(e.book || e.page) && (
                    <strong>
                      {e.book}
                      {e.book && e.page ? ' · ' : ''}
                      {e.page && (
                        <>
                          {grouped ? 'עמ׳ ' : ''}
                          <bdi dir={/^\s*\d/.test(e.page) ? 'ltr' : 'auto'}>{e.page}</bdi>
                        </>
                      )}
                    </strong>
                  )}
                  {e.note && <p>{e.note}</p>}
                  {e.runs
                    ?.filter((r) => !!r.note)
                    .map((r) => (
                      <p key={r.key}>
                        {r.note} · <bdi>{clock(r.ms)}</bdi>
                      </p>
                    ))}
                </div>
                <span>
                  {e.ms ? (
                    <bdi title={clock(e.ms)}>
                      {grouped && !user.prefs?.preciseTotal ? readableTime(e.ms) : clock(e.ms)}
                    </bdi>
                  ) : a.tracking === 'count' ? (
                    (e.reps || 0) + ' ' + a.unit
                  ) : (
                    ''
                  )}
                </span>
                <ChevronLeft />
              </button>
              {cards && user.prefs?.journalSteps && day === today && <JournalSteps a={a} e={e} />}
            </Fragment>
          )
        })}
      {cards && !search && !filter && (!user.prefs?.journalSteps || user.prefs.fastAdd) && (
        <button className="flow-chart" onClick={() => open({ kind: 'instant', action: 'note' })}>
          + הערה חדשה
        </button>
      )}
      {!memos.length && !notes.length && (
        <div className="empty">
          <NotebookPen />
          {search || filter ? 'לא נמצאו הערות מתאימות' : 'כאן יופיעו ההערות שלך'}
          {!search && !filter && <small>אפשר להוסיף הערה בלחיצה על שם הפעילות בטבלה.</small>}
        </div>
      )}
    </section>
  )
}
