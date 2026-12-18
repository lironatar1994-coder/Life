import { test } from 'node:test'
import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { fresh, addDays, tableRows, boardRows, planKeys, saveEntry, weekStart, streakAt } from '../model.ts'
import {
  score,
  safeRecipe,
  gameOn,
  enabled,
  lightDone,
  suggestion,
  streakInfo,
  trailScore,
  weekProgress,
  dayProgress,
  flags,
  dailyPick,
  activeBusy,
} from '../src/quests.ts'
import { mutate } from '../server/actions.mjs'

const start = '2026-12-06'
const d = (n) => addDays(start, n)
const now = (n) => new Date(d(n) + 'T12:00:00').getTime()
const game = (u, key, val, id, n = 0) => mutate(u, { op: 'game', key, val, id }, now(n))
const clean = () => fresh('דוגמה', start)
function simple() {
  const u = clean()
  u.activities = u.activities.filter((a) => a.id === 'read')
  return u
}
const done = (u, n) => saveEntry(u, 'read', d(n), { done: true })
test('motivation is opt-in, preferences are independent and prizes require earned levels', () => {
  const u = clean()
  assert.equal(gameOn(u), false)
  for (const key of Object.keys(flags)) assert.equal(enabled(u, key), false)
  game(u, 'mode', 'soft')
  assert.ok(enabled(u, 'streaks') && !enabled(u, 'levels'))
  game(u, 'mode', 'game')
  assert.ok(enabled(u, 'prizes') && !enabled(u, 'mission'))
  assert.throws(() => game(u, 'wear', 'sky'))
  game(u, 'toggle', 'mission')
  assert.equal(u.journey.mode, 'custom')
  assert.ok(enabled(u, 'mission'))
  assert.throws(() => game(u, 'toggle', '__proto__'))
  for (let i = 0; i < 7; i++) done(u, i)
  game(u, 'wear', 'sky', undefined, 6)
  assert.deepEqual(u.journey.wear, ['sky'])
  const before = structuredClone(u.log)
  game(u, 'mode', 'clean')
  assert.equal(enabled(u, 'mission'), false)
  assert.deepEqual(u.log, before)
})
test('XP, consecutive day, comeback, perfect week and edits derive only from diary', () => {
  const u = simple()
  assert.equal(score(u, d(0)).xp, 0)
  saveEntry(u, 'read', d(0), { ms: 60000 })
  assert.equal(score(u, d(0)).xp, 3)
  done(u, 0)
  assert.equal(score(u, d(0)).xp, 25)
  done(u, 1)
  assert.equal(score(u, d(1)).xp, 55)
  done(u, 3)
  assert.equal(score(u, d(3)).xp, 90)
  assert.equal(score(u, d(3)).comebacks, 1)
  for (let i = 0; i < 7; i++) done(u, i)
  assert.deepEqual(weekProgress(u, d(6)), { goal: 7, done: 7, perfect: true, rate: 100 })
  const s = score(u, d(6))
  assert.equal(s.xp, 25 + 6 * 30 + 35)
  assert.equal(s.perfectWeeks, 1)
  u.boards = { general: { read: 'read' }, reading: { read: 'read' } }
  saveEntry(u, 'read', d(4), { done: false })
  assert.equal(score(u, d(6)).perfectWeeks, 0)
  done(u, 4)
  assert.equal(score(u, d(6)).xp, s.xp)
})
test('one freeze protects one miss, planned rest and a partial week are neutral', () => {
  const u = simple(),
    a = u.activities[0]
  game(u, 'mode', 'soft')
  done(u, 0)
  done(u, 3)
  u.features = { vacation: true }
  u.rests = [{ from: d(1), to: d(1), id: 'read', key: 'r' }]
  assert.equal(streakInfo(u, a, d(3)).current, 1)
  game(u, 'freeze', d(2), undefined, 3)
  assert.throws(() => game(u, 'freeze', d(3), undefined, 3))
  assert.equal(streakInfo(u, a, d(3)).current, 2)
  assert.equal(streakAt(u, a, d(3), d(3)), 2)
  u.rests = [{ from: d(1), to: d(1), key: 'all' }]
  assert.equal(score(u, d(3)).streak, 2)
  assert.ok(!u.log[d(2)])
  u.features.weekly = true
  a.weeklyTargets = { [start]: 2 }
  done(u, 7)
  game(u, 'freeze', d(8), undefined, 8)
  assert.equal(streakInfo(u, a, d(14)).current, 1)
  assert.equal(streakAt(u, a, d(14), d(14)), 1)
  a.weeklyTargets[d(7)] = 3
  assert.equal(streakInfo(u, a, d(14)).current, 0)
})
test('short goals keep real partial data, notes, regular targets and next day intact', () => {
  const u = clean()
  const a = u.activities.find((x) => x.id === 'water')
  a.goal = 20
  saveEntry(u, a.id, start, { note: 'פרטי' })
  assert.equal(dailyPick(u, start).id, a.id)
  assert.throws(() => game(u, 'mini', undefined, a.id))
  game(u, 'mode', 'game')
  game(u, 'busy')
  game(u, 'mini', undefined, a.id)
  const e = u.log[start][a.id]
  assert.equal(e.reps, 2)
  assert.equal(e.done, false)
  assert.equal(e.note, 'פרטי')
  assert.ok(lightDone(a, e))
  game(u, 'mini', undefined, 'read')
  assert.equal(u.log[start].read.ms, 300000)
  assert.equal(dayProgress(u, start).done, 0)
  assert.equal(score(u, start).xp, 6)
  assert.equal(activeBusy(u, d(1)), false)
  game(u, 'busy')
  assert.equal(a.goal, 20)
  assert.equal(e.reps, 2)
})
test('one challenge per kind, seven stations, one award, leaving does not erase activity', () => {
  const u = simple()
  game(u, 'challenge', 0, 'read')
  assert.ok(enabled(u, 'trails'))
  assert.throws(() => game(u, 'challenge', 0, 'read'))
  assert.throws(() => game(u, 'challenge', -1, 'read'))
  const t = u.journey.trails[0]
  for (let i = 0; i < 7; i++) done(u, i)
  assert.equal(trailScore(u, t, d(5)).count, 6)
  assert.ok(trailScore(u, t, d(6)).complete)
  assert.equal(score(u, d(6)).xp, 340)
  assert.equal(score(u, d(7)).wins.length, 1)
  game(u, 'challenge', 5, undefined, 7)
  const newId = u.journey.trails[1].id
  mutate(u, { op: 'game', key: 'leaveChallenge', val: 5, start: d(7) }, now(7))
  assert.ok(u.activities.some((a) => a.id === newId))
  assert.equal(u.journey.trails.length, 1)
})
test('suggestions use a completed week and only change a future goal on approval', () => {
  const u = simple()
  game(u, 'mode', 'game')
  for (let i = 0; i < 5; i++) done(u, i)
  assert.equal(suggestion(u, d(6)), undefined)
  const s = suggestion(u, d(7))
  assert.equal(s.target, 6)
  assert.equal(u.activities[0].weeklyTargets, undefined)
  assert.throws(() => game(u, 'advice', 3, 'read', 7))
  game(u, 'advice', s.target, 'read', 7)
  assert.deepEqual(u.activities[0].weeklyTargets, { [weekStart(d(14))]: 6 })
  assert.equal(suggestion(u, d(7)), undefined)
})
test('template limits and shared row whitelist protect private information with repeated icons', () => {
  const u = clean(),
    key = 'custom-' + randomUUID()
  for (const k of planKeys) {
    assert.equal(tableRows(u, k, start, 'light').length, 3)
    assert.ok([4, 5].includes(tableRows(u, k, start, 'standard').length))
    assert.ok([6, 7].includes(tableRows(u, k, start, 'full').length))
  }
  const row = {
    ...u.activities[0],
    note: 'secret',
    book: 'secret',
    ms: 8500,
    runs: [],
    timeGoal: { minutes: 45 },
  }
  const recipe = {
    name: 'שילוב',
    world: 'prayer',
    color: 'blue',
    icon: 'star',
    rows: [
      { ...row, name: 'חדש' },
      { ...row, name: 'חדש נוסף' },
    ],
    username: 'secret',
    log: {},
    revision: 3,
  }
  const cleanRecipe = safeRecipe(recipe)
  assert.ok(!/secret|timeGoal|since|runs|revision|username|"id"|"log"/.test(JSON.stringify(cleanRecipe)))
  assert.throws(() => safeRecipe({ ...recipe, rows: [row, row] }))
  assert.throws(() => safeRecipe({ ...recipe, rows: [{ ...row, days: [0, 7] }] }))
  assert.throws(() => safeRecipe({ ...recipe, world: '__proto__' }))
  assert.throws(() => safeRecipe({ ...recipe, rows: [{ ...row, tracking: 'bad' }] }))
  mutate(u, { op: 'book', key, recipe }, now(0))
  assert.deepEqual(u.books[key], cleanRecipe)
  const items = tableRows(u, key, start).map((r) => ({ icon: r.id, days: r.days }))
  mutate(u, { op: 'buildPlan', key, items }, now(0))
  assert.deepEqual(
    boardRows(u, key).map((a) => a.name),
    ['חדש', 'חדש נוסף'],
  )
  assert.notEqual(boardRows(u, key)[0].id, boardRows(u, key)[1].id)
})
