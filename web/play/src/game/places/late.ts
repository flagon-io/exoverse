/**
 * Behind the counter of the Layover: a long table for the staff, a back door that has always been behind some crates, and one evening on which
 * somebody knocks at it. What brings that on is in rules/story/evening.ts, and it is a secret: nothing in here may say that there is anything to come,
 * before the first bowl stands on the counter. Who comes in is drawn in worlds/coats.ts. One can walk around in all of it, and leave and come back:
 * whatever has happened is known by the story, and it goes on from there.
 */
import * as T from 'three'
import type { Point } from '@/rules/home/plan'
import { been, due, FREE, type Hour, ROTA, TONIGHT, TUNE } from '@/rules/story/evening'
import { note } from '@/state/game'
import { still } from '@/scene/earth/land'
import { weekdayHere } from '@/scene/light/daylight'
import { deed, speak, story } from '@/state/story'
import { bar, ring } from '@/scene/space/surface'
import type { Around, Stage } from './towns'
import { chair, type Coat, dish, guest, ladle, loaf, PIM, sitting, SMALL, smallest, tasting, walking } from '@/scene/kit/coats'
import { can, orb } from '@/scene/kit/exoparts'
import { box, type Draw, paint, Pile, poly, posed, say as tell, troupe } from '@/scene/kit/kit'

const [WOOD, DARK, STEEL, CREAM, INK, BRASS, LAMP] = ['#9a6a45', '#6d4a34', '#aab3bc', '#f1e4c8', '#23202b', '#d9a03c', '#ffd27a'].map(paint)
const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']
/** The wall at the back, the middle of the door in it, and the mat behind that. */
const [BACK, DOOR, MAT] = [-94, -52.5, -98] as const
/** The table: where it begins, how it lies along z, and how far apart the chairs are. */
const [TX, T0, T1, APART] = [-77, -66.4, -108, 5.6] as const
const OWN = { x: TX, z: -64.9, in: -66.6 }
const STOVE = { x: -86.9, z: -71.4, high: 3.6 }
const LITTLE = { x: -80.6, z: -63.4 }
/** The path behind the door, from where it comes to the mat. Whoever walks it out goes the other way, as far as FAR. */
const PATH: Point[] = [[-212, -30], [-204, -46], [-186, -50], [-166, -66], [-150, -70], [-137, -55], [-122, -46], [-108, -53], [MAT, DOOR]]
const FAR = 3
/** What one sees of the others, a long way off. */
const LIGHTS: [x: number, y: number, z: number][] = [[-205, 9, -96], [-214, 12, -112], [-226, 9, -88], [-222, 14, -30], [-236, 11, -14], [-248, 16, -52], [-256, 13, -70], [-210, 8, -8], [-262, 18, -36]]
const long = (p: readonly Point[]) => p.reduce<number[]>((all, [x, z], i) => [...all, i ? all[i - 1] + Math.hypot(x - p[i - 1][0], z - p[i - 1][1]) : 0], [])
const along = (p: readonly Point[], ends: number[], at: number): { x: number; z: number; yaw: number } => {
  const k = Math.min(p.length - 1, Math.max(1, ends.findIndex((e) => e > at) < 0 ? p.length - 1 : ends.findIndex((e) => e > at)))
  const u = Math.min(1, Math.max(0, (at - ends[k - 1]) / (ends[k] - ends[k - 1] || 1)))
  const [dx, dz] = [p[k][0] - p[k - 1][0], p[k][1] - p[k - 1][1]]
  return { x: p[k - 1][0] + dx * u, z: p[k - 1][1] + dz * u, yaw: Math.atan2(-dx, -dz) }
}
/** Next to each bend, on the outside of it. */
const lampAt = (i: number): Point => [PATH[i][0] + 0.4, PATH[i][1] + (i % 2 ? -4.6 : 4.6)]

const furniture: Draw = (q, f) => {
  // a table that has been mended with whatever there was, and chairs that wobble
  for (let i = 0; i < 4; i++) box(q, TX - 2.2 + i * 1.1, 2.65, T1, 1.06, 0.3, T0 - T1, i === 2 ? DARK : WOOD)
  for (const z of [T1 + 1.4, (T0 + T1) / 2, T0 - 2]) { for (const x of [-1.9, 1.5]) box(q, TX + x, 0, z, 0.4, 2.65, 0.4, DARK); box(q, TX - 1.6, 0.7, z + 0.1, 3.2, 0.25, 0.2, DARK) }
  for (const z of [T1 + 9, T0 - 15]) { can(q, TX, 2.95, z, 0.34, 0.9, BRASS, 12, 0.26); can(q, TX, 3.85, z, 0.12, 0.5, CREAM, 8) }
  // a stool with three steps, in front of the pot that is the furthest from anybody's reach
  for (const [z, y] of [[STOVE.z - 1.1, STOVE.high], [STOVE.z + 1.1, 2.4], [STOVE.z + 2.1, 1.2]] as const) { box(q, STOVE.x - 0.9, y - 0.25, z, 1.8, 0.25, y > 3 ? 2.2 : 1, WOOD); for (const x of [-0.8, 0.6]) box(q, STOVE.x + x, 0, z + 0.1, 0.2, y - 0.25, y > 3 ? 1.9 : 0.8, DARK, false) }
  // a frame around the door, and a mat that says nothing any more
  for (const z of [DOOR - 3.1, DOOR + 2.5]) box(q, BACK - 0.7, 0, z, 1.1, 8.6, 0.6, DARK)
  box(q, BACK - 0.7, 8, DOOR - 3.1, 1.1, 0.7, 6.2, DARK)
  f.line([TX - 2.2, 2.97, T1 + 14], [TX + 2.2, 2.97, T1 + 14.6])
}
const crates: Draw = (q, f) => {
  for (const [x, y, z, w, h, c] of [[-2, 0, -2.4, 4, 3.2, WOOD], [-1.7, 3.2, -1.9, 3.2, 2.4, DARK]] as const) {
    box(q, x, y, z, w, h, w + 0.6, c)
    for (const u of [0.32, 0.66]) { f.line([x + w + 0.02, y + h * u, z], [x + w + 0.02, y + h * u, z + w + 0.6]); f.line([x, y + h * u, z - 0.02], [x + w, y + h * u, z - 0.02]); f.line([x, y + h * u, z + w + 0.62], [x + w, y + h * u, z + w + 0.62]) }
  }
  orb(q, -0.3, 6, 0.1, 0.5, paint('#8dc84a'), 9); orb(q, 0.5, 5.95, 0.6, 0.45, paint('#e58a3a'), 9)
}
/** Hangs on its long side, at 0, and closes towards -z. */
const leaf: Draw = (q) => { for (let i = 0; i < 4; i++) box(q, -0.18, 0.05, -5 + i * 1.25, 0.36, 7.9, 1.21, i % 2 ? paint('#2f8f8c') : paint('#2a817e')); for (const y of [1.2, 6]) for (const x of [-0.26, 0.18]) box(q, x, y, -4.8, 0.08, 0.5, 4.6, INK, false); for (const x of [-0.4, 0.4]) orb(q, x, 3.7, -4.5, 0.2, BRASS, 10) }

