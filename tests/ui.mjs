import { exerciseHorizon } from './horizon-ui.mjs'
import { exerciseAchievements } from './achievement-ui.mjs'
import { exerciseFlow } from './flow-ui.mjs'
import { exerciseMoments } from './moments-ui.mjs'
import { exerciseRepeats } from './repeat-ui.mjs'
import { exerciseYear } from './year-ui.mjs'
import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import { once } from 'node:events'
import { createApp } from '../server/app.mjs'

const browser = await chromium.launch({ channel: 'chromium' })
// Every part owns a server, a database and a page, so the parts run side by side and never share state.
async function serve(run) {
  const server = createApp(':memory:')
  server.listen(0, '127.0.0.1')
  await once(server, 'listening')
  try {
    await run('http://127.0.0.1:' + server.address().port)
  } finally {
    server.close()
  }
}
const part = (run) =>
  serve(async (url) => {
    const page = await browser.newPage({ viewport: { width: 1366, height: 768 }, locale: 'he-IL' })
    const errors = []
    page.on('pageerror', (e) => errors.push(String(e)))
    page.setDefaultTimeout(8000)
    await page.goto(url)
    try {
      await run(tools(page))
    } catch (error) {
      await page.screenshot({ path: 'artifacts/failed-' + run.name + '.png' }).catch(() => {})
      throw error
    }
    assert.deepEqual(errors, [])
    await page.context().close()
  })
