import test from 'node:test'
import assert from 'node:assert/strict'
import { mutate } from '../server/actions.mjs'
import { addDays, fresh, blank, statsFor, displayProfile, defaultLayout, weeklyReview } from '../model.ts'
import {
  achievements,
  continuation,
  highlightFor,
  milestones,
  runFor,
  entryFact,
  pagesRead,
  weekFacts,
} from '../src/achievementData.ts'

test('Reading continuation extends the current range and respects bookmarks and other books', () => {
  const prior = { ...blank, book: 'ספר', page: '42–55' }
  assert.deepEqual(continuation(prior, prior, true), { start: 56, from: 42, book: 'ספר' })
  assert.deepEqual(continuation(prior, blank, false), { start: 56, from: 56, book: 'ספר' })
  assert.equal(continuation({ ...prior, page: '55' }, blank, true).from, 56)
  assert.equal(continuation(prior, { ...blank, book: 'ספר אחר' }, false), undefined)
  for (const page of ['9999999', '0', '8–5', 'פרק 1'])
    assert.equal(continuation({ ...prior, page }, blank, true), undefined)
})

test('Highlights respect gaps, board scope and latest completed day', () => {
  const days = ['2026-12-20', '2026-12-21', '2026-12-22']
  const user = fresh('אורח', days[2])
  const read = user.activities.find((a) => a.icon === 'read')
  const entry = { ...blank, done: true, page: '1-3' }
  user.log = Object.fromEntries(days.map((d) => [d, { [read.id]: entry }]))
  const stats = statsFor(user, {})
  assert.equal(highlightFor(user, stats, days).text, read.name + ' · 3 ימים ברצף')
  assert.equal(highlightFor({ ...user, activities: [] }, stats, days), undefined)
  delete user.log[days[1]]
  assert.equal(highlightFor(user, stats, days).text, read.name + ' · 6 עמודים')
})

test('A run is counted past the week on screen, survives the morning, and only grows into a record', () => {
  const today = '2026-12-20'
  const user = fresh('אורח', '2026-11-20')
  const a = user.activities[0]
  const done = (from, n) => {
    for (let i = 0; i < n; i++) user.log[addDays(from, i)] = { [a.id]: { ...blank, done: true } }
  }
  done('2026-12-01', 4)
  done('2026-12-08', 12)
  const run = runFor(user, a, today, today)
  assert.deepEqual([run.n, run.record], [12, true])
  assert.equal(highlightFor(user, statsFor(user, {}), [today], today), undefined)
  user.log[today] = { [a.id]: { ...blank, done: true } }
  assert.equal(
    highlightFor(user, statsFor(user, {}), [today], today).text,
    a.name + ' · 13 ימים ברצף · השיא שלי',
  )
  assert.equal(runFor(user, a, '2026-12-04', today).record, false)
  const story = milestones(user, a.id)
  assert.deepEqual([story.total, story.reached], [17, [{ n: 10, day: '2026-12-13' }]])
})

test('The weekly summary leads with everything that was fully done', () => {
  const user = fresh('אורח', '2026-12-01')
  const [walk, read] = user.activities
  for (const d of ['2026-12-20', '2026-12-21'])
    user.log[d] = {
      [walk.id]: { ...blank, done: true },
      ...(d > '2026-12-20' && { [read.id]: { ...blank, done: true } }),
    }
  user.log['2026-12-14'] = { [walk.id]: { ...blank, done: true } }
  const { wins } = weeklyReview(user, '2026-12-21', statsFor(user, {}))
  assert.deepEqual(
    wins.map((row) => row.a.id),
    [walk.id, read.id],
  )
})

test('Page counts require an explicit range, never a bookmark or personal text', () => {
  for (const value of ['42-55', '42 – 55', '42־55', '42—55']) assert.equal(pagesRead(value), 14)
  for (const value of ['55', '0-3', '9-4', '3/10', 'פרק 8', ' ']) assert.equal(pagesRead(value), 0)
  assert.equal(entryFact({ ...blank, page: '55' }), 'עמ׳ 55')
  assert.equal(entryFact({ ...blank, page: '42-55' }), '14 עמודים')
})

test('Daily totals include active time but only completed activities, with board scope and comparable weeks', () => {
  const today = '2026-12-21'
  const user = fresh('בדיקה', today)
  const [walk, read, other] = user.activities
  const done = { ...blank, done: true }
  user.log = {
    '2026-12-13': { [walk.id]: done },
    '2026-12-15': { [read.id]: done },
    '2026-12-20': { [read.id]: done, [walk.id]: done },
    [today]: {
      [read.id]: { ...done, page: '42-55', ms: 55000 },
      [walk.id]: { ...blank, ms: 5000, reps: 2 },
      [other.id]: done,
    },
    '2026-12-22': { [walk.id]: done },
  }
  user.timer = { id: walk.id, start: Date.now(), parts: {} }
  const scoped = { ...user, activities: [walk, read] }
  const stats = statsFor(user, { [today]: 10000 })
  const daily = achievements(scoped, stats, [today])
  assert.equal(daily.count, 1)
  assert.equal(daily.ms, 70000)
  assert.equal(daily.pages, 14)
  const week = weekFacts(scoped, stats, today, today)
  assert.equal(week.count, 3)
  assert.deepEqual(week.bars, [2, 1])
  assert.equal(week.prior.count, 1)
  assert.equal(week.record, true)
  assert.deepEqual(weekFacts(scoped, stats, '2027-01-02', today).days, week.days)
})

test('Clock layout and achievement switches stay in the phone profile and preserve measurements', () => {
  const user = fresh('בדיקה', '2026-12-21', true)
  user.prefs.separate = true
  user.screens = { phone: displayProfile(user), desktop: displayProfile(user) }
  const desktop = structuredClone(user.screens.desktop)
  const log = structuredClone(user.log)
  user.timer = { id: user.activities[1].id, start: Date.now(), parts: {} }
  const timer = structuredClone(user.timer)
  const change = (clockView) =>
    mutate(user, { op: 'layout', ...defaultLayout, screen: 'phone', tool: 'countdown', clockView })
  change('row')
  assert.equal(user.screens.phone.prefs.rowCountdown, true)
  assert.equal(user.screens.phone.prefs.watchCard, false)
  change('compact')
  assert.equal(user.screens.phone.prefs.rowCountdown, false)
  assert.equal(user.screens.phone.prefs.watchSize, 'compact')
  assert.throws(() => change('mistake'))
  for (const key of [
    'plainDay',
    'plainStats',
    'plainArt',
    'plainNotes',
    'plainChoices',
    'hideMoments',
    'plainFlow',
    'plainHub',
    'plainRing',
    'plainBooks',
    'plainCalendar',
    'plainColors',
    'eveningRecap',
  ]) {
    mutate(user, { op: 'pref', screen: 'phone', key, val: true })
    assert.equal(user.screens.phone.prefs[key], true)
  }
  for (const [val, quietMarks] of [
    [true, true],
    [true, false],
    [false, false],
  ]) {
    mutate(user, { op: 'pref', screen: 'phone', key: 'plainArt', val, quietMarks })
    assert.equal(user.screens.phone.prefs.plainArt, val)
    assert.equal(user.screens.phone.prefs.quietMarks, quietMarks)
  }
  assert.deepEqual(user.screens.desktop, desktop)
  assert.deepEqual(user.log, log)
  assert.deepEqual(user.timer, timer)
})
