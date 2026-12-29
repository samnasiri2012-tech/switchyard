import { TAU, tint } from './model.mjs'
import { SEA, random } from '../src/network.mjs'
import { track, station, bridge, tunnel, lighthouse, windmill, dock } from './railway.mjs'

const shape = (cx, cz, w, d, n = 13, rng = () => 0.5) =>
  Array.from({ length: n }, (_, i) => {
    const t = (TAU * i) / n
    return [
      cx + w * Math.cos(t) * (0.923 + rng() * 0.151),
      cz + d * Math.sin(t) * (0.94 + rng() * 0.125),
    ]
  })
function smooth(p, f = 0.19) {
  const out = []
  for (let i = 0; i < p.length; i++) {
    const [x, z] = p[i],
      [xx, zz] = p[(i + 1) % p.length]
    out.push([x + (xx - x) * f, z + (zz - z) * f], [xx - (xx - x) * f, zz - (zz - z) * f])
  }
  return out
}
function inside(x, z, p) {
  let on = false
  for (let i = 0; i < p.length; i++) {
    const [a, b] = p[i],
      [c, d] = p[(i + 1) % p.length]
    if (b > z !== d > z && x < ((c - a) * (z - b)) / (d - b) + a) on = !on
  }
  return on
}

const settings = [
  {
    turf: 0x9aca58,
    sides: 0x719f4c,
    stone: 0xba8861,
    sand: 0xf5c575,
    rock: 0x8b8880,
    tree: [0x186c57, 0x20844e, 0x338c50, 0x4c9e46],
    leaf: [0x82bd3b, 0xf5ad33, 0x50ac57, 0xeb7236],
  },
  {
    turf: 0xd9b74e,
    sides: 0xb2853c,
    stone: 0xa86346,
    sand: 0xe9aa67,
    rock: 0x9c745d,
    tree: [0x477340, 0x457647, 0x617639, 0x2d6842],
    leaf: [0xc9442e, 0xf8951b, 0xe66b24, 0xec4337],
  },
  {
    turf: 0xe1ecf5,
    sides: 0x9cc4cf,
    stone: 0x727d94,
    sand: 0xafcdd4,
    rock: 0x7d8ba5,
    tree: [0x25566a, 0x29716c, 0x2c6466, 0x396785],
    leaf: [0x7cc0ac, 0x78a9c5, 0x84b9d1, 0x58ab89],
  },
  {
    turf: 0xbfcf69,
    sides: 0x909a49,
    stone: 0xbb7d64,
    sand: 0xffcf80,
    rock: 0xa58a80,
    tree: [0x308166, 0x2b7663, 0x4f8966, 0x539443],
    leaf: [0xe45253, 0xff9191, 0xee7879, 0xf9a83b],
  },
]

