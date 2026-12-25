import test from 'node:test'
import assert from 'node:assert/strict'
import { DatabaseSync } from 'node:sqlite'
import { readFileSync } from 'node:fs'
import vm from 'node:vm'
import { dueAlerts, eveningNote, reminderBody, reminderService } from '../server/reminders.mjs'
import { mutate } from '../server/actions.mjs'
import { addDays, fresh, partsAt, saveEntry, statsFor } from '../model.ts'
import { remindBefore, reminderTime, usualTime } from '../src/habits.ts'
import { fullDay } from '../src/proud.ts'
const day = '2026-12-18'
const now = new Date(day + 'T09:45:10').getTime()
function scheduled() {
  const data = fresh('test', day)
  mutate(data, { op: 'feature', key: 'reminders', enabled: true }, now)
  const times = data.activities.map((x) => ({ id: x.id, time: x.id === 'weight' ? '09:45' : '' }))
  mutate(data, { op: 'reminders', times }, now)
  return data
}
test('activity reminder windows respect completion, schedule, weekly targets and opt-out', () => {
  const data = scheduled()
  const a = data.activities.find((x) => x.id === 'weight')
  assert.equal(dueAlerts(data, now - 60000).length, 0)
  assert.equal(dueAlerts(data, now)[0].id, 'weight')
  assert.equal(dueAlerts(data, now + 15 * 60000).length, 0)
  a.days = [0]
  assert.equal(dueAlerts(data, now).length, 0)
  data.features.weekly = true
  a.weeklyTargets = { '2026-12-13': 1 }
  assert.equal(dueAlerts(data, now).length, 1)
  saveEntry(data, a.id, '2026-12-16', { done: true })
  assert.equal(dueAlerts(data, now).length, 0)
  a.days = [5]
  data.features.weekly = false
  data.timer = { id: a.id, start: now, parts: {} }
  assert.equal(dueAlerts(data, now).length, 0)
  data.timer = null
  saveEntry(data, a.id, day, { done: true })
  assert.equal(dueAlerts(data, now).length, 0)
  saveEntry(data, a.id, day, { done: false })
  data.features.reminders = false
  assert.equal(dueAlerts(data, now).length, 0)
})
test('device delivery is deduplicated across restarts and stops on logout', async () => {
  const db = new DatabaseSync(':memory:')
  db.exec(
    'PRAGMA foreign_keys=ON; CREATE TABLE sessions(token TEXT PRIMARY KEY,uid TEXT,expires INTEGER); CREATE TABLE users(id TEXT PRIMARY KEY,data TEXT);',
  )
  db.prepare('INSERT INTO sessions VALUES(?,?,?)').run('token', 'uid', now + 86400000)
  db.prepare('INSERT INTO users VALUES(?,?)').run('uid', JSON.stringify(scheduled()))
  const received = []
  const mock = async (sub, body) => received.push(JSON.parse(body).name)
  const api = reminderService(db, mock)
  const sub = {
    endpoint: 'https://fcm.googleapis.com/example',
    keys: { auth: 'a'.repeat(22), p256dh: 'b'.repeat(87) },
  }
  assert.throws(() => api.update('token', { ...sub, endpoint: 'https://example.org/unapproved' }))
  api.update('token', sub)
  await api.tick(now)
  const next = reminderService(db, mock)
  await next.tick(now + 60000)
  assert.deepEqual(received, ['אימון'])
  assert.equal(api.status('token').publicKey, next.status('token').publicKey)
  db.exec('DELETE FROM sessions')
  assert.equal(api.status('token').active, false)
  db.close()
})
test('optional silent hours cross midnight, custom delays and alert actions are idempotent', () => {
  const data = scheduled()
  const choose = (key, val) => mutate(data, { op: 'choice', key, val }, now)
  data.prefs = { quietHours: true, snoozeCustom: true, notifyActions: true }
  choose('silence', ['22:00', '10:30'])
  assert.equal(dueAlerts(data, now).length, 0)
  choose('silence', ['22:00', '08:30'])
  assert.equal(dueAlerts(data, now).length, 1)
  choose('later', 17)
  mutate(data, { op: 'snooze', day, id: 'weight', minutes: 17 }, now)
  assert.equal(dueAlerts(data, now).length, 0)
  const after = now + 17 * 60000
  const alert = dueAlerts(data, after)[0]
  const play = () => mutate(data, { ...alert, op: 'alertAction', action: 'play' }, after)
  play()
  assert.equal(data.timer.id, 'weight')
  assert.throws(play)
  mutate(data, { op: 'discard' }, after)
  assert.equal(dueAlerts(data, after).length, 0)
  const a = data.activities.find((x) => x.id === 'water')
  a.reminder = '10:02'
  const add = () => mutate(data, { op: 'alertAction', id: a.id, day, time: '10:02', action: 'check' }, after)
  add()
  assert.throws(add)
  assert.equal(data.log[day][a.id].reps, 1)
})
test('simultaneous reminders are delivered together without re-sending an activity', async () => {
  const db = new DatabaseSync(':memory:')
  db.exec(
    'PRAGMA foreign_keys=ON; CREATE TABLE sessions(token TEXT PRIMARY KEY,uid TEXT,expires INTEGER); CREATE TABLE users(id TEXT PRIMARY KEY,data TEXT);',
  )
  const data = scheduled()
  data.prefs = { bundle: true, notifyActions: true }
  data.activities.find((x) => x.id === 'water').reminder = '09:45'
  db.prepare('INSERT INTO sessions VALUES(?,?,?)').run('token', 'uid', now + 86400000)
  db.prepare('INSERT INTO users VALUES(?,?)').run('uid', JSON.stringify(data))
  const list = []
  const service = reminderService(db, async (sub, body) => list.push(JSON.parse(body)))
  service.update('token', {
    endpoint: 'https://fcm.googleapis.com/example',
    keys: { auth: 'a'.repeat(22), p256dh: 'b'.repeat(87) },
  })
  await service.tick(now)
  await service.tick(now + 60000)
  assert.equal(list.length, 1)
  assert.equal(list[0].group, true)
  assert.match(list[0].name, /אימון/)
  assert.match(list[0].name, /שתיית מים/)
  db.close()
})

