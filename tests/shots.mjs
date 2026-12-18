import { chromium } from 'playwright'
import { createApp } from '../server/app.mjs'
import { once } from 'node:events'
const server = createApp(':memory:')
server.listen(0, '127.0.0.1')
await once(server, 'listening')
const browser = await chromium.launch({ channel: 'chromium' })
try {
  const page = await browser.newPage()
  page.on('pageerror', (err) => console.error(err))
  page.on('console', (msg) => {
    if (msg.type() === 'error') console.error(msg.text())
  })
  await page.goto('http://127.0.0.1:' + server.address().port)
  await page.waitForSelector('.sheet', { timeout: 5000 })
  await page.evaluate(() => document.fonts.ready)
  for (const dim of process.argv.slice(2)) {
    const [w, h, action] = dim.split('x')
    await page.setViewportSize({ width: +w, height: +h })
    if (action === 'layout' || action === 'count') {
      await page.locator('.layout-btn').click()
      if (action === 'count') {
        await page.getByRole('button', { name: 'מונה', exact: true }).click()
        await page.getByText('רצף ביצועים', { exact: true }).click()
        await page.getByText('אחוז השלמה', { exact: true }).click()
        await page.locator('dialog .primary').click()
        await page.waitForSelector('.counter')
      }
    }
    if (action === 'progress' || action === 'tasks') {
      await page.locator('.tool-title').click()
      await page.getByRole('button', { name: action === 'tasks' ? 'משימות' : 'התקדמות', exact: true }).click()
      await page.waitForSelector('.' + action + '-tool')
    }
    if (action === 'add') await page.locator('.add').click()
    if (action === 'entry') await page.locator('tr .activity').nth(3).click()
    if (action === 'close') await page.keyboard.press('Escape')
    if (action === 'timer') await page.locator('.start').first().click()
    if (action === 'stats') await page.getByRole('button', { name: 'סטטיסטיקה', exact: true }).click()
    if (action === 'month') await page.getByRole('button', { name: 'חודשי' }).click()
    if (action === 'track') await page.getByRole('button', { name: 'המעקב שלי', exact: true }).click()
    await page.waitForTimeout(220)
    console.log(dim, await page.evaluate(() => [document.body.scrollWidth, document.body.scrollHeight]))
    await page.screenshot({
      path: (process.env.SHOT_DIR || 'artifacts') + '/' + dim + '.png',
      fullPage: true,
    })
  }
} finally {
  await browser.close()
  server.close()
}
