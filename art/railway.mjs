import { TAU, tint } from './model.mjs'
import { TONES, SEA } from '../src/network.mjs'

const cream = 0xffefce,
  navy = 0x284058
export function track(m, edge, random) {
  const count = Math.round(edge.length / 0.31)
  const span = edge.length / count
  for (let i = 0; i < count; i++) {
    const { x, z, a } = edge.at((i + 0.5) * span)
    const b = m.group(x, 0, z, a)
    b.box(0, 0.026, 0, span * 1.1, 0.1, 0.95, 0x956842)
    b.box(0, 0.062, 0, span * 1.1, 0.06, 0.88, 0xb8895b)
    b.box(0, 0.116, 0, 0.152, 0.106, 1.05, tint(0x75462f, 0.92 + 0.15 * random()))
    for (let s of [-1, 1]) {
      b.box(0, 0.184, s * 0.323, span * 1.14, 0.127, 0.097, 0x3e474b)
      b.box(0, 0.253, s * 0.323, span * 1.14, 0.033, 0.098, 0xd7d8c8)
      if (random() < 0.63)
        b.ball(
          random() * 0.22 - 0.11,
          0.058,
          s * (0.55 + random() * 0.05),
          0.068,
          0.048,
          0.045,
          0xada083,
        )
    }
  }
  if (edge.stop) {
    const { x, z, a } = edge.at(edge.length)
    const end = m.group(x, 0, z, a)
    for (let s of [-1, 1]) {
      end.beam([-0.28, 0.25, s * 0.31], [0.05, 0.63, s * 0.31], 0.13, 0x543a2e)
      end.box(0.06, 0.46, s * 0.31, 0.11, 0.44, 0.12, 0x573f34)
    }
    end.box(0, 0.63, 0, 0.14, 0.16, 1.12, 0xb04b30, 0.025)
    for (let i of [-1, 1]) end.box(-0.008, 0.63, i * 0.31, 0.145, 0.165, 0.22, cream)
  }
}
export function bridge(m, edge, start = 0, end = 1) {
  const n = Math.ceil(((end - start) * edge.length) / 0.25)
  const span = ((end - start) * edge.length) / n
  for (let i = 0; i < n; i++) {
    const { x, z, a } = edge.at(edge.length * start + (i + 0.5) * span)
    const b = m.group(x, 0, z, a)
    b.box(0, -0.076, 0, span * 0.965, 0.156, 1.34, i % 2 ? 0xa0653d : 0xb77348)
    for (let s of [-1, 1]) {
      b.box(0, -0.21, s * 0.46, span * 1.17, 0.23, 0.21, 0x814325)
      b.box(0, 0.026, s * 0.64, span * 1.15, 0.095, 0.095, 0xe29b5d)
      if (i % 5 === 0) {
        b.cyl(0, -0.56, s * 0.57, 0.12, 0.155, 1.36, 0x82462c, 8)
        b.cyl(0, 0.08, s * 0.57, 0.132, 0.132, 0.095, 0x593929, 8)
        b.cyl(0, 0.14, s * 0.57, 0.1, 0.1, 0.037, 0xf5bd7f, 8)
      }
    }
  }
}

