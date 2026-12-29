// A track is a chain of cubic Bézier curves. The game and the renderer use
// exactly the same sampled arc lengths, so sleepers and carriages stay aligned.
export const S = 0.665,
  C = Math.sqrt(1 - S * S)
export const project = (x, z, y = 0) => [x, z * S - y * C]
export const SV = 0.854,
  CV = Math.sqrt(1 - SV * SV)
export const portrait = (x, z, y = 0) => [-z, x * SV - y * CV]
export const SEA = -1.08
export const TONES = [
  { name: 'Red circle', paint: '#ef4939', dark: '#c53328', roof: 0xe64b39 },
  { name: 'Blue diamond', paint: '#227ddd', dark: '#1658a6', roof: 0x2681dd },
  { name: 'Violet triangle', paint: '#9952ce', dark: '#733baa', roof: 0x9e56d8 },
  { name: 'Orange star', paint: '#f68d13', dark: '#c36a0b', roof: 0xff9216 },
  { name: 'Green cross', paint: '#039878', dark: '#006854', roof: 0x00a780 },
]
export function random(seed) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return seed / 4294967296
  }
}

export function rail(start, curves) {
  const samples = []
  let length = 0,
    [x, z] = start
  for (const [ax, az, bx, bz, cx, cz] of curves) {
    for (let i = 0; i <= 100; i++) {
      if (i === 0 && samples.length) continue
      const t = i / 100,
        u = 1 - t
      const px = u * u * u * x + 3 * u * u * t * ax + 3 * u * t * t * bx + t * t * t * cx
      const pz = u * u * u * z + 3 * u * u * t * az + 3 * u * t * t * bz + t * t * t * cz
      const a = Math.atan2(
        u * u * (az - z) + 2 * u * t * (bz - az) + t * t * (cz - bz),
        u * u * (ax - x) + 2 * u * t * (bx - ax) + t * t * (cx - bx),
      )
      const prev = samples.at(-1)
      if (prev) length += Math.hypot(px - prev.x, pz - prev.z)
      samples.push({ x: px, z: pz, a, d: length })
    }
    x = cx
    z = cz
  }
  function at(d) {
    if (d <= 0) return samples[0]
    if (d >= length) return samples.at(-1)
    let lo = 0,
      hi = samples.length - 1
    while (hi > lo + 1) {
      const i = (hi + lo) >> 1
      if (samples[i].d < d) lo = i
      else hi = i
    }
    const p = samples[lo],
      q = samples[hi],
      f = (d - p.d) / (q.d - p.d)
    return { x: p.x + (q.x - p.x) * f, z: p.z + (q.z - p.z) * f, a: p.a + (q.a - p.a) * f, d }
  }
  return { length, at, samples }
}

// Each edge starts at the end of its parent. Named edges are switches,
// numeric leaves are destinations. All paths face east at their platforms.
function map(name, title, total, velocity, interval, start, data, preview, initial) {
  const tracks = {},
    keys = [],
    ends = []
  for (const [key, parent, ...curves] of data) {
    const from = parent ? tracks[parent].end : start
    const path = rail(from, curves)
    const numeric = typeof key === 'number'
    const node = {
      key,
      parent,
      from,
      end: curves.at(-1).slice(-2),
      ...path,
      out: [],
      stop: numeric,
    }
    tracks[key] = node
    if (parent) tracks[parent].out.push(node)
    if (numeric) ends.push(node)
    else keys.push(node)
  }
  function targets(edge) {
    edge.targets = edge.stop ? [edge.key] : edge.out.flatMap(targets)
    return edge.targets
  }
  targets(keys[0])
  return {
    name,
    title,
    total,
    velocity,
    interval,
    start,
    tracks,
    keys,
    ends,
    preview,
    initial,
    root: keys[0],
  }
}

