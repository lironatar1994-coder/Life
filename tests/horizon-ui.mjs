import assert from 'node:assert/strict'

async function exerciseEvening(browser, url) {
  const page = await browser.newPage({
    viewport: { width: 360, height: 760 },
    timezoneId: 'Asia/Jerusalem',
    locale: 'he-IL',
    hasTouch: true,
    isMobile: true,
  })
  page.setDefaultTimeout(6000)
  try {
    await page.clock.setFixedTime(new Date('2026-12-20T18:03:00+02:00'))
    await page.goto(url)
    const sky = page.locator('.kc-heading .hz-scene')
    await sky.locator('.hz-moon').waitFor()
    assert.equal(await sky.getAttribute('data-night'), 'true')
    const progress = page.locator('.kc-section .kc-remaining')
    assert.match(await progress.innerText(), /השלמת 4 מתוך 6/)
    const names = page.locator('.kc-list .kc-name strong')
    const order = await names.allTextContents()
    await page.locator('.kc-list tr').filter({ hasText: 'תרגול שפה' }).locator('.kc-check').click()
    await progress.getByText('השלמת 5', { exact: true }).waitFor()
    assert.deepEqual(await names.allTextContents(), order)
    await page.clock.setFixedTime(new Date('2026-06-21T18:03:00+03:00'))
    await page.evaluate(() => window.dispatchEvent(new Event('pageshow')))
    await sky.locator('.hz-moon').waitFor({ state: 'detached' })
    assert.equal(await sky.getAttribute('data-night'), null)
    assert.equal(await sky.evaluate((el) => el.style.getPropertyValue('--night')), '0')
  } finally {
    await page.close()
  }
}

