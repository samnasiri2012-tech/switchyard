// Offline orthographic renderer. A depth buffer for the camera, a second one
// facing the sun, then screen-space contact shading. No GPU or server required.
import { S as SH, C as CH, SV, CV } from '../src/network.mjs'
import { deflateSync, crc32 } from 'node:zlib'
import { writeFileSync } from 'node:fs'

function block(tag, data) {
  const b = Buffer.alloc(12 + data.length)
  b.writeUInt32BE(data.length)
  b.write(tag, 4)
  data.copy(b, 8)
  b.writeUInt32BE(crc32(b.subarray(4, -4)), 8 + data.length)
  return b
}
export function png(file, width, height, rgba) {
  const header = Buffer.alloc(13)
  header.writeUInt32BE(width)
  header.writeUInt32BE(height, 4)
  header[8] = 8
  header[9] = 6
  const lines = Buffer.alloc((width * 4 + 1) * height)
  for (let y = 0; y < height; y++)
    lines.set(rgba.subarray(y * width * 4, (y + 1) * width * 4), y * (width * 4 + 1) + 1)
  writeFileSync(
    file,
    Buffer.concat([
      Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
      block('IHDR', header),
      block('IDAT', deflateSync(lines, { level: 3 })),
      block('IEND', Buffer.alloc(0)),
    ]),
  )
}

const clamp = (x) => Math.min(1, Math.max(0, x))
function buffer(width, height, color) {
  const n = width * height
  return {
    width,
    height,
    depth: new Float32Array(n).fill(-1000),
    paint: color ? new Uint32Array(n) : null,
    normal: color ? new Float32Array(n * 3) : null,
  }
}

// Geometry uses shared vertex arrays with 6 floats per vertex (x y z nx ny nz).
function draw(target, model, transform, cut = -100) {
  const { width: w, height: h, depth, paint, normal } = target
  const { v, f } = model
  const points = new Float32Array(v.length / 2)
  for (let i = 0; i < v.length; i += 6) transform(points, i / 2, v[i], v[i + 1], v[i + 2])
  for (let t = 0; t < f.length; t += 4) {
    const i = f[t] * 3,
      j = f[t + 1] * 3,
      k = f[t + 2] * 3
    const x = points[i],
      y = points[i + 1],
      z = points[i + 2]
    const x1 = points[j],
      y1 = points[j + 1],
      z1 = points[j + 2]
    const x2 = points[k],
      y2 = points[k + 1],
      z2 = points[k + 2]
    const lx = Math.max(0, Math.ceil(Math.min(x, x1, x2))),
      rx = Math.min(w - 1, Math.floor(Math.max(x, x1, x2)))
    const ly = Math.max(0, Math.ceil(Math.min(y, y1, y2))),
      ry = Math.min(h - 1, Math.floor(Math.max(y, y1, y2)))
    if (lx > rx || ly > ry) continue
    const det = (x1 - x) * (y2 - y) - (x2 - x) * (y1 - y)
    if (Math.abs(det) < 0.000001) continue
    const b0 = (y2 - y) / det,
      b1 = (x - x2) / det,
      c0 = (y - y1) / det,
      c1 = (x1 - x) / det
    for (let py = ly; py <= ry; py++) {
      let b = (lx - x) * b0 + (py - y) * b1,
        c = (lx - x) * c0 + (py - y) * c1
      for (let px = lx, m = py * w + lx; px <= rx; px++, m++, b += b0, c += c0) {
        const a = 1 - b - c
        if (a < -0.00001 || b < -0.00001 || c < -0.00001) continue
        const d = a * z + b * z1 + c * z2
        if (d <= depth[m]) continue
        if (cut > -100 && v[i * 2 + 1] * a + v[j * 2 + 1] * b + v[k * 2 + 1] * c < cut) continue
        depth[m] = d
        if (!paint) continue
        paint[m] = f[t + 3]
        for (let l = 0; l < 3; l++)
          normal[3 * m + l] = v[i * 2 + l + 3] * a + v[j * 2 + l + 3] * b + v[k * 2 + l + 3] * c
      }
    }
  }
}

function disk(n) {
  return Array.from({ length: n }, (_, i) => {
    const a = 2.39996323 * i,
      r = Math.sqrt((i + 0.5) / n)
    return [r * Math.cos(a), r * Math.sin(a), r]
  })
}

