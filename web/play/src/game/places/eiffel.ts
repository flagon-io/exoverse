/**
 * What is new in the Eiffel Tower: a hoist up the middle that somebody with a wrench has hung there, and which really goes, a bench with a view of the river,
 * and its bulbs. Where all of it is stands in rules/places/eiffel.ts.
 */
import * as T from 'three'
import { serverNow } from '@/rules/base/clock'
import { AFTERWARDS, BENCH, bulbs, CRATES, deckSolids, glitters, HERS, HOIST, hoistAt, hoistSolids, MINE, near, PLANKS, SECOND, UP } from '@/rules/places/eiffel'
import { turned } from '@/rules/home/house'
import type { Point } from '@/rules/home/plan'
import { addGround, dropLot, moveLot } from '@/rules/play/walk'
import type { V3 } from '@/rules/space/planets'
import { QUESTS, wants } from '@/rules/story/story'
import { towerLunch } from '@/rules/story/towerlunch'
import { daylight } from '@/scene/light/daylight'
import { still } from '@/scene/earth/land'
import { bar, scrap, thing } from '@/scene/space/surface'
import type { Solid } from '@/engine/paint/solid'
import type { Here, Seat, Set } from '@/game/work/hunt'
import { lit } from '@/game/places/towns'
import { play } from '@/game/moments'
import { note } from '@/state/game'
import { calmFor, did, keep, story } from '@/state/story'

const paint = (c: string) => new T.Color(c)
const [WOOD, PLANK, ORANGE, STEEL, DARK] = ['#b98a5a', '#d8b27c', '#d9772f', '#b9c4c8', '#39424c']
const box = (s: Solid, x: number, y: number, z: number, w: number, h: number, d: number, c: string) => s.add(new T.BoxGeometry(w, h, d).translate(x, y + h / 2, z), paint(c), 30)
const rod = (s: Solid, a: V3, b: V3, thick: number, c: string) => bar(s, a, b, thick, paint(c))
/** What is over the hole that the rope hangs from. */
const BEAM = SECOND + 15
const CAGE = 8.4

