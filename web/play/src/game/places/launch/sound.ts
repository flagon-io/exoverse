/**
 * How a rocket sounds: something very large and very low, that one feels first, and a crackle over it, like a sheet that is torn a hundred
 * times a second. From inside only the low part of it comes through the seat. Nothing in it is higher than a voice.
 */
export type Roar = { /** How hard it pushes, from 0 to 1, as far as one hears it. */ push: number; /** Whether one sits in it, and how much air there is outside to crackle. */ inside: boolean; air: number; /** What hums by itself: a crate, and air going around. */ hum: number }
export function rocketSound(ctx: AudioContext, into: AudioNode, noise: AudioBuffer) {
  const to = (p: AudioParam, v: number, soft: number) => p.setTargetAtTime(v, ctx.currentTime, soft)
  // nothing gets louder than this, however many parts of it come together
  const guard = ctx.createDynamicsCompressor()
  Object.assign(guard.threshold, { value: -16 }); Object.assign(guard.ratio, { value: 8 }); Object.assign(guard.attack, { value: 0.01 }); Object.assign(guard.release, { value: 0.3 })
  guard.connect(into)
  const layer = (type: BiquadFilterType, hz: number, q: number, source: AudioBuffer, rate = 1) => {
    const [g, f, s] = [ctx.createGain(), ctx.createBiquadFilter(), ctx.createBufferSource()]
    g.gain.value = 0
    f.type = type; f.frequency.value = hz; f.Q.value = q
    Object.assign(s, { buffer: source, loop: true }); s.playbackRate.value = rate
    s.connect(f).connect(g).connect(guard)
    s.start()
    return { g, f }
  }
  // the crackle: small claps, never at the same distance, each with a sharp front and a soft end
  const rate = ctx.sampleRate
  const claps = ctx.createBuffer(1, rate * 4, rate)
  const d = claps.getChannelData(0)
  for (let at = 0; at < d.length;) {
    const loud = Math.random() ** 2.4
    const long = rate * (0.006 + 0.02 * Math.random())
    for (let i = 0; i < long && at + i < d.length; i++) d[at + i] += loud * (Math.random() * 1.2 - 0.6 + 0.7 * (1 - (2 * i) / long)) * Math.exp((-4 * i) / long)
    at += Math.floor(rate * (0.004 + 0.045 * Math.random() ** 2))
  }
  const [deep, body, tear] = [layer('lowpass', 70, 0.8, noise, 0.5), layer('lowpass', 190, 0.5, noise, 0.8), layer('bandpass', 420, 0.5, claps)]
  const [wind, own] = [layer('bandpass', 310, 0.7, noise, 0.6), ctx.createGain()]
  own.gain.value = 0
  own.connect(guard)
  // the note of the crate, which is the one of the machine at home
  const tones = [98, 98.6, 147].map((hz, i) => { const o = ctx.createOscillator(); const g = ctx.createGain(); g.gain.value = [1, 0.7, 0.25][i]; o.frequency.value = hz; o.connect(g).connect(own); o.start(); return o })
  return {
    now({ push, inside, air, hum }: Roar) {
      const soft = 0.12
      to(deep.g.gain, push * (inside ? 0.95 : 0.8), soft)
      to(body.g.gain, push * (inside ? 0.34 : 0.55) * (0.35 + 0.65 * air), soft)
      to(body.f.frequency, inside ? 130 + 60 * air : 150 + 190 * push, 0.3)
      to(tear.g.gain, push * air * (inside ? 0.1 : 0.62), soft)
      to(tear.f.frequency, inside ? 240 : 300 + 260 * push, 0.3)
      to(wind.g.gain, hum * 0.02, 0.6)
      to(own.gain, hum * 0.018, 0.6)
    },
    stop() { for (const l of [deep, body, tear, wind]) l.g.disconnect(); for (const o of tones) o.stop(); guard.disconnect() },
  }
}
