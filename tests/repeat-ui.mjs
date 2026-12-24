import assert from 'node:assert/strict'

export async function exerciseRepeats(browser, url, folder) {
  const page = await browser.newPage({
    viewport: { width: 390, height: 844 },
    locale: 'he-IL',
    timezoneId: 'Asia/Jerusalem',
    isMobile: true,
    hasTouch: true,
  })
  const errors = []
  page.on('pageerror', (e) => errors.push(String(e)))
  page.setDefaultTimeout(10000)
  const button = (name, root = page) => root.getByRole('button', { name, exact: true })
  const click = (name, root) => button(name, root).click()
  const dialog = page.locator('dialog')
  const row = page.locator('.kc-list tr').filter({ hasText: 'אימון' })
  const count = (n) => row.locator('.session-counter').getByText(String(n), { exact: true }).waitFor()
  const snap = async (name) => {
    assert.ok(await page.evaluate(() => document.body.scrollWidth <= innerWidth))
    if (folder) await page.screenshot({ path: folder + '/' + name + '.png', animations: 'disabled' })
  }
  try {
    await page.goto(url)
    await page.locator('.kc-guest:visible').first().waitFor()
    await row.locator('.kc-name').click()
    // Details open under the row. The full editor is one tap further.
    const place = page.locator('.place-row .in-place')
    await click('עריכה', place)
    await click('עד 3', dialog)
    await dialog.locator('.session-hint').waitFor()
    await snap('editor')
    await click('שמירת שינויים', dialog)
    await count(1)
    await click('הפחתת ביצוע · אימון')
    await count(0)
    await row.locator('.kc-check[aria-pressed=false]').waitFor()
    await row.locator('.kc-check').click()
    await count(1)
    await row.locator('.kc-check[aria-pressed=true]').waitFor()
    await page.locator('.hz-scene[data-lights="4"]').waitFor()
    await click('הוספת ביצוע · אימון')
    await count(2)
    await snap('day')
    await page.setViewportSize({ width: 320, height: 680 })
    await click('הוספת ביצוע · אימון')
    await count(3)
    assert.ok(await button('הוספת ביצוע · אימון').isDisabled())
    await page.locator('.hz-scene[data-lights="4"]').waitFor()
    await snap('narrow')
    await page.reload()
    await count(3)
    await row.locator('.kc-check').click()
    await place.locator('.session-total button[aria-pressed=true]').filter({ hasText: '3' }).waitFor()
    await snap('detail')
    // The row stays live while its details are open, and typing survives a tap on it.
    await place.locator('textarea').fill('סט אחרון קצר')
    await click('הפחתת ביצוע · אימון')
    await place.locator('.session-total button[aria-pressed=true]').filter({ hasText: '2' }).waitFor()
    assert.equal(await place.locator('textarea').inputValue(), 'סט אחרון קצר')
    // Closing the row by accident keeps the sentence for the next time it opens.
    await row.locator('.kc-name').click()
    await place.waitFor({ state: 'detached' })
    await row.locator('.kc-name').click()
    assert.equal(await place.locator('textarea').inputValue(), 'סט אחרון קצר')
    await click('שמירה', place)
    await place.waitFor({ state: 'detached' })
    await count(2)
    await click('טבלה', page.locator('.kc-tabs'))
    const weekly = page.locator('.kc-week tr').filter({ hasText: 'אימון' }).locator('.current-day .kc-check')
    await weekly.getByText('2').waitFor()
    await weekly.click()
    await weekly.getByText('3').waitFor()
    await snap('week')
    await click('היום', page.locator('.kc-tabs'))
    await click('הוספת פעילות')
    await dialog.locator('[name=name]').fill('מתיחות')
    await click('עד 2', dialog)
    await snap('create')
    await click('הוספה', dialog)
    await click('הוספת ביצוע · מתיחות')
    await page.locator('.hz-scene[data-lights="5"]').waitFor()
    await click('הוספת ביצוע · מתיחות')
    await page
      .locator('.kc-list tr')
      .filter({ hasText: 'מתיחות' })
      .locator('.session-counter b')
      .filter({ hasText: '2' })
      .waitFor()
    assert.deepEqual(errors, [])
    console.log(
      'Repeat sessions in a separate demo: edit, create, daily, weekly, correction and persistence OK',
    )
  } finally {
    await page.close()
  }
}
