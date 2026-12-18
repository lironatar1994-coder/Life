import test from 'node:test'
import assert from 'node:assert/strict'
import { fresh, streakAt, statsFor, weekScore, remaining, saveEntry } from '../model.ts'
import { mutate } from '../server/actions.mjs'
const day = '2026-12-18',
  now = new Date(day + 'T15:00').getTime()
test('rest and focus skip days without erasing work, support entire weeks', () => {
  const u = fresh('Test', '2026-12-01'),
    a = u.activities[1],
    id = a.id
  const rest = { op: 'rest', id, from: '2026-12-16', to: day }
  assert.throws(() => mutate(u, rest, now))
  u.features = { vacation: true }
  saveEntry(u, id, '2026-12-15', { done: true })
  mutate(u, rest, now)
  assert.equal(streakAt(u, a, day, day), 1)
  assert.equal(statsFor(u, {}).progress(day).count, 5)
  assert.equal(remaining(u, day).length, 5)
  saveEntry(u, id, day, { done: true })
  assert.equal(streakAt(u, a, day, day), 2)
  u.features.weekly = true
  a.weeklyTargets = { '2026-12-06': 5 }
  assert.equal(weekScore(u, a, day).target, 5)
  mutate(u, { ...rest, from: '2026-12-06', to: '2026-12-12' }, now)
  assert.equal(weekScore(u, a, '2026-12-12').expected, 0)
  assert.equal(u.log[day][id].done, true)
})
