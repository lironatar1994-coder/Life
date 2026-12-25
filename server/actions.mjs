import {
  flags,
  modes,
  rewards,
  score,
  safeRecipe,
  challenges,
  trailScore,
  suggestion,
  lightGoal,
  activeBusy,
  enabled,
} from '../src/quests.ts'
import { cueFor, minutesOf, reminderTime } from '../src/habits.ts'
import {
  isBoard,
  tableRows,
  matchRow,
  templates,
  designKeys,
  currentDesign,
  styledDesign,
  homeStyles,
  addActions,
  allSwipe,
  displayProfile,
  displayFields,
  quickPrefs,
  momentLinks,
  momentViews,
  applyProfile,
  prefGroups,
  defaultLook,
  resetLook,
  looks,
  activeTimer,
  available,
  actionList,
  optionValues,
  setSceneMotion,
  wallpapers,
  colorSchemes,
  switches,
  toolNames,
  presetsUI,
  dayAt,
  addDays,
  freshColor,
  sum,
  weekStart,
  featureNames,
  defaultLayout,
  counted as tracksCount,
  repetitions,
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
// Remember when something was completed, whichever control completed it. Earlier entries have
// no time and stay that way: a guess would put a false hour in the diary.
export function mutate(data, body, now, operationId) {
  const today = dayAt(now, data.boundary)
  const finished = new Set(Object.entries(data.log[today] ?? {}).flatMap(([id, e]) => (e.done ? [id] : [])))
  perform(data, body, now, operationId)
  for (const [id, entry] of Object.entries(data.log[today] ?? {}))
    if (entry.done && !finished.has(id)) {
      const cue = cueFor(data, id, today, now)
      if (cue) entry.cue = cue
      else delete entry.cue
      entry.at = now
    }
  for (const day of new Set([today, body.day]))
    for (const entry of Object.values(data.log[day] ?? {}))
      if (!entry.done) {
        delete entry.at
        delete entry.cue
      }
}
// Exactly as it was written in the evening: no plans, reminders, links or measurements.
function untouchedWish(data, item) {
  const { id } = item
  const linked = [data.boards, data.shortcuts, data.rests, data.journey, data.timer, data.others]
  return (
    !item.archived &&
    [
      'reminder',
      'reminderDays',
      'snooze',
      'timeGoal',
      'weeklyTargets',
      'folder',
      'slot',
      'pinned',
      'tap',
      'hold',
    ].every((key) => !item[key]) &&
    data.selected !== id &&
    data.counterId !== id &&
    !linked.some((part) => JSON.stringify(part ?? null).includes(JSON.stringify(id)))
  )
}
function perform(data, body, now, operationId) {
  // Stable IDs let later edits reference a task or activity created while disconnected.
  const randomUUID = () => operationId || globalThis.crypto.randomUUID()
  const { op, id, day } = body
  const screen = body.screen
  if (
    data.prefs?.separate &&
    (screen === 'phone' || screen === 'desktop') &&
    (['look', 'headline', 'layout', 'scene', 'preset', 'counter', 'shortcuts', 'design', 'style'].includes(
      op,
    ) ||
      (op === 'pref' && displayFields.includes(body.key)) ||
      (op === 'resetPrefs' && ['home', 'appearance', 'tablePrefs', 'mobile'].includes(body.key)))
  ) {
    const view = applyProfile(data, data.screens?.[screen] || displayProfile(data))
    view.originalDesign = data.priorScreens?.[screen]
    mutate(view, { ...body, screen: null }, now, operationId)
    if (op === 'design' || op === 'style') {
      data.priorScreens ??= {}
      data.priorScreens[screen] = view.originalDesign
    }
    data.screens ??= {}
    data.screens[screen] = displayProfile(view)
    for (const key of ['counterId', 'shortcuts', 'scenes', 'options']) if (view[key]) data[key] = view[key]
    return
  }
  const today = dayAt(now, data.boundary)
  const a = data.activities.find((item) => item.id === id)
  const t = data.timer
  function counted(item, reps) {
    const goal = item.goal || 1
    check(Number.isInteger(reps) && reps >= 0 && reps <= 999999)
    return { reps, done: reps >= goal }
  }
  function nextSession(item, day) {
    const record = data.log[day]?.[item.id]
    const n = record ? repetitions(record) : 0
    // Keep earlier totals intact if the user lowered the limit.
    return counted(item, n >= (item.repeatLimit ?? 999999) ? n : n + 1)
  }
  function promote() {
    data.timer = data.others?.pop() || null
    if (data.timer) data.selected = data.timer.id
  }
  function finish(corrected, mode) {
    check(mode === undefined || (data.prefs?.finishChoice && ['done', 'time', 'both'].includes(mode)))
    if (t.rest) {
      data.timer = null
      return
    }
    if (mode === 'done') {
      const item = data.activities.find((x) => x.id === t.id)
      saveEntry(data, t.id, today, nextSession(item, today))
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
      const measurement = {}
      if (ms > 0 && data.prefs?.runs) {
        const dayStart = dateOf(k),
          dayEnd = dateOf(addDays(k, 1))
        dayStart.setHours(0, t.boundary || 0, 0, 0)
        dayEnd.setHours(0, t.boundary || 0, 0, 0)
        const start = Math.max(t.began ?? t.start ?? now - ms, +dayStart)
        const end = Math.min(t.pausedAt ?? now, +dayEnd)
        const span = start < end ? { start, end: t.limit || corrected ? Math.min(end, start + ms) : end } : {}
        measurement.runs = [
          ...(data.log[k]?.[t.id]?.runs || []),
          { key: randomUUID(), ...span, ms, note: value(body.runNote ?? '', 500) },
        ]
      }
      if (ms > 0)
        saveEntry(data, t.id, k, {
          ...measurement,
          ms: (data.log[k]?.[t.id]?.ms || 0) + ms,
          ...((mode ? mode === 'both' : data.autoDone)
            ? item.goal > 1 || item.repeatLimit
              ? nextSession(item, k)
              : { done: true, reps: data.log[k]?.[t.id]?.reps || 1 }
            : {}),
        })
    }
    data.timer = null
  }
  switch (op) {
    case 'memo': {
      data.notes ??= []
      if (id) {
        const idx = data.notes.findIndex((x) => x.id === id)
        check(idx >= 0)
        if (body.remove) data.notes.splice(idx, 1)
        else data.notes[idx].text = value(body.text, 4000, true)
      } else {
        check(!body.remove)
        data.notes.unshift({ id: randomUUID(), day: today, text: value(body.text, 4000, true) })
      }
      return
    }
    case 'focus': {
      check(
        typeof day === 'string' &&
          /^\d{4}-\d\d-\d\d$/.test(day) &&
          keyOf(dateOf(day)) === day &&
          day >= today &&
          day <= addDays(today, 7),
      )
      check(id === '' || (a && !a.archived))
      const text = body.text === undefined ? '' : value(body.text, 48)
      const former = data.activities.find((x) => x.id === data.focus?.[day])
      // A one-day activity written for this choice leaves with it, but only while nothing at all has
      // happened to it. Anything recorded, edited, linked or running keeps it.
      if (former?.wish === day && former.id !== id && former.name !== text) {
        const last = Object.keys(data.log)
          .filter((k) => data.log[k][former.id])
          .sort()
          .at(-1)
        if (last) former.once = former.wish = last
        else if (untouchedWish(data, former)) data.activities = data.activities.filter((x) => x !== former)
      }
      let chosen = id
      if (text) {
        const named = data.activities.filter((x) => !x.archived && x.name === text)
        // The same small thing again: a wish from an earlier day moves here, with what it has recorded.
        const again = named.find((x) => x.wish && x.once < day)
        if (again) {
          again.once = again.wish = day
          again.days = [dateOf(day).getDay()]
        }
        const same = named.find((x) => available(data, x, day))
        chosen = same?.id ?? randomUUID()
        if (!same)
          data.activities.push({
            id: chosen,
            name: text,
            icon: 'star',
            color: freshColor(data.activities),
            tracking: 'check',
            goal: 1,
            days: [dateOf(day).getDay()],
            monthly: null,
            once: day,
            wish: day,
            since: today,
          })
      }
      data.focus = Object.fromEntries(
        Object.entries(data.focus ?? {}).filter(([k]) => k !== day && k >= addDays(today, -30)),
      )
      if (chosen) data.focus[day] = chosen
      return
    }
    case 'keep': {
      check(
        typeof day === 'string' &&
          /^\d{4}-\d\d-\d\d$/.test(day) &&
          keyOf(dateOf(day)) === day &&
          day <= today,
      )
      const text = value(body.text, 280)
      data.keeps ??= {}
      if (text) data.keeps[day] = text
      else delete data.keeps[day]
      return
    }
    case 'jot': {
      check(
        a &&
          !a.archived &&
          typeof day === 'string' &&
          day <= today &&
          day >= '1900-01-01' &&
          keyOf(dateOf(day)) === day,
      )
      const prev = data.log[day]?.[id]
      const note = [prev?.note, value(body.text, 4000, true)].filter(Boolean).join('\n')
      check(note.length <= 4000, 'ההערה ארוכה מדי. אפשר לערוך את ההערה הקיימת בפרטי היום')
      saveEntry(data, id, day, { note })
      return
    }
    case 'measurement': {
      check(
        data.prefs?.runs &&
          a &&
          typeof day === 'string' &&
          keyOf(dateOf(day)) === day &&
          day <= today &&
          day >= '1900-01-01',
      )
      const prev = data.log[day]?.[id]
      const runs = [...(prev?.runs || [])]
      const idx = runs.findIndex((x) => x.key === body.key)
      check(!body.key || idx >= 0, 'המדידה השתנתה. יש לפתוח מחדש')
      const old = idx >= 0 ? runs[idx] : null
      let ms = (prev?.ms || 0) - (old?.ms || 0)
      if (body.remove) {
        check(old)
        runs.splice(idx, 1)
      } else {
        check(Number.isSafeInteger(body.ms) && body.ms > 0 && body.ms <= 86400000, 'משך המדידה אינו תקין')
        const next = { ...old, key: old?.key || randomUUID(), ms: body.ms, note: value(body.note ?? '', 500) }
        if (old?.start && old.ms !== next.ms) next.end = old.start + next.ms
        if (idx < 0) runs.push(next)
        else runs[idx] = next
        ms += body.ms
      }
      saveEntry(data, id, day, { runs, ms })
      return
    }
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
      // An evening note after midnight needs a day that is still going.
      const note = data.options?.evening
      if (note && note < '12:00' && minutesOf(note) >= boundary) delete data.options.evening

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
    case 'alertAction': {
      check(
        data.features?.reminders &&
          data.prefs?.notifyActions &&
          a &&
          !a.archived &&
          today === day &&
          !data.log[day]?.[id]?.done,
      )
      const { chosen, time } = reminderTime(data, a, day)
      const later = a.snooze?.day === day && String(a.snooze.at)
      // Handled reminders are remembered by the chosen hour, also when the habit moved them.
      const slot = later || chosen
      check(
        slot && [slot, later || time].includes(body.time) && a.lastAlert !== day + '/' + slot,
        'התזכורת כבר טופלה או השתנתה',
      )
      if (body.action === 'play') {
        check(
          timed(a) && !activeTimer(data, id) && (!t || (data.prefs.parallel && !t.limit)),
          'יש מדידה אחרת פעילה. אפשר לעבור אליה מהסטופר',
        )
        mutate(data, { op: 'start', id, parallel: !!t }, now, operationId)
      } else {
        check(body.action === 'check')
        const reps = (data.log[day]?.[id]?.reps || 0) + 1
        saveEntry(data, id, day, tracksCount(a) ? counted(a, reps) : { done: true, reps: 1 })
      }
      a.lastAlert = day + '/' + slot
      return
    }
    case 'snooze': {
      check(
        data.features?.reminders &&
          (data.features.snooze || data.prefs?.snoozeCustom) &&
          a &&
          !a.archived &&
          ((data.features.snooze && [10, 60].includes(body.minutes)) ||
            (data.prefs?.snoozeCustom && body.minutes === (data.options?.later || 15))) &&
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
    case 'choice': {
      const { key, val } = body
      if (key === 'momentLinks')
        check(
          Array.isArray(val) &&
            val.length <= 3 &&
            new Set(val).size === val.length &&
            val.every((k) => momentLinks.includes(k)),
          'אפשר לבחור עד שלושה קיצורים שונים',
        )
      else if (key === 'add')
        check(
          Array.isArray(val) &&
            val.length > 0 &&
            new Set(val).size === val.length &&
            val.every((x) => addActions.includes(x)),
        )
      else if (key === 'primary') check(val === 'menu' || addActions.includes(val))
      else if (key === 'right' || key === 'left') check(allSwipe.includes(val))
      else if (key === 'times' || key === 'amounts')
        check(
          Array.isArray(val) &&
            val.length > 0 &&
            val.length <= 4 &&
            val.every((n) => Number.isInteger(n) && n > 0 && n <= (key === 'times' ? 1440 : 999999)),
          'יש לבחור עד ארבעה מספרים חיוביים',
        )
      else if (key === 'quickPrefs')
        check(
          Array.isArray(val) &&
            val.length === 4 &&
            new Set(val).size === 4 &&
            val.every((k) => quickPrefs.includes(k)),
          'יש לבחור ארבע הגדרות שונות',
        )
      else if (key === 'pins')
        check(
          Array.isArray(val) && val.length <= 5 && val.every((x) => typeof x === 'string' && x.length <= 48),
          'אפשר לנעוץ עד חמש הגדרות',
        )
      else if (key === 'silence')
        check(
          Array.isArray(val) &&
            val.length === 2 &&
            val[0] !== val[1] &&
            val.every((n) => typeof n === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(n)),
          'יש לבחור שעות שונות',
        )
      else if (key === 'later') check(Number.isInteger(val) && val > 0 && val <= 720)
      else if (key === 'evening')
        // After midnight only while the personal day is still going. Otherwise the day would be empty.
        check(
          typeof val === 'string' &&
            /^([01]\d|2[0-3]):[0-5]\d$/.test(val) &&
            (val >= '12:00' || minutesOf(val) < (data.boundary || 0)),
          'יש לבחור שעה מהצהריים ועד סוף היום',
        )
      else check(false)
      data.options ??= {}
      data.options[key] = val
      return
    }
    case 'look': {
      const { key } = body
      if (key === 'reset') {
        data.prefs = resetLook(data.prefs)
        return
      }
      check(typeof key === 'string' && Object.hasOwn(looks, key))
      const { palette, wallpaper, lighting } = looks[key]
      data.prefs = {
        ...data.prefs,
        horizon: true,
        previousLook: false,
        classicView: false,
        showLandscape: false,
        palette,
        wallpaper,
        lighting,
        wallBottom: false,
        intensity: 55,
      }
      return
    }
    case 'headline': {
      check(optionValues.headline.includes(body.key))
      const prefs = (data.prefs ??= {})
      if (body.key === 'custom') {
        const text = value(body.text, 32, true)
        check(!/[\r\n]/.test(text))
        prefs.headlineText = text
      }
      prefs.headline = body.key
      prefs.hideHello = body.key === 'today'
      prefs.showGreeting = !prefs.hideHello
      return
    }
    case 'resetPrefs': {
      check(typeof body.key === 'string' && Object.hasOwn(prefGroups, body.key))
      if (body.key === 'watches') check(!data.others?.length, 'יש לסיים את המדידות הנוספות')
      for (const key of prefGroups[body.key]) if (data.prefs) delete data.prefs[key]
      if (body.key === 'home') {
        data.layout = { ...defaultLayout }
        data.prefs = { ...data.prefs, horizon: true }
      }
      if (body.key === 'appearance') {
        data.prefs = { ...data.prefs, ...defaultLook }
        delete data.prefs.hideHello
        delete data.prefs.showGreeting
      }
      for (const key of {
        notifications: ['later', 'silence', 'evening', 'habitSince'],
        mobile: ['left', 'right'],
        quickAdd: ['add', 'primary', 'times', 'amounts'],
      }[body.key] || [])
        if (data.options) delete data.options[key]
      return
    }
    case 'scene': {
      const name = value(body.name, 32, true)
      data.scenes ??= []
      const item = data.scenes.find((x) => x.name === name)
      if (body.save === true) {
        check(!item && data.scenes.length < 12, 'יש לבחור שם חדש. אפשר לשמור עד 12 פריסות')
        data.scenes.push({ name, view: displayProfile(data) })
      } else {
        check(item)
        if (body.remove) data.scenes = data.scenes.filter((x) => x !== item)
        else Object.assign(data, applyProfile(data, item.view))
      }
      return
    }
    case 'momentViews': {
      check(typeof body.enabled === 'boolean')
      for (const key of momentViews) mutate(data, { op: 'pref', key, val: body.enabled, screen }, now)
      return
    }
    case 'pref': {
      const { key, val } = body
      check(typeof key === 'string')
      if (key === 'autoSwitch' && val) check(!data.others?.length, 'יש לסיים את המדידות הנוספות')
      if (key === 'parallel' && !val) check(!data.others?.length, 'יש לסיים קודם את המדידות הנוספות')
      if (key === 'headline')
        return mutate(data, { op: 'headline', key: val, text: data.prefs?.headlineText }, now)
      if (key === 'favorites')
        check(
          Array.isArray(val) &&
            val.length <= 4 &&
            new Set(val).size === val.length &&
            val.every((x) => toolNames.includes(x) && x !== 'none'),
        )
      else if (key === 'wallpaper') check(wallpapers.includes(val))
      else if (key === 'scheme') check(colorSchemes.includes(val))
      else if (key === 'liveWaves') check(typeof val === 'boolean')
      else if (key === 'intensity') check(Number.isInteger(val) && val >= 0 && val <= 100)
      else if (switches.includes(key)) check(typeof val === 'boolean')
      else check(Object.hasOwn(optionValues, key) && optionValues[key].includes(val))
      data.prefs ??= {}
      if (key === 'sceneMotion' || key === 'sceneMode') setSceneMotion(data.prefs, key, val)
      else data.prefs[key] = val
      // The three preview levels combine check feedback and scene response in one revision.
      if (key === 'plainArt' && (!val || typeof body.quietMarks === 'boolean'))
        data.prefs.quietMarks = !!val && body.quietMarks === true
      if (key === 'quietMarks' && val) data.prefs.plainArt = true
      if (key === 'dayChart' && val) data.prefs.hideChart = false
      if (key === 'hideChart') data.prefs.dayChart = !val
      if (key === 'showGreeting') data.prefs.hideHello = !val
      if (key === 'hideHello') data.prefs.showGreeting = !val
      if (key === 'watchCard' && val) {
        data.prefs.hideTool = false
        delete data.prefs.rowCountdown
      }
      if (key === 'smartReminders' && val) data.options = { ...data.options, habitSince: now }
      if (key === 'runNotes' && val) data.prefs.runs = true
      if (key === 'runs' && !val) data.prefs.runNotes = false
      if (key === 'autoSwitch' && val && data.prefs.parallel) data.prefs.parallel = false
      if (key === 'parallel' && val) data.prefs.autoSwitch = false
      if (val && ['averages', 'comparison', 'popularHours', 'records', 'heatmap', 'forecast'].includes(key))
        data.prefs.insights = true
      return
    }
    case 'design':
    case 'style': {
      const restore = op === 'style' && body.key === 'original'
      if (op === 'style') check(restore ? data.originalDesign : homeStyles.includes(body.key))
      const view =
        op === 'design'
          ? body.view
          : restore
            ? data.originalDesign
            : styledDesign(body.key, data.prefs?.classicView)
      check(view?.layout && view.prefs && typeof view.prefs === 'object' && !Array.isArray(view.prefs))
      const draft = { ...data, prefs: { ...data.prefs } }
      for (const key of designKeys) delete draft.prefs[key]
      for (const [key, val] of Object.entries(view.prefs)) {
        check(designKeys.includes(key))
        mutate(draft, { op: 'pref', key, val }, now)
      }
      const { tool, summary, streak, graph, hebrew } = view.layout
      mutate(draft, { op: 'layout', tool, summary, streak, graph, hebrew }, now)
      check(
        !draft.prefs.hideBoard ||
          draft.prefs.bare ||
          !draft.prefs.hideChart ||
          (!draft.prefs.hideTool && tool !== 'none'),
        'צריך להשאיר לפחות רכיב אחד במסך',
      )
      if (restore) delete data.originalDesign
      else data.originalDesign ??= currentDesign(data)
      data.layout = draft.layout
      data.prefs = draft.prefs
      return
    }
    case 'preset': {
      check(typeof body.key === 'string' && Object.hasOwn(presetsUI, body.key))
      const { tool, start, summary, hideChart, hideHello, hideDate } = presetsUI[body.key]
      const full = body.key === 'full'
      const minimal = body.key === 'minimal'
      const layout = data.layout ?? defaultLayout
      data.prefs = {
        ...data.prefs,
        start,
        dayChart: !hideChart,
        watchCard: full || body.key === 'measure',
        hideChart,
        hideHello,
        hideDate,
        order: 'default',
        hideBoard: false,
        hideTool: false,
        bare: false,
      }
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
      // One atomic choice, scoped to the current display profile. Never
      // start, stop or switch a running measurement when editing layout.
      if (body.clockView !== undefined) {
        const row = body.clockView === 'row'
        check(row || ['compact', 'full', 'auto'].includes(body.clockView))
        check(row || tool === 'timer' || tool === 'countdown')
        data.prefs ??= {}
        const p = data.prefs
        p.watchCard = !row && tool === 'timer'
        p.rowCountdown = row && tool === 'countdown'
        p.dockWatch = false
        if (row) {
          p.externalClock = false
          p.hideActions = false
          p.hideBoard = false
        } else {
          p.watchSize = body.clockView
          p.hideTool = false
        }
        data.layout = { tool, summary, streak, graph, hebrew }
        return
      }
      if (
        !data.prefs?.classicView &&
        (body.pickTool === true || tool !== (data.layout ?? defaultLayout).tool)
      ) {
        data.prefs ??= {}
        data.prefs.hideTool = false
        delete data.prefs.rowCountdown
        data.prefs.watchCard = tool === 'timer'
      }
      data.layout = { tool, summary, streak, graph, hebrew }
      return
    }
    case 'tap': {
      check(a && !a.archived)
      if (body.action !== undefined) {
        check(actionList(a).includes(body.action))
        a.tap = body.action
      }
      if (body.hold !== undefined) {
        const base = ['quick', 'entry', 'note', 'edit']
        if (tracksCount(a)) base.push('amount', 'plus')
        if (timed(a)) base.push('start', 'minutes')
        check(base.includes(body.hold))
        if (body.hold === 'plus') {
          check(Number.isInteger(body.step) && body.step > 0 && body.step <= 999999)
          a.step = body.step
        }
        a.hold = body.hold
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
      if (a.repeatLimit && body.reps !== undefined)
        check(body.reps <= Math.max(a.repeatLimit, data.log[day]?.[id]?.reps ?? 0), 'חריגה ממספר הפעמים ביום')
      const changes =
        tracksCount(a) || (a.repeatLimit && body.reps !== undefined)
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
          check(!activeTimer(data, id), 'יש לסיים את המדידה לפני עריכת הזמן')
          check(
            body.ms >= sum((data.log[day]?.[id]?.runs || []).map((r) => r.ms)),
            'כדי להפחית זמן יש לערוך את המדידות בנפרד',
          )
          changes.ms = body.ms
        }
      }
      const delta = changes.reps - (data.log[day]?.[id]?.reps || 0)
      if (data.prefs?.typical && tracksCount(a) && delta > 0) a.doses = [...(a.doses || []).slice(-29), delta]
      saveEntry(data, id, day, changes)
      if (data.log[day]?.[id] && !a.archived) data.lastActivity = id
      return
    }
    case 'book': {
      const { key } = body
      check(typeof key === 'string' && /^custom-[a-f0-9-]{36}$/.test(key) && !data.books?.[key])
      const recipe = safeRecipe(body.recipe)
      check(
        !Object.values(templates).includes(recipe.name) &&
          !Object.values(data.books || {}).some((r) => r.name === recipe.name),
        'כבר קיימת תבנית בשם הזה',
      )
      data.books ??= {}
      data.books[key] = recipe
      return
    }
    case 'game': {
      const g = data.journey || {}
      const { key, val } = body
      switch (key) {
        case 'mode':
          check(typeof val === 'string' && Object.hasOwn(modes, val))
          if (val === 'custom' && !g.options) g.options = Object.keys(flags).filter((k) => enabled(data, k))
          g.mode = val
          break
        case 'toggle':
          check(typeof val === 'string' && Object.hasOwn(flags, val))
          g.options = Object.keys(flags).filter((k) => (k === val ? !enabled(data, k) : enabled(data, k)))
          g.mode = 'custom'
          break
        case 'wear': {
          const item = rewards.find((r) => r[0] === val)
          check(item && enabled(data, 'prizes') && score(data, today).level >= item[3])
          const wear = g.wear || []
          g.wear = wear.filter((k) => rewards.find((r) => r[0] === k)?.[2] !== item[2])
          if (!wear.includes(val)) g.wear.push(val)
          break
        }
        case 'freeze': {
          check(enabled(data, 'streaks') && [today, addDays(today, -1)].includes(val))
          const dates = g.frozen || []
          check(
            !dates.some((d) => d !== val && weekStart(d) === weekStart(val)),
            'אפשר להקפיא יום אחד בכל שבוע',
          )
          g.frozen = dates.includes(val) ? dates.filter((d) => d !== val) : [...dates, val]
          break
        }
        case 'busy': {
          check(enabled(data, 'lightDay'))
          const days = g.busy || []
          g.busy = days.includes(today) ? days.filter((d) => d !== today) : [...days, today]
          break
        }
        case 'mini': {
          check(a && !a.archived && activeBusy(data, today) && !activeTimer(data, id))
          const goal = lightGoal(a),
            record = data.log[today]?.[id]
          check(!record?.done)
          const patch =
            goal.kind === 'time'
              ? { ms: Math.max(record?.ms || 0, goal.amount * 60000) }
              : goal.kind === 'count'
                ? { reps: Math.max(record?.reps || 0, goal.amount) }
                : { done: true, reps: 1 }
          saveEntry(data, id, today, patch)
          break
        }
        case 'challenge': {
          check(Number.isInteger(val) && challenges[val])
          const [, , name, icon] = challenges[val]
          const trails = g.trails || []
          check(
            !trails.some((t) => {
              const s = trailScore(data, t, today)
              return !s.ended && t.kind === val
            }),
            'האתגר הזה כבר פעיל',
          )
          let target = id ? a : data.activities.find((r) => !r.archived && r.name === name)
          if (id) check(target && !target.archived)
          if (!target) {
            target = {
              name,
              icon,
              color: 'blue',
              days: [...allDays],
              goal: 1,
              monthly: null,
              tracking: ['study', 'read', 'weight', 'walk'].includes(icon) ? 'timer' : 'check',
              id: randomUUID(),
              since: today,
            }
            data.activities.push(target)
            if (!data.selected && timed(target)) data.selected = target.id
          }
          g.trails = [...trails, { id: target.id, kind: val, start: today }]
          if (!enabled(data, 'trails')) {
            g.options = [...Object.keys(flags).filter((k) => enabled(data, k)), 'trails']
            g.mode = 'custom'
          }
          break
        }
        case 'leaveChallenge': {
          const t = g.trails?.find((t) => t.kind === val && t.start === body.start)
          check(t && !trailScore(data, t, today).complete)
          g.trails = g.trails.filter((item) => item !== t)
          break
        }
        case 'advice': {
          const s = suggestion(data, today)
          check(s && enabled(data, 'advice') && s.a.id === id && s.target === val)
          data.features ??= {}
          data.features.weekly = true
          s.a.weeklyTargets ??= {}
          s.a.weeklyTargets[addDays(weekStart(today), 7)] = val
          break
        }
        default:
          check(false)
      }
      data.journey = g
      return
    }
    case 'buildPlan': {
      const { key, items } = body
      check(isBoard(data, key))
      const rows = tableRows(data, key, today, body.difficulty)
      check(Array.isArray(items) && items.length > 0 && items.length <= rows.length)
      const additions = []
      const links = {}
      const previous = data.boards?.[key]
      for (const choice of items) {
        const row = rows.find((r) => r.id === choice?.icon)
        check(row && !Object.hasOwn(links, row.id))
        const days = choice.days
        check(
          Array.isArray(days) &&
            days.length >= 1 &&
            days.length <= 7 &&
            new Set(days).size === days.length &&
            days.every((d) => allDays.includes(d)),
        )
        const current = matchRow(data, key, row)
        check(
          (choice.existing ?? null) === (current?.id ?? null),
          'רשימת הפעילויות השתנתה. כדאי לבדוק את התוכנית שוב',
          409,
        )
        if (current) {
          links[row.id] = current.id
        } else {
          // Offline replays must resolve each row to the same unique ID.
          const id = operationId ? operationId + '-' + row.id : randomUUID()
          check(!data.activities.some((a) => a.id === id))
          additions.push({ ...row, id, days: [...days].sort((a, b) => a - b) })
          links[row.id] = id
        }
      }
      for (const [ref, activityId] of Object.entries(previous || {})) {
        if (ref.startsWith('extra-') && !Object.values(links).includes(activityId)) links[ref] = activityId
      }
      data.activities.push(...additions)
      data.boards ??= {}
      data.boards[key] = links
      if (!data.selected) data.selected = additions.find(timed)?.id || ''
      return
    }
    case 'activity': {
      if (body.board !== undefined) check(!id && isBoard(data, body.board) && data.boards?.[body.board])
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
      check(!activeTimer(data, id) || tracking === 'timer', 'יש לסיים את המדידה לפני שינוי אופן המעקב')
      const goal = tracking === 'check' ? 1 : (body.goal ?? a?.goal ?? 1)
      check(Number.isInteger(goal) && goal >= 1 && goal <= 999999)
      const repeatLimit =
        body.repeatLimit === undefined
          ? tracking !== 'count' && goal === 1
            ? a?.repeatLimit
            : undefined
          : (body.repeatLimit ?? undefined)
      check(repeatLimit === undefined || (tracking !== 'count' && goal === 1 && [2, 3].includes(repeatLimit)))
      const unit = tracking === 'count' ? value(body.unit ?? a?.unit ?? 'פעמים', 16, true) : undefined
      if (a && goal !== (a.goal || 1)) {
        const record = data.log[today]?.[id]
        if (record) {
          const reps = record.reps ?? Number(record.done)
          saveEntry(data, id, today, { reps, done: reps >= goal })
        }
      }
      const props = {
        tracking,
        unit,
        goal,
        repeatLimit,
        name,
        icon,
        color,
        days: [...new Set(days)],
        monthly,
      }
      if (body.once !== undefined) {
        check(typeof body.once === 'boolean' && (!body.once || (!monthly && (!a || a.once))))
        props.once = body.once ? a?.once || today : undefined
      }
      if (body.folder !== undefined) props.folder = value(body.folder, 32)
      if (body.slot !== undefined) {
        check(['all', 'morning', 'noon', 'night'].includes(body.slot))
        props.slot = body.slot
      }
      if (body.pinned !== undefined) {
        check(typeof body.pinned === 'boolean')
        props.pinned = body.pinned
      }
      if (a && a.tracking !== tracking) {
        delete a.hold
        delete a.step
      }
      if (a) {
        // Once it is edited it is an activity like any other.
        delete a.wish
        Object.assign(a, props)
      } else {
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
        if (body.board) data.boards[body.board]['extra-' + item.id] = item.id
        if (tracking === 'count') data.counterId = item.id
      }
      if (!data.activities.some((x) => x.id === data.selected && !x.archived && timed(x)))
        data.selected = data.activities.find((x) => !x.archived && timed(x))?.id || ''
      return
    }
    case 'archive': {
      check(a && !activeTimer(data, id), 'יש לסיים קודם את המדידה')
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
    case 'foreground': {
      const i = data.others?.findIndex((x) => x.id === id) ?? -1
      check(i >= 0 && t)
      data.timer = data.others[i]
      data.others[i] = t
      data.selected = id
      return
    }
    case 'start':
      check(a && !a.archived && timed(a))
      if (t) {
        check(!activeTimer(data, id), 'המדידה כבר פעילה')
        if (body.parallel === true) {
          check(data.prefs?.parallel && !t.limit && !body.countdown, 'יש לסיים את הספירה לאחור תחילה')
          data.others ??= []
          data.others.push(t)
        } else {
          check(body.replace === true && (!body.countdown || !data.others?.length), 'כבר יש מדידה פעילה')
          finish()
        }
      }
      data.selected = id
      data.lastActivity = id
      data.timer = { id, began: now, start: now, parts: {}, boundary: data.boundary || 0 }
      if (body.countdown === true) {
        data.timer.limit = (data.countdown?.minutes || 25) * 60000
        data.timer.pomodoro = !!data.countdown?.pomodoro
      }
      return
    case 'pause':
      check(t && t.start !== null)
      t.parts = partsAt(t, now)
      t.pausedAt = now
      t.start = null
      return
    case 'resume':
      check(t && t.start === null)
      delete t.pausedAt
      t.start = now
      return
    case 'nextRound': {
      check(t?.pomodoro && t.limit && sum(Object.values(partsAt(t, now))) >= t.limit)
      finish()
      const rest = !t.rest
      data.timer = {
        id: t.id,
        began: now,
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
      promote()
      return
    case 'discard':
      check(t)
      promote()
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
