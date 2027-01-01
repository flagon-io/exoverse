/** The car radio: stations that make up their music as they go, so there is nothing to download and nothing to license. */
export type Station = { name: string; bpm: number; chords: number[][]; bass: OscillatorType; lead: OscillatorType; swing: number; kick: number[]; snare: number[]; hat: number; busy: number; cutoff: number }
export const STATIONS: Station[] = [
  { name: 'Low Ink', bpm: 78, chords: [[57, 60, 64, 67], [53, 57, 60, 64], [50, 53, 57, 60], [55, 59, 62, 65]], bass: 'sine', lead: 'triangle', swing: 0.22, kick: [0, 7, 10], snare: [4, 12], hat: 2, busy: 0.3, cutoff: 1500 },
  { name: 'Night Drive', bpm: 104, chords: [[57, 60, 64, 69], [53, 57, 60, 65], [48, 52, 55, 60], [55, 59, 62, 67]], bass: 'sawtooth', lead: 'square', swing: 0, kick: [0, 4, 8, 12], snare: [4, 12], hat: 2, busy: 0.6, cutoff: 2600 },
  { name: 'Block Party', bpm: 122, chords: [[60, 64, 67, 71], [57, 60, 64, 67], [62, 65, 69, 72], [55, 59, 62, 65]], bass: 'square', lead: 'triangle', swing: 0.1, kick: [0, 4, 8, 12], snare: [4, 12, 15], hat: 1, busy: 0.75, cutoff: 3400 },
]
const hz = (note: number) => 440 * 2 ** ((note - 69) / 12)

/** stations: what it can play. */
export function startRadio(ctx: AudioContext, out: AudioNode, noise: AudioBuffer, stations = STATIONS) {
  const level = ctx.createGain()
  level.gain.value = 0
  level.connect(out)
  let station: Station | null = null
  let step = 0
  let at = 0
  let bar: number[] = []
  const play = (type: OscillatorType, note: number, when: number, long: number, loud: number, cut = 6000) => {
    const [o, g, f] = [ctx.createOscillator(), ctx.createGain(), ctx.createBiquadFilter()]
    o.type = type
    o.frequency.value = hz(note)
    f.type = 'lowpass'
    f.frequency.value = cut
    g.gain.setValueAtTime(0.0001, when)
    g.gain.exponentialRampToValueAtTime(loud, when + 0.012)
    g.gain.exponentialRampToValueAtTime(0.0001, when + long)
    o.connect(f).connect(g).connect(level)
    o.start(when)
    o.stop(when + long + 0.02)
    return o
  }
  const hiss = (when: number, long: number, loud: number, from: number) => {
    const [s, g, f] = [ctx.createBufferSource(), ctx.createGain(), ctx.createBiquadFilter()]
    s.buffer = noise
    f.type = 'highpass'
    f.frequency.value = from
    g.gain.setValueAtTime(loud, when)
    g.gain.exponentialRampToValueAtTime(0.0001, when + long)
    s.connect(f).connect(g).connect(level)
    s.start(when, Math.random())
    s.stop(when + long)
  }
  function write(s: Station) {
    const beat = 60 / s.bpm / 4
    const k = step % 16
    const chord = s.chords[Math.floor(step / 16) % s.chords.length]
    const when = at + (k % 2 ? beat * s.swing : 0)
    if (!k) {
      // a phrase of its own for every other bar
      if (Math.floor(step / 16) % 2 === 0) bar = Array.from({ length: 16 }, (_, i) => (Math.random() < s.busy * (i % 2 ? 0.45 : 0.8) ? Math.floor(Math.random() * 4) + (Math.random() < 0.3 ? 4 : 0) : -1))
      for (const n of chord) play('triangle', n, when, beat * 15, 0.035, s.cutoff)
    }
    if (s.kick.includes(k)) play('sine', 40, when, 0.22, 0.4).frequency.exponentialRampToValueAtTime(38, when + 0.18)
    if (s.snare.includes(k)) hiss(when, 0.14, 0.09, 1400)
    if (k % s.hat === 0) hiss(when, 0.035, 0.025, 7000)
    if ([0, 3, 6, 10, 12].includes(k)) play(s.bass, chord[0] - 24, when, beat * 2.4, s.bass === 'sine' ? 0.22 : 0.07, 500)
    if (bar[k] >= 0) play(s.lead, chord[bar[k] % 4] + 12 * Math.floor(bar[k] / 4) + 12, when, beat * 1.9, s.lead === 'square' ? 0.018 : 0.045, s.cutoff)
    step++
    at += beat
  }
  return {
    tune(index: number) {
      station = stations[index] ?? null
      step = 0
      at = ctx.currentTime + 0.05
    },
    tick(loud: number) {
      const on = loud > 0
      level.gain.setTargetAtTime(station ? loud : 0, ctx.currentTime, 0.12)
      if (!station || !on) return void (at = Math.max(at, ctx.currentTime + 0.05))
      if (at < ctx.currentTime) at = ctx.currentTime + 0.05
      while (at < ctx.currentTime + 0.25) write(station)
    },
  }
}
