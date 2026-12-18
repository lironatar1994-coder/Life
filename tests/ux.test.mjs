import test from 'node:test'
import assert from 'node:assert/strict'
import { fresh } from '../model.ts'
import { mutate } from '../server/actions.mjs'
test('optional settings reject unknown values, presets preserve activity records', () => {
  const data = fresh('UI', '2026-12-18', true)
  const snapshot = JSON.stringify([data.activities, data.log])
  const pref = (key, val) => mutate(data, { op: 'pref', key, val }, Date.now())
  assert.throws(() => pref('density', 'wrong'))
  assert.throws(() => pref('favorites', ['timer', 'timer']))
  assert.throws(() => pref('__proto__', true))
  pref('favorites', ['timer', 'pending'])
  pref('palette', 'violet')
  mutate(data, { op: 'preset', key: 'minimal' }, Date.now())
  assert.equal(data.prefs.hideChart, true)
  assert.equal(data.layout.tool, 'none')
  assert.equal(data.prefs.palette, 'violet')
  assert.equal(JSON.stringify([data.activities, data.log]), snapshot)
})
test('per-activity actions, shortcuts, distance and task dates are scoped and checked', () => {
  const u = fresh('user', '2026-12-01')
  const now = new Date('2026-12-18T12:00').getTime()
  const run = (body) => mutate(u, body, now)
  run({ op: 'tap', id: 'walk', distance: true, action: 'start' })
  assert.throws(() => run({ op: 'tap', id: 'water', action: 'start' }))
  assert.throws(() => run({ op: 'shortcuts', items: [{ id: 'unknown', action: 'entry' }] }))
  assert.throws(() => run({ op: 'shortcuts', items: Array(4).fill({ id: 'walk', action: 'start' }) }))
  run({
    op: 'shortcuts',
    items: [
      { id: 'walk', action: 'start' },
      { id: 'water', action: 'add' },
    ],
  })
  run({ op: 'entry', id: 'walk', day: '2026-12-18', done: false, km: 3.25, note: '', page: '', book: '' })
  assert.equal(u.log['2026-12-18'].walk.km, 3.25)
  run({ op: 'task', text: 'test' })
  run({ op: 'pref', key: 'taskEditing', val: true })
  run({ op: 'task', id: u.tasks[0].id, text: 'test 2', postponed: '2026-12-19' })
  assert.equal(u.tasks[0].postponed, '2026-12-19')
})
test('time only, completion only, adjusted duration and countdown extensions respect the selected action', () => {
  const day = '2026-12-18',
    u = fresh('user', day)
  const now = new Date(day + 'T12:00').getTime()
  const run = (op, delta, extra = {}) => mutate(u, { op, ...extra }, now + delta)
  u.prefs = { finishChoice: true, extendTimer: true }
  run('start', 0, { id: 'read', countdown: true })
  run('extendTimer', 2000000)
  assert.equal(u.timer.limit, 1800000)
  run('stop', 2010000, { mode: 'time' })
  assert.equal(u.log[day].read.ms, 1510000)
  assert.equal(u.log[day].read.done, false)
  run('start', 3000000, { id: 'read' })
  run('stop', 3010000, { mode: 'done' })
  assert.equal(u.log[day].read.ms, 1510000)
  assert.equal(u.log[day].read.done, true)
  run('start', 4000000, { id: 'weight' })
  run('stop', 4100000, { mode: 'both', ms: 50000 })
  assert.equal(u.log[day].weight.ms, 50000)
  assert.equal(u.log[day].weight.done, true)
})
