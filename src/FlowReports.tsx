import { useState, type CSSProperties } from 'react'
import { Check, ChevronLeft, BookOpen } from 'lucide-react'
import { clock, repetitions, type Entry, type Activity } from '../model.ts'
import { useLife, Dialog, shortDuration } from './common'

import { continuation, pagesRead, tint } from './achievementData'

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
                  <bdi>{shortDuration(ms)}</bdi>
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
      {next && (
        <button
          className="read-next"
          onClick={more || (() => open({ kind: 'continueReading', id: a.id, day }))}
        >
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
                  reps: repetitions(current),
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
              data-initial={'page'}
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
