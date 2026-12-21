import { DatabaseSync } from 'node:sqlite'
import test from 'node:test'
import assert from 'node:assert/strict'
import { migrateAppearance } from '../server/app.mjs'
import { mutate } from '../server/actions.mjs'
import { displayOptions, todayTitle } from '../src/displayText.ts'
import { israelSun, sceneHour, skyAt, nextVisit } from '../src/sceneTime.ts'
import {
  appearanceVersion,
  defaultLook,
  fresh,
  horizonOn,
  sceneMotionOn,
  sceneModeFor,
  applyProfile,
  resetLook,
  displayProfile,
  currentDesign,
  looks,
  optionValues,
} from '../model.ts'

test('Existing profiles and saved display layouts adopt Horizon once, preserving the diary and user choices made afterwards', () => {
  const db = new DatabaseSync(':memory:')
  try {
    db.exec('CREATE TABLE users (id TEXT PRIMARY KEY, data TEXT, rev INTEGER, username TEXT)')
    const user = fresh('לירון', '2026-12-20', true)
    delete user.appearanceVersion
    user.prefs = {
      classicView: true,
      previousLook: true,
      horizon: false,
      showLandscape: true,
      scheme: 'dark',
      lighting: 'night',
      wallpaper: 'orbit',
      palette: 'violet',
      font: 'larger',
      typeface: 'frank',
      intensity: 0,
      density: 'compact',
      hideHello: true,
      hideDate: true,
      hideDayProgress: true,
      hideWeekStrip: true,
      ringStrip: true,
      sceneMotion: true,
      hideRowDetails: true,
      motion: 'reduce',
      separate: true,
      oneHand: true,
      runs: true,
      tones: true,
    }
    user.layout.hebrew = true
    user.timer = { id: 'read', start: 123456, parts: {} }
    user.features = { reminders: true, focus: true }
    user.screens = { phone: displayProfile(user), desktop: displayProfile(user) }
    user.screens.desktop.prefs.wallpaper = 'none'
    user.scenes = [{ name: 'שלי', view: displayProfile(user) }]
    user.originalDesign = currentDesign(user)
    user.priorScreens = { phone: currentDesign(user) }
    const add = db.prepare('INSERT INTO users VALUES(?,?,?,?)')
    const stored = JSON.parse(JSON.stringify(user))
    add.run('a', JSON.stringify(user), 12, 'test')
    const guest = fresh('אורח', '2026-12-20', true)
    delete guest.prefs
    delete guest.appearanceVersion
    add.run('b', JSON.stringify(guest), 0, null)
    const edited = fresh('custom', '2026-12-20')
    edited.prefs.palette = 'berry'
    add.run('c', JSON.stringify(edited), 7, 'new')
    migrateAppearance(db)
    const read = db.prepare('SELECT * FROM users WHERE id=?')
    const saved = read.get('a')
    const next = JSON.parse(saved.data)
    assert.equal(saved.rev, 13)
    assert.equal(saved.username, 'test')
    assert.equal(next.appearanceVersion, appearanceVersion)
    for (const key of [
      'name',
      'log',
      'activities',
      'timer',
      'tasks',
      'layout',
      'features',
      'autoDone',
      'selected',
    ])
      assert.deepEqual(next[key], stored[key])
    for (const p of [
      next.prefs,
      next.screens.phone.prefs,
      next.screens.desktop.prefs,
      next.scenes[0].view.prefs,
    ]) {
      assert.ok(horizonOn(p))
      assert.equal(p.wallpaper, 'sea')
      assert.equal(p.palette, 'marine')
      assert.equal(p.scheme, 'light')
      for (const key of [
        'font',
        'typeface',
        'showLandscape',
        'density',
        'lighting',
        'intensity',
        'hideHello',
        'hideDate',
        'hideDayProgress',
        'sceneMotion',
      ])
        assert.equal(p[key], undefined)
      assert.equal(p.oneHand, true)
      assert.equal(p.hideRowDetails, true)
    }
    assert.equal(next.prefs.motion, 'reduce')
    assert.equal(next.prefs.runs, true)
    assert.equal(next.scenes[0].name, 'שלי')
    assert.deepEqual(JSON.parse(read.get('b').data).prefs, defaultLook)
    assert.equal(read.get('c').rev, 7)
    assert.equal(JSON.parse(read.get('c').data).prefs.palette, 'berry')
    mutate(next, { op: 'look', screen: 'phone', key: 'garden' }, Date.now())
    mutate(next, { op: 'headline', screen: 'phone', key: 'custom', text: 'בקצב שלי' }, Date.now())
    db.prepare('UPDATE users SET data=? WHERE id=?').run(JSON.stringify(next), 'a')
    migrateAppearance(db)
    assert.equal(read.get('a').rev, 13)
    assert.deepEqual(JSON.parse(read.get('a').data), next)
    assert.equal(next.screens.phone.prefs.palette, 'rosewood')
    assert.equal(next.screens.phone.prefs.headlineText, 'בקצב שלי')
    assert.equal(next.screens.desktop.prefs.headlineText, undefined)
    assert.equal(next.screens.desktop.prefs.palette, 'marine')
    mutate(next, { op: 'style', key: 'original', screen: 'phone' }, Date.now())
    assert.equal(next.screens.phone.prefs.palette, 'rosewood')
  } finally {
    db.close()
  }
})
test('Color presets and Hebrew text settings are validated, independent and resettable', () => {
  const data = fresh('A', '2026-12-20')
  const apply = (body) => mutate(data, body, Date.now())
  apply({ op: 'pref', key: 'typeface', val: 'frank' })
  apply({ op: 'headline', key: 'custom', text: 'היום שלי' })
  for (const [key, look] of Object.entries(looks)) {
    apply({ op: 'look', key })
    assert.equal(data.prefs.typeface, 'frank')
    assert.equal(data.prefs.headlineText, 'היום שלי')
    assert.ok(optionValues.palette.includes(look.palette))
    assert.equal(data.prefs.palette, look.palette)
    assert.equal(data.prefs.wallpaper, look.wallpaper)
  }
  assert.throws(() => apply({ op: 'look', key: '__proto__' }))
  assert.throws(() => apply({ op: 'pref', key: 'typeface', val: 'bad' }))
  for (const text of [' ', 'א'.repeat(33), 'a\nb'])
    assert.throws(() => apply({ op: 'headline', key: 'custom', text }))
  apply({ op: 'look', key: 'reset' })
  assert.deepEqual(data.prefs, defaultLook)
})

