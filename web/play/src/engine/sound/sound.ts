/** Everything one hears, made up on the spot: there are no recordings. */
import { TUNES } from './jukebox'
import { startRadio } from './radio'
import { rainfall } from './rain'
import { type Roar, rocketSound } from '@/game/places/launch/sound'
import { knock, type Knock } from './golfsound'

export type Hearing = { driving: boolean; speed: number; gas: number; slide: number; indoors: boolean; night: boolean; /** Whether there is anything about that sings: not in the rain, and not in space. */ wild: boolean; traffic: { far: number; speed: number } | null; /** How deep the engine is: 1 for a car. */ deep: number; /** How hard it rains, from 0 to 1. */ rain: number; jet: number; paused: boolean }
/** What a foot comes down on. */
export type Sole = 'floor' | 'carpet' | 'road' | 'grass' | 'dust'
/** What the things from the stores on Exo have to say. */
export type Noise = 'doorbell' | 'choir' | 'quack' | 'goose' | 'bell' | 'strike' | 'spring' | 'open' | 'back' | 'sorry' | 'page' | 'cold' | 'fuse' | 'burst' | 'faraway' | 'rude'
export type Sound = {
  toy: (what: Noise) => void
  /** Browsers only let a page be heard after someone touched it. */
  wake: () => void
  tick: (now: Hearing) => void
  /** A foot: on what, and whether it is in a hurry. */
  step: (on: Sole | boolean, run: boolean) => void
  thump: (force: number) => void
  click: () => void
  door: () => void
  /** A door that doesn't open. */
  rattle: () => void
  garage: () => void
  horn: (on: boolean, far?: number) => void
  chime: (last: boolean) => void
  /** The ship takes its breath, jumps, or falls out of it. */
  warp: (what: 'charge' | 'jump' | 'drop') => void
  /** The engine of the ship, for as long as somebody sits in it: how hard it pushes, and how far the burner is open, from 0 to 1. */
  burner: (push: number, heat: number) => void
  /** Somebody else's rocket, as loud as it is where one is: see launch/sound.ts. null: it is not there. */
  rocket: (now: Roar | null) => void
  beep: (last: boolean) => void
  coin: () => void
  bark: () => void
  purr: () => void
  whistle: () => void
  /** Somebody says something that nobody could write down. */
  mumble: (loud: boolean) => void
  clang: (force: number) => void
  /** What runs in the house, each from 0 to 1. */
  house: (now: { water: number; bubbles: number; motor: number; fire: number }) => void
  tock: (force: number) => void
  /** A golf ball: what it met, and how hard, from 0 to 1. One short sound each time. */
  golf: (what: Knock, force: number) => void
  /** One plain note, for whatever sings, hums or is tuned. */
  sing: (hz: number, seconds: number, force?: number) => void
  flush: () => void
  /** Chalk on a wall. */
  scratch: () => void
  munch: () => void
  pour: () => void
  /** What is heard over a counter. set: a glass that is put down. */
  serve: (what: 'set' | 'slide' | 'stream' | 'cork' | 'grind' | 'steam' | 'gulp' | 'scribble' | 'lid' | 'sizzle' | 'plop' | 'rustle' | 'scoop' | 'beep' | 'tape' | 'bite') => void
  splash: () => void
  /** One drop, in a cave. */
  drip: () => void
  /** The blaster: a shot, where it ends, too hot, or a friend in front of it. */
  blast: (what: 'shot' | 'wall' | 'body' | 'weak' | 'hot' | 'safe') => void
  /** The portal gun in the hand: it comes up, its dial turns, or it takes a breath before it shoots. */
  gun: (what: 'up' | 'dial' | 'charge') => void
  /** The cutter, for as long as it is in something: a motor that starts, bites, climbs, and runs down again. through: from 0 to 1, or null for nothing. */
  cutter: (through: number | null) => void
  /** What the portal gun shoots: a drop on its way, and a door where it lands. */
  goo: (what: 'shot' | 'splat' | 'pop') => void
  /** On the way from one place to another: in, and out on the other side. */
  pass: (way: 'in' | 'out', kind: 'goo' | 'hatch' | 'chalk' | 'ink' | 'jar') => void
  /** Tunes the car radio to a station, or -1 for off, and sets how loud everything is. */
  set: (station: number, volume: number, music: number) => void
  /** The bar around the corner, or the one one is in: which song, how close it is and how open the way to it, and how many people talk in there, each from 0 to 1. */
  bar: (now: { tune: number; near: number; open: number; crowd: number } | null) => void
  /** Downstairs, for as long as it is called: how near the lava is, how hard it blows, how cold it is, and how somebody large breathes, all from 0 to 1. */
  depth: (now: { lava: number; wind: number; cold: number; breath: number; stir: number }) => void
  /** Thousands of people, for as long as it is called: how near they are, and whether something has just pleased them, from 0 to 1. */
  crowd: (near: number, cheer: number) => void
  /** The Ward, for as long as it is called: how full all of them are with air, how near one is to somebody asleep, and how quiet it has become, from 0 to 1. */
  ward: (now: { breath: number; near: number; quiet: number }) => void
  stop: () => void
}