function cottage(b, roof, w = 2.2, depth = 1.38, h = 1.11, station = false) {
  const trim = tint(roof, 0.72)
  b.box(0, h / 2, 0, w, h, depth, cream, 0.033)
  b.box(0, 0.095, 0, w + 0.035, 0.19, depth + 0.025, trim)
  for (let s of [-1, 1]) {
    for (let j of [-1, 1]) b.box(s * (w / 2 - 0.055), h / 2, (j * depth) / 2, 0.095, h, 0.095, trim)
    b.triangle(
      [(s * w) / 2, h - 0.05, -depth / 2],
      [(s * w) / 2, h - 0.05, depth / 2],
      [(s * w) / 2, h + 0.54, 0],
      cream,
    )
    const r = b.group(0, h + 0.25, s * depth * 0.265, 0, 1, s * 0.57)
    r.box(0, -0.064, 0, w + 0.38, 0.095, depth * 0.7, 0x69402e)
    r.box(0, 0.032, 0, w + 0.42, 0.118, depth * 0.714, roof, 0.04)
    const n = Math.round(w / 0.245)
    for (let j = -n; j <= n; j += 2)
      r.box((j * (w + 0.2)) / 2 / n, 0.096, 0, 0.042, 0.054, depth * 0.705, tint(roof, 1.08), 0.018)
    b.box((s * w) / 2, h * 0.57, 0, 0.078, 0.56, 0.47, 0xfffcdd)
    b.box((s * w) / 2, h * 0.57, 0, 0.082, 0.44, 0.38, navy)
    b.box((s * w) / 2, h * 0.57, 0, 0.09, 0.04, 0.39, cream)
    b.box((s * w) / 2, h * 0.57, 0, 0.092, 0.47, 0.03, cream)
  }
  b.box(0, h + 0.515, 0, w + 0.49, 0.122, 0.16, tint(roof, 0.86), 0.045)
  b.box(-w * 0.32, h + 0.51, -0.26, 0.28, 0.7, 0.25, 0xad5a3e)
  b.box(-w * 0.32, h + 0.845, -0.26, 0.34, 0.12, 0.31, 0x83452f)
  b.box(-w * 0.32, h + 0.91, -0.26, 0.17, 0.028, 0.13, 0x402c28)
  for (let side of [-1, 1]) {
    const x = side * w * 0.295
    b.box(x, 0.65, depth / 2, 0.5, 0.61, 0.09, 0xffffff)
    b.box(x, 0.65, depth / 2 + 0.058, 0.395, 0.5, 0.048, navy)
    b.box(x, 0.65, depth / 2 + 0.087, 0.037, 0.5, 0.024, cream)
    b.box(x, 0.65, depth / 2 + 0.088, 0.4, 0.034, 0.024, cream)
    b.box(x, 0.345, depth / 2 + 0.063, 0.55, 0.073, 0.15, trim)
  }
  b.box(0, 0.42, depth / 2, 0.44, 0.88, 0.13, trim)
  b.box(0, 0.57, depth / 2 + 0.069, 0.267, 0.335, 0.04, navy)
  b.ball(-0.14, 0.34, depth / 2 + 0.084, 0.038, 0.038, 0.038, 0xffcc66, 1)
  if (station) {
    const awning = b.group(0, h - 0.008, depth / 2 + 0.265, 0, 1, 0.2)
    awning.box(0, 0, 0, w + 0.4, 0.091, 0.67, roof, 0.026)
    for (let i = -5; i <= 5; i++)
      awning.box(i * 0.228, 0.041, 0.018, 0.114, 0.044, 0.66, i % 2 ? cream : tint(roof, 1.12))
    for (let s of [-1, 1])
      b.box(s * (w / 2 + 0.055), 0.486, depth / 2 + 0.51, 0.066, 1, 0.072, 0x683e33)
  }
}
export function station(m, edge) {
  const [x, z] = edge.end,
    c = TONES[edge.key].roof
  const p = m.group(x - 0.8, 0, z - 1.855)
  p.box(0, 0.115, 0, 3.8, 0.26, 2.1, 0x9a8d7a, 0.08)
  p.box(0, 0.26, 0, 3.84, 0.12, 2.16, 0xe1caaa, 0.055)
  p.box(0, 0.326, 0.96, 3.75, 0.026, 0.072, 0xffefbc)
  for (let i = -6; i <= 6; i++) p.box(i * 0.29, 0.325, 0.8, 0.013, 0.018, 0.48, 0xbdaa8e)
  cottage(p.group(0.03, 0.318, -0.23), c, 2.22, 1.38, 1.11, true)
  const lamp = p.group(-1.6, 0.32, 0.57)
  lamp.cyl(0, 0.66, 0, 0.048, 0.068, 1.34, navy, 8)
  lamp.cyl(0, 1.36, 0, 0.19, 0.136, 0.33, 0x1ffe595, 6)
  lamp.cyl(0, 1.58, 0, 0.045, 0.244, 0.19, navy, 6)
  lamp.cyl(0, 1.175, 0, 0.145, 0.092, 0.066, navy, 6)
  p.box(1.47, 0.54, 0.24, 0.5, 0.46, 0.54, 0xb87c44, 0.036)
  for (let i of [-1, 1]) p.box(1.47 + i * 0.168, 0.54, 0.24, 0.045, 0.475, 0.554, 0x72482c)
}

export function tunnel(m, start) {
  const { x, z, a } = start
  const b = m.group(x, 0, z, a)
  const stone = 0x757175,
    brick = 0xb6aca0
  b.box(-0.33, 0.464, 0, 0.59, 1.16, 2.32, stone)
  b.box(0.016, 0.54, 0, 0.16, 1.21, 1.53, 0x252731)
  b.box(0.107, 0.54, 0, 0.02, 1.145, 1.4, 0x131924)
  b.group(0.088, 1.04, 0, 0, 1, 0, Math.PI / 2).cyl(0, 0, 0, 0.77, 0.77, 0.092, 0x192132, 24)
  for (let s of [-1, 1]) {
    for (let j = 0; j < 4; j++)
      b.box(0.044, 0.14 + j * 0.272, s * 0.971, 0.52, 0.264, 0.435, j % 2 ? brick : 0xa59f96, 0.035)
    b.box(0.05, 1.045, s * 0.99, 0.69, 0.156, 0.56, 0xd3c5a6, 0.024)
    b.box(0.06, 0.135, s * 1.02, 0.715, 0.36, 0.598, 0x8c8170, 0.04)
  }
  for (let j = -6; j <= 6; j++) {
    const angle = (Math.PI * j) / 13
    const g = b.group(0, 1.07, 0, 0, 1, angle)
    g.box(-0.21, 1, 0, 0.65, 0.56, 0.312, stone)
    g.box(
      0.113,
      0.98,
      0,
      j === 0 ? 0.68 : 0.49,
      j === 0 ? 0.541 : 0.419,
      0.248,
      j === 0 ? 0xffe6b3 : j % 2 ? brick : 0xa59f96,
      0.024,
    )
  }
}

