import test from 'node:test'
import assert from 'node:assert/strict'
import { mutate } from '../server/actions.mjs'
import { blank, displayProfile, fresh, momentViews, statsFor } from '../model.ts'
import { achievements, cardFigures, momentHighlight, incrementCommand } from '../src/achievementData.ts'
const day = '2026-12-22'
test('Quick additions respect counts and keep previous measurements and notes', () => {
  const entry = { ...blank, book: 'ספר', page: '42–55', note: 'הערה', ms: 12345, reps: 5 }
  const a = { goal: 8 }
  assert.deepEqual(incrementCommand(a, entry, 2, true), { op: 'tick', reps: 7, done: false })
  assert.deepEqual(incrementCommand(a, entry, 3, true), { op: 'tick', reps: 8, done: true })
  assert.deepEqual(incrementCommand(a, entry, 5, false), { op: 'entry', ...entry, ms: 312345 })
  assert.deepEqual(incrementCommand(a, entry, 10, false, true), { op: 'measurement', ms: 600000 })
})
test('Moments is opt-in and independent for mobile, with no changes to existing pins, activities or saved details', () => {
  const user = fresh('לירון', day)
  assert.ok(momentViews.every((k) => !user.prefs[k]))
  user.options = { pins: ['הפרופיל שלי'] }
  user.prefs.separate = true
  user.screens = { phone: displayProfile(user), desktop: displayProfile(user) }
  const old = structuredClone(user)
  mutate(user, { op: 'momentViews', enabled: true, screen: 'phone' })
  for (const key of momentViews) assert.equal(user.screens.phone.prefs[key], true)
  mutate(user, { op: 'pref', key: 'dayCards', val: false, screen: 'phone' })
  assert.equal(user.screens.phone.prefs.dayCards, false)
  assert.equal(user.screens.phone.prefs.inlineCharts, true)
  mutate(user, { op: 'momentViews', enabled: false, screen: 'phone' })
  assert.deepEqual(user.screens.desktop, old.screens.desktop)
  assert.deepEqual(user.options, old.options)
  assert.deepEqual(user.log, old.log)
  assert.deepEqual(user.activities, old.activities)
  assert.deepEqual(user.prefs, old.prefs)
  assert.throws(() => mutate(user, { op: 'momentViews', enabled: 'yes' }))
})
test('Three personal settings shortcuts preserve other preferences and reject duplicates and unknown entries', () => {
  const user = fresh('אורח', day)
  const set = (val) => mutate(user, { op: 'choice', key: 'momentLinks', val })
  set(['reward', 'time', 'rows'])
  for (const invalid of [['land', 'rows', 'reward', 'time'], ['unknown'], ['time', 'time'], null, 5])
    assert.throws(() => set(invalid))
  assert.deepEqual(user.options.momentLinks, ['reward', 'time', 'rows'])
  set([])
  assert.deepEqual(user.options.momentLinks, [])
})
test('Postcards aggregate only the selected activities and include no user-defined labels, book titles or notes', () => {
  const user = fresh('פרטי', day)
  const read = user.activities.find((a) => a.icon === 'read')
  const drinks = user.activities.find((a) => a.id !== read.id)
  const privateActivity = user.activities.find((a) => a !== read && a !== drinks)
  Object.assign(drinks, { tracking: 'count', unit: 'כוסות', goal: 8, name: 'פרטי' })
  read.name = 'פרטי'
  user.log = {
    [day]: {
      [read.id]: { ...blank, book: 'פרטי', page: '42–55', note: 'פרטי', done: true },
      [drinks.id]: { ...blank, reps: 5 },
      [privateActivity.id]: { ...blank, done: true, page: '1-99' },
    },
    '2026-12-21': { [read.id]: { ...blank, done: true } },
    '2026-12-20': { [read.id]: { ...blank, done: true } },
  }
  const stats = statsFor(user, {})
  const scoped = { ...user, activities: [read, drinks] }
  const figures = () => cardFigures(achievements(scoped, stats, [day]), stats, [day])
  assert.deepEqual(
    figures().map((f) => f.value),
    [1, 14, 5],
  )
  assert.equal(momentHighlight(scoped, stats, [day]).text, '3 ימים של קריאה ברצף')
  drinks.unit = 'פרטי'
  assert.ok(!JSON.stringify(figures()).includes('פרטי'))
  assert.equal(figures().at(-1).label, 'חזרות')
  assert.equal(momentHighlight(user, stats, []), undefined)
})
