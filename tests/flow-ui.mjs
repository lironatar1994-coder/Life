import assert from 'node:assert/strict'

export async function exerciseFlow(browser, url, folder) {
  const page = await browser.newPage({
    viewport: { width: 375, height: 812 },
    locale: 'he-IL',
    timezoneId: 'Asia/Jerusalem',
    isMobile: true,
    hasTouch: true,
  })
  const errors = []
  page.on('pageerror', (error) => errors.push(String(error)))
  page.setDefaultTimeout(10000)
  const modal = page.locator('dialog:visible').last()
  const find = (name, root = page) => root.getByRole('button', { name, exact: true })
  const click = (name, root = page) => find(name, root).click()
  const nav = (name) => click(name, page.locator('.kc-tabs'))
  const wait = (selector) => page.locator(selector).first().waitFor()
  const snap = async (name) => {
    assert.equal(await page.evaluate(() => document.body.scrollWidth <= innerWidth), true, name)
    if (folder) {
      await page.waitForTimeout(330)
      await page.screenshot({ path: folder + '/live-' + name + '.png' })
    }
  }
  try {
    await page.goto(url)
    await wait('.flow .kc-guest')
    await wait('.hero .hz-scene[data-lights="4"]')
    await page.evaluate(() => document.fonts.ready)
    await snap('home')
    await page.locator('.kc-list tr').filter({ hasText: 'תרגול שפה' }).locator('.kc-check').click()
    await wait('.hero .hz-scene[data-lights="5"]')
    // Every completion joins its day in the header, and the glass that is still filling fills its tile.
    assert.equal(await page.locator('.hero-day[aria-current] .hero-lights i').count(), 5)
    assert.equal(await page.locator('.kc-list tr[data-part]').count(), 1)
    await click('מה עשיתי היום')
    await wait('.hero-story .win-row')
    await snap('summary')
    await click('סגירה', page.locator('.hero-story'))
    assert.equal(await page.locator('.hero-story').count(), 0)
    await nav('טבלה')
    await wait('.win-period.flow-scene')
    await snap('week')
    await click('חודש', page.locator('.kc-range'))
    await wait('.kc-month[data-heat] .heat-dots')
    await page.locator('.kc-month>button').first().click()
    await wait('.day-panel .win-chip')
    assert.equal(await page.locator('.kc-month>button').first().getAttribute('aria-pressed'), 'true')
    await page.locator('.day-panel .win-chip').first().click()
    await wait('.day-panel .in-place form')
    assert.equal(await page.locator('dialog:visible').count(), 0)
    await click('סגירה', page.locator('.day-panel .in-place'))
    await snap('month')
    await nav('יומן')
    await snap('journal')
    assert.ok((await page.locator('.diary-day').count()) > 5)
    await click('חיפוש וסינון ביומן')
    await page.getByRole('searchbox').fill('אטומיים')
    assert.equal(await page.locator('.book-card').count(), 1)
    await click('חיפוש וסינון ביומן')
    await click('המשך מעמוד 56')
    await page.locator('.in-place input').fill('60')
    await click('שמירה', page.locator('.in-place'))
    await find('המשך מעמוד 61').waitFor()
    const book = await page.locator('.book-card').first().innerText()
    for (const part of ['19 עמודים', '42–60', '35', 'קפה']) assert.ok(book.includes(part), book)
    await nav('נתונים')
    await wait('.moment-graph')
    await snap('stats')
    await page.locator('.moment-graph button:enabled').first().click()
    await wait('.win-report .day-panel .win-chip')
    await click('תרשים טבעת')
    const wheel = await page.locator('.flow-wheel').boundingBox()
    await page.mouse.click(wheel.x + wheel.width * 0.82, wheel.y + wheel.height * 0.18)
    await wait('.flow-row[aria-pressed=true]')
    await page.locator('.flow-center').click()
    await page.locator('.flow-row').first().click()
    await wait('.flow-row[aria-pressed=true]')
    assert.ok((await page.locator('.flow-center').innerText()).includes('%'))
    await page.locator('.flow-center').click()
    assert.equal(await page.locator('.flow-center span').innerText(), 'השלמות')
    await click('החלפת מדד לפי פעילות')
    assert.equal(await page.locator('.flow-center span').innerText(), 'שעות פעילות')
    await page.locator('.report-item .icon').first().click()
    await wait('.report-item .in-place .story-head')
    await click('הגדרות')
    await snap('settings')
    await click('סגירה', modal)
    await page.reload()
    await wait('.flow .kc-tabs')
    await nav('היום')
    await wait('.hero .hz-scene[data-lights="5"]')
    await nav('יומן')
    await find('המשך מעמוד 61').waitFor()
    await page.setViewportSize({ width: 320, height: 606 })
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await click('הגדרות')
    await wait('.nw-map-scene [data-moving=false]')
    assert.ok(await modal.evaluate((el) => el.scrollWidth <= el.clientWidth))
    await snap('narrow')
    assert.deepEqual(errors, [])
    console.log(
      'Flow demo: guest, check, landscape, calendar, reading, time, ring, settings, persistence and reduced motion OK',
    )
  } finally {
    await page.close()
  }
}
