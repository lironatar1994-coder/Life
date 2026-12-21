import { addDays, remaining, timed, resting, type Life, type Recipe, type Stats } from '../model.ts'

// A flexible weekly activity is actionable until the weekly target is met.
// Count it exactly once just like the remaining filter, even on an otherwise empty day.
export function dayProgress(user: Life, stats: Stats, day: string) {
  const { done } = stats.progress(day)
  const count = done + remaining(user, day).length
  return { done, count, rate: count ? done / count : 0 }
}

export function greeting(name: string, hour = new Date().getHours()) {
  const text =
    hour < 5
      ? 'לילה טוב'
      : hour < 12
        ? 'בוקר טוב'
        : hour < 17
          ? 'צהריים טובים'
          : hour < 22
            ? 'ערב טוב'
            : 'לילה טוב'
  return name ? text + ', ' + name.split(' ')[0] : text
}

export function recentBook(user: Life, id: string, day: string) {
  const key = Object.keys(user.log)
    .filter((k) => k < day && (user.log[k][id]?.book || user.log[k][id]?.page))
    .sort()
    .at(-1)
  return key ? user.log[key][id] : undefined
}

export function nextPage(page = '') {
  const n = /^(?:(\d{1,7})\s*[-–—־]\s*)?(\d{1,7})$/.exec(page.trim())
  if (!n || (n[1] && Number(n[1]) > Number(n[2]))) return ''
  return String(Number(n[2]) + 1)
}

export function goalIdea(user: Life, today: string) {
  const days = Array.from({ length: 14 }, (_, i) => addDays(today, -i))
  return user.activities
    .filter((a) => timed(a) && !a.archived && !a.once && !a.timeGoal)
    .map((a) => {
      const measured = days.filter((d) => !resting(user, a.id, d) && user.log[d]?.[a.id]?.ms > 0)
      const last = measured.slice(0, 3)
      const mean = last.reduce((v, d) => v + user.log[d][a.id].ms, 0) / 180000
      return {
        a,
        days: measured,
        average: Math.round(mean),
        minutes: Math.min(1440, Math.floor(mean / 5) * 5),
      }
    })
    .filter((x) => x.days.length >= 3 && x.minutes >= 5)
    .sort((x, y) => y.days.length - x.days.length || y.days[0].localeCompare(x.days[0]))[0]
}

export function routineIdea(user: Life, today: string): Recipe | undefined {
  const days = Array.from({ length: 28 }, (_, i) => addDays(today, -i))
  const names = new Set<string>()
  const rows = user.activities
    .filter((a) => !a.archived && !a.once && a.days.length)
    .map((a) => ({
      a,
      frequency: days.filter((d) => !resting(user, a.id, d) && user.log[d]?.[a.id]?.done).length,
    }))
    .filter((r) => r.frequency >= 3)
    .sort((x, y) => y.frequency - x.frequency)
    .filter(({ a }) => {
      const key = a.name.normalize('NFKC').trim().toLowerCase().replace(/\s+/g, ' ')
      if (names.has(key)) return false
      names.add(key)
      return true
    })
    .slice(0, 5)
    .map(({ a: { name, icon, color, tracking, days, goal, unit, monthly } }) => ({
      name,
      icon,
      color,
      tracking,
      days,
      goal,
      unit,
      monthly,
    }))
  if (rows.length >= 2) return { name: 'השגרה שלי', icon: 'star', color: 'blue', world: 'general', rows }
}