/** How hard the least of all rain is. */
const DRIZZLE = 0.15
export function startSound(): Sound {
  let ctx: AudioContext | null = null
  let master: GainNode
  let noise: AudioBuffer
  let [loud, music] = [0.7, 0.55]
  let bird = 2
  let engine: { low: OscillatorNode; high: OscillatorNode; gain: GainNode; filter: BiquadFilterNode }
  let radio: ReturnType<typeof startRadio> | null = null
  let station = -1
  let [air, tires, pass, jet, tap, spa]: { gain: GainNode; filter: BiquadFilterNode }[] = []
  let motor: GainNode | null = null
  /** Made at the first drop. */
  let rain: { hard: number; under: boolean; gain: GainNode }[] | null = null
  let burn: { roar: { gain: GainNode; filter: BiquadFilterNode }; fire: { gain: GainNode; filter: BiquadFilterNode }; flutter: GainNode; deep: GainNode; hum: GainNode; tones: OscillatorNode[] } | null = null
  let horn: { gain: GainNode } | null = null
  let lift: ReturnType<typeof rocketSound> | null = null
  let pit: { all: GainNode; ground: ReturnType<typeof steadyNoise>; lava: ReturnType<typeof steadyNoise>; wind: ReturnType<typeof steadyNoise>; nose: ReturnType<typeof steadyNoise>; choir: GainNode[]; ice: GainNode } | null = null
  let asleep: { all: GainNode; air: ReturnType<typeof steadyNoise>; close: ReturnType<typeof steadyNoise>; notes: GainNode[] } | null = null
  let many: { all: GainNode; low: ReturnType<typeof steadyNoise>; high: ReturnType<typeof steadyNoise>; ah: GainNode } | null = null
  let saw: { g: GainNode; motor: OscillatorNode[]; body: BiquadFilterNode; hiss: ReturnType<typeof steadyNoise>; on: boolean } | null = null
  let bar: { player: ReturnType<typeof startRadio>; walls: BiquadFilterNode; hum: { gain: GainNode; filter: BiquadFilterNode }; tune: number } | null = null

  const gain = (value: number, into: AudioNode = master) => {
    const g = ctx!.createGain()
    g.gain.value = value
    g.connect(into)
    return g
  }
  const filter = (type: BiquadFilterType, hz: number, q: number, into: AudioNode) => {
    const f = ctx!.createBiquadFilter()
    Object.assign(f, { type })
    f.frequency.value = hz
    f.Q.value = q
    f.connect(into)
    return f
  }
  const tone = (type: OscillatorType, hz: number, into: AudioNode) => {
    const o = ctx!.createOscillator()
    o.type = type
    o.frequency.value = hz
    o.connect(into)
    return o
  }
  const rush = (into: AudioNode, loop: boolean) => {
    const s = ctx!.createBufferSource()
    s.buffer = noise
    s.loop = loop
    s.connect(into)
    return s
  }
  const steadyNoise = (type: BiquadFilterType, hz: number, q: number, into: AudioNode = master) => {
    const g = gain(0, into)
    const f = filter(type, hz, q, g)
    rush(f, true).start()
    return { gain: g, filter: f }
  }
  /** Rain in both ears, not the same in either. */
  const pour = (roof: boolean, hard: number) => {
    const g = gain(0)
    // a rate of its own: nothing in it is high enough to need more
    const ears = [rainfall(24000, roof, hard), rainfall(24000, roof, hard)]
    const b = ctx!.createBuffer(2, ears[0].length, 24000)
    ears.forEach((sound, ear) => b.copyToChannel(sound, ear))
    const s = ctx!.createBufferSource()
    Object.assign(s, { buffer: b, loop: true })
    s.connect(g)
    s.start()
    return g
  }
  const to = (p: AudioParam, value: number, slow = 0.08) => p.setTargetAtTime(value, ctx!.currentTime, slow)
  /** A short sound of its own: noise through a filter, that dies away. */
  function puff(type: BiquadFilterType, hz: number, q: number, loud: number, long: number, wait = 0) {
    if (!ctx) return
    const at = ctx.currentTime + wait
    const g = gain(0)
    g.gain.setValueAtTime(loud, at)
    g.gain.exponentialRampToValueAtTime(0.0005, at + long)
    const s = rush(filter(type, hz, q, g), false)
    s.start(at, Math.random())
    s.stop(at + long)
  }
  /** Something that rubs over something: noise that comes and goes, and never hits. */
  function scuff(hz: number, q: number, loud: number, rise: number, fall: number, wait = 0) {
    if (!ctx) return
    const at = ctx.currentTime + wait
    const g = gain(0)
    g.gain.setValueAtTime(0, at)
    g.gain.linearRampToValueAtTime(loud, at + rise)
    g.gain.setTargetAtTime(0, at + rise, fall / 3)
    const s = rush(filter('highpass', 300, 0.5, filter('bandpass', hz, q, g)), false)
    s.start(at, Math.random())
    s.stop(at + rise + fall * 2)
  }
  let foot = 1
  function note(type: OscillatorType, from: number, til: number, loud: number, long: number, wait = 0, into: AudioNode = master) {
    if (!ctx) return
    const at = ctx.currentTime + wait
    const g = gain(0, into)
    g.gain.setValueAtTime(0.0005, at)
    g.gain.exponentialRampToValueAtTime(loud, at + Math.min(0.012, long / 3))
    g.gain.exponentialRampToValueAtTime(0.0005, at + long)
    const o = tone(type, from, g)
    o.frequency.setValueAtTime(from, at)
    o.frequency.exponentialRampToValueAtTime(til, at + long)
    o.start(at)
    o.stop(at + long)
  }
  /** Birds by day and crickets by night. Walls keep out what is high, which is nearly all of it: from indoors they are far off and dull. */
  let walls: BiquadFilterNode | null = null
  function wildlife(night: boolean, loud: number, inside: boolean) {
    const into = inside ? (walls ??= filter('lowpass', 850, 0.4, filter('lowpass', 1100, 0.4, master))) : master
    if (night) {
      const hz = 4100 + Math.random() * 500
      for (let i = 0; i < 3; i++) note('sine', hz, hz, 0.012 * loud, 0.045, i * 0.06, into)
      return
    }
    const hz = 2300 + Math.random() * 2200
    const n = 2 + Math.floor(Math.random() * 4)
    for (let i = 0; i < n; i++) note('sine', hz * (1 + Math.random() * 0.25), hz * (0.75 + Math.random() * 0.5), 0.02 * loud, 0.07 + Math.random() * 0.06, i * (0.11 + Math.random() * 0.05), into)
  }
  return {
    wake() {
      // one that was still waiting for a first click when the game closed is no news
      if (ctx) return void (ctx.state === 'suspended' && ctx.resume().catch(() => {}))
      ctx = new AudioContext()
      master = ctx.createGain()
      master.gain.value = loud
      master.connect(ctx.destination)
      noise = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate)
      const data = noise.getChannelData(0)
      for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1
      const g = gain(0)
      const f = filter('lowpass', 300, 1, g)
      engine = { low: tone('sawtooth', 40, f), high: tone('square', 80, gain(0.35, f)), gain: g, filter: f }
      engine.low.start()
      engine.high.start()
      air = steadyNoise('lowpass', 260, 0.5)
      tires = steadyNoise('bandpass', 900, 3)
      pass = steadyNoise('lowpass', 420, 0.7)
      jet = steadyNoise('bandpass', 620, 0.7)
      tap = steadyNoise('bandpass', 2400, 0.6)
      spa = steadyNoise('lowpass', 520, 2)
      motor = gain(0)
      tone('triangle', 58, motor).start()
      tone('triangle', 87.5, gain(0.4, motor)).start()
      const [deep, hum] = [gain(0), gain(0)]
      burn = { roar: steadyNoise('lowpass', 90, 0.4), fire: steadyNoise('lowpass', 420, 0.3), flutter: ctx.createGain(), deep, hum, tones: [tone('sine', 34, deep), tone('sine', 35.3, deep), tone('triangle', 51, deep), tone('sine', 102, hum), tone('sine', 153.6, hum)] }
      burn.tones.forEach((o) => o.start())
      // fire is never even: noise, played so slowly that one hears it come and go instead, tugs at how loud it is
      const licks = ctx.createBufferSource()
      Object.assign(licks, { buffer: noise, loop: true })
      licks.playbackRate.value = 0.0004
      burn.flutter.gain.value = 0
      licks.connect(burn.flutter).connect(burn.fire.gain.gain)
      burn.flutter.connect(burn.roar.gain.gain)
      licks.start()
      radio = startRadio(ctx, master, noise)
      radio.tune(station)
      const through = filter('lowpass', 240, 0.6, master)
      bar = { player: startRadio(ctx, through, noise, TUNES), walls: through, hum: steadyNoise('bandpass', 420, 0.8), tune: -1 }
      const h = gain(0)
      tone('square', 415, filter('lowpass', 1500, 1, h)).start()
      tone('square', 522, filter('lowpass', 1500, 1, h)).start()
      horn = { gain: h }
    },
    tick(now) {
      if (!ctx) return
      const v = Math.abs(now.speed)
      // four gears: the sound climbs and drops again as it goes faster
      const gear = v < 14 ? v / 14 : v < 28 ? 0.35 + ((v - 14) / 14) * 0.65 : v < 45 ? 0.4 + ((v - 28) / 17) * 0.6 : 0.5 + ((v - 45) / 25) * 0.5
      const hz = (34 + gear * 62 + now.gas * 5) * now.deep
      to(engine.low.frequency, hz)
      to(engine.high.frequency, hz * 2.01)
      to(engine.filter.frequency, 180 + gear * 420 + now.gas * 260)
      to(engine.gain.gain, now.driving ? 0.05 + now.gas * 0.045 + gear * 0.02 : 0, 0.12)
      to(air.gain.gain, now.driving ? Math.min(0.16, v * 0.0024) : now.indoors ? 0.004 : 0.014, 0.2)
      to(tires.gain.gain, now.driving ? Math.min(0.2, Math.max(0, now.slide - 5) * 0.012) : 0, 0.05)
      if (now.rain && !rain) rain = [false, true].flatMap((under) => [DRIZZLE, 1].map((hard) => ({ hard, under, gain: pour(under, hard) })))
      // between a drizzle and a downpour one hears some of each
      const much = Math.max(0, Math.min(1, (now.rain - DRIZZLE) / (1 - DRIZZLE)))
      for (const { hard, under, gain } of rain ?? []) {
        const loud = under ? (now.driving ? 0.24 : now.indoors ? 0.14 : 0) : now.indoors ? 0.025 : now.driving ? 0.06 : 0.26
        to(gain.gain, now.rain ? loud * Math.sqrt(hard === 1 ? much : 1 - much) * Math.min(1, now.rain / DRIZZLE) : 0, 0.6)
      }
      to(jet.gain.gain, now.jet * 0.2, 0.08)
      radio?.tick(now.driving && !now.paused ? music : 0)
      const t = now.traffic
      to(pass.gain.gain, t ? Math.min(0.22, ((t.speed + 4) * 0.5) / (t.far + 14)) * (now.indoors ? 0.12 : now.driving ? 0.4 : 1) : 0, 0.15)
      if (now.wild && (bird -= 1 / 60) < 0) {
        wildlife(now.night, now.indoors ? 0.6 : now.driving ? 0.3 : 1, now.indoors)
        bird = (now.night ? 0.35 + Math.random() * 1.2 : 1.2 + Math.random() * 5) * (now.indoors ? 2.5 : 1)
      }
    },
    bar(now) {
      if (!ctx || !bar) return
      if (now && now.tune !== bar.tune) bar.player.tune((bar.tune = now.tune))
      // through a wall only the bass comes along
      to(bar.walls.frequency, now ? 230 * 40 ** (now.open ** 1.4) : 230, 0.12)
      bar.player.tick(now ? music * now.near * (0.5 + 0.35 * now.open) : 0)
      // talk that nobody can follow comes and goes
      to(bar.hum.gain.gain, now ? now.near * now.crowd * (0.006 + 0.03 * now.open) * (0.75 + 0.25 * Math.sin(ctx.currentTime * 1.7) * Math.sin(ctx.currentTime * 0.61)) : 0, 0.2)
      to(bar.hum.filter.frequency, 380 + 120 * Math.sin(ctx.currentTime * 2.3), 0.15)
    },
    burner(push, heat) {
      if (!ctx || !burn) return
      // everything glides, so that it opens up like one engine and not like three
      // and it is felt more than heard: no whine that climbs, and nothing up where a vacuum cleaner lives
      const much = push * 0.35 + heat * 0.65
      to(burn.roar.gain.gain, much * 0.5, 0.18)
      to(burn.roar.filter.frequency, 80 + heat * 110, 0.3)
      to(burn.fire.gain.gain, push * 0.015 + heat * 0.09, 0.2)
      to(burn.fire.filter.frequency, 260 + heat * 340, 0.3)
      to(burn.flutter.gain, push * 0.02 + heat * 0.12, 0.2)
      to(burn.deep.gain, push * 0.09 + heat * 0.16, 0.18)
      to(burn.hum.gain, push * 0.012 + heat * 0.01, 0.3)
      burn.tones.forEach((o, i) => to(o.frequency, [34, 35.3, 51, 102, 153.6][i] * (1 + push * 0.06 + heat * 0.16), 0.5))
    },
    rocket(now) {
      if (!ctx || (!now && !lift)) return
      ;(lift ??= rocketSound(ctx, master, noise)).now(now ?? { push: 0, inside: false, air: 0, hum: 0 })
    },
    house(now) {
      if (!ctx) return
      to(tap.gain.gain, now.water * 0.07, 0.06)
      to(spa.gain.gain, now.bubbles * 0.16, 0.2)
      if (now.bubbles) to(spa.filter.frequency, 380 + Math.random() * 420, 0.05)
      if (motor) to(motor.gain, now.motor * (0.07 + 0.02 * Math.sin(ctx.currentTime * 7)), 0.1)
      if (Math.random() < now.fire * 0.16) puff('highpass', 1500 + Math.random() * 2500, 1, 0.05 + Math.random() * 0.08 * now.fire, 0.03)
    },
    sing(hz, seconds, force = 1) {
      note('sine', hz, hz, 0.11 * force, seconds)
      note('triangle', hz * 2, hz * 2, 0.022 * force, seconds * 0.6)
    },
    tock(force) {
      note('triangle', 1900 + Math.random() * 300, 1300, 0.03 + force * 0.13, 0.05)
      puff('bandpass', 2600, 3, 0.02 + force * 0.12, 0.03)
    },
    golf(what, force) {
      if (!ctx) return
      const it = knock(what, ctx.sampleRate, force)
      const b = ctx.createBuffer(1, it.length, ctx.sampleRate)
      b.copyToChannel(it, 0)
      const s = ctx.createBufferSource()
      s.buffer = b
      s.connect(master)
      s.start()
    },
    flush() {
      puff('bandpass', 700, 0.8, 0.3, 2.2)
      puff('lowpass', 300, 1, 0.3, 1.6, 0.5)
      for (let i = 0; i < 4; i++) note('sine', 190 - i * 14, 90, 0.05, 0.12, 1.7 + i * 0.12)
    },
    scratch: () => puff('bandpass', 2600 + Math.random() * 1500, 5, 0.16, 0.07 + Math.random() * 0.1),
    munch() {
      puff('lowpass', 260, 1, 0.2, 0.12)
      for (let i = 0; i < 3; i++) puff('bandpass', 1500 + Math.random() * 700, 2, 0.16, 0.08, 0.35 + i * 0.24)
    },
    pour: () => puff('bandpass', 1500, 1, 0.14, 0.9),
    serve(what) {
      if (what === 'set') { note('sine', 1850, 1780, 0.05, 0.16); note('sine', 3120, 3050, 0.022, 0.1); puff('lowpass', 420, 1, 0.12, 0.06) }
      else if (what === 'slide') scuff(1500, 1.4, 0.08, 0.12, 0.42)
      // it rises, as a glass does that fills up
      else if (what === 'stream') for (let i = 0; i < 9; i++) { puff('bandpass', 700 + i * 130, 3, 0.12, 0.16, i * 0.1); note('sine', 420 + i * 55 + Math.random() * 60, 640 + i * 70, 0.02, 0.07, i * 0.1 + Math.random() * 0.05) }
      else if (what === 'cork') { note('sine', 320, 760, 0.07, 0.06); puff('bandpass', 1200, 2, 0.08, 0.05) }
      else if (what === 'grind') for (let i = 0; i < 12; i++) { puff('bandpass', 900 + Math.random() * 700, 2.5, 0.14, 0.07, i * 0.05); note('sawtooth', 92, 88, 0.022, 0.07, i * 0.05) }
      else if (what === 'steam') { puff('highpass', 3200, 0.6, 0.075, 1); scuff(5200, 1, 0.05, 0.25, 0.6) }
      else if (what === 'gulp') for (const at of [0, 0.26]) { note('sine', 190, 120, 0.09, 0.09, at); note('sine', 420, 260, 0.03, 0.06, at + 0.05) }
      else if (what === 'scribble') for (let i = 0; i < 6; i++) scuff(2600 + (i % 2) * 900, 2, 0.05, 0.03, 0.05, i * 0.075)
      else if (what === 'sizzle') { scuff(5200, 0.9, 0.055, 0.12, 1.5); for (let i = 0; i < 14; i++) puff('bandpass', 3000 + Math.random() * 3200, 4, 0.05 + Math.random() * 0.06, 0.03, i * 0.11 + Math.random() * 0.08) }
      else if (what === 'plop') { note('sine', 210, 120, 0.1, 0.09); puff('lowpass', 600, 1, 0.12, 0.06) }
      else if (what === 'rustle') for (let i = 0; i < 6; i++) { scuff(2900 + Math.random() * 1600, 1.6, 0.07, 0.02, 0.07, i * 0.1 + Math.random() * 0.03); puff('highpass', 4200, 1, 0.03, 0.02, i * 0.1 + 0.03) }
      else if (what === 'scoop') { scuff(1250, 1.3, 0.09, 0.14, 0.12); note('sine', 260, 180, 0.05, 0.07, 0.24) }
      else if (what === 'beep') note('square', 1245, 1245, 0.022, 0.09)
      else if (what === 'tape') { scuff(2100, 1.2, 0.11, 0.2, 0.06); puff('highpass', 3000, 1, 0.1, 0.04, 0.24) }
      else if (what === 'bite') { puff('lowpass', 420, 1, 0.2, 0.08); for (let i = 0; i < 3; i++) puff('bandpass', 1500 + Math.random() * 700, 2, 0.1, 0.06, 0.2 + i * 0.19) }
      else { puff('bandpass', 1900, 3, 0.1, 0.04); note('triangle', 520, 380, 0.03, 0.05) }
    },
    blast(what) {
      if (what === 'shot') {
        note('sawtooth', 1500 + Math.random() * 120, 190, 0.05, 0.16)
        note('square', 760, 95, 0.05, 0.13)
        puff('highpass', 2400, 0.8, 0.08, 0.05)
      } else if (what === 'wall') puff('bandpass', 1700, 2, 0.12, 0.09)
      else if (what === 'body') {
        note('triangle', 420, 170, 0.16, 0.12)
        puff('bandpass', 900, 2, 0.18, 0.08)
      } else if (what === 'weak') {
        note('triangle', 1180, 1180, 0.13, 0.1)
        note('triangle', 1770, 1770, 0.12, 0.22, 0.05)
        puff('lowpass', 500, 1, 0.4, 0.3)
      } else if (what === 'hot') {
        puff('highpass', 3200, 0.7, 0.14, 1.5)
        note('square', 300, 90, 0.05, 0.5)
      } else note('square', 240, 200, 0.05, 0.12)
    },
    gun(what) {
      if (what === 'up') {
        puff('bandpass', 900, 1.6, 0.09, 0.09)
        note('triangle', 150, 210, 0.09, 0.12, 0.05)
        for (const [i, hz] of [523, 784].entries()) note('sine', hz, hz * 1.01, 0.02, 0.3, 0.1 + i * 0.04)
      } else if (what === 'dial') for (let i = 0; i < 4; i++) { puff('highpass', 2600, 1, 0.07, 0.02, i * 0.05); note('square', 330 + i * 40, 300, 0.018, 0.03, i * 0.05) }
      else {
        // two notes that are not quite the same, and climb until they are
        note('sawtooth', 88, 420, 0.035, 0.36)
        note('sine', 176, 1046, 0.11, 0.36)
        note('sine', 188, 1052, 0.09, 0.36)
        scuff(1900, 1.4, 0.09, 0.3, 0.05)
      }
    },
    cutter(through) {
      if (!ctx || (through === null && !saw?.on)) return
      saw ??= (() => {
        const g = gain(0)
        const body = filter('lowpass', 700, 2.2, g)
        const motor = ([['sawtooth', 62], ['square', 93.4], ['sawtooth', 124.9]] as const).map(([t, hz], i) => tone(t, hz, gain([0.5, 0.22, 0.28][i], body)))
        motor.forEach((o) => o.start())
        return { g, motor, body, hiss: steadyNoise('bandpass', 3400, 0.8, g), on: false }
      })()
      const k = through ?? 0
      if (through !== null && !saw.on) { puff('bandpass', 1500, 2.4, 0.16, 0.06); puff('highpass', 3200, 0.7, 0.09, 0.22, 0.03) }
      if (through === null) puff('lowpass', 620, 1, 0.12, 0.3)
      saw.on = through !== null
      // off, it runs down: the notes fall faster than they fade
      to(saw.g.gain, saw.on ? 0.09 : 0, saw.on ? 0.03 : 0.13)
      to(saw.hiss.gain.gain, saw.on ? 0.32 + k * 0.2 : 0, 0.05)
      saw.motor.forEach((o, i) => to(o.frequency, [62, 93.4, 124.9][i] * (saw!.on ? 1.35 + k * 0.5 : 0.45), saw!.on ? 0.06 : 0.16))
      to(saw.body.frequency, saw.on ? 900 + k * 1500 : 260, 0.08)
    },
    goo(what) {
      if (what === 'shot') {
        note('sine', 190, 760, 0.22, 0.13)
        note('triangle', 900, 260, 0.06, 0.2, 0.05)
        puff('lowpass', 700, 1.4, 0.24, 0.12)
      } else if (what === 'pop') {
        note('sine', 240, 1150, 0.3, 0.09)
        puff('bandpass', 1500, 1.1, 0.4, 0.07, 0.05)
        for (let i = 0; i < 4; i++) note('sine', 520 + i * 170, 900 + i * 190, 0.04, 0.07, 0.12 + i * 0.06)
      } else {
        puff('lowpass', 520, 1.2, 0.5, 0.28)
        note('sine', 92, 310, 0.26, 0.42, 0.03)
        for (let i = 0; i < 5; i++) note('sine', 420 + i * 130, 760 + i * 150, 0.05, 0.08, 0.14 + i * 0.07)
      }
    },
    pass(way, kind) {
      if (kind === 'hatch') {
        if (way === 'in') {
          note('sawtooth', 70, 96, 0.05, 0.62)
          puff('lowpass', 200, 1, 0.6, 0.3, 0.7)
          note('triangle', 260, 130, 0.14, 0.3, 0.7)
          puff('highpass', 3000, 0.7, 0.1, 0.9, 0.85)
        } else {
          note('square', 880, 880, 0.03, 0.09)
          puff('highpass', 2600, 0.7, 0.13, 0.5, 0.1)
          note('sawtooth', 96, 64, 0.05, 0.6, 0.2)
        }
      } else if (kind === 'chalk') for (let i = 0; i < 6; i++) puff('bandpass', (way === 'in' ? 2700 : 1500) + Math.random() * 700, 3, 0.1, 0.12, i * 0.14)
      // the plug is pulled, and it gurgles away
      else if (kind === 'jar') for (let i = 0; i < 7; i++) note('sine', 150 + (i % 3) * 55 - i * 9, 300 - i * 22, 0.09, 0.1, i * 0.1)
      else if (kind === 'ink') note('sine', way === 'in' ? 520 : 150, way === 'in' ? 120 : 560, 0.1, 0.5)
      else if (way === 'in') {
        note('sine', 120, 44, 0.3, 0.9)
        puff('lowpass', 420, 1.2, 0.4, 0.8)
        for (let i = 0; i < 6; i++) note('sine', 300 + Math.random() * 400, 700 + Math.random() * 300, 0.04, 0.09, 0.25 + i * 0.1)
      } else {
        puff('lowpass', 700, 1.2, 0.4, 0.3)
        note('sine', 80, 330, 0.2, 0.4)
      }
    },
    /** A drop of water that falls into a little more of it, and the room it does that in. */
    drip() {
      const hz = 1150 + Math.random() * 500
      note('sine', hz * 0.72, hz, 0.07, 0.07)
      note('sine', hz * 0.9, hz * 0.88, 0.016, 0.5, 0.09)
    },
    splash() {
      puff('lowpass', 900, 1, 0.3, 0.5)
      puff('highpass', 1800, 0.7, 0.1, 0.8, 0.06)
    },
    step(on, run) {
      // a heel, and then the rest of the shoe rolls after it. Nothing low and nothing that starts at once: that is a drum
      foot = -foot
      const k = (1 + foot * 0.05) * (0.92 + Math.random() * 0.16)
      const l = (run ? 1.6 : 1) * (0.85 + Math.random() * 0.3)
      const roll = run ? 0.045 : 0.075 + Math.random() * 0.02
      const what = on === true ? 'floor' : on === false ? 'grass' : on
      if (what === 'floor') {
        scuff(1250 * k, 0.5, 0.05 * l, 0.007, 0.05)
        scuff(2900 * k, 0.4, 0.022 * l, 0.014, 0.06, roll)
      } else if (what === 'carpet') scuff(900 * k, 0.4, 0.032 * l, 0.02, 0.09)
      else if (what === 'road') {
        scuff(1900 * k, 0.5, 0.05 * l, 0.005, 0.045)
        scuff(4300 * k, 0.5, 0.026 * l, 0.012, 0.075, roll)
      } else if (what === 'grass') {
        scuff(2700 * k, 0.4, 0.034 * l, 0.028, 0.1)
        scuff(4800 * k, 0.5, 0.018 * l, 0.03, 0.12, roll)
      } else scuff(1000 * k, 0.35, 0.04 * l, 0.03, 0.15)
    },
    thump(force) {
      const loud = Math.min(0.7, force * 0.03)
      puff('lowpass', 240, 1, loud, 0.3)
      puff('bandpass', 1900, 2, loud * 0.4, 0.18)
    },
    click: () => puff('highpass', 2600, 1, 0.09, 0.03),
    door() {
      note('sawtooth', 190, 260, 0.008, 0.28)
      puff('lowpass', 300, 1, 0.3, 0.14, 0.3)
    },
    rattle() {
      for (let i = 0; i < 4; i++) puff('bandpass', 520 + (i % 2) * 160, 5, 0.3, 0.05, i * 0.085), puff('lowpass', 190, 1, 0.35, 0.07, i * 0.085)
    },
    garage() {
      for (let i = 0; i < 16; i++) puff('bandpass', 380 + (i % 2) * 120, 4, 0.12, 0.13, i * 0.11)
      note('sawtooth', 96, 98, 0.03, 1.9)
    },
    horn(on, far = 0) {
      if (ctx && horn) to(horn.gain.gain, on ? 0.09 / (1 + far / 25) : 0, 0.015)
    },
    chime(last) {
      const notes = last ? [523, 659, 784, 1047, 1319] : [659, 880]
      notes.forEach((hz, i) => note('triangle', hz, hz, 0.16, 0.4, i * 0.1))
    },
    warp(what) {
      if (what === 'charge') {
        note('sawtooth', 48, 420, 0.035, 1)
        note('triangle', 96, 1250, 0.07, 1)
        for (let i = 0; i < 7; i++) puff('bandpass', 320 + i * 260, 5, 0.05 + i * 0.012, 0.2, i * 0.13)
      } else if (what === 'jump') {
        puff('lowpass', 170, 1, 0.7, 1.6)
        puff('bandpass', 2600, 0.7, 0.24, 0.9)
        note('sine', 210, 34, 0.4, 1.3)
        note('triangle', 1800, 210, 0.07, 0.8)
      } else {
        note('sine', 74, 240, 0.22, 0.4)
        puff('bandpass', 900, 0.8, 0.26, 0.55)
      }
    },
    toy(what) {
      if (what === 'doorbell') { for (const [hz, at] of [[659, 0], [523, 0.42]] as const) { note('sine', hz, hz, 0.2, 1.1, at); note('sine', hz * 2.76, hz * 2.76, 0.05, 0.4, at) } }
      else if (what === 'choir') {
        // each of them has one note, and comes in when they are ready
        for (const [i, hz] of [262, 330, 392, 523].entries()) for (const [k, l] of [[1, 0.055], [2, 0.03], [3, 0.012]]) { note('triangle', hz * k * 0.985, hz * k, l, 1.5 - i * 0.1, i * 0.13); note('sine', hz * k * 1.006, hz * k * 1.003, l, 1.5 - i * 0.1, i * 0.13) }
      } else if (what === 'quack' || what === 'goose') {
        const deep = what === 'goose'
        for (const at of deep ? [0, 0.24] : [0, 0.17, 0.32]) { note('sawtooth', deep ? 520 : 330, deep ? 360 : 210, 0.075, deep ? 0.2 : 0.12, at); note('square', deep ? 1040 : 990, deep ? 700 : 620, 0.03, deep ? 0.17 : 0.1, at); puff('bandpass', deep ? 1250 : 1050, 5, 0.12, deep ? 0.16 : 0.1, at) }
      } else if (what === 'bell') for (const [k, l, t] of [[1, 0.17, 1.8], [2.4, 0.07, 1.1], [3.9, 0.04, 0.6]]) note('sine', 880 * k, 880 * k, l, t)
      else if (what === 'strike') for (const [k, l, t] of [[1, 0.17, 1.3], [2.02, 0.07, 0.9], [2.7, 0.05, 0.5]]) note('sine', 196 * k, 195 * k, l, t)
      else if (what === 'spring') { note('triangle', 150, 520, 0.13, 0.2); note('sine', 300, 900, 0.05, 0.16, 0.03) }
      else if (what === 'open') { puff('bandpass', 700, 1, 0.2, 0.2); note('triangle', 260, 420, 0.05, 0.14, 0.03) }
      else if (what === 'back') { note('sawtooth', 900, 160, 0.03, 0.5); for (let i = 0; i < 7; i++) puff('bandpass', 2400 - i * 220, 4, 0.08, 0.05, i * 0.07) }
      else if (what === 'sorry') { note('triangle', 330, 294, 0.09, 0.25); note('triangle', 262, 233, 0.09, 0.4, 0.27) }
      else if (what === 'fuse') { puff('highpass', 3200, 0.7, 0.07, 0.9); note('sine', 700, 2100, 0.035, 1.0, 0.1) }
      else if (what === 'burst' || what === 'faraway') {
        // a thump, and then what is left of it comes down in crumbs
        const loud = what === 'burst' ? 1 : 0.35
        puff('lowpass', what === 'burst' ? 320 : 180, 0.8, 0.42 * loud, 0.5); note('sine', 120, 46, 0.2 * loud, 0.4)
        for (let i = 0; i < 9; i++) puff('bandpass', 2600 + Math.random() * 2600, 3, 0.045 * loud, 0.05, 0.28 + i * 0.06 + Math.random() * 0.05)
      }
      else if (what === 'rude') { for (let i = 0; i < 16; i++) note('sawtooth', 128 - i * 3 + Math.random() * 22, 84 - i * 2, 0.085 * (1 - i / 22), 0.055, i * 0.036); note('triangle', 96, 150, 0.05, 0.16, 0.6) }
      else if (what === 'page') for (let i = 0; i < 3; i++) puff('highpass', 2600 + i * 500, 0.8, 0.07, 0.12, i * 0.1)
      else { puff('lowpass', 500, 1, 0.24, 0.5); note('sine', 700, 1500, 0.05, 0.5) }
    },
    beep: (last) => note('square', last ? 880 : 440, last ? 880 : 440, 0.05, last ? 0.5 : 0.16),
    coin() {
      note('triangle', 988, 988, 0.12, 0.09)
      note('triangle', 1319, 1319, 0.12, 0.35, 0.08)
    },
    bark() {
      for (const at of [0, 0.22]) {
        note('sawtooth', 420, 190, 0.07, 0.11, at)
        puff('bandpass', 900, 2, 0.12, 0.09, at)
      }
    },
    mumble(shout) {
      const low = 110 + Math.random() * 130
      for (let i = 0; i < (shout ? 3 : 11); i++) {
        const f = low * (shout ? 1.8 : 1) * (0.8 + Math.random() * 0.6)
        note('sawtooth', f, f * (0.8 + Math.random() * 0.4), shout ? 0.07 : 0.03, 0.09, i * 0.13)
        puff('bandpass', 500 + Math.random() * 1300, 4, shout ? 0.12 : 0.05, 0.08, i * 0.13)
      }
    },
    whistle() {
      note('sine', 1500, 2300, 0.09, 0.16)
      note('sine', 1700, 2700, 0.09, 0.24, 0.2)
    },
    purr() {
      for (let i = 0; i < 26; i++) puff('lowpass', 190, 2, 0.22, 0.05, i * 0.055)
    },
    clang(force) {
      const loud = Math.min(0.3, 0.05 + force * 0.006)
      puff('bandpass', 1400 + Math.random() * 900, 5, loud, 0.16)
      note('triangle', 320 + Math.random() * 240, 210, loud * 0.4, 0.22)
    },
    set(next, volume, own) {
      ;[loud, music] = [volume, own]
      if (ctx) to(master.gain, loud, 0.03)
      if (next === station) return
      station = next
      radio?.tune(next)
    },
    depth({ lava, wind, cold, breath, stir }) {
      if (!ctx) return
      pit ??= (() => {
        const all = gain(0)
        // so far away that one can't tell whether it is singing: open fifths, each voice twice and never quite the same
        const far = filter('lowpass', 520, 0.6, all)
        const choir = [73.4, 110, 146.8, 174.6, 220].map((hz) => { const g = gain(0, far); for (const k of [0.996, 1.004]) tone('triangle', hz * k, g).start(); return g })
        const ice = gain(0, all)
        for (const hz of [1174.7, 1179, 1760]) tone('sine', hz, ice).start()
        return { all, ground: steadyNoise('lowpass', 66, 0.8, all), lava: steadyNoise('bandpass', 210, 0.7, all), wind: steadyNoise('bandpass', 520, 1.1, all), nose: steadyNoise('lowpass', 150, 1.4, all), choir, ice }
      })()
      const t = ctx.currentTime
      const slow = (hz: number, at = 0) => 0.5 + 0.5 * Math.sin(t * hz + at)
      // it goes quiet by itself once nobody calls this any more
      pit.all.gain.cancelScheduledValues(t)
      pit.all.gain.setTargetAtTime(0.8, t, 0.8)
      pit.all.gain.setTargetAtTime(0, t + 0.5, 0.4)
      to(pit.ground.gain.gain, (0.2 + 0.1 * slow(0.42)) * (1 - cold * 0.7) + stir * 0.35, 0.3)
      to(pit.lava.gain.gain, lava * (0.045 + 0.04 * slow(0.55, 1) * slow(1.3)), 0.3)
      to(pit.lava.filter.frequency, 170 + 90 * slow(0.8, 2), 0.3)
      to(pit.wind.gain.gain, wind * 0.17, 0.15)
      to(pit.wind.filter.frequency, 300 + wind * 480, 0.2)
      to(pit.nose.gain.gain, breath * 0.2 * (1 - cold * 0.5), 0.3)
      to(pit.nose.filter.frequency, 110 + breath * 110, 0.3)
      pit.choir.forEach((g, i) => to(g.gain, 0.016 * slow(0.11 + i * 0.023, i * 1.9) ** 2 * (1 - wind * 0.6), 0.6))
      to(pit.ice.gain, cold * 0.0035 * slow(0.21), 0.8)
      // a bubble that comes up, now and then
      if (Math.random() < lava * 0.012) { const hz = 55 + Math.random() * 60; note('sine', hz, hz * 2.1, 0.07 * lava, 0.2) }
    },
    ward({ breath, near, quiet }) {
      if (!ctx) return
      asleep ??= (() => {
        const all = gain(0)
        // every note there is in here, and none of them louder than somebody asleep
        const notes = [98, 110, 130.8, 146.8, 164.8, 196, 220, 261.6, 293.7].map((hz) => { const g = gain(0, all); for (const k of [0.998, 1.002]) tone('sine', hz * k, g).start(); return g })
        return { all, air: steadyNoise('bandpass', 320, 0.9, all), close: steadyNoise('bandpass', 700, 0.8, all), notes }
      })()
      const t = ctx.currentTime
      asleep.all.gain.cancelScheduledValues(t)
      asleep.all.gain.setTargetAtTime(0.9, t, 0.8)
      asleep.all.gain.setTargetAtTime(0, t + 0.5, 0.4)
      const much = (0.12 + 0.88 * breath) * (1 - quiet * 0.8)
      to(asleep.air.gain.gain, much * 0.13, 0.2)
      to(asleep.air.filter.frequency, 220 + breath * 260, 0.25)
      to(asleep.close.gain.gain, much * near * 0.05, 0.2)
      asleep.notes.forEach((g, i) => to(g.gain, 0.011 * (0.5 + 0.5 * Math.sin(t * (0.13 + i * 0.017) + i * 2.3)) ** 2 * (0.4 + 0.6 * breath) * (1 - quiet), 0.6))
    },
    crowd(near, cheer) {
      if (!ctx) return
      many ??= (() => {
        const all = gain(0)
        // one long vowel, by everybody at once, and none of them on the same note
        const mouth = filter('bandpass', 720, 1.6, all)
        const ah = gain(0, mouth)
        for (const hz of [131, 138, 165, 174, 196, 207, 247]) tone('sawtooth', hz, gain(0.14, ah)).start()
        return { all, low: steadyNoise('bandpass', 330, 0.8, all), high: steadyNoise('bandpass', 950, 0.9, all), ah }
      })()
      const t = ctx.currentTime
      many.all.gain.cancelScheduledValues(t)
      many.all.gain.setTargetAtTime(near, t, 0.5)
      many.all.gain.setTargetAtTime(0, t + 0.5, 0.4)
      const swell = Math.sin(t * 0.9) * Math.sin(t * 0.37 + 1)
      to(many.low.gain.gain, 0.09 + 0.025 * swell + cheer * 0.14, 0.3)
      to(many.high.gain.gain, 0.02 + 0.01 * Math.sin(t * 1.9) + cheer * 0.09, 0.3)
      to(many.ah.gain, cheer * 0.2, 0.5)
    },
    stop() {
      void ctx?.close().catch(() => {})
      ctx = null
      saw = lift = pit = many = null
    },
  }
}