// Only run in an isolated guest context. No persistent account or shared cookies.
export async function exerciseHorizon(browser, url) {
  await exerciseEvening(browser, url)
  const page = await browser.newPage({
    viewport: { width: 390, height: 844 },
    locale: 'he-IL',
    hasTouch: true,
  })
  const errors = []
  page.on('pageerror', (e) => errors.push(String(e)))
  page.setDefaultTimeout(6500)
  const btn = (name, root = page) => root.getByRole('button', { name, exact: true })
  const click = (name, root) => btn(name, root).click()
  const modal = page.locator('dialog')
  const wait = (selector) => page.locator(selector).first().waitFor()
  const size = async (width, height) => {
    await page.setViewportSize({ width, height })
    await page.evaluate(() => document.fonts.ready)
    assert.equal(await page.evaluate(() => document.body.scrollWidth), width, 'Horizon overflow ' + width)
  }
  const homeSettings = async () => {
    await click('הגדרות')
    await click('מראה ומסך הבית', modal)
  }
  const close = async () => {
    await click('סגירה', modal)
    await modal.waitFor({ state: 'detached' })
  }
  const feature = async (name) => {
    const el = modal.getByRole('checkbox', { name, exact: true })
    if (!(await el.isChecked())) {
      await el.click()
      await page.waitForFunction(
        (label) =>
          [...document.querySelectorAll('dialog label')].some(
            (el) => el.innerText.trim() === label && el.querySelector('input:checked'),
          ),
        name,
      )
    }
  }
  const enable = async () => {
    await homeSettings()
    await modal.getByText('התאמה אישית של אופק').click()
    await feature('הדגשת הפעולה הבאה')
    await feature('עדכון עמוד והערה אחרי קריאה או לימוד')
    await click('מעקב וסטטיסטיקה', modal)
    await feature('המלצה שבועית אישית')
    await feature('הצעת שגרה לפי הפעילות שלי')
    await close()
  }
  const tab = async (name) => click(name, page.locator('.kc-tabs'))
  const row = (name) => page.locator('.kc-list tr').filter({ has: page.getByText(name, { exact: true }) })

  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.goto(url)
  await wait('.hz.kc-shell .hz-scene[data-land="sea"]')
  await btn('כניסה / הרשמה').waitFor()
  assert.equal(await page.locator('.hz-next').count(), 0)
  const menu = page.locator('.look-menu')
  const scene = page.locator('.kc-heading .hz-scene')
  await click('עריכת המראה')
  assert.equal(await menu.locator('.look-scenes button').count(), 6)
  const liveTiles = menu.locator('.look-thumb [data-moving=true]')
  assert.equal(await liveTiles.count(), 6)
  assert.ok(
    await liveTiles.evaluateAll((tiles) =>
      tiles.every((tile) => tile.getAnimations({ subtree: true }).some((a) => a.playState === 'running')),
    ),
  )
  const route = scene.locator('.hz-flock')
  const journey = await scene.locator('.voyage').getAttribute('style')
  const motion = ['.hz-sailing', '.boat', '.hz-flock', '.hz-wings']
  const frame = await scene.evaluate(
    (root, names) => names.map((name) => getComputedStyle(root.querySelector(name)).transform),
    motion,
  )
  await page.waitForFunction(
    ({ motion, frame }) =>
      motion.every((key, i) => {
        const value = getComputedStyle(document.querySelector('.kc-heading .hz-scene ' + key)).transform
        return value !== 'none' && value !== frame[i]
      }),
    { motion, frame },
  )
  assert.equal(await scene.locator('.voyage').getAttribute('style'), journey)
  // Finish only the first flight and confirm a new pass is scheduled after a rest.
  await route.evaluate((el) => el.getAnimations()[0].finish())
  await page.waitForFunction(
    () => parseFloat(document.querySelector('.kc-heading .hz-flock').style.animationDelay) > 0,
  )

  const holdPoint = async (name) => {
    const box = await btn(name, menu).boundingBox()
    return { x: box.x + box.width / 2, y: box.y + box.height / 2 }
  }
  const session = await page.context().newCDPSession(page)
  const touch = (type, touchPoints = []) => session.send('Input.dispatchTouchEvent', { type, touchPoints })
  const toggle = await holdPoint('דינמי')
  await page.touchscreen.tap(toggle.x, toggle.y)
  await wait('.kc-heading [data-mode=dynamic]')
  await page.waitForFunction(() => document.querySelector('.look-top small').textContent !== 'שומר…')
  await touch('touchStart', [await holdPoint('רכס')])
  await wait('.look-sample .hz-balloon')
  await menu.locator('.look-frame[data-progress="100"] [data-finished=true]').waitFor({ timeout: 10000 })
  assert.equal(await menu.locator('.look-sample .look-time').innerText(), '21:30')
  await touch('touchEnd')
  await menu.locator('.look-sample').waitFor({ state: 'detached' })
  for (const label of ['חוף', 'גן ורדים']) {
    const { x, y } = await holdPoint(label)
    await page.mouse.move(x, y)
    await page.mouse.down()
    await wait('.look-sample')
    await page.mouse.up()
    await menu.locator('.look-sample').waitFor({ state: 'detached' })
  }
  await page.reload()
  await wait('.kc-heading [data-land=sea][data-mode=dynamic]')
  assert.equal(await page.locator('.kc-check.done').count(), 4)
  await click('עריכת המראה')
  await click('שקט', menu)
  await wait('.kc-heading [data-mode=quiet]')
  await wait('.look-scenes button:enabled')
  await btn('גלקסיה', menu).focus()
  await page.keyboard.down('Space')
  await wait('.look-sample[data-stills=true]')
  assert.equal(await menu.locator('.look-frame').count(), 3)
  await page.keyboard.up('Space')
  await menu.locator('.look-sample').waitFor({ state: 'detached' })
  assert.equal(await scene.getAttribute('data-land'), 'sea')
  await click('חי', menu)
  await wait('.kc-heading [data-mode=live]')
  console.log('Horizon modes, mobile hold through nightfall, stored selection, keyboard and still preview OK')
  await click('עצירת התנועה במראות', menu)
  await wait('.kc-heading .hz-scene[data-moving=false]')
  assert.equal(await liveTiles.count(), 0)
  await click('שחר', menu)
  await wait('.kc-heading [data-land=dunes][data-moving=false]')
  await page.reload()
  await wait('.kc-heading [data-land=dunes][data-moving=false]')
  await click('עריכת המראה')
  await click('הפעלת התנועה במראות', menu)
  await wait('.kc-heading [data-land=dunes][data-moving=true] .hz-palm')
  for (const [name, selector] of [
    ['גן ורדים', '.hz-butterfly'],
    ['גלקסיה', '.hz-satellite'],
    ['חוף', '.hz-sailing'],
    ['רכס', '.hz-flag'],
  ]) {
    await click(name, menu)
    await wait('.kc-heading [data-moving=true] ' + selector)
  }
  await wait('.palette-lavender .kc-heading .hz-scene[data-land="peaks"]')
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await wait('.kc-heading [data-still=true][data-moving=false]')
  assert.equal(await liveTiles.count(), 0)
  assert.equal(
    await menu
      .locator('.look-thumb')
      .evaluateAll((tiles) => tiles.flatMap((tile) => tile.getAnimations({ subtree: true })).length),
    0,
  )
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await wait('.kc-heading [data-moving=true]')
  console.log('Live artwork: six previews, sailing, wingbeats, new flight, saved pause and reduced motion OK')
  await click('צבעים', menu)
  assert.equal(await menu.locator('.look-paints button').count(), 17)
  await click('ורד עתיק', menu)
  await wait('.palette-rosewood .kc-heading .hz-scene[data-land="peaks"]')
  await click('טקסט', menu)
  await click('פרנק ריהל', menu)
  await wait('.appearance[data-face="frank"]')
  await click('גדול מאוד', menu)
  await wait('.text-larger')
  await click('כותרת שלי', menu)
  await menu.getByLabel('הכותרת שלי').fill('כל יום הוא התחלה חדשה')
  await click('שמירה', menu)
  await wait('h1[aria-label="כל יום הוא התחלה חדשה"]')
  await size(320, 640)
  await page.reload()
  await wait('.palette-rosewood[data-face="frank"] h1[aria-label="כל יום הוא התחלה חדשה"]')
  assert.equal(await scene.getAttribute('data-land'), 'peaks')
  await click('עריכת המראה')
  await click('נייר', menu)
  await wait('.palette-mono:not(.paper-on) .kc-heading .hz-ink[data-moving=true]')
  await size(320, 640)
  await click('איפוס', menu)
  await click('איפוס למראה אופק', menu)
  await wait('.palette-marine.text-normal[data-face="signature"] .kc-heading .hz-scene[data-land="sea"]')
  await click('סגירת העיצוב')
  await size(390, 844)
  assert.equal(await page.locator('.kc-check.done').count(), 4)
  console.log(
    'Personalization: home shortcut, color, typeface, custom heading, reload, reset and narrow displays OK',
  )
  const progress = page.locator('.kc-heading .hz-scene')
  const boat = progress.locator('.voyage')
  const start = await boat.getAttribute('style')
  await enable()
  await wait('.hz-next')
  const water = row('שתיית מים')
  await click('הוספה · שתיית מים')
  await water.getByText('6 מתוך 8 כוסות').waitFor()
  assert.equal(await scene.getAttribute('data-pulse'), null)
  await click('הוספה · שתיית מים')
  await water.getByText('7 מתוך 8 כוסות').waitFor()
  await click('הוספה · שתיית מים')
  await water.locator('.kc-check.done').waitFor()
  assert.notEqual(await boat.getAttribute('style'), start)
  await wait('.kc-heading .hz-foam')
  await water.locator('.kc-check').click()
  await water.getByText('7 מתוך 8 כוסות').waitFor()
  assert.equal(await boat.getAttribute('style'), start)
  await click('הוספה · שתיית מים')
  await row('תרגול שפה').locator('.hz-next').waitFor()
  await row('תרגול שפה').locator('.kc-check').click()
  await wait('.hz-scene[data-finished=true]')
  await wait('h1[aria-label="סיימת להיום"]')
  await wait('.kc-heading .hz-beam')
  await tab('טבלה')
  await wait('.kc-week')
  assert.equal(await page.locator('.current-day .kc-check.done').count(), 6)
  await tab('היום')
  await row('קריאה').locator('.kc-again').click()
  await wait('.hz-clock')
  await wait('.kc-heading .hz-scene[data-focus]')
  assert.equal(await scene.locator('.hz-flock').evaluate((el) => el.getAnimations()[0].playState), 'paused')
  await click('השהיה', row('קריאה'))
  await btn('המשך', row('קריאה')).waitFor()
  await wait('.kc-heading .hz-scene:not([data-focus])')
  await tab('יומן')
  await wait('.kc-timer')
  await tab('היום')
  await click('המשך', row('קריאה'))
  await btn('השהיה', row('קריאה')).waitFor()
  await click('סיום ושמירה', row('קריאה'))
  await wait('.hz-note')
  assert.equal(await page.locator('.hz-note [name=book]').inputValue(), 'הרגלים אטומיים')
  await page.getByLabel('עמוד אחרון').fill('61')
  await page.locator('.hz-note textarea').fill('דוגמה · המשך הקריאה')
  await click('שמירה', page.locator('.hz-note'))
  await page.locator('.hz-note').waitFor({ state: 'detached' })
  await tab('יומן')
  await page.locator('.journal-entry').filter({ hasText: 'המשך הקריאה' }).filter({ hasText: '61' }).waitFor()
  await tab('נתונים')
  await wait('.hz-coach')
  // The earlier report stays available for whoever turns the new one off.
  await click('הגדרות')
  await click('פתיחת חיפוש בהגדרות', modal)
  await modal.getByRole('searchbox').fill('טבעת פעילות בנתונים')
  await modal.getByRole('checkbox', { name: 'טבעת פעילות בנתונים', exact: true }).click()
  await wait('.reports .report-grid')
  await close()
  await click('הצגת גרף')
  await wait('.reports .history')
  assert.ok((await page.locator('.reports .history').boundingBox()).width >= 320)
  await click('יומי')
  const wheel = await page.locator('.reports .wheel').boundingBox()
  const chartButton = await btn('הסתרת הגרף').boundingBox()
  assert.ok(wheel.y >= chartButton.y + chartButton.height)
  await click('שבועי')
  await click('הסתרת הגרף')
  const coach = page.locator('.hz-coach')
  await coach.getByText(/קביעת יעד של/).click()
  await click('ביטול', coach)
  await coach.getByText(/קביעת יעד של/).waitFor()
  await coach.getByText(/הצצה לשגרה אישית/).click()
  await modal.getByText('השגרה המוצעת שלי').waitFor()
  await close()
  await tab('היום')
  await homeSettings()
  await click('מראה וערכות נושא', modal)
  await click('טפטים', modal)
  const saved = () => wait('.theme-state[data-saving=false]')
  await click('עצירת התנועה במראות', modal)
  await wait('.tone-demo [data-moving=false]')
  await saved()
  await click('הפעלת התנועה במראות', modal)
  await wait('.tone-demo [data-moving=true]')
  await saved()
  for (const [name, id] of [
    ['פריחה', 'bloom'],
    ['מסלולים', 'orbit'],
    ['פסגות', 'peaks'],
    ['זריחה', 'dunes'],
    ['גלים', 'sea'],
  ]) {
    await click(name, modal)
    await wait('.tone-demo .hz-scene[data-land=' + id + ']')
    await saved()
  }
  await click('אופק', modal)
  await click('רקע תחתון', modal)
  await wait('.page-wall .wall-sea')
  await click('נוף התקדמות', modal)
  await click('שקיעה', modal)
  await click('כהה', modal)
  await saved()
  await wait('html.night .tone-demo .hz-scene[data-phase=sunset]')
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await size(320, 640)
  await close()
  await page.reload()
  await wait('html.night .hz-scene[data-phase=sunset][data-finished=true]')
  assert.equal(await boat.evaluate((el) => getComputedStyle(el).transitionDuration), '0s')
  assert.equal(await scene.evaluate((el) => el.getAnimations({ subtree: true }).length), 0)
  assert.equal(await page.locator('.kc-check.done').count(), 6)
  await size(375, 750)
  await size(1024, 760)
  await size(1400, 870)
  assert.deepEqual(errors, [])
  await page.close()
  console.log(
    'Horizon guest flow: landscape, counts, week, inline timer, journal, coaching, routine, theme and reload OK',
  )
}
