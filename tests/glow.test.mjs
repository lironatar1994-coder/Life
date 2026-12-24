import test from 'node:test'
import assert from 'node:assert/strict'
import { mutate } from '../server/actions.mjs'
import { fresh, keyOf, addDays, statsFor, glowOn, saveEntry } from '../model.ts'
import { agoText, pickMemory } from '../src/memory.ts'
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

test('one small thing for tomorrow is chosen, replaced and leaves nothing behind', () => {
  const user = fresh('בדיקה', today)
  const next = addDays(today, 1)
  const focus = (props) => mutate(user, { op: 'focus', day: next, id: '', ...props }, noon)
  const before = user.activities.length
  focus({ id: user.activities[0].id })
  assert.equal(user.focus[next], user.activities[0].id)
  focus({ text: 'להתקשר לסבתא' })
  const wish = user.activities.at(-1)
  assert.deepEqual([wish.name, wish.once, user.focus[next]], ['להתקשר לסבתא', next, wish.id])
  // Another choice removes the one-day activity, but never one with something recorded.
  focus({ id: user.activities[1].id })
  assert.equal(user.activities.length, before)
  focus({ text: 'לשתול בזיליקום' })
  const kept = user.activities.at(-1)
  mutate(user, { op: 'tick', id: kept.id, day: today, done: true }, noon)
  focus({})
  assert.ok(user.activities.includes(kept))
  assert.deepEqual(user.focus, {})
  // A name that already exists is chosen, not duplicated.
  focus({ text: user.activities[0].name })
  assert.equal(user.focus[next], user.activities[0].id)
  for (const day of [addDays(today, -1), addDays(today, 9), 'x'])
    assert.throws(() => mutate(user, { op: 'focus', day, id: '' }, noon))
  assert.throws(() => focus({ id: 'missing' }))
})

test('a returning moment comes only from a good day and stays the same all day', () => {
  const user = fresh('בדיקה', addDays(today, -60))
  const { id } = user.activities[0]
  const pick = (hidden = []) => pickMemory(user, statsFor(user, {}), today, hidden)
  assert.equal(pick(), undefined)
  user.keeps = { [addDays(today, -30)]: 'ים עם אבא', [addDays(today, -2)]: 'מוקדם מדי' }
  // Nothing was completed that day, so it does not come back.
  assert.equal(pick(), undefined)
  saveEntry(user, id, addDays(today, -30), { done: true })
  assert.equal(pick().text, 'ים עם אבא')
  user.ratings = { [addDays(today, -30)]: { mood: 2, energy: 3 } }
  assert.equal(pick(), undefined)
  user.ratings = {}
  assert.equal(pick(['k' + addDays(today, -30)]), undefined)
  saveEntry(user, id, addDays(today, -14), { done: true, note: 'הליכה ארוכה בגשם' })
  assert.equal(pick(['k' + addDays(today, -30)]).text, 'הליכה ארוכה בגשם')
  assert.deepEqual(
    [-7, -14, -30, -60, -90, -365].map((n) => agoText(addDays(today, n), today)),
    ['לפני שבוע', 'לפני שבועיים', 'לפני חודש', 'לפני חודשיים', 'לפני 3 חודשים', 'לפני שנה'],
  )
})
