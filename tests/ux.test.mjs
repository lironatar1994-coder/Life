import test from 'node:test'
import assert from 'node:assert/strict'
import { fresh } from '../model.ts'
import { mutate } from '../server/actions.mjs'
test('optional settings reject unknown values, presets preserve activity records', () => {
  const data = fresh('UI', '2026-12-18', true)
  const snapshot = JSON.stringify([data.activities, data.log])
  const pref = (key, val) => mutate(data, { op: 'pref', key, val }, Date.now())
  assert.throws(() => pref('density', 'wrong'))
  assert.throws(() => pref('favorites', ['timer', 'timer']))
  assert.throws(() => pref('__proto__', true))
  pref('favorites', ['timer', 'pending'])
  pref('palette', 'violet')
  mutate(data, { op: 'preset', key: 'minimal' }, Date.now())
  assert.equal(data.prefs.hideChart, true)
  assert.equal(data.layout.tool, 'none')
  assert.equal(data.prefs.palette, 'violet')
  assert.equal(JSON.stringify([data.activities, data.log]), snapshot)
})
