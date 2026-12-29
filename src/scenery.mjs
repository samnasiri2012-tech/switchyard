import { S, SV, SEA, random, project, portrait, TONES } from './network.mjs'
import { position } from './dispatch.mjs'
import { symbols } from './icons.mjs'

const TAU = Math.PI * 2,
  clamp = (x, a, b) => Math.max(a, Math.min(x, b))
const shape = symbols.map((s) => new Path2D(s))
const away = matchMedia('(prefers-reduced-motion: reduce)')
const palettes = [
  ['#91e4df', '#54ced7', '#34adc9'],
  ['#b2e8de', '#6cced0', '#43aec3'],
  ['#d3eefb', '#82c7df', '#4c9fcb'],
  ['#ffd9a1', '#f5a78e', '#b881b4'],
]
// Vertical extent includes the station badges. Padding is kept out of the
// projection so the camera can be fitted between the HUD and the controls.
const framing = [
  [29.9, -7.94, 7.35, -0.2],
  [30.4, -9.43, 7.99, 0],
  [30.6, -9.32, 8.52, -0.3],
  [32.4, -9.95, 8.58, -0.16],
]
const verticalFraming = [
  [21.37, -13.95, 13.16, 0.22],
  [23.38, -14.35, 13.22, 0.71],
  [23.5, -15.1, 13.1, 0.69],
  [24.42, -15.6, 14.31, 0.84],
]
const sails = [
  [-2.63, 6.89],
  [-12.48, 6.52],
  [0.05, -6.11],
  [-1.85, 7.127],
]
const verticalSails = [
  [-8.55, -4.032],
  [8.95, 1.016],
  [-9.32, -8.6],
  [9.493, -6.361],
]

// Keep only one camera's active island and rolling stock in the decoded cache.
// The other assets stay compressed in the HTML until they are needed.
export function loadImage(key) {
  const img = new Image()
  img.src = ASSETS[key]
  return img
}

