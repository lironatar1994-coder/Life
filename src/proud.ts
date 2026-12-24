import {
  addDays,
  counted,
  dateOf,
  remaining,
  repetitions,
  sessionLabel,
  type Activity,
  type Entry,
  type Life,
  type Stats,
} from '../model.ts'
import { pagesRead } from './achievementData.ts'

// Wording and facts shared by every screen that shows what was done.
// First person, past tense: true, warm, and the same for everyone in Hebrew.
export const didTitle = (n: number) => (n === 1 ? 'השלמתי פעילות אחת' : n ? 'השלמתי ' + n + ' פעילויות' : '')
export const completions = (n: number) => (n === 1 ? 'השלמה אחת' : n + ' השלמות')
export const activeDays = (n: number) => (n === 1 ? 'יום פעיל אחד' : n + ' ימים פעילים')
export const inARow = (n: number, weeks = false) =>
  (n === 2 ? (weeks ? 'שבועיים' : 'יומיים') : n + (weeks ? ' שבועות' : ' ימים')) + ' ברצף'
export const hourOf = (at: number) =>
  new Date(at).toLocaleTimeString('he-IL', { hour: '2-digit', minute: '2-digit' })

// Time is always written the way it is said.
export function spoken(ms: number) {
  const minutes = Math.floor(ms / 60000)
  if (minutes < 1) return ms > 0 ? 'פחות מדקה' : ''
  const h = Math.floor(minutes / 60),
    m = minutes % 60
  const hours = h === 1 ? 'שעה' : h === 2 ? 'שעתיים' : h ? h + ' שעות' : ''
  const rest = m === 1 ? 'דקה' : m ? m + ' דק׳' : ''
  return hours && rest ? hours + ' ו' + (m === 1 ? '' : '־') + rest : hours || rest
}

// One format for every range. The year appears only when it is not this year.
export function rangeText(first: string, last: string, today: string) {
  const day = (k: string) => dateOf(k).toLocaleDateString('he-IL', { day: 'numeric', month: 'long' })
  const year = last.slice(0, 4) === today.slice(0, 4) ? '' : ' ' + last.slice(0, 4)
  return (
    (first.slice(0, 7) === last.slice(0, 7) ? dateOf(first).getDate() + '–' : day(first) + ' – ') +
    day(last) +
    year
  )
}

// One of something is said in words: "כוס אחת", never "1 כוסות".
const single: Record<string, string> = {
  כוסות: 'כוס אחת',
  עמודים: 'עמוד אחד',
  פעמים: 'פעם אחת',
  משימות: 'משימה אחת',
  הפסקות: 'הפסקה אחת',
  דברים: 'דבר אחד',
  רעיונות: 'רעיון אחד',
  שעות: 'שעה אחת',
  דקות: 'דקה אחת',
  חזרות: 'חזרה אחת',
  פרקים: 'פרק אחד',
  שיעורים: 'שיעור אחד',
}
export const amountOf = (n: number, unit = 'פעמים') =>
  (n === 1 && single[unit]) || n.toLocaleString('he-IL') + ' ' + unit
// "ו" joins a word, "ו־" joins a number.
export const joined = (parts: string[]) =>
  parts.reduce((all, part) => (all ? all + ' ו' + (/^\d/.test(part) ? '־' : '') + part : part), '')

export type Win = {
  a: Activity
  e: Entry
  ms: number
  done: boolean
  at?: number
  // How far a counted goal got, from 0 to 1.
  part: number
  facts: string[]
}
export function factsOf(a: Activity, e: Entry, ms: number, hideTime?: boolean) {
  const pages = pagesRead(e.page)
  const reps = repetitions(e)
  return [
    ms >= 60000 && !hideTime ? spoken(ms) : '',
    pages ? (pages === 1 ? 'עמוד אחד' : pages + ' עמודים') : e.page ? 'עמ׳ ' + e.page : '',
    counted(a) && reps ? amountOf(reps, a.unit) : a.repeatLimit && reps > 1 ? sessionLabel(reps) : '',
    e.km ? e.km + ' ק״מ' : '',
  ].filter(Boolean)
}

// Everything that happened on a day. Partial effort is listed too, and never as something missing.
export function dayWins(user: Life, stats: Stats, day: string) {
  const all = user.activities.flatMap((a): Win[] => {
    const e = stats.entry(a.id, day),
      ms = stats.time(a.id, day),
      // With "fewer numbers", names and colors tell the day on their own.
      facts = user.prefs?.fewNumbers ? [] : factsOf(a, e, ms, user.prefs?.hideDailyTotal)
    if (!e.done && ms < 60000 && !repetitions(e) && !e.km && !e.page && !e.note) return []
    const part = e.done ? 1 : counted(a) ? Math.min(1, repetitions(e) / (a.goal || 1)) : 0
    return [{ a, e, ms, done: e.done, at: e.at, part, facts }]
  })
  // Newest first when the hour is known, otherwise in the order of the list.
  const done = all.filter((w) => w.done).sort((x, y) => (y.at ?? 0) - (x.at ?? 0))
  return { done, started: all.filter((w) => !w.done), count: done.length, ms: stats.total(day) }
}

// The most recent earlier day with something to be glad about, for a day that has just begun.
export function lastGoodDay(user: Life, stats: Stats, day: string, within = 14) {
  for (let i = 1; i <= within; i++) {
    const k = addDays(day, -i),
      count = user.activities.filter((a) => stats.entry(a.id, k).done).length
    if (count) return { day: k, count, ago: i }
  }
}
// One meaning of a full day for every screen: everything planned for it was done. While the day is
// still going, whatever is offered as open today counts too. Marks added for days before an activity
// existed have no plan to complete.
export function fullDay(user: Life, stats: Stats, day: string, today: string) {
  const { count, done } = stats.progress(day)
  return (
    day <= today &&
    done > 0 &&
    done >= count &&
    (day !== today || !remaining(user, day).length) &&
    user.activities.some((a) => a.since <= day && stats.entry(a.id, day).done)
  )
}
export const activeDay = (user: Life, stats: Stats, day: string) =>
  user.activities.some((a) => stats.entry(a.id, day).done || stats.time(a.id, day) >= 60000)
// Days on which an activity was completed, up to a given day. A total like this only grows.
export function totalDone(user: Life, id: string, through = '9999-12-31') {
  return Object.entries(user.log).filter(([day, entries]) => day <= through && entries[id]?.done).length
}
const rounds = [10, 25, 50, 100, 200, 365, 500, 1000]
// The day an activity reaches a round number, and only that day.
export function milestone(user: Life, id: string, day: string) {
  if (!user.log[day]?.[id]?.done) return 0
  const total = totalDone(user, id, day)
  return rounds.includes(total) ? total : 0
}
