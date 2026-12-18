import { generateVAPIDKeys, sendNotification } from 'web-push'
import {
  timed,
  counted,
  dayAt,
  dateOf,
  addDays,
  available,
  keyOf,
  adjustedTarget,
  weekScore,
} from '../model.ts'
import { check } from './actions.mjs'

// Keep the polling window short enough to avoid stale alerts after returning.
export function dueAlerts(data, now, windowMinutes = 15) {
  if (!data.features?.reminders) return []
  const stamp = new Date(now)
  const current = dayAt(now, data.boundary)
  const minute = stamp.getHours() * 60 + stamp.getMinutes()
  const quiet = (n) => {
    if (!data.prefs?.quietHours) return false
    const [from, to] = (data.options?.silence || ['22:00', '07:00']).map(
      (s) => Number(s.slice(0, 2)) * 60 + Number(s.slice(-2)),
    )
    return from < to ? n >= from && n < to : n >= from || n < to
  }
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
    const slot = a.reminderDays?.[dateOf(day).getDay()] ?? a.reminder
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
      const [h, m] = slot.split(':').map(Number)
      const delta = minute - h * 60 - m
      if (quiet(h * 60 + m) || delta < 0 || delta >= windowMinutes) continue
      const since = a.reminderSince || 0
      if (Math.floor(now / 60000) - delta < Math.floor(since / 60000)) continue
    }
    const target = adjustedTarget(data, a, day)
    if (target && weekScore(data, a, day).done >= target) continue
    result.push({ day, id: a.id, name: a.name, time: delay ? String(delay) : slot })
  }
  return result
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
  let working = false
  async function tick(now = Date.now()) {
    if (working) return
    working = true
    try {
      db.prepare('DELETE FROM delivered WHERE day<?').run(addDays(keyOf(new Date(now)), -1))
      for (const device of devices.all(now)) {
        const data = JSON.parse(device.data)
        const alerts = dueAlerts(data, now, 3)
        const scheduled = alerts.filter(
          (item) => sent.run(device.token, item.day, item.id, item.time).changes,
        )
        const batches = data.prefs?.bundle && scheduled.length ? [scheduled] : scheduled.map((item) => [item])
        for (const batch of batches) {
          if (
            !db
              .prepare('SELECT 1 FROM devices WHERE token=? AND subscription=?')
              .get(device.token, device.subscription)
          )
            break
          const item = batch[0]
          const a = data.activities.find((x) => x.id === item.id)
          const group = batch.length > 1
          const action = !group && data.prefs?.notifyActions ? (timed(a) ? 'play' : 'check') : undefined
          const payload = {
            ...item,
            uid: device.uid,
            snooze: !group && data.features?.snooze,
            action,
            later: !group && data.prefs?.snoozeCustom ? data.options?.later || 15 : undefined,
            plus: counted(a),
            group,
          }
          if (group)
            payload.name =
              batch.length +
              ' תזכורות · ' +
              batch
                .slice(0, 3)
                .map((x) => x.name)
                .join(' · ')
          else if (action && counted(a))
            payload.name += ' · ' + (data.log[item.day]?.[item.id]?.reps || 0) + ' מתוך ' + (a.goal || 1)
          try {
            await send(JSON.parse(device.subscription), JSON.stringify(payload), {
              TTL: 600,
              timeout: 10000,
              vapidDetails: { ...keys, subject: 'https://lawebs.co.il/life/' },
            })
          } catch (error) {
            if ([404, 410].includes(error.statusCode)) {
              remove.run(device.token)
              break
            }
            if (!error.statusCode || error.statusCode >= 500)
              for (const row of batch)
                db.prepare('DELETE FROM delivered WHERE token=? AND day=? AND activity=? AND slot=?').run(
                  device.token,
                  row.day,
                  row.id,
                  row.time,
                )
            console.warn('Reminder delivery error', error.statusCode ?? 'network')
          }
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
