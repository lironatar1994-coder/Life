import test from 'node:test'
import assert from 'node:assert/strict'
import { DatabaseSync } from 'node:sqlite'
import { dueAlerts, reminderService } from '../server/reminders.mjs'
import { mutate } from '../server/actions.mjs'
import { fresh, saveEntry } from '../model.ts'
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
