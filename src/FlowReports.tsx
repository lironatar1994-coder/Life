import { useState, type CSSProperties } from 'react'
import {
  ArrowLeftRight,
  Check,
  ChevronLeft,
  Flame,
  TrendingUp,
  BookOpen,
  ChartPie,
  ChartNoAxesColumn,
  X,
  Bookmark,
  PenLine,
} from 'lucide-react'
import {
  clock,
  range,
  addDays,
  dateOf,
  shortDays,
  sum,
  counted,
  timed,
  repetitions,
  activeTimer,
  type Entry,
  type Activity,
} from '../model.ts'
import { useLife, Dialog, shortDuration, fullDate, Badge } from './common'
import { compactTime } from './Achievements'
import {
  achievements,
  continuation,
  highlightFor,
  momentHighlight,
  pagesRead,
  tint,
  incrementCommand,
} from './achievementData'

function numberLabel(n: number) {
  return n === 1 ? 'השלמה אחת' : n + ' השלמות'
}

export function ActivityRing({
  initialCount,
  change,
  rollingStart,
  selectWeek,
}: {
  rollingStart?: string
  selectWeek: (day: string) => void
  initialCount: boolean
  change: (count: boolean) => void
}) {
  const { user, stats, today, anchor, period, open, go } = useLife()
  const inline = !!user.prefs?.inlineCharts
  const [bars, showBars] = useState(true)
  const interval = rollingStart
    ? Array.from({ length: 7 }, (_, i) => addDays(rollingStart, i))
    : range(anchor, period)
  const days = interval.filter((k) => k <= today)
  const data = achievements(user, stats, days)
  const scope = period + anchor + rollingStart
  const [selected, setSelected] = useState({ scope, id: '' })
  const selection = scope === selected.scope ? selected.id : ''
  const pick = (id: string) => setSelected({ scope, id })
  const [manual, select] = useState(false)
  const count = initialCount || (!manual && !data.ms && !!data.count)
  const flip = () => {
    select(true)
    change(!count)
  }
  const total = count ? data.count : data.ms
  const list = data.rows
    .map((row) => ({ ...row, value: count ? row.times : row.ms }))
    .filter((row) => row.value)
    .sort((a, b) => b.value - a.value)
  const focus = list.find((r) => r.a.id === selection)
  const insight = inline ? momentHighlight(user, stats, days, today) : highlightFor(user, stats, days, today)
  const top = data.rows.filter((r) => r.ms >= 36000000).sort((a, b) => b.ms - a.ms)[0]
  const month = days.includes(today) ? ' החודש' : ' בחודש הזה'
  const milestone =
    period === 'month' && data.pages >= 100
      ? { text: data.pages + ' עמודים' + month, a: null }
      : period === 'month' && top
        ? { text: top.a.name + ' · ' + Math.floor(top.ms / 3600000) + ' שעות' + month, a: top.a }
        : null
  const story =
    inline && focus
      ? {
          a: focus.a,
          text:
            focus.a.name +
            ' · ' +
            Math.round((focus.value / total) * 100) +
            '% ' +
            (count ? 'מההשלמות' : 'מהזמן'),
        }
      : milestone || insight
  const details = (a: Activity) =>
    open(period === 'day' ? { kind: 'entry', day: anchor, id: a.id } : { kind: 'history', id: a.id })
  const choose = (id: string) => pick(id === selection ? '' : id)
  const duration = (ms: number) => compactTime(ms, user.prefs?.preciseTotal)
  const center = count ? String(focus?.value ?? total) : duration(focus?.value ?? total)
  const secondary = focus
    ? Math.round((focus.value / total) * 100) + '%'
    : count
      ? data.ms
        ? duration(data.ms) + ' שעות'
        : ''
      : numberLabel(data.count)
  let offset = 0
  const value = (day: string, a: Activity) =>
    day > today ? 0 : count ? Number(stats.entry(a.id, day).done) : stats.time(a.id, day)
  const segments = (ds: string[]) =>
    list
      .filter((r) => !focus || r === focus)
      .map(({ a }) => ({ a, v: sum(ds.map((d) => value(d, a))) }))
      .filter((s) => s.v)
  const buckets =
    period === 'month'
      ? interval.reduce<string[][]>((out, day) => {
          if (!out.length || !dateOf(day).getDay()) out.push([])
          out[out.length - 1].push(day)
          return out
        }, [])
      : interval.map((d) => [d])
  const columns =
    inline && bars
      ? period === 'day'
        ? list.map(({ a, value }) => ({
            key: a.id,
            label: <Badge item={a} />,
            name: a.name,
            items: [{ a, v: value }],
            run: () => choose(a.id),
            disabled: false,
          }))
        : buckets.map((ds) => {
            const day = ds[0],
              last = ds[ds.length - 1],
              month = period === 'month'
            const label = month
              ? dateOf(day).getDate() + (day === last ? '' : '–' + dateOf(last).getDate())
              : shortDays[dateOf(day).getDay()]
            return {
              key: day,
              label,
              name: fullDate(day) + (month ? ' עד ' + fullDate(last) : ''),
              items: segments(ds),
              run: () => (month ? selectWeek(day) : go('stats', 'day', day)),
              disabled: day > today,
            }
          })
      : []
  const totals = columns.map((c) => sum(c.items.map((s) => s.v)))
  const peak = Math.max(...totals, 1)
  const topLine = inline && (
    <div className="chart-tools">
      <button
        className="chart-total"
        onClick={() => (focus ? pick('') : flip())}
        aria-label={focus ? 'כל הפעילויות' : 'החלפת מדד בתרשים'}
      >
        <bdi dir="ltr">{center}</bdi>
        <span>{focus?.a.name || (count ? 'השלמות' : 'שעות פעילות')}</span>
        {focus ? <X size={16} /> : <ArrowLeftRight size={16} />}
      </button>
      <button aria-label="תרשים טבעת" aria-pressed={!bars} onClick={() => showBars(false)}>
        <ChartPie size={20} />
      </button>
      <button aria-label="גרף עמודות" aria-pressed={bars} onClick={() => showBars(true)}>
        <ChartNoAxesColumn size={20} />
      </button>
    </div>
  )
  return (
    <div className="flow-stats">
      {topLine}
      {inline && bars ? (
        <div className="moment-graph" data-period={period}>
          {columns.map(({ key, name, items, run, label, disabled }, i) => {
            const n = totals[i],
              text = count ? String(n) : duration(n)
            return (
              <button
                key={key}
                aria-label={name + ' · ' + (count ? numberLabel(n) : clock(n))}
                disabled={disabled}
                onClick={run}
                data-muted={(period === 'day' && focus && focus.a.id !== key) || undefined}
              >
                {n > 0 && (
                  <bdi dir="ltr">
                    {!count && text.length > 5 ? (n < 60000 ? '<1′' : compactTime(n)) : text}
                  </bdi>
                )}
                <span style={{ height: n ? Math.max(4, (72 * n) / peak) + '%' : '3px' }}>
                  {items.map(({ a, v }) => (
                    <i key={a.id} style={{ background: tint(a), flexGrow: v }} />
                  ))}
                </span>
                <small dir="ltr">{label}</small>
              </button>
            )
          })}
        </div>
      ) : (
        <div className="flow-wheel">
          <svg viewBox="0 0 220 220" className="win-strip" aria-hidden="true" fill="none" strokeWidth="18">
            {!total && <circle cx="110" cy="110" r="99" stroke="var(--win-panel)" />}
            {list.map(({ a, value }) => {
              const size = (value / total) * 100
              const gap = list.length === 1 ? 0 : Math.min(0.9, size * 0.18)
              const start = offset + gap / 2
              offset += size
              return (
                <circle
                  key={a.id}
                  r="99"
                  cx="110"
                  cy="110"
                  transform="rotate(-90 110 110)"
                  pathLength="100"
                  stroke={tint(a)}
                  strokeDasharray={size - gap + ' 100'}
                  strokeDashoffset={-start}
                  opacity={focus && focus.a.id !== a.id ? 0.32 : 1}
                  strokeWidth={focus?.a.id === a.id ? 22 : 18}
                  onClick={() => choose(a.id)}
                />
              )
            })}
          </svg>
          <button
            className="flow-center"
            aria-live="polite"
            aria-label={
              (focus ? focus.a.name + ' · כל הפעילויות' : count ? 'הצגת זמן בטבעת' : 'הצגת השלמות בטבעת') +
              ' · ' +
              center +
              (secondary && ' · ' + secondary)
            }
            onClick={() => (focus ? pick('') : flip())}
          >
            <span>{focus?.a.name || (count ? 'השלמות' : 'שעות פעילות')}</span>
            <strong dir="ltr" data-long={center.length > 5}>
              {center}
            </strong>
            {secondary && <bdi>{secondary}</bdi>}
          </button>
        </div>
      )}
      {story && (
        <button className="flow-insight" onClick={() => (story.a ? details(story.a) : go('journal'))}>
          {story === insight && insight?.streak ? <Flame size={18} /> : <TrendingUp size={18} />}
          <span>{story.text}</span>
          <ChevronLeft size={16} />
        </button>
      )}
      <div className="flow-line">
        <h2>לפי פעילות</h2>
        <button
          onClick={() => {
            pick('')
            flip()
          }}
          aria-label={inline ? 'החלפת מדד לפי פעילות' : 'החלפת מדד בטבעת'}
        >
          {inline
            ? count
              ? duration(data.ms) + ' שעות'
              : numberLabel(data.count)
            : count
              ? 'השלמות'
              : 'זמן'}{' '}
          <ArrowLeftRight size={15} />
        </button>
      </div>
      {list.map(({ a, value, ms, times }) => (
        <div key={a.id}>
          <button
            className="flow-row"
            style={inline ? ({ '--series': tint(a) } as CSSProperties) : undefined}
            aria-expanded={inline ? undefined : selection === a.id}
            aria-pressed={inline ? selection === a.id : undefined}
            onClick={() => choose(a.id)}
          >
            <i style={{ background: tint(a) }} />
            <b>{a.name}</b>
            <bdi>
              {count
                ? numberLabel(times)
                : user.prefs?.preciseTotal
                  ? clock(ms)
                  : ms >= 3600000
                    ? duration(ms) + ' ש׳'
                    : shortDuration(ms)}
            </bdi>
            <bdi>{Math.round((value / total) * 100)}%</bdi>
          </button>
          {!inline && focus?.a.id === a.id && (
            <button className="flow-detail" onClick={() => details(a)}>
              {numberLabel(times)}
              {ms > 0 && (
                <>
                  {' '}
                  · <bdi>{duration(ms)}</bdi> שעות
                </>
              )}{' '}
              · פירוט <ChevronLeft size={16} />
            </button>
          )}
        </div>
      ))}
      {!total && <p className="win-stamp">כאן יופיעו הפעילויות שלך בטווח הזה</p>}
    </div>
  )
}

