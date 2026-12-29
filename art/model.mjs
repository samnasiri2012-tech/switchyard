import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'

export const TAU = Math.PI * 2
export function tint(color, t) {
  const one = (v) => Math.min(255, Math.round((v & 255) * t))
  return (one(color >> 16) << 16) | (one(color >> 8) << 8) | one(color)
}

const cubes = new T.BoxGeometry()
const unitBalls = new Map()
const capsules = new Map()
const faceted = (g) => {
  const a = g.index ? g.toNonIndexed() : g
  a.computeVertexNormals()
  return a
}
export class Model {
  constructor(parent = null, matrix = new T.Matrix4()) {
    this.v = parent?.v ?? []
    this.f = parent?.f ?? []
    this.m = parent ? parent.m.clone().multiply(matrix) : matrix
  }
  group(x = 0, y = 0, z = 0, yaw = 0, scale = 1, tilt = 0, roll = 0) {
    const m = new T.Matrix4().makeRotationFromEuler(new T.Euler(tilt, -yaw, roll, 'YXZ'))
    m.setPosition(x, y, z)
    m.scale(new T.Vector3(scale, scale, scale))
    return new Model(this, m)
  }
  add(g, color, x = 0, y = 0, z = 0, sx = 1, sy = 1, sz = 1) {
    const p = g.attributes.position.array,
      n = g.attributes.normal.array,
      i = g.index?.array
    const base = this.v.length / 6
    const m = this.m.elements
    for (let j = 0; j < p.length; j += 3) {
      const vx = p[j] * sx + x,
        vy = p[j + 1] * sy + y,
        vz = p[j + 2] * sz + z
      const nx = n[j] / sx,
        ny = n[j + 1] / sy,
        nz = n[j + 2] / sz
      this.v.push(
        vx * m[0] + vy * m[4] + vz * m[8] + m[12],
        vx * m[1] + vy * m[5] + vz * m[9] + m[13],
        vx * m[2] + vy * m[6] + vz * m[10] + m[14],
        nx * m[0] + ny * m[4] + nz * m[8],
        nx * m[1] + ny * m[5] + nz * m[9],
        nx * m[2] + ny * m[6] + nz * m[10],
      )
    }
    if (i)
      for (let j = 0; j < i.length; j += 3)
        this.f.push(base + i[j], base + i[j + 1], base + i[j + 2], color)
    else
      for (let j = 0; j < p.length / 3; j += 3)
        this.f.push(base + j, base + j + 1, base + j + 2, color)
  }
  box(x, y, z, w, h, d, c, bevel = 0) {
    if (!bevel) return this.add(cubes, c, x, y, z, w, h, d)
    const key = [w, h, d, bevel].join('/')
    if (!capsules.has(key)) capsules.set(key, new RoundedBoxGeometry(w, h, d, 1, bevel))
    this.add(capsules.get(key), c, x, y, z)
  }
  ball(x, y, z, w, h, d, c, detail = 0, smooth = false) {
    const key = detail + '_' + smooth
    if (!unitBalls.has(key)) {
      const g = new T.IcosahedronGeometry(1, detail)
      unitBalls.set(key, smooth ? g : faceted(g))
    }
    this.add(unitBalls.get(key), c, x, y, z, w, h, d)
  }
  cyl(x, y, z, top, bottom, h, c, n = 12, smooth = false) {
    let g = new T.CylinderGeometry(top, bottom, h, n)
    if (!smooth) g = faceted(g)
    this.add(g, c, x, y, z)
  }
  beam(a, b, w, c, h = w) {
    const s = new T.Vector3(...a),
      e = new T.Vector3(...b)
    const v = e.clone().sub(s),
      q = new T.Quaternion().setFromUnitVectors(new T.Vector3(1, 0, 0), v.clone().normalize())
    const m = new T.Matrix4().makeRotationFromQuaternion(q)
    m.setPosition(s.lerp(e, 0.5))
    new Model(this, m).box(0, 0, 0, v.length(), h, w, c)
  }
  slab(points, bottom, top, c, radius = 0.02) {
    const shape = new T.Shape(points.map(([x, z]) => new T.Vector2(x, -z)))
    const g = new T.ExtrudeGeometry(shape, {
      depth: top - bottom - 2 * radius,
      steps: 1,
      bevelEnabled: radius > 0,
      bevelSize: radius,
      bevelThickness: radius,
      bevelSegments: 2,
    })
    g.rotateX(-Math.PI / 2)
    this.add(g, c, 0, bottom + radius, 0)
  }
  triangle(a, b, c, paint) {
    const geom = new T.BufferGeometry()
    geom.setAttribute('position', new T.Float32BufferAttribute([...a, ...b, ...c], 3))
    geom.computeVertexNormals()
    this.add(geom, paint)
  }
}