const [GROUND, WAY, EDGE, HILL, HILL2, WALL, WALL2, PANE] = ['#2b3157', '#8a80a6', '#5d5784', '#252a4d', '#30386a', '#5a4a6c', '#43385a', '#ffc766'].map(paint)
/** The night behind the door. All of it is painted as it is, since no lamp of the hall reaches out there. */
const night: Draw = (q) => {
  q.flat(ring(40, 107).map(([x, z]): Point => [Math.min(-95.7, x - 196), z + DOOR]), () => -0.06, GROUND)
  const p = new T.CatmullRomCurve3([...PATH.map(([x, z]) => new T.Vector3(x, 0, z)), new T.Vector3(-95, 0, DOOR)], false, 'catmullrom', 0.3).getPoints(70)
  for (const [w, y, c] of [[2.9, 0.05, EDGE], [2.3, 0.08, WAY]] as const) for (let i = 1; i < p.length; i++) {
    const side = (k: number): [number, number] => { const [a, b] = [p[Math.max(0, k - 1)], p[Math.min(p.length - 1, k + 1)]]; const l = Math.hypot(b.x - a.x, b.z - a.z) || 1; return [(-(b.z - a.z) / l) * w, ((b.x - a.x) / l) * w] }
    const [u, v] = [side(i - 1), side(i)]
    poly(q, [[p[i - 1].x + u[0], y, p[i - 1].z + u[1]], [p[i - 1].x - u[0], y, p[i - 1].z - u[1]], [p[i].x - v[0], y, p[i].z - v[1]], [p[i].x + v[0], y, p[i].z + v[1]]], c, false)
  }
  for (const [x, z, r, h, c] of [[-190, -36, 17, 8, HILL2], [-184, -100, 24, 9, HILL2], [-222, -66, 34, 10, HILL], [-236, -18, 30, 13, HILL], [-240, -104, 34, 14, HILL], [-196, -4, 26, 8, HILL2], [-256, -58, 26, 18, HILL2], [-150, -112, 26, 7, HILL], [-140, -6, 24, 6, HILL]] as const) q.add(new T.SphereGeometry(1, 22, 9, 0, Math.PI * 2, 0, Math.PI / 2).scale(r, h, r * 0.8).translate(x, 0, z), c, 60)
  for (let i = 0; i < PATH.length; i++) { const [x, z] = lampAt(i); bar(q, [x, 0, z], [x, 6.2, z], 0.26, INK); can(q, x, 6.1, z, 0.5, 0.16, INK, 8); can(q, x, 7.4, z, 0.56, 0.4, INK, 8, 0.1); for (const [u, v] of [[-0.42, 0], [0.42, 0], [0, -0.42], [0, 0.42]]) bar(q, [x + u, 6.2, z + v], [x + u, 7.45, z + v], 0.07, INK); orb(q, x, HANG, z, 0.34, EDGE, 9) }
  // what the house looks like from out there: smaller, and older than the front of it
  const [z0, z1, h] = [DOOR - 17, DOOR + 17, 13]
  for (const [a, b, y] of [[z0, DOOR - 2.5, 0], [DOOR + 2.5, z1, 0], [DOOR - 2.5, DOOR + 2.5, 8]]) box(q, -95.6, y, a, 0.7, h - y, b - a, WALL)
  poly(q, [[-95.7, h, z0 - 1.5], [-95.7, h, z1 + 1.5], [-95.4, h + 10, DOOR + 8], [-95.4, h + 10, DOOR - 8]], WALL2)
  for (const z of [DOOR - 11, DOOR + 7.6]) { box(q, -95.9, 4.2, z - 0.3, 0.3, 4.2, 4, INK); for (const u of [0, 1.8]) box(q, -96, 4.6, z + u, 0.2, 3.4, 1.6, PANE) }
  bar(q, [-95.7, 10.4, DOOR], [-97, 10.4, DOOR], 0.2, INK)
  box(q, MAT - 1.5, 0.08, DOOR - 1.9, 3, 0.08, 3.8, paint('#7a4a3a'))
}
/** How high a lamp hangs. */
const HANG = 6.85
/** One light: what shines, and what it falls on. */
const light = (r: number, pool: number): Draw => (q) => { q.add(new T.SphereGeometry(r, 10, 7), LAMP, 60); if (pool) q.flat(ring(26, pool), () => -HANG, paint('#8c7c86')) }