function ReadingSteps({
  a,
  day,
  dialog = false,
  more,
}: {
  a: Activity
  day: string
  dialog?: boolean
  more?: () => void
}) {
  const { today, stats, act, busy, open } = useLife()
  const current = stats.entry(a.id, today)
  const next = continuation(stats.entry(a.id, day), current, day === today)
  if (!next || a.archived) return null
  const add = async (n: number) => {
    const end = next.start + n - 1
    const saved = await act(
      {
        op: 'entry',
        id: a.id,
        day: today,
        book: next.book,
        page: next.from + '–' + end,
        note: current.note,
        reps: a.repeatLimit ? Math.max(1, repetitions(current)) : repetitions(current),
        done: current.done || !counted(a),
      },
      'הגעת לעמוד ' + end,
    )
    if (saved && dialog) open(null)
  }
  return (
    <div className="moment-steps">
      <span>
        <Bookmark size={16} />
        עמ׳ {next.start - 1}
      </span>
      {[5, 10].map((n) => (
        <button
          type="button"
          key={n}
          disabled={busy || next.start + n - 1 > 9999999}
          aria-label={'הוספת ' + n + ' עמודים · ' + (next.book || a.name)}
          onClick={() => add(n)}
        >
          <bdi dir="ltr">+{n}</bdi>
        </button>
      ))}
      {!dialog && (
        <button
          aria-label={'המשך מעמוד ' + next.start}
          onClick={more || (() => open({ kind: 'continueReading', id: a.id, day }))}
        >
          <PenLine size={17} />
        </button>
      )}
    </div>
  )
}

