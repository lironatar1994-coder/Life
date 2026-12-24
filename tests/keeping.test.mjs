import test from 'node:test'
import assert from 'node:assert/strict'
import { settle } from '../src/keeping.ts'
import { fresh, addDays, saveEntry, statsFor } from '../model.ts'
import { fullDay } from '../src/proud.ts'

const field = (base, text, opened = base) => ({ base, opened, text })

test('an open form never writes an old note over a newer one', () => {
  // Untouched: whatever is saved now stays, also when it was removed elsewhere.
  assert.equal(settle(field('ישן', 'ישן'), 'חדש', true), 'חדש')
  assert.equal(settle(field('ישן', 'ישן'), '', true), '')
  // A suggestion for a new day is saved, but not over something written since.
  assert.equal(settle(field('', 'הספר שלי', 'הספר שלי'), ''), 'הספר שלי')
  assert.equal(settle(field('', 'הספר שלי', 'הספר שלי'), 'ספר אחר'), 'ספר אחר')
  // Only this form changed it.
  assert.equal(settle(field('ישן', 'ישן ועוד'), 'ישן', true), 'ישן ועוד')
  assert.equal(settle(field('ישן', ''), 'ישן', true), '')
})

test('two versions of a note are both kept', () => {
  assert.equal(settle(field('ישן', 'ישן ועוד'), 'ישן\nמהיומן', true), 'ישן ועוד\nמהיומן')
  assert.equal(settle(field('א', 'מהרשימה'), 'מהצד', true), 'מהצד\nמהרשימה')
  assert.equal(settle(field('', 'חדש'), 'חדש ועוד', true), 'חדש ועוד')
})

test('a full day means the same everywhere', () => {
  const today = '2026-12-25',
    before = addDays(today, -1)
  const user = fresh('בדיקה', before)
  const [first, second] = user.activities.splice(0, 2)
  user.activities = [first, second]
  const full = (day) => fullDay(user, statsFor(user, {}), day, today)
  saveEntry(user, first.id, before, { done: true })
  assert.equal(full(before), false)
  // Archiving today does not turn an unfinished yesterday into a full one.
  second.archived = today
  assert.equal(full(before), false)
  assert.equal(full(today), false)
  saveEntry(user, first.id, today, { done: true })
  assert.equal(full(today), true)
  // Marks from before the activity existed have no plan to complete.
  saveEntry(user, first.id, addDays(before, -3), { done: true })
  assert.equal(full(addDays(before, -3)), false)
})
