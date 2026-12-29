import { random } from './network.mjs'

// A train remembers its own path through switches. Changing a switch after the
// engine has passed must never re-route the cars that are still behind it.
export function position(train, behind = 0) {
  let d = train.d - behind,
    i = train.route.length - 1
  while (d < 0 && i > 0) d += train.route[--i].length
  return d < 0 ? null : train.route[i].at(d)
}

export class Dispatch {
  constructor(map, endless = false, seed = Math.random() * 4294967296) {
    this.map = map
    this.endless = endless
    this.rng = random(seed)
    this.phase = 'ready'
    this.gates = map.initial.slice()
    this.queue = map.preview.slice()
    this.sent = this.good = this.errors = this.streak = this.best = 0
    this.time = this.spawnIn = 0
    this.trains = []
    this.launch()
    const first = this.trains[0]
    first.d = Math.min(3.12, map.root.length * 0.49)
    this.spawnIn = (6.3 - first.d) / map.velocity
  }
  launch() {
    const goal = this.queue.shift()
    const last = this.queue.at(-1),
      n = this.map.ends.length
    let next = Math.floor(this.rng() * (n - 1))
    if (next >= last) next++
    this.queue.push(next)
    this.trains.push({
      id: ++this.sent,
      goal,
      d: 0,
      route: [this.map.root],
      arrived: false,
      age: 0,
    })
  }
  switch(i) {
    if (i < 0 || i >= this.gates.length || this.done) return false
    this.gates[i] ^= 1
    return true
  }
  get done() {
    return this.phase === 'won' || this.phase === 'lost'
  }
  get total() {
    return this.endless ? Infinity : this.map.total
  }
  get remaining() {
    return this.total - this.sent
  }
  get speed() {
    return (
      this.map.velocity *
      (1 + Math.min(this.endless ? 0.86 : 0.22, this.time * (this.endless ? 0.0045 : 0.0036)))
    )
  }
  toggle() {
    if (!this.done) this.phase = this.phase === 'running' ? 'paused' : 'running'
  }
  // Delta is simulated time. Substeps keep dispatch ordering reproducible on
  // slow devices and when the player speeds up the clock.
  step(dt, notify = () => {}) {
    while (dt > 0 && this.phase === 'running') {
      const h = Math.min(dt, 1 / 60)
      dt -= h
      this.time += h
      this.spawnIn -= h
      if (this.spawnIn <= 0 && this.remaining > 0) {
        this.launch()
        this.spawnIn = Math.max(
          4.6 / this.speed,
          this.map.interval / (1 + this.time * (this.endless ? 0.009 : 0.004)),
        )
        notify('launch', this.trains.at(-1))
      }
      for (const train of this.trains) {
        if (train.arrived) {
          train.age += h
          continue
        }
        const edge = train.route.at(-1)
        train.d += h * this.speed
        if (!edge.stop && train.d >= edge.length) {
          train.d -= edge.length
          train.route.push(edge.out[this.gates[this.map.keys.indexOf(edge)]])
          notify('pass', train, edge)
        } else if (edge.stop && train.d >= edge.length - 0.9) {
          train.arrived = true
          train.d = edge.length - 0.9
          train.success = train.goal === edge.key
          if (train.success) {
            this.good++
            this.best = Math.max(this.best, ++this.streak)
          } else {
            this.streak = 0
            this.errors++
          }
          notify(train.success ? 'correct' : 'error', train, edge)
          if (this.errors === 3 || this.good + this.errors === this.total) {
            this.phase = this.errors === 3 ? 'lost' : 'won'
            notify('finish', train, edge)
            break
          }
        }
      }
      this.trains = this.trains.filter((t) => !t.arrived || t.age < 0.52)
    }
  }
}
