import { Model, TAU, tint } from './model.mjs'
import { render, png } from './raster.mjs'
import { TONES } from '../src/network.mjs'
import { mkdirSync } from 'node:fs'

const vertical = process.argv.includes('--vertical')
const dark = 0x203042,
  black = 0x172237,
  gold = 0xffbb33,
  cream = 0xffedc1,
  white = 0xfffce9
function axle(m, x, y, z, r, depth, c, n = 16) {
  m.group(x, y, z, 0, 1, Math.PI / 2).cyl(0, 0, 0, r, r, depth, c, n, true)
}
function wheels(m, c, engine) {
  m.box(0, 0.625, 0, 1.972, 0.212, 1.027, dark, 0.084)
  m.box(0, 0.748, 0, 2.035, 0.112, 1.059, tint(c, 0.73), 0.035)
  for (const s of [-1, 1]) {
    for (const x of engine ? [-0.635, -0.024, 0.59] : [-0.601, 0.601]) {
      axle(m, x, 0.478, s * 0.404, 0.252, 0.18, black)
      axle(m, x, 0.478, s * 0.493, 0.188, 0.064, c)
      axle(m, x, 0.478, s * 0.532, 0.082, 0.08, gold)
    }
    if (engine) m.box(0, 0.457, s * 0.577, 1.33, 0.059, 0.044, cream, 0.014)
    m.box(s * 0.979, 0.617, 0, 0.115, 0.093, 0.37, black, 0.019)
  }
}
function engine(m, c) {
  wheels(m, c, true)
  const cabin = m.group(-0.552, 0.765, 0)
  cabin.box(0, 0.389, 0, 0.793, 0.879, 0.99, c, 0.06)
  for (const s of [-1, 1]) {
    cabin.box(0, 0.487, s * 0.483, 0.608, 0.464, 0.064, cream, 0.055)
    cabin.box(0, 0.491, s * 0.511, 0.495, 0.344, 0.064, dark, 0.046)
    cabin.box(0.01, 0.492, s * 0.551, 0.045, 0.36, 0.028, cream)
    cabin.box(s * 0.377, 0.503, 0, 0.081, 0.423, 0.765, black, 0.052)
  }
  cabin.box(0, 0.847, 0, 1.06, 0.125, 1.24, black, 0.049)
  cabin.box(0, 0.925, 0, 1.027, 0.149, 1.184, c, 0.073)
  cabin.box(0, 1.001, 0, 0.74, 0.026, 0.833, tint(c, 1.098), 0.013)
  const b = m.group(0.286, 1.013, 0, 0, 1, 0, -Math.PI / 2)
  b.cyl(0, 0, 0, 0.448, 0.448, 1.201, c, 20, true)
  for (const i of [-0.32, 0.236]) b.cyl(0, i, 0, 0.454, 0.454, 0.078, gold, 20, true)
  b.cyl(0, 0.566, 0, 0.438, 0.46, 0.181, dark, 20, true)
  b.cyl(0, 0.668, 0, 0.339, 0.366, 0.083, black, 20, true)
  b.cyl(0, 0.717, 0, 0.193, 0.193, 0.063, gold, 16, true)
  b.cyl(0, 0.754, 0, 0.118, 0.123, 0.064, 0x1fff9ae, 16, true)
  m.cyl(0.606, 1.511, 0, 0.166, 0.134, 0.425, black, 12)
  m.cyl(0.606, 1.706, 0, 0.222, 0.145, 0.2, dark, 12)
  m.cyl(0.606, 1.82, 0, 0.233, 0.22, 0.094, gold, 12)
  m.cyl(0.606, 1.877, 0, 0.175, 0.162, 0.026, black, 12)
  m.cyl(0.108, 1.459, 0, 0.121, 0.156, 0.186, 0xf5a123, 12)
  m.ball(0.108, 1.538, 0, 0.125, 0.11, 0.125, gold, 1, true)
  m.box(1.015, 0.616, 0, 0.157, 0.171, 1.188, c, 0.049)
  for (let s of [-1, 1]) m.box(1.111, 0.626, s * 0.399, 0.062, 0.107, 0.166, cream, 0.013)
}
function coach(m, c) {
  wheels(m, c, false)
  m.box(0, 1.064, 0, 1.957, 0.734, 1.022, c, 0.102)
  for (let i = -1; i <= 1; i++) {
    m.box(i * 0.596, 1.152, 0, 0.53, 0.413, 1.044, cream, 0.053)
    m.box(i * 0.596, 1.168, 0, 0.421, 0.295, 1.066, dark, 0.047)
  }
  m.box(0, 0.934, 0, 1.871, 0.072, 1.069, gold, 0.013)
  m.box(0, 1.422, 0, 2.044, 0.129, 1.162, tint(c, 0.749), 0.046)
  m.box(0, 1.507, 0, 2.026, 0.167, 1.129, c, 0.078)
  m.box(0, 1.578, 0, 1.883, 0.102, 0.828, tint(c, 1.05), 0.049)
}

function boat(m) {
  m.box(0, 0.1, 0, 1.96, 0.367, 0.811, 0x93492b, 0.167)
  m.box(0, 0.253, 0, 2.032, 0.176, 0.841, cream, 0.081)
  m.box(-0.066, 0.332, 0, 1.787, 0.078, 0.672, 0xbb7447, 0.036)
  m.cyl(-0.091, 1.292, 0, 0.033, 0.052, 2.123, 0x865235, 8)
  m.triangle([-0.142, 2.215, 0], [-0.142, 0.629, 0], [-0.942, 0.629, 0.021], 0xffb12c)
  const a = [-0.037, 2.179, 0.036],
    b = [1.01, 0.571, 0.063],
    d = [-0.037, 0.603, 0.162],
    center = [0.296, 1.047, 0.284]
  m.triangle(a, b, center, white)
  m.triangle(a, d, center, cream)
  m.triangle(d, b, center, white)
  m.triangle([-0.091, 2.36, 0], [-0.091, 2.151, 0], [-0.535, 2.261, 0], 0xe44c2f)
}

function atlas(name, make) {
  const scale = vertical ? 42 : 68
  const w = 3 * scale,
    h = w
  const result = new Uint8ClampedArray(w * h * 4 * 39)
  for (let i = 0; i < 39; i++) {
    const m = new Model()
    make(m.group(0, 0, 0, ((i - 19) * TAU) / 90 + (vertical ? Math.PI / 2 : 0)))
    const { pixels } = render(m, {
      width: 3,
      height: 3,
      center: vertical ? -0.548 : -0.77,
      scale,
      aa: 2,
      vertical,
    })
    for (let j = 0; j < h; j++)
      result.set(
        pixels.subarray(j * w * 4, (j + 1) * w * 4),
        ((Math.floor(i / 13) * h + j) * w * 13 + (i % 13) * w) * 4,
      )
  }
  png('build/' + (vertical ? 'v' : '') + name + '.png', 13 * w, 3 * h, result)
}
mkdirSync('build', { recursive: true })
for (const [i, t] of TONES.entries()) {
  if (process.argv[2] && process.argv[2] !== '--vertical' && process.argv[2] != i) continue
  console.time(t.name)
  atlas('engine' + i, (m) => engine(m, t.roof))
  atlas('coach' + i, (m) => coach(m, t.roof))
  console.timeEnd(t.name)
}
const m = new Model()
boat(m.group(0, 0, 0, 0.36))
const boatImage = render(m, { width: 3, height: 3, scale: 92, center: -0.74 })
png('build/sail.png', boatImage.width, boatImage.height, boatImage.pixels)
