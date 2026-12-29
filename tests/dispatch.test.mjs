import test from 'node:test'
import assert from 'node:assert/strict'
import { maps, project, portrait, TONES } from '../src/network.mjs'
import { Dispatch, position } from '../src/dispatch.mjs'

// A dispatcher that only acts on the closest approaching train can solve
// every timetable. It never writes internal state or moves a train directly.
function guide(game) {
  for (const [i, edge] of game.map.keys.entries()) {
    const train = game.trains.find((t) => t.route.at(-1) === edge)
    if (!train) continue
    const direction = edge.out.findIndex((out) => out.targets.includes(train.goal))
    assert.ok(direction >= 0)
    if (game.gates[i] !== direction) game.switch(i)
  }
}
for (const map of maps) {
  test(map.name + ' has a single route to each destination', () => {
    const targets = map.root.targets
    assert.deepEqual([...targets].sort(), map.ends.map((e) => e.key).sort())
    assert.equal(new Set(targets).size, targets.length)
    for (const e of Object.values(map.tracks)) {
      assert.equal(e.out.length, e.stop ? 0 : 2)
      if (e.stop) assert.ok(TONES[e.key])
      const [x, z] = e.end
      assert.equal(e.at(e.length).x, x)
      assert.equal(e.at(e.length).z, z)
      assert.ok(Math.abs(e.at(e.length).a) < 0.00001)
      for (const path of e.out) {
        const p = path.at(0)
        assert.equal(p.x, x)
        assert.equal(p.z, z)
        assert.equal(p.a, 0)
      }
      for (let d = 0.05; d < e.length; d += 0.05) {
        const a = e.at(d - 0.05),
          b = e.at(d)
        assert.ok(Math.abs(0.05 - Math.hypot(a.x - b.x, a.z - b.z)) < 0.00015)
        assert.ok(Math.abs(a.a) < (76 * Math.PI) / 180, 'Sprite angle covered')
      }
    }
    for (const projectPoint of [project, portrait]) {
      for (const key of map.keys) {
        for (const other of map.keys) {
          if (key === other) continue
          const a = projectPoint(...key.end),
            b = projectPoint(...other.end)
          assert.ok(Math.hypot(a[0] - b[0], a[1] - b[1]) > 4.5)
        }
      }
    }
  })
  test(map.name + ' can be played to a perfect finish at different frame rates', () => {
    for (let seed = 0; seed < 24; seed++) {
      const dt = [1 / 60, 0.035, 0.119, 0.24][seed % 4]
      const game = new Dispatch(map, false, seed)
      const events = []
      game.toggle()
      while (!game.done && game.time < 150) {
        guide(game)
        game.step(dt, (name, t) => events.push([name, t.id, t.goal]))
        for (const t of game.trains) {
          const p = position(t)
          assert.ok(Number.isFinite(p.x) && Number.isFinite(p.z))
          if (t.route.length === 1 && t.d < 2.135) assert.equal(position(t, 2.135), null)
          const car = position(t, 2.135)
          if (car) assert.ok(Math.hypot(car.x - p.x, car.z - p.z) < 2.14)
        }
      }
      assert.equal(game.phase, 'won')
      assert.equal(game.sent, map.total)
      assert.equal(game.good, map.total)
      assert.equal(game.errors, 0)
      assert.equal(game.best, map.total)
      assert.equal(game.remaining, 0)
      assert.equal(events.filter(([e]) => e === 'correct').length, map.total)
      assert.equal(events.filter(([e]) => e === 'finish').length, 1)
      assert.equal(events.filter(([e]) => e === 'launch').length, map.total - 1)
      const before = JSON.stringify(game.trains)
      game.step(1)
      assert.equal(before, JSON.stringify(game.trains))
      assert.equal(game.switch(0), false)
    }
  })
  test(map.name + ' ends on the third wrong delivery', () => {
    const g = new Dispatch(map, false, 513)
    g.toggle()
    g.step(180)
    assert.equal(g.phase, 'lost')
    assert.equal(g.errors, 3)
    const time = g.time
    g.toggle()
    g.step(0.5)
    assert.equal(g.time, time)
    assert.equal(g.phase, 'lost')
  })
  test(map.name + ' endless mode keeps launching without overlapping', () => {
    const g = new Dispatch(map, true, 304)
    g.toggle()
    while (g.time < 315) {
      guide(g)
      g.step(0.13)
      assert.ok(!g.done)
      for (let i = 1; i < g.trains.length; i++) {
        const a = g.trains[i - 1],
          b = g.trains[i]
        if (a.route.at(-1) === b.route.at(-1) && !a.arrived) assert.ok(a.d - b.d >= 4.47)
      }
    }
    assert.ok(g.good > map.total * 3)
    assert.equal(g.errors, 0)
    assert.ok(g.speed <= map.velocity * 1.86)
  })
}
test('a trailing carriage cannot be diverted by a later flip', () => {
  const g = new Dispatch(maps[0], false, 712)
  g.switch(0)
  g.toggle()
  while (g.trains[0].route.length === 1) g.step(0.03)
  const t = g.trains[0],
    engine = position(t),
    tail = position(t, 2.135)
  g.switch(0)
  assert.deepEqual(position(t), engine)
  assert.deepEqual(position(t, 2.135), tail)
  assert.equal(t.route.at(-1).key, 0)
  g.step(1.33)
  assert.deepEqual(position(t, 2.135), t.route[1].at(t.d - 2.135))
})
test('ready and paused states allow planning without moving the clock', () => {
  const g = new Dispatch(maps[0])
  g.step(5)
  assert.equal(g.time, 0)
  g.toggle()
  g.step(1.4)
  g.toggle()
  const t = g.time,
    d = g.trains[0].d
  assert.ok(g.switch(0))
  assert.equal(g.switch(-1), false)
  assert.equal(g.switch(2), false)
  g.step(12)
  assert.equal(g.time, t)
  assert.equal(g.trains[0].d, d)
  g.toggle()
  g.step(0.15)
  assert.ok(g.time > t)
})
