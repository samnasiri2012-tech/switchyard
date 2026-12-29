import { chromium } from 'playwright-core'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
const browser = await chromium.launch({
  channel: process.env.BROWSER_CHANNEL || 'chrome',
  headless: true,
})
try {
  const p = await browser.newPage({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 })
  p.on('pageerror', (e) => console.log(e))
  await p.goto(pathToFileURL(resolve('dist/Switchyard.html')).href)
  await p.locator('#loading').waitFor({ state: 'detached', timeout: 8500 })
  await p.click('#play')
  console.log(
    await p.evaluate(async () => {
      const now = performance.now()
      const samples = []
      let last = now
      while (last - now < 3800) {
        const t = await new Promise((r) => requestAnimationFrame(r))
        samples.push(t - last)
        last = t
      }
      const sorted = samples.sort((a, b) => a - b)
      return {
        fps: (samples.length * 1000) / (last - now),
        p50: sorted[Math.floor(sorted.length * 0.5)],
        p95: sorted[Math.floor(sorted.length * 0.95)],
        max: sorted.at(-1),
        memory: performance.memory?.usedJSHeapSize,
      }
    }),
  )
  await p.screenshot({ path: 'build/running.png' })
} finally {
  await browser.close()
}
