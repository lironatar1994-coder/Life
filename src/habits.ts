import { addDays, dateOf, pad, sum, type Activity, type Life } from '../model.ts'

// When an activity is usually completed, and what that means for its reminder. Shared by the
// reminders form, the server that sends them, and the check that a reminder is still the current one.
const span = 28
const lead = 10
export const minutesOf = (time: string) => Number(time.slice(0, 2)) * 60 + Number(time.slice(-2))
function timeOf(n: number) {
  const m = ((Math.round(n) % 1440) + 1440) % 1440
  return pad(Math.floor(m / 60)) + ':' + pad(m % 60)
}
// The short way around the clock, so 23:50 and 00:10 are twenty minutes apart.
const apart = (a: number, b: number) => ((((a - b + 720) % 1440) + 1440) % 1440) - 720

// The circular median, or nothing when the times are too scattered to be called a habit.
function middle(times: number[]) {
  const far = (t: number) => sum(times.map((x) => Math.abs(apart(x, t))))
  const base = times.reduce((best, t) => (far(t) < far(best) ? t : best))
  const line = times.map((t) => apart(t, base)).sort((a, b) => a - b)
  const half = line.length >> 1
  const centre = line.length % 2 ? line[half] : (line[half - 1] + line[half]) / 2
  const near = line.filter((x) => Math.abs(x - centre) <= 75).length
  return near >= line.length * 0.6 ? base + centre : undefined
}
// Without a weekday this is the general habit. With one, a day that keeps its own hours answers for itself.
export function usualTime(data: Life, id: string, today: string, weekday?: number) {
  const known: { time: number; weekday: number }[] = []
  for (let i = 0; i < span; i++) {
    const day = addDays(today, -i),
      e = data.log[day]?.[id]
    if (!e?.done || !Number.isFinite(e.at)) continue
    const at = new Date(e.at!)
    known.push({
      time: e.cue ? minutesOf(e.cue) + lead : at.getHours() * 60 + at.getMinutes(),
      weekday: dateOf(day).getDay(),
    })
  }
  if (known.length < 4) return
  const general = middle(known.map((x) => x.time))
  if (general === undefined) return
  const own = known.filter((x) => x.weekday === weekday)
  const other =
    own.filter((x) => Math.abs(apart(x.time, general)) > 90).length >= 3
      ? middle(own.map((x) => x.time))
      : undefined
  return timeOf(Math.round((other ?? general) / 5) * 5)
}

// Minutes since the personal day began, so an hour after midnight can still belong to the evening.
const since = (data: Life, time: string) => (minutesOf(time) - (data.boundary || 0) + 1440) % 1440
// Ten minutes before the usual time, and never before the day it belongs to.
export const remindBefore = (data: Life, usual: string) =>
  timeOf(Math.max(0, since(data, usual) - lead) + (data.boundary || 0))

export function quietAt(data: Life, minute: number) {
  if (!data.prefs?.quietHours) return false
  const [from, to] = (data.options?.silence || ['22:00', '07:00']).map(minutesOf)
  return from < to ? minute >= from && minute < to : minute >= from || minute < to
}

// The time that was chosen, and the time the reminder arrives. The chosen time stays the identity of
// the reminder everywhere, so a habit that shifts during the day can never make it ring twice.
export function reminderTime(data: Life, a: Activity, day: string) {
  const weekday = dateOf(day).getDay()
  const chosen = a.reminderDays?.[weekday] ?? a.reminder ?? ''
  const stay = { chosen, time: chosen }
  if (!chosen || a.reminderDays || !data.prefs?.smartReminders) return stay
  const usual = usualTime(data, a.id, day, weekday)
  if (!usual) return stay
  const time = remindBefore(data, usual)
  const gap = Math.abs(since(data, time) - since(data, chosen))
  // The habit never pushes a reminder into the quiet hours, where it would be lost.
  if (gap < 20 || gap > 180 || quietAt(data, minutesOf(time))) return stay
  // Nor to an hour that had already passed when it was asked for.
  const moment = dateOf(day)
  if (minutesOf(time) < (data.boundary || 0)) moment.setDate(moment.getDate() + 1)
  moment.setHours(0, minutesOf(time), 0, 0)
  const asked = Math.max(a.reminderSince || 0, data.options?.habitSince || 0)
  return +moment < Math.floor(asked / 60000) * 60000 ? stay : { chosen, time }
}
// Answering a moved reminder right away says nothing new about the habit. Without this note, every
// quick answer would pull the next reminder ten minutes earlier.
export function cueFor(data: Life, id: string, day: string, now: number) {
  const a = data.activities.find((x) => x.id === id)
  if (!a || !data.prefs?.smartReminders) return
  const { chosen, time } = reminderTime(data, a, day)
  if (time === chosen) return
  const at = new Date(now)
  const late = apart(at.getHours() * 60 + at.getMinutes(), minutesOf(time))
  return late >= 0 && late < lead ? time : undefined
}