/** By the door from then on: who walks, and on which day. */
function rota(mine: () => boolean) {
  const c = Object.assign(document.createElement('canvas'), { width: 420, height: 560 })
  const map = new T.CanvasTexture(c)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 8
  const draw = () => {
    const p = c.getContext('2d')!
    const hand = '"Segoe Print", "Bradley Hand", cursive'
    p.fillStyle = '#fbf3dd'; p.fillRect(0, 0, 420, 560)
    p.save(); p.translate(210, 530); p.rotate(Math.PI); Object.assign(p, { fillStyle: '#e6d6b4', font: `800 30px ${hand}`, textAlign: 'center' }); p.fillText('SOUP  9', 0, 0); p.restore()
    Object.assign(p, { fillStyle: '#23202b', textAlign: 'left', lineWidth: 2, strokeStyle: '#c9b48e' })
    ;[1, 2, 3, 4, 5, 6, 0].forEach((d, i) => {
      const y = 52 + i * 66
      p.font = `800 21px ${hand}`; p.fillStyle = '#b8402f'; p.fillText(DAYS[d], 22, y)
      const who = d === FREE ? (mine() ? 'Me' : '') : ROTA[d].who
      p.font = `700 ${d === FREE ? 26 : 17}px ${hand}`; p.fillStyle = '#23202b'
      const [a, ...more] = who.split(/(?<=[.,]) /)
      p.fillText(a, 150, y); if (more.length) p.fillText(more.join(' '), 150, y + 22)
      p.beginPath(); p.moveTo(20, y + 32); p.lineTo(400, y + 32); p.stroke()
    })
    map.needsUpdate = true
  }
  draw()
  const m = still(new T.MeshLambertMaterial({ map, emissive: '#ffffff', emissiveMap: map, emissiveIntensity: 0.35 }))
  m.addEventListener('dispose', () => map.dispose())
  const o = new T.Group().add(new T.Mesh(new T.PlaneGeometry(3.4, 4.53), m))
  return { o, draw }
}

const home = (what: Hour) => void deed({ do: 'home', what })
type Soul = { who: Coat; walk: number; rest?: number; up?: number; way: Point[]; ends: number[]; mat: number; at: number; wipe: number; held: number; step: number; yaw: number; seat: { x: number; z: number; yaw: number }; there: boolean; k: number }