test('Horizon artwork honors the same pause across all looks without changing other display choices', () => {
  const data = fresh('לירון', '2026-12-20', true)
  assert.equal(sceneMotionOn(data.prefs), true)
  assert.equal(sceneMotionOn({ classicView: true }), false)
  mutate(data, { op: 'pref', key: 'sceneMotion', val: false })
  for (const key of Object.keys(looks)) {
    mutate(data, { op: 'look', key })
    assert.equal(sceneMotionOn(data.prefs), false)
    assert.ok(!data.prefs.liveWaves)
  }
})
test('Shared display options and headings agree for personal, custom, private and completed days', () => {
  for (const [key, labels] of Object.entries(displayOptions)) {
    assert.equal(labels.length, optionValues[key].length)
    assert.ok(labels.every(Boolean))
  }
  const date = new Date(2026, 11, 20)
  const title = (prefs, done = true, username = 'liron') =>
    todayTitle({ name: 'לירון שם', username, prefs }, date, done)
  assert.equal(title({}), 'סיימת להיום')
  assert.match(title({ hideDayProgress: true }), /, לירון$/)
  assert.doesNotMatch(title({}, false, null), /לירון/)
  assert.equal(title({ headline: 'weekday' }), 'יום ראשון')
  assert.equal(title({ headline: 'custom', headlineText: 'הדרך שלי' }), 'הדרך שלי')
  assert.equal(title({ hideHello: true }), 'היום')
  assert.equal(title({ showGreeting: false }), 'היום')
})

