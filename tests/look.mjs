import { chromium } from 'playwright-core'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
const browser = await chromium.launch({
  channel: process.env.BROWSER_CHANNEL || 'chrome',
  headless: true,
})
try {
  const p = await browser.newPage({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 })
  p.on('console', (m) => {
    if (m.type() !== 'log' || m.text().length < 100) console.log(m.type(), m.text().slice(0, 200))
  })
  p.on('pageerror', (e) => console.log(e))
  await p.goto(pathToFileURL(resolve('dist/Switchyard.html')).href)
  await p.locator('#loading').waitFor({ state: 'detached', timeout: 6000 })
  async function shot(id, w, h) {
    if (w) await p.setViewportSize({ width: w, height: h })
    await p.waitForTimeout(426)
    await p.screenshot({ path: 'build/' + id + '.png' })
  }
  await shot('desktop')
  await shot('laptop', 1366, 768)
  await shot('phone', 390, 844)
  await shot('landscape', 844, 390)
  await shot('tablet', 820, 1180)
  await p.setViewportSize({ width: 1280, height: 800 })
  await p.click('#maps')
  await shot('selection')
  await p.locator('.islands button').nth(1).click()
  await shot('autumn')
  await p.click('#maps')
  await p.locator('.islands button').nth(2).click()
  await shot('winter')
  await p.click('#maps')
  await p.locator('.islands button').nth(3).click()
  await shot('sunset')
  await p.click('#help')
  await shot('instructions')
} finally {
  await browser.close()
}
