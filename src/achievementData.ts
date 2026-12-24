import {
  addDays,
  range,
  remaining,
  sum,
  counted,
  repetitions,
  available,
  dateOf,
  streakAt,
  weeklyTarget,
  type Entry,
  type Life,
  type Stats,
  type Activity,
} from '../model.ts'
import { nextPage } from './horizon.ts'
import { inARow } from './proud.ts'

export const tint = (a: Pick<Activity, 'color'>) => 'var(--flow-' + a.color + ',var(--' + a.color + '))'

// Journal and manual entry share the same counter goal and measured-run semantics.
export function incrementCommand(a: Activity, e: Entry, n: number, quantity: boolean, runs?: boolean) {
  if (quantity) {
    const reps = repetitions(e) + n
    return { op: 'tick', reps, done: reps >= (a.goal || 1) }
  }
  if (runs) return { op: 'measurement', ms: n * 60000 }
  return {
    op: 'entry',
    reps: repetitions(e),
    done: e.done,
    book: e.book,
    note: e.note,
    page: e.page,
    ms: e.ms + n * 60000,
  }
}

// Keep one range per day. Extending a bookmark must never turn the bookmark into a page read.
export function continuation(previous: Entry, current: Entry, sameDay: boolean) {
  const start = Number(nextPage(previous.page))
  if (
    start <= 1 ||
    start > 9999999 ||
    (!sameDay && (current.page || (current.book && current.book !== previous.book)))
  )
    return
  const from = sameDay && pagesRead(previous.page) ? parseInt(previous.page, 10) : start
  return { start, from, book: previous.book }
}

// Only fixed labels and aggregate numbers are safe to render into a downloadable card.
export function cardFigures(data: ReturnType<typeof achievements>, stats: Stats, days: string[]) {
  const figures = [{ kind: 'done', value: data.count, label: data.count === 1 ? 'פעילות' : 'פעילויות' }]
  if (data.pages)
    figures.push({ kind: 'pages', value: data.pages, label: data.pages === 1 ? 'עמוד' : 'עמודים' })
  let cups = 0,
    km = 0,
    reps = 0
  for (const { a } of data.rows)
    for (const day of days) {
      const entry = stats.entry(a.id, day)
      km += entry.km || 0
      if (counted(a) || a.repeatLimit) {
        if (a.unit === 'כוסות' || a.unit === 'כוס') cups += repetitions(entry)
        else reps += repetitions(entry)
      }
    }
  if (cups) figures.push({ kind: 'cups', value: cups, label: cups === 1 ? 'כוס' : 'כוסות' })
  if (km)
    figures.push({ kind: 'distance', value: Math.max(0.001, Math.round(km * 1000) / 1000), label: 'ק״מ' })
  if (reps) figures.push({ kind: 'reps', value: reps, label: reps === 1 ? 'חזרה' : 'חזרות' })
  if (days.length > 1) {
    const active = days.filter((d) =>
      data.rows.some(({ a }) => stats.entry(a.id, d).done || stats.time(a.id, d) > 0),
    ).length
    if (active)
      figures.push({ kind: 'days', value: active, label: active === 1 ? 'יום פעיל' : 'ימים פעילים' })
  }
  return figures.slice(0, 3)
}

export type Highlight = { a: Activity; text: string; streak?: number; record?: boolean }

// How long an activity has been going on, up to a day. Days it was not planned for are bridged,
// and today never breaks it while it is still in progress. A run is a record only when it passed
// an earlier one.
export function runFor(user: Life, a: Activity, day: string, today: string) {
  // Marks added for days before the activity was created count as well.
  const first = Object.keys(user.log)
    .filter((k) => k < a.since && user.log[k][a.id]?.done)
    .sort()[0]
  const item = first ? { ...a, since: first } : a
  const n = streakAt(user, item, day, today)
  const weeks = !!weeklyTarget(user, a, day)
  let run = 0,
    before = 0
  if (!weeks && n > 2)
    for (let k = item.since; k <= day; k = addDays(k, 1)) {
      if (user.log[k]?.[a.id]?.done) run++
      else if (k !== today && available(user, item, k) && !user.journey?.frozen?.includes(k)) {
        before = Math.max(before, run)
        run = 0
      }
    }
  const record = before > 0 && n > before
  return { n, weeks, record, text: inARow(n, weeks) + (record ? ' · השיא שלי' : '') }
}
function bestRun(user: Life, rows: { a: Activity; pages: number; ms: number }[], end: string, today: string) {
  return rows
    .map((row) => ({ ...row, run: runFor(user, row.a, end, today) }))
    .filter(({ run }) => run.n >= 2)
    .sort((x, y) => y.run.n - x.run.n || y.pages - x.pages || y.ms - x.ms)[0]
}

export function momentHighlight(
  user: Life,
  stats: Stats,
  days: string[],
  today = days.at(-1) || '',
): Highlight | undefined {
  const end = days.at(-1)
  if (!end) return
  // Highlight a measurable accomplishment from this period. Count a streak only up to the selected date.
  const { rows } = achievements(user, stats, days)
  const read = rows.filter((row) => row.pages).sort((a, b) => b.pages - a.pages)[0]
  if (read) {
    const run = runFor(user, read.a, end, today)
    if (run.n > 1 && read.a.icon === 'read')
      return {
        a: read.a,
        text: run.text.replace(' ברצף', ' של קריאה ברצף'),
        streak: run.n,
        record: run.record,
      }
    return { a: read.a, text: read.pages === 1 ? 'קראתי עמוד אחד' : 'קראתי ' + read.pages + ' עמודים' }
  }
  if (days.length === 1) {
    const best = bestRun(
      user,
      rows.filter((row) => row.times),
      end,
      today,
    )
    if (best)
      return {
        a: best.a,
        text: best.a.name + ' · ' + best.run.text,
        streak: best.run.n,
        record: best.run.record,
      }
  }
  if (user.prefs?.hideDailyTotal) return
  return highlightFor(user, stats, days, today)
}