export const maps = [
  map(
    'Pinewater Bay',
    'The lighthouse line',
    12,
    1.75,
    4.35,
    [-11.15, -1.34],
    [
      ['A', null, [-8.4, 0.04, -6.9, 0.7, -3.65, 0.7]],
      [0, 'A', [-0.7, 0.7, -1.1, -5.95, 3.8, -5.95], [4.4, -5.95, 5.25, -5.95, 6, -5.95]],
      ['B', 'A', [-1.2, 0.7, -0.15, 2.1, 2.65, 2.1]],
      [1, 'B', [5.75, 2.1, 6.1, -0.38, 9.25, -0.38], [10, -0.38, 10.7, -0.38, 11.75, -0.38]],
      [2, 'B', [5.15, 2.1, 4.25, 7.2, 8.35, 7.2], [8.93, 7.2, 9.51, 7.2, 10.4, 7.2]],
    ],
    [0, 1, 2, 0, 2, 1],
    [1, 0],
  ),
  map(
    'Amber Creek',
    'The mill branch',
    16,
    2.02,
    3.45,
    [-11.65, -2.8],
    [
      ['A', null, [-9.35, -1.7, -8.7, 0.15, -6.05, 0.15]],
      ['B', 'A', [-3.4, 0.15, -3.9, -4.6, -0.65, -4.6]],
      ['C', 'A', [-3.05, 0.15, -3.45, 4.15, 0.85, 4.15]],
      [2, 'B', [1.68, -4.6, 2.45, -7.95, 5.95, -7.95], [6.9, -7.95, 7.8, -7.95, 8.53, -7.95]],
      [1, 'B', [1.8, -4.6, 3, -2.05, 8.92, -2.05], [9.8, -2.05, 10.75, -2.05, 11.55, -2.05]],
      [3, 'C', [4, 4.15, 4.25, 2.75, 9.4, 2.75], [10, 2.75, 10.7, 2.75, 11.67, 2.75]],
      [0, 'C', [3.65, 4.15, 3.45, 8.3, 6.54, 8.3], [7.35, 8.3, 8.1, 8.3, 8.93, 8.3]],
    ],
    [3, 2, 1, 0, 1, 3],
    [0, 1, 1],
  ),
  map(
    'Frostpeak',
    'The alpine express',
    20,
    2.26,
    2.95,
    [-12.6, 0.52],
    [
      ['A', null, [-10.45, 1.6, -9.6, 2.5, -6.75, 2.5]],
      ['B', 'A', [-3.1, 2.5, -4.8, -3.25, -1.35, -3.25]],
      [1, 'A', [-3.85, 2.5, -3.75, 7.82, 0.52, 7.82], [1.3, 7.82, 2.1, 7.82, 2.9, 7.82]],
      [0, 'B', [1.95, -3.25, 0.25, -7.82, 4.45, -7.82], [5.3, -7.82, 6.35, -7.82, 7, -7.82]],
      ['C', 'B', [0.7, -3.25, 1.48, -0.42, 3.86, -0.42]],
      [2, 'C', [6.75, -0.42, 6.3, -3.05, 9.65, -3.05], [10.23, -3.05, 11.26, -3.05, 12.02, -3.05]],
      [3, 'C', [6.94, -0.42, 5.98, 5.74, 9.35, 5.74], [9.99, 5.74, 10.6, 5.74, 11.68, 5.74]],
    ],
    [1, 3, 2, 0, 3, 1],
    [0, 1, 0],
  ),
  map(
    'Sunset Keys',
    'The five-stop railway',
    24,
    2.52,
    2.5,
    [-13.2, -2.52],
    [
      ['A', null, [-10.96, -1.4, -10.65, 0.65, -7.75, 0.65]],
      ['B', 'A', [-5.25, 0.65, -5.5, -4.35, -2.43, -4.35]],
      ['C', 'A', [-5, 0.65, -4.7, 5.08, -1.45, 5.08]],
      [4, 'B', [0.48, -4.35, -0.65, -8.48, 2.9, -8.48], [3.62, -8.48, 4.74, -8.48, 5.45, -8.48]],
      ['D', 'B', [-0.17, -4.35, 0.67, -2.58, 3.25, -2.58]],
      [1, 'C', [1.24, 5.08, 1.44, 2.81, 5.38, 2.81], [6.03, 2.81, 6.76, 2.81, 7.46, 2.81]],
      [2, 'C', [1.55, 5.08, 1.5, 8.5, 6.75, 8.5], [7.6, 8.5, 8.6, 8.5, 9.2, 8.5]],
      [3, 'D', [6.45, -2.58, 6.12, -6.24, 9.71, -6.24], [10.55, -6.24, 11.46, -6.24, 12.25, -6.24]],
      [0, 'D', [6.02, -2.58, 7.12, -0.15, 10.73, -0.15], [11.52, -0.15, 12.15, -0.15, 13, -0.15]],
    ],
    [4, 0, 2, 3, 1, 0],
    [1, 1, 1, 0],
  ),
]
