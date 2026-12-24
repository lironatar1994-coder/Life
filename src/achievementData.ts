import {
  addDays,
  range,
  remaining,
  sum,
  counted,
  repetitions,
  type Entry,
  type Life,
  type Stats,
  type Activity,
} from '../model.ts'
import { nextPage } from './horizon.ts'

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

export function momentHighlight(user: Life, stats: Stats, days: string[]) {
  const end = days.at(-1)
  if (!end) return
  // Highlight a measurable accomplishment from this period. Count a streak only up to the selected date.
  const read = achievements(user, stats, days)
    .rows.filter((row) => row.pages)
    .sort((a, b) => b.pages - a.pages)[0]
  if (read) {
    let n = 0
    for (let d = end; stats.entry(read.a.id, d).done; d = addDays(d, -1)) n++
    if (n > 1 && read.a.icon === 'read')
      return { a: read.a, text: (n === 2 ? 'יומיים' : n + ' ימים') + ' של קריאה ברצף' }
    return { a: read.a, text: read.pages === 1 ? 'קראת עמוד אחד' : 'קראת ' + read.pages + ' עמודים' }
  }
  if (days.length === 1) {
    const ids = user.activities
      .filter((a) => stats.entry(a.id, end).done)
      .map((a) => {
        let n = 0
        for (let d = end; stats.entry(a.id, d).done; d = addDays(d, -1)) n++
        return { a, n }
      })
      .sort((a, b) => b.n - a.n)
    if (ids[0]?.n >= 2)
      return {
        a: ids[0].a,
        text: ids[0].a.name + ' · ' + (ids[0].n === 2 ? 'יומיים' : ids[0].n + ' ימים') + ' ברצף',
      }
  }
  if (user.prefs?.hideDailyTotal) return
  return highlightFor(user, stats, days)
}

export function highlightFor(user: Life, stats: Stats, days: string[]) {
  if (!days.length) return
  const { rows } = achievements(user, stats, days)
  const streaks = rows.map(({ a, ms, pages, times }) => {
    let streak = 0
    for (let i = days.length - 1; i >= 0 && stats.entry(a.id, days[i]).done; i--) streak++
    return { a, ms, pages, times, streak }
  })
  const best = streaks
    .filter((r) => r.streak >= 2)
    .sort((a, b) => b.streak - a.streak || b.pages - a.pages || b.ms - a.ms)[0]
  if (best)
    return {
      a: best.a,
      text:
        (best.a.icon === 'read' && best.pages ? 'קראת' : best.a.name + ' ·') +
        (best.streak === 2 ? ' יומיים ברצף' : ' ' + best.streak + ' ימים ברצף'),
    }
  const read = streaks.filter((r) => r.pages > 0).sort((a, b) => b.pages - a.pages)[0]
  if (read)
    return { a: read.a, text: read.a.name + ' · ' + (read.pages === 1 ? 'עמוד אחד' : read.pages + ' עמודים') }
  const top = streaks.filter((r) => r.ms || r.times).sort((a, b) => b.ms - a.ms || b.times - a.times)[0]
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