export function highlightFor(
  user: Life,
  stats: Stats,
  days: string[],
  today = days.at(-1) || '',
): Highlight | undefined {
  const end = days.at(-1)
  if (!end) return
  const { rows } = achievements(user, stats, days)
  const best = bestRun(
    user,
    rows.filter((row) => row.times),
    end,
    today,
  )
  if (best)
    return {
      a: best.a,
      text: best.a.name + ' · ' + best.run.text,
      streak: best.run.n,
      record: best.run.record,
    }
  const read = rows.filter((r) => r.pages > 0).sort((a, b) => b.pages - a.pages)[0]
  if (read)
    return { a: read.a, text: read.a.name + ' · ' + (read.pages === 1 ? 'עמוד אחד' : read.pages + ' עמודים') }
  const top = rows.filter((r) => r.ms || r.times).sort((a, b) => b.ms - a.ms || b.times - a.times)[0]
  if (top)
    return {
      a: top.a,
      text:
        top.a.name +
        ' · ' +
        (top.ms >= 120000
          ? Math.floor(top.ms / 60000) + ' דקות פעילות'
          : top.times === 1
            ? 'השלמה אחת'
            : top.times
              ? top.times + ' השלמות'
              : 'זמן פעילות נמדד'),
    }
}

// Totals only grow. The round ones that were reached, each with the day it happened.
export const roundTotals = [10, 25, 50, 100, 200, 365, 500, 1000]
export function milestones(user: Life, id: string) {
  const days = Object.keys(user.log)
    .filter((k) => user.log[k][id]?.done)
    .sort()
  return {
    total: days.length,
    days,
    reached: roundTotals.filter((n) => n <= days.length).map((n) => ({ n, day: days[n - 1] })),
  }
}

// One quiet line about what the days add up to, only when they really do.
export function settled(user: Life, a: Activity, day: string) {
  if (a.archived || a.since > addDays(day, -27)) return ''
  const within = (n: number) => Array.from({ length: n }, (_, i) => addDays(day, -i))
  const plannedDays = Array.from({ length: 60 }, (_, i) => addDays(day, -i))
    .filter((k) => k >= a.since && (available(user, a, k) || user.log[k]?.[a.id]?.done))
    .slice(0, 14)
  const kept = plannedDays.filter((k) => user.log[k]?.[a.id]?.done).length
  if (plannedDays.length < 14 || kept < 8) return ''
  const month = within(30).filter((k) => user.log[k]?.[a.id]?.done).length
  return a.name + ', ' + month + ' ימים בחודש האחרון. זה כבר חלק מהשגרה שלי.'
}

export const daysLabel = (n: number) => (n === 1 ? 'יום אחד' : n === 2 ? 'יומיים' : n + ' ימים')
export const inDays = (n: number) => (n > 2 ? 'ב־' : 'ב') + daysLabel(n)
export const pagesLabel = (n: number) => (n === 1 ? 'עמוד אחד' : n + ' עמודים')
export const weekdayOf = (k: string) => dateOf(k).toLocaleDateString('he-IL', { weekday: 'long' })

// A bookmark names a location. Only a range tells us how many pages were read.
export function pagesRead(page: string) {
  const match = /^(\d{1,7})\s*[-–—־]\s*(\d{1,7})$/.exec(page.trim())
  return match && +match[1] > 0 ? Math.max(0, Number(match[2]) - Number(match[1]) + 1) : 0
}

export function entryFact(e: Entry, unit?: string) {
  const pages = pagesRead(e.page)
  if (pages) return pages === 1 ? 'עמוד אחד' : pages + ' עמודים'
  if (e.page) return 'עמ׳ ' + e.page
  if (e.km) return e.km + ' ק״מ'
  if (e.reps && (unit || e.reps > 1)) return e.reps + ' ' + (unit || 'פעמים')
  return e.note || e.book || ''
}

export function achievements(user: Life, stats: Stats, days: string[]) {
  const rows = user.activities.map((a) => {
    const entries = days.map((k) => stats.entry(a.id, k))
    return {
      a,
      times: entries.filter((e) => e.done).length,
      ms: sum(days.map((d) => stats.time(a.id, d))),
      pages: sum(entries.map((e) => pagesRead(e.page))),
    }
  })
  return {
    rows,
    count: sum(rows.map((r) => r.times)),
    ms: sum(rows.map((r) => r.ms)),
    pages: sum(rows.map((r) => r.pages)),
  }
}

export function weekFacts(user: Life, stats: Stats, anchor: string, today: string) {
  const days = range(anchor > today ? today : anchor, 'week').filter((day) => day <= today)
  const data = achievements(user, stats, days)
  const start = days[0]
  const previous = range(addDays(start, -7), 'week').slice(0, days.length)
  const prior = achievements(user, stats, previous)
  const ids = new Set(user.activities.map((a) => a.id))
  const bars = days.map((day) => user.activities.filter((a) => stats.entry(a.id, day).done).length)
  let best = 0
  for (const [key, log] of Object.entries(user.log)) {
    if (key < start)
      best = Math.max(best, Object.entries(log).filter(([id, e]) => ids.has(id) && e.done).length)
  }
  const peak = Math.max(0, ...bars)
  const total = data.count + sum(days.map((d) => remaining(user, d).length))
  return {
    ...data,
    days,
    bars,
    prior,
    peak,
    rate: total ? data.count / total : 0,
    record: best > 0 && peak > best,
  }
}
