import test from 'node:test'
import assert from 'node:assert/strict'
import { once } from 'node:events'
import { createApp } from '../server/app.mjs'
import { mutate } from '../server/actions.mjs'
import {
  weeklyReview,
  weekScore,
  streakAt,
  allDays,
  clock,
  due,
  fresh,
  keyOf,
  partsAt,
  range,
  shift,
  statsFor,
  sum,
} from '../model.ts'

const time = new Date(2026, 11, 18, 23, 59, 50).getTime()
const today = keyOf(new Date(time))
const tomorrow = '2026-12-19'
const apply = (u, op, sec, props = {}) => mutate(u, { op, ...props }, time + sec * 1000)
test('week in progress compares matched weekdays only, including declines and improvements', () => {
  const u = fresh('test', '2026-12-01')
  for (const day of ['2026-12-06', '2026-12-12', '2026-12-13', '2026-12-14']) {
    const id = day < '2026-12-13' ? 'weight' : 'read'
    apply(u, 'entry', 0, { id, day, done: true, ms: 1000, book: '', page: '', note: '' })
  }
  const review = weeklyReview(u, '2026-12-14', statsFor(u, {}))
  assert.equal(review.wins[0].a.id, 'read')
  assert.equal(review.gaps[0].a.id, 'weight')
  assert.equal(review.previousMs, 1000)
  assert.equal(review.ms, 2000)
})
test('ratings are opt-in and removable without changing activity logs', () => {
  const u = fresh('test', today)
  const rating = { day: today, mood: 4, energy: 2 }
  assert.throws(() => apply(u, 'rating', 0, rating))
  apply(u, 'feature', 0, { key: 'mood', enabled: true })
  apply(u, 'rating', 0, rating)
  assert.equal(u.ratings[today].energy, 2)
  assert.throws(() => apply(u, 'rating', 0, { ...rating, mood: 6 }))
  assert.throws(() => apply(u, 'rating', 0, { ...rating, day: tomorrow }))
  apply(u, 'rating', 0, { day: today, remove: true })
  assert.deepEqual(u.ratings, {})
  assert.deepEqual(u.log, {})
})
test('weekly targets skip rest days and cap credit', () => {
  const u = fresh('test', '2026-12-01')
  const a = u.activities[4]
  apply(u, 'feature', 0, { key: 'weekly', enabled: true })
  const targets = u.activities.map((x) => ({ id: x.id, target: x === a ? 2 : 0 }))
  apply(u, 'weekly', 0, { targets })
  assert.equal(statsFor(u, {}).progress(today).count, 5)
  for (const day of ['2026-12-13', '2026-12-16', today]) apply(u, 'tick', 0, { id: a.id, day, done: true })
  assert.deepEqual(weekScore(u, a, today), { done: 3, expected: 2, credit: 2, target: 2 })
  assert.equal(weekScore(u, a, '2026-12-12').target, 0)
  apply(u, 'feature', 0, { key: 'weekly', enabled: false })
  assert.equal(weekScore(u, a, today).expected, 6)
})
test('ordering is opt-in and rejects duplicate or foreign ids', () => {
  const u = fresh('test', today)
  const ids = u.activities.map((x) => x.id)
  assert.throws(() => apply(u, 'order', 0, { ids }))
  apply(u, 'feature', 0, { key: 'order', enabled: true })
  assert.throws(() => apply(u, 'order', 0, { ids: ids.map(() => ids[0]) }))
  assert.throws(() => apply(u, 'order', 0, { ids: ['extra', ...ids.slice(1)] }))
  apply(u, 'order', 0, { ids: ids.reverse() })
  assert.equal(u.activities[0].id, ids[0])
})
test('New accounts have neutral defaults and optional templates', () => {
  const demo = fresh('demo', today, true)
  const general = fresh('name', today)
  assert.deepEqual(
    general.activities.map((a) => a.name),
    demo.activities.map((a) => a.name),
  )
  assert.ok(!JSON.stringify(demo).includes('תורה'))
  assert.equal(general.layout.hebrew, false)
  assert.equal(fresh('name', today, false, 'empty').activities.length, 0)
  assert.equal(fresh('name', today, false, 'prayer').activities[3].name, 'לימוד תורה')
})
test('Streak skips rest days, leaves today open, and breaks on a miss', () => {
  const u = fresh('test', today)
  const a = u.activities[0]
  a.since = '2026-12-01'
  a.days = [0, 2, 4, 5]
  const mark = (day, done = true) => apply(u, 'tick', 0, { id: a.id, day, done })
  mark('2026-12-13')
  mark('2026-12-15')
  mark('2026-12-17')
  assert.equal(streakAt(u, a, today, today), 3)
  mark(today)
  assert.equal(streakAt(u, a, today, today), 4)
  mark('2026-12-15', false)
  assert.equal(streakAt(u, a, today, today), 2)
})
test('Legacy account retains history, supports count units, and rejects invalid combinations', () => {
  const u = fresh('test', today, false, 'prayer')
  delete u.layout
  for (const a of u.activities) delete a.tracking
  apply(u, 'start', 0, { id: 'study' })
  apply(u, 'stop', 2)
  apply(u, 'clock', 3, { key: 'countdown' })
  apply(u, 'hebrew', 3, { val: true })
  assert.deepEqual([u.layout.tool, u.layout.hebrew], ['countdown', true])
  assert.equal(u.log[today].study.ms, 2000)
  assert.throws(() => apply(u, 'clock', 3, { key: 'bad' }))
  apply(u, 'activity', 4, {
    name: 'צעדים',
    icon: 'walk',
    color: 'blue',
    tracking: 'count',
    unit: 'צעדים',
    goal: 6000,
    days: allDays,
    monthly: null,
  })
  const id = u.activities.at(-1).id
  assert.throws(() => apply(u, 'start', 5, { id }))
  apply(u, 'tick', 6, { id, day: today, reps: 6000, done: false })
  assert.equal(u.log[today][id].done, true)
  assert.throws(() => apply(u, 'tick', 7, { id, day: today, reps: -1, done: true }))
  assert.equal(u.activities[3].name, 'לימוד תורה')
})
test('Hebrew week starts on Sunday, month navigation respects boundaries', () => {
  assert.equal(range(today, 'week')[0], '2026-12-13')
  assert.equal(range('2028-02-28', 'month').length, 29)
  assert.equal(shift('2028-01-31', 'month', 1), '2028-02-01')
  assert.equal(shift('2027-01-31', 'month', -1), '2026-12-01')
})
test('Timers accumulate and split across midnight. Pauses, discarded runs and notes do not inflate totals', () => {
  const u = fresh('user', today, false, 'prayer')
  apply(u, 'start', 0, { id: 'study' })
  apply(u, 'pause', 4)
  assert.equal(sum(Object.values(partsAt(u.timer, time + 30000))), 4000)
  apply(u, 'resume', 7)
  const live = statsFor(u, partsAt(u.timer, time + 12000))
  assert.equal(live.total(today), 7000)
  assert.equal(live.total(tomorrow), 2000)
  apply(u, 'stop', 12)
  assert.equal(u.log[today].study.done, true)
  apply(u, 'start', 15, { id: 'study' })
  apply(u, 'start', 20, { id: 'dawn', replace: true })
  apply(u, 'stop', 142)
  apply(u, 'start', 143, { id: 'dawn' })
  apply(u, 'discard', 150)
  const stats = statsFor(u, {})
  assert.equal(stats.time('study', tomorrow), 7000)
  assert.equal(stats.time('dawn', tomorrow), 122000)
  assert.equal(clock(stats.total(tomorrow)), '00:02:09')
  assert.equal(stats.progress(tomorrow).done, 2)
  const entry = { id: 'study', day: today, done: false, book: 'רמב״ם', page: 'י״ד', note: 'לימוד' }
  apply(u, 'entry', 152, entry)
  apply(u, 'tick', 153, { id: 'study', day: today, done: true })
  assert.equal(u.log[today].study.page, 'י״ד')
  assert.equal(u.log[today].study.ms, 7000)
  assert.throws(() => apply(u, 'tick', 153, { ...entry, day: '2026-12-20' }))
  assert.throws(() => apply(u, 'entry', 153, { ...entry, ms: -1 }))
})
test('Settings, custom schedules and archived activities preserve history', () => {
  const u = fresh('user', today)
  apply(u, 'profile', 0, { name: 'לירון', autoDone: false })
  apply(u, 'start', 0, { id: 'weight' })
  assert.throws(() => apply(u, 'archive', 1, { id: 'weight' }))
  apply(u, 'stop', 8)
  apply(u, 'archive', 9, { id: 'weight' })
  assert.equal(u.log[today].weight.done, false)
  assert.equal(statsFor(u, {}).total(today), 8000)
  apply(u, 'activity', 10, { name: 'חזרה', icon: 'pen', color: 'plum', days: [0, 2], monthly: null })
  assert.equal(due(u.activities.at(-1), '2026-12-21'), false)
  assert.equal(due(u.activities.at(-1), '2026-12-22'), true)
  apply(u, 'activity', 11, { name: 'סיכום', icon: 'target', color: 'orange', days: allDays, monthly: 31 })
  assert.equal(due(u.activities.at(-1), '2027-02-28'), true)
  assert.equal(due(u.activities.at(-1), '2027-03-28'), false)
})
test('Private accounts, password change, session isolation and conflicting edits', async (t) => {
  const server = createApp(':memory:')
  server.listen(0, '127.0.0.1')
  await once(server, 'listening')
  t.after(() => server.close())
  const origin = 'http://127.0.0.1:' + server.address().port
  function session() {
    let cookie = ''
    return async (path, body, status = 200, from = origin) => {
      const response = await fetch(origin + '/api/' + path, {
        headers: { cookie, 'content-type': 'application/json', origin: from },
        method: body ? 'POST' : 'GET',
        body: body ? JSON.stringify(body) : undefined,
      })
      if (response.headers.has('set-cookie')) cookie = response.headers.get('set-cookie').split(';')[0]
      assert.equal(response.status, status, path)
      return (await response.json()).user
    }
  }
  const one = session(),
    two = session(),
    three = session()
  const creds = { name: 'לירון', password: 'test-password-only' }
  const a = await one('demo', {})
  const b = await two('demo', {})
  assert.notEqual(a.uid, b.uid)
  const u = await one('register', creds)
  assert.deepEqual(u.log, {})
  assert.equal(u.password, undefined)
  await two('register', creds, 409)
  await two('login', { ...creds, password: 'incorrect-password' }, 401)
  await three('login', creds)
  const action = { uid: u.uid, revision: 0, op: 'tick', id: 'dawn', day: keyOf(new Date()), done: true }
  await two('action', action, 409)
  await one('action', action, 403, 'https://example.org')
  const replay = { nonce: crypto.randomUUID(), at: Date.now() }
  const next = await one('action', { ...action, replay })
  const duplicate = await one('action', { ...action, replay })
  assert.equal(duplicate.revision, next.revision)
  await one('action', { ...action, revision: 1, replay: { ...replay, at: Date.now() + 120000 } }, 400)
  assert.equal(next.log[action.day].dawn.done, true)
  await three('action', action, 409)
  await one('password', { uid: u.uid, revision: 1, current: creds.password, password: 'changed-password' })
  assert.equal(await three('state'), null)
  await one('logout', {})
  await one('action', action, 401)
  await one('login', creds, 401)
  const saved = await one('login', { ...creds, password: 'changed-password' })
  assert.equal(saved.log[action.day].dawn.done, true)
})
test('workout repetitions combine manual and timed sessions and permit corrections', () => {
  const u = fresh('test', today)
  const a = u.activities.find((x) => x.id === 'weight')
  apply(u, 'activity', 0, { ...a, goal: 2 })
  apply(u, 'tick', 1, { id: a.id, day: today, reps: 1, done: false })
  assert.equal(u.log[today].weight.done, false)
  apply(u, 'start', 2, { id: a.id })
  apply(u, 'stop', 5)
  assert.equal(u.log[today].weight.reps, 2)
  assert.equal(u.log[today].weight.done, true)
  apply(u, 'entry', 6, { id: a.id, day: today, reps: 1, done: false, note: '', book: '', page: '' })
  assert.equal(u.log[today].weight.ms, 3000)
  assert.equal(u.log[today].weight.done, false)
})
