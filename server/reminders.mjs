import { generateVAPIDKeys, sendNotification } from 'web-push'
import {
  timed,
  counted,
  dayAt,
  addDays,
  available,
  keyOf,
  adjustedTarget,
  weekScore,
  lastRecord,
  partsAt,
  statsFor,
} from '../model.ts'
import { minutesOf, quietAt, reminderTime, usualTime } from '../src/habits.ts'
import { pagesRead } from '../src/achievementData.ts'
import { amountOf, dayWins, factsOf, spoken } from '../src/proud.ts'
import { check } from './actions.mjs'

// Keep the polling window short enough to avoid stale alerts after returning.
export function dueAlerts(data, now, windowMinutes = 15) {
  if (!data.features?.reminders) return []
  const stamp = new Date(now)
  const current = dayAt(now, data.boundary)
  const minute = stamp.getHours() * 60 + stamp.getMinutes()
  const quiet = (n) => quietAt(data, n)
  if (quiet(minute)) return []
  const result = []
  for (const a of data.activities) {
    const snooze = (data.features.snooze || data.prefs?.snoozeCustom) && a.snooze
    const delay =
      snooze &&
      (snooze.day === current ||
        (snooze.day === addDays(current, -1) && now - snooze.at < windowMinutes * 60000))
        ? snooze.at
        : 0
    const day = delay ? snooze.day : current
    if (!a.reminder && !a.reminderDays) continue
    // The chosen hour names the reminder. Only the moment it arrives may follow the habit.
    const { chosen: slot, time: arrives } = reminderTime(data, a, day)
    if (
      !slot ||
      a.lastAlert === day + '/' + (delay ? String(delay) : slot) ||
      a.archived ||
      !available(data, a, day) ||
      data.timer?.id === a.id ||
      data.others?.some((t) => t.id === a.id) ||
      data.log[day]?.[a.id]?.done
    )
      continue
    if (delay) {
      const arrival = new Date(delay)
      if (quiet(arrival.getHours() * 60 + arrival.getMinutes())) continue
      if (now < delay || now - delay >= windowMinutes * 60000) continue
    } else {
      const delta = minute - minutesOf(arrives)
      if (quiet(minutesOf(arrives)) || delta < 0 || delta >= windowMinutes) continue
      const since = a.reminderSince || 0
      if (Math.floor(now / 60000) - delta < Math.floor(since / 60000)) continue
    }
    const target = adjustedTarget(data, a, day)
    if (target && weekScore(data, a, day).done >= target) continue
    result.push({ day, id: a.id, name: a.name, time: delay ? String(delay) : slot })
  }
  return result
}

// A choice to see less is kept in notifications too, whichever screen it was made on.
const hidden = (data, key) =>
  !!data.prefs?.[key] ||
  (!!data.prefs?.separate && Object.values(data.screens || {}).some((view) => view?.prefs?.[key]))

// One short, true line under the name. Never a personal note, and never what was not done.
export function reminderBody(data, { id, day }, now) {
  if (data.focus?.[day] === id) return 'הדבר הקטן שבחרתי להיום'
  const a = data.activities.find((x) => x.id === id)
  const few = hidden(data, 'fewNumbers')
  const reps = data.log[day]?.[id]?.reps
  if (counted(a) && reps && !few) return 'היום כבר ' + amountOf(reps, a.unit)
  const usual = usualTime(data, id, day, new Date(day + 'T12:00:00').getDay())
  const at = new Date(now)
  const gap = usual ? Math.abs(minutesOf(usual) - at.getHours() * 60 - at.getMinutes()) : 720
  if (Math.min(gap, 1440 - gap) <= 180) return 'בדרך כלל ב־' + usual
  const last = few ? undefined : lastRecord(data, id, addDays(day, -1))?.e
  // The page field is free text, so only a counted range of pages may leave the app.
  const fact =
    last &&
    factsOf(
      a,
      { ...last, page: pagesRead(last.page) ? last.page : '' },
      last.ms,
      hidden(data, 'hideDailyTotal'),
    )[0]
  return fact ? 'בפעם האחרונה: ' + fact : 'השעה שבחרתי לזה'
}

// The evening note tells what was completed. A day with nothing completed stays silent.
export function eveningNote(data, now, windowMinutes = 3) {
  if (!data.features?.reminders || !data.prefs?.eveningNote) return
  const at = new Date(now)
  const minute = at.getHours() * 60 + at.getMinutes()
  const delta = minute - minutesOf(data.options?.evening || '20:30')
  if (delta < 0 || delta >= windowMinutes || quietAt(data, minute)) return
  const day = dayAt(now, data.boundary)
  const { done, ms } = dayWins(data, statsFor(data, data.timer ? partsAt(data.timer, now) : {}, now), day)
  if (!done.length) return
  let body
  if (hidden(data, 'fewNumbers')) {
    const names = done.map((w) => w.a.name).reverse()
    const last = names.length > 3 ? 'ועוד' : names.length > 1 ? 'ו' + names.pop() : ''
    body = names.slice(0, 3).join(', ') + (last && ' ' + last)
  } else {
    body = done.length === 1 ? 'פעילות אחת הושלמה' : done.length + ' פעילויות הושלמו'
    if (ms >= 60000 && !hidden(data, 'hideDailyTotal')) body += ' · ' + spoken(ms)
  }
  return { kind: 'evening', day, title: 'היום שלי', body }
}

