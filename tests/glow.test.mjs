import test from 'node:test'
import assert from 'node:assert/strict'
import { mutate } from '../server/actions.mjs'
import { fresh, keyOf, addDays, statsFor, glowOn, saveEntry } from '../model.ts'
import { dayWins, lastGoodDay, milestone, rangeText, spoken } from '../src/proud.ts'

const noon = new Date(2026, 11, 25, 12, 30).getTime()
const today = keyOf(new Date(noon))

test('a completion remembers its own time, and only its own', () => {
  const user = fresh('בדיקה', today)
  const [first, second] = user.activities
  saveEntry(user, second.id, today, { done: true })
  mutate(user, { op: 'tick', id: first.id, day: today, done: true }, noon)
  assert.equal(user.log[today][first.id].at, noon)
  // Marked before times were kept. A guessed hour would be a false memory.
  assert.equal(user.log[today][second.id].at, undefined)
  mutate(
    user,
    { op: 'entry', id: first.id, day: today, done: true, note: 'בוקר שקט', book: '', page: '' },
    noon + 60000,
  )
  assert.equal(user.log[today][first.id].at, noon)
  mutate(user, { op: 'tick', id: first.id, day: today, done: false }, noon + 120000)
  assert.equal(user.log[today]?.[first.id]?.at, undefined)
  const yesterday = addDays(today, -1)
  user.activities.forEach((a) => (a.since = yesterday))
  mutate(user, { op: 'tick', id: first.id, day: yesterday, done: true }, noon)
  assert.equal(user.log[yesterday][first.id].at, undefined)
})

test('one sentence a day is kept, replaced, removed and never dated ahead', () => {
  const user = fresh('בדיקה', today)
  mutate(user, { op: 'keep', day: today, text: ' קפה עם אמא ' }, noon)
  assert.deepEqual(user.keeps, { [today]: 'קפה עם אמא' })
  mutate(user, { op: 'keep', day: today, text: '' }, noon)
  assert.deepEqual(user.keeps, {})
  for (const day of [addDays(today, 1), '2026-02-31', 'x', undefined])
    assert.throws(() => mutate(user, { op: 'keep', day, text: 'א' }, noon))
  assert.throws(() => mutate(user, { op: 'keep', day: today, text: 'א'.repeat(281) }, noon))
})

test('the day lists finished work first and partial work without calling it missing', () => {
  const user = fresh('אורח', today, true)
  const stats = statsFor(user, {}, noon)
  const { done, started, count } = dayWins(user, stats, today)
  assert.equal(count, 4)
  assert.deepEqual(
    done.map((w) => w.done),
    [true, true, true, true],
  )
  assert.deepEqual(
    started.map((w) => [w.a.icon, w.facts[0], w.part]),
    [['water', '5 כוסות', 0.625]],
  )
  assert.deepEqual(lastGoodDay(user, stats, today), { day: addDays(today, -1), count: 5, ago: 1 })
  assert.equal(glowOn(user.prefs), true)
  assert.equal(glowOn({ ...user.prefs, plainGlow: true }), false)
})

test('time and dates are written the way they are said', () => {
  assert.deepEqual([0, 30000, 60000, 3600000, 3660000, 6300000, 7200000].map(spoken), [
    '',
    'פחות מדקה',
    'דקה',
    'שעה',
    'שעה ודקה',
    'שעה ו־45 דק׳',
    'שעתיים',
  ])
  assert.equal(rangeText('2026-12-20', '2026-12-25', today), '20–25 בדצמבר')
  assert.equal(rangeText('2025-12-28', '2026-01-03', '2027-01-01'), '28 בדצמבר – 3 בינואר 2026')
})

test('a round number shows on the day it was reached, whatever was missed in between', () => {
  const user = fresh('בדיקה', today)
  const { id } = user.activities[0]
  for (let i = 0; i < 12; i++) saveEntry(user, id, addDays(today, -2 * i), { done: true })
  const tenth = addDays(today, -4)
  assert.equal(milestone(user, id, tenth), 10)
  assert.equal(milestone(user, id, today), 0)
  assert.equal(milestone(user, id, addDays(tenth, 1)), 0)
})