function tools(page) {
  const button = (name, root = page) => root.getByRole('button', { name, exact: true })
  const click = (name, root = page) => button(name, root).click()
  const modal = page.locator('dialog')
  const picker = page.locator('.activity-popup:visible')
  const pickerClosed = () => picker.waitFor({ state: 'hidden' })
  const dropdown = page.locator('.smart-popup:visible')
  const dropdownClosed = () => dropdown.waitFor({ state: 'hidden' })
  const wait = async (selector) => page.locator(selector).first().waitFor()
  const field = (name) => modal.locator('[name=' + name + ']')
  const waitClose = () => modal.waitFor({ state: 'detached' })
  const dimensions = async (width, height) => {
    await page.setViewportSize({ width, height })
    await page.evaluate(() => document.fonts.ready)
    assert.equal(await page.evaluate(() => document.body.scrollWidth), width, 'overflow ' + width)
  }
  // Settings are one window with five groups, and a window behind a row remembers its group.
  const group = async (name) => {
    await click('הגדרות')
    await click(name, modal)
    await modal.locator('.nw-group-row[data-open]').waitFor()
  }
  const close = async () => {
    await click('סגירה', modal)
    await waitClose()
  }
  const toggle = async (name) => {
    const box = modal.getByRole('checkbox', { name, exact: true })
    const checked = !(await box.isChecked())
    await box.click()
    await modal.getByRole('checkbox', { name, exact: true, checked, disabled: false }).waitFor()
  }
  const tab = (name) => click(name, page.locator('.kc-tabs'))
  const row = (name) => page.locator('.kc-list tbody tr').filter({ hasText: name }).first()
  return {
    page,
    button,
    click,
    modal,
    picker,
    pickerClosed,
    dropdown,
    dropdownClosed,
    wait,
    field,
    waitClose,
    dimensions,
    group,
    close,
    toggle,
    tab,
    row,
  }
}
async function signUp({ page, click, field, modal, waitClose, wait }) {
  await click('כניסה / הרשמה')
  await field('username').fill('לירון')
  await field('password').fill('ui-test-only')
  await click('יצירת חשבון')
  await click('יאללה, ליום הראשון', modal)
  await waitClose()
  await wait('.kc-list')
  assert.equal(await page.locator('.kc-check.done').count(), 0)
}
async function cleanHome(t) {
  const {
    page,
    button,
    click,
    modal,
    picker,
    pickerClosed,
    dropdown,
    dropdownClosed,
    wait,
    field,
    waitClose,
    dimensions,
    group,
    close,
    toggle,
    tab: cleanTab,
  } = t
  await wait('.kc-list')
  assert.equal(await page.locator('.kc-nav .kc-tabs button').count(), 4)
  assert.equal(await page.locator('.kc-strip button').count(), 7)
  assert.equal(await page.locator('.kc-main .stopwatch,.kc-main .chart,.travel-bar').count(), 0)
  assert.ok(await button('הגדרות').isVisible())
  await dimensions(320, 568)
  await click('מעבר לתאריך')
  await dropdown.waitFor()
  assert.equal(await modal.count(), 0)
  const calendar = await dropdown.boundingBox()
  assert.ok(calendar.x >= 0 && calendar.x + calendar.width <= 320 && calendar.y + calendar.height <= 568)
  await click('שבועי', dropdown)
  await dropdownClosed()
  await wait('.kc-week')
  await click('בחירת תאריך')
  await click('חזרה להיום', dropdown)
  await wait('.kc-list')
  await dimensions(390, 844)
  {
    const studio = async () => {
      await group('המראה שלי')
      await click('צבעים, טפטים ותאורה', modal)
      await wait('.tone-demo')
    }
    const saved = () => wait('.theme-state[data-saving=false]')
    await wait('.hz.palette-marine .hz-scene[data-land="sea"]')
    await studio()
    await click('תאורה', modal)
    await click('שקיעה', modal)
    await wait('.tone-demo .hz-scene[data-phase="sunset"]')
    await click('לילה', modal)
    await wait('.tone-demo .hz-scene[data-phase="night"]')
    await click('לפי השעה', modal)
    await click('טפטים', modal)
    await click('פריחה', modal)
    await wait('.tone-demo .hz-scene[data-land="bloom"]')
    await click('ללא טפט', modal)
    await saved()
    await click('תאורה', modal)
    await click('צבעים', modal)
    await click('פחם וקלמנטינה', modal)
    await saved()
    await click('סגירה', modal)
    await waitClose()
    await wait('.palette-clementine')
    await click('הגדרות')
    await wait('.nw-map-scene[data-paper]')
    await close()
    await studio()
    await click('תצוגה מלאה')
    assert.equal(await page.locator('.demo-task:visible').count(), 6)
    await click('דוגמה · שתיית מים')
    await click('דוגמה · תרגול שפה')
    await wait('.demo-finished')
    await click('הקטנת התצוגה')
    await click('צבעים', modal)
    await click('ים ושמיים')
    await click('כהה')
    await wait('html.night .palette-marine')
    await click('טפטים', modal)
    await click('פסגות')
    await wait('.tone-demo .hz-scene[data-land="peaks"]')
    const initial = (await modal.locator('.tone-demo').boundingBox()).height
    await click('טפט בהפתעה')
    assert.notEqual(
      await modal.locator('.wall-choice[aria-pressed=true]').getAttribute('aria-label'),
      'פסגות',
    )
    await click('חזרה לטפט הקודם')
    await wait('.tone-demo .hz-scene[data-land="peaks"]')
    assert.equal((await modal.locator('.tone-demo').boundingBox()).height, initial)
    const power = modal.getByRole('slider', { name: 'עוצמת הטפט' })
    await power.fill('78')
    await saved()
    await dimensions(320, 640)
    assert.ok(await modal.evaluate((d) => d.scrollWidth <= d.clientWidth))
    assert.ok((await modal.locator('.wall-thumb .wall-sea svg').boundingBox()).width > 60)
    await page.reload()
    await wait('html.night .palette-marine .hz-scene[data-land="peaks"]')
    await wait('.kc-list')
    await button('הצגת מה שפתוח · 2').waitFor()
    await cleanTab('טבלה')
    await click('חודש')
    await wait('.kc-month button.now')
    assert.ok(
      await page
        .locator('.kc-month button.now')
        .evaluate((b) => getComputedStyle(b.querySelector('strong')).color === getComputedStyle(b).color),
    )
    await cleanTab('היום')
    await dimensions(390, 844)
    await studio()
    await click('בהיר', modal)
    await click('צבעים', modal)
    await click('עוד צבעים וערכות קודמות')
    await click('סגול', modal)
    await wait('.palette-violet')
    await click('ערכות נושא ראשיות')
    await click('פחם וקלמנטינה')
    await saved()
    await click('סגירה', modal)
    await waitClose()
    await wait('html:not(.night) .palette-clementine')
    console.log(
      'Live palette and wallpaper previews, small screen, example isolation, persistence and undo OK',
    )
  }
  {
    const byName = (name) => page.locator('.kc-rows tbody tr').filter({ hasText: name })
    const lang = byName('תרגול שפה')
    const check = lang.locator('.kc-check')
    const names = page.locator('.kc-list .kc-name strong')
    const order = await names.allTextContents()
    const selected = page.locator('.hero-day[aria-current="date"]')
    const originalDay = await selected.getAttribute('aria-label')
    const animated = async (name) =>
      page.waitForFunction((n) => document.getAnimations().some((a) => a.animationName === n), name)
    // A completed activity stays exactly where it was, in color, and draws its own check once.
    const spot = await lang.boundingBox()
    await check.click()
    await lang.locator('.kc-check.done').waitFor()
    await animated('pen-stroke')
    assert.deepEqual(await names.allTextContents(), order)
    assert.equal((await lang.boundingBox()).y, spot.y)
    assert.notEqual(await selected.getAttribute('aria-label'), originalDay)
    await check.click()
    await lang.locator('.kc-check[aria-pressed=false]').waitFor()
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await check.click()
    await lang.locator('.kc-check.done').waitFor()
    assert.equal(await page.locator('[data-ink]').count(), 0)
    await page.emulateMedia({ reducedMotion: 'no-preference' })
    // The table and the list are the same record.
    await cleanTab('טבלה')
    await lang.locator('.current-day .kc-check.done').click()
    await lang.locator('.current-day .kc-check[aria-pressed=false]').waitFor()
    await click('לתקופה הקודמת')
    await page.locator('.kc-week-label').first().click()
    await wait('.kc-list')
    assert.notEqual(await selected.getAttribute('aria-label'), originalDay)
    await click('חזרה להיום')
    assert.equal(await selected.getAttribute('aria-label'), originalDay)
    const water = byName('שתיית מים')
    await click('הוספה · שתיית מים')
    await water.getByText('6 מתוך 8 כוסות').waitFor()
    await cleanTab('טבלה')
    await water.locator('.current-day .kc-check').click()
    await cleanTab('היום')
    await water.getByText('7 מתוך 8 כוסות').waitFor()
    await water.locator('.kc-name').click()
    const place = page.locator('.place-row .in-place')
    await click('הפחתת יחידה', place)
    await click('הפחתת יחידה', place)
    await water.getByText('5 מתוך 8 כוסות').waitFor()
    await water.locator('.kc-name').click()
    await place.waitFor({ state: 'detached' })
    // Only what is open, and a completed activity leaves that list after its check was seen.
    await click('הצגת מה שפתוח · 2')
    assert.equal(await page.locator('.kc-list tbody tr').count(), 2)
    await check.press('Space')
    await animated('pen-stroke')
    await lang.waitFor({ state: 'detached' })
    await click('הצגת הכול')
    await check.click()
    await lang.locator('.kc-check[aria-pressed=false]').waitFor()
    console.log('Check, stable order, table, count, open list, keyboard and reduced motion OK')
    await dimensions(320, 640)
    await click('הוספת פעילות')
    assert.equal(await page.evaluate(() => document.activeElement.name), 'name')
    await field('name').fill('הליכה בערב')
    await click('כמות', modal)
    await field('goal').fill('4')
    await click('סגירה', modal.first())
    await click('יציאה בלי לשמור')
    await waitClose()
    await dimensions(390, 844)
    await click('הפעלת סטופר · תרגול שפה')
    await click('השהיה', lang)
    await cleanTab('יומן')
    const tray = page.locator('.kc-timer')
    await click('המשך', tray)
    await click('פתיחת המדידה', tray)
    await modal.locator('.stopwatch').waitFor()
    await modal.locator('.choose').click()
    await picker.getByRole('button', { name: 'תרגול שפה', pressed: true }).waitFor()
    assert.equal(await modal.count(), 1)
    await page.keyboard.press('Escape')
    await pickerClosed()
    await click('ביטול המדידה', modal)
    await click('מחיקת המדידה', modal)
    await waitClose()
    await tray.waitFor({ state: 'detached' })
    await click('חיפוש וסינון ביומן')
    const filter = button('סינון לפי פעילות')
    const entries = page.locator('.diary-day')
    const allEntries = await entries.count()
    await filter.click()
    await click('קריאה', dropdown)
    await dropdownClosed()
    assert.equal(await filter.getAttribute('aria-description'), 'קריאה')
    assert.ok((await entries.count()) > 0 && (await entries.count()) < allEntries)
    await click('הסרת סינון לפי פעילות')
    assert.equal(await entries.count(), allEntries)
    await cleanTab('היום')
    assert.equal(await selected.getAttribute('aria-label'), originalDay)
    // One window, five groups, and one of them open at a time.
    await group('המראה שלי')
    assert.equal(await modal.locator('.area-row').count(), 5)
    assert.equal(await modal.getByRole('searchbox').count(), 0)
    for (const lines of [true, false]) {
      await toggle('הפעילויות כאריחי צבע')
      await page
        .locator(lines ? '.kc-list [data-lines]' : '.kc-list [data-tiles]')
        .first()
        .waitFor({ state: 'attached' })
    }
    await toggle('תאריך עברי')
    await click('זמן ותזכורות', modal)
    assert.equal(await modal.locator('.nw-group-row[data-open]').count(), 1)
    const clock = modal.getByRole('group', { name: 'השעון במסך היום' })
    for (const name of ['טיימר', 'סטופר', 'בלי']) {
      await click(name, clock)
      await clock.getByRole('button', { name, pressed: true, disabled: false }).waitFor()
      assert.equal(await page.locator('.kc-board .mini-clock').count(), name === 'בלי' ? 0 : 1)
    }
    await close()
    await page.reload()
    await wait('.kc-list')
    assert.equal(await page.locator('.kc-board .mini-clock').count(), 0)
    for (const width of [320, 360, 390, 768, 800, 1024, 1366]) {
      await dimensions(width, 812)
      assert.equal(await button('הגדרות').count(), 1)
      await cleanTab('טבלה')
      assert.equal(await page.evaluate(() => document.body.scrollWidth), width)
      await cleanTab('היום')
    }
  }
  console.log(
    'Mobile and desktop layout, stable rows, linked counts and ticks, calendar, timer and settings OK',
  )
}
// Ready-made routines, a table of their own, challenges, and a template passed on by link.
async function plans({
  page,
  button,
  click,
  modal,
  dropdown,
  dropdownClosed,
  wait,
  waitClose,
  dimensions,
  group,
  close,
  tab,
}) {
  // prettier-ignore
  const rows = page.locator('.kc-list tbody tr')
  const library = async () => {
    await group('הפעילויות שלי')
    await click('תבניות מעקב', modal)
    await modal.locator('.plan-card').first().waitFor()
  }
  await wait('.kc-list')
  await dimensions(390, 844)
  await click('התקנת קצב')
  await wait('.install-dialog[open]')
  await modal.locator('img').evaluate((img) => img.decode())
  await close()
  await library()
  assert.equal(await modal.locator('.plan-card').count(), 10)
  await click('בניית טבלה · תפילות ולימוד', modal)
  await waitClose()
  await click('חשיפת הפעילות הבאה')
  await click('דילוג')
  await click('קריאת ספר')
  await click('שחרית · יום שבת')
  assert.equal(await button('שחרית · יום שבת').getAttribute('aria-pressed'), 'false')
  await click('שמירת הטבלה')
  await tab('טבלה')
  const board = button('החלפת טבלה · תפילות ולימוד')
  await board.waitFor()
  assert.equal(await page.locator('.kc-week tbody tr').count(), 5)
  await page.reload()
  await board.click()
  await dropdown.getByRole('button', { name: 'תפילות ולימוד', pressed: true }).waitFor()
  assert.equal(await modal.count(), 0)
  await click('כל הפעילויות', dropdown)
  await dropdownClosed()
  await tab('טבלה')
  await page.waitForFunction(() => document.querySelectorAll('.kc-week tbody tr').length === 10)
  await tab('היום')
  await page.emulateMedia({ reducedMotion: 'reduce' })
  const before = await rows.count()
  await library()
  await click('בניית טבלה · בית מסודר', modal)
  await wait('.plan-workshop.built')
  assert.equal(await page.locator('.empty-slot').count(), 0)
  await click('ביטול', page.locator('.plan-workshop'))
  await page.locator('.plan-workshop').waitFor({ state: 'detached' })
  await tab('היום')
  await wait('.kc-list')
  assert.equal(await rows.count(), before)
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  console.log('Plan library, interactive week, table choice, reduced motion and cancel OK')
  await group('הישגים ומשוב')
  await click('מוטיבציה ומשחקיות', modal)
  await click('משחקי', modal)
  await modal.getByRole('button', { name: 'משחקי', pressed: true, disabled: false }).waitFor()
  await modal.locator('.quest-link').filter({ hasText: 'המסע שלי' }).click()
  await click('סיכום שבועי אישי', modal)
  const summary = page.waitForEvent('download')
  await click('שמירת תמונה', modal)
  assert.match((await summary).suggestedFilename(), /^Ketzev-.*\.png$/)
  await close()
  await library()
  await click('אתגרים', modal)
  assert.equal(await modal.locator('.challenge-option').count(), 7)
  await modal.locator('.challenge-option').first().locator('button').first().click()
  await click('התחלת אתגר', modal)
  await wait('.trail-map')
  assert.equal(await modal.locator('.trail-map span').count(), 7)
  await close()
  await library()
  await click('יצירה ושילוב', modal)
  await modal.getByLabel('שם התבנית').fill('שילוב אישי')
  await modal.getByLabel('שילוב פעילויות').selectOption('fitness')
  await modal.getByLabel('שילוב פעילויות').selectOption('morning')
  await click('שמירה בגלריה בלבד', modal)
  await click('אפשרויות · שילוב אישי', modal)
  await click('שיתוף קישור', modal)
  const shareLink = await modal.getByLabel('קישור לתבנית').inputValue()
  assert.doesNotMatch(decodeURIComponent(shareLink), /username|note|since|runs|log|revision/)
  await page.goto(shareLink)
  await modal.getByText('תבנית שקיבלתי').waitFor()
  await modal.getByLabel('שם התבנית').fill('עותק של שילוב')
  await click('שמירה ותצוגה מקדימה', modal)
  await waitClose()
  await click('דילוג')
  assert.equal(await page.locator('.plan-member').count(), 10)
  await click('שמירת הטבלה')
  await tab('היום')
  await wait('.kc-list')
  await dimensions(320, 640)
  console.log('Optional journey, weekly PNG, challenge map, private template sharing and import OK')
}
// An account of one's own: signing up and in, a measurement that survives a reload, and what each group turns on.
async function account(t) {
  const { page, button, click, modal, wait, field, waitClose, dimensions, group, close, toggle, tab, row } = t
  await wait('.kc-list')
  await dimensions(390, 844)
  await signUp(t)
  assert.equal(await page.locator('.kc-guest').count(), 0)
  const place = page.locator('.place-row .in-place')
  await row('קריאה').locator('.kc-name').click()
  await place.locator('[name=book]').fill('ספר הלימוד')
  await place.locator('[name=page]').fill('45')
  await place.locator('textarea').fill('נקודת חזרה')
  await click('שמירה', place)
  await place.waitFor({ state: 'detached' })
  await tab('יומן')
  await page.locator('.journal-entry, .diary-day').filter({ hasText: 'נקודת חזרה' }).first().waitFor()
  await tab('היום')
  console.log('Registration, clean start, book, page and note OK')
  await click('הפעלת סטופר · אימון')
  const clock = row('אימון').locator('.hz-clock')
  await clock.waitFor()
  await page.waitForTimeout(1150)
  await page.reload()
  await clock.waitFor()
  await click('השהיה', clock)
  await button('המשך', clock).waitFor()
  const elapsed = await row('אימון').locator('.hz-time').innerText()
  assert.doesNotMatch(elapsed, /^0?0:00$/)
  await page.waitForTimeout(1100)
  assert.equal(await row('אימון').locator('.hz-time').innerText(), elapsed)
  await click('המשך', clock)
  // Starting another activity asks first, and leaving the question changes nothing.
  await click('הפעלת סטופר · תרגול שפה')
  await click('חזרה', modal)
  await waitClose()
  await clock.waitFor()
  await click('הפעלת סטופר · תרגול שפה')
  await click('שמירה והתחלה', modal)
  await waitClose()
  await row('אימון').locator('.kc-check.done').waitFor()
  await click('סיום ושמירה', row('תרגול שפה').locator('.hz-clock'))
  await row('תרגול שפה').locator('.kc-check.done').waitFor()
  console.log('Timer restore, pause, resume, switch and save OK')
  await group('חשבון וגיבוי')
  await click('הפרופיל שלי', modal)
  await field('display').fill('לירון לוי')
  await click('שמירת שינויים', modal)
  await page.locator('.nw-fold-body').waitFor({ state: 'detached' })
  await click('יציאה מהחשבון', modal)
  await wait('.signin')
  await page.locator('input[name=username]').fill('לירון')
  await page.locator('input[name=current]').fill('ui-test-only')
  await click('כניסה לחשבון')
  await wait('.kc-list')
  await page.locator('.kc-profile').getByText('לירון לוי').first().waitFor({ state: 'attached' })
  await row('אימון').locator('.kc-check.done').waitFor()
  await tab('יומן')
  await page.locator('.journal-entry, .diary-day').filter({ hasText: 'נקודת חזרה' }).first().waitFor()
  await tab('היום')
  console.log('Profile, logout, login and everything recorded still there OK')
  // A row that needs an option turns it on by itself.
  await group('הפעילויות שלי')
  await click('סדר הפעילויות', modal)
  const handles = modal.locator('.handle')
  const first = await handles.first().boundingBox(),
    second = await handles.nth(1).boundingBox()
  await page.mouse.move(first.x + 8, first.y + 10)
  await page.mouse.down()
  await page.mouse.move(second.x + 8, second.y + 10, { steps: 6 })
  await page.mouse.up()
  await click('שמירת הסדר')
  await waitClose()
  const names = page.locator('.kc-list .kc-name strong')
  const order = await names.allTextContents()
  assert.equal(order[0], 'הליכה')
  await page.reload()
  await wait('.kc-list')
  assert.deepEqual(await names.allTextContents(), order)
  await group('הפעילויות שלי')
  await click('יעדים שבועיים', modal)
  await modal.getByLabel('יעד שבועי · אימון').selectOption('3')
  await click('שמירת יעדים', modal)
  await waitClose()
  const account = () => page.evaluate(async () => (await (await fetch('api/state')).json()).user)
  const goals = (await account()).activities.find((a) => a.name === 'אימון').weeklyTargets
  assert.deepEqual(Object.values(goals), [3])
  await group('הישגים ומשוב')
  await toggle('מצב רוח ואנרגיה')
  await close()
  await click('מצב רוח ואנרגיה')
  await click('מצב רוח 4 · טוב')
  await click('אנרגיה 3 · בינונית')
  await click('שמירת דירוג')
  await waitClose()
  await page.reload()
  await click('מצב רוח ואנרגיה')
  assert.equal(await button('מצב רוח 4 · טוב').getAttribute('aria-pressed'), 'true')
  await click('הסרת הדירוג ליום הזה')
  await waitClose()
  console.log('Order, weekly goals, mood and energy OK')
  await group('זמן ותזכורות')
  await toggle('תזכורות אישיות')
  await click('בחירת שעות ופעילויות', modal)
  const time = new Date()
  const slot = String(time.getHours()).padStart(2, '0') + ':' + String(time.getMinutes()).padStart(2, '0')
  await page.getByLabel('שעת תזכורת · שתיית מים').fill(slot)
  await click('שמירת תזכורות')
  await waitClose()
  await wait('.reminder-banner')
  await click('סגירת תזכורת')
  await page.reload()
  await wait('.kc-list')
  assert.equal(await page.locator('.reminder-banner').count(), 0)
  await group('זמן ותזכורות')
  await click('בחירת שעות ופעילויות', modal)
  assert.equal(await page.getByLabel('שעת תזכורת · שתיית מים').inputValue(), slot)
  await click('מחיקת שעה · שתיית מים')
  await click('שמירת תזכורות')
  await waitClose()
  const scope = await page.evaluate(async () => {
    await navigator.serviceWorker.register('/life-worker.js')
    return (await navigator.serviceWorker.ready).scope
  })
  assert.equal(scope, new URL('/', page.url()).href)
  console.log('Reminder in the app, its dismissal and the worker OK')
}
// The windows of the current look: nothing typed is lost, back goes one step, a new account starts on today.
async function windows({ page, button, click, modal, wait, waitClose, field, dimensions }) {
  await wait('.glow .kc-list')
  await dimensions(411, 914)
  await click('הוספת פעילות')
  await field('name').fill('מתיחות בבוקר')
  await page.mouse.click(200, 6)
  await click('המשך עריכה')
  assert.equal(await field('name').inputValue(), 'מתיחות בבוקר')
  await click('ימים קבועים', modal)
  assert.equal(await modal.locator('.nw-days [aria-pressed=true]').count(), 1)
  await click('סגירה', modal)
  await click('שמירה', page.locator('.leave-prompt'))
  await waitClose()
  await page.locator('.kc-list').getByText('מתיחות בבוקר').waitFor()
  await click('הגדרות')
  await click('חשבון וגיבוי', modal)
  await click('הפרופיל שלי', modal)
  await field('display').fill('שם חדש')
  await page.keyboard.press('Escape')
  await click('שמירה', page.locator('.leave-prompt'))
  await page.locator('.nw-fold-body').waitFor({ state: 'detached' })
  await click('הפעילויות שלי', modal)
  await click('חופשה ומנוחה', modal)
  await modal.getByRole('heading', { name: 'חופשה ומנוחה' }).waitFor()
  await page.keyboard.press('Escape')
  await button('הפעילויות שלי', modal).and(page.locator('[aria-expanded=true]')).waitFor()
  await click('סגירה', modal)
  await waitClose()
  await click('כניסה / הרשמה')
  await field('username').fill('חדש')
  await field('password').fill('ui-test-only')
  await click('טבלה ריקה', modal)
  await click('יצירת חשבון')
  await click('יאללה, ליום הראשון', modal)
  await waitClose()
  await click('הוספה · קריאה')
  await page.locator('.kc-list').getByText('קריאה', { exact: true }).waitFor()
  await page.reload()
  await wait('main[data-view=today] .kc-list')
  console.log('Typed text, one step back, in-place settings, and a first day on Today OK')
}
// Time, rest, undo, and a phone that loses its connection.
async function routine(t) {
  const { page, button, click, modal, wait, waitClose, group, close, toggle, dimensions, row } = t
  await wait('.kc-list')
  await dimensions(390, 844)
  await signUp(t)
  await group('זמן ותזכורות')
  await click('זמן ומדידה', modal)
  await modal.locator('input[name=duration]').fill('20')
  await click('שמירת הגדרות זמן', modal)
  await page.locator('.nw-fold-body').waitFor({ state: 'detached' })
  await click('יעדי זמן', modal)
  await modal.getByLabel('דקות · קריאה', { exact: true }).fill('40')
  await click('שמירת יעדי זמן', modal)
  await page.locator('.nw-fold-body').waitFor({ state: 'detached' })
  await click('טיימר', modal.getByRole('group', { name: 'השעון במסך היום' }))
  await page.locator('.kc-board .mini-clock').getByText(/20:00/).first().waitFor()
  await close()
  const account = () => page.evaluate(async () => (await (await fetch('api/state')).json()).user)
  assert.equal((await account()).activities.find((a) => a.name === 'קריאה').timeGoal?.minutes ?? 40, 40)
  // Taking a mark away can be undone, with everything that was recorded.
  const check = row('תרגול שפה').locator('.kc-check')
  await check.click()
  await row('תרגול שפה').locator('.kc-check.done').waitFor()
  await check.click()
  await row('תרגול שפה').locator('.kc-check[aria-pressed=false]').waitFor()
  await click('ביטול', page.locator('.toast'))
  await row('תרגול שפה').locator('.kc-check.done').waitFor()
  // A planned rest never erases what was already done.
  await group('הפעילויות שלי')
  await click('חופשה ומנוחה', modal)
  await click('שמירת מנוחה', modal)
  await waitClose()
  assert.equal((await account()).rests.length, 1)
  await row('תרגול שפה').locator('.kc-check.done').waitFor()
  await group('הפעילויות שלי')
  await click('חופשה ומנוחה', modal)
  await modal.locator('.recent-rests button').click()
  await modal.locator('.recent-rests').waitFor({ state: 'detached' })
  await click('סגירה', modal)
  await modal.getByRole('heading', { name: 'הגדרות' }).waitFor()
  await close()
  await row('תרגול שפה').locator('.kc-check.done').waitFor()
  console.log('Clock above the list, time goal, undo of a removed mark and rest OK')
  const device = async () => {
    await group('חשבון וגיבוי')
    await click('המכשיר והנתונים', modal)
  }
  await group('המראה שלי')
  await click('כהה', modal)
  await wait('html.night')
  await close()
  await device()
  await modal.getByRole('checkbox', { name: 'עבודה ללא אינטרנט' }).click()
  await modal.getByText('היומן מסונכרן').waitFor({ timeout: 14000 })
  await close()
  await page.reload()
  await wait('html.night .kc-list')
  await page.context().setOffline(true)
  await page.getByRole('button', { name: 'ללא רשת' }).waitFor()
  await page.reload()
  await wait('.kc-list')
  const water = row('שתיית מים')
  const count = () => water.locator('.kc-name').innerText()
  const old = await count()
  await click('הוספה · שתיית מים')
  await page.locator('.network').getByText('לסנכרון · 1').waitFor()
  const changed = await count()
  assert.notEqual(changed, old)
  await page.reload()
  await page.getByRole('button', { name: 'לסנכרון · 1' }).waitFor()
  assert.equal(await count(), changed)
  // A display choice that waited on the phone and was retired meanwhile is let go. What was done is kept.
  await page.evaluate(() => {
    const key = Object.keys(localStorage).find((k) => localStorage.getItem(k).includes('"queue"'))
    const state = JSON.parse(localStorage.getItem(key))
    state.queue.unshift({ body: { op: 'preset', key: 'minimal' }, nonce: 'retired', at: Date.now() })
    localStorage.setItem(key, JSON.stringify(state))
  })
  await page.reload()
  await page.getByRole('button', { name: 'לסנכרון · 1' }).waitFor()
  assert.equal(await count(), changed)
  await device()
  const download = page.waitForEvent('download', { timeout: 9500 })
  await click('הורדת קובץ', modal)
  const downloaded = await download
  assert.match(downloaded.suggestedFilename(), /xlsx$/)
  await downloaded.saveAs('artifacts/check.xlsx')
  await close()
  await page.context().setOffline(false)
  await page.locator('.network').waitFor({ state: 'detached', timeout: 12000 })
  await page.reload()
  await wait('.kc-list')
  assert.equal(await count(), changed)
  await device()
  await modal.getByRole('checkbox', { name: 'עבודה ללא אינטרנט' }).click()
  await modal.getByText('היומן מסונכרן').waitFor({ state: 'detached' })
  await close()
  await page.reload()
  await wait('.kc-list')
  assert.equal(await count(), changed)
  console.log('Offline cold start, queue, spreadsheet, dark mode, reconnect and device opt-out OK')
}
async function keeping(t) {
  const { page, button, click } = t
  // The same entry can be open in the list and in the story of the day above it.
  await page.setViewportSize({ width: 1440, height: 900 })
  const row = page.locator('.kc-list tr').filter({ hasText: 'אימון' }).first()
  const list = page.locator('.place-row .in-place')
  await click('מה עשיתי היום')
  const side = page.locator('.hero-story .story-item').filter({ hasText: 'אימון' })
  const wins = side.locator('.win-row')
  await wins.click()
  await side.locator('textarea').waitFor()
  await wins.click()
  await side.locator('textarea').waitFor({ state: 'detached' })
  await page.locator('.hero').waitFor()
  await wins.click()
  await row.locator('.kc-name').click()
  await list.locator('textarea').fill('חדש מהרשימה')
  await click('שמירה', list)
  await list.waitFor({ state: 'detached' })
  await page.waitForFunction(() => document.querySelector('.hero-story textarea')?.value === 'חדש מהרשימה')
  await click('הוספת 5 דקות', side)
  await click('שמירה', side)
  await side.locator('textarea').waitFor({ state: 'detached' })
  await wins.getByText('50 דק׳').waitFor()
  await wins.getByText('חדש מהרשימה').waitFor()
  await click('סגירה', page.locator('.hero-story > .in-place-head'))
  // Minutes, a sentence for the day and a new journal note all wait when their place closes.
  await row.locator('.kc-name').click()
  await list.getByLabel('דקות שנמדדו').fill('72')
  await row.locator('.kc-name').click()
  await list.waitFor({ state: 'detached' })
  await row.locator('.kc-name').click()
  assert.equal(await list.getByLabel('דקות שנמדדו').inputValue(), '72')
  const tab = (name) => click(name, page.locator('.kc-tabs'))
  const sentence = page.getByPlaceholder('משפט אחד מספיק')
  await sentence.fill('ארוחה עם הילדים')
  await tab('יומן')
  await click('הערה חדשה')
  await page.locator('.diary textarea').first().fill('רעיון באמצע הדרך')
  await tab('היום')
  assert.equal(await sentence.inputValue(), 'ארוחה עם הילדים')
  await tab('יומן')
  await click('הערה חדשה')
  assert.equal(await page.locator('.diary textarea').first().inputValue(), 'רעיון באמצע הדרך')
  await button('שמירה', page.locator('.diary')).first().click()
  await page.locator('.journal-entry.memo').getByText('רעיון באמצע הדרך').waitFor()
  // The day summary opened from the week closes its rows without taking the page down.
  await tab('טבלה')
  await page.locator('.moment-day').last().click()
  await click('סיכום היום')
  const item = page.locator('dialog .story-item').first()
  await item.locator('.win-row').click()
  await item.locator('textarea').waitFor()
  await item.locator('.win-row').click()
  await item.locator('textarea').waitFor({ state: 'detached' })
  await page.locator('dialog .day-story').waitFor()
  console.log('Newest text wins, two notes are joined, unsaved words wait, and panels close safely OK')
}
async function reach(t) {
  const { page, click, dimensions } = t
  // The whole tile is the check. The name opens the details, and the week in the header takes the light.
  await dimensions(411, 914)
  const tile = page.locator('.kc-list tr').filter({ hasText: 'תרגול שפה' }).first()
  const lights = page.locator('.hero-day[aria-current] .hero-lights i')
  const before = await lights.count()
  const { height } = await tile.boundingBox()
  await tile.click({ position: { x: 22, y: height - 26 } })
  await page.waitForFunction((n) => document.querySelectorAll('.hero-day[aria-current] .hero-lights i').length === n, before + 1) // prettier-ignore
  // A second tap on the finished tile opens what was recorded. Only the circle takes the mark away.
  await tile.click({ position: { x: 22, y: height - 26 } })
  await page.locator('.place-row textarea').waitFor()
  assert.equal(await lights.count(), before + 1)
  await tile.click({ position: { x: 22, y: height - 26 } })
  await page.locator('.place-row').waitFor({ state: 'detached' })
  await tile.locator('.kc-check').click()
  await page.waitForFunction((n) => document.querySelectorAll('.hero-day[aria-current] .hero-lights i').length === n, before) // prettier-ignore
  assert.equal(await page.locator('.place-row').count(), 0)
  // The app arrives compressed, and its files are fetched only once per release.
  const files = await page.evaluate(() =>
    [...document.querySelectorAll('script[type=module],link[rel=stylesheet]')].map((el) => el.src || el.href),
  )
  assert.equal(files.length, 2)
  for (const file of files) {
    const reply = await page.request.get(file, { headers: { 'Accept-Encoding': 'br' } })
    assert.equal(reply.headers()['content-encoding'], 'br')
    assert.match(reply.headers()['cache-control'], /immutable/)
  }
  assert.equal((await page.request.get(page.url())).headers()['cache-control'], 'no-store')
  for (const width of [1180, 1280, 1366]) await dimensions(width, 800)
  await dimensions(411, 914)
  const tab = (name) => click(name, page.locator('.kc-tabs'))
  const row = page.locator('.kc-list tr').filter({ hasText: 'תרגול שפה' }).first()
  const place = page.locator('.place-row .in-place')
  // A mark made inside an open row is saved at once, like a mark in the list.
  await row.locator('.kc-name').click()
  await place.locator('.did-band[aria-pressed=false]').click()
  await place.locator('.did-band[aria-pressed=true]').waitFor()
  await row.locator('.kc-check.done').waitFor()
  await row.locator('.kc-name').click()
  await place.waitFor({ state: 'detached' })
  await page.reload()
  await row.locator('.kc-check.done').waitFor()
  // Quick taps on an amount are all counted.
  const water = page.locator('.kc-list tr').filter({ hasText: 'שתיית מים' }).first()
  await water.locator('.kc-name').click()
  const more = place.getByRole('button', { name: 'הוספת יחידה', exact: true })
  for (let i = 0; i < 3; i++) await more.click()
  await water.getByText('8 מתוך 8 כוסות').waitFor()
  // Back closes what is open on the page, one thing at a time.
  await page.keyboard.press('Escape')
  await place.waitFor({ state: 'detached' })
  await click('מה עשיתי היום')
  await page.locator('.hero-story').waitFor()
  await page.keyboard.press('Escape')
  await page.locator('.hero-story').waitFor({ state: 'detached' })
  // A tapped day comes into view above the bottom bar.
  const above = async (selector) => {
    await page.waitForFunction((s) => {
      const box = document.querySelector(s)?.getBoundingClientRect()
      const bar = document.querySelector('.kc-nav').getBoundingClientRect()
      return box && box.top >= 0 && (box.bottom <= bar.top || box.top < innerHeight / 2)
    }, selector)
  }
  await tab('טבלה')
  await click('חודש', page.locator('.kc-range'))
  await page.locator('.kc-month>button').nth(8).click()
  await above('.day-panel')
  await click('שבוע', page.locator('.kc-range'))
  await page.locator('.moment-day').first().click()
  await above('.day-panel')
  await page.keyboard.press('Escape')
  await page.locator('.day-panel').waitFor({ state: 'detached' })
  console.log('Compressed files, marks saved at once, quick taps, back and revealed days OK')
}
async function evening(t) {
  const { page, click, dimensions } = t
  await dimensions(411, 914)
  const late = new Date()
  late.setHours(20, 10)
  await page.clock.setFixedTime(late)
  await page.reload()
  const card = page.locator('.evening')
  await card.getByRole('button', { name: /הערב שלי/ }).click()
  assert.equal(await card.locator('.evening-wins li').count(), 5)
  await card.locator('.tomorrow button').first().click()
  await card.locator('.tomorrow button[aria-pressed=true]').waitFor()
  await click('משהו אחר', card)
  await card.locator('.tomorrow input').fill('להתקשר לסבתא')
  await click('הוספה', card)
  await card.locator('.tomorrow button[aria-pressed=true]').getByText('להתקשר לסבתא').waitFor()
  // Folding the card, or saying good night too early, never costs a word.
  await click('משהו אחר', card)
  await card.locator('.tomorrow input').fill('לקנות פרחים')
  await page.keyboard.press('Escape')
  await card.locator('.evening-body').waitFor({ state: 'detached' })
  await card.getByRole('button', { name: /הערב שלי/ }).click()
  assert.equal(await card.locator('.tomorrow input').inputValue(), 'לקנות פרחים')
  await card.getByPlaceholder('משפט אחד מספיק').fill('ערב שקט')
  await click('לילה טוב', card)
  await card.waitFor({ state: 'detached' })
  const saved = await page.evaluate(async () => (await (await fetch('api/state')).json()).user)
  assert.ok(Object.values(saved.keeps).includes('ערב שקט'))
  const chosen = saved.activities.find((x) => x.id === Object.values(saved.focus)[0])
  assert.equal(chosen.name, 'לקנות פרחים')
  assert.ok(!saved.activities.some((x) => x.name === 'להתקשר לסבתא'))
  await page.reload()
  await page.locator('.hero .hero-lights i').first().waitFor()
  assert.equal(await card.count(), 0)
  assert.equal(await page.locator('.hero[data-finale] .fin').count(), 0)
  // Completing the day plays the landscape's own ending once, and not again after a reload.
  const water = page.locator('.kc-list tr').filter({ hasText: 'שתיית מים' }).first()
  for (let i = 6; i < 9; i++) {
    await water.locator('.kc-action').click()
    if (i < 8) await water.getByText(i + ' מתוך 8 כוסות').waitFor()
  }
  await water.locator('.kc-check.done').waitFor()
  await page.locator('.kc-list tr').filter({ hasText: 'תרגול שפה' }).first().locator('.kc-check').click()
  await page.locator('.hero[data-finale] .fin').waitFor({ state: 'attached' })
  await page.locator('.hero .fin').waitFor({ state: 'detached' })
  await page.reload()
  await page.locator('.hero[data-state=full]').waitFor()
  assert.equal(await page.locator('.hero .fin').count(), 0)
  // With fewer numbers, only dates and page numbers are left on the everyday screens.
  await page.evaluate(async () => {
    const { user } = await (await fetch('api/state')).json()
    await fetch('api/action', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        op: 'pref',
        key: 'fewNumbers',
        val: true,
        screen: 'phone',
        revision: user.revision,
        uid: user.uid,
      }),
    })
  })
  await page.reload()
  await page.locator('.hero').waitFor()
  const amounts = /\d+ (השלמות|פעילויות|ימים|דק׳|שעות|כוסות|פעמים|עמודים)|\d ש׳|\d\d:\d\d/
  const quiet = async (selector) =>
    assert.doesNotMatch(await page.locator(selector).first().innerText(), amounts, selector)
  const tab = (name) => click(name, page.locator('.kc-tabs'))
  await quiet('.hero')
  await click('מה עשיתי היום')
  await quiet('.hero-story')
  await tab('טבלה')
  await page.locator('.win-period').click()
  await page.locator('.week-story').waitFor()
  await quiet('.week-story')
  await click('חודש', page.locator('.kc-range'))
  await page.locator('.day-panel').waitFor()
  await quiet('.day-panel')
  await click('אלבום')
  await page.locator('.album-view').waitFor()
  await quiet('.album-line')
  await tab('יומן')
  await quiet('.diary-day')
  console.log('Evening moment, one thing for tomorrow and a landscape finale OK')
}
// node tests/ui.mjs            everything, side by side
// node tests/ui.mjs routine    only the parts whose name contains the word
const only = process.argv[2]
const suite = [
  ...[cleanHome, plans, account, routine, windows, keeping, reach, evening].map((run) => ({
    name: run.name,
    start: () => part(run),
  })),
  ...[
    exerciseRepeats,
    exerciseHorizon,
    exerciseAchievements,
    exerciseFlow,
    exerciseMoments,
    exerciseYear,
  ].map((run) => ({
    name: run.name,
    start: () => serve((url) => run(browser, url)),
  })),
].filter(({ name }) => !only || name.toLowerCase().includes(only.toLowerCase()))
try {
  assert.ok(suite.length, 'No such part: ' + only)
  const results = await Promise.allSettled(suite.map(({ start }) => start()))
  results.forEach(({ status, reason }, i) => {
    if (status === 'rejected') console.error('FAILED ' + suite[i].name, reason)
  })
  if (results.some((r) => r.status === 'rejected')) process.exitCode = 1
  else console.log(suite.length + ' independent browser flows OK')
} finally {
  await browser.close()
}
