import { useEffect, useRef, useState, useSyncExternalStore } from 'react'
import { ChevronLeft, Plus, Quote, Star, X } from 'lucide-react'
import { dateOf, type Life, type Stats } from '../model.ts'
import { Context, InPlace, tinted, useLife, fullDate, type Modal } from './common'
import { Dialogs } from './Dialogs'
import { WinChip } from './Glow'
import { completions, dayWins, spoken } from './proud'

// Room for a second column beside the table.
const wide = '(min-width: 1161px)'
export const useWide = () =>
  useSyncExternalStore(
    (change) => {
      const query = matchMedia(wide)
      query.addEventListener('change', change)
      return () => query.removeEventListener('change', change)
    },
    () => matchMedia(wide).matches,
  )

export const weekdayDate = (k: string) =>
  dateOf(k).toLocaleDateString('he-IL', { weekday: 'long', day: 'numeric', month: 'long' })

// Everything planned for the day was done. Marks added for days before the table
// existed have no plan to complete.
export function fullDay(user: Life, stats: Stats, day: string) {
  const { count, done } = stats.progress(day)
  return (
    done > 0 && done >= count && user.activities.some((a) => a.since <= day && stats.entry(a.id, day).done)
  )
}

const nearby = ['entry', 'continueReading', 'history']
// Any window, opened in the page right where it was asked for. Moving between
// related forms stays here; anything else still opens on its own.
export function Here({ modal, close }: { modal: Modal; close: () => void }) {
  const ctx = useLife()
  const [shown, show] = useState(modal)
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    ref.current?.scrollIntoView({
      block: 'nearest',
      behavior:
        ctx.user.prefs?.motion === 'reduce' || matchMedia('(prefers-reduced-motion: reduce)').matches
          ? 'instant'
          : 'smooth',
    })
  }, [shown])
  const open = (next: Modal | null) =>
    !next ? close() : nearby.includes(next.kind) ? show(next) : ctx.open(next)
  return (
    <div className="here" ref={ref}>
      <Context.Provider value={{ ...ctx, open }}>
        <InPlace.Provider value>
          <Dialogs modal={shown} key={JSON.stringify(shown)} />
        </InPlace.Provider>
      </Context.Provider>
    </div>
  )
}

export function Keep({ text }: { text?: string }) {
  if (!text) return null
  return (
    <blockquote className="keep">
      <Quote size={16} aria-hidden="true" />
      {text}
    </blockquote>
  )
}

export function Chips({ wins, day }: { wins: ReturnType<typeof dayWins>['done']; day: string }) {
  const [chosen, choose] = useState('')
  if (!wins.length) return null
  return (
    <>
      <div className="win-chips">
        {wins.map((win) => (
          <span key={win.a.id} data-on={win.a.id === chosen || undefined} {...tinted(win.a)}>
            <WinChip win={win} day={day} onClick={() => choose(win.a.id === chosen ? '' : win.a.id)} />
          </span>
        ))}
      </div>
      {chosen && <Here key={chosen} modal={{ kind: 'entry', id: chosen, day }} close={() => choose('')} />}
    </>
  )
}

// What was done on one day, opened under the calendar, the week or a chart.
export function DayPanel({ day, close }: { day: string; close?: () => void }) {
  const { user, stats, today, setDate, open } = useLife()
  const { done, started, ms, count } = dayWins(user, stats, day)
  const wins = [...done, ...started]
  const time = !user.prefs?.hideDailyTotal && ms >= 60000 ? spoken(ms) : ''
  const written = wins.filter(({ e }) => e.book || e.note)
  return (
    <section className="day-panel" aria-label={fullDate(day)}>
      <header>
        <div>
          <h3>{day === today ? 'היום · ' + weekdayDate(day) : weekdayDate(day)}</h3>
          {(count > 0 || time) && (
            <p>
              {[count ? completions(count) : '', time].filter(Boolean).join(' · ')}
              {fullDay(user, stats, day) && (
                <span className="full-day">
                  <Star size={13} fill="currentColor" /> יום מלא
                </span>
              )}
            </p>
          )}
        </div>
        {close && (
          <button className="icon" aria-label="סגירת היום" onClick={close}>
            <X size={18} />
          </button>
        )}
      </header>
      <div className="day-body" key={day}>
        <Chips wins={wins} day={day} />
        {written.map(({ a, e }) => (
          <p className="day-words" key={a.id} {...tinted(a)}>
            <b>{e.book || a.name}</b>
            {e.note && <span>{e.note}</span>}
          </p>
        ))}
        <Keep text={user.keeps?.[day]} />
        {!wins.length && !user.keeps?.[day] && (
          <p className="day-quiet">
            {day === today ? 'הסימון הראשון היום יופיע כאן' : 'אין סימונים ביום הזה'}
          </p>
        )}
        <div className="day-links">
          <button onClick={() => setDate(day, 'day')}>
            {wins.length ? 'מעבר ליום הזה' : 'הוספת סימון'}
            {wins.length ? <ChevronLeft size={16} /> : <Plus size={16} />}
          </button>
          {count > 0 && <button onClick={() => open({ kind: 'wins', day })}>סיכום היום</button>}
        </div>
      </div>
    </section>
  )
}

// The number under every day of the week. A tap opens that day right below the table.
export function WeekFoot({ days, day: className }: { days: string[]; day: (k: string) => string }) {
  const { user, stats, today } = useLife()
  const [chosen, choose] = useState('')
  return (
    <tfoot className="week-foot">
      <tr>
        <th scope="row">השלמתי</th>
        {days.map((d) => {
          const { done } = stats.progress(d)
          return (
            <td key={d} className={className(d)}>
              {d <= today && done > 0 && (
                <button
                  className="moment-day"
                  data-full={fullDay(user, stats, d) || undefined}
                  aria-expanded={d === chosen}
                  onClick={() => choose(d === chosen ? '' : d)}
                  aria-label={'סיכום ' + fullDate(d) + ' · ' + completions(done)}
                >
                  <b>{done}</b>
                  {fullDay(user, stats, d) && <Star size={11} fill="currentColor" />}
                </button>
              )}
            </td>
          )
        })}
      </tr>
      {chosen && (
        <tr className="week-day">
          <td colSpan={days.length + 1}>
            <DayPanel day={chosen} close={() => choose('')} />
          </td>
        </tr>
      )}
    </tfoot>
  )
}

// The month: every day that had a completion is colored, and carries the colors of what was done.
export function dayLevel(user: Life, stats: Stats, day: string) {
  const { count, done } = stats.progress(day)
  return !done ? 0 : fullDay(user, stats, day) ? 3 : done / count >= 0.7 ? 2 : 1
}
export function DayDots({ user, stats, day }: { user: Life; stats: Stats; day: string }) {
  const done = user.activities.filter((a) => stats.entry(a.id, day).done)
  const extra = done.length > 10 ? done.length - 9 : 0
  return (
    <span className="heat-dots day-dots" aria-hidden="true">
      {done.slice(0, extra ? 9 : 10).map((a) => (
        <i key={a.id} {...tinted(a)} />
      ))}
      {extra > 0 && <small>+{extra}</small>}
    </span>
  )
}