// The habit, the reminder that follows it, and the words around both.
const when = (k, time) => new Date(k + 'T' + time + ':00').getTime()
function habit(data, id, times, first = 1) {
  times.forEach((time, i) => {
    if (!time) return
    const k = addDays(day, -first - i)
    saveEntry(data, id, k, { done: true, reps: 1, at: when(time < '04:00' ? addDays(k, 1) : k, time) })
  })
}
const setTimes = (data, times, at = now) =>
  mutate(
    data,
    {
      op: 'reminders',
      times: data.activities.map((a) => ({ id: a.id, time: times[a.id] || '' })),
    },
    at,
  )
function account(times, prefs = {}) {
  const data = fresh('test', '2026-11-01')
  data.features = { reminders: true }
  data.prefs = prefs
  setTimes(data, times, when('2026-11-01', '08:00'))
  return data
}
function service(accounts) {
  const db = new DatabaseSync(':memory:')
  db.exec(
    'PRAGMA foreign_keys=ON; CREATE TABLE sessions(token TEXT PRIMARY KEY,uid TEXT,expires INTEGER); CREATE TABLE users(id TEXT PRIMARY KEY,data TEXT);',
  )
  const sent = []
  const state = { fail: undefined }
  const api = reminderService(db, async (sub, body) => {
    if (state.fail) throw state.fail
    sent.push(JSON.parse(body))
  })
  const write = (uid, data) =>
    db
      .prepare('INSERT OR REPLACE INTO users VALUES(?,?)')
      .run(uid, typeof data === 'string' ? data : JSON.stringify(data))
  accounts.forEach((data, i) => {
    write('u' + i, data)
    db.prepare('INSERT INTO sessions VALUES(?,?,?)').run('t' + i, 'u' + i, when('2027-06-01', '00:00'))
    api.update('t' + i, {
      endpoint: 'https://fcm.googleapis.com/example' + i,
      keys: { auth: 'a'.repeat(22), p256dh: 'b'.repeat(87) },
    })
  })
  return { api, sent, write, state, db }
}
test('the usual time is a median around the clock, and only when there is a habit', () => {
  const data = fresh('test', '2026-11-01')
  habit(data, 'read', ['18:20', '18:31', '18:12'])
  assert.equal(usualTime(data, 'read', day), undefined)
  habit(data, 'read', ['18:18'], 4)
  assert.equal(usualTime(data, 'read', day), '18:20')
  habit(data, 'walk', ['23:50', '00:10', '23:58', '00:06'])
  assert.equal(usualTime(data, 'walk', day), '00:00')
  data.boundary = 180
  assert.equal(remindBefore(data, '00:00'), '23:50')
  assert.equal(remindBefore(data, '03:05'), '03:00')
  habit(data, 'water', ['07:00', '11:00', '15:00', '19:00', '23:00'])
  assert.equal(usualTime(data, 'water', day), undefined)
  habit(data, 'weight', ['18:00', '18:00', '18:00', '18:00'], 29)
  assert.equal(usualTime(data, 'weight', day), undefined)
})
test('a weekday with its own hours has its own usual time', () => {
  const data = fresh('test', '2026-11-01')
  // 18 December 2026 is a Friday, and every seventh day before it is one too.
  habit(
    data,
    'read',
    [...Array(27)].map((_, i) => ((i + 1) % 7 ? '18:20' : '09:30')),
  )
  assert.equal(usualTime(data, 'read', day), '18:20')
  assert.equal(usualTime(data, 'read', day, 5), '09:30')
  assert.equal(usualTime(data, 'read', day, 4), '18:20')
})
test('a smart reminder follows the habit within its limits', () => {
  const data = account({ read: '17:30' }, { smartReminders: true })
  const a = data.activities.find((x) => x.id === 'read')
  const arrives = () => reminderTime(data, a, day).time
  assert.equal(arrives(), '17:30')
  habit(data, 'read', ['18:20', '18:20', '18:20', '18:20', '18:20'])
  assert.equal(arrives(), '18:10')
  data.prefs.smartReminders = false
  assert.equal(arrives(), '17:30')
  data.prefs.smartReminders = true
  for (const [chosen, expected] of [
    ['17:55', '17:55'],
    ['15:10', '18:10'],
    ['15:05', '15:05'],
    ['', ''],
  ]) {
    a.reminder = chosen
    assert.equal(arrives(), expected)
  }
  a.reminder = '17:30'
  a.reminderDays = Array(7).fill('17:30')
  assert.equal(arrives(), '17:30')
  delete a.reminderDays
  data.prefs.quietHours = true
  data.options = { silence: ['18:00', '20:00'] }
  assert.equal(arrives(), '17:30')
  data.prefs.quietHours = false
  // The hour had already passed when the reminder was set, so today keeps the chosen one.
  a.reminder = '19:00'
  a.reminderSince = when(day, '18:30')
  assert.equal(arrives(), '19:00')
  assert.equal(reminderTime(data, a, addDays(day, 1)).time, '18:10')
})
test('a moved reminder arrives once, is answered once, and does not pull itself earlier', async () => {
  const data = account({ water: '19:00' }, { smartReminders: true, notifyActions: true })
  const a = data.activities.find((x) => x.id === 'water')
  a.goal = 1
  habit(data, 'water', ['18:20', '18:20', '18:20', '18:20'])
  const { api, sent, write, db } = service([data])
  await api.tick(when(day, '18:09'))
  assert.equal(sent.length, 0)
  await api.tick(when(day, '18:10'))
  assert.equal(sent.length, 1)
  assert.equal(sent[0].body, 'בדרך כלל ב־18:20')
  // Neither a habit that shifts nor going back to the chosen hour rings again on the same day.
  habit(data, 'water', ['18:40', '18:40', '18:40', '18:40'])
  assert.equal(dueAlerts(data, when(day, '18:30')).length, 1)
  write('u0', data)
  await api.tick(when(day, '18:30'))
  data.prefs.smartReminders = false
  assert.equal(dueAlerts(data, when(day, '19:00')).length, 1)
  write('u0', data)
  await api.tick(when(day, '19:00'))
  assert.equal(sent.length, 1)
  data.prefs.smartReminders = true
  db.close()

  habit(data, 'water', ['18:20', '18:20', '18:20', '18:20'])
  const at = when(day, '18:11')
  const alert = dueAlerts(data, at)[0]
  assert.equal(alert.time, '19:00')
  const press = (time) => mutate(data, { op: 'alertAction', id: 'water', day, time, action: 'check' }, at)
  assert.throws(() => press('18:00'))
  press('18:10')
  assert.throws(() => press('18:10'))
  assert.throws(() => press(alert.time))
  assert.equal(data.log[day].water.reps, 1)
  assert.equal(dueAlerts(data, at + 60000).length, 0)
  assert.equal(data.log[day].water.cue, '18:10')
  // Twenty days of answering at once keep the same hour.
  for (let i = 1; i <= 20; i++) {
    const k = addDays(day, i)
    const { time } = reminderTime(data, a, k)
    assert.equal(time, '18:10')
    mutate(data, { op: 'tick', id: 'water', day: k, reps: 1, done: true }, when(k, time) + 60000)
  }
})
test('switching the habit on never costs the reminder of that day', () => {
  const data = account({ read: '18:00' })
  habit(data, 'read', ['16:10', '16:10', '16:10', '16:10'])
  mutate(data, { op: 'pref', key: 'smartReminders', val: true }, when(day, '17:00'))
  assert.equal(dueAlerts(data, when(day, '18:00')).length, 1)
  const next = addDays(day, 1)
  assert.equal(dueAlerts(data, when(next, '16:00')).length, 1)
  assert.equal(dueAlerts(data, when(next, '18:00')).length, 0)
})
test('a reminder says one short true thing, and never a note', async () => {
  const data = account({ read: '09:45', water: '09:45', weight: '09:45' })
  const body = (id) => reminderBody(data, { id, day }, now)
  assert.equal(body('weight'), 'השעה שבחרתי לזה')
  saveEntry(data, 'weight', addDays(day, -2), {
    done: true,
    ms: 25 * 60000,
    note: 'סוד',
    page: 'סוד',
    book: 'סוד',
  })
  assert.equal(body('weight'), 'בפעם האחרונה: 25 דק׳')
  data.prefs.hideDailyTotal = true
  assert.equal(body('weight'), 'השעה שבחרתי לזה')
  data.prefs.hideDailyTotal = false
  saveEntry(data, 'water', day, { reps: 1 })
  assert.equal(body('water'), 'היום כבר כוס אחת')
  data.prefs.fewNumbers = true
  assert.equal(body('weight'), 'השעה שבחרתי לזה')
  assert.equal(body('water'), 'השעה שבחרתי לזה')
  data.prefs.fewNumbers = false
  data.focus = { [day]: 'read' }
  assert.equal(body('read'), 'הדבר הקטן שבחרתי להיום')
  data.keeps = { [day]: 'סוד' }
  const { api, sent, db } = service([data])
  await api.tick(now)
  assert.deepEqual(sent.map((x) => x.name).sort(), ['אימון', 'קריאה', 'שתיית מים'])
  assert.doesNotMatch(JSON.stringify(sent), /סוד/)
  const allowed = ['day', 'id', 'name', 'time', 'uid', 'plus', 'group', 'body']
  for (const x of sent)
    assert.deepEqual(
      Object.keys(x).filter((k) => !allowed.includes(k)),
      [],
    )
  db.close()
})
test('the evening note arrives once, only after something was completed', async () => {
  const data = account({}, { eveningNote: true })
  const eve = when(day, '20:30')
  assert.equal(eveningNote(data, eve), undefined)
  saveEntry(data, 'read', day, { done: true, ms: 105 * 60000, note: 'סוד', at: when(day, '08:00') })
  assert.equal(eveningNote(data, eve).body, 'פעילות אחת הושלמה · שעה ו־45 דק׳')
  saveEntry(data, 'walk', day, { done: true, at: when(day, '09:00') })
  saveEntry(data, 'water', day, { reps: 8, done: true, at: when(day, '19:00') })
  assert.equal(eveningNote(data, eve - 60000), undefined)
  assert.equal(eveningNote(data, eve + 3 * 60000), undefined)
  assert.equal(eveningNote(data, eve).body, '3 פעילויות הושלמו · שעה ו־45 דק׳')
  data.prefs.hideDailyTotal = true
  assert.equal(eveningNote(data, eve).body, '3 פעילויות הושלמו')
  data.prefs.fewNumbers = true
  assert.equal(eveningNote(data, eve).body, 'קריאה, הליכה ושתיית מים')
  data.prefs.quietHours = true
  data.options = { silence: ['20:00', '07:00'] }
  assert.equal(eveningNote(data, eve), undefined)
  data.prefs.quietHours = false

  const evening = (val) => mutate(data, { op: 'choice', key: 'evening', val }, eve)
  assert.throws(() => evening('25:00'))
  assert.throws(() => evening('00:30'))
  data.boundary = 60
  evening('00:30')
  assert.equal(eveningNote(data, when(addDays(day, 1), '00:30')).day, day)
  evening('21:15')

  const { api, sent, write, state, db } = service([data, '{broken', data])
  state.fail = Object.assign(new Error('busy'), { statusCode: 503 })
  await api.tick(when(day, '21:15'))
  assert.equal(sent.length, 0)
  state.fail = undefined
  await api.tick(when(day, '21:16'))
  assert.deepEqual(
    sent.map((x) => x.uid),
    ['u0', 'u2'],
  )
  assert.deepEqual(Object.keys(sent[0]).sort(), ['body', 'day', 'kind', 'name', 'title', 'uid'])
  assert.equal(sent[0].title, 'היום שלי')
  data.options.evening = '21:40'
  write('u0', data)
  await api.tick(when(day, '21:40'))
  assert.equal(sent.length, 2)
  db.close()
})