export function JournalSteps({ a, e }: { a: Activity; e: Entry }) {
  const { user, busy, act, today, open } = useLife()
  const count = counted(a)
  if (a.archived || (!count && (!timed(a) || !!activeTimer(user, a.id)))) return null
  const amounts =
    (user.prefs?.increments && (count ? user.options?.amounts : user.options?.times)) ||
    (count ? [1, 2] : [5, 10])
  const unit = count ? a.unit || 'פעמים' : 'דקות'
  const more = (n: number) => {
    const cmd = incrementCommand(a, e, n, count, user.prefs?.runs)
    act({ ...cmd, id: a.id, day: today }, a.name + ' · נוספו ' + n + ' ' + unit)
  }
  return (
    <div className="moment-steps" style={{ '--book': tint(a) } as CSSProperties}>
      <span>{unit}</span>
      {[...new Set(amounts)].slice(0, 2).map((n) => (
        <button
          key={n}
          onClick={() => more(n)}
          disabled={busy || (count ? repetitions(e) + n > 999999 : e.ms + n * 60000 > 86400000)}
          aria-label={'הוספת ' + n + ' ' + unit + ' · ' + a.name}
        >
          <bdi dir="ltr">+{n}</bdi>
        </button>
      ))}
      <button
        aria-label={'כמות מותאמת · ' + a.name}
        onClick={() => open({ kind: 'instant', id: a.id, action: count ? 'amount' : 'minutes', day: today })}
      >
        <PenLine size={17} />
      </button>
    </div>
  )
}