export function landscape(m, map, index) {
  const rng = random(27318 + index)
  const pal = settings[index],
    snowy = index === 2
  const pick = (a) => a[Math.floor(rng() * a.length)]
  const rand = (a, b) => a + (b - a) * rng()
  const coast = [],
    keepOut = [],
    plants = []
  function reserve(x, z, r) {
    keepOut.push([x, z, r])
  }
  function rock(x, y, z, r) {
    m.group(x, y, z, rng() * TAU).ball(
      0,
      0,
      0,
      r,
      r * rand(0.55, 1.1),
      r * rand(0.73, 1.31),
      tint(pal.rock, rand(0.87, 1.22)),
      rng() < 0.4 ? 1 : 0,
    )
  }
  function bush(x, y, z, r) {
    const c = pick(index === 1 ? pal.leaf : pal.tree)
    for (let i = 0; i < 3; i++) {
      const s = r * rand(0.51, 1.04)
      m.ball(
        x + (rng() - 0.5) * r,
        y + s * 0.373,
        z + (rng() - 0.5) * r,
        s,
        s * 0.892,
        s,
        tint(c, rand(1.05, 1.35)),
        1,
      )
    }
  }
  function tree(x, y, z, s, pine = true) {
    const b = m.group(x, y, z, rng() * TAU, s)
    b.cyl(0, 0.468, 0, 0.088, 0.144, 0.946, 0x714431, 8)
    if (pine) {
      const c = pick(pal.tree)
      for (let j = 0; j < 3; j++) {
        const r = 0.57 - j * 0.098
        b.cyl(
          0,
          0.931 + j * 0.463,
          0,
          j === 2 ? 0.014 : 0.115,
          r,
          0.942,
          tint(c, 0.882 + j * 0.122),
          9,
        )
        if (snowy)
          b.cyl(0, 1.04 + j * 0.463, 0, j === 2 ? 0.003 : 0.051, r * 0.845, 0.81, pal.turf, 9)
      }
    } else {
      const c = pick(pal.leaf)
      b.ball(0, 1.27, 0, 0.69, 0.88, 0.664, c, 1)
      b.ball(0.358, 1.105, 0.188, 0.411, 0.489, 0.45, tint(c, 0.917), 1)
      b.ball(-0.33, 1.147, -0.151, 0.486, 0.592, 0.438, tint(c, 1.045), 1)
    }
  }
  function fence(x, z, yaw, n, s = 0.745) {
    const b = m.group(x, 0, z, yaw)
    for (let j = 0; j <= n; j++) {
      b.box(s * j, 0.258, 0, 0.104, 0.562, 0.104, 0xa06a37, 0.018)
      b.box(s * j, 0.546, 0, 0.113, 0.053, 0.113, 0xeabc7d, 0.011)
      if (j < n)
        for (let k = 0; k < 2; k++)
          b.box(s * (j + 0.5), 0.185 + k * 0.2, 0, s, 0.083, 0.045, 0xda9b57)
    }
  }
  function land(poly) {
    const outline = smooth(poly)
    coast.push(outline)
    m.slab(outline, SEA - 0.153, -0.644, pal.sand, 0.205)
    m.slab(outline, SEA + 0.15, -0.149, pal.stone, 0.146)
    m.slab(outline, -0.322, -0.047, pal.sides, 0.131)
    m.slab(outline, -0.211, 0.002, pal.turf, 0.084)
    for (let i = 0; i < outline.length; i++) {
      const [x, z] = outline[i],
        [a, b] = outline[(i + 1) % outline.length]
      const count = Math.floor(Math.hypot(a - x, b - z) / 0.413)
      for (let j = 0; j <= count; j++) {
        const f = (j + 0.21) / (count + 1)
        const px = x + (a - x) * f,
          pz = z + (b - z) * f
        if (rng() < 0.645)
          m.group(px, -0.48, pz, Math.atan2(b - z, a - x)).box(
            0,
            0,
            0,
            rand(0.24, 0.57),
            rand(0.413, 0.783),
            rand(0.275, 0.52),
            tint(pal.stone, rand(0.83, 1.19)),
            0.072,
          )
        if (rng() < 0.14)
          rock(px + rand(-0.43, 0.43), SEA + 0.066, pz + rand(-0.53, 0.53), rand(0.2, 0.48))
      }
    }
  }
  function peak(x, z, y, r, h, cap = true) {
    const b = m.group(x, y, z, rand(0, TAU))
    b.cyl(0, h * 0.445, 0, r * 0.66, r, h * 1.12, tint(pal.rock, rand(0.93, 1.19)), 8)
    if (cap) {
      b.cyl(0, h, 0, r * 0.648, r * 0.686, 0.217, pal.sides, 8)
      b.cyl(0, h + 0.075, 0, r * 0.585, r * 0.69, 0.128, pal.turf, 8)
    }
    reserve(x, z, r)
  }

  if (index === 0) {
    land([
      [-13.73, -0.6],
      [-13.15, -3.35],
      [-11.3, -4.6],
      [-10.22, -7.42],
      [-7.05, -8.13],
      [-4.47, -7.19],
      [-4.16, -5.24],
      [-2.65, -4.82],
      [-2.61, -2.36],
      [0.48, -1.23],
      [2.92, -2.43],
      [4.67, -1.81],
      [6.36, -3.48],
      [9.33, -4.19],
      [12.15, -4.17],
      [13.93, -2.21],
      [13.44, 0.68],
      [11.52, 2.38],
      [9.28, 2.32],
      [7.81, 1.96],
      [6.68, 3.54],
      [4.56, 4.412],
      [2.7, 4.014],
      [1.68, 5.77],
      [-1.71, 5.55],
      [-3, 4.22],
      [-5.65, 4.87],
      [-6.3, 6.74],
      [-9.41, 7.57],
      [-12.56, 6.22],
      [-12.11, 4.32],
      [-13.992, 2.92],
    ])
    land([
      [-0.67, -5.035],
      [0.298, -7.32],
      [2.54, -9.41],
      [6.54, -9.98],
      [8.49, -8.08],
      [8.04, -6.11],
      [6.17, -4.84],
      [2.96, -4.43],
      [1.02, -4.12],
    ])
    land([
      [5.47, 6.64],
      [7.15, 4.16],
      [9.23, 3.59],
      [11.725, 3.877],
      [12.977, 6.16],
      [11.92, 8.48],
      [9.142, 9.428],
      [6.67, 8.99],
    ])
    bridge(m, map.tracks[0], 0.217, 0.56)
    bridge(m, map.tracks[2], 0.164, 0.655)
    lighthouse(m, -8.97, 5.165, 0.907)
    reserve(-9.46, 4.94, 1.801)
    dock(m, -7.88, 6.82, 1.201)
    fence(-6.202, 3.46, -0.173, 4)
    fence(1.65, -4.91, -0.028, 3)
    fence(8.908, 1.04, 0.061, 4)
    fence(-9.37, -2.73, -0.32, 3)
    peak(-8.66, -5.65, 0, 2.161, 1.36)
    tree(-8.34, 1.43, -5.51, 1.09)
    tree(-9.46, 1.43, -5.31, 0.72)
    rock(-8.44, 1.524, -4.82, 0.33)
    peak(-6.48, -5.93, 0, 1.306, 0.716)
    tree(-6.45, 0.801, -5.92, 0.887)
    peak(-11.19, -3.91, 0, 1.72, 1.94)
    tree(-11.34, 2, -4.027, 0.894)
    tree(-10.52, 1.984, -3.714, 0.637)
    tree(4.09, 0, -1.139, 1.268)
    tree(4.99, 0, -1.65, 0.894)
    reserve(4.38, -1.514, 1)
  } else if (index === 1) {
    land([
      [-14.3, -2.17],
      [-12.63, -6.68],
      [-9.47, -7.527],
      [-7.09, -6.19],
      [-5.32, -7.44],
      [-1.84, -7.84],
      [0.45, -6.05],
      [1, -3.047],
      [3.62, -2.7],
      [5.35, -1.16],
      [5.57, 0.026],
      [3.92, 2.44],
      [2.46, 4.126],
      [3.012, 5.62],
      [0.96, 6.72],
      [-1.287, 6.88],
      [-2.49, 8.84],
      [-6.14, 9.33],
      [-10.7, 7.8],
      [-11.45, 5.5],
      [-10.617, 3.1],
      [-13.13, 1.453],
    ])
    land([
      [2.93, -7.41],
      [3.68, -10.51],
      [6.306, -11.72],
      [9.01, -11.53],
      [12.15, -9.45],
      [11.39, -6.42],
      [13.66, -5.08],
      [14.12, -2.43],
      [13.81, 2.32],
      [12.44, 4.71],
      [11.07, 5.42],
      [11.67, 8.31],
      [9.45, 9.95],
      [5.26, 10.06],
      [3.36, 8.68],
      [4.53, 6.81],
      [6.32, 5.04],
      [5.98, 3.141],
      [7.21, 1.7],
      [6.74, -1.47],
      [5.92, -4.67],
    ])
    for (const [k, s, e] of [
      [2, 0.09, 0.535],
      [1, 0.21, 0.67],
      [3, 0.055, 0.668],
      [0, 0.041, 0.72],
    ])
      bridge(m, map.tracks[k], s, e)
    windmill(m, -7.3, 6.06, 1.132)
    reserve(-7.3, 6.06, 2.052)
    dock(m, -10.424, 4.13, 2.866)
    fence(-8.69, 7.82, 0.1, 6)
    fence(-9.3, 3.72, -0.44, 4)
    fence(5.36, -6.774, -0.1, 5)
    fence(8.17, 4.02, 0.08, 4)
    peak(-9.47, -5.52, 0, 1.711, 1.33)
    tree(-9.46, 1.396, -5.44, 1.104, false)
    peak(-6.86, -4.07, 0, 1.959, 0.924)
    tree(-6.8, 1.024, -4.24, 1.047)
    peak(11.02, -7.84, 0, 1.243, 1.087)
    tree(11.03, 1.162, -7.89, 1.006, false)
  } else if (index === 2) {
    land([
      [-14.69, -1.013],
      [-11.26, -5.817],
      [-11.57, -7.48],
      [-7.8, -9.945],
      [-3.73, -8.93],
      [-3.28, -6.958],
      [-1.497, -6.26],
      [1.01, -6.99],
      [1.754, -4.33],
      [0.273, -2.69],
      [1.44, 0.097],
      [4.63, 0.994],
      [4.98, 2.72],
      [3.51, 4.368],
      [5.04, 6.63],
      [4.191, 9.56],
      [-0.654, 10.33],
      [-4.53, 8.531],
      [-5.103, 6.44],
      [-8.37, 7.754],
      [-10.37, 6.848],
      [-10.49, 4.53],
      [-13.983, 3.76],
    ])
    land([
      [1.27, -8.01],
      [3.53, -10.93],
      [7.65, -11.613],
      [9.36, -9.36],
      [8.83, -7],
      [6.54, -6.397],
      [2.33, -6.536],
    ])
    land([
      [4.093, -1.389],
      [6.41, -4.376],
      [9.12, -6.18],
      [12.49, -6.231],
      [14.06, -4.18],
      [13.384, -0.32],
      [12.06, 0.448],
      [13.723, 3.735],
      [13.2, 6.091],
      [11.22, 7.701],
      [7.78, 7.427],
      [6.46, 5.048],
      [8.37, 2.749],
      [6.68, 0.125],
    ])
    bridge(m, map.tracks.C, 0.204, 1)
    bridge(m, map.tracks[2], 0, 0.47)
    bridge(m, map.tracks[3], 0, 0.752)
    bridge(m, map.tracks[0], 0.07, 0.62)
    for (const [x, z, r, h] of [
      [-8.47, -6.9, 2.96, 2.82],
      [-10.67, -4.57, 2.29, 1.32],
      [-6.53, -3.58, 2.25, 1.153],
      [-5.414, -6.78, 1.624, 1.61],
      [10.363, 0.985, 1.08, 1.492],
    ]) {
      peak(x, z, 0, r, h)
      tree(x, h + 0.12, z, 1.061)
      tree(x + 0.453, h + 0.132, z + 0.352, 0.697)
    }
    dock(m, -7.77, 6.869, 1.416)
    fence(-10.34, 4.515, 0.197, 5)
    fence(8.337, -1.75, 0.12, 4)
  } else {
    land([
      [-15.46, -0.32],
      [-15.22, -5.436],
      [-13.044, -7.32],
      [-9.33, -7.951],
      [-8.35, -5.433],
      [-6.29, -3.561],
      [-4.531, -6.48],
      [-1.647, -6.742],
      [0.631, -4.417],
      [0.523, -0.101],
      [1.991, 2.09],
      [0.533, 6.458],
      [-2.919, 7.117],
      [-4.544, 9.324],
      [-9.451, 8.67],
      [-11.495, 6.768],
      [-10.594, 3.834],
      [-13.918, 2.98],
    ])
    land([
      [-0.723, -7.285],
      [0.235, -11.32],
      [4.872, -12.17],
      [7.598, -11.391],
      [8.349, -8.285],
      [6.44, -6.993],
      [3.14, -7.391],
    ])
    land([
      [1.622, -2.248],
      [3.18, -5.46],
      [5.451, -5.217],
      [7.778, -7.393],
      [9.588, -10.013],
      [13.761, -9.28],
      [14.51, -6.18],
      [13.796, -4.755],
      [15.18, -2.529],
      [14.525, 0.927],
      [12.079, 2.304],
      [9.668, 1.15],
      [9.266, 2.99],
      [7.524, 4.63],
      [3.755, 4.065],
      [2.061, 2.478],
      [2.65, 0.731],
    ])
    land([
      [2.21, 7.544],
      [4.355, 5.699],
      [9.696, 5.187],
      [12.007, 7.981],
      [11.266, 9.715],
      [8.706, 10.47],
      [4.265, 10.055],
    ])
    bridge(m, map.tracks.D, 0.176, 0.926)
    bridge(m, map.tracks[4], 0.04, 0.69)
    bridge(m, map.tracks[1], 0, 0.732)
    bridge(m, map.tracks[2], 0, 0.62)
    peak(-10.95, -5.59, 0, 1.622, 1.385)
    tree(-11.15, 1.412, -5.657, 1.022, false)
    peak(-8.91, -4.506, 0, 1.542, 0.818)
    tree(-8.906, 0.873, -4.575, 0.867)
    lighthouse(m, -7.017, 6.164, 0.992)
    reserve(-7.52, 6.11, 1.72)
    dock(m, -5.368, 8.505, 1.36)
    fence(-10.141, 4.567, 0.141, 5)
    fence(5.186, 9.438, 0.021, 5)
  }
  const { x: tx, z: tz, a: ta } = map.root.at(0)
  const t = m.group(tx, 0, tz, ta + 0.247)
  for (const [x, z, r, h] of [
    [-1.305, 0, 1.467, 2.49],
    [-1.596, 1.096, 0.967, 1.265],
    [-1.596, -0.897, 1.104, 2.047],
  ]) {
    const px = tx + x * Math.cos(ta) - z * Math.sin(ta),
      pz = tz + x * Math.sin(ta) + z * Math.cos(ta)
    peak(px, pz, 0, r, h)
    if (h > 2.2) {
      tree(px - 0.33, h + 0.085, pz, 0.931)
      tree(px + 0.367, h + 0.085, pz + 0.183, 0.62)
    }
  }
  reserve(tx, tz, 1.588)
  t.box(-0.681, 0.99, 0, 1.12, 2.122, 2.319, 0x787777, 0.21)
  tunnel(m, { x: tx, z: tz, a: ta + 0.247 })
  const tracks = Object.values(map.tracks)
  const near = tracks.flatMap((e) => e.samples.filter((_, k) => k % 5 === 0))
  for (const e of tracks) {
    track(m, e, rng)
    if (e.stop) {
      station(m, e)
      const [x, z] = e.end
      reserve(x - 0.854, z - 1.72, 2.22)
    } else reserve(...e.end, 1.54)
  }
  function canPlant(x, z, r) {
    if (!coast.some((p) => inside(x, z, p) && inside(x + r * 0.721, z + r * 0.614, p))) return false
    for (const [u, v, w] of keepOut)
      if ((u - x) ** 2 + (v - z) ** 2 < (w + r * 0.85) ** 2) return false
    for (const [u, v, w] of plants)
      if ((u - x) ** 2 + (v - z) ** 2 < (0.83 * w + r) ** 2) return false
    for (const p of near) {
      if (Math.abs(x - p.x) > r + 1.07) continue
      const gap = 0.609 + r,
        front = z > p.z ? 1 + r * 1.448 : 1
      if ((x - p.x) ** 2 + ((z - p.z) / front) ** 2 < gap * gap) return false
    }
    return true
  }
  for (let i = 0; i < 412; i++) {
    const x = rand(-15, 15),
      z = rand(-11, 10)
    if (!canPlant(x, z, 0.67)) continue
    for (let n = 0; n < 3; n++) {
      const u = x + (n === 0 ? 0 : rand(-1.39, 1.39)),
        v = z + (n === 0 ? 0 : rand(-1.39, 1.39))
      const size = rand(0.585, 1.219)
      if (!canPlant(u, v, size * 0.651)) continue
      tree(u, 0, v, size, rng() < (snowy ? 0.99 : index === 1 ? 0.43 : index === 3 ? 0.46 : 0.762))
      plants.push([u, v, size * 0.574])
    }
  }
  for (let i = 0; i < 633; i++) {
    const x = rand(-15, 15),
      z = rand(-11, 10),
      r = rand(0.157, 0.468)
    if (!canPlant(x, z, r)) continue
    if (rng() > 0.457) bush(x, 0, z, r)
    else rock(x, 0.041, z, r)
    plants.push([x, z, r])
  }
  for (let i = 0; i < 3600; i++) {
    const x = rand(-15, 15),
      z = rand(-11.5, 10.77)
    if (!coast.some((p) => inside(x, z, p))) continue
    const c = tint(pal.turf, pick([0.887, 0.908, 1.071, 1.084]))
    if (rng() > 0.651) m.cyl(x, 0.012, z, rand(0.044, 0.144), 0.085, 0.019, c, 6)
    else {
      m.box(x, 0.018, z, rand(0.044, 0.121), 0.019, 0.044, c)
      if (rng() < 0.299) m.box(x + 0.103, 0.018, z + 0.084, 0.052, 0.022, 0.035, c)
    }
    if (i % 11 === 0 && canPlant(x, z, 0.098)) {
      const flowers = rng() > 0.38
      for (let j = 0; j < 4; j++) {
        const u = x + rand(-0.183, 0.183),
          v = z + rand(-0.114, 0.114)
        m.cyl(u, 0.043, v, 0.015, 0.045, 0.112, tint(pal.sides, 0.858), 5)
        if (flowers)
          m.ball(u, 0.129, v, 0.06, 0.052, 0.05, pick([0xfffaf3, 0xffcf37, 0xff7151, 0xffffff]))
      }
    }
  }
  for (let i = 0; i < 13; i++) {
    const x = rand(-14.53, 14.53),
      z = rand(-9, 9)
    if (coast.some((p) => inside(x, z, p)) || near.some((p) => Math.hypot(p.x - x, p.z - z) < 1.17))
      continue
    rock(x, SEA + 0.02, z, 0.429)
    rock(x + 0.511, SEA + 0.011, z + 0.19, 0.236)
  }
  return coast
}
