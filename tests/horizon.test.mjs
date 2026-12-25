import test from 'node:test'
import assert from 'node:assert/strict'
import { fresh, switches, addDays, optionValues, wallpapers, statsFor, saveEntry } from '../model.ts'
import { goalIdea, routineIdea, dayProgress, greeting, nextPage, recentBook } from '../src/horizon.ts'
import { safeRecipe } from '../src/quests.ts'
import { colors } from '../src/themeColors.ts'
import { mutate } from '../server/actions.mjs'
const day = '2026-12-20'
const now = +new Date(day + 'T13:00:00')
const sample = () => fresh('לירון', day, true)
test('A new account starts with every option off, and greets by the hour', () => {
  const data = sample()
  for (const key of switches) assert.ok(!data.prefs[key], key)
  assert.throws(() => mutate(data, { op: 'pref', key: 'lighting', val: 'bad' }, now))
  assert.throws(() => mutate(data, { op: 'pref', key: 'tones', val: 1 }, now))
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
test('Reading details preserve measured time and the choice of completion', () => {
  const user = sample()
  user.autoDone = false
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
})
