import test from 'node:test'
import assert from 'node:assert/strict'
import {
  fresh,
  horizonOn,
  addDays,
  optionValues,
  wallpapers,
  statsFor,
  saveEntry,
  applyProfile,
} from '../model.ts'
import { goalIdea, routineIdea, dayProgress, greeting, nextPage, recentBook } from '../src/horizon.ts'
import { safeRecipe } from '../src/quests.ts'
import { colors } from '../src/themeColors.ts'
import { mutate } from '../server/actions.mjs'
const day = '2026-12-20'
const now = +new Date(day + 'T13:00:00')
const sample = () => fresh('לירון', day, true)
test('Horizon is a new-account layout, respects earlier layouts and keeps personalization opt-in', () => {
  const data = sample()
  assert.equal(horizonOn(), false)
  assert.equal(horizonOn({ palette: 'marine' }), false)
  assert.ok(horizonOn(data.prefs))
  for (const key of ['classicView', 'previousLook']) assert.ok(!horizonOn({ ...data.prefs, [key]: true }))
  for (const key of ['readingPrompt', 'sceneMotion', 'coaching', 'smartNext', 'suggestRoutine'])
    assert.ok(!data.prefs[key])
  const pref = (key, val, screen = 'phone') => mutate(data, { op: 'pref', key, val, screen }, now)
  pref('separate', true)
  for (const key of ['readingPrompt', 'sceneMotion', 'wallBottom', 'smartNext', 'externalClock'])
    pref(key, true)
  pref('lighting', 'sunset')
  pref('horizon', false, 'desktop')
  assert.ok(horizonOn(applyProfile(data, data.screens.phone).prefs))
  assert.ok(!horizonOn(applyProfile(data, data.screens.desktop).prefs))
  assert.equal(data.screens.phone.prefs.lighting, 'sunset')
  assert.equal(data.screens.desktop.prefs.lighting, undefined)
  assert.throws(() => pref('lighting', 'bad'))
  assert.throws(() => pref('horizon', 1))
  assert.equal(greeting(data.name, 9), 'בוקר טוב, לירון')
  assert.equal(greeting(data.name, 20), 'ערב טוב, לירון')
})
test('Every wallpaper, scheme and color combination keeps the diary intact', () => {
  const user = sample(),
    log = structuredClone(user.log)
  for (const palette of optionValues.palette) {
    for (const dark of [false, true]) {
      const color = colors(palette, dark)
      for (const wallpaper of wallpapers) {
        for (const [key, val] of Object.entries({ palette, scheme: dark ? 'dark' : 'light', wallpaper })) {
          mutate(user, { op: 'pref', key, val }, now)
          assert.equal(user.prefs[key], val)
        }
        assert.notEqual(color['--tone-on'], color['--tone-button'])
        assert.ok(color['--tone-action'] && color['--tone-paper'])
      }
    }
  }
  assert.deepEqual(user.log, log)
})
test('Landscape completion, selected table and partial counter restore share the same source', () => {
  const user = sample()
  const progress = () => dayProgress(user, statsFor(user, {}), day)
  assert.equal(progress().rate, 4 / 6)
  user.activities = user.activities.filter((a) => a.id === 'water')
  assert.deepEqual(progress(), { done: 0, count: 1, rate: 0 })
  for (const reps of [8, 5]) {
    mutate(user, { op: 'tick', id: 'water', reps, done: reps === 8, day }, now)
    assert.equal(progress().rate, Number(reps === 8))
  }
  user.activities = []
  assert.deepEqual(progress(), { done: 0, count: 0, rate: 0 })
})
test('History only suggests attainable goals after three measured days, and editable routines reuse safe rows', () => {
  const user = sample()
  const original = structuredClone(user)
  const recipe = routineIdea(user, day)
  assert.equal(safeRecipe(recipe).rows.length, 5)
  assert.deepEqual(user, original)
  user.log = {}
  assert.equal(routineIdea(user, day), undefined)
  for (const i of [1, 2]) saveEntry(user, 'read', addDays(day, -i), { ms: 17 * 60000 })
  assert.equal(goalIdea(user, day), undefined)
  saveEntry(user, 'read', addDays(day, -3), { ms: 17 * 60000, book: 'ספר', page: '23–44' })
  assert.equal(nextPage(recentBook(user, 'read', day).page), '45')
  assert.equal(nextPage('פרק ב׳'), '')
  assert.equal(nextPage('32–21'), '')
  assert.equal(nextPage(undefined), '')
  assert.equal(goalIdea(user, day).minutes, 15)
  mutate(user, { op: 'timeGoals', goals: [{ id: 'read', period: 'day', minutes: 15 }] }, now)
  assert.equal(goalIdea(user, day), undefined)
})
test('Optional reading details preserve measured time, completion choice and measured runs', () => {
  const user = sample()
  user.autoDone = false
  user.prefs.runs = true
  delete user.log[day].read
  mutate(user, { op: 'start', id: 'read' }, now)
  mutate(user, { op: 'stop' }, now + 65000)
  const before = structuredClone(user.log[day].read)
  mutate(
    user,
    { op: 'entry', id: 'read', day, done: before.done, book: 'ספר', page: '30', note: 'המשך' },
    now + 67000,
  )
  assert.equal(user.log[day].read.ms, 65000)
  assert.equal(user.log[day].read.done, false)
  assert.deepEqual(user.log[day].read.runs, before.runs)
})
