// Short mechanical clicks, a platform bell and a steam whistle. Sounds are
// synthesized only after input, and the game can run without an audio device.
export class Effects {
  constructor(enabled) {
    this.enabled = enabled
    this.ctx = null
  }
  unlock() {
    if (!this.enabled || !window.AudioContext) return
    try {
      this.ctx ??= new AudioContext()
      if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {})
    } catch {
      this.enabled = false
    }
  }
  ping(hz, length, volume = 0.07, delay = 0, ratio = 1, wave = 'sine') {
    if (!this.ctx || !this.enabled) return
    const c = this.ctx,
      osc = c.createOscillator(),
      gain = c.createGain(),
      start = c.currentTime + delay
    osc.type = wave
    osc.frequency.setValueAtTime(hz, start)
    osc.frequency.exponentialRampToValueAtTime(hz * ratio, start + length)
    gain.gain.setValueAtTime(0.0001, start)
    gain.gain.exponentialRampToValueAtTime(volume, start + 0.007)
    gain.gain.exponentialRampToValueAtTime(0.0001, start + length)
    osc.connect(gain)
    gain.connect(c.destination)
    osc.start(start)
    osc.stop(start + length + 0.01)
  }
  click() {
    this.ping(490, 0.082, 0.086, 0, 0.4, 'triangle')
    this.ping(735, 0.068, 0.036, 0.028, 0.53)
  }
  whistle() {
    this.ping(684, 0.57, 0.047, 0, 1.077)
    this.ping(1018, 0.54, 0.022, 0.032, 1.082)
  }
  arrive(good) {
    if (good) {
      this.ping(1280, 0.68, 0.054)
      this.ping(2591, 0.245, 0.023)
      this.ping(1539, 0.53, 0.027, 0.063)
    } else {
      this.ping(245, 0.37, 0.098, 0, 0.56, 'triangle')
      this.ping(196, 0.41, 0.097, 0.083, 0.486, 'triangle')
    }
  }
}
