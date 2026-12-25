import { counted, repetitions, sessionLabel, type Activity } from '../model.ts'
import type { useLife } from './common'

// One tap on an activity marks it, or counts one more. A goal already reached opens instead.
export function runTap(ctx: ReturnType<typeof useLife>, a: Activity, day: string, more = false) {
  const { today, open, stats, act, busy } = ctx
  if (busy || day > today) return
  const e = stats.entry(a.id, day)
  if (!counted(a) && !a.repeatLimit)
    return act({ op: 'tick', id: a.id, day, done: !e.done }, e.done ? 'הסימון הוסר' : 'הושלם · ' + a.name)
  const n = repetitions(e),
    goal = a.goal || 1
  if (a.repeatLimit ? n >= a.repeatLimit : n >= 999999 || (!more && n >= goal))
    return open({ kind: 'entry', id: a.id, day })
  return act(
    { op: 'tick', id: a.id, day, reps: n + 1, done: n + 1 >= goal },
    a.name + ' · ' + (a.repeatLimit ? sessionLabel(n + 1) : n + 1 + ' מתוך ' + goal),
  )
}