// The worker file itself, on a stage that stands in for the browser.
function worker({ user, action, offline, pages = [] }) {
  const handlers = {}
  const shown = []
  const calls = []
  const timers = []
  const scope = 'https://example.test/life/'
  const reply = (body, status = 200) => ({
    ok: status < 300,
    status,
    json: async () => structuredClone(body),
  })
  const self = {
    addEventListener: (name, fn) => (handlers[name] = fn),
    skipWaiting() {},
    clients: {
      claim() {},
      matchAll: async () => pages,
      openWindow: async (url) => calls.push('open ' + url),
    },
    registration: {
      scope,
      showNotification: async (title, options) => shown.push({ title, ...options }),
      getNotifications: async ({ tag }) => {
        const last = shown.findLast((n) => n.tag === tag && !n.closed)
        return last ? [Object.assign(last, { close: () => (last.closed = true) })] : []
      },
    },
  }
  const fetch = async (url, options) => {
    if (offline) throw new TypeError('offline')
    if (url.endsWith('api/state')) return reply({ user })
    const body = JSON.parse(options.body)
    calls.push(body.op + ' ' + (body.action || body.minutes))
    return action(body, reply)
  }
  const setTimeout = (fn, ms) => (timers.push(ms), fn())
  vm.runInNewContext(readFileSync(new URL('../public/life-worker.js', import.meta.url), 'utf8'), {
    self,
    fetch,
    setTimeout,
    URL,
    AbortSignal,
    caches: {},
    Response,
  })
  const fire = async (name, event) => {
    let done
    handlers[name]({ ...event, waitUntil: (p) => (done = p) })
    await done
  }
  return {
    shown,
    calls,
    timers,
    push: (payload) => fire('push', { data: { json: () => payload } }),
    click: async (data, action = '') => {
      const notification = { data, closed: false, close: () => (notification.closed = true) }
      await fire('notificationclick', { action, notification })
      return notification
    },
  }
}
// A server that really runs the action, so the words are checked against what was saved.
const live =
  (state, at = now) =>
  (body, reply) => {
    try {
      mutate(state.user, body, at)
      return reply({ user: state.user })
    } catch (e) {
      return reply({ error: e.message }, e.status || 500)
    }
  }