export function BookCard({
  a,
  e,
  day,
  latest,
  edit,
  more,
}: {
  a: Activity
  e: Entry
  day: string
  latest: boolean
  edit?: () => void
  more?: () => void
}) {
  const { open, stats, today, user } = useLife()
  const pages = pagesRead(e.page)
  const next = latest && !a.archived && continuation(e, stats.entry(a.id, today), day === today)
  const ms = stats.time(a.id, day)
  const name = e.book || a.name
  return (
    <article className="book-card" style={{ '--book': tint(a) } as CSSProperties}>
      <button className="journal-entry" onClick={edit || (() => open({ kind: 'entry', id: a.id, day }))}>
        <span className="book-top">
          <span className="book-cover" aria-hidden="true">
            <b>{name}</b>
            <i />
          </span>
          <span>
            <strong className="reading-win">
              {pages && !user.prefs?.fewNumbers
                ? (pages === 1 ? 'עמוד אחד' : pages + ' עמודים') + (day === today ? ' היום' : '')
                : a.name}
            </strong>
            <b>{name}</b>
            <small>
              {e.page && (
                <>
                  עמ׳ <bdi dir="ltr">{e.page}</bdi>
                </>
              )}
              {!!ms && !user.prefs?.fewNumbers && (
                <>
                  {' '}
                  {e.page ? ' · ' : ''}
                  <bdi>{user.prefs?.preciseTotal ? clock(ms) : shortDuration(ms)}</bdi>
                </>
              )}
            </small>
          </span>
        </span>
        {e.note && <p>{e.note}</p>}
        {e.runs
          ?.filter((r) => r.note)
          .map((r) => (
            <p key={r.key}>
              {r.note}
              {!user.prefs?.fewNumbers && (
                <>
                  {' '}
                  · <bdi>{clock(r.ms)}</bdi>
                </>
              )}
            </p>
          ))}
      </button>
      {next &&
        (user.prefs?.journalSteps ? (
          <ReadingSteps a={a} day={day} more={more} />
        ) : (
          <button
            className="read-next"
            onClick={more || (() => open({ kind: 'continueReading', id: a.id, day }))}
          >
            המשך מעמוד {next.start}
            <ChevronLeft size={16} />
          </button>
        ))}
    </article>
  )
}

export function ContinueReading({ id, day }: { id: string; day: string }) {
  const { stats, today, user, open, act, busy } = useLife()
  const current = stats.entry(id, today)
  const previous = stats.entry(id, day)
  const next = continuation(previous, current, day === today)
  const a = user.activities.find((a) => a.id === id)
  const [end, setEnd] = useState('')
  return (
    <Dialog title="המשך קריאה" close={() => open(null)}>
      {next && a && !a.archived ? (
        <form
          className="form read-more"
          onSubmit={async (ev) => {
            ev.preventDefault()
            if (!Number.isInteger(+end) || +end < next.start || +end > 9999999) return
            if (
              await act(
                {
                  op: 'entry',
                  day: today,
                  id,
                  done: current.done || !!(user.prefs?.journalSteps && !counted(a)),
                  reps:
                    user.prefs?.journalSteps && a.repeatLimit
                      ? Math.max(1, repetitions(current))
                      : repetitions(current),
                  note: current.note,
                  book: next.book,
                  page: next.from + '–' + Number(end),
                },
                'הקריאה נשמרה',
              )
            )
              open(null)
          }}
        >
          <h3>
            <BookOpen size={21} /> {next.book || a.name}
          </h3>
          {user.prefs?.journalSteps && <ReadingSteps a={a} day={day} dialog />}
          <label>
            מעמוד {next.start} עד עמוד
            <input
              type="number"
              inputMode="numeric"
              data-initial={user.prefs?.manualFocus || user.prefs?.journalSteps ? undefined : 'page'}
              min={next.start}
              max="9999999"
              required
              value={end}
              onChange={(e) => setEnd(e.target.value)}
            />
          </label>
          <button disabled={busy} className="primary">
            <Check size={18} />
            שמירה
          </button>
          {user.prefs?.journalSteps && (
            <button
              type="button"
              className="text-btn"
              onClick={() => open({ kind: 'entry', id, day: today })}
            >
              הערות ופרטי הפעילות
              <ChevronLeft size={16} />
            </button>
          )}
        </form>
      ) : (
        <p>פרטי הקריאה השתנו. אפשר להמשיך מהיומן.</p>
      )}
    </Dialog>
  )
}
