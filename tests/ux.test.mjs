import test from 'node:test'
import assert from 'node:assert/strict'
import { fresh, scheduled, optionValues, wallpapers, colorSchemes, switches } from '../model.ts'
import { mutate } from '../server/actions.mjs'
test('the look accepts every known choice, refuses anything else, and never touches the diary', () => {
  const data = fresh('Test', '2026-12-20', true)
  assert.deepEqual([data.prefs.palette, data.prefs.wallpaper], ['marine', 'sea'])
  const diary = structuredClone([data.activities, data.log])
  const pref = (key, val) => mutate(data, { op: 'pref', key, val }, Date.now())
  delete data.prefs
  pref('intensity', 0)
  assert.equal(data.prefs.palette, undefined)
  for (const [key, values] of Object.entries({
    palette: optionValues.palette,
    scheme: colorSchemes,
    wallpaper: wallpapers,
    intensity: [0, 70, 100],
  })) {
    for (const value of values) {
      pref(key, value)
      assert.equal(data.prefs[key], value)
    }
    for (const invalid of [null, false, 'unknown', {}, -1, 0.5, '100', 101])
      assert.throws(() => pref(key, invalid))
  }
  assert.throws(() => pref('liveWaves', 'true'))
  assert.deepEqual([data.activities, data.log], diary)
})
test('an option that was retired is refused, and what an older account stored about it is kept', () => {
  const data = fresh('UI', '2026-12-18', true)
  Object.assign(data.prefs, { classicView: true, density: 'compact', separate: true })
  data.screens = { phone: { prefs: { palette: 'violet' }, layout: data.layout } }
  const before = structuredClone(data)
  const run = (body) => mutate(data, { screen: 'phone', ...body }, Date.now())
  for (const key of ['classicView', 'plainGlow', 'density', 'separate', '__proto__'])
    assert.throws(() => run({ op: 'pref', key, val: true }))
  for (const op of ['design', 'style', 'preset', 'scene', 'momentViews', 'resetPrefs', 'tap', 'shortcuts'])
    assert.throws(() => run({ op, key: 'minimal', name: 'x', enabled: true, items: [] }))
  assert.deepEqual(data, before)
  // Every switch that is left works, whichever screen it was tapped on.
  for (const key of switches) {
    run({ op: 'pref', key, val: true })
    assert.equal(data.prefs[key], true)
  }
  assert.deepEqual(data.log, before.log)
  assert.deepEqual(data.screens, before.screens)
})
test('the clock above the activities is one choice of three, and never starts or stops a measurement', () => {
  const data = fresh('UI', '2026-12-18', true)
  data.timer = { id: 'read', start: 5, parts: {} }
  const timer = structuredClone(data.timer)
  const choose = (key) => mutate(data, { op: 'clock', key }, Date.now())
  for (const [key, tool, card] of [
    ['countdown', 'countdown', false],
    ['timer', 'timer', true],
    ['none', 'timer', false],
  ]) {
    choose(key)
    assert.deepEqual([data.layout.tool, data.prefs.watchCard], [tool, card])
  }
  assert.throws(() => choose('tasks'))
  assert.deepEqual(data.timer, timer)
})
test('a one-day activity uses the local day and does not recur next week', () => {
  const data = fresh('Mobile', '2026-12-19')
  const now = +new Date('2026-12-19T12:00:00')
  const create = {
    op: 'activity',
    name: 'Once',
    icon: 'sun',
    color: 'blue',
    tracking: 'check',
    days: [0, 1, 2, 3, 4, 5, 6],
    monthly: null,
    once: true,
  }
  mutate(data, create, now)
  const a = data.activities.at(-1)
  assert.equal(scheduled(a, '2026-12-19'), true)
  assert.equal(scheduled(a, '2026-12-26'), false)
  mutate(data, { ...create, id: a.id }, now + 86400000)
  assert.equal(scheduled(a, '2026-12-20'), false)
  assert.throws(() => mutate(data, { ...create, id: a.id, monthly: 19 }, now))
  mutate(data, { ...create, id: a.id, once: false }, now)
  assert.equal(scheduled(a, '2026-12-26'), true)
})
test('a stopped measurement can be corrected, and marks the activity only when that was asked for', () => {
  const day = '2026-12-18',
    u = fresh('user', day)
  const now = new Date(day + 'T12:00').getTime()
  const run = (op, delta, extra = {}) => mutate(u, { op, ...extra }, now + delta)
  u.autoDone = false
  run('start', 0, { id: 'read', countdown: true })
  run('stop', 100000)
  assert.deepEqual([u.log[day].read.ms, u.log[day].read.done], [100000, false])
  u.autoDone = true
  run('start', 4000000, { id: 'weight' })
  assert.throws(() => run('start', 4000000, { id: 'read' }))
  assert.throws(() => run('archive', 4000000, { id: 'weight' }))
  run('stop', 4100000, { ms: 50000 })
  assert.deepEqual([u.log[day].weight.ms, u.log[day].weight.done], [50000, true])
})
