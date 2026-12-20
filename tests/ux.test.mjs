import test from 'node:test'
import assert from 'node:assert/strict'
import { fresh, scheduled, quickPrefs, optionValues, wallpapers, colorSchemes } from '../model.ts'
import { mutate } from '../server/actions.mjs'
test('new account appearance, old palettes, per-screen preferences and diary isolation', () => {
  const data = fresh('Test', '2026-12-20', true)
  assert.equal(data.prefs.palette, 'marine')
  assert.equal(data.prefs.wallpaper, 'sea')
  assert.equal(data.prefs.horizon, true)
  assert.equal(data.prefs.liveWaves, undefined)
  const diary = structuredClone([data.activities, data.log])
  const pref = (key, val, screen = 'phone') => mutate(data, { op: 'pref', key, val, screen }, Date.now())
  delete data.prefs
  pref('intensity', 0)
  assert.equal(data.prefs.palette, undefined)
  pref('palette', 'violet')
  pref('separate', true)
  for (const [key, values] of Object.entries({
    palette: optionValues.palette,
    scheme: colorSchemes,
    wallpaper: wallpapers,
    intensity: [0, 70, 100],
  })) {
    for (const value of values) {
      pref(key, value)
      assert.equal(data.screens.phone.prefs[key], value)
    }
    for (const invalid of [null, false, 'unknown', {}, -1, 0.5, '100', 101])
      assert.throws(() => pref(key, invalid))
  }
  pref('wallpaper', 'sea', 'desktop')
  assert.throws(() => pref('liveWaves', 'true'))
  pref('liveWaves', true)
  assert.equal(data.screens.phone.prefs.liveWaves, true)
  assert.equal(data.screens.desktop.prefs.liveWaves, undefined)
  assert.equal(data.screens.desktop.prefs.palette, 'violet')
  assert.equal(data.screens.phone.prefs.wallpaper, 'orbit')
  mutate(data, { op: 'resetPrefs', key: 'appearance', screen: 'phone' }, Date.now())
  assert.equal(data.screens.phone.prefs.wallpaper, 'sea')
  assert.equal(data.screens.phone.prefs.palette, 'marine')
  assert.equal(data.screens.phone.prefs.horizon, true)
  assert.equal(data.screens.phone.prefs.liveWaves, undefined)
  assert.equal(data.screens.desktop.prefs.wallpaper, 'sea')
  assert.equal(data.prefs.palette, 'violet')
  assert.deepEqual([data.activities, data.log], diary)
})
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
test('new and classic views can be chosen independently per device without changing the diary', () => {
  const day = '2026-12-18'
  const data = fresh('UI', day, true)
  const now = +new Date(day + 'T12:00')
  const snapshot = structuredClone({ log: data.log, activities: data.activities })
  const toggle = (key, val) => mutate(data, { op: 'pref', key, val, screen: 'phone' }, now)
  const flags = [
    'classicView',
    'hideWeekStrip',
    'hideDayProgress',
    'hideRowDetails',
    'showActivityIcons',
    'hideDailyTotal',
    'watchCard',
    'dayChart',
    'showLandscape',
    'detailedWeek',
    'topNavigation',
    'showGreeting',
    'squareMarks',
    'wideSettings',
  ]
  toggle('separate', true)
  for (const key of flags) {
    assert.ok(!data.prefs[key])
    assert.throws(() => toggle(key, 'true'))
    toggle(key, true)
    assert.equal(data.screens.phone.prefs[key], true)
    assert.ok(!data.prefs[key])
  }
  toggle('hideChart', true)
  assert.equal(data.screens.phone.prefs.dayChart, false)
  toggle('dayChart', true)
  assert.equal(data.screens.phone.prefs.hideChart, false)
  toggle('classicView', false)
  for (const tool of ['tasks', 'timer']) {
    mutate(data, { op: 'layout', ...data.layout, tool, screen: 'phone' }, now)
    assert.equal(data.screens.phone.prefs.watchCard, tool === 'timer')
  }
  mutate(data, { op: 'resetPrefs', key: 'home', screen: 'phone' }, now)
  for (const key of flags) assert.equal(data.screens.phone.prefs[key], undefined)
  assert.deepEqual({ log: data.log, activities: data.activities }, snapshot)
})
test('picking four unique quick settings is validated and independent of diary content', () => {
  const data = fresh('Mobile', '2026-12-19', true)
  const before = structuredClone(data.log)
  const pick = (val) => mutate(data, { op: 'choice', key: 'quickPrefs', val }, Date.now())
  const set = quickPrefs.slice(-4)
  pick(set)
  for (const invalid of [
    [],
    set.slice(1),
    [...set, 'unknown'],
    Array(4).fill('density'),
    ['bogus', ...set.slice(1)],
  ])
    assert.throws(() => pick(invalid))
  assert.deepEqual(data.options.quickPrefs, set)
  assert.deepEqual(data.log, before)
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
test('measurement notes, parallel timers and changes keep earlier unattributed time', () => {
  const day = '2026-12-18',
    u = fresh('user', day),
    now = +new Date(day + 'T12:00')
  const apply = (op, minutes, body = {}) => mutate(u, { op, ...body }, now + minutes * 60000)
  apply('entry', 0, { id: 'read', day, done: false, ms: 45000, book: '', note: '', page: '' })
  apply('pref', 0, { key: 'parallel', val: true })
  apply('pref', 0, { key: 'runNotes', val: true })
  apply('start', 0, { id: 'read' })
  apply('start', 2, { id: 'weight', parallel: true })
  assert.throws(() => apply('start', 2, { id: 'read', parallel: true }))
  assert.throws(() => apply('archive', 2, { id: 'read' }))
  assert.throws(() => apply('pref', 2, { key: 'parallel', val: false }))
  apply('foreground', 4, { id: 'read' })
  apply('pause', 6)
  apply('resume', 7)
  apply('stop', 9, { runNote: 'pages' })
  assert.equal(u.timer.id, 'weight')
  apply('stop', 10)
  const e = u.log[day].read
  assert.equal(e.runs[0].ms, 480000)
  assert.equal(e.runs[0].note, 'pages')
  assert.equal(u.log[day].weight.ms, 480000)
  const edit = { id: 'read', day, key: e.runs[0].key }
  apply('measurement', 11, { ...edit, ms: 3000, note: 'change' })
  assert.equal(u.log[day].read.ms, 48000)
  apply('measurement', 12, { ...edit, remove: true })
  assert.equal(u.log[day].read.ms, 45000)
  assert.throws(() => apply('measurement', 13, { ...edit, remove: true }))
})
test('screen layouts, saved scenes, reset and preference validation stay within their scope', () => {
  const day = '2026-12-18',
    u = fresh('user', day),
    now = +new Date(day + 'T12:00')
  const run = (op, opts) => mutate(u, { op, screen: 'phone', ...opts }, now)
  run('pref', { key: 'separate', val: true })
  run('pref', { key: 'autoSwitch', val: true })
  run('pref', { key: 'font', val: 'larger' })
  run('preset', { key: 'minimal' })
  run('scene', { name: 'mobile', save: true })
  run('resetPrefs', { key: 'appearance' })
  assert.equal(u.screens.phone.prefs.font, undefined)
  run('scene', { name: 'mobile' })
  assert.equal(u.screens.phone.prefs.font, 'larger')
  assert.equal(u.screens.phone.layout.tool, 'none')
  assert.equal(u.prefs.font, undefined)
  assert.equal(u.prefs.autoSwitch, true)
  assert.notEqual(u.layout.tool, 'none')
  assert.throws(() => run('choice', { key: 'times', val: [-1] }))
  assert.throws(() => run('choice', { key: 'primary', val: 'invalid' }))
  assert.throws(() => run('resetPrefs', { key: '__proto__' }))
  run('choice', { key: 'add', val: ['check', 'minutes'] })
  run('pref', { key: 'typical', val: true })
  run('tick', { id: 'water', day, reps: 250, done: true })
  run('tick', { id: 'water', day, reps: 500, done: true })
  assert.deepEqual(u.activities.find((a) => a.id === 'water').doses, [250, 250])
})

test('home styles and the layout editor are reversible, scoped and validated atomically', () => {
  const now = Date.parse('2026-12-18T12:00:00Z')
  const u = fresh('UI', '2026-12-18', true)
  const run = (body) => mutate(u, body, now)
  const diary = JSON.stringify([u.activities, u.log, u.tasks, u.timer])
  run({ op: 'pref', key: 'palette', val: 'violet' })
  run({ op: 'pref', key: 'density', val: 'roomy' })
  run({ op: 'pref', key: 'hideDate', val: true })
  const initial = structuredClone(u.layout)
  for (const key of ['simple', 'measure', 'pro', 'everyday']) run({ op: 'style', key })
  assert.equal(u.prefs.watchSize, 'compact')
  assert.equal(u.prefs.palette, 'violet')
  assert.equal(u.prefs.dockWatch, true)
  assert.equal(u.prefs.phoneHome, true)
  const snapshot = JSON.stringify(u)
  const design = (prefs) => run({ op: 'design', view: { prefs, layout: u.layout } })
  for (const prefs of [
    { watchSize: 'unknown' },
    { order: 'bad' },
    { legacyMenu: true },
    { hideBoard: true, hideTool: true, hideChart: true },
  ]) {
    assert.throws(() => design(prefs))
    assert.equal(JSON.stringify(u), snapshot)
  }
  assert.throws(() => run({ op: 'style', key: 'bad' }))
  design({ order: 'boardChart', watchSize: 'auto', hideBoard: true })
  assert.equal(u.prefs.order, 'boardChart')
  run({ op: 'style', key: 'original' })
  assert.equal(u.prefs.density, 'roomy')
  assert.equal(u.prefs.hideDate, true)
  assert.equal(u.prefs.palette, 'violet')
  assert.equal(u.prefs.phoneHome, undefined)
  assert.deepEqual(u.layout, initial)
  assert.throws(() => run({ op: 'style', key: 'original' }))
  run({ op: 'pref', key: 'separate', val: true })
  run({ op: 'style', key: 'everyday', screen: 'phone' })
  run({ op: 'style', key: 'measure', screen: 'desktop' })
  assert.equal(u.screens.phone.prefs.watchSize, 'compact')
  assert.equal(u.screens.desktop.prefs.watchSize, 'full')
  run({ op: 'style', key: 'original', screen: 'phone' })
  assert.equal(u.screens.phone.prefs.density, 'roomy')
  assert.equal(u.screens.desktop.layout.tool, 'countdown')
  assert.equal(JSON.stringify([u.activities, u.log, u.tasks, u.timer]), diary)
})
test('long press actions respect the activity and accept only positive whole amounts', () => {
  const u = fresh('UI', '2026-12-18')
  const tap = (id, hold, step) => mutate(u, { op: 'tap', id, hold, step }, Date.now())
  tap('water', 'plus', 2)
  assert.throws(() => tap('water', 'start'))
  assert.throws(() => tap('walk', 'plus', 2))
  for (const step of [0, -1, 1.5, 1000000]) assert.throws(() => tap('water', 'plus', step))
  assert.equal(u.activities.find((a) => a.id === 'water').step, 2)
  tap('walk', 'minutes')
  assert.equal(u.activities.find((a) => a.id === 'walk').hold, 'minutes')
})
