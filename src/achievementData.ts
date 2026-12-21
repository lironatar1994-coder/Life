import { addDays, range, remaining, sum, type Entry, type Life, type Stats, type Activity } from '../model.ts'
import { nextPage } from './horizon.ts'

export const tint = (a: Pick<Activity, 'color'>) => 'var(--flow-' + a.color + ',var(--' + a.color + '))'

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
