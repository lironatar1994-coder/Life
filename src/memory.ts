import { addDays, dateOf, hasNote, type Life, type Stats } from '../model.ts'

// One good moment comes back on a quiet day. Only from days with something done, never from a day
// that was marked as hard, and the same one all day long.
export type Memory = { key: string; day: string; text: string; id?: string }
export function pickMemory(user: Life, stats: Stats, today: string, hidden: string[]): Memory | undefined {
  const good = (day: string) => {
    const mood = user.ratings?.[day]?.mood
    return (mood === undefined || mood >= 4) && user.activities.some((a) => stats.entry(a.id, day).done)
  }
  const all: Memory[] = []
  for (const [day, text] of Object.entries(user.keeps ?? {}))
    if (day <= addDays(today, -6) && good(day)) all.push({ key: 'k' + day, day, text })
  for (const [day, entries] of Object.entries(user.log)) {
    if (day > addDays(today, -6) || !good(day)) continue
    for (const a of user.activities) {
      const e = entries[a.id]
      if (e?.done && hasNote(e) && e.note.trim().length >= 8)
        all.push({ key: a.id + day, day, text: e.note.trim(), id: a.id })
    }
  }
  const fresh = all.filter((m) => !hidden.includes(m.key))
  if (!fresh.length) return
  const age = (m: Memory) => Math.round((dateOf(today).getTime() - dateOf(m.day).getTime()) / 86400000)
  // A round distance feels like an anniversary. Otherwise the date decides, so it does not jump.
  for (const n of [365, 180, 90, 30, 14, 7]) {
    const match = fresh.filter((m) => Math.abs(age(m) - n) <= 1).sort((a, b) => a.key.localeCompare(b.key))
    if (match.length) return match.find((m) => m.key[0] === 'k') ?? match[0]
  }
  const seed = Math.floor(dateOf(today).getTime() / 86400000)
  return fresh.sort((a, b) => a.day.localeCompare(b.day) || a.key.localeCompare(b.key))[seed % fresh.length]
}
export function agoText(day: string, today: string) {
  const n = Math.round((dateOf(today).getTime() - dateOf(day).getTime()) / 86400000)
  if (n >= 364 && n <= 367) return 'לפני שנה'
  if (n >= 59) return 'לפני ' + (Math.round(n / 30.4) === 2 ? 'חודשיים' : Math.round(n / 30.4) + ' חודשים')
  if (n >= 28) return 'לפני חודש'
  if (n >= 13) return n < 18 ? 'לפני שבועיים' : 'לפני ' + Math.round(n / 7) + ' שבועות'
  return n >= 6 && n <= 8 ? 'לפני שבוע' : 'לפני ' + n + ' ימים'
}