const quietShape = ({ title, body, silent, tag, closed }) => ({ title, body, silent, tag, closed })
test('a reminder shows the activity first and offers only what was chosen', async () => {
  const w = worker({})
  const base = { id: 'read', day, uid: 'me', time: '09:45' }
  await w.push({ ...base, name: 'קריאה', body: 'בדרך כלל ב־09:55', action: 'play', later: 15 })
  await w.push({ ...base, name: '2 תזכורות · א · ב', title: '2 תזכורות', body: 'א · ב', group: true })
  await w.push({ kind: 'evening', day, uid: 'me', title: 'היום שלי', body: 'פעילות אחת הושלמה' })
  assert.deepEqual(
    w.shown.map((n) => [n.title, n.body, n.actions.length]),
    [
      ['קריאה', 'בדרך כלל ב־09:55', 2],
      ['2 תזכורות', 'א · ב', 0],
      ['היום שלי', 'פעילות אחת הושלמה', 0],
    ],
  )
  assert.equal(w.shown[2].tag, 'life-evening-' + day)
  await w.click(w.shown[2].data)
  assert.deepEqual(w.calls, ['open https://example.test/life/?quick=wins&day=' + day])
})
test('a mark from a notification is answered in place, with what was really saved', async () => {
  const data = account({ dawn: '09:45', water: '09:45' }, { notifyActions: true })
  const state = { user: { ...data, uid: 'me', revision: 3 } }
  const item = { id: 'dawn', day, time: '09:45', uid: 'me', name: 'תכנון היום', action: 'check' }
  const tag = 'life-dawn-' + day
  const said = async (options, data = item) => {
    const w = worker({ user: state.user, action: live(state), ...options })
    await w.click(data, 'check')
    return { ...w, last: quietShape(w.shown.at(-1)) }
  }
  let r = await said()
  assert.deepEqual(r.last, {
    title: 'הושלם · תכנון היום',
    body: 'השלמה ראשונה היום',
    silent: true,
    tag,
    closed: true,
  })
  assert.deepEqual(r.timers, [4000])
  // A second press finds it saved, and does not add anything.
  r = await said()
  assert.equal(r.last.body, 'השלמה ראשונה היום')
  assert.deepEqual(r.calls, [])
  // One more cup is progress, and is never called complete.
  const water = { ...item, id: 'water', name: 'שתיית מים', plus: true }
  assert.deepEqual(quietShape((await said({}, water)).shown[0]), {
    title: 'נוסף · שתיית מים',
    body: '1 מתוך 8 כוסות',
    silent: true,
    tag: 'life-water-' + day,
    closed: true,
  })
  assert.equal(state.user.log[day].water.reps, 1)
  saveEntry(state.user, 'water', day, { done: true, reps: 8 })
  assert.equal((await said()).last.body, 'כבר 2 השלמות היום')
  assert.equal((await said({}, { ...item, plain: true })).last.body, 'נרשם להיום')
  for (const a of state.user.activities) saveEntry(state.user, a.id, day, { done: true })
  assert.equal((await said()).last.body, 'היום הושלם')
  assert.ok(fullDay(state.user, statsFor(state.user, partsAt({ start: null, parts: {} }, now)), day, day))
})
test('a mark that was not saved says so, and stays', async () => {
  const data = account({ dawn: '09:45' }, { notifyActions: true })
  const user = { ...data, uid: 'me', revision: 3 }
  const item = { id: 'dawn', day, time: '09:45', uid: 'me', name: 'תכנון היום' }
  const refuse = (body, reply) => reply({ error: 'no' }, 409)
  for (const [options, action] of [
    [{ offline: true }, 'check'],
    [{ user, action: refuse }, 'check'],
    [{ user: null }, 'check'],
    [{ user: { ...user, uid: 'other' }, action: refuse }, 'check'],
    [{ user, action: refuse }, '10'],
  ]) {
    const w = worker(options)
    await w.click(item, action)
    assert.equal(w.shown.length, 1)
    assert.deepEqual(quietShape(w.shown[0]), {
      title: 'תכנון היום',
      body: 'לא נשמר. אפשר לנסות שוב מתוך האפליקציה',
      silent: true,
      tag: 'life-dawn-' + day,
      closed: undefined,
    })
  }
})
