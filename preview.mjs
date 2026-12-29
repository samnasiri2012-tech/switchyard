import { chromium } from 'playwright-core'
import { writeFileSync } from 'node:fs'
import { crc32, deflateSync, inflateSync } from 'node:zlib'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { Dispatch } from './src/dispatch.mjs'
import { maps } from './src/network.mjs'
const width = 1024,
  height = 672,
  seed = 0xbeef
// APNG chunks are standard PNG chunks with a sequence number on each
// animation control block and subsequent image data block.
const pack = (n, bytes = 4) => {
  const b = Buffer.alloc(bytes)
  b.writeUIntBE(n, 0, bytes)
  return b
}
const chunk = (type, payload) => {
  const data = Buffer.concat([Buffer.from(type), payload])
  return Buffer.concat([pack(payload.length), data, pack(crc32(data))])
}
const chunks = [
  Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
  chunk('IHDR', Buffer.concat([pack(width), pack(height), Buffer.from([8, 6, 0, 0, 0])])),
  chunk('acTL', Buffer.concat([pack(151), pack(0)])),
]
let seq = 0
const browser = await chromium.launch({ channel: 'chrome' })
try {
  const p = await browser.newPage({ viewport: { width, height }, offline: true })
  await p.addInitScript((seed) => {
    Math.random = () => seed / 4294967296
    const raf = window.requestAnimationFrame.bind(window)
    const orig = performance.now.bind(performance)
    let now = 0,
      frame
    window.requestAnimationFrame = (cb) => (cb.name === 'animate' ? ((frame = cb), 1) : raf(cb))
    window.step = (switches, start) => {
      if (start) {
        document.querySelector('#audio').click()
        document.querySelector('#speed').click()
        document.querySelector('#play').click()
      }
      for (const i of switches) document.querySelectorAll('.switch')[i].click()
      now += 80
      frame(now)
      for (const a of document.getAnimations()) {
        if (a.playState === 'running') a.pause()
        a.currentTime = (a.currentTime || 0) + 80
      }
    }
    performance.now = () => (frame ? now : orig())
  }, seed)
  await p.goto(pathToFileURL(resolve('dist/Switchyard.html')).href)
  await p.locator('#loading').waitFor({ state: 'detached' })
  const converter = await browser.newPage()
  await converter.goto(pathToFileURL(resolve('build/sail.webp')).href)
  await converter.evaluate(
    ({ width: w, height: h }) => {
      const c = document.createElement('canvas')
      c.width = w
      c.height = h
      const ctx = c.getContext('2d', { willReadFrequently: true })
      let old
      window.compress = async (b64) => {
        const img = new Image()
        img.src = 'data:image/png;base64,' + b64
        await img.decode()
        ctx.drawImage(img, 0, 0)
        const im = ctx.getImageData(0, 0, w, h)
        const pixels = new Uint32Array(im.data.buffer)
        const copy = pixels.slice()
        // Keep exactly the changed pixels. Fully transparent pixels leave
        // the previous rendered frame intact under APNG's OVER blend.
        if (old) {
          for (let i = 0; i < pixels.length; i++) {
            if (old[i] === pixels[i]) pixels[i] = 0
          }
        }
        old = copy
        ctx.putImageData(im, 0, 0)
        return c.toDataURL('image/png').split(',')[1]
      }
    },
    { width, height },
  )
  const game = new Dispatch(maps[0], false, seed)
  game.toggle()
  for (let i = 0; i < 151; i++) {
    const switches = []
    if (i >= 6) {
      game.map.keys.forEach((edge, j) => {
        const next = game.trains.find((t) => t.route.at(-1) === edge)
        if (
          next &&
          edge.length - next.d < 2.95 &&
          !edge.out[game.gates[j]].targets.includes(next.goal)
        ) {
          switches.push(j)
          game.switch(j)
        }
      })
      game.step(0.16)
    }
    await p.evaluate(([edges, start]) => window.step(edges, start), [switches, i === 6])
    const png = await p.screenshot()
    if (i % 25 === 0) {
      writeFileSync('build/demo' + i + '.png', png)
      console.log('Frame', i, game.good, 'delivered', game.errors, 'errors')
    }
    const b = Buffer.from(
      await converter.evaluate((b64) => window.compress(b64), png.toString('base64')),
      'base64',
    )
    const payload = []
    if (b[24] !== 8 || b[25] !== 6) throw Error('Expected RGBA8')
    for (let pos = 8; pos < b.length;) {
      const size = b.readUInt32BE(pos)
      const tag = b.subarray(pos + 4, pos + 8).toString()
      if (tag === 'IDAT') payload.push(b.subarray(pos + 8, pos + 8 + size))
      pos += 12 + size
    }
    chunks.push(
      chunk(
        'fcTL',
        Buffer.concat([
          pack(seq++),
          pack(width),
          pack(height),
          Buffer.alloc(8),
          pack(i === 0 ? 760 : i === 150 ? 470 : 80, 2),
          pack(1000, 2),
          Buffer.from([0, i === 0 ? 0 : 1]),
        ]),
      ),
    )
    const data = deflateSync(inflateSync(Buffer.concat(payload)), { level: 6 })
    chunks.push(i === 0 ? chunk('IDAT', data) : chunk('fdAT', Buffer.concat([pack(seq++), data])))
  }
  chunks.push(chunk('IEND', Buffer.alloc(0)))
  const bytes = Buffer.concat(chunks)
  writeFileSync('dist/Switchyard-preview.png', bytes)
  console.log('Preview bytes', bytes.length)
  const test = await converter.evaluate(async (b64) => {
    const data = Uint8Array.from(atob(b64), (x) => x.charCodeAt(0))
    const decoder = new ImageDecoder({ data, type: 'image/png' })
    await decoder.tracks.ready
    const count = decoder.tracks.selectedTrack.frameCount
    const canvas = document.createElement('canvas')
    canvas.width = 1024
    canvas.height = 672
    const ctx = canvas.getContext('2d')
    for (let i = 0; i < count; i++) {
      const { image } = await decoder.decode({ frameIndex: i })
      if (i === 100) ctx.drawImage(image, 0, 0)
      image.close()
    }
    return { count, frame: canvas.toDataURL().split(',')[1] }
  }, bytes.toString('base64'))
  writeFileSync('build/decoded-preview.png', Buffer.from(test.frame, 'base64'))
  console.log(test.count + ' frames decoded')
} finally {
  await browser.close()
}
