import assert from 'node:assert/strict'

// Only run in an isolated guest context. No persistent account or shared cookies.
export async function exerciseHorizon(browser, url) {
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, locale: 'he-IL' })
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

  await page.goto(url)
  await wait('.hz.kc-shell .hz-scene[data-land="sea"]')
  await btn('כניסה / הרשמה').waitFor()
  assert.equal(await page.locator('.hz-next').count(), 0)
  const progress = page.locator('.kc-heading .hz-scene')
  const boat = progress.locator('.voyage')
  const start = await boat.getAttribute('style')
  await enable()
  await wait('.hz-next')
  const water = row('שתיית מים')
  await click('הוספה · שתיית מים')
  await water.getByText('6 מתוך 8 כוסות').waitFor()
  await click('הוספה · שתיית מים')
  await water.getByText('7 מתוך 8 כוסות').waitFor()
  await click('הוספה · שתיית מים')
  await water.locator('.kc-check.done').waitFor()
  assert.notEqual(await boat.getAttribute('style'), start)
  await water.locator('.kc-check').click()
  await water.getByText('7 מתוך 8 כוסות').waitFor()
  assert.equal(await boat.getAttribute('style'), start)
  await click('הוספה · שתיית מים')
  await row('תרגול שפה').locator('.hz-next').waitFor()
  await row('תרגול שפה').locator('.kc-check').click()
  await wait('.hz-scene[data-finished=true]')
  await wait('h1[aria-label="סיימת להיום"]')
  await tab('טבלה')
  await wait('.kc-week')
  assert.equal(await page.locator('.current-day .kc-check.done').count(), 6)
  await tab('היום')
  await row('קריאה').locator('.kc-again').click()
  await wait('.hz-clock')
  await click('השהיה', row('קריאה'))
  await btn('המשך', row('קריאה')).waitFor()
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
