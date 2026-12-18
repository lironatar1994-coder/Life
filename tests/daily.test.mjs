import test from 'node:test'
import assert from 'node:assert/strict'
import { fresh, streakAt, statsFor, weekScore, remaining, saveEntry } from '../model.ts'
import { mutate } from '../server/actions.mjs'
const day = '2026-12-18',
  now = new Date(day + 'T15:00').getTime()
test('rest and focus skip days without erasing work, support entire weeks', () => {
  const u = fresh('Test', '2026-12-01'),
    a = u.activities[1],
    id = a.id
  const rest = { op: 'rest', id, from: '2026-12-16', to: day }
  assert.throws(() => mutate(u, rest, now))
  u.features = { vacation: true }
  saveEntry(u, id, '2026-12-15', { done: true })
  mutate(u, rest, now)
  assert.equal(streakAt(u, a, day, day), 1)
  assert.equal(statsFor(u, {}).progress(day).count, 5)
  assert.equal(remaining(u, day).length, 5)
  saveEntry(u, id, day, { done: true })
  assert.equal(streakAt(u, a, day, day), 2)
  u.features.weekly = true
  a.weeklyTargets = { '2026-12-06': 5 }
  assert.equal(weekScore(u, a, day).target, 5)
  mutate(u, { ...rest, from: '2026-12-06', to: '2026-12-12' }, now)
  assert.equal(weekScore(u, a, '2026-12-12').expected, 0)
  assert.equal(u.log[day][id].done, true)
})
import { dayAt, partsAt } from '../model.ts'
import { dueAlerts } from '../server/reminders.mjs'
const config = {
  op: 'timeSettings',
  boundary: 180,
  checkAfter: 90,
  minutes: 25,
  breakMinutes: 5,
  pomodoro: true,
}
test('personal cutoff and correcting duration across days', () => {
  const u = fresh('Tester', '2026-12-01')
  const start = new Date(day + 'T02:58').getTime()
  mutate(u, config, start)
  assert.equal(dayAt(start, u.boundary), '2026-12-17')
  mutate(u, { op: 'start', id: 'read' }, start)
  assert.deepEqual(partsAt(u.timer, start + 180000), { '2026-12-17': 120000, [day]: 60000 })
  assert.throws(() => mutate(u, { ...config, boundary: 0 }, start + 50000))
  mutate(u, { op: 'stop', ms: 150000 }, start + 14400000)
  assert.equal(u.log[day].read.ms, 30000)
  assert.equal(u.log['2026-12-17'].read.ms, 120000)
})
test('countdown caps across pauses, breaks do not accrue time', () => {
  const u = fresh('Tester', day)
  mutate(u, config, now)
  mutate(u, { op: 'timeGoals', goals: [{ id: 'read', minutes: 50, period: 'week' }] }, now)
  mutate(u, { op: 'start', id: 'read', countdown: true }, now)
  mutate(u, { op: 'pause' }, now + 60000)
  mutate(u, { op: 'resume' }, now + 120000)
  assert.throws(() => mutate(u, { op: 'nextRound' }, now + 1500000))
  mutate(u, { op: 'nextRound' }, now + 1800000)
  assert.equal(u.timer.rest, true)
  assert.equal(statsFor(u, partsAt(u.timer, now + 2000000)).total(day), 1500000)
  mutate(u, { op: 'nextRound' }, now + 2200000)
  mutate(u, { op: 'stop' }, now + 3800000)
  assert.equal(u.log[day].read.ms, 3000000)
})
test('different time per day, snooze and completed suppress delivery', () => {
  const u = fresh('Tester', day)
  u.features = { reminders: true }
  const times = u.activities.map((a) => ({
    id: a.id,
    time: '',
    days: a.id === 'read' ? ['', '', '', '', '', '15:00', ''] : undefined,
  }))
  mutate(u, { op: 'reminders', times, snooze: true }, now)
  assert.equal(dueAlerts(u, now).length, 1)
  mutate(u, { op: 'snooze', id: 'read', day, minutes: 10 }, now)
  assert.equal(dueAlerts(u, now + 100000).length, 0)
  assert.equal(dueAlerts(u, now + 600000).length, 1)
  saveEntry(u, 'read', day, { done: true })
  assert.equal(dueAlerts(u, now + 600000).length, 0)
  assert.equal(dueAlerts(u, now + 86400000).length, 0)
})
test('a late snooze still belongs to the activity on the previous day', () => {
  const u = fresh('Tester', day)
  const late = new Date(day + 'T23:57').getTime()
  u.features = { reminders: true, snooze: true }
  u.activities[3].reminder = '23:55'
  mutate(u, { op: 'snooze', id: 'read', day, minutes: 10 }, late)
  assert.equal(dueAlerts(u, late + 600000)[0]?.day, day)
  saveEntry(u, 'read', day, { done: true })
  assert.equal(dueAlerts(u, late + 600000).length, 0)
})