function validate(subscription) {
  const { endpoint, keys } = subscription ?? {}
  check(typeof endpoint === 'string' && endpoint.length <= 2048 && URL.canParse(endpoint))
  const url = new URL(endpoint)
  const allowed = [
    'fcm.googleapis.com',
    'updates.push.services.mozilla.com',
    'web.push.apple.com',
    'push.apple.com',
    'push.services.mozilla.com',
  ]
  check(
    url.protocol === 'https:' &&
      !url.port &&
      !url.username &&
      !url.password &&
      (allowed.includes(url.hostname) ||
        url.hostname.endsWith('.notify.windows.com') ||
        url.hostname.endsWith('.push.apple.com')),
    'שירות ההתראות של הדפדפן הזה אינו נתמך',
  )
  check(
    typeof keys?.auth === 'string' &&
      typeof keys.p256dh === 'string' &&
      /^[a-zA-Z0-9_-]{22}$/.test(keys.auth) &&
      /^[a-zA-Z0-9_-]{87}$/.test(keys.p256dh),
  )
  return { endpoint: url.href, keys: { auth: keys.auth, p256dh: keys.p256dh } }
}

export function reminderService(db, send = sendNotification) {
  db.exec(`CREATE TABLE IF NOT EXISTS vapid (id INTEGER PRIMARY KEY, pair TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS devices (token TEXT PRIMARY KEY REFERENCES sessions(token) ON DELETE CASCADE,
       endpoint TEXT UNIQUE NOT NULL, subscription TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS delivered (token TEXT REFERENCES devices(token) ON DELETE CASCADE,
       day TEXT,activity TEXT,slot TEXT,PRIMARY KEY(token,day,activity,slot));`)
  const stored = db.prepare('SELECT pair FROM vapid WHERE id=1').get()
  const keys = stored ? JSON.parse(stored.pair) : generateVAPIDKeys()
  if (!stored) db.prepare('INSERT INTO vapid VALUES(1,?)').run(JSON.stringify(keys))
  const remove = db.prepare('DELETE FROM devices WHERE token=?')
  const sent = db.prepare('INSERT OR IGNORE INTO delivered VALUES(?,?,?,?)')
  const devices = db.prepare(`SELECT d.token,d.subscription,u.data,s.uid FROM devices d
      JOIN sessions s ON s.token=d.token JOIN users u ON u.id=s.uid WHERE s.expires>?`)
  const forget = db.prepare('DELETE FROM delivered WHERE token=? AND day=? AND activity=? AND slot=?')
  const current = db.prepare('SELECT 1 FROM devices WHERE token=? AND subscription=?')
  // Answers false once the device is gone. A passing failure is tried again on the next round.
  async function deliver(device, payload, rows, TTL = 600) {
    if (!current.get(device.token, device.subscription)) return false
    try {
      await send(JSON.parse(device.subscription), JSON.stringify(payload), {
        TTL,
        timeout: 10000,
        vapidDetails: { ...keys, subject: 'https://lawebs.co.il/life/' },
      })
    } catch (error) {
      if ([404, 410].includes(error.statusCode)) {
        remove.run(device.token)
        return false
      }
      if (!error.statusCode || error.statusCode >= 500)
        for (const row of rows) forget.run(device.token, row.day, row.id, row.time)
      console.warn('Reminder delivery error', error.statusCode ?? 'network')
    }
    return true
  }
  async function remind(device, now) {
    const data = JSON.parse(device.data)
    const scheduled = dueAlerts(data, now, 3).filter(
      (item) => sent.run(device.token, item.day, item.id, item.time).changes,
    )
    const batches = data.prefs?.bundle && scheduled.length ? [scheduled] : scheduled.map((item) => [item])
    for (const batch of batches) {
      const item = batch[0]
      const a = data.activities.find((x) => x.id === item.id)
      const group = batch.length > 1
      const names = batch
        .slice(0, 3)
        .map((x) => x.name)
        .join(' · ')
      const payload = {
        ...item,
        uid: device.uid,
        snooze: !group && data.features?.snooze,
        action: !group && data.prefs?.notifyActions ? (timed(a) ? 'play' : 'check') : undefined,
        later: !group && data.prefs?.snoozeCustom ? data.options?.later || 15 : undefined,
        plus: counted(a),
        plain: hidden(data, 'fewNumbers') || undefined,
        group,
        body: group ? names : reminderBody(data, item, now),
      }
      if (group) {
        payload.title = batch.length + ' תזכורות'
        // A phone that still runs the previous worker shows only the name.
        payload.name = payload.title + ' · ' + names
      }
      if (!(await deliver(device, payload, batch))) return
    }
    const note = eveningNote(data, now)
    // One a day for each device, also when its hour is changed during the evening.
    const row = note && { day: note.day, id: '#evening', time: 'evening' }
    if (row && sent.run(device.token, row.day, row.id, row.time).changes)
      await deliver(device, { ...note, uid: device.uid, name: note.title + ' · ' + note.body }, [row], 3600)
  }
  let working = false
  async function tick(now = Date.now()) {
    if (working) return
    working = true
    try {
      db.prepare('DELETE FROM delivered WHERE day<?').run(addDays(keyOf(new Date(now)), -1))
      for (const device of devices.all(now)) {
        // One account must never hold back the reminders of the others.
        try {
          await remind(device, now)
        } catch (error) {
          console.warn('Reminder skipped for one device', error?.name)
        }
      }
    } finally {
      working = false
    }
  }
  return {
    tick,
    status(token) {
      return {
        publicKey: keys.publicKey,
        active: !!db.prepare('SELECT 1 FROM devices WHERE token=?').get(token),
      }
    },
    update(token, input) {
      if (input === null) {
        remove.run(token)
        return
      }
      const sub = validate(input)
      db.prepare('INSERT OR REPLACE INTO devices VALUES(?,?,?)').run(token, sub.endpoint, JSON.stringify(sub))
    },
    disable(uid) {
      db.prepare('DELETE FROM devices WHERE token IN (SELECT token FROM sessions WHERE uid=?)').run(uid)
    },
  }
}
