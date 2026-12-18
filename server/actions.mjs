import {
  actionList,
  optionValues,
  switches,
  toolNames,
  presetsUI,
  dayAt,
  addDays,
  sum,
  weekStart,
  featureNames,
  defaultLayout,
  counted as tracksCount,
  timed,
  allDays,
  colors,
  dateOf,
  icons,
  keyOf,
  partsAt,
  saveEntry,
} from '../model.ts'

export function check(condition, message = 'יש לבדוק את הפרטים ולנסות שוב', status = 400) {
  if (!condition) throw Object.assign(new Error(message), { status })
}
export function value(input, max, required = false) {
  check(typeof input === 'string' && input.length <= max && (!required || input.trim().length > 0))
  return input.trim()
}
export function mutate(data, body, now, operationId) {
  // Stable IDs let later edits reference a task or activity created while disconnected.
  const randomUUID = () => operationId || globalThis.crypto.randomUUID()
  const { op, id, day } = body
  const today = dayAt(now, data.boundary)
  const a = data.activities.find((item) => item.id === id)
  const t = data.timer
  function counted(item, reps) {
    const goal = item.goal || 1
    check(Number.isInteger(reps) && reps >= 0 && reps <= 999999)
    return { reps, done: reps >= goal }
  }
  function finish(corrected, mode) {
    check(mode === undefined || (data.prefs?.finishChoice && ['done', 'time', 'both'].includes(mode)))
    if (t.rest) {
      data.timer = null
      return
    }
    if (mode === 'done') {
      const item = data.activities.find((x) => x.id === t.id)
      const before = data.log[today]?.[t.id]
      const reps = Math.min(999999, (before?.reps ?? Number(!!before?.done)) + 1)
      saveEntry(data, t.id, today, counted(item, reps))
      data.timer = null
      return
    }
    const parts = partsAt(t, now)
    if (corrected !== undefined) {
      check(
        Number.isInteger(corrected) && corrected > 0 && corrected <= sum(Object.values(parts)),
        'משך המדידה אינו תקין',
      )
      let left = corrected
      for (const k of Object.keys(parts).sort()) {
        parts[k] = Math.min(left, parts[k])
        left -= parts[k]
      }
    }
    const item = data.activities.find((x) => x.id === t.id)
    for (const [k, ms] of Object.entries(parts)) {
      if (ms > 0)
        saveEntry(data, t.id, k, {
          ms: (data.log[k]?.[t.id]?.ms || 0) + ms,
          ...((mode ? mode === 'both' : data.autoDone)
            ? item.goal > 1
              ? counted(
                  item,
                  Math.min(999999, (data.log[k]?.[t.id]?.reps ?? Number(!!data.log[k]?.[t.id]?.done)) + 1),
                )
              : { done: true, reps: data.log[k]?.[t.id]?.reps || 1 }
            : {}),
        })
    }
    data.timer = null
  }
  switch (op) {
    case 'timeSettings': {
      const { boundary, checkAfter, minutes, breakMinutes, pomodoro } = body
      check([boundary, checkAfter, minutes, breakMinutes].every(Number.isInteger))
      check(
        boundary >= 0 &&
          boundary <= 720 &&
          checkAfter >= 0 &&
          checkAfter <= 1440 &&
          minutes >= 1 &&
          minutes <= 720 &&
          breakMinutes >= 1 &&
          breakMinutes <= 90 &&
          typeof pomodoro === 'boolean',
      )
      check(!t || boundary === (data.boundary || 0), 'יש לסיים את המדידה לפני שינוי שעת סיום היום')
      data.boundary = boundary
      data.checkAfter = checkAfter
      data.countdown = { minutes, breakMinutes, pomodoro }
      return
    }
    case 'timeGoals': {
      check(Array.isArray(body.goals))
      for (const { id, minutes, period } of body.goals) {
        const item = data.activities.find((x) => x.id === id && !x.archived && timed(x))
        check(
          item &&
            ['day', 'week'].includes(period) &&
            Number.isInteger(minutes) &&
            minutes >= 0 &&
            minutes <= (period === 'day' ? 1440 : 10080),
          'יש לבדוק את מספר הדקות ליעד',
        )
        if (minutes) item.timeGoal = { period, minutes }
        else delete item.timeGoal
      }
      return
    }
    case 'rest': {
      check(data.features?.vacation)
      data.rests ??= []
      if (body.remove) {
        const index = data.rests.findIndex((r) => r.key === body.remove)
        check(index >= 0)
        data.rests.splice(index, 1)
      } else {
        const { from, to } = body
        check(
          (id === '' || (a && !a.archived)) &&
            [from, to].every((k) => typeof k === 'string' && k >= '1900-01-01' && keyOf(dateOf(k)) === k) &&
            from <= to,
          'יש לבחור טווח תאריכים תקין',
        )
        check(
          !data.rests.some((r) => (!id || !r.id || r.id === id) && from === r.from && to === r.to),
          'המנוחה כבר מוגדרת בתאריכים האלה',
        )
        data.rests.push({ id, from, to, key: randomUUID() })
      }
      return
    }
    case 'feature': {
      check(featureNames.includes(body.key) && typeof body.enabled === 'boolean')
      data.features ??= {}
      data.features[body.key] = body.enabled
      return
    }
    case 'snooze': {
      check(
        data.features?.reminders &&
          data.features.snooze &&
          a &&
          !a.archived &&
          [10, 60].includes(body.minutes) &&
          (day === today || (day === addDays(today, -1) && a.snooze?.day === day)) &&
          !data.log[day]?.[id]?.done &&
          (a.reminder || a.reminderDays),
      )
      a.snooze = { day, at: now + body.minutes * 60000 }
      return
    }
    case 'reminders': {
      if (body.snooze !== undefined) {
        check(data.features?.reminders && typeof body.snooze === 'boolean')
        data.features.snooze = body.snooze
      }
      check(data.features?.reminders && Array.isArray(body.times))
      const active = new Map(data.activities.filter((x) => !x.archived).map((x) => [x.id, x]))
      check(body.times.length === active.size && new Set(body.times.map((x) => x?.id)).size === active.size)
      for (const row of body.times) {
        const item = active.get(row?.id)
        check(
          item && typeof row.time === 'string' && (!row.time || /^([01]\d|2[0-3]):[0-5]\d$/.test(row.time)),
          'יש לבחור שעה תקינה',
        )
        if (row.days != null)
          check(
            Array.isArray(row.days) &&
              row.days.length === 7 &&
              row.days.every((t) => typeof t === 'string' && (!t || /^([01]\d|2[0-3]):[0-5]\d$/.test(t))),
          )
        if (
          item.reminder !== row.time ||
          JSON.stringify(row.days ?? null) !== JSON.stringify(item.reminderDays ?? null)
        ) {
          item.reminderDays = row.days || undefined
          delete item.snooze
          item.reminder = row.time
          item.reminderSince = now
        }
      }
      return
    }
    case 'rating': {
      check(
        data.features?.mood &&
          typeof day === 'string' &&
          day >= '1900-01-01' &&
          day <= today &&
          keyOf(dateOf(day)) === day,
      )
      data.ratings ??= {}
      if (body.remove === true) delete data.ratings[day]
      else {
        const { mood, energy } = body
        check([mood, energy].every((n) => Number.isInteger(n) && n >= 1 && n <= 5))
        data.ratings[day] = { mood, energy }
      }
      return
    }
    case 'weekly': {
      const entries = body.targets
      check(data.features?.weekly && Array.isArray(entries))
      const start = weekStart(today)
      const active = new Map(data.activities.filter((x) => !x.archived).map((x) => [x.id, x]))
      check(entries.length === active.size && new Set(entries.map((x) => x?.id)).size === active.size)
      for (const row of entries) {
        const item = active.get(row?.id)
        check(item && Number.isInteger(row.target) && row.target >= 0 && row.target <= 7)
        item.weeklyTargets ??= {}
        item.weeklyTargets[start] = row.target
      }
      return
    }
    case 'order': {
      const active = new Map(data.activities.filter((x) => !x.archived).map((x) => [x.id, x]))
      const ids = body.ids
      check(
        data.features?.order &&
          Array.isArray(ids) &&
          ids.length === active.size &&
          new Set(ids).size === active.size &&
          ids.every((key) => active.has(key)),
        'רשימת הפעילויות השתנתה. יש לפתוח את הסידור מחדש',
      )
      let i = 0
      data.activities = data.activities.map((x) => (x.archived ? x : active.get(ids[i++])))
      return
    }
    case 'pref': {
      const { key, val } = body
      check(typeof key === 'string')
      if (key === 'favorites')
        check(
          Array.isArray(val) &&
            val.length <= 4 &&
            new Set(val).size === val.length &&
            val.every((x) => toolNames.includes(x) && x !== 'none'),
        )
      else if (switches.includes(key)) check(typeof val === 'boolean')
      else check(Object.hasOwn(optionValues, key) && optionValues[key].includes(val))
      data.prefs ??= {}
      data.prefs[key] = val
      return
    }
    case 'preset': {
      check(typeof body.key === 'string' && Object.hasOwn(presetsUI, body.key))
      const { tool, start, summary, hideChart, hideHello, hideDate } = presetsUI[body.key]
      const full = body.key === 'full'
      const minimal = body.key === 'minimal'
      const layout = data.layout ?? defaultLayout
      data.prefs = { ...data.prefs, start, hideChart, hideHello, hideDate, order: 'default' }
      data.layout = {
        ...layout,
        tool: full && layout.tool !== 'none' ? layout.tool : tool,
        summary,
        streak: full || (!minimal && layout.streak),
        graph: body.key === 'daily' ? 'progress' : body.key === 'measure' ? 'time' : layout.graph,
      }
      return
    }
    case 'layout': {
      const { tool, summary, streak, graph, hebrew } = body
      check(toolNames.includes(tool) && ['time', 'progress'].includes(graph))
      check([summary, streak, hebrew].every((v) => typeof v === 'boolean'))
      data.layout = { tool, summary, streak, graph, hebrew }
      return
    }
    case 'tap': {
      check(a && !a.archived)
      if (body.action !== undefined) {
        check(actionList(a).includes(body.action))
        a.tap = body.action
      }
      if (body.distance !== undefined) {
        check(typeof body.distance === 'boolean')
        a.distance = body.distance
      }
      return
    }
    case 'shortcuts': {
      const list = body.items
      check(Array.isArray(list) && list.length <= 3 && new Set(list.map((x) => x?.id)).size === list.length)
      data.shortcuts = list.map((row) => {
        const a = data.activities.find((x) => x.id === row?.id && !x.archived)
        check(a && actionList(a).includes(row.action))
        return { id: a.id, action: row.action }
      })
      if (body.show && list.length) data.layout = { ...(data.layout ?? defaultLayout), tool: 'shortcuts' }
      return
    }
    case 'counter':
      check(a && !a.archived && tracksCount(a))
      data.counterId = id
      if (body.show === true) data.layout = { ...(data.layout ?? defaultLayout), tool: 'count' }
      return
    case 'task': {
      data.tasks ??= []
      if (!id) {
        check(data.tasks.length < 100, 'הרשימה מלאה. אפשר להסיר משימות שהושלמו')
        data.tasks.unshift({ id: randomUUID(), text: value(body.text, 120, true), done: false })
      } else {
        const index = data.tasks.findIndex((x) => x.id === id)
        check(index >= 0)
        if (body.remove === true) data.tasks.splice(index, 1)
        else {
          if (body.text !== undefined) {
            data.tasks[index].text = value(body.text, 120, true)
            if (body.postponed !== undefined) {
              check(
                data.prefs?.taskEditing &&
                  typeof body.postponed === 'string' &&
                  (!body.postponed ||
                    (body.postponed >= today && keyOf(dateOf(body.postponed)) === body.postponed)),
              )
              data.tasks[index].postponed = body.postponed
            }
          } else {
            check(typeof body.done === 'boolean')
            data.tasks[index].done = body.done
          }
        }
      }
      return
    }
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
      const changes = tracksCount(a)
        ? counted(a, body.reps)
        : { done: body.done, reps: body.done ? data.log[day]?.[id]?.reps || 1 : 0 }
      if (op === 'entry') {
        if (body.km !== undefined) {
          check(Number.isFinite(body.km) && body.km >= 0 && body.km <= 99999, 'יש להזין מרחק תקין')
          changes.km = body.km
        }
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
      if (data.log[day]?.[id] && !a.archived) data.lastActivity = id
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
      const tracking = body.tracking ?? a?.tracking ?? 'timer'
      check(['timer', 'count', 'check'].includes(tracking))
      check(!t || t.id !== id || tracking === 'timer', 'יש לסיים את המדידה לפני שינוי אופן המעקב')
      const goal = tracking === 'check' ? 1 : (body.goal ?? a?.goal ?? 1)
      check(Number.isInteger(goal) && goal >= 1 && goal <= 999999)
      const unit = tracking === 'count' ? value(body.unit ?? a?.unit ?? 'פעמים', 16, true) : undefined
      if (a && goal !== (a.goal || 1)) {
        const record = data.log[today]?.[id]
        if (record) {
          const reps = record.reps ?? Number(record.done)
          saveEntry(data, id, today, { reps, done: reps >= goal })
        }
      }
      const props = { tracking, unit, goal, name, icon, color, days: [...new Set(days)], monthly }
      if (a) Object.assign(a, props)
      else {
        const item = { ...props, id: randomUUID(), since: today }
        if (body.copyFrom) {
          const source = data.activities.find((x) => x.id === body.copyFrom)
          check(data.features?.duplicate && source)
          for (const prop of ['weeklyTargets', 'reminder', 'reminderDays', 'timeGoal', 'tap', 'distance']) {
            if (source[prop] !== undefined) item[prop] = structuredClone(source[prop])
          }
          item.reminderSince = now
        }
        data.activities.push(item)
        if (tracking === 'count') data.counterId = item.id
      }
      if (!data.activities.some((x) => x.id === data.selected && !x.archived && timed(x)))
        data.selected = data.activities.find((x) => !x.archived && timed(x))?.id || ''
      return
    }
    case 'archive': {
      check(a && t?.id !== id, 'יש לסיים קודם את המדידה')
      if (a.archived) {
        check(!data.activities.some((x) => !x.archived && x.name === a.name), 'כבר קיימת פעילות בשם הזה')
        delete a.archived
        if (!data.selected && timed(a)) data.selected = id
      } else {
        a.archived = today
        if (data.selected === id)
          data.selected = data.activities.find((x) => !x.archived && timed(x))?.id || ''
      }
      return
    }
    case 'select':
      check(a && !a.archived && timed(a) && !t)
      data.selected = id
      return
    case 'start':
      check(a && !a.archived && timed(a))
      if (t) {
        check(body.replace === true && t.id !== id, 'כבר יש מדידה פעילה')
        finish()
      }
      data.selected = id
      data.lastActivity = id
      data.timer = { id, start: now, parts: {}, boundary: data.boundary || 0 }
      if (body.countdown === true) {
        data.timer.limit = (data.countdown?.minutes || 25) * 60000
        data.timer.pomodoro = !!data.countdown?.pomodoro
      }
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
    case 'nextRound': {
      check(t?.pomodoro && t.limit && sum(Object.values(partsAt(t, now))) >= t.limit)
      finish()
      const rest = !t.rest
      data.timer = {
        id: t.id,
        start: now,
        parts: {},
        limit: 60000 * (rest ? data.countdown.breakMinutes : data.countdown.minutes),
        pomodoro: true,
        rest,
        boundary: data.boundary || 0,
      }
      return
    }
    case 'extendTimer': {
      check(data.prefs?.extendTimer && t?.limit && t.limit < 24 * 3600000)
      const parts = partsAt(t, now)
      if (sum(Object.values(parts)) >= t.limit) {
        t.parts = parts
        if (t.start !== null) t.start = now
      }
      t.limit += 300000
      return
    }
    case 'stop':
      check(t)
      finish(body.ms, body.mode)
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
