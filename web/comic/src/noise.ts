/** What one hears while reading, made on the spot: no file is loaded for it, and nothing sounds until somebody switches it on. */
import type { Sound } from './format'

/** What each place is made of: wind or water (how low, how loud, how slowly it comes and goes), and a hum. */
const BEDS: Record<Sound, { low: number; loud: number; every: number; hum?: number[] }> = {
  water: { low: 420, loud: 0.09, every: 4.6 }, portal: { low: 760, loud: 0.05, every: 2.2, hum: [55, 82.7, 110.6] }, night: { low: 300, loud: 0.06, every: 7 },
  crowd: { low: 520, loud: 0.05, every: 1.7 }, diner: { low: 180, loud: 0.05, every: 9, hum: [61.7, 123.6] },
}
export function startNoise() {
  const ctx = new AudioContext()
  const master = new GainNode(ctx, { gain: 0.9 })
  master.connect(ctx.destination)
  const hiss = new AudioBuffer({ length: ctx.sampleRate * 3, sampleRate: ctx.sampleRate })
  const all = hiss.getChannelData(0)
  for (let i = 0; i < all.length; i++) all[i] = Math.random() * 2 - 1
  let bed: { out: GainNode; stop: () => void } | null = null
  let timer = 0
  let now: Sound | null = null
  const note = (type: OscillatorType, from: number, to: number, loud: number, long: number, wait = 0) => {
    const at = ctx.currentTime + wait
    const [o, g] = [new OscillatorNode(ctx, { type, frequency: from }), new GainNode(ctx, { gain: 0 })]
    o.frequency.exponentialRampToValueAtTime(to, at + long)
    g.gain.setValueAtTime(0, at)
    g.gain.linearRampToValueAtTime(loud, at + Math.min(0.012, long / 4))
    g.gain.exponentialRampToValueAtTime(0.0001, at + long)
    o.connect(g).connect(master)
    o.start(at)
    o.stop(at + long + 0.02)
  }
  const puff = (type: BiquadFilterType, f: number, q: number, loud: number, long: number, wait = 0) => {
    const at = ctx.currentTime + wait
    const [s, b, g] = [new AudioBufferSourceNode(ctx, { buffer: hiss }), new BiquadFilterNode(ctx, { type, frequency: f, Q: q }), new GainNode(ctx, { gain: 0 })]
    g.gain.setValueAtTime(0, at)
    g.gain.linearRampToValueAtTime(loud, at + long * 0.25)
    g.gain.exponentialRampToValueAtTime(0.0001, at + long)
    s.connect(b).connect(g).connect(master)
    s.start(at, Math.random() * 2, long + 0.05)
  }
  /** Somebody says something, and nobody could write it down. The game does it the same way. */
  const mumble = (low: number, many = 9, loud = 1) => { for (let i = 0; i < many; i++) { const f = low * (0.8 + Math.random() * 0.6); note('sawtooth', f, f * (0.8 + Math.random() * 0.4), 0.03 * loud, 0.09, i * 0.13); puff('bandpass', 500 + Math.random() * 1300, 4, 0.05 * loud, 0.08, i * 0.13) } }
  /** What happens there now and then. */
  const once: Record<Sound, () => void> = {
    water: () => { const f = [659, 784, 988][Math.floor(Math.random() * 3)]!; note('sine', f, f, 0.025, 1.6); note('sine', f * 2.76, f * 2.76, 0.008, 0.7) },
    portal: () => note('sine', 210 + Math.random() * 90, 640, 0.03, 0.22),
    night: () => { for (let i = 0; i < 3; i++) note('sine', 2300, 2250, 0.008, 0.06, i * 0.1) },
    crowd: () => mumble(90 + Math.random() * 190, 6, 0.7),
    diner: () => { note('triangle', 1700 + Math.random() * 900, 1500, 0.022, 0.13); note('triangle', 2900, 2600, 0.012, 0.08, 0.03) },
  }
  const stop = () => { clearTimeout(timer); if (!bed) return; const old = bed; bed = null; old.out.gain.setTargetAtTime(0, ctx.currentTime, 0.18); setTimeout(old.stop, 1200) }
  return {
    /** Goes over to another place. */
    at(where: Sound | null) {
      if (where === now) return
      now = where
      stop()
      if (!where) return
      void ctx.resume()
      const { low, loud, every, hum = [] } = BEDS[where]
      const out = new GainNode(ctx, { gain: 0 })
      out.connect(master)
      out.gain.setTargetAtTime(1, ctx.currentTime, 0.4)
      const [s, b, g] = [new AudioBufferSourceNode(ctx, { buffer: hiss, loop: true }), new BiquadFilterNode(ctx, { type: 'lowpass', frequency: low }), new GainNode(ctx, { gain: loud })]
      const [wave, much] = [new OscillatorNode(ctx, { frequency: 1 / every }), new GainNode(ctx, { gain: loud * 0.6 })]
      wave.connect(much).connect(g.gain)
      s.connect(b).connect(g).connect(out)
      const tones = hum.map((f) => { const o = new OscillatorNode(ctx, { type: 'triangle', frequency: f }); o.connect(new GainNode(ctx, { gain: 0.035 })).connect(out); return o })
      const nodes = [s, wave, ...tones]
      for (const n of nodes) n.start()
      bed = { out, stop: () => { for (const n of nodes) n.stop(); out.disconnect() } }
      const again = () => { timer = window.setTimeout(() => { once[where](); again() }, (where === 'crowd' ? 400 : 1800) + Math.random() * (where === 'crowd' ? 500 : 3200)) }
      again()
    },
    turn() { puff('highpass', 1900, 0.6, 0.1, 0.2); puff('bandpass', 900, 0.8, 0.08, 0.14, 0.09) },
    mumble(low: number, many?: number) { void ctx.resume(); mumble(low, many) },
    close() { stop(); void ctx.close() },
  }
}
export type Noise = ReturnType<typeof startNoise>
