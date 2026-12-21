import { addDays, range, remaining, sum, type Entry, type Life, type Stats } from '../model.ts'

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
