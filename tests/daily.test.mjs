import test from 'node:test'
import assert from 'node:assert/strict'
import { fresh, streakAt, statsFor, weekScore, remaining, saveEntry } from '../model.ts'
import { mutate } from '../server/actions.mjs'
const day = '2026-12-18',
  now = new Date(day + 'T15:00').getTime()
test('optional repeats complete one day on the first tap and preserve prior entries', () => {
  const u = fresh('Test', '2026-12-17')
  const a = u.activities.find((x) => x.id === 'weight')
  const id = a.id
  const edit = (props) => mutate(u, { ...a, op: 'activity', ...props }, now)
  const tick = (reps) => mutate(u, { op: 'tick', day, id, reps, done: false }, now)
  saveEntry(u, id, '2026-12-17', { done: true, ms: 64000 })
  const history = structuredClone(u.log['2026-12-17'])
  assert.equal(a.repeatLimit, undefined)
  edit({ goal: 3 })
  tick(1)
  assert.equal(u.log[day][id].done, false)
  edit({ goal: 1, repeatLimit: 3 })
  assert.equal(u.log[day][id].done, true)
  saveEntry(u, id, day, { note: 'warm up', ms: 12345 })
  for (const n of [1, 2, 3]) {
    tick(n)
    assert.equal(u.log[day][id].reps, n)
    assert.equal(statsFor(u, {}).progress(day).done, 1)
    assert.equal(streakAt(u, a, day, day), 2)
    assert.equal(weekScore(u, a, day).done, 2)
    assert.ok(!remaining(u, day).includes(a))
  }
  for (const invalid of [4, -1, 0.5, '1']) assert.throws(() => tick(invalid))
  edit({ repeatLimit: 2 })
  assert.equal(u.log[day][id].reps, 3)
  tick(2)
  assert.throws(() => tick(3))
  tick(0)
  assert.equal(u.log[day][id].done, false)
  assert.equal(u.log[day][id].note, 'warm up')
  assert.equal(u.log[day][id].ms, 12345)
  assert.deepEqual(u.log['2026-12-17'], history)
  edit({ repeatLimit: null })
  assert.equal(a.repeatLimit, undefined)
  for (const repeatLimit of [0, 1, 4, '3', true]) assert.throws(() => edit({ repeatLimit }))
  assert.throws(() => edit({ repeatLimit: 3, goal: 2 }))
  assert.throws(() => edit({ repeatLimit: 3, tracking: 'count' }))
})
test('extra timers retain every minute while respecting auto-completion and the session limit', () => {
  const u = fresh('Test', day)
  const a = u.activities.find((x) => x.id === 'weight')
  const id = a.id
  mutate(u, { ...a, op: 'activity', repeatLimit: 3 }, now)
  saveEntry(u, id, day, { done: true })
  let start = now
  const run = (mode) => {
    mutate(u, { op: 'start', id }, start)
    start += 60000
    mutate(u, { op: 'stop', mode }, start)
    return u.log[day][id]
  }
  assert.equal(run().reps, 2)
  u.autoDone = false
  assert.equal(run().reps, 2)
  u.prefs.finishChoice = true
  assert.equal(run('time').reps, 2)
  assert.equal(run('both').reps, 3)
  assert.equal(run('done').reps, 3)
  assert.equal(run('both').reps, 3)
  assert.equal(u.log[day][id].ms, 5 * 60000)
  assert.equal(weekScore(u, a, day).done, 1)
})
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