const cage = () => thing((s) => {
  const h = HOIST.half
  for (let i = 0; i < 8; i++) box(s, -h + (i + 0.5) * (h / 4), -0.4, 0, h / 4 - 0.06, 0.4, h * 2, i % 3 ? PLANK : WOOD)
  for (const x of [-h, h]) for (const z of [-h, h]) rod(s, [x * 0.97, -0.4, z * 0.97], [x * 0.97, CAGE, z * 0.97], 0.36, ORANGE)
  for (const z of [-h, h]) for (const y of [0.3, 3.6, CAGE]) rod(s, [-h, y, z * 0.97], [h, y, z * 0.97], y === 3.6 ? 0.3 : 0.22, y === 3.6 ? '#f2c230' : ORANGE)
  for (const z of [-h, h]) { rod(s, [-h, 0.3, z * 0.97], [h, 3.6, z * 0.97], 0.1, STEEL); rod(s, [h, 0.3, z * 0.97], [-h, 3.6, z * 0.97], 0.1, STEEL) }
  for (const x of [-h, h]) rod(s, [x * 0.97, CAGE, -h], [x * 0.97, CAGE, h], 0.22, ORANGE)
  // four ropes to one hook
  for (const x of [-h, h]) for (const z of [-h, h]) rod(s, [x * 0.97, CAGE, z * 0.97], [0, CAGE + 4, 0], 0.12, DARK)
  s.add(new T.TorusGeometry(0.5, 0.14, 8, 16).translate(0, CAGE + 4.4, 0), paint(STEEL), 50)
  // a box with a lever, and a bucket with rivets that was there first
  box(s, 0, 0, -h + 0.9, 0.5, 3, 0.5, DARK); box(s, 0, 3, -h + 0.9, 1.5, 1.2, 0.8, '#f2c230')
  s.add(new T.CylinderGeometry(0.75, 0.6, 1.2, 14).translate(h - 1.3, 0.6, h - 1.3), paint(STEEL), 40)
  for (let i = 0; i < 9; i++) s.add(new T.SphereGeometry(0.17, 8, 6).translate(h - 1.3 + Math.cos(i * 2.4) * 0.05 * i, 1.2, h - 1.3 + Math.sin(i * 2.4) * 0.05 * i), paint('#8a6248'), 50)
})
const deck = () => thing((s) => {
  const { half, from, to } = PLANKS
  for (const e of [-1, 1]) {
    for (let i = 0; i < 4; i++) box(s, e * (from + to) / 2, SECOND - 0.34, -half + (i + 0.5) * (half / 2), to - from, 0.34, half / 2 - 0.08, i % 2 ? PLANK : WOOD)
    for (const k of [-1, 1]) {
      for (let x = from + 0.4; x <= to; x += 4.55) rod(s, [e * x, SECOND - 0.3, k * half], [e * x, SECOND + 3.8, k * half], 0.2, ORANGE)
      for (const y of [1.9, 3.8]) rod(s, [e * from, SECOND + y, k * half], [e * to, SECOND + y, k * half], 0.16, y === 3.8 ? '#f2c230' : ORANGE)
      // a rope around the rest of the hole
      for (const y of [2, 3.9]) { rod(s, [-22, SECOND + y, k * 22], [22, SECOND + y, k * 22], 0.12, PLANK); for (const z of [-1, 1]) rod(s, [e * 22, SECOND + y, z * half], [e * 22, SECOND + y, z * 22], 0.12, PLANK) }
      for (const u of [-22, -11, 0, 11, 22]) rod(s, [u, SECOND, k * 22], [u, SECOND + 4.1, k * 22], 0.26, '#8a6248')
      rod(s, [e * 22, SECOND, k * 11], [e * 22, SECOND + 4.1, k * 11], 0.26, '#8a6248')
    }
    // the legs of what the hoist hangs from, out on the platform
    for (const k of [-1, 1]) rod(s, [e * 24.5, SECOND, k * 5.5], [e * 24.5, BEAM, 0], 0.7, ORANGE)
    rod(s, [e * 24.5, SECOND + 7.5, -2.75], [e * 24.5, SECOND + 7.5, 2.75], 0.4, ORANGE)
  }
  rod(s, [-26, BEAM, 0], [26, BEAM, 0], 1, ORANGE)
  s.add(new T.CylinderGeometry(1.3, 1.3, 0.7, 20).rotateX(Math.PI / 2).translate(0, BEAM - 1.2, 0), paint(STEEL), 40)
  // the crates, and the bench that somebody has made of a board and two boxes
  const c = CRATES
  const [cx, wide] = [(c.x0 + c.x1) / 2, c.x1 - c.x0]
  for (const k of [-1, 1]) { box(s, cx, SECOND, k * c.half / 2, wide - 0.3, c.high - 0.2, c.half - 0.3, WOOD); for (const x of [-1, 0, 1]) box(s, c.x1 - 0.1, SECOND + 0.1, k * c.half / 2 + x * 2.4, 0.16, c.high - 0.4, 0.5, PLANK) }
  for (let i = 0; i < 6; i++) box(s, c.x0 + (i + 0.5) * (wide / 6), SECOND + c.high - 0.2, 0, wide / 6 - 0.07, 0.2, c.half * 2, i % 2 ? PLANK : '#cfa56e')
  box(s, c.x1 + c.step / 2, SECOND, 0, c.step, c.high / 2, c.half * 2 - 2, PLANK)
  for (const k of [-1, 1]) box(s, BENCH.x, BENCH.floor, k * (BENCH.long / 2 - 1), 1.5, BENCH.high - 0.24, 1.1, '#7d5540')
  box(s, BENCH.x, BENCH.floor + BENCH.high - 0.24, 0, 1.9, 0.24, BENCH.long, '#a96c42')
  // two poles, for the lamps
  for (const k of [-1, 1]) rod(s, [c.x1 - 0.4, SECOND + c.high, k * (c.half - 0.4)], [c.x1 - 0.4, SECOND + c.high + 9, k * (c.half - 0.4)], 0.26, ORANGE)
  const hang = (i: number): V3 => { const u = i / 12 - 0.5; return [c.x1 - 0.4, SECOND + c.high + 7.2 + u * u * 7, u * 2 * (c.half - 0.4)] }
  for (let i = 0; i < 12; i++) rod(s, hang(i), hang(i + 1), 0.07, DARK)
})
const lamps = () => lit((s) => { for (let i = 1; i < 12; i += 2) { const u = i / 12 - 0.5; s.add(new T.SphereGeometry(0.26, 10, 8).translate(CRATES.x1 - 0.4, SECOND + CRATES.high + 6.8 + u * u * 7, u * 2 * (CRATES.half - 0.4)), paint('#ffe08a'), 60) } })

