import assert from 'node:assert/strict'

// A fresh browser context uses the public demonstration. Never touch a signed-in account.
export async function exerciseMoments(browser, url, folder) {
  const page = await browser.newPage({
    viewport: { width: 390, height: 844 },
    locale: 'he-IL',
    timezoneId: 'Asia/Jerusalem',
    isMobile: true,
    hasTouch: true,
  })
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.setDefaultTimeout(10000)
  const dialog = page.locator('dialog:visible').last()
  const wait = (sel) => page.locator(sel).first().waitFor()
  const tap = (sel) => page.locator(sel).first().click()
  const click = (name, root = page) => root.getByRole('button', { name, exact: true }).click()
  const nav = (name) => click(name, page.locator('.kc-tabs'))
  const close = () => click('סגירה', dialog)
  const snap = async (name) => {
    assert.ok(
      await page.evaluate(() =>
        [document.documentElement, ...document.querySelectorAll('dialog[open]')].every(
          (el) => el.scrollWidth <= el.clientWidth,
        ),
      ),
      name,
    )
    if (folder) {
      await page.waitForTimeout(340)
      await page.screenshot({ path: folder + '/moments-' + name + '.png' })
    }
  }
  const download = async (kind) => {
    const file = page.waitForEvent('download')
    await click('שמירת הגלויה', dialog)
    const result = await file
    assert.ok(result.suggestedFilename().startsWith('Ketzev-' + kind + '-'))
    assert.equal(await result.failure(), null)
    if (folder) await result.saveAs(folder + '/moments-' + kind + '.png')
  }
  try {
    await page.goto(url)
    await wait('.flow .kc-guest')
    await wait('.hero .hz-scene[data-lights="4"]')
    await page.evaluate(() => document.fonts.ready)
    await click('הגדרות')
    await snap('settings-before')
    await click('המראה שלי', dialog)
    await dialog.getByText('עוד אפשרויות', { exact: true }).click()
    await click('רגעים', dialog)
    assert.equal(await dialog.locator('.moment-option input:checked').count(), 0)
    await tap('.moment-options .moment-cover')
    await wait('.moment-options .moment-cover[aria-pressed=true]')
    await dialog.getByRole('checkbox', { name: 'ביטול מיידי אחרי פעולה' }).click()
    await wait('.moment-options>label input:checked')
    await snap('options')
    await click('סיום', dialog)
    await wait('.moment-hub')
    await snap('hub')
    await click('עריכה', dialog)
    await click('הסרת הקיצור נוף וצבעים', dialog)
    await click('נעיצת תצוגת השורות', dialog)
    await wait('.moment-tile[aria-label="הסרת הקיצור תצוגת השורות"]')
    await click('סיום', dialog)
    await click('תצוגת השורות', dialog)
    await wait('.flow-editor[data-section="1"]')
    await snap('editor')
    await tap('.moment-return')
    await click('כל ההגדרות', dialog)
    await wait('.pref-search input')
    await dialog.getByRole('searchbox').fill('גלויות')
    await wait('.settings-hub .tick')
    await close()
    await snap('today')
    await page.locator('.kc-list tr').filter({ hasText: 'תרגול שפה' }).locator('.kc-check').click()
    await wait('.hero [data-lights="5"]')
    await click('ביטול', page.locator('.toast'))
    await wait('.hero [data-lights="4"]')
    await click('מה עשיתי היום')
    await wait('.post-art')
    assert.deepEqual(await page.locator('.post-figures b').allTextContents(), ['4', '14', '5'])
    await snap('card')
    await download('day')
    await click('יום קודם', dialog)
    await wait('.dialog-head [aria-label="יום הבא"]:enabled')
    await click('יום הבא', dialog)
    await tap('.post-week')
    await wait('.post-days')
    await download('week')
    await snap('week-card')
    await tap('.post-links button')
    await wait('.moment-art')
    await close()
    await wait('.post-days')
    await close()
    await nav('טבלה')
    await wait('.moment-summary')
    await snap('board')
    await tap('.moment-day')
    await wait('.week-day .day-panel')
    await click('סיכום היום', page.locator('.day-panel'))
    await wait('.post-art')
    await close()
    await click('חודש', page.locator('.kc-range'))
    await click('סיכום היום', page.locator('.day-panel'))
    await wait('.post-art')
    await close()
    await snap('calendar')
    await nav('יומן')
    await wait('.book-card .moment-steps')
    await snap('journal')
    await tap('.book-card .moment-steps button')
    await wait('.book-card [aria-label="המשך מעמוד 61"]')
    assert.match(await page.locator('.book-card').first().innerText(), /42–60/)
    await click('ביטול', page.locator('.toast'))
    await wait('.book-card [aria-label="המשך מעמוד 56"]')
    await click('המשך מעמוד 56')
    await page.locator('.in-place input[type=number]').fill('64')
    await click('שמירה', page.locator('.in-place'))
    await wait('.book-card [aria-label="המשך מעמוד 65"]')
    await click('ביטול', page.locator('.toast'))
    await wait('.book-card [aria-label="המשך מעמוד 56"]')
    await tap('.kc-add')
    await wait('dialog[open]')
    await close()
    await nav('נתונים')
    await wait('.moment-graph')
    assert.equal(await page.locator('.moment-graph button').count(), 7)
    await snap('stats')
    const height = () => page.locator('.flow-stats').evaluate((el) => el.offsetHeight)
    const before = await height()
    await click('תרשים טבעת')
    await wait('.flow-wheel')
    assert.ok(Math.abs((await height()) - before) <= 1)
    await click('גרף עמודות')
    await tap('.flow-row')
    await wait('.flow-row[aria-pressed=true]')
    assert.ok(
      await page
        .locator('.moment-graph button')
        .evaluateAll((cols) => cols.every((col) => col.querySelectorAll('i:not([data-rest])').length <= 1)),
    )
    await click('כל הפעילויות', page.locator('.chart-tools'))
    await click('חודשי')
    await wait('.moment-graph[data-period=month]')
    await tap('.moment-graph button')
    await wait('.moment-graph[data-period=week]')
    await tap('.flow-chart')
    await wait('.report-grid')
    assert.equal(await page.locator('.flow-stats').count(), 0)
    await tap('.flow-chart')
    await wait('.flow-stats')
    await page.reload()
    await wait('.flow.moment-board')
    await page.setViewportSize({ width: 320, height: 600 })
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await click('הגדרות')
    await wait('.moment-tile[aria-label="תצוגת השורות"]')
    await wait('.moment-hub [data-moving=false]')
    await snap('narrow')
    await click('רגעים', dialog)
    await tap('.moment-options .moment-cover')
    await wait('.moment-options .moment-cover[aria-pressed=false]')
    await click('סיום', dialog)
    await wait('.nw-map')
    await close()
    await nav('נתונים')
    await wait('.moment-graph')
    assert.equal(await page.locator('.flow-chart').count(), 0)
    assert.deepEqual(errors, [])
    console.log(
      'Moments guest: opt-in, pinned controls, undo, two PNGs, calendar, journal, charts, persistence, reduced motion and opt-out OK',
    )
  } catch (error) {
    if (folder) await page.screenshot({ path: folder + '/moments-error.png' })
    console.error('Moments browser errors', errors)
    throw error
  } finally {
    await page.close()
  }
}
