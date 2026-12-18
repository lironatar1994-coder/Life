import {
  type Life,
  type Activity,
  type Entry,
  type Recipe,
  icons,
  colors,
  isPlan,
  addDays,
  allDays,
  weekStart,
  weekScore,
  frozenWeek,
  weeklyTarget,
  remaining,
  planned,
  resting,
  due,
  range,
  sum,
  blank,
  repetitions,
  counted,
  timed,
} from '../model.ts'
export const flags = {
  world: 'עולם מתפתח',
  levels: 'רמות ונקודות ניסיון',
  fx: 'אפקטים בסימון ובהשלמה',
  streaks: 'רצפים ושיאים',
  prizes: 'פרסים ועיצובים',
  mission: 'משימה יומית במקום הכלי הראשי',
  lightDay: 'יום עמוס',
  summary: 'סיכום שבועי ומשוב',
  advice: 'התאמת יעדים אחרי שבוע',
  trails: 'אתגרי התמדה',
}
export type Flag = keyof typeof flags
export const modes = { clean: 'נקי', soft: 'עדין', game: 'משחקי', custom: 'אישי' }
export type Mode = keyof typeof modes
export const challenges = [
  ['התחלה חדשה', 7, 'תכנון היום', 'dawn'],
  ['קריאה בכל יום', 14, 'קריאה', 'read'],
  ['שגרת בוקר', 21, 'תנועה קלה', 'walk'],
  ['כושר ותנועה', 30, 'אימון', 'weight'],
  ['לימוד תורה', 30, 'לימוד תורה', 'study'],
  ['פחות זמן מסך', 30, 'זמן בלי מסכים', 'phone'],
  ['התפתחות אישית', 90, 'צעד אישי', 'star'],
] as const
export type Trail = { kind: number; id: string; start: string }
export const rewards = [
  ['sky', 'מצפה כוכבים', 'רקע לסטופר', 2],
  ['ring', 'מסגרת זריחה', 'מסגרת לפרופיל', 3],
  ['violet', 'דמדומים', 'צבע לטבלה', 4],
  ['stamp', 'חותם כוכב', 'סימון ביצוע', 5],
  ['aurora', 'זוהר צפוני', 'עולם נוסף', 6],
  ['fireworks', 'אבק כוכבים', 'אפקט השלמה', 8],
  ['crown', 'כתר התמדה', 'מסגרת לפרופיל', 10],
  ['dunes', 'חולות זהב', 'רקע לסטופר', 12],
  ['island', 'אי השקיעה', 'עולם נוסף', 15],
  ['amber', 'ענבר', 'צבע לטבלה', 18],
] as const
export type Journey = {
  mode?: Mode
  options?: Flag[]
  wear?: string[]
  frozen?: string[]
  busy?: string[]
  trails?: Trail[]
}
export function enabled(data: Life, k: Flag) {
  const g = data.journey
  if (g?.mode === 'custom') return !!g.options?.includes(k)
  if (g?.mode === 'soft') return ['fx', 'streaks'].includes(k)
  return g?.mode === 'game' && k !== 'mission'
}
export const gameOn = (u: Life) => !!u.journey?.mode && u.journey.mode !== 'clean'
export function safeRecipe(x: unknown): Recipe {
  const fail = (): never => {
    throw Object.assign(new Error('התבנית אינה תקינה. יש לבחור עד 40 פעילויות שונות.'), { status: 400 })
  }
  function str(s: unknown, max: number) {
    return typeof s === 'string' && s.trim() && s.length <= max ? s.trim() : fail()
  }
  const b = x as Recipe
  if (
    !b ||
    !icons.includes(b.icon) ||
    !colors.includes(b.color) ||
    !isPlan(b.world) ||
    !Array.isArray(b.rows) ||
    !b.rows.length ||
    b.rows.length > 40
  )
    return fail()
  const names = new Set<string>()
  const rows = b.rows.map((r) => {
    if (
      !r ||
      !icons.includes(r.icon) ||
      !colors.includes(r.color) ||
      !Array.isArray(r.days) ||
      !r.days.length ||
      r.days.length > 7 ||
      new Set(r.days).size !== r.days.length ||
      r.days.some((d) => !allDays.includes(d))
    )
      return fail()
    const tracking = r.tracking ?? 'timer',
      goal = r.goal ?? 1,
      monthly = r.monthly ?? null
    if (
      !['timer', 'check', 'count'].includes(tracking) ||
      !Number.isInteger(goal) ||
      goal < 1 ||
      goal > 999999 ||
      (tracking === 'check' && goal !== 1) ||
      (monthly !== null && (!Number.isInteger(monthly) || monthly < 1 || monthly > 31))
    )
      return fail()
    const name = str(r.name, 48),
      key = name.normalize('NFKC').toLowerCase().replace(/\s+/g, ' ')
    if (names.has(key)) return fail()
    names.add(key)
    return {
      name,
      icon: r.icon,
      color: r.color,
      tracking,
      days: [...r.days],
      monthly,
      goal,
      unit: tracking === 'count' ? str(r.unit || 'פעמים', 16) : undefined,
    }
  })
  return { name: str(b.name, 36), color: b.color, world: b.world, icon: b.icon, rows }
}
export function lightGoal(a: Activity) {
  if (counted(a) && a.goal && a.goal > 1)
    return {
      kind: 'count',
      amount: Math.max(1, Math.round(a.goal / 10)),
      full: a.goal,
      unit: a.unit || 'פעמים',
    } as const
  if (timed(a)) {
    const full = a.timeGoal?.period === 'day' ? a.timeGoal.minutes : 0
    return {
      kind: 'time',
      amount: full ? Math.max(1, Math.min(10, Math.ceil(full / 4))) : 5,
      full,
      unit: 'דק׳',
    } as const
  }
  return { kind: 'check', amount: 1, full: 1, unit: '' } as const
}
export function lightDone(a: Activity, e: Entry) {
  const g = lightGoal(a)
  return (
    e.done ||
    (g.kind === 'time' ? e.ms >= 60000 * g.amount : g.kind === 'count' && repetitions(e) >= g.amount)
  )
}
export function weekProgress(u: Life, day: string) {
  const end = addDays(weekStart(day), 6)
  const rows = u.activities
    .filter((a) => a.since <= end && (!a.archived || a.archived > weekStart(day)))
    .map((a) => weekScore(u, a, end, end))
  const goal = sum(rows.map((r) => r.expected)),
    done = sum(rows.map((r) => r.credit))
  return {
    goal,
    done,
    rate: goal ? (done >= goal ? 100 : Math.min(99, Math.round((done / goal) * 100))) : 0,
    perfect: !!goal && done >= goal,
  }
}
export function dayProgress(u: Life, k: string) {
  const todo = u.activities.filter((a) => planned(u, a, k))
  const done = todo.filter((a) => u.log[k]?.[a.id]?.done).length
  return { goal: todo.length, done, perfect: done > 0 && done === todo.length }
}
export function trailScore(u: Life, t: Trail, today: string) {
  const total = challenges[t.kind][1]
  const days = Array.from({ length: total }, (_, i) => addDays(t.start, i))
  const marks = days.map((d) => d <= today && !!u.log[d]?.[t.id]?.done)
  const count = marks.filter(Boolean).length
  return { days, marks, count, total, complete: count === total, ended: days[total - 1] < today }
}
export const ranks = [
  [100, 'מאסטרים של קצב'],
  [50, 'אלופי ההתמדה'],
  [20, 'מתמידים'],
  [10, 'בונים שגרה'],
  [5, 'נכנסים לקצב'],
  [1, 'יוצאים לדרך'],
] as const
// Scores are derived from the current diary. Edits, undo and shared rows cannot generate duplicate credit.
export function score(u: Life, today: string) {
  const days: Record<string, number> = {}
  let last = '',
    comebacks = 0,
    best = 0,
    streak = 0
  // A protected day preserves continuity but never counts as an extra active day.
  const frozen = new Set(u.journey?.frozen || [])
  const breakBetween = (from: string, until: string) => {
    for (let day = addDays(from, 1); day < until; day = addDays(day, 1)) {
      if (frozen.has(day)) continue
      if (u.features?.vacation && u.rests?.some((r) => !r.id && r.from <= day && day <= r.to)) continue
      return true
    }
    return false
  }
  const weeks = new Set<string>()
  for (const k of Object.keys(u.log).sort()) {
    if (k > today) continue
    const rec = u.log[k]
    const done = Object.values(rec).filter((e) => e.done).length
    const part = Object.values(rec).filter((e) => !e.done && (e.ms > 0 || !!e.reps)).length
    if (!done && !part) continue
    const back = !!last && breakBetween(last, k)
    const consecutive = !!last && !back
    if (back) comebacks++
    streak = consecutive ? streak + 1 : 1
    best = Math.max(streak, best)
    days[k] = done * 10 + part * 3 + (back ? 10 : consecutive ? 5 : 0) + (dayProgress(u, k).perfect ? 15 : 0)
    last = k
    weeks.add(weekStart(k))
  }
  let perfectWeeks = 0
  for (const w of weeks) {
    if (!weekProgress(u, w).perfect) continue
    perfectWeeks++
    const k = range(w, 'week')
      .filter((d) => days[d])
      .at(-1)!
    days[k] += 35
  }
  const wins = (u.journey?.trails || []).filter((t) => trailScore(u, t, today).complete)
  for (const win of wins) {
    const k = addDays(win.start, challenges[win.kind][1] - 1)
    days[k] = (days[k] || 0) + 100
  }
  const xp = sum(Object.values(days)),
    level = 1 + Math.floor(xp / 100)
  return {
    xp,
    level,
    days,
    best,
    streak: last && !breakBetween(last, today) ? streak : 0,
    comebacks,
    perfectWeeks,
    wins,
    title: ranks.find(([n]) => level >= n)![1],
  }
}
export function streakInfo(u: Life, a: Activity, today: string) {
  const weekly = !!weeklyTarget(u, a, today),
    frozen = new Set(u.journey?.frozen || [])
  let current = 0,
    best = 0
  const first = Object.keys(u.log)
    .filter((k) => k >= a.since && u.log[k][a.id]?.done)
    .sort()[0]
  if (!first) return { weekly, current, best }
  for (let k = weekly ? weekStart(first) : first; k <= today; k = addDays(k, weekly ? 7 : 1)) {
    if (weekly) {
      const w = weekScore(u, a, k, today)
      if (!w.target) continue
      if (w.done >= w.target) current++
      else if (k !== weekStart(today) && !frozenWeek(u, a, k, w.done, w.target)) current = 0
    } else {
      if (!due(a, k) || weeklyTarget(u, a, k)) continue
      if (u.log[k]?.[a.id]?.done) current++
      else if (k !== today && !frozen.has(k) && !resting(u, a.id, k)) current = 0
    }
    best = Math.max(best, current)
  }
  return { weekly, current, best }
}
export function suggestion(u: Life, today: string) {
  const last = addDays(weekStart(today), -1)
  for (const a of u.activities) {
    if (
      a.archived ||
      a.since > weekStart(last) ||
      a.monthly ||
      a.weeklyTargets?.[addDays(weekStart(today), 7)] !== undefined
    )
      continue
    const w = weekScore(u, a, last, last)
    if (w.done >= 1 && w.done < w.expected && w.expected >= 3)
      return { a, done: w.done, goal: w.expected, target: Math.max(w.done, w.expected - 1) }
  }
}
export function dailyPick(u: Life, today: string) {
  const list = remaining(u, today)
  return list.find((a) => !!u.log[today]?.[a.id]) || list.find((a) => a.timeGoal || counted(a)) || list[0]
}
export function activeBusy(u: Life, day: string) {
  return enabled(u, 'lightDay') && !!u.journey?.busy?.includes(day)
}
export function miniValue(a: Activity, e = blank) {
  return lightGoal(a).kind === 'time' ? Math.floor(e.ms / 60000) : repetitions(e)
}
