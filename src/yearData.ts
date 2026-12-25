import { available, sum, weeklyTarget, type Activity, type Life, type Stats } from '../model.ts'
import { milestones, pagesRead } from './achievementData.ts'
import { activeDay, fullDay } from './proud.ts'

// Every number of "my year". Only what happened is counted, and a missing day is never a number.
export type YearRow = {
  a: Activity
  times: number
  ms: number
  pages: number
  km: number
  first: string
  last: string
}
type Peak = { a: Activity; day: string; n: number }

export const yearDays = (user: Life, stats: Stats, year: number, today: string) =>
  [...new Set([...Object.keys(user.log), today])]
    .filter((k) => k <= today && k.startsWith(year + '-') && activeDay(user, stats, k))
    .sort()

// What filled a day: something completed, and among those the one with the most time.
export function leading(user: Life, stats: Stats, day: string): Activity | undefined {
  const done = (a: Activity) => Number(stats.entry(a.id, day).done)
  return user.activities
    .filter((a) => done(a) || stats.time(a.id, day) >= 60000)
    .sort((x, y) => done(y) - done(x) || stats.time(y.id, day) - stats.time(x.id, day))[0]
}

// The longest run inside the year. Days that were not planned are bridged, as everywhere else.
function bestRun(user: Life, days: string[], today: string) {
  let best: { a: Activity; n: number; last: string } | undefined
  if (!days.length) return best
  const all = allBetween(days[0], days[days.length - 1])
  for (const a of user.activities) {
    const marked = days.filter((k) => user.log[k]?.[a.id]?.done)
    if (marked.length < 3 || weeklyTarget(user, a, marked[marked.length - 1])) continue
    // Marks added for days before the activity was created count as well.
    const item = marked[0] < a.since ? { ...a, since: marked[0] } : a
    let n = 0
    for (const k of all) {
      if (user.log[k]?.[a.id]?.done) {
        n++
        if (n > (best?.n ?? 2)) best = { a, n, last: k }
      } else if (k !== today && available(user, item, k) && !user.journey?.frozen?.includes(k)) n = 0
    }
  }
  return best
}
function allBetween(first: string, last: string) {
  const out: string[] = []
  const [y, m, d] = first.split('-').map(Number)
  for (let i = 0; out[out.length - 1] !== last && i < 367; i++) {
    const at = new Date(y, m - 1, d + i, 12)
    out.push(
      [at.getFullYear(), at.getMonth() + 1, at.getDate()].map((n) => String(n).padStart(2, '0')).join('-'),
    )
  }
  return out
}

export function yearFacts(user: Life, stats: Stats, year: number, today: string) {
  const days = yearDays(user, stats, year, today)
  const counts = new Map(
    days.map((k) => [k, user.activities.filter((a) => stats.entry(a.id, k).done).length] as const),
  )
  let mostPages: (Peak & { book: string }) | undefined
  let farthest: Peak | undefined
  const rows = user.activities
    .map((a): YearRow => {
      const row: YearRow = { a, times: 0, ms: 0, pages: 0, km: 0, first: '', last: '' }
      for (const day of days) {
        const e = stats.entry(a.id, day),
          ms = stats.time(a.id, day),
          pages = pagesRead(e.page)
        row.ms += ms
        row.pages += pages
        row.km += e.km || 0
        if (pages > (mostPages?.n ?? 1)) mostPages = { a, day, n: pages, book: e.book }
        if ((e.km || 0) > (farthest?.n ?? 0)) farthest = { a, day, n: e.km! }
        if (!e.done) continue
        row.times++
        row.first ||= day
        row.last = day
      }
      return row
    })
    .filter((r) => r.times || r.ms >= 60000 || r.pages || r.km)
  const often = rows.filter((r) => r.times).sort((x, y) => y.times - x.times || y.ms - x.ms)
  const ms = user.prefs?.hideDailyTotal ? 0 : sum(rows.map((r) => r.ms))
  // One light for every day.
  const lights = days.flatMap((day) => leading(user, stats, day) ?? [])
  const share = (list: string[]) =>
    rows
      .map(({ a }) => ({
        a,
        n: list.filter((k) => stats.entry(a.id, k).done || stats.time(a.id, k) >= 60000).length,
      }))
      .filter((x) => x.n)
  const months: { key: string; days: number; items: { a: Activity; n: number }[] }[] = []
  if (days.length)
    for (let m = +days[0].slice(5, 7); m <= +days[days.length - 1].slice(5, 7); m++) {
      const key = year + '-' + String(m).padStart(2, '0')
      const mine = days.filter((k) => k.startsWith(key))
      months.push({ key, days: mine.length, items: share(mine) })
    }
  const best = [...counts].reduce<[string, number]>((top, one) => (one[1] >= top[1] ? one : top), ['', 0])
  const began = Object.keys(user.log)
    .sort()
    .find((k) => activeDay(user, stats, k))
  const keeps = Object.entries(user.keeps ?? {})
    .filter(([k, text]) => text && counts.get(k))
    .sort((x, y) => counts.get(y[0])! - counts.get(x[0])! || (x[0] < y[0] ? 1 : -1))
    .slice(0, 3)
    .sort(([x], [y]) => (x < y ? -1 : 1))
    .map(([day, text]) => ({ day, text }))
  return {
    year,
    days,
    lights,
    rows,
    months,
    keeps,
    count: sum([...counts.values()]),
    ms: ms >= 60000 ? ms : 0,
    split: ms >= 60000 ? rows.filter((r) => r.ms >= 60000).sort((x, y) => y.ms - x.ms) : [],
    // Once is not company yet.
    companion: often[0]?.times > 1 ? often[0] : undefined,
    fullest: best[1] > 1 ? { day: best[0], n: best[1] } : undefined,
    full: days.filter((k) => fullDay(user, stats, k, today)).length,
    mostPages,
    farthest,
    run: bestRun(user, days, today),
    reached: user.activities
      .flatMap((a) => {
        const last = milestones(user, a.id)
          .reached.filter((r) => r.day.startsWith(year + '-'))
          .at(-1)
        return last ? [{ a, ...last }] : []
      })
      .sort((x, y) => y.n - x.n)
      .slice(0, 2),
    // The day everything started, when it was this year.
    began: began?.startsWith(year + '-') ? began : undefined,
    over: +today.slice(0, 4) > year,
  }
}
export type YearFacts = ReturnType<typeof yearFacts>

// From 15 December to 31 January the year leads the numbers. The rest of the time it has a quiet row.
export function yearEntry(user: Life, stats: Stats, today: string) {
  const year = +today.slice(0, 4),
    date = today.slice(5)
  const enough = (y: number) => yearDays(user, stats, y, today).length >= 3
  const ended = date <= '01-31' ? year - 1 : year
  if ((date <= '01-31' || date >= '12-15') && enough(ended)) return { year: ended, season: true }
  const rest = [year, year - 1].find(enough)
  return rest ? { year: rest, season: false } : undefined
}
