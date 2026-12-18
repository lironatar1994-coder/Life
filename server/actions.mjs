import { randomUUID } from 'node:crypto'
import { allDays, colors, dateOf, icons, keyOf, partsAt, saveEntry } from '../model.ts'

export function check(condition, message = 'יש לבדוק את הפרטים ולנסות שוב', status = 400) {
  if (!condition) throw Object.assign(new Error(message), { status })
}
export function value(input, max, required = false) {
  check(typeof input === 'string' && input.length <= max && (!required || input.trim().length > 0))
  return input.trim()
}
export function mutate(data, body, now) {
  const { op, id, day } = body
  const today = keyOf(new Date(now))
  const a = data.activities.find((item) => item.id === id)
  const t = data.timer
  function counted(item, k, reps) {
    const goal = item.goal || 1
    check(Number.isInteger(reps) && reps >= 0 && reps <= 999)
    return { reps, done: reps >= goal }
  }
  function finish() {
    const item = data.activities.find((x) => x.id === t.id)
    for (const [k, ms] of Object.entries(partsAt(t, now))) {
      if (ms > 0)
        saveEntry(data, t.id, k, {
          ms: (data.log[k]?.[t.id]?.ms || 0) + ms,
          ...(data.autoDone
            ? item.goal > 1
              ? counted(
                  item,
                  k,
                  Math.min(999, (data.log[k]?.[t.id]?.reps ?? Number(!!data.log[k]?.[t.id]?.done)) + 1),
                )
              : { done: true, reps: data.log[k]?.[t.id]?.reps || 1 }
            : {}),
        })
    }
    data.timer = null
  }
  switch (op) {
    case 'tick':
    case 'entry': {
      check(
        a &&
          typeof day === 'string' &&
          /^\d{4}-\d\d-\d\d$/.test(day) &&
          day >= '1900-01-01' &&
          day <= today &&
          keyOf(dateOf(day)) === day,
        'התאריך אינו זמין למעקב',
      )
      check(typeof body.done === 'boolean')
      const changes =
        a.goal > 1
          ? counted(a, day, body.reps)
          : { done: body.done, reps: body.done ? data.log[day]?.[id]?.reps || 1 : 0 }
      if (op === 'entry') {
        changes.note = value(body.note, 4000)
        changes.book = value(body.book, 160)
        changes.page = value(body.page, 100)
        if (body.ms !== undefined) {
          check(Number.isSafeInteger(body.ms) && body.ms >= 0 && body.ms <= 86400000, 'זמן לא תקין')
          check(t?.id !== id, 'יש לסיים את המדידה לפני עריכת הזמן')
          changes.ms = body.ms
        }
      }
      saveEntry(data, id, day, changes)
      return
    }
    case 'activity': {
      const { days, monthly, icon, color } = body
      check(!id || a)
      check(icons.includes(icon) && colors.includes(color))
      check(Array.isArray(days) && days.length && days.length <= 7 && days.every((n) => allDays.includes(n)))
      check(monthly === null || (Number.isInteger(monthly) && monthly > 0 && monthly <= 31))
      const name = value(body.name, 48, true)
      check(
        !data.activities.some((x) => !x.archived && x.id !== id && x.name === name),
        'כבר קיימת פעילות בשם הזה',
      )
      const goal = body.goal ?? a?.goal ?? 1
      check(Number.isInteger(goal) && goal >= 1 && goal <= 99)
      if (a && goal !== (a.goal || 1)) {
        const record = data.log[today]?.[id]
        if (record) {
          const reps = record.reps ?? Number(record.done)
          saveEntry(data, id, today, { reps, done: reps >= goal })
        }
      }
      const props = { goal, name, icon, color, days: [...new Set(days)], monthly }
      if (a) Object.assign(a, props)
      else {
        const item = { ...props, id: randomUUID(), since: today }
        data.activities.push(item)
        if (!data.selected) data.selected = item.id
      }
      return
    }
    case 'archive': {
      check(a && t?.id !== id, 'יש לסיים קודם את המדידה')
      if (a.archived) {
        check(!data.activities.some((x) => !x.archived && x.name === a.name), 'כבר קיימת פעילות בשם הזה')
        delete a.archived
        if (!data.selected) data.selected = id
      } else {
        a.archived = today
        if (data.selected === id) data.selected = data.activities.find((x) => !x.archived)?.id || ''
      }
      return
    }
    case 'select':
      check(a && !a.archived && !t)
      data.selected = id
      return
    case 'start':
      check(a && !a.archived)
      if (t) {
        check(body.replace === true && t.id !== id, 'כבר יש מדידה פעילה')
        finish()
      }
      data.selected = id
      data.timer = { id, start: now, parts: {} }
      return
    case 'pause':
      check(t && t.start !== null)
      t.parts = partsAt(t, now)
      t.start = null
      return
    case 'resume':
      check(t && t.start === null)
      t.start = now
      return
    case 'stop':
      check(t)
      finish()
      return
    case 'discard':
      check(t)
      data.timer = null
      return
    case 'profile':
      data.name = value(body.name, 40, true)
      check(typeof body.autoDone === 'boolean')
      data.autoDone = body.autoDone
      return
    default:
      check(false, 'פעולה לא מוכרת')
  }
}