test('Scene modes respect paused accounts, separate layouts, reset and validation', () => {
  const data = fresh('לירון', '2026-12-20', true)
  assert.equal(sceneModeFor(data.prefs), 'live')
  assert.equal(sceneModeFor({ ...data.prefs, sceneMotion: false }), 'quiet')
  const pref = (key, val) => mutate(data, { op: 'pref', key, val, screen: 'phone' })
  assert.throws(() => pref('sceneMode', 'other'))
  pref('separate', true)
  pref('sceneMode', 'dynamic')
  const mode = () => sceneModeFor(data.screens.phone.prefs)
  assert.equal(mode(), 'dynamic')
  pref('sceneMotion', false)
  assert.equal(mode(), 'quiet')
  pref('sceneMotion', true)
  assert.equal(mode(), 'dynamic')
  assert.equal(sceneModeFor(resetLook(data.screens.phone.prefs)), 'live')
  pref('sceneMode', 'quiet')
  assert.equal(mode(), 'quiet')
  assert.equal(sceneModeFor(applyProfile(data, data.screens.desktop).prefs), 'live')
})

test('Local sky is continuous around midnight, clears morning mist and brings back stars gradually', () => {
  for (const dark of [false, true]) {
    assert.deepEqual(skyAt(0, dark), skyAt(24, dark))
    assert.ok(skyAt(6.5, dark).mist > skyAt(11, dark).mist)
    assert.ok(skyAt(18.25, dark).stars < skyAt(19, dark).stars)
    assert.ok(skyAt(19, dark).stars < skyAt(21, dark).stars)
    assert.ok(skyAt(9, dark).x < skyAt(16, dark).x)
    assert.ok(Math.abs(skyAt(23.999, dark).x - skyAt(0, dark).x) < 0.001)
  }
})
test('Israel twilight follows the season, with the same solar instant across DST changes', () => {
  const phase = (iso) => sceneHour(new Date(iso), 'Asia/Jerusalem')
  const stars = (iso) => skyAt(phase(iso), false).stars
  const winter = israelSun(new Date('2026-12-20'))
  const summer = israelSun(new Date('2026-06-21'))
  assert.ok(Math.abs(winter.sunset + 2 - 16.67) < 0.08)
  assert.ok(Math.abs(summer.sunset + 3 - 19.83) < 0.08)
  assert.equal(stars('2026-12-20T18:00:00+02:00'), 1)
  assert.equal(stars('2026-12-20T05:30:00+02:00'), 1)
  assert.equal(stars('2026-06-21T18:00:00+03:00'), 0)
  assert.ok(stars('2026-12-20T17:15:00+02:00') > stars('2026-12-20T16:45:00+02:00'))
  assert.ok(stars('2026-06-21T20:05:00+03:00') < stars('2026-06-21T21:00:00+03:00'))
  assert.equal(phase('2026-03-27T02:00:00+02:00'), phase('2026-03-27T03:00:00+03:00'))
  const local = new Date(2026, 11, 20, 14, 30)
  assert.equal(sceneHour(local, 'Europe/London'), 14.5)
  for (const year of [2026, 2028]) {
    for (let h = 0; h < 366 * 24; h++) {
      const hour = sceneHour(new Date(Date.UTC(year, 0, 1, h)), 'Asia/Jerusalem')
      assert.ok(hour >= 0 && hour < 24)
    }
  }
})
test('Rare visitors have cooldowns and alternate at the coast', () => {
  const now = Date.now()
  const dolphin = nextVisit('sea', null, now, 0.19)
  assert.equal(dolphin.guest, 'dolphin')
  assert.equal(nextVisit('sea', dolphin.record, now + 60000, 0.72), null)
  assert.equal(nextVisit('sea', dolphin.record, now + 86400000, 0.2).guest, 'gull')
  const balloon = nextVisit('peaks', null, now, 0.5)
  assert.equal(nextVisit('peaks', balloon.record, now + 86400000, 0.5), null)
  assert.equal(nextVisit('peaks', balloon.record, now + 172800000, 0.5).guest, 'balloon')
})
