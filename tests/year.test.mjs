import test from 'node:test'
import assert from 'node:assert/strict'
import { fresh, saveEntry, statsFor } from '../model.ts'
import { yearEntry, yearFacts } from '../src/yearData.ts'

test('the numbers of a year count what happened, and only in that year', () => {
  const user = fresh('בדיקה', '2025-12-30')
  const [first, second] = user.activities
  for (const day of ['2025-12-30', '2025-12-31', '2026-03-02', '2026-03-03', '2026-03-04', '2026-03-05'])
    saveEntry(user, first.id, day, { done: true, ms: 30 * 60000 })
  saveEntry(user, second.id, '2026-03-03', { done: true, page: '11-30', book: 'ספר' })
  // Measured time alone makes a day active. Less than a minute does not.
  saveEntry(user, second.id, '2026-05-10', { ms: 5 * 60000 })
  saveEntry(user, second.id, '2026-06-10', { ms: 20000 })
  user.keeps = { '2026-03-03': 'יום טוב', '2026-04-01': 'בלי השלמה' }
  const stats = statsFor(user, {})
  const facts = yearFacts(user, stats, 2026, '2026-12-25')
  assert.equal(facts.days.length, 5)
  assert.equal(facts.lights.length, 5)
  assert.equal(facts.count, 5)
  assert.equal(facts.ms, 125 * 60000)
  assert.deepEqual([facts.companion.a.id, facts.companion.times], [first.id, 4])
  assert.deepEqual([facts.companion.first, facts.companion.last], ['2026-03-02', '2026-03-05'])
  assert.deepEqual(facts.fullest, { day: '2026-03-03', n: 2 })
  assert.deepEqual([facts.mostPages.n, facts.mostPages.day], [20, '2026-03-03'])
  assert.deepEqual([facts.run.n, facts.run.last], [4, '2026-03-05'])
  assert.deepEqual(
    facts.months.map((m) => [m.key, m.days]),
    [
      ['2026-03', 4],
      ['2026-04', 0],
      ['2026-05', 1],
    ],
  )
  assert.deepEqual(facts.keeps, [{ day: '2026-03-03', text: 'יום טוב' }])
  assert.equal(facts.began, undefined)
  user.prefs = { ...user.prefs, hideDailyTotal: true }
  const quiet = yearFacts(user, stats, 2026, '2026-12-25')
  assert.deepEqual([quiet.ms, quiet.split.length], [0, 0])
  // The card is there around the new year. In January it still tells the year that ended.
  assert.deepEqual(yearEntry(user, stats, '2026-12-14'), { year: 2026, season: false })
  assert.deepEqual(yearEntry(user, stats, '2026-12-15'), { year: 2026, season: true })
  assert.deepEqual(yearEntry(user, stats, '2027-01-31'), { year: 2026, season: true })
  assert.deepEqual(yearEntry(user, stats, '2027-02-01'), { year: 2026, season: false })
  assert.equal(yearEntry(user, stats, '2026-01-20'), undefined)
})