export function late(s: Stage, a: Around, dress: (m: T.MeshLambertMaterial) => T.Material) {
  // switched off: a wall, and nothing in front of it
  if (!TONIGHT.on) {
    s.wall(BACK - 0.6, -88, 1.2, 86, 20); s.wall(-90.6, -73, 5.6, 27.4, 4.4); s.wall(-91.8, -100, 4.8, 20.6, 4.2)
    return { held: (turn: (dt: number, time: number) => void) => { let own = 0; return (dt: number) => turn(dt, (own += dt)) }, lines: (): string[] | null => null, info: (): string | null => null }
  }
  const { sound } = a
  const has = (what: Hour) => been(story(), what)
  const today = weekdayHere()
  // once more each time one comes by, and never two on the same day out
  const bowls = has('chair') ? 0 : has('bowls') || due(story(), 'bowls') ? 2 : has('bowl') || due(story(), 'bowl') ? 1 : 0
  /** Whether somebody could still come, or has been. */
  const open = has('bowl')
  const before = has('chair')
  const inside = has('door')

  // ---------- what always stands here ----------
  new Pile().put(furniture).build(s.root, { dress, near: [60, 200], far: [260, 900] })
  const seats = Array.from({ length: 14 }, (_, i) => { const west = i % 2 === 0; return { x: TX + (west ? -3.7 : 3.7), z: T0 - 4.6 - Math.floor(i / 2) * APART, yaw: west ? -Math.PI / 2 : Math.PI / 2 } })
  { const all = new Pile(); seats.forEach((c, i) => all.put(chair(i * 3 + (i % 5)), c.x, 0, c.z, c.yaw)); all.put(chair(2), LITTLE.x, 0, LITTLE.z, Math.PI); all.build(s.root, { dress, near: [60, 200], far: [260, 900] }) }
  s.wall(TX, (T0 + T1) / 2, 9.6, T0 - T1, 3.4); s.wall(LITTLE.x, LITTLE.z, 1.9, 1.9, 3.4)
  s.wall(-90.6, -73, 5.6, 27.4, 4.4); s.wall(-91.8, -100, 4.8, 20.6, 4.2); s.wall(STOVE.x, STOVE.z + 1, 1.8, 4.2, 3.6)
  const part = (draw: Draw, x: number, y: number, z: number, turn = 0) => { const o = new Pile().put(draw).build(s.root, { dress, near: [60, 200], far: [260, 900] }); o.position.set(x, y, z); o.rotation.y = turn; return o }
  const heap = { o: part(crates, 0, 0, 0), at: inside ? 1 : 0, to: inside ? 1 : 0 }
  const wing = { o: part(leaf, BACK - 0.2, 0, DOOR + 2.5), at: 0, to: inside && !before ? 1 : 0 }
  wing.at = wing.to
  const mine = { o: part(chair(1), OWN.x, 0, OWN.in), at: before ? 1 : 0, to: before ? 1 : 0 }
  // the wall at the back, with a hole in it, and what fills that
  s.wall(BACK - 0.6, (DOOR + 2.5 - 45) / 2, 1.2, -45 - DOOR - 2.5, 20); s.wall(BACK - 0.6, (DOOR - 2.5 - 131) / 2, 1.2, DOOR - 2.5 + 131, 20)
  s.wall(BACK - 0.6, DOOR, 1.2, 5.2, 20); const gap = s.walls.at(-1)!
  s.wall(0, 0, 4.2, 4.8, 6); const block = s.walls.at(-1)!
  const place = () => {
    // straight aside, into the corner: never at whoever pushes
    heap.o.position.set(-90.6, 0, DOOR + heap.at * 5.2)
    Object.assign(block, { x: heap.o.position.x, z: heap.o.position.z })
    // it opens into the room, and lies against the wall on the side where nobody walks
    wing.o.rotation.y = -wing.at * 1.62
    mine.o.position.z = OWN.in + (OWN.z - OWN.in) * mine.at
  }
  place()
  /** Something that is ready to be done, or out of reach. */
  const act = (x: number, z: number, r: number, hint: () => string | null, what: () => void) => { if (!open) return; s.act(x, z, r, () => hint() ?? '', what, 0); const it = s.acts.at(-1)!; s.turns.push(() => (it.x = hint() ? x : 1e6)); it.x = 1e6 }

  // ---------- the hum that is in everything, and nobody hears it ----------
  const quiet = { on: has('back') && !before, rate: 1, wait: 0 }
  if (inside && !before) quiet.rate = 0
  s.turns.push((dt) => {
    const stop = quiet.on && (ran || inside) && !fell ? 0 : 1
    quiet.rate += (stop - quiet.rate) * Math.min(1, dt * 3)
    if (quiet.rate < 0.01 && !stop) quiet.rate = 0
    if (!stop || (quiet.wait -= dt) > 0) return
    quiet.wait = 2.6
    const off = has('chair') ? 1 + (today === FREE ? 0 : ROTA[today].off) : 1
    sound.sing(98 * off, 5.4, 0.13); sound.sing(147 * off, 4.6, 0.06)
  })
  /** Whether the hall has gone quiet, and whether it hums again. */
  let [ran, fell] = [false, before]
  /** For whoever is out there in the hall: they stop, as everybody does who hears that something has stopped. */
  const held = (turn: (dt: number, time: number) => void) => { let own = 0; return (dt: number) => { own += dt * quiet.rate; turn(dt * quiet.rate, own) } }

  // ---------- too many bowls ----------
  if (bowls) {
    const set = new Pile()
    for (let i = 0; i < bowls; i++) set.put((q) => { dish(q, [0, 0, 0]); q.add(new T.SphereGeometry(0.19, 12, 8).scale(1, 0.3, 1.45).translate(0.86, 0.07, 0.24), STEEL, 60); bar(q, [0.86, 0.08, 0], [0.86, 0.08, -0.9], 0.08, STEEL) }, -59.4, 4, -84.9 + i * 1.7, 0.4 * i, 1.25)
    set.build(s.root, { dress, near: [60, 200], far: [260, 900] })
  }
  const GRUMBLE = bowls === 1
    ? ['Who put that out? I put out eleven. There are twelve', 'The big pot is on low. I have not touched it. I do not do low', 'I am not clearing it away. It is not my bowl']
    : ['Now it is two. Somebody is expected, and nobody tells the kitchen', 'The pot is on low again. I turned it off. I stood next to it', 'Ask Information who it is. They have a slip for everything']
  let grumbled = !bowls || has('back')
  s.turns.push(() => {
    if (grumbled || has('back') || Math.hypot(s.me.x + 57, s.me.z + 85) > 9 || a.eyes().y > 11) return
    grumbled = true
    sound.mumble(false)
    tell(`The cook: “${GRUMBLE[0]}”`)
    home(bowls === 1 ? 'bowl' : 'bowls')
  })

  // ---------- who comes ----------
  const extra = { o: null as T.Group | null, lamps: [] as number[] }
  const souls: Soul[] = []
  const crew = open ? troupe(s.root, 64, { dress, near: [60, 200] }) : null
  const glow = open ? troupe(s.root, 24, { lit: true }) : null
  /** What is said, one after the other, however fast one gets on. */
  const said: { left: number; text: string; loud?: boolean }[] = []
  let gap_ = 0
  const line = (text: string, after = 0, loud = true) => void said.push({ left: after, text, loud })
  s.turns.push((dt) => {
    gap_ -= dt
    const next = said[0]
    if (!next || gap_ > 0 || (next.left -= dt) > 0) return
    said.shift()
    gap_ = 3.4 + next.text.length * 0.028
    if (next.loud && next.text.includes('“')) sound.mumble(false)
    tell(next.text)
  })
  const cook = (text: string, after = 0) => line(`The cook: “${text}”`, after)

  let phase: 'idle' | 'hum' | 'knock' | 'come' | 'in' | 'dark' | 'shut' | 'sit' | 'after' | 'out' = before ? 'after' : inside ? 'in' : 'idle'
  let sat = false
  let tasted = inside ? 9 : 0
  let looked = 0
  let warm = has('sock')
  const POSES = { pim: -1, small: -1, sock: -1 }
  let hanging: T.Group | null = null
  let company: Soul | null = null
  /** Whether one may go out: only on foot, and never while others are coming in. */
  let out = false
  const lampsOut = new Set<number>()

  if (crew && glow) {
    // ---------- outside ----------
    const yard = new T.Group()
    s.root.add(yard)
    extra.o = yard
    new Pile().put(night).build(yard, { lit: true, strength: 0.35, near: [60, 160], far: [60, 170] })
    const sky = still(new T.ShaderMaterial({
      side: T.BackSide,
      vertexShader: 'varying vec3 at; void main() { vec4 p = modelMatrix * vec4(position, 1.0); at = p.xyz; gl_Position = projectionMatrix * viewMatrix * p; }',
      // the door is cut out of it, or one couldn't see back in
      fragmentShader: `varying vec3 at; void main() { if (at.x > -95.9 && abs(at.z - (${DOOR.toFixed(1)})) < 2.6 && at.y < 8.1) discard; float h = clamp(at.y / 92.0, 0.0, 1.0); vec3 c = h < 0.1 ? vec3(0.30, 0.22, 0.42) : h < 0.24 ? vec3(0.19, 0.16, 0.36) : h < 0.5 ? vec3(0.11, 0.11, 0.27) : vec3(0.07, 0.07, 0.19); gl_FragColor = vec4(c, 1.0);\n#include <colorspace_fragment>\n}`,
    }))
    const dome = new T.SphereGeometry(107, 40, 20)
    const at = dome.getAttribute('position')
    for (let i = 0; i < at.count; i++) at.setX(i, Math.min(101.1, at.getX(i)))
    const over = new T.Mesh(dome, sky)
    over.position.set(-196, 0, DOOR)
    over.raycast = () => {}
    yard.add(over)
    new Pile().put((q) => { for (let i = 0; i < 90; i++) { const [u, e] = [i * 2.399, 0.16 + ((i * 37) % 83) / 100]; const [r, w] = [97, i % 7 ? 0.3 : 0.6]; const [x, y, z] = [-196 + Math.cos(u) * Math.cos(e) * r, Math.sin(e) * r, -58 + Math.sin(u) * Math.cos(e) * r]; if (x < -125) q.add(new T.OctahedronGeometry(w, 0).translate(x, y, z), i % 5 ? CREAM : LAMP, 60) } }).build(yard, { lit: true, strength: 0 })
    PATH.forEach(() => { extra.lamps.push(glow.add(posed(light(0.46, 4.6)))) })
    LIGHTS.forEach(() => extra.lamps.push(glow.add(posed(light(0.7, 0)))))
    extra.lamps.push(glow.add(posed(light(0.4, 0))))
    glow.build()

    // ---------- those who come in ----------
    const west = (x: number, z: number): Point[] => [[MAT, DOOR], [-88.6, DOOR - 0.6], [-84, -57.6], [-84, z + 2.3], [x, z + 2.3]]
    const east = (x: number, z: number): Point[] => [[MAT, DOOR], [-88.6, DOOR - 0.4], [-82, -57.6], [-70, -58], [-70, z + 2.3], [x, z + 2.3]]
    const soul = (who: Coat, seat: Soul['seat'], inner: Point[], n: number): Soul => {
      const way = [...PATH.slice(0, -1), ...inner]
      const ends = long(way)
      const mat = ends[PATH.length - 1]
      return { who, walk: crew.add(posed(walking(who, -1), walking(who, 1))), way, ends, mat, at: mat - n * 5.2, wipe: 0, held: 0, step: n, yaw: along(way, ends, mat - n * 5.2).yaw, seat, there: inside || before, k: who.tall / 5.4 }
    }
    if (before) {
      ;[2, 5, 8].forEach((i) => { const p = soul(guest(i), seats[i], west(0, 0), 0); p.rest = crew.add(posed(sitting(p.who, 0), sitting(p.who, 1))); souls.push(p) })
    } else {
      const pim = soul(PIM, { x: STOVE.x, z: STOVE.z, yaw: Math.PI / 2 }, [[MAT, DOOR], [-88.6, DOOR - 0.6], [-84.4, -58], [-84.4, STOVE.z + 4.4], [STOVE.x, STOVE.z + 3.4], [STOVE.x, STOVE.z]], 0)
      souls.push(pim)
      const small = soul(SMALL, { ...LITTLE, yaw: Math.PI }, [[MAT, DOOR], [-88.6, DOOR - 0.6], [-84, -57.6], [LITTLE.x, -60.6]], 4)
      // the far end is taken first, so that nobody has to climb over anybody
      const order = [12, 13, 10, 11, 8, 9, 6, 7, 4, 5, 2, 3, 0]
      order.forEach((k, i) => {
        const seat = seats[k]
        const p = soul(guest(i), seat, k % 2 ? east(seat.x, seat.z) : west(seat.x, seat.z), i + (i > 2 ? 2 : 1))
        p.rest = crew.add(posed(sitting(p.who, 0), sitting(p.who, 1)))
        souls.push(p)
      })
      souls.splice(4, 0, small)
      POSES.small = crew.add(posed(smallest(SMALL, 0, false), smallest(SMALL, 1, false)))
      POSES.sock = crew.add(posed(smallest(SMALL, 0, true), smallest(SMALL, 1, true)))
    }
    POSES.pim = crew.add(posed(tasting(PIM, 0), tasting(PIM, 1)))
    const other = guest(4)
    company = { ...soul({ ...other, stick: true }, seats[0], west(0, 0), 0), there: false }
    crew.build()
    if (!before && !inside) { hanging = part((q) => ladle(q, [0, -1.5, 0], [0, 0.2, 0]), STOVE.x - 0.5, 10.4, STOVE.z - 1.7); hanging.scale.setScalar(PIM.tall / 5.4) }
  }
  const bread = open ? [part(loaf, TX + 0.2, 2.95, -80.4, 0.5), part(loaf, TX - 0.3, 2.95, -97.2, 1.3)] : []
  for (const o of bread) o.visible = inside
  const own = open ? part((q) => dish(q, [0, 0, 0]), OWN.x, 2.95, OWN.z - 2.05) : null
  if (own) own.visible = false
  const board = open ? rota(() => has('rota')) : null
  if (board) { board.o.position.set(BACK + 0.16, 5.5, DOOR - 4.95); board.o.rotation.y = Math.PI / 2; s.root.add(board.o) }

  // ---------- the evening ----------
  const knock = () => { [0, 0.42, 0.84].forEach((t) => s.later(t, () => sound.thump(7))) }
  let again = 0
  const hum = () => {
    phase = 'hum'
    TUNE.forEach((hz, i) => s.later(i * 0.5, () => sound.sing(hz, i === 8 ? 2.4 : 0.6, 0.8)))
    s.later(7.5, () => { sound.mumble(false); tell('The cook: “Nice tune. We are out of bread”') })
    s.later(14, () => { ran = true; quiet.on = true; tell('The hum in the hall has stopped. You never noticed that there was one') })
    s.later(20, () => { sound.mumble(false); tell('The cook: “Was that you?”') })
    s.later(25, () => { phase = 'knock'; again = 7; knock(); tell('Somebody knocks. At the back door, behind the crates') })
  }
  // whoever has turned it over, and went away after they had hummed, hums it again
  act(-69, -64, 9, () => (phase === 'idle' && has('back') ? 'E: hum it' : null), hum)
  act(-92, DOOR, 9.5, () => {
    if (phase === 'knock') return heap.at >= 0.98 ? 'E: open the door' : heap.to ? null : 'E: push the crates aside'
    if (phase === 'dark') return 'E: shut the door'
    // as long as the lamp is out only right at the door: whoever presses once too often after signing would have shut themselves in
    if (phase === 'out') return s.me.x > BACK && (!lampsOut.has(FAR) || Math.hypot(s.me.x + 92, s.me.z - DOOR) < 3) ? 'E: shut the door' : null
    return phase === 'after' && has('rota') && (today === FREE || asked) && !walked ? 'E: go out, and see to the lamp' : null
  }, () => {
    if (phase === 'knock' && !heap.to) { heap.to = 1; sound.thump(12); return s.later(0.6, () => cook('That door is for crates')) }
    if (phase === 'knock') { if (heap.at < 0.98) return; phase = 'come'; wing.to = 1; sound.clang(3); return home('door') }
    if (phase === 'dark') { phase = 'shut'; wing.to = 0; sound.thump(6); mine.to = 1; s.later(1.8, () => sound.thump(3)); return line('Somebody: “You’re standing”', 2) }
    if (phase === 'out') { phase = 'after'; wing.to = 0; out = false; return sound.thump(6) }
    walk()
  })
  /** Whether the lamp has been seen to this time, and whether somebody has come to walk along. Until then the door can be opened again. */
  let [walked, asked] = [false, false]
  /** Whoever got up from the table to come along. */
  let gone: Soul | null = null
  const walk = () => { phase = 'out'; asked = true; out = true; gone = souls.find((p) => p.who.coat === company?.who.coat && p.who.tall === company.who.tall && p.rest !== undefined) ?? null; wing.to = 1; heap.to = heap.at = 1; sound.clang(3); if (company) Object.assign(company, { at: company.mat - 4, held: 0, yaw: Math.PI / 2 }); lampsOut.clear(); lampsOut.add(FAR); line('Somebody with a stick: “There’s one out, past the bend”', 1.6) }

  act(LITTLE.x, LITTLE.z + 3.6, 5, () => (!warm && phase !== 'after' && small()?.there ? 'E: give back the sock' : null), () => {
    warm = true
    sound.tock(0.3)
    home('sock')
    line('It fits', 0.4)
    line('The smallest of them: “It’s dry”', 1.2)
  })
  const small = () => souls.find((p) => p.who === SMALL)
  act(OWN.x, OWN.z + 1.6, 6.5, () => ((phase === 'shut' && mine.at > 0.98) || (phase === 'after' && !sat && before) ? 'E: sit down' : null), () => {
    sat = true
    if (own) own.visible = true
    a.to(OWN.x, OWN.z, 0)
    if (phase === 'after') return sound.munch()
    phase = 'sit'
    home('chair')
    sound.tock(0.4)
    line('Somebody pushes the bread over', 1.5)
    // one begins, and then most of them. This time it gets to its end
    TUNE.forEach((hz, i) => s.later(6 + i * 0.62, () => sound.sing(hz / 2, i === 8 ? 1.4 : 0.8, 0.6)))
    const second = 6 + 9 * 0.62 + 1
    TUNE.forEach((hz, i) => s.later(second + i * 0.62, () => { sound.sing(hz / 2, 0.9, 0.6); sound.sing(hz, 0.8, 0.4); sound.sing(hz / 4, 1, 0.5) }))
    s.later(6, () => tell('Somebody hums it. Then most of them do'))
    const end = second + 9 * 0.62
    s.later(end, () => { for (const hz of [98, 196, 392]) sound.sing(hz, 5, 0.6); fell = true; quiet.wait = 1.6; tell('It has one more note than you knew') })
    s.later(end + 7, () => { sound.mumble(false); tell('Somebody: “Who kept it warm, all this time?”') })
    s.later(end + 11.5, () => { looked = 5; sound.mumble(false); tell('The cook: “Not me. I do not do low”') })
    s.later(end + 16, () => { phase = 'after' })
  })
  // what she has with her: the backs of a great many receipts
  act(STOVE.x + 3, STOVE.z, 5, () => (phase === 'after' && open ? (has('told') ? 'E: talk to Pim' : 'E: look at what the small cook has with her') : null), () => {
    sound.mumble(false)
    if (has('told')) return tell(`Pim: “${PIMS[(pims++) % PIMS.length]}”`)
    speak('Pim', ['Receipts. We had a lot of those, and only ever used the one side.', 'It’s about Tamm. He said I should draw the stone instead.', 'So there’s a good deal of stone in it.'], () => { home('told'); note('A new comic: I Like the Walk. It is under Comics in the menu', 'comics') })
  })
  const PIMS = ['It wanted salt', 'He burns it a little, at the bottom. I haven’t said anything', 'You’re thin. Sit down']
  let pims = 0
  // the week, on the back of a menu
  act(BACK + 3, DOOR - 6.2, 4.4, () => (phase === 'after' ? (has('rota') ? 'E: see whose evening it is' : 'E: write your name on the empty line') : null), () => {
    if (has('rota')) return tell(today === FREE ? 'Thursday: you' : `${DAYS[today]}: ${ROTA[today].who.replace(/^\w/, (c) => c.toLowerCase())}`)
    sound.tock(0.3)
    home('rota')
    board?.draw()
    tell('Thursday. Somebody takes their hat off the hook')
    s.later(3, () => { if (phase === 'after') walk() })
  })
  act(...lampAt(FAR), 7, () => (phase === 'out' && lampsOut.has(FAR) ? 'E: light the lamp' : null), () => {
    lampsOut.delete(FAR)
    walked = true
    sound.tock(0.4); sound.sing(392, 2.6, 0.5); sound.sing(196, 3, 0.4)
    if (company) company.held = 2
    line('Somebody with a stick: “That’ll do. I’ll go on a bit. You know the way back”', 1.4)
  })
  if (inside && !before) { line('Somebody: “There you are. Mind the chairs”', 1) }

  // outside there is only the path
  s.pushes.push((x, z) => {
    if (!out || x > BACK - 1.3) return [x, z]
    let best: { d: number; at: Point } | null = null
    const all: Point[] = [...PATH.slice(FAR), [BACK, DOOR]]
    for (let i = 1; i < all.length; i++) { const [[x0, z0], [x1, z1]] = [all[i - 1], all[i]]; const [dx, dz] = [x1 - x0, z1 - z0]; const u = Math.min(1, Math.max(0, ((x - x0) * dx + (z - z0) * dz) / (dx * dx + dz * dz))); const p: Point = [x0 + dx * u, z0 + dz * u]; const d = Math.hypot(x - p[0], z - p[1]); if (!best || d < best.d) best = { d, at: p } }
    const { d, at } = best!
    return d <= 3.6 ? [x, z] : [at[0] + ((x - at[0]) / d) * 3.6, at[1] + ((z - at[1]) / d) * 3.6]
  })

  const spoken = { salt: inside, sitting: inside, prints: inside, thursday: inside, bread: inside, cold: false }
  let darkIn = 0
  s.turns.push((dt, time) => {
    for (const [o, speed] of [[heap, 0.6], [wing, 0.9], [mine, 0.8]] as const) o.at += Math.sign(o.to - o.at) * Math.min(Math.abs(o.to - o.at), dt * speed)
    place()
    gap.x = out && wing.at > 0.6 ? 1e6 : BACK - 0.6
    if (board) board.o.visible = has('chair')
    if (sat) { const off = Math.hypot(s.me.x - OWN.x, s.me.z - OWN.z) > 0.7; if (off && phase !== 'sit') { sat = false; if (own) own.visible = false } s.own.low = off ? 0 : 1.15 } else s.own.low = 0
    if (phase === 'knock' && wing.to === 0 && (again -= dt) < 0) { again = 8; knock() }
    if (!crew || !glow || !extra.o) return
    extra.o.visible = wing.at > 0.01

    // ---------- the lamps ----------
    extra.lamps.forEach((n, i) => {
      const [x, y, z] = i < PATH.length ? [lampAt(i)[0], HANG, lampAt(i)[1]] : i < PATH.length + LIGHTS.length ? LIGHTS[i - PATH.length] : [-97, 9.9, DOOR]
      glow.set(n, x, y, z, 0, extra.o!.visible && !lampsOut.has(i) ? 1 + Math.sin(time * 1.7 + i * 2.1) * 0.03 : 0)
    })
    glow.moved()

    // ---------- the way in ----------
    const coming = phase === 'come' || phase === 'in'
    souls.forEach((p, n) => {
      const { who, k } = p
      if (!p.there) {
        const ahead = souls.slice(0, n).findLast((o) => !o.there && o.at < o.mat + 6)
        const now = along(p.way, p.ends, p.at)
        const [mx, mz] = [s.me.x - now.x, s.me.z - now.z]
        const blocked = p.at > p.mat && Math.hypot(mx, mz) < 3 && -Math.sin(now.yaw) * mx - Math.cos(now.yaw) * mz > 0
        p.held = blocked ? p.held + dt : Math.max(0, p.held - dt)
        const wiping = p.at >= p.mat && p.wipe < 1.7
        if (wiping && wing.at > 0.9) { if (!p.wipe) sound.scratch(); p.wipe += dt }
        const go = phase === 'come' && wing.at > 0.95 && !wiping && !(blocked && p.held < 4) && !(ahead && ahead.at - p.at < 4)
        if (go) { const d = (p.at < p.mat ? 3.6 : 4.6) * dt; p.at += d; p.step += (d * Math.PI) / (1.25 * k) }
        const turn = Math.atan2(Math.sin(now.yaw - p.yaw), Math.cos(now.yaw - p.yaw))
        p.yaw += turn * Math.min(1, dt * 6)
        // three steps up, for whoever is on the way to the pot
        const high = who === PIM && now.x < -86 && now.z < STOVE.z + 3.2 && now.x > -90 ? (now.z > STOVE.z + 2.1 ? 1.2 : now.z > STOVE.z + 1.1 ? 2.4 : STOVE.high) : 0
        const sway = wiping && p.wipe ? 0.5 + 0.5 * Math.sin(p.wipe * 11) : 0.5 + 0.5 * Math.sin(p.step)
        crew.set(p.walk, now.x, high, now.z, p.yaw, coming || wing.at > 0.01 ? 1 : 0, sway)
        if (p.at >= p.ends[p.ends.length - 1] - 0.1) { p.there = true; if (n % 3 === 1) sound.thump(2) }
      }
      if (gone === p) { crew.set(p.rest!, 0, -60, 0, 0, 0); return }
      if (p.there) {
        crew.set(p.walk, 0, -60, 0, 0, 0)
        const look = looked > 0 ? Math.sin(n * 2.3) * 0.34 : Math.sin(time * 0.3 + n * 1.9) * 0.04
        if (p.rest !== undefined) crew.set(p.rest, p.seat.x, 0, p.seat.z, p.seat.yaw + look, 1, 0.5 + 0.5 * Math.sin(time * 0.55 + n * 1.7))
      } else if (p.rest !== undefined) crew.set(p.rest, 0, -60, 0, 0, 0)
    })
    looked = Math.max(0, looked - dt)
    if (hanging) {
      const pim = souls[0]
      const left = pim.ends[pim.ends.length - 1] - pim.at
      if (left < 2.4) { const u = Math.min(1, 1 - left / 2.4); hanging.position.set(STOVE.x - 0.5 - u, 10.4 - u * 3, STOVE.z - 1.7 + u * 1.06) }
      hanging.visible = !pim.there
    }
    const cooks = before || !!souls[0]?.there
    if (cooks) tasted += dt
    // she stirs, and every now and then she tries it
    const lift = Math.max(0, Math.min(1, 1.6 - Math.abs(((tasted + (tasted < 7 ? 0 : 6)) % 13) - 2.6)))
    crew.set(POSES.pim, STOVE.x, cooks ? STOVE.high : -60, STOVE.z, Math.PI / 2, cooks ? 1 : 0, lift * lift * (3 - 2 * lift))
    if (POSES.small >= 0) for (const [i, on] of [[POSES.small, !warm], [POSES.sock, warm]] as const) crew.set(i, LITTLE.x, small()!.there ? 0 : -60, LITTLE.z, Math.PI, on && small()!.there ? 1 : 0, 0.6 + 0.4 * Math.sin(time * 2.1))
    // somebody to walk with, who waits where the light is
    if (company) {
      const c = company
      if (phase === 'out') {
        const end = c.held > 1 ? 0 : c.ends[FAR] + 4
        const now = along(c.way, c.ends, c.at)
        const go = Math.abs(c.at - end) > 0.2 && (c.held > 1 ? !said.length : Math.hypot(now.x - s.me.x, now.z - s.me.z) < 13)
        if (go) { c.at -= Math.min(4.2 * dt, c.at - end); c.step += (4.2 * dt * Math.PI) / 1.25 }
        const to = go ? now.yaw + Math.PI : Math.atan2(-(s.me.x - now.x), -(s.me.z - now.z))
        c.yaw += Math.atan2(Math.sin(to - c.yaw), Math.cos(to - c.yaw)) * Math.min(1, dt * 5)
        crew.set(c.walk, now.x, 0, now.z, c.yaw, 1, 0.5 + 0.5 * Math.sin(c.step))
      } else crew.set(c.walk, 0, -60, 0, 0, 0)
    }
    crew.moved()

    // ---------- what is said ----------
    if (phase === 'come') {
      if (!spoken.salt && tasted > 3.4) { spoken.salt = true; line('The small cook: “It wants salt”'); line('The cook looks for the salt', 1.4) }
      const sitting_ = souls.filter((p) => p.there && p.rest !== undefined).length
      if (!spoken.sitting && sitting_ > 0) { spoken.sitting = true; line('One of them: “Oh. Sitting. I’d forgotten about sitting”', 1) }
      if (!spoken.thursday && sitting_ > 2) { spoken.thursday = true; line('One of them: “Is it still Thursday?”', 1); cook(today === FREE ? 'It is, actually' : `It’s ${DAYS[today]}. Near enough`, 0.6) }
      if (!spoken.bread && sitting_ > 6) { spoken.bread = true; for (const o of bread) o.visible = true; sound.thump(3); line('They have brought bread', 0.4); line('One of them: “You’ll never guess who bent the –”', 1.6); line('Another: “Pass the bread”', 0.2) }
      if (!spoken.prints && sitting_ > 10) { spoken.prints = true; line('One of them: “There were footprints out there. Not ours”', 0.8) }
      if (souls.every((p) => p.there)) phase = 'in'
    }
    if (phase === 'in' && warm && !said.length && gap_ < 0) {
      if (!darkIn) line('Everybody is in. Outside, a light goes out. Then the next', 0.4, false)
      darkIn += dt
      // from the far end on: everybody is in
      const order = [...LIGHTS.map((_, i) => PATH.length + i).reverse(), ...PATH.map((_, i) => i)]
      const many = Math.floor(darkIn / 0.55)
      order.slice(0, many).forEach((i) => { if (!lampsOut.has(i)) { lampsOut.add(i); if (i < PATH.length) sound.tock(0.15) } })
      if (many > order.length && !spoken.cold) { spoken.cold = true; phase = 'dark'; line('Somebody: “The door. It’s cold”', 0.6) }
    }
  })

  return {
    held,
    /** What the cook has to say while there are bowls that nobody ordered, and after. */
    lines: (): string[] | null => (has('chair') ? ['There are two cooks in here now. I’ve counted', 'She has put salt in it. Do not tell her that it helped', 'We have bread again. Ask me how. I would like to know'] : bowls && has(bowls === 1 ? 'bowl' : 'bowls') && phase === 'idle' ? GRUMBLE : null),
    /** What they say at the information, once somebody is expected. */
    info: () => (has('bowls') && !has('back') ? 'From below: “Expected? There’s a slip for that. Not here, though. You took it with you”' : null),
  }
}
