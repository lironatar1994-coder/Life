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

test('an activity that began as a small wish is never deleted once anything happened to it', () => {
  const next = addDays(today, 1)
  const make = () => {
    const user = fresh('בדיקה', today)
    mutate(user, { op: 'focus', day: next, id: '', text: 'ספרדית' }, noon)
    return { user, wish: user.activities.at(-1) }
  }
  const choose = (user) => mutate(user, { op: 'focus', day: next, id: user.activities[0].id }, noon)
  const has = (user, wish) => user.activities.some((a) => a.id === wish.id)
  const plain = make()
  choose(plain.user)
  assert.equal(has(plain.user, plain.wish), false)
  const { icon, color, name, id } = make().wish
  const touches = {
    edited: (u, w) =>
      mutate(u, { op: 'activity', id: w.id, name, icon, color, days: [0, 1, 2, 3, 4, 5, 6], monthly: null, tracking: 'check', once: false }, noon), // prettier-ignore
    archived: (u, w) => (w.archived = today),
    reminder: (u, w) => (w.reminder = '08:00'),
    rest: (u, w) => (u.rests = [{ key: 'r', id: w.id, from: today, to: next }]),
    board: (u, w) => (u.boards = { general: { extra: w.id } }),
    shortcut: (u, w) => (u.shortcuts = [{ id: w.id, action: 'toggle' }]),
    timer: (u, w) => (u.timer = { id: w.id, start: noon, parts: {} }),
    note: (u, w) => saveEntry(u, w.id, today, { note: 'רעיון' }),
  }
  for (const [what, touch] of Object.entries(touches)) {
    const { user, wish } = make()
    touch(user, wish)
    choose(user)
    assert.equal(has(user, wish), true, what)
  }
  assert.ok(id)
})

test('the same small wish again moves to its new day with what it recorded', () => {
  const user = fresh('בדיקה', addDays(today, -9))
  const wishFor = (day, at) => mutate(user, { op: 'focus', day, id: '', text: 'להתקשר לסבתא' }, at)
  const first = addDays(today, -3)
  wishFor(first, noon - 4 * 86400000)
  const wish = user.activities.at(-1)
  mutate(user, { op: 'tick', id: wish.id, day: first, done: true }, noon - 3 * 86400000)
  const next = addDays(today, 1)
  wishFor(next, noon)
  assert.equal(user.activities.filter((a) => a.name === 'להתקשר לסבתא').length, 1)
  assert.deepEqual([user.focus[next], wish.once, user.log[first][wish.id].done], [wish.id, next, true])
  // Changing the mind puts it back where it was done, so it does not wait tomorrow without a star.
  mutate(user, { op: 'focus', day: next, id: user.activities[0].id }, noon)
  assert.equal(wish.once, first)
  // A regular activity that is not planned tomorrow gets a one-day place of its own.
  user.activities[1].days = [(new Date(next + 'T12:00').getDay() + 1) % 7]
  mutate(user, { op: 'focus', day: next, id: '', text: user.activities[1].name }, noon)
  assert.equal(user.activities.find((a) => a.id === user.focus[next]).once, next)
})

test('tiles or lines is a choice of the screen and never touches the diary', () => {
  const user = fresh('בדיקה', today)
  mutate(user, { op: 'tick', id: user.activities[0].id, day: today, done: true }, noon)
  const log = structuredClone(user.log)
  mutate(user, { op: 'pref', key: 'plainTiles', val: true }, noon)
  assert.equal(user.prefs.plainTiles, true)
  assert.equal(glowOn(user.prefs), true)
  assert.deepEqual(user.log, log)
})
