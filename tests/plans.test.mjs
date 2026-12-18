import test from 'node:test'
import assert from 'node:assert/strict'
import { fresh, planRows, planKeys, boardRows, matchRow, allDays, icons, colors, statsFor } from '../model.ts'
import { mutate } from '../server/actions.mjs'
const day = '2026-12-18',
  now = new Date(day + 'T12:30:00').getTime()
const cmd = (data, key) => ({
  op: 'buildPlan',
  key,
  items: planRows(key, day).map((row) => ({
    icon: row.icon,
    existing: matchRow(data, key, row)?.id,
    days: row.days,
  })),
})

test('every plan works at registration and adds only missing activities to a live account', () => {
  const data = fresh('UI', day, true)
  const history = structuredClone(data.log)
  assert.equal(planKeys.length, 10)
  for (const key of planKeys) {
    const rows = planRows(key, day)
    const signup = fresh('UI', day, false, key)
    assert.deepEqual(rows, signup.activities)
    assert.equal(new Set(rows.map((x) => x.id)).size, rows.length)
    assert.equal(new Set(rows.map((x) => x.name)).size, rows.length)
    assert.ok(rows.every((a) => icons.includes(a.icon) && colors.includes(a.color)))
    mutate(data, cmd(data, key), now)
    assert.deepEqual(
      boardRows(data, key).map((a) => a.name),
      rows.map((a) => a.name),
    )
    const size = data.activities.length
    mutate(data, cmd(data, key), now)
    assert.equal(data.activities.length, size)
    assert.equal(new Set(data.activities.map((a) => a.id)).size, size)
    assert.equal(new Set(data.activities.map((a) => a.name)).size, size)
  }
  assert.deepEqual(data.log, history)
})
test('reused activities keep their schedules, running timers and notes, and are counted once', () => {
  const data = fresh('UI', day, true)
  const read = data.activities.find((a) => a.id === 'read')
  read.days = [1, 4]
  mutate(data, { op: 'start', id: 'read' }, now)
  const timer = structuredClone(data.timer)
  const before = JSON.stringify(data.log)
  const total = statsFor(data, {}, now).total(day)
  const request = cmd(data, 'reading')
  request.items = request.items.slice(1)
  request.items[1].days = [4, 1]
  mutate(data, request, now)
  assert.deepEqual(data.timer, timer)
  assert.deepEqual(read.days, [1, 4])
  assert.equal(boardRows(data, 'reading').length, 3)
  assert.deepEqual(boardRows(data, 'reading')[1].days, [1, 4])
  assert.equal(JSON.stringify(data.log), before)
  assert.equal(statsFor(data, {}, now).total(day), total)
  read.name = 'קריאת בוקר'
  mutate(data, cmd(data, 'reading'), now)
  assert.equal(boardRows(data, 'reading')[1].id, read.id)
  assert.equal(data.activities.filter((a) => a.name === 'קריאה').length, 0)
})
test('invalid or stale plans never partially apply', () => {
  const data = fresh('UI', day)
  const before = JSON.stringify(data)
  const base = cmd(data, 'morning')
  const invalid = [
    { ...base, key: '__proto__' },
    { ...base, key: 'empty' },
    { ...base, items: [] },
    { ...base, items: [base.items[0], base.items[0]] },
    { ...base, items: [null] },
    ...[
      { icon: 'unknown' },
      { days: [] },
      { days: [0, 0] },
      { days: [7] },
      { days: ['2'] },
      { existing: 'bogus' },
    ].map((p) => ({ ...base, items: [base.items[0], { ...base.items[1], ...p }] })),
  ]
  for (const payload of invalid) {
    assert.throws(() => mutate(data, payload, now))
    assert.equal(JSON.stringify(data), before)
  }
})
test('offline build and follow-up tick use stable distinct IDs, archived rows keep their records', () => {
  const data = fresh('UI', day, true)
  const water = data.activities.find((a) => a.id === 'water')
  water.archived = day
  const previous = data.log[day].water.reps
  const remote = structuredClone(data)
  const build = cmd(data, 'fitness')
  const nonce = crypto.randomUUID()
  mutate(data, build, now, nonce)
  mutate(remote, build, now, nonce)
  const rows = boardRows(data, 'fitness')
  assert.equal(rows.length, 5)
  assert.deepEqual(remote, data)
  const next = rows.find((a) => a.icon === 'water')
  assert.notEqual(next.id, 'water')
  const tick = { op: 'tick', day, id: next.id, reps: 2, done: false }
  for (const u of [data, remote]) mutate(u, tick, now + 100)
  assert.equal(remote.log[day][next.id].reps, 2)
  assert.equal(remote.log[day].water.reps, previous)
  assert.deepEqual(remote, data)
  assert.deepEqual(next.days, allDays)
})