function disk(g, x, y, r, c) {
  g.beginPath()
  g.arc(x, y, r, 0, TAU)
  g.fillStyle = c
  g.fill()
}
function badge(g, x, y, r, key, point = true) {
  const tone = TONES[key]
  g.save()
  g.translate(x, y)
  g.scale(r, r)
  g.beginPath()
  g.arc(0, 0, 1, 0, TAU)
  if (point) {
    g.moveTo(0.45, 0.745)
    g.lineTo(0, 1.26)
    g.lineTo(-0.45, 0.745)
    g.closePath()
  }
  g.fillStyle = '#132e4140'
  g.translate(0, 0.12)
  g.fill()
  g.translate(0, -0.12)
  g.fillStyle = '#fffef4'
  g.fill()
  disk(g, 0, 0, 0.842, tone.paint)
  g.fillStyle = '#fff'
  g.scale(0.831, 0.831)
  g.fill(shape[key])
  g.restore()
}
function stroke(g, points, width, color) {
  g.lineWidth = width
  g.strokeStyle = color
  g.beginPath()
  for (let i = 0; i < points.length; i += 2) g.lineTo(points[i], points[i + 1])
  g.stroke()
}
function surface(node, w, h, dpr) {
  node.width = Math.round(w * dpr)
  node.height = Math.round(h * dpr)
  const g = node.getContext('2d')
  g.imageSmoothingQuality = 'high'
  g.lineCap = 'round'
  g.lineJoin = 'round'
  return g
}
export class Scenery {
  constructor(sea, board) {
    this.sea = sea
    this.board = board
    this.assets = {}
    this.t = 0
    this.zoom = 1
    this.pan = [0, 0]
    this.sparks = []
    this.smoke = []
    const rng = random(675)
    this.glints = Array.from({ length: 94 }, () => [rng(), rng(), rng() * 8, rng()])
    this.snow = Array.from({ length: 126 }, () => [rng(), rng(), rng() * 3])
  }
  load(index, run) {
    this.index = index
    this.game = run
    this.reset()
  }
  prepare() {
    const key = (this.vertical ? 'tall' : 'island') + this.index
    if (this.assets[key]) return
    const names = ['sail', key]
    for (const e of this.game.map.ends) {
      const prefix = this.vertical ? 'v' : ''
      names.push(prefix + 'engine' + e.key, prefix + 'coach' + e.key)
    }
    const batch = Object.fromEntries(names.map((k) => [k, this.assets[k] || loadImage(k)]))
    this.assets = batch
    this.ready = false
    this.loading = Promise.all(Object.values(batch).map((img) => img.decode())).then(() => {
      if (batch !== this.assets) return
      this.ready = true
      this.frame(0)
    })
  }
  reset() {
    this.zoom = 1
    this.pan = [0, 0]
    this.sparks = []
    this.smoke = []
    this.fit()
  }
  fit() {
    const w = (this.w = innerWidth),
      h = (this.h = innerHeight)
    const ratio = (this.ratio = Math.min(2.5, devicePixelRatio || 1, Math.sqrt(5100000 / (w * h))))
    const short = w > h && h <= 610
    const upper = document.querySelector('#score').getBoundingClientRect().bottom + (short ? 6 : 15)
    const lower = document.querySelector('footer').getBoundingClientRect().top - (short ? 4 : 9)
    const vertical = lower - upper > w * 0.91
    if (vertical !== this.vertical) {
      this.pan = [0, 0]
      this.zoom = 1
      this.smoke = []
      this.sparks = []
    }
    this.vertical = vertical
    this.project = vertical ? portrait : project
    this.prepare()
    this.bounds = (vertical ? verticalFraming : framing)[this.index]
    const [width, top, bottom, cx] = this.bounds
    const s = (this.scale =
      Math.min(w / width, Math.max(h * 0.4, lower - upper) / (bottom - top)) * this.zoom)
    this.centerX = w / 2 - cx * s
    this.centerY = (upper + lower) / 2 - ((bottom + top) * s) / 2
    this.g = surface(this.board, w, h, ratio)
    this.bg = surface(this.sea, w, h, ratio)
    this.move(0, 0)
  }
  move(dx, dy) {
    const [width, top, bottom] = this.bounds
    const mx = Math.max(0, (this.scale * width - this.w) / 2 + 18)
    const my = Math.max(0, (this.scale * (bottom - top) - this.h) / 2 + 129)
    this.pan[0] = clamp(this.pan[0] + dx, -mx, mx)
    this.pan[1] = clamp(this.pan[1] + dy, -my, my)
    this.x = this.centerX + this.pan[0]
    this.y = this.centerY + this.pan[1]
    this.board.style.cursor = this.zoom > 1 ? 'grab' : 'default'
    this.ocean()
    this.place?.()
  }
  zoomAt(factor, x = this.w / 2, y = this.h / 2) {
    const prev = this.zoom
    this.zoom = clamp(factor, 1, 3)
    const m = this.zoom / prev
    this.pan =
      this.zoom === 1
        ? [0, 0]
        : [
            m * this.pan[0] + (x - this.centerX) * (1 - m),
            m * this.pan[1] + (y - this.centerY) * (1 - m),
          ]
    this.fit()
  }
  screen(x, z, y = 0) {
    const [u, v] = this.project(x, z, y)
    return [this.x + this.scale * u, this.y + this.scale * v]
  }
  bearing(a) {
    return this.vertical
      ? Math.atan2(SV * Math.cos(a), -Math.sin(a))
      : Math.atan2(S * Math.sin(a), Math.cos(a))
  }
  ocean() {
    const { w, h, bg: g, ratio, scale: s, index } = this
    const [a, b, c] = palettes[index]
    g.setTransform(ratio, 0, 0, ratio, 0, 0)
    const fill = g.createLinearGradient(w * 0.15, 0, w * 0.32, h)
    fill.addColorStop(0, a)
    fill.addColorStop(0.51, b)
    fill.addColorStop(1, c)
    g.fillStyle = fill
    g.fillRect(0, 0, w, h)
    // Two bands of shallows, an irregular foam line, then a short contact
    // shadow under the cliffs. All of these stay fixed as the sun glints move.
    const rng = random(518)
    g.setTransform(s * ratio, 0, 0, s * ratio, this.x * ratio, this.y * ratio)
    for (const coast of SHORES[index]) {
      const path = new Path2D()
      for (let i = 0; i < coast.length; i++) {
        const [u, v] = coast[i],
          [p, q] = coast[(i + 1) % coast.length]
        const n = Math.ceil(Math.hypot(u - p, v - q) / 0.21)
        for (let j = 0; j < n; j++) {
          const [x, y] = this.project(u + ((p - u) * j) / n, v + ((q - v) * j) / n, SEA)
          path.lineTo(x + (rng() - 0.5) * 0.064, y + (rng() - 0.5) * 0.052)
        }
      }
      path.closePath()
      for (const [width, col] of [
        [2.88, '#c7ffe726'],
        [1.68, '#b1ffed42'],
        [0.99, '#efffffc4'],
      ]) {
        g.lineWidth = width
        g.strokeStyle = col
        g.stroke(path)
      }
      g.translate(0.101, 0.106)
      g.strokeStyle = index === 3 ? '#7b618d58' : '#137e9654'
      g.lineWidth = 0.656
      g.stroke(path)
      g.translate(-0.101, -0.106)
      g.fillStyle = index === 3 ? '#987298' : '#2b9cb0'
      g.fill(path)
    }
    const tex = random(37791)
    const count = Math.floor((w * h) / 1900)
    for (let i = 0; i < count; i++) {
      const x = (tex() * w - this.x) / s,
        y = (tex() * h - this.y) / s
      const len = (0.09 + tex() ** 2 * 0.79) * Math.min(1, 38 / s)
      const tint = tex() > 0.39 ? '#ffffff' : '#134a75'
      g.globalAlpha = tex() * 0.159 + 0.036
      stroke(g, [x, y, x + len, y], Math.max(1 / s, 0.021 + tex() * 0.057), tint)
      if (i % 4 === 0)
        stroke(g, [x + 0.1, y + 0.123, x + 0.213 + len * 0.6, y + 0.123], 0.047, tint)
    }
    g.globalAlpha = 1
  }
  paintSea(g) {
    const { scale: s, w, h, t, index } = this
    for (const [i, j, phase, f] of this.glints) {
      const x = (i * w - this.x) / s + Math.cos(t * 0.753 + phase) * 0.22
      const y = (j * h - this.y) / s,
        strength = (1 + Math.sin(phase * 3 + t * 1.63 + f)) * 0.5
      const size = 0.081 + f * 0.466
      g.globalAlpha = 0.07 + 0.46 * strength
      stroke(g, [x - size * strength, y, x + size * strength, y], 0.057, '#ecffff')
      if (f > 0.832 && strength > 0.76) {
        stroke(g, [x, y - strength * 0.107, x, y + strength * 0.107], 0.049, '#fff')
      }
    }
    g.globalAlpha = 1
    let [x, y] = (this.vertical ? verticalSails : sails)[index]
    x += Math.sin(t * 0.449) * 0.254
    y += Math.cos(t * 1.92) * 0.056
    g.save()
    g.translate(x, y)
    g.scale(0.86, 0.86)
    g.translate(-x, -y)
    g.fillStyle = '#17365353'
    g.beginPath()
    g.ellipse(x + 0.053, y + 0.106, 1.09, 0.313, 0.218, 0, TAU)
    g.fill()
    for (let j = 0; j < 4; j++) {
      const f = (t * 0.379 + j * 0.251) % 1
      g.globalAlpha = 0.64 * (1 - f)
      g.beginPath()
      g.ellipse(x - 0.652, y - 0.09, 0.4 + f * 0.77, 0.201 + f * 0.483, 0.181, 1.477, 4.7)
      g.lineWidth = 0.056
      g.strokeStyle = 'white'
      g.stroke()
    }
    g.globalAlpha = 1
    g.save()
    g.translate(x, y)
    g.rotate(Math.sin(t * 1.88) * 0.036)
    g.drawImage(this.assets.sail, -1.5, -2.24, 3, 3)
    g.restore()
    g.restore()
  }
  switches(g) {
    this.game.map.keys.forEach((key, i) => {
      const e = key.out[this.game.gates[i]]
      const path = []
      for (let d = 0; d < 3.12; d += 0.086) {
        const { x, z } = e.at(d)
        path.push(...this.project(x, z, 0.277))
      }
      stroke(g, path, 0.202, '#70450c')
      stroke(g, path, 0.13, '#ffcb28')
      for (let j = 0; j < 2; j++) {
        const d = 1.02 + (((away.matches ? 0.27 : this.t * 0.76) + j * 1.04) % 2.08)
        const { x, z, a } = e.at(d)
        const [u, v] = this.project(x, z, 0.287)
        g.save()
        g.translate(u, v)
        g.rotate(this.bearing(a))
        g.globalAlpha = clamp(Math.sin(((d - 1.02) * Math.PI) / 2.08) * 1.6, 0, 1)
        stroke(g, [-0.144, -0.142, 0.02, 0, -0.144, 0.142], 0.127, '#fff6bb')
        g.restore()
      }
    })
  }
  carriage(g, train, gap, kind) {
    const p = position(train, gap)
    if (!p) return
    const tail = position(train, gap + 0.87)
    const front = position(train, gap - 0.87)
    const angle = tail && front ? Math.atan2(front.z - tail.z, front.x - tail.x) : p.a
    const [x, y] = this.project(p.x, p.z)
    const frame = clamp(Math.round((angle * 90) / TAU) + 19, 0, 38)
    const sprite = this.assets[(this.vertical ? 'v' : '') + kind + train.goal],
      side = sprite.height / 3
    g.save()
    if (train.route.length === 1) g.globalAlpha *= clamp((train.d - gap) * 1.97, 0, 1)
    g.beginPath()
    g.ellipse(x + 0.133, y + 0.037, 1.185, 0.481, this.bearing(angle), 0, TAU)
    g.fillStyle = '#1919206e'
    g.fill()
    g.drawImage(
      sprite,
      (frame % 13) * side,
      Math.floor(frame / 13) * side,
      side,
      side,
      x - 1.5,
      y - (this.vertical ? 2.048 : 2.27),
      3,
      3,
    )
    g.restore()
  }
  fleet(g) {
    const badges = []
    for (const train of this.game.trains) {
      const p = position(train)
      if (!p) continue
      g.save()
      g.globalAlpha = train.arrived ? clamp(1 - train.age * 2, 0, 1) : 1
      this.carriage(g, train, 2.135, 'coach')
      this.carriage(g, train, 0, 'engine')
      g.restore()
      if (!train.arrived) {
        const [x, y] = this.project(p.x, p.z)
        const r = clamp(12.4 / this.scale, 0.34, 0.631)
        badges.push([x - (this.vertical ? 0 : 0.25), y - 1.68 - r, r, train.goal])
        if (!away.matches && this.t - (train.smoke ?? 0) > 0.19 && this.game.phase !== 'paused') {
          train.smoke = this.t
          const [u, v] = this.project(
            p.x + Math.cos(p.a) * 0.605,
            p.z + Math.sin(p.a) * 0.605,
            1.88,
          )
          this.smoke.push({ x: u, y: v, at: this.t, r: 0.16 })
        }
      }
    }
    if (!away.matches) {
      this.smoke = this.smoke.filter((p) => {
        const f = (this.t - p.at) * 0.914
        if (f >= 1) return false
        g.globalAlpha = 0.852 * (1 - f)
        disk(g, p.x - f * 0.653, p.y - f * 1.177, p.r * (0.82 + f * 1.216), '#fffdf2')
        return true
      })
    }
    g.globalAlpha = 1
    for (const b of badges) badge(g, ...b)
  }
  burst(edge, success) {
    const [x, y] = this.station(edge)
    this.sparks.push({ x, y: y + 1.285, success, start: this.t, key: edge.key })
  }
  station(edge) {
    const [x, z] = edge.end
    return this.vertical ? this.project(x - 2.01, z - 2.09, 1.856) : [x - 0.8, z * S - 2.824]
  }
  rewards(g) {
    this.sparks = this.sparks.filter((e) => {
      const f = (this.t - e.start) / 1.21
      if (f >= 1) return false
      g.save()
      g.translate(e.x, e.y - 1.81)
      g.globalAlpha = clamp(2.45 - f * 2.7, 0, 1)
      if (e.success && !away.matches)
        for (let j = 0; j < 22; j++) {
          const r = (0.71 + (j % 8) * 0.21) * Math.min(1, 3.8 * f)
          const x = Math.cos(j * 2.39) * r,
            y = Math.sin(j * 2.39) * r + 2.9 * f * f - 1.51 * f
          g.save()
          g.translate(x, y)
          g.rotate(j + f * 6)
          g.fillStyle = [TONES[e.key].paint, '#fff', '#ffcf25', '#37cda1'][j % 4]
          g.fillRect(-0.084, -0.041, 0.168, 0.082)
          g.restore()
        }
      g.translate(0, 0.35 - f * 0.78)
      disk(g, 0, 0, 0.571, '#fff')
      disk(g, 0, 0, 0.49, e.success ? '#1aab75' : '#e44943')
      if (e.success) stroke(g, [-0.232, 0.013, -0.092, 0.153, 0.236, -0.188], 0.123, '#fff')
      else {
        stroke(g, [-0.179, -0.179, 0.179, 0.179], 0.127, '#fff')
        stroke(g, [-0.179, 0.179, 0.179, -0.179], 0.127, '#fff')
      }
      g.restore()
      return true
    })
  }
  weather(g) {
    const { t, scale: s, w, h } = this
    if (away.matches) return
    if (this.index === 2) {
      for (const [u, v, r] of this.snow) {
        const x = (u * w + Math.sin(t + r) * 13 - this.x) / s
        const y = (((v * h + t * 20 * (1 + r * 0.27)) % h) - this.y) / s
        disk(g, x, y, (1 + r * 0.5) / s, '#ffffffaa')
      }
    } else {
      for (let j = 0; j < 3; j++) {
        const u = (0.078 + t * 0.036 + j * 0.018) % 1
        const x = ((u * 1.42 - 0.22) * w - this.x) / s,
          y =
            (-0.302 * h - this.y + h * 0.5) / s + 1.24 * Math.sin(t * 0.235) + [0, -0.483, 0.394][j]
        const q = Math.sin(t * 3.93 + j * 0.826) * 0.129
        stroke(g, [x - 0.278, y - q, x, y + 0.07, x + 0.278, y - q], 0.089, '#22678140')
        stroke(g, [x - 0.278, y - 0.043 - q, x, y + 0.018, x + 0.278, y - 0.043 - q], 0.073, '#fff')
      }
    }
  }
  frame(dt) {
    if (!this.game || !this.ready) return
    this.t += dt
    const { g, scale: s, ratio, index } = this
    g.setTransform(1, 0, 0, 1, 0, 0)
    g.clearRect(0, 0, this.board.width, this.board.height)
    g.setTransform(s * ratio, 0, 0, s * ratio, this.x * ratio, this.y * ratio)
    if (away.matches) {
      const real = this.t
      this.t = 0
      this.paintSea(g)
      this.t = real
    } else this.paintSea(g)
    if (this.vertical) g.drawImage(this.assets['tall' + index], -13, -16, 26, 32)
    else g.drawImage(this.assets['island' + index], -17, -10, 34, 20)
    this.switches(g)
    for (const edge of this.game.map.ends) {
      const [x, y] = this.station(edge)
      const r = clamp(15.6 / s, 0.45, 0.81)
      badge(g, x, y - r, r, edge.key)
    }
    this.fleet(g)
    this.rewards(g)
    this.weather(g)
  }
}
