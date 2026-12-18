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
