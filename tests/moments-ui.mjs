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
  try {
    await page.goto(url)
    await wait('.flow .kc-guest')
    await wait('.hero .hz-scene[data-lights="4"]')
    await page.evaluate(() => document.fonts.ready)
    await click('הגדרות')
    await snap('settings')
    await close()
    await nav('טבלה')
    await wait('.win-period')
    await snap('board')
    await tap('.moment-day')
    await wait('.week-day .day-panel')
    await click('סיכום היום', page.locator('.day-panel'))
    await wait('dialog .day-story')
    await close()
    await click('חודש', page.locator('.kc-range'))
    await click('סיכום היום', page.locator('.day-panel'))
    await wait('dialog .day-story')
    await close()
    await snap('calendar')
    await nav('יומן')
    await wait('.book-card')
    await snap('journal')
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
    await page.reload()
    await wait('.flow .kc-tabs')
    await page.setViewportSize({ width: 320, height: 600 })
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await click('הגדרות')
    await wait('.nw-map-scene [data-moving=false]')
    await snap('narrow')
    await close()
    await nav('נתונים')
    await wait('.moment-graph')
    assert.deepEqual(errors, [])
    console.log(
      'Moments guest: day panel, summary, calendar, reading, charts, persistence and reduced motion OK',
    )
  } catch (error) {
    if (folder) await page.screenshot({ path: folder + '/moments-error.png' })
    console.error('Moments browser errors', errors)
    throw error
  } finally {
    await page.close()
  }
}
