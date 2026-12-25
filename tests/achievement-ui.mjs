import assert from 'node:assert/strict'

// The empty browser context gets its own disposable demo, including on the live site.
export async function exerciseAchievements(browser, url, saveImage) {
  const page = await browser.newPage({
    viewport: { width: 375, height: 812 },
    locale: 'he-IL',
    hasTouch: true,
    isMobile: true,
    timezoneId: 'Asia/Jerusalem',
  })
  const errors = []
  page.on('pageerror', (e) => errors.push(String(e)))
  page.setDefaultTimeout(12000)
  const modal = page.locator('dialog:visible').last()
  const button = (name, root = page) => root.getByRole('button', { name, exact: true })
  const click = (name, root) => button(name, root).click()
  const close = async () => {
    await click('סגירה', modal)
    await modal.waitFor({ state: 'detached' })
  }
  const check = page.locator('.kc-list tr').filter({ hasText: 'תרגול שפה' }).locator('.kc-check')
  const title = page.locator('.win-title')
  try {
    await page.goto(url)
    await title.waitFor()
    assert.equal((await page.locator('.kc-guest').count()) > 0, true)
    assert.match(await title.innerText(), /השלמתי 4 פעילויות/)
    const names = page.locator('.kc-list .kc-name strong')
    const order = await names.allTextContents()
    await check.click()
    await title.getByText('5', { exact: true }).waitFor()
    assert.deepEqual(await names.allTextContents(), order)
    await click('מה עשיתי היום')
    // The story opens in the page. Finished work leads, and partial effort is listed too.
    const story = page.locator('.hero-story')
    await story.waitFor()
    assert.equal(await modal.count(), 0)
    assert.equal(await page.locator('.hero-week button').count(), 7)
    assert.equal(await story.locator('.win-row').count(), 6)
    assert.equal(await story.locator('.win-row .disc[data-part]').count(), 1)
    assert.match(await story.innerText(), /14 עמודים/)
    await story.getByPlaceholder('משפט אחד מספיק').fill('היה בוקר טוב')
    await click('שמירה', story)
    await story.locator('.keep-saved').getByText('היה בוקר טוב').waitFor()
    await click('הרגעים שלי השבוע', story)
    const [file] = await Promise.all([page.waitForEvent('download'), click('שמירת תמונה', modal)])
    assert.equal(await file.failure(), null)
    assert.match(file.suggestedFilename(), /\.png$/)
    if (saveImage) await file.saveAs(saveImage)
    await close()
    await page.reload()
    await title.getByText('5', { exact: true }).waitFor()
    await check.click()
    await title.getByText('4', { exact: true }).waitFor()
    await page.reload()
    await title.waitFor()
    assert.match(await title.innerText(), /השלמתי 4 פעילויות/)
    await click('הפעלת סטופר · תרגול שפה')
    await page.locator('.hz-clock').waitFor()
    await page.locator('.hz-clock').getByRole('button', { name: 'השהיה' }).click()
    await page.locator('.hz-clock').getByRole('button', { name: 'המשך' }).waitFor()
    assert.match(await page.locator('.kc-list .hz-time').innerText(), /00:[0-5]\d/)
    await click('טבלה', page.locator('.kc-tabs'))
    await page.locator('.win-period').waitFor()
    await click('יומן', page.locator('.kc-tabs'))
    assert.match(await page.locator('.reading-win').innerText(), /14 עמודים היום/)
    await click('נתונים', page.locator('.kc-tabs'))
    await page.locator('.reports .moment-graph').waitFor()
    assert.equal(await page.locator('.report-item').count(), 6)
    assert.deepEqual(errors, [])
    console.log('Achievement totals, order, summary, weekly PNG, inline clock and tabs OK')
  } finally {
    await page.close()
  }
}
