// Exercise the actual bundled file, with an offline browser and a deterministic
// animation clock. The dispatcher below sends ordinary button clicks.
import assert from 'node:assert/strict'
import { chromium } from 'playwright-core'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { Dispatch } from '../src/dispatch.mjs'
import { maps } from '../src/network.mjs'
const file = pathToFileURL(resolve(process.argv[2] || 'dist/Switchyard.html')).href
const browser = await chromium.launch({
  channel: process.env.BROWSER_CHANNEL || 'chrome',
  headless: true,
})
const errors = []
const net = []
const seed = 0xbeef
const step = 0.12
const plan = (map, seconds = 130) => {
  const game = new Dispatch(map, false, seed)
  const changes = []
  game.toggle()
  for (let tick = 0; !game.done && tick < seconds / step; tick++) {
    const switches = []
    map.keys.forEach((e, i) => {
      const next = game.trains.find((t) => t.route.at(-1) === e)
      if (!next || e.length - next.d > 2.1) return
      if (!e.out[game.gates[i]].targets.includes(next.goal)) {
        game.switch(i)
        switches.push(i)
      }
    })
    game.step(step)
    changes.push(switches)
  }
  return changes
}
const track = (p) => {
  p.on('pageerror', (e) => errors.push(e.message))
  p.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text().slice(0, 180))
  })
  p.on('request', (r) => {
    if (/^https?:/.test(r.url())) net.push(r.url())
  })
  p.setDefaultTimeout(7500)
}
try {
  const p = await browser.newPage({ viewport: { width: 920, height: 624 }, offline: true })
  track(p)
  await p.addInitScript((seed) => {
    Math.random = () => seed / 4294967296
    let now = 10000,
      frame
    const raf = window.requestAnimationFrame.bind(window)
    window.requestAnimationFrame = (cb) => (cb.name === 'animate' ? ((frame = cb), 1) : raf(cb))
    window.advance = (n) => {
      for (let i = 0; i < n; i++) {
        now += 120
        frame(now)
      }
    }
    const real = performance.now.bind(performance)
    performance.now = () => (frame ? now : real())
  }, seed)
  const play = () => p.locator('#play').innerText()
  const click = (sel) => p.locator(sel).click()
  const heading = () => p.locator('#modalHeading').innerText()
  const stepFrames = (n) => p.evaluate((n) => window.advance(n), n)
  const waitArt = async () => {
    await p.waitForFunction(
      () => {
        const c = document.querySelector('#board')
        return (
          !document.querySelector('#loading') &&
          c.getContext('2d').getImageData(c.width / 2, c.height / 2, 1, 1).data[3] > 0
        )
      },
      null,
      { polling: 100 },
    )
  }
  await p.goto(file)
  await waitArt()
  assert.equal(await play(), 'Start shift')
  await click('#audio')
  assert.equal(await p.getAttribute('#audio', 'aria-label'), 'Turn sounds on')
  await p.reload()
  await waitArt()
  assert.equal(await p.getAttribute('#audio', 'aria-label'), 'Turn sounds on')
  await p.keyboard.press('1')
  assert.match(await p.locator('.switch').first().getAttribute('aria-label'), /· red circle\./)
  await p.keyboard.press('Space')
  assert.equal(await play(), 'Pause')
  await stepFrames(24)
  await click('#help')
  assert.equal(await heading(), 'How to play')
  await stepFrames(65)
  assert.equal(await play(), 'Resume')
  await click('#ok')
  assert.equal(await play(), 'Pause')
  await p.keyboard.press('p')
  assert.equal(await play(), 'Resume')
  await click('#speed')
  assert.equal(await p.innerText('#speed'), '2×')
  await p.keyboard.press('s')
  assert.equal(await p.innerText('#speed'), '0.5×')
  await p.keyboard.press('s')
  await click('#zoom')
  assert.ok(await p.isVisible('#fit'))
  await click('#fit')
  await click('#restart')
  await click('#cancel')
  assert.equal(await play(), 'Resume')
  await click('#restart')
  await click('#confirm')
  assert.equal(await play(), 'Start shift')
  console.log('Play, pause, restart, help, keyboard, speed, zoom and sound persistence OK')
  for (let i = 0; i < 4; i++) {
    await waitArt()
    assert.equal(await p.innerText('#place'), maps[i].name)
    await click('#play')
    const actions = plan(maps[i])
    await p.evaluate((changes) => {
      const buttons = [...document.querySelectorAll('.switch')]
      for (const list of changes) {
        for (const index of list) buttons[index].click()
        window.advance(1)
      }
      window.advance(10)
    }, actions)
    assert.equal(await heading(), 'Perfect shift!')
    assert.equal(await p.innerText('#delivered'), String(maps[i].total))
    assert.equal(await p.locator('.stars svg').count(), 3)
    if (i === 0) await p.screenshot({ path: 'build/perfect.png' })
    await click('#continue')
    console.log('Perfect shift in ' + maps[i].name)
  }
  await click('#maps')
  assert.equal(await p.locator('.medal svg').count(), 12)
  await click('#endlessMode')
  await p.locator('.islands button').first().click()
  await waitArt()
  assert.match(await p.innerText('#target'), /∞/)
  await click('#play')
  await stepFrames(420)
  assert.equal(await heading(), 'End of the line')
  await click('#alternate')
  assert.ok(await p.locator('.medal').count())
  await click('#shiftMode')
  await p.locator('.islands button').first().click()
  await waitArt()
  await click('#play')
  await stepFrames(450)
  assert.equal(await heading(), 'Out of hearts')
  await click('#continue')
  assert.equal(await play(), 'Start shift')
  console.log('Loss, replay, medals and endless records OK')
  const touch = await browser.newPage({
    viewport: { width: 360, height: 780 },
    isMobile: true,
    hasTouch: true,
    offline: true,
  })
  track(touch)
  await touch.goto(file)
  await touch.locator('#loading').waitFor({ state: 'detached' })
  await touch.locator('.switch').first().tap()
  assert.match(await touch.locator('.switch').first().getAttribute('aria-label'), /· red circle\./)
  await touch.tap('#play')
  await touch.tap('#play')
  assert.equal(await touch.innerText('#play'), 'Resume')
  await touch.tap('#restart')
  await touch.tap('#confirm')
  for (const [width, height] of [
    [320, 568],
    [390, 844],
    [844, 390],
    [1280, 720],
    [800, 1200],
  ]) {
    await touch.setViewportSize({ width, height })
    await touch.waitForTimeout(290)
    const clipped = await touch.evaluate(() =>
      [...document.querySelectorAll('button')]
        .filter((b) => {
          const r = b.getBoundingClientRect()
          return (
            r.width && (r.left < 0 || r.top < 0 || r.right > innerWidth || r.bottom > innerHeight)
          )
        })
        .map((b) => b.id || b.className),
    )
    assert.deepEqual(clipped, [], width + 'x' + height)
  }
  console.log('Touch controls, narrow screens and rotation OK')
  assert.deepEqual(errors, [])
  assert.deepEqual(net, [])
  console.log('No uncaught errors or network requests')
} finally {
  if (errors.length) console.log(errors)
  await browser.close()
}
