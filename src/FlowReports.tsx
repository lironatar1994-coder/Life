import { useState, type CSSProperties } from 'react'
import { ArrowLeftRight, Check, ChevronLeft, TrendingUp, BookOpen } from 'lucide-react'
import { clock, range, type Entry, type Activity } from '../model.ts'
import { useLife, Dialog, shortDuration } from './common'
import { compactTime } from './Achievements'
import { achievements, continuation, highlightFor, pagesRead, tint } from './achievementData'

function numberLabel(n: number) {
  return n === 1 ? 'השלמה אחת' : n + ' השלמות'
}

export function ActivityRing({
  initialCount,
  change,
}: {
  initialCount: boolean
  change: (count: boolean) => void
}) {
  const { user, stats, today, anchor, period, open, go } = useLife()
  const days = range(anchor, period).filter((k) => k <= today)
  const data = achievements(user, stats, days)
  const [selection, pick] = useState('')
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
  const insight = highlightFor(user, stats, days)
  const top = data.rows.filter((r) => r.ms >= 36000000).sort((a, b) => b.ms - a.ms)[0]
  const month = days.includes(today) ? ' החודש' : ' בחודש הזה'
  const milestone =
    period === 'month' && data.pages >= 100
      ? { text: data.pages + ' עמודים' + month, a: null }
      : period === 'month' && top
        ? { text: top.a.name + ' · ' + Math.floor(top.ms / 3600000) + ' שעות' + month, a: top.a }
        : null
  const story = milestone || insight
  const details = (a: Activity) =>
    open(period === 'day' ? { kind: 'entry', day: anchor, id: a.id } : { kind: 'history', id: a.id })
  const choose = (id: string) => pick(id === selection ? '' : id)
  const duration = (ms: number) => compactTime(ms, user.prefs?.preciseTotal)
  const center = count ? String(focus?.value ?? total) : duration(focus?.value ?? total)
  const secondary = focus
    ? Math.round((focus.value / total) * 100) + '%'
    : count
      ? duration(data.ms) + ' שעות'
      : numberLabel(data.count)
  let offset = 0
  return (
    <div className="flow-stats">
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
            ' · ' +
            secondary
          }
          onClick={() => (focus ? pick('') : flip())}
        >
          <span>{focus?.a.name || (count ? 'השלמות' : 'שעות פעילות')}</span>
          <strong dir="ltr" data-long={center.length > 5}>
            {center}
          </strong>
          <bdi>{secondary}</bdi>
        </button>
      </div>
      {story && (
        <button className="flow-insight" onClick={() => (story.a ? details(story.a) : go('journal'))}>
          <TrendingUp size={18} />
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
          aria-label="החלפת מדד בטבעת"
        >
          {count ? 'השלמות' : 'זמן'} <ArrowLeftRight size={15} />
        </button>
      </div>
      {list.map(({ a, value, ms, times }) => (
        <div key={a.id}>
          <button className="flow-row" aria-expanded={selection === a.id} onClick={() => choose(a.id)}>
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
          {focus?.a.id === a.id && (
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

export function BookCard({ a, e, day, latest }: { a: Activity; e: Entry; day: string; latest: boolean }) {
  const { open, stats, today, user } = useLife()
  const pages = pagesRead(e.page)
  const next = latest && !a.archived && continuation(e, stats.entry(a.id, today), day === today)
  const ms = stats.time(a.id, day)
  const name = e.book || a.name
  return (
    <article className="book-card" style={{ '--book': tint(a) } as CSSProperties}>
      <button className="journal-entry" onClick={() => open({ kind: 'entry', id: a.id, day })}>
        <span className="book-top">
          <span className="book-cover" aria-hidden="true">
            <b>{name}</b>
            <i />
          </span>
          <span>
            <strong className="reading-win">
              {pages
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
              {!!ms && (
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
              {r.note} · <bdi>{clock(r.ms)}</bdi>
            </p>
          ))}
      </button>
      {next && (
        <button className="read-next" onClick={() => open({ kind: 'continueReading', id: a.id, day })}>
          המשך מעמוד {next.start}
          <ChevronLeft size={16} />
        </button>
      )}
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
                  done: current.done,
                  reps: current.reps ?? Number(current.done),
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
          <label>
            מעמוד {next.start} עד עמוד
            <input
              type="number"
              inputMode="numeric"
              data-initial={user.prefs?.manualFocus ? undefined : 'page'}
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
        </form>
      ) : (
        <p>פרטי הקריאה השתנו. אפשר להמשיך מהיומן.</p>
      )}
    </Dialog>
  )
}