export function render(model, opts = {}) {
  const [S, C] = opts.vertical ? [SV, CV] : [SH, CH]
  const {
    width = 32,
    height = 19,
    center = 0,
    scale = 50,
    aa = 2,
    cut = -100,
    evening = false,
  } = opts
  const dx = evening ? -0.94 : -0.6,
    dz = evening ? -0.48 : -0.32,
    inv = 1 / Math.hypot(dx, 1, dz)
  const ppu = scale * aa,
    W = Math.round(width * scale) * aa,
    H = Math.round(height * scale) * aa
  const camera = buffer(W, H, true)
  draw(
    camera,
    model,
    (p, i, x, y, z) => {
      p[i] = x * ppu + W / 2 - 0.5
      p[i + 1] = (z * S - y * C - center) * ppu + H / 2 - 0.5
      p[i + 2] = z * C + y * S
    },
    cut,
  )
  const density = Math.min(ppu * 1.1, 100),
    w = Math.ceil((width + 11) * density),
    h = Math.ceil((height / S + 10) * density)
  const sun = buffer(w, h, false)
  draw(
    sun,
    model,
    (p, i, x, y, z) => {
      p[i] = (x - y * dx) * density + w / 2
      p[i + 1] = (z - y * dz) * density + h / 2
      p[i + 2] = y
    },
    cut,
  )
  const pixels = new Uint8ClampedArray((W / aa) * (H / aa) * 4)
  const { depth, normal, paint } = camera
  const taps = disk(22).map(([x, y]) => [x * 2.7, y * 2.7])
  const ao = disk(36).map(([x, y, r]) => {
    const a = Math.round(x * r * 0.68 * ppu),
      b = Math.round(y * r * 0.68 * ppu)
    return [a, b, a / ppu, b / ppu, (a * a + b * b) / (ppu * ppu)]
  })
  let idx = 0
  for (let row = 0; row < H; row += aa)
    for (let col = 0; col < W; col += aa) {
      let R = 0,
        G = 0,
        B = 0,
        total = 0
      for (let sy = row; sy < row + aa; sy++)
        for (let sx = col; sx < col + aa; sx++) {
          const m = sy * W + sx,
            d = depth[m]
          if (d < -999) continue
          const u = (sx + 0.5 - W / 2) / ppu,
            v = (sy + 0.5 - H / 2) / ppu + center
          const y = S * d - C * v,
            z = C * d + S * v
          let nx = normal[3 * m],
            ny = normal[3 * m + 1],
            nz = normal[3 * m + 2]
          const k =
            (ny * S + nz * C < -0.0001 ? -1 : 1) /
            Math.sqrt(nx * nx + ny * ny + nz * nz + 0.0000001)
          nx *= k
          ny *= k
          nz *= k
          const nv = nz * S - ny * C,
            nd = nz * C + ny * S
          const nl = (nx * dx + ny + nz * dz) * inv
          let direct = 0
          if (nl > 0) {
            const tx = (u - y * dx) * density + w / 2,
              ty = (z - y * dz) * density + h / 2
            const bias = 0.012 + 1.55 / density
            // Project receiver-plane slopes into the sun's depth map.
            const du = -nx / (nl / inv),
              dv = -nz / (nl / inv)
            for (let l = 0; l < taps.length; l++) {
              const a = Math.round(tx + taps[l][0]),
                b = Math.round(ty + taps[l][1])
              const floor = y + bias + ((a - tx) * du + (b - ty) * dv) / density
              if (sun.depth[a + b * w] <= floor) direct++
            }
            direct = (direct / taps.length) * Math.pow(nl, 0.76)
          }
          let occ = 0
          for (let l = 0; l < ao.length; l++) {
            const s = ao[l]
            if (sx + s[0] < 0 || sx + s[0] >= W || sy + s[1] < 0 || sy + s[1] >= H) continue
            const other = depth[m + s[0] + s[1] * W] - d
            if (Math.abs(other) > 1.65) continue
            const dot = nx * s[2] + nv * s[3] + nd * other - 0.009
            if (dot <= 0) continue
            const len = Math.sqrt(s[4] + other * other)
            occ += (dot / len) * Math.max(0, 1 - len * 0.61)
          }
          const contact = 1 - Math.min(0.62, occ * 0.089)
          const ambient = (0.785 + 0.076 * ny - 0.054 * nx) * contact
          const light = direct * (0.284 + 0.065 * ny) * (0.6 + 0.4 * contact)
          const color = paint[m]
          const r = (color >> 16) & 255,
            g = (color >> 8) & 255,
            b = color & 255
          const spec = color & 0x1000000 ? 1 : 0
          R += spec
            ? r
            : r * (ambient * (evening ? 0.968 : 0.972) + light * (evening ? 1.32 : 1.04)) + 3
          G += spec
            ? g
            : g * (ambient * (evening ? 0.887 : 1) + light * (evening ? 1.09 : 1.015)) + 3
          B += spec
            ? b
            : b * (ambient * (evening ? 1.088 : 1.048) + light * (evening ? 0.69 : 0.845)) + 5
          total++
        }
      if (total) {
        pixels[idx] = R / total
        pixels[idx + 1] = G / total
        pixels[idx + 2] = B / total
        pixels[idx + 3] = (255 * total) / aa / aa
      }
      idx += 4
    }
  return { pixels, width: W / aa, height: H / aa }
}
