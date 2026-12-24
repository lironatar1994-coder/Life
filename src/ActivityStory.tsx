import { useState } from 'react'
import { ChevronLeft, ChevronRight, Star } from 'lucide-react'
import {
  addDays,
  counted,
  dateOf,
  range,
  repetitions,
  shortDays,
  sum,
  weekStart,
  weeklyTarget,
} from '../model.ts'
import { Badge, Dialog, fullDate, shortDate, tinted, useLife } from './common'
import { Here, weekdayDate } from './DayPanel'
import { milestones, pagesLabel, pagesRead, runFor, settled } from './achievementData'
import { factsOf, hourOf, rangeText, spoken } from './proud'

const weeksShown = 5

// Everything one activity adds up to: a total that only grows, the round numbers
// that were reached, and the days themselves.
export function ActivityStory({ id, close }: { id: string; close: () => void }) {
  const { user, stats, anchor, today } = useLife()
  const a = user.activities.find((x) => x.id === id)!
  const last = weekStart(today)
  const [from, move] = useState(() => {
    const week = weekStart(anchor > today ? today : anchor)
    return addDays(week > last ? last : week, -7 * (weeksShown - 1))
  })
  const [chosen, choose] = useState('')
  const [all, showAll] = useState(false)
  const days = Array.from({ length: weeksShown * 7 }, (_, i) => addDays(from, i))
  const { total, reached, days: done } = milestones(user, id)
  const week = range(today, 'week').filter((k) => stats.entry(id, k).done).length
  const run = runFor(user, a, today, today)
  const logged = Object.keys(user.log).filter((k) => user.log[k][id])
  const ms = user.prefs?.hideDailyTotal ? 0 : sum(logged.map((k) => stats.time(id, k)))
  const pages = sum(logged.map((k) => pagesRead(user.log[k][id].page)))
  const km = sum(logged.map((k) => user.log[k][id].km || 0))
  const reps = counted(a) ? sum(logged.map((k) => repetitions(user.log[k][id]))) : 0
  const sums = [
    ms >= 60000 ? spoken(ms) : '',
    pages ? pagesLabel(pages) : '',
    km ? +km.toFixed(2) + ' ק״מ' : '',
    reps ? reps.toLocaleString('he-IL') + ' ' + (a.unit || 'פעמים') : '',
  ].filter(Boolean)
  const steady = settled(user, a, today)
  const words = days
    .filter((k) => k <= today)
    .reverse()
    // Plain marks already show above. These are the days with something written.
    .map((k) => ({ k, e: stats.entry(id, k), ms: stats.time(id, k) }))
    .filter(({ e }) => e.note || e.book || e.page || e.runs?.some((r) => r.note))
  const hit = (k?: string) => !!k && k <= today && stats.entry(id, k).done
  return (
    <Dialog
      title={
        <>
          <Badge item={a} />
          {a.name}
        </>
      }
      close={close}
    >
      <div className="story" {...tinted(a)}>
        <div className="story-head">
          <div>
            <strong>{total}</strong>
            <span>{total === 1 ? 'פעם עד היום' : 'פעמים עד היום'}</span>
          </div>
          {run.n > 1 && (
            <div>
              <strong>{run.n}</strong>
              <span>{weeklyTarget(user, a, today) ? 'שבועות ברצף' : 'ימים ברצף'}</span>
            </div>
          )}
          {week > 0 && (
            <div>
              <strong>{week}</strong>
              <span>השבוע</span>
            </div>
          )}
          {sums.length > 0 && <p>{sums.join(' · ')}</p>}
        </div>
        {steady && <p className="steady">{steady}</p>}
        {reached.length > 0 && (
          <ul className="round-totals" aria-label="אבני דרך">
            {reached.slice(-4).map(({ n, day }) => (
              <li key={n}>
                <b>{n}</b>
                <small>{shortDate(day)}</small>
              </li>
            ))}
          </ul>
        )}
        <div className="summary-nav">
          <button
            className="icon"
            aria-label="שבועות קודמים"
            onClick={() => move(addDays(from, -7 * weeksShown))}
          >
            <ChevronRight />
          </button>
          <strong>
            {rangeText(from, days[days.length - 1] > today ? today : days[days.length - 1], today)}
          </strong>
          <button
            className="icon"
            aria-label="שבועות הבאים"
            disabled={addDays(from, 7 * weeksShown) > today}
            onClick={() => move(addDays(from, 7 * weeksShown))}
          >
            <ChevronLeft />
          </button>
        </div>
        <div className="chain">
          {shortDays.map((label) => (
            <small key={label}>{label}</small>
          ))}
          {days.map((k, i) => (
            <button
              key={k}
              disabled={k > today}
              data-done={hit(k) || undefined}
              data-before={(i % 7 > 0 && hit(k) && hit(days[i - 1])) || undefined}
              data-after={(i % 7 < 6 && hit(k) && hit(days[i + 1])) || undefined}
              data-now={k === today || undefined}
              aria-expanded={k === chosen}
              aria-label={fullDate(k) + (hit(k) ? ' · הושלם' : '')}
              onClick={() => choose(k === chosen ? '' : k)}
            >
              <i>{dateOf(k).getDate()}</i>
            </button>
          ))}
        </div>
        {chosen && <Here key={chosen} modal={{ kind: 'entry', id, day: chosen }} close={() => choose('')} />}
        {words.length > 0 && (
          <div className="story-days">
            {(all ? words : words.slice(0, 5)).map(({ k, e, ms }) => {
              const line = factsOf(a, e, ms, user.prefs?.hideDailyTotal)
              const text = [e.book, e.note, ...(e.runs?.map((r) => r.note) || [])].filter(Boolean).join(' · ')
              return (
                <button key={k} onClick={() => choose(k === chosen ? '' : k)}>
                  <b>{weekdayDate(k)}</b>
                  <small>{[e.done && e.at ? hourOf(e.at) : '', ...line].filter(Boolean).join(' · ')}</small>
                  {text && <span>{text}</span>}
                </button>
              )
            })}
            {!all && words.length > 5 && (
              <button className="soft-button" onClick={() => showAll(true)}>
                ימים נוספים
              </button>
            )}
          </div>
        )}
        {!done.length && !words.length && (
          <p className="day-quiet">
            <Star size={15} /> הפעם הראשונה תופיע כאן
          </p>
        )}
      </div>
    </Dialog>
  )
}