/** All of its bulbs, each of them off but for a blink now and then: stars of flat light, as large from far away as from close by. */
function bulbsOf() {
  const all = [...bulbs(1800), ...near(900)]
  const many = all.length
  const at = new Float32Array(all.flat())
  const own = Float32Array.from({ length: many }, (_, i) => (i * 0.61803) % 1)
  const g = new T.BufferGeometry().setAttribute('position', new T.BufferAttribute(at, 3)).setAttribute('own', new T.BufferAttribute(own, 1))
  const uniforms = { now: { value: 0 }, much: { value: 0 }, tall: { value: 900 } }
  const m = still(new T.ShaderMaterial({
    uniforms, transparent: true, depthWrite: false,
    vertexShader: /* glsl */ `
      attribute float own; uniform float now, much, tall; varying float vOn;
      void main() {
        vec4 p = modelViewMatrix * vec4(position, 1.0);
        float turn = now * (0.55 + own * 0.5) + own * 37.0;
        float k = fract(turn);
        // another one of them every time
        float mine = step(fract(sin(floor(turn) * 12.99 + own * 78.2) * 43758.5), 0.8);
        vOn = much * mine * smoothstep(0.0, 0.05, k) * (1.0 - smoothstep(0.16, 0.34, k));
        gl_PointSize = vOn * (0.6 + 0.8 * fract(own * 7.3)) * clamp(tall * 9.0 / max(1.0, -p.z), tall * 0.022, 64.0);
        gl_Position = vOn < 0.02 ? vec4(2.0, 2.0, 2.0, 1.0) : projectionMatrix * p;
      }`,
    fragmentShader: /* glsl */ `
      varying float vOn;
      void main() {
        vec2 p = abs(gl_PointCoord - 0.5) * 2.0;
        float star = sqrt(p.x) + sqrt(p.y);
        if (star > 1.0) discard;
        gl_FragColor = vec4(star < 0.72 ? vec3(1.0, 0.99, 0.92) : vec3(1.0, 0.86, 0.42), 1.0);
      }`,
  }))
  const points = new T.Points(g, m)
  points.frustumCulled = false
  return { points, tick(seconds: number, much: number) { uniforms.now.value = (uniforms.now.value + seconds) % 3600; uniforms.much.value = much; uniforms.tall.value = innerHeight * Math.min(2, devicePixelRatio); points.visible = much > 0.01 } }
}