export function lighthouse(parent, x, z, scale = 1) {
  const b = parent.group(x, 0, z, 0.47, scale)
  b.cyl(0, 0.19, 0, 0.86, 0.92, 0.4, 0xa29580, 12)
  b.cyl(0, 0.38, 0, 0.79, 0.78, 0.13, 0xfaf0d5, 12)
  const red = 0xe54432
  for (let i = 0; i < 5; i++) {
    b.cyl(
      0,
      0.69 + i * 0.54,
      0,
      0.707 - (i + 1) * 0.056,
      0.707 - i * 0.056,
      0.55,
      i % 2 ? red : cream,
      16,
    )
    if (i === 2 || i === 4) {
      b.box(0.017, 0.64 + i * 0.54, 0.655 - i * 0.056, 0.16, 0.29, 0.12, navy, 0.051)
      b.box(0.655 - i * 0.056, 0.64 + i * 0.54, -0.003, 0.12, 0.29, 0.16, navy, 0.051)
    }
  }
  b.box(0, 0.71, 0.65, 0.34, 0.65, 0.15, 0x73432a, 0.05)
  b.cyl(0, 3.19, 0, 0.71, 0.55, 0.201, navy, 16)
  b.cyl(0, 3.31, 0, 0.67, 0.67, 0.075, 0xfff9da, 16)
  b.cyl(0, 3.61, 0, 0.354, 0.354, 0.595, 0x1ffda6d, 10)
  for (let j = 0; j < 12; j++) {
    const g = b.group(0, 0, 0, (j * TAU) / 12)
    g.box(0.614, 3.48, 0, 0.04, 0.36, 0.045, navy)
    g.box(0.602, 3.65, 0, 0.045, 0.045, 0.344, navy)
    if (j % 2 === 0) g.box(0.343, 3.61, 0, 0.055, 0.61, 0.06, navy)
  }
  b.cyl(0, 3.965, 0, 0.18, 0.526, 0.32, red, 12)
  b.cyl(0, 4.23, 0, 0.045, 0.075, 0.306, navy, 8)
  b.ball(0, 4.42, 0, 0.089, 0.092, 0.089, 0xffb52b, 1)
  cottage(b.group(-1.09, 0.025, -0.05, -0.205, 0.67), red)
}

export function windmill(parent, x, z, scale) {
  const m = parent.group(x, 0, z, 0.31, scale)
  m.cyl(0, 1.22, 0, 0.595, 1.02, 2.45, 0xf4dab3, 10)
  m.cyl(0, 0.33, 0, 0.935, 1.02, 0.65, 0xb15b3c, 10)
  m.box(0, 0.49, 0.933, 0.446, 0.966, 0.128, 0x633f2c)
  m.cyl(0, 2.79, 0, 0.114, 0.855, 0.891, 0xb4412b, 10)
  m.box(0, 2.18, 0.625, 0.25, 0.25, 0.94, 0x52382c)
  for (let j = 0; j < 4; j++) {
    const arm = m.group(0, 2.22, 1.12, 0, 1, 0, 0.617 + (j * Math.PI) / 2)
    arm.box(0.965, 0, 0, 2, 0.084, 0.085, 0x743c1f)
    arm.box(1.354, 0.187, 0, 1.24, 0.311, 0.054, cream)
    for (let i = 0; i < 6; i++) arm.box(0.755 + i * 0.241, 0.186, 0, 0.038, 0.343, 0.066, 0xad7742)
  }
  m.ball(0, 2.22, 1.177, 0.194, 0.194, 0.157, 0x683b25, 1)
}
export function dock(parent, x, z, yaw = 0) {
  const b = parent.group(x, SEA, z, yaw)
  for (let i = 0; i < 11; i++)
    b.box(i * 0.255, 0.457, 0, 0.239, 0.102, 1.135, i % 3 === 0 ? 0xd1965f : 0xc9864e, 0.025)
  for (let s of [-1, 1]) {
    b.box(1.26, 0.306, 0.426 * s, 2.876, 0.197, 0.183, 0x814c2a)
    for (let i = 0; i <= 2; i++) {
      b.cyl(i * 1.274, 0.28, s * 0.538, 0.1, 0.121, 0.94, 0x916238, 8)
      b.cyl(i * 1.274, 0.756, s * 0.538, 0.105, 0.111, 0.048, 0xf2bc82, 8)
    }
  }
  b.box(1.93, 0.74, 0.12, 0.422, 0.473, 0.44, 0xc57039, 0.047)
  for (let i of [-1, 1]) b.box(1.93 + i * 0.133, 0.74, 0.12, 0.037, 0.485, 0.451, 0x804332)
}
