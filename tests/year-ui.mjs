import assert from 'node:assert/strict'

// My year, sharing a win and the month as an album, on the demonstration account.
export async function exerciseYear(browser, url) {
  const page = await browser.newPage({
    viewport: { width: 411, height: 860 },
    locale: 'he-IL',
    timezoneId: 'Asia/Jerusalem',
    isMobile: true,
    hasTouch: true,
    reducedMotion: 'reduce',
  })
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.setDefaultTimeout(10000)
  // The phone's share sheet cannot open here, so what it is given is kept instead.
  await page.addInitScript(() => {
    window.given = []
    navigator.canShare = (data) => !!data.files?.length
    navigator.share = async (data) => {
      const image = await createImageBitmap(data.files[0])
      const bytes = new Uint8Array(await crypto.subtle.digest('SHA-1', await data.files[0].arrayBuffer()))
      window.given.push({
        keys: Object.keys(data),
        type: data.files[0].type,
        size: data.files[0].size,
        width: image.width,
        height: image.height,
        print: bytes.join(),
      })
    }
  })
  const click = (name, root = page) => root.getByRole('button', { name, exact: true }).click()
  const nav = (name) => click(name, page.locator('.kc-tabs'))
  const fits = async (name) =>
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), name)
  const story = page.locator('.year-window')
  const sheet = page.locator('.share-sheet')
  const share = async () => {
    const before = await page.evaluate(() => window.given.length)
    await sheet.locator('.share-main:not(:disabled)').click()
    await page.waitForFunction((n) => window.given.length > n, before)
    return page.evaluate(() => window.given.at(-1))
  }
  await page.goto(url)
  await page.locator('.kc-tabs').waitFor()

  // The year opens over the numbers, turns by a tap or a key, and never by itself.
  await nav('נתונים')
  await page.locator('.year-entry, .year-row').first().click()
  await story.waitFor()
  const pages = await story.locator('.year-page').count()
  assert.ok(pages >= 4)
  const at = (key) => story.locator(`.year-stage[data-page="${key}"]`).waitFor()
  await at('cover')
  await story.locator('.year-pages').click({ position: { x: 40, y: 420 } })
  await at('days')
  assert.match(await story.locator('.year-days').innerText(), /ימים פעילים/)
  await story.locator('.year-pages').click({ position: { x: 380, y: 700 } })
  await at('cover')
  for (let i = 1; i < pages; i++) {
    await page.keyboard.press('ArrowLeft')
    await story
      .locator('.year-steps')
      .and(page.locator(`:has(i:nth-child(${i + 1})[data-on])`))
      .waitFor()
  }
  await at('summary')

  // The picture is ready before the tap, and nothing private is on it until it is chosen.
  await click('שיתוף', story)
  assert.equal(
    await sheet.locator('[role=switch]').count(),
    await sheet.locator('[aria-checked=false]').count(),
  )
  const plain = await share()
  assert.deepEqual(
    [plain.keys.join(), plain.type, plain.width, plain.height],
    ['files', 'image/png', 1080, 1920],
  )
  assert.ok(plain.size > 20000)
  await sheet.getByRole('switch', { name: 'שמות הפעילויות' }).click()
  const named = await share()
  assert.notEqual(named.print, plain.print)
  await sheet.getByRole('button', { name: 'ריבוע לצ׳אט' }).click()
  const square = await share()
  assert.deepEqual([square.width, square.height], [1080, 1080])
  const [file] = await Promise.all([page.waitForEvent('download'), click('שמירה', sheet)])
  assert.match(file.suggestedFilename(), /^Ketzev-\d{4}\.png$/)
  // A closed share sheet is a choice, never an error.
  await page.evaluate(() => {
    navigator.share = () => Promise.reject(new DOMException('', 'AbortError'))
  })
  await sheet.locator('.share-main').click()
  assert.doesNotMatch(await sheet.locator('.share-note').innerText(), /לא נפתח/)
  await fits('year')
  // Back closes the picture first, and only then the year.
  await page.keyboard.press('Escape')
  await sheet.waitFor({ state: 'detached' })
  assert.equal(await story.count(), 1)
  await click('סגירה', story)
  await story.waitFor({ state: 'detached' })

  // The album is another way to see the same month, and opens the same day.
  await nav('טבלה')
  await page.locator('.kc-range').getByRole('button', { name: 'חודש' }).click()
  await page.locator('.kc-month').waitFor()
  await click('אלבום')
  const active = page.locator('.album button[data-active]')
  await active.first().waitFor()
  assert.equal(await page.locator('.kc-month').count(), 0)
  assert.equal(await page.locator('.album button svg').count(), await active.count())
  assert.match(await page.locator('.album-line').innerText(), /ב\S+ · /)
  const label = await active.first().getAttribute('aria-label')
  await active.first().click()
  await page.getByRole('region', { name: label.split(' · ')[0], exact: true }).waitFor()
  assert.equal(await page.locator('dialog').count(), 0)
  await fits('album')
  await page.reload()
  await nav('טבלה')
  await page.locator('.kc-range').getByRole('button', { name: 'חודש' }).click()
  await active.first().waitFor()
  await click('לוח')
  await page.locator('.kc-month').waitFor()
  assert.deepEqual(errors, [])
  await page.context().close()
  console.log('My year, a shared picture without names by default, and the month album OK')
}