/** What the story says about lunch: here it is said once one has turned one's head. */
const TOLD = QUESTS.find((q) => q.id === 'tower')?.steps.find((s) => s.on.includes('tower:wait'))?.then ?? ''
let made = 0
export function eiffelSet(): Set {
  const names = (['deck', 'hoist'] as const).map((n) => `eiffel ${++made} ${n}`)
  const root = new T.Group()
  const [car, rope] = [cage(), thing((s) => s.add(new T.CylinderGeometry(0.09, 0.09, 1, 6).translate(0, -0.5, 0), paint(DARK), 40))]
  const lever = thing((s) => { rod(s, [0, 0, 0], [0, 1.5, 0], 0.16, STEEL); s.add(new T.SphereGeometry(0.24, 10, 8).translate(0, 1.6, 0), paint('#d23b2a'), 60) })
  lever.position.set(0, 4.1, -HOIST.half + 0.9)
  car.add(lever)
  rope.position.y = BEAM - 1.2
  const glow = bulbsOf()
  root.add(deck(), lamps(), car, rope, glow.points)
  const pull = { id: 'hoist', name: 'The lever of the hoist', hint: '', x: 0, z: -HOIST.half + 0.9, y: HOIST.low }
  const sit = { id: 'bench', name: 'A bench', hint: 'E to sit down', x: BENCH.x, z: 2, y: BENCH.floor }
  const own: Set['own'] = [pull, sit]
  const seat: Seat = { x: MINE[0], y: BENCH.floor - 0.7, z: MINE[1], yaw: Math.PI / 2, up: UP }
  let here = null as Here | null
  let [laid, last, key, high, at, lean] = [false, '', '', false, HOIST.low as number, 0]
  let [haul, sits] = [null as { t: number; down: boolean } | null, false]
  let told = null as boolean | null
  let [shines, much] = [0, 0]
  let steps = () => {}
  const over = (m: Here['me']) => Math.abs(m.x) < HOIST.half && Math.abs(m.z) < HOIST.half && Math.abs(m.y - at) < 3
  const allowed = (h: Here) => h.past('tower:reason')
  /** A spot of the tower, as high over the land as the camera counts it. */
  const scene = (h: Here, [x, y, z]: V3): V3 => { const [a, b] = turned(h.spot.x, h.spot.z, h.spot.turn, [x, z] as Point); return [a, y + h.ground - (h.land?.(x, z) ?? h.ground), b] }
  function film() {
    const h = here!
    // once around the river, from left to right
    const far = (x: number, z: number): V3 => { const [a, b] = turned(h.spot.x, h.spot.z, h.spot.turn, [x, z]); return [a, 0, b] }
    return play(towerLunch({ out: [far(-1500, 700), far(-1500, -250)], her: scene(h, [HERS[0] - 0.2, BENCH.floor + 3.9, HERS[1]]) }, {
      step: () => steps(),
      comes() { keep(TOLD); did('tower:wait') },
      ends: () => note(TOLD, 'story'),
    }))
  }
  return {
    root, own,
    use(what) {
      if (what === 'bench') {
        sits = true
        if (wants(story(), 'tower:wait') && !film()) did('tower:wait')
        return true
      }
      if (what !== 'hoist') return false
      if (!here || !allowed(here)) note('It doesn’t move. There is a tag on it: ASK FIRST', 'stop')
      // one reaches the lever from the planks as well, and it would leave without whoever stands there
      else if (!haul && !over(here.me)) note('Get in first. It won’t wait for you', 'stop')
      else haul ??= { t: 0, down: high }
      return true
    },
    within: () => false,
    via: (from, to) => (Math.abs(from - to) > 9 ? [0, 0] : null),
    seat: () => (sits ? seat : null),
    rise: () => void (sits = false),
    tick(h, seconds, sounds) {
      here = h
      steps = () => sounds.step?.()
      const m = h.me
      root.position.y = h.ground
      // ---------- what one stands on
      if (!laid) laid = true, addGround(names[0], deckSolids(), h.spot)
      const spot = `${h.spot.x} ${h.spot.z} ${h.spot.turn}`
      if (spot !== last) { last = spot; moveLot(names[0], h.spot); if (key) moveLot(names[1], h.spot) }
      // ---------- the hoist, which comes for whoever is on the other floor
      const rides = over(m)
      if (!haul && !rides && allowed(h) && (m.y > SECOND / 2) !== high && Math.hypot(m.x, m.z) < 90) haul = { t: 0, down: high }
      if (haul) {
        const was = at
        haul.t += seconds
        at = hoistAt(haul.t, haul.down)
        if (rides && at !== was) h.ride(at - was)
        if (Math.floor(haul.t * 2.5) !== Math.floor((haul.t - seconds) * 2.5) && Math.hypot(m.x, m.z) < 60) sounds.hum()
        if (haul.t >= HOIST.takes) { high = !haul.down; haul = null; if (rides) sounds.bell() }
      }
      const now = `${at.toFixed(3)}`
      if (now !== key) { key = now; addGround(names[1], hoistSolids(at), h.spot) }
      // it sways a little, as whatever hangs does
      car.position.set(haul ? 0.07 * Math.sin(haul.t * 1.7) : 0, at, haul ? 0.05 * Math.sin(haul.t * 2.3) : 0)
      rope.scale.y = Math.max(0.1, BEAM - 1.2 - at - CAGE - 4.6)
      pull.y = at
      pull.hint = haul ? 'it is on its way' : allowed(h) ? (!rides ? 'get in first' : high ? 'E to go down' : 'E to go up') : 'there is a tag on it: ASK FIRST'
      lean += ((haul ? (haul.down ? 0.7 : -0.7) : 0) - lean) * (1 - Math.exp(-9 * seconds))
      lever.rotation.z = lean
      // ---------- its bulbs: on the hour, and once by themselves
      const done = h.past('tower:told')
      if (told === false && done) shines = AFTERWARDS + 2.5, calmFor(AFTERWARDS)
      told = done
      shines = Math.max(0, shines - seconds)
      const on = (shines > 0 && shines < AFTERWARDS) || glitters(serverNow(), daylight().dark > 0.5)
      much += ((on ? 1 : 0) - much) * (1 - Math.exp(-2 * seconds))
      glow.tick(seconds, much)
    },
    dispose() {
      for (const n of names) dropLot(n)
      glow.points.geometry.dispose()
      ;(glow.points.material as T.Material).dispose()
      scrap(root)
    },
  }
}
