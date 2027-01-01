/**
 * A bowling alley: the lanes at the back of the room, the machines that set the pins, who plays there already, and the game of whoever
 * walks in. How it is counted and how things fall is in src/rules/play/bowling.ts. Feet of the shop: x along the front, z out of it, so the
 * lanes run to where z gets smaller.
 */
import * as T from 'three'
import { alley, type Alley, BALL, BELLY, EDGE, GAME, GUTTER, HALF, type Hall, leans, nextOf, PAID, PINS, regular, send, settled, SPOTS, standing, step, swept, TALL, TICK, totalOf } from '@/rules/play/bowling'
import type { Brand } from '@/rules/earth/brands'
import type { Bowls } from '@/rules/base/here'
import { shopNumber } from '@/rules/things/stock'
import { powerOf } from '@/rules/play/golf'
import { PLAIN } from '@/rules/people/looks'
import { dice } from '@/rules/base/rough'
import type { Store } from '@/rules/things/stores'
import { type Act, PLAYS, type Screen, screenOf } from './bowlscreen'
import type { Clay } from '@/engine/paint/clay'
import { note, setHud } from '@/state/game'
import { cupping } from '@/game/hands/holding'
import type { Kit } from '@/scene/earth/landmarks'
import { me } from '@/state/me'
import { rumble } from '@/engine/input/pad'
import { buildPerson, type Person } from '@/scene/people/person'
import { feat, pay } from '@/state/purse'
import { neon, roomPaint } from '@/engine/paint/solid'
import type { Sound } from '@/engine/sound/sound'
import { deed, story } from '@/state/story'
import { c, glow, lump, scrapped } from '@/scene/things/wares'

/** The floor of a shop, and how high the lanes and the approach are, with the gutters between them. */
const [FLOOR, LEVEL] = [0.3, 0.52]
/** How far down the lane its screen hangs. */
const SCREEN = 28
const BALLS = ['#2f5fa8', '#d8402f', '#2f9c95', '#8a4fb0', '#e0a82a', '#23232b']

// ---------- what doesn't move ----------
export function drawLanes(k: Kit, hall: Hall, s: Store, brand: Brand, deep: number) {
  const p = roomPaint
  const [board, dark, line, gutter, trim, grey, black] = ['#e6bf80', '#dcb070', '#3a4152', '#6d7480', brand.band, '#8f98a3', '#262a35'].map(p)
  const [back, { foul, long, run, lanes }] = [-deep, hall]
  // a hall can be wider than its lanes: then there is a wall on both sides of them, and whatever is behind it
  const all = s.w / 2 - 0.35
  const W = Math.min(all, lanes.at(-1)! + HALF + GUTTER + 4)
  if (all - W > 0.5) for (const e of [-1, 1]) {
    const [x, w] = [(e * (all + W)) / 2, all - W]
    k.box(x, (run + back) / 2, w, run - back, FLOOR, s.high, roomPaint('#e9dfca'), true)
    k.box(x, run + 0.05, w, 0.1, FLOOR + 1, FLOOR + 3.4, roomPaint(brand.band))
    k.box(x, run + 0.08, w, 0.1, FLOOR + 3.5, FLOOR + 3.62, neon('#ff9fc8'))
  }
  const head = foul - long
  const end = head - EDGE
  const flat = (x: number, w: number, from: number, to: number, y: number, color: T.Color) => k.quad([x - w / 2, y, from], [x + w / 2, y, from], [x + w / 2, y, to], [x - w / 2, y, to], color)
  // the approach is one step up, and so is everything behind it
  flat(0, W * 2, run, foul, LEVEL, board)
  k.quad([-W, FLOOR, run], [W, FLOOR, run], [W, LEVEL, run], [-W, LEVEL, run], trim)
  k.s.line([-W, LEVEL, run], [W, LEVEL, run])
  k.solid([[-W, back], [W, back], [W, run], [-W, run]], 0, LEVEL)
  // the ball goes where nobody else does
  k.solid([[-W, back], [W, back], [W, foul - 0.1], [-W, foul - 0.1]], 0, 9)
  for (const x of lanes) {
    flat(x, HALF * 2, foul, end, LEVEL, board)
    for (const i of [-1, 1]) flat(x + i * HALF * 0.55, HALF * 0.28, foul, end, LEVEL + 0.006, dark)
    for (const e of [-1, 1]) {
      flat(x + e * (HALF + GUTTER / 2), GUTTER, foul, end, FLOOR + 0.02, gutter)
      const edge = x + e * HALF
      k.quad([edge, FLOOR, foul], [edge, FLOOR, end], [edge, LEVEL, end], [edge, LEVEL, foul], dark)
      k.s.line([edge, LEVEL + 0.01, foul], [edge, LEVEL + 0.01, end])
    }
    flat(x, HALF * 2 + GUTTER * 2, foul + 0.1, foul - 0.1, LEVEL + 0.012, line)
    // seven arrows, for whoever aims at those and not at the pins
    for (let i = -3; i <= 3; i++) { const [u, z] = [x + i * 0.44, foul - 15.5 + Math.abs(i) * 0.9]; k.s.triangles([[u - 0.11, LEVEL + 0.014, z + 0.45], [u + 0.11, LEVEL + 0.014, z + 0.45], [u, LEVEL + 0.014, z - 0.25]], line) }
    for (const i of [-2, -1, 1, 2]) for (const z of [foul + 6, foul + 11]) flat(x + i * 0.44, 0.13, z + 0.07, z - 0.07, LEVEL + 0.012, line)
  }
  // between the lanes, and beside the outer ones
  const reach = HALF + GUTTER
  const strips: [number, number][] = [[-W, lanes[0] - reach], ...lanes.slice(1).map((x, i): [number, number] => [lanes[i] + reach, x - reach]), [lanes.at(-1)! + reach, W]]
  for (const [a, b] of strips) if (b - a > 0.05) {
    flat((a + b) / 2, b - a, foul, end, LEVEL + 0.1, trim)
    for (const x of [a, b]) k.quad([x, FLOOR, foul], [x, FLOOR, end], [x, LEVEL + 0.1, end], [x, LEVEL + 0.1, foul], trim)
    k.quad([a, LEVEL, foul], [b, LEVEL, foul], [b, LEVEL + 0.1, foul], [a, LEVEL + 0.1, foul], trim)
    if (b - a < 2) flat((a + b) / 2, 0.14, foul - 3, head + 3, LEVEL + 0.11, neon('#ff9fc8'))
  }
  // boards beside the pins, from which they come back, and what is behind them
  const [low, H] = [LEVEL + 3, s.high]
  for (const [a, b] of strips) if (b - a > 0.05) k.box((a + b) / 2, (head + 1.6 + end) / 2, b - a, head + 1.6 - end, LEVEL, low, grey)
  k.quad([-W, FLOOR, end - 1.6], [W, FLOOR, end - 1.6], [W, low + 0.4, end - 1.6], [-W, low + 0.4, end - 1.6], p('#5f8fb0'))
  flat(0, W * 2, end, end - 1.6, FLOOR + 0.02, black)
  // the front of the machines, with what goes on in there painted on it
  const face = head + 1.6
  k.quad([-W, low, face], [W, low, face], [W, H, face], [-W, H, face], trim)
  k.s.line([-W, low, face], [W, low, face])
  k.box(0, face + 0.06, W * 2, 0.1, low, low + 0.16, neon('#ffe9b8'))
  // one ball for every lane, on its way somewhere
  const r = Math.min((H - low) * 0.3, 1.7)
  lanes.forEach((x, i) => {
    const [y, tilt] = [low + (H - low) * 0.5, i * 1.7]
    const disc = (u: number, v: number, r: number, out: number, color: T.Color, inked = false) => {
      const round = Array.from({ length: 19 }, (_, j): [number, number, number] => { const a = (j / 18) * Math.PI * 2; return [x + u + Math.cos(a) * r, y + v + Math.sin(a) * r, face + out] })
      k.s.triangles(round.slice(1).flatMap((q, j) => [[x + u, y + v, face + out] as [number, number, number], round[j], q]), color)
      if (inked) k.s.line(...round)
    }
    disc(0, 0, r, 0.03, p(BALLS[i % BALLS.length]), true)
    for (const [a, far] of [[0.3, 0.5], [0.95, 0.5], [0.62, 0.12]]) disc(Math.cos(a + tilt) * far * r, Math.sin(a + tilt) * far * r, r * 0.13, 0.05, black)
    for (const [j, w] of [1.1, 0.75, 0.45].entries()) k.box(x - r - 0.25 - w / 2, face + 0.03, w, 0.04, y + (1 - j) * r * 0.5 - 0.06, y + (1 - j) * r * 0.5 + 0.06, p('#fbf6ea'))
    // what holds up its screen
    const z = foul - SCREEN
    k.box(x, z - 0.12, 5.6, 0.16, H - 3.55, H - 0.35, black)
    for (const e of [-1, 1]) k.box(x + e * 1.8, z - 0.12, 0.1, 0.1, H - 0.36, H, grey)
  })
  // where the balls come back
  const roll = dice(Math.round(s.w * 31))
  for (const [x, z] of hall.racks) {
    k.box(x, z, 1.5, 5.4, LEVEL, LEVEL + 1.9, trim, true)
    k.box(x, z, 1.7, 5.6, LEVEL + 1.9, LEVEL + 2.1, black)
    for (const e of [-1, 1]) for (let i = 0; i < 6; i++) {
      if (roll() < 0.25) continue
      k.s.add(new T.IcosahedronGeometry(BALL, 2).translate(x + e * 0.38, LEVEL + 2.1 + BALL * 0.9, z - 2.1 + i * 0.84), p(BALLS[Math.floor(roll() * BALLS.length)]), 60)
    }
  }
  // shoes, in pairs, and in sizes nobody has
  const till = hall.all[0]
  const [z, high] = [till.z - 5, Math.min(7, H - 1.5)]
  if (z > run + 1) {
    k.box(till.x, z, till.w, 1.2, FLOOR, FLOOR + high, p('#b07a48'), true)
    const [nx, ny] = [Math.floor(till.w / 1.1), Math.floor((high - 0.4) / 0.9)]
    for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) {
      const [x, y] = [till.x + ((i + 0.5) / nx - 0.5) * (till.w - 0.4), FLOOR + 0.3 + j * 0.9]
      k.box(x, z + 0.62, till.w / nx - 0.16, 0.06, y, y + 0.72, black)
      if (roll() < 0.2) continue
      const [a, b] = [p(BALLS[Math.floor(roll() * 5)]), p(BALLS[Math.floor(roll() * 5)])]
      for (const e of [-1, 1]) { k.box(x + e * 0.2, z + 0.75, 0.26, 0.3, y + 0.05, y + 0.24, e > 0 ? a : b); k.box(x + e * 0.2, z + 0.68, 0.26, 0.16, y + 0.2, y + 0.4, e > 0 ? b : a) }
    }
  }
}

// ---------- pins and bars, all of them in one ----------
type Shape = { p: Float32Array; n: Float32Array; c: Float32Array; e: Float32Array }
function shapeOf(draw: (k: Clay) => void): { shape: Shape; paint: [T.Material, T.Material] } {
  const g = lump(draw, false)
  let [mesh, ink]: [T.Mesh | null, T.LineSegments | null] = [null, null]
  g.traverse((o) => { if (o instanceof T.Mesh) mesh = o; else if (o instanceof T.LineSegments) ink = o })
  const of = (o: T.Mesh | T.LineSegments, name: string) => Float32Array.from(o.geometry.getAttribute(name).array)
  const [m, l] = [mesh as unknown as T.Mesh, ink as unknown as T.LineSegments]
  const out = { shape: { p: of(m, 'position'), n: of(m, 'normal'), c: of(m, 'color'), e: of(l, 'position') }, paint: [m.material as T.Material, l.material as T.Material] as [T.Material, T.Material] }
  scrapped(g)
  return out
}
/** Many of a few shapes that move by themselves, drawn at once. Only those that moved are sent to the graphics card again. */
function castOf(all: Shape[], [faces, lines]: [T.Material, T.Material]) {
  const long = (f: (s: Shape) => Float32Array) => all.reduce((n, s) => n + f(s).length, 0)
  const at: { p: number; e: number }[] = []
  let [p, e] = [0, 0]
  for (const s of all) { at.push({ p, e }); p += s.p.length; e += s.e.length }
  const attribute = (size: number) => new T.BufferAttribute(new Float32Array(size), 3).setUsage(T.DynamicDrawUsage)
  const [points, normals, edges] = [attribute(long((s) => s.p)), attribute(long((s) => s.n)), attribute(long((s) => s.e))]
  const colors = new T.BufferAttribute(new Float32Array(long((s) => s.c)), 3)
  all.forEach((s, i) => (colors.array as Float32Array).set(s.c, at[i].p))
  const mesh = new T.Mesh(new T.BufferGeometry().setAttribute('position', points).setAttribute('normal', normals).setAttribute('color', colors), faces)
  const ink = new T.LineSegments(new T.BufferGeometry().setAttribute('position', edges), lines)
  mesh.receiveShadow = true
  mesh.frustumCulled = ink.frustumCulled = false
  mesh.raycast = ink.raycast = () => {}
  const move = (from: Float32Array, to: T.BufferAttribute, start: number, m: T.Matrix4, turn: boolean) => {
    const [q, a] = [m.elements, to.array as Float32Array]
    for (let i = 0; i < from.length; i += 3) {
      const [x, y, z] = [from[i], from[i + 1], from[i + 2]]
      for (let j = 0; j < 3; j++) a[start + i + j] = q[j] * x + q[4 + j] * y + q[8 + j] * z + (turn ? 0 : q[12 + j])
    }
    to.addUpdateRange(start, from.length)
    to.needsUpdate = true
  }
  return {
    root: new T.Group().add(mesh, ink),
    set(i: number, m: T.Matrix4) { move(all[i].p, points, at[i].p, m, false); move(all[i].n, normals, at[i].p, m, true); move(all[i].e, edges, at[i].e, m, false) },
    dispose() { mesh.geometry.dispose(); ink.geometry.dispose() },
  }
}
const [RIM, SIDES] = [[[0.001, 0], [0.085, 0], [0.165, 0.19], [BELLY, 0.375], [0.165, 0.55], [0.085, 0.77], [0.077, 0.82], [0.079, 0.87], [0.087, 0.92], [0.106, 1.07], [0.075, 1.2], [0.001, TALL]] as const, 9]
function pinShape(k: Clay) {
  const whole = new T.LatheGeometry(RIM.map(([x, y]) => new T.Vector2(x, y)), SIDES)
  const index = Array.from(whole.index!.array)
  // a red ring around its neck, and another one
  const red = (j: number) => j === 5 || j === 7
  for (const [is, color] of [[false, '#fbf6ea'], [true, '#d8402f']] as const) {
    const own: number[] = []
    for (let i = 0; i < index.length; i += 3) { const tri = index.slice(i, i + 3); if (red(Math.min(...tri.map((v) => v % RIM.length))) === is) own.push(...tri) }
    k.add(whole.clone().setIndex(own), c(color))
  }
  whole.dispose()
  for (const j of [1, 5, 6, 7, 8]) k.ink(Array.from({ length: SIDES + 1 }, (_, i) => { const a = (i / SIDES) * Math.PI * 2; return [Math.cos(a) * (RIM[j][0] + 0.002), RIM[j][1], Math.sin(a) * (RIM[j][0] + 0.002)] }))
}
const WIDE = HALF * 2 + GUTTER * 2 - 0.3
const barShape = (k: Clay) => {
  k.add(new T.BoxGeometry(WIDE, 0.7, 0.14), c('#3a4152')).add(new T.BoxGeometry(WIDE, 0.12, 0.17).translate(0, 0.18, 0), c('#ffd23f'))
  for (const e of [-1, 1]) k.add(new T.BoxGeometry(0.1, 2.6, 0.1).translate(e * (WIDE / 2 - 0.1), 1.6, 0), c('#8f98a3'))
  k.ink([[-WIDE / 2, 0.35, 0.09], [WIDE / 2, 0.35, 0.09]], [[-WIDE / 2, -0.35, 0.09], [WIDE / 2, -0.35, 0.09]])
}
const ballShape = (color: string) => lump((k) => {
  k.add(new T.IcosahedronGeometry(BALL, 3), c(color))
  for (const [a, b] of [[-0.2, 0.25], [0.12, 0.3], [0, -0.05]]) k.add(new T.CylinderGeometry(0.048, 0.048, 0.02, 10).rotateX(Math.PI / 2).translate(0, 0, BALL + 0.001).applyQuaternion(new T.Quaternion().setFromEuler(new T.Euler(-b - 0.9, a, 0))), c('#1d1526'))
}, false)

// ---------- what the machine does after a ball ----------
/** Seconds: the bar comes down and the pins that stand go up, it sweeps, it comes back, and pins are set down. */
const [DOWN, SWEEP, BACK, SET] = [0.55, 1.3, 1.75, 2.5]
const ease = (k: number) => { k = Math.max(0, Math.min(1, k)); return k * k * (3 - 2 * k) }
type Lane = { n: number; x: number; a: Alley; /** What the machine is at, since when, and whether those that stand stay. */ at: 'still' | 'rolls' | 'works'; t: number; keep: boolean; ball: T.Group; left: number; /** What is done once it has been counted. */ then: ((fell: number) => boolean) | null; screen: Screen | null; drawn: boolean; heard: number }

/** Somebody else who plays here, as the line tells it: see here.ts. */
export type Bowler = { id: string; name: string; bowls: Bowls; person: Person }
const bitsOf = (all: readonly number[]) => all.reduce((n, i) => n | (1 << i), 0)
const pinsOf = (bits: number) => SPOTS.map((_, i) => i).filter((i) => bits & (1 << i))

// ---------- hands ----------
/** Where a ball is held, in front of one's eyes and in the feet of whoever is seen: carried, at the end of a swing, and as it is let go. */
const [CARRY, SWUNG, OFF] = [new T.Vector3(0.03, -0.46, -0.95), new T.Vector3(0.4, -0.5, -0.66), new T.Vector3(0.2, -0.66, -1.15)]
const [THEIRS, BEHIND, AHEAD] = [new T.Vector3(0.1, 3, -1.1), new T.Vector3(0.85, 2, 1.1), new T.Vector3(0.62, 1.15, -1.5)]
/** From the end of the swing to where it is let go, and how long the hand stays up after that. */
const [THROW, AFTER] = [0.26, 0.75]
export type Eye = { x: number; y: number; z: number; yaw: number; pitch: number }
const NAMES = ['MOIRA', 'HANK', 'DEB', 'OTIS', 'JUNE', 'WALT']
type Guest = { person: Person; name: string; good: number; lane: Lane; rolls: number[]; at: 'waits' | 'goes' | 'swings' | 'looks' | 'returns'; t: number; plan: ReturnType<typeof regular> | null; ball: T.Group; glad: number; x: number; z: number; seed: number }

export function startAlley({ hall, s, live, sound, id, paper }: { hall: Hall; s: Store; live: T.Group; sound: Sound; id: number; paper: string }) {
  const { foul, long } = hall
  const calm = matchMedia('(prefers-reduced-motion: reduce)')
  const [pin, bar] = [shapeOf(pinShape), shapeOf(barShape)]
  const cast = castOf(hall.lanes.flatMap(() => [...Array.from({ length: PINS }, () => pin.shape), bar.shape]), pin.paint)
  live.add(cast.root)
  const lanes = hall.lanes.map((x, n): Lane => {
    const ball = ballShape(BALLS[(n + id) % BALLS.length])
    ball.visible = false
    live.add(ball)
    return { n, x, a: alley(long), at: 'still', t: 0, keep: false, ball, left: PINS, then: null, screen: null, drawn: false, heard: 0 }
  })
  const screens = lanes.map((l) => { const o = screenOf(`LANE ${l.n + 1}`); o.mesh.position.set(l.x, s.high - 1.95, foul - SCREEN); live.add(o.mesh); return o })
  lanes.forEach((l, i) => (l.screen = screens[i]))
  // where it goes, on the boards, as far as anybody knows
  const dots = Array.from({ length: 13 }, () => { const o = new T.Mesh(new T.CircleGeometry(0.075, 12).rotateX(-Math.PI / 2), glow('#ffffff', 0.85)); o.visible = false; o.frustumCulled = false; live.add(o); return o })
  const shade = glow('#1d1526', 0.3)
  const under = lanes.map(() => { const o = new T.Mesh(new T.CircleGeometry(BALL * 0.9, 16).rotateX(-Math.PI / 2), shade); o.visible = false; live.add(o); return o })

  const [m, q, e, v, w, up] = [new T.Matrix4(), new T.Quaternion(), new T.Euler(0, 0, 0, 'YXZ'), new T.Vector3(), new T.Vector3(), new T.Vector3(1, 1, 1)]
  const NONE = new T.Matrix4().makeScale(0, 0, 0)
  /** Puts the pins and the bar of a lane to where they are. */
  function pose(l: Lane) {
    const first = l.n * (PINS + 1)
    const [t, works] = [l.t, l.at === 'works']
    const raised = !works ? 0 : t < DOWN ? ease(t / DOWN) : t < BACK ? 1 : 1 - ease((t - BACK) / (SET - BACK))
    const swept_ = !works ? 0 : t < DOWN ? 0 : t < SWEEP ? ease((t - DOWN) / (SWEEP - DOWN)) : 1 - ease((t - SWEEP) / (BACK - SWEEP))
    const low = !works ? 0 : t < DOWN ? ease(t / (DOWN * 0.7)) : t < BACK ? 1 : 1 - ease((t - BACK) / 0.4)
    const barAt = -1.15 + swept_ * (EDGE + 1.4)
    for (let i = 0; i < PINS; i++) cast.set(first + i, NONE)
    for (const o of l.a.pins) {
      if (o.gone) continue
      const lean = leans(o)
      let [x, y, z] = [o.x, LEVEL + Math.sin(lean) * BELLY * 0.85, o.y]
      if (works && lean < 0.17) { if (raised) y += raised * 3.2 }
      else if (works && t < SWEEP && z - long < barAt + 0.2) z = long + barAt + 0.2
      const past = z - long - EDGE
      if (past > 0) y -= Math.min(2.5, past * 2.2)
      if (lean > 1e-4) q.setFromAxisAngle(v.set(-o.ty / lean, 0, -o.tx / lean), lean); else q.identity()
      cast.set(first + o.n, m.compose(w.set(l.x + x, y, foul - z), q, up))
    }
    cast.set(first + PINS, m.compose(w.set(l.x, LEVEL + 0.45 + (1 - low) * 3, foul - long - barAt), q.identity(), up))
  }
  lanes.forEach(pose)

  const isSplit = (all: number[]) => all.length > 1 && all.length < 5 && !all.includes(0) && Math.max(...all.map((n) => SPOTS[n][0])) - Math.min(...all.map((n) => SPOTS[n][0])) >= 1.5 && !all.some((n) => all.some((k) => k !== n && Math.abs(SPOTS[k][0] - SPOTS[n][0]) < 0.6))
  /** What the screen makes of a ball. */
  function actOf(rolls: number[], fell: number, left: number[]): Act {
    if (totalOf(rolls) !== null) return 'over'
    if (!left.length) {
      const before = nextOf(rolls.slice(0, -1))!
      if (before.pins < PINS) return 'spare'
      return rolls.slice(-3).length === 3 && rolls.slice(-3).every((n) => n === PINS) ? 'turkey' : 'strike'
    }
    return fell === 0 ? 'gutter' : isSplit(left) ? 'split' : 'few'
  }
  function roll(l: Lane, how: Parameters<typeof send>[1], then: Lane['then']) {
    send(l.a, how)
    Object.assign(l, { at: 'rolls', t: 0, then, left: standing(l.a).length, heard: 0 })
  }
  const fresh = (l: Lane) => { l.a = alley(long); l.at = 'still'; l.ball.visible = false; pose(l) }
  function runs(l: Lane, seconds: number, near: number) {
    l.screen!.tick(seconds)
    if (l.at === 'still') return
    l.t += seconds
    if (l.at === 'rolls') {
      const was = l.a.ball?.gutter
      let knock = 0
      for (let i = Math.min(48, Math.round(seconds / TICK)); i > 0; i--) { step(l.a); knock = Math.max(knock, l.a.knock) }
      if (knock > 0.04 && l.t - l.heard > 0.045) { l.heard = l.t; sound.golf('wall', Math.min(1, knock * 1.3) * near); if (knock > 0.35) sound.tock(knock * near); if (l === game?.lane) rumble(knock) }
      if (!was && l.a.ball?.gutter) sound.thump(0.5 * near)
      const b = l.a.ball!
      l.ball.visible = !b.gone
      const low = b.gutter ? FLOOR + 0.02 : LEVEL
      const past = Math.max(0, b.y - long - EDGE)
      l.ball.position.set(l.x + b.x, low + BALL - past * 1.5, foul - b.y)
      l.ball.quaternion.setFromEuler(e.set(-b.rolled % (Math.PI * 2), 0, 0))
      if (l.a.since >= 0 || b.y > long - 3) pose(l)
      if (!settled(l.a)) return
      const left = standing(l.a)
      const keep = l.then?.(l.left - left.length) ?? false
      Object.assign(l, { at: 'works', t: 0, keep, drawn: false })
      sound.clang(0.8 * near)
      return
    }
    // the pins that stand are put back on their spots while nobody can see it
    if (!l.drawn && l.t > SWEEP) { l.drawn = true; if (l.keep) swept(l.a); else l.a = alley(long) }
    if (l.t >= SET) { l.at = 'still'; sound.golf('club', 0.25 * near) }
    pose(l)
  }

  // ---------- who is here on Thursdays ----------
  const taken = hall.lanes.length > 5 ? [0, hall.lanes.length - 1] : hall.lanes.length > 2 ? [0] : []
  const guests = taken.map((n, i): Guest => {
    const seed = (id % 9973) + i * 77
    const person = buildPerson(paper, ((seed % 89) + 1) / 91, undefined, { does: (['hips', 'sip'] as const)[i] })
    const ball = ballShape(BALLS[(n + id) % BALLS.length])
    live.add(person.root, ball)
    const g: Guest = { person, name: NAMES[(seed + i) % NAMES.length], good: 0.45 + ((seed * 7) % 50) / 100, lane: lanes[n], rolls: [], at: 'waits', t: 1 + i * 4, plan: null, ball, glad: 0, x: hall.lanes[n] + 0.4, z: foul + 10, seed }
    screens[n].dispose()
    const own = screenOf(g.name)
    own.mesh.position.set(lanes[n].x, s.high - 1.95, foul - SCREEN)
    live.add(own.mesh)
    lanes[n].screen = screens[n] = own
    // they have been at it for a while
    const dull = dice(seed)
    for (let k = 0; k < 5; k++) { const find = nextOf(g.rolls)!; g.rolls.push(Math.floor(dull() * (find.pins + 1))) }
    if (nextOf(g.rolls)!.pins < PINS) g.rolls.push(0)
    own.show('few', g.rolls)
    return g
  })
  /** Has somebody hold a ball, as seen from outside. k: how far back it is swung. t: seconds since it was let go of, or since they began to. under: where their feet are drawn. */
  function held(who: Person, ball: T.Object3D | null, back: number, t: number | null, under: T.Vector3) {
    const p = v.copy(THEIRS).lerp(BEHIND, t === null ? ease(back) : 1)
    if (t !== null) p.lerp(AHEAD, ease(t / THROW)), p.setY(p.y - Math.sin(Math.min(1, t / THROW) * Math.PI) * 0.7)
    if (t !== null && t > THROW) p.lerp(w.set(0.4, 4.6, -1.2), ease((t - THROW) / 0.35))
    const fist = w.copy(p)
    fist.y -= 0.3
    who.hand(1, fist, q.identity())
    if (t === null && back < 0.1) who.hand(0, new T.Vector3(p.x - 0.4, p.y - 0.05, p.z), q)
    else who.hand(0, null)
    if (!ball) return
    who.root.updateWorldMatrix(true, false)
    ball.position.copy(p).multiplyScalar(who.root.scale.x).applyQuaternion(who.root.quaternion).add(under)
    ball.quaternion.copy(who.root.quaternion)
  }
  function plays(g: Guest, seconds: number, ground: number) {
    g.t -= seconds
    const { person, lane } = g
    const line = foul + 0.9
    let [pace, face] = [0, 0]
    const go = (x: number, z: number) => {
      const [dx, dz] = [x - g.x, z - g.z]
      const far = Math.hypot(dx, dz)
      if (far < 0.06) return true
      const d = Math.min(far, 4.2 * seconds)
      g.x += (dx / far) * d; g.z += (dz / far) * d
      pace = 4.2
      face = Math.atan2(-dx, -dz)
      return false
    }
    let [back, since]: [number, number | null] = [0, null]
    if (g.at === 'waits') { face = 0; if (g.t < 0 && lane.at === 'still') { g.at = 'goes'; g.plan = regular(lane.a, g.good, g.seed + g.rolls.length * 13 + Math.floor(g.x * 99)) } }
    else if (g.at === 'goes') { if (go(lane.x + g.plan!.x - 0.62, line)) g.at = 'swings', (g.t = 0) }
    else if (g.at === 'swings') {
      const t = -g.t
      back = Math.min(1, t / 0.6)
      if (t > 0.6) since = t - 0.6
      if (since !== null && since >= THROW && lane.at === 'still') {
        sound.thump(0.35)
        roll(lane, g.plan!, (fell) => {
          g.rolls = [...g.rolls, fell]
          const left = standing(lane.a)
          lane.screen!.show(actOf(g.rolls, fell, left), g.rolls)
          g.glad = left.length ? 0 : 2.2
          const next = nextOf(g.rolls)
          return !!next && next.ball > 0 && next.pins < PINS
        })
        g.at = 'looks'
        g.t = AFTER
      }
    } else if (g.at === 'looks') {
      if (g.t > 0) since = THROW + AFTER - g.t
      if (lane.at === 'works' && (g.glad = Math.max(0, g.glad - seconds)) === 0) g.at = 'returns'
    } else if (go(lane.x + 0.4, foul + 10)) { g.at = 'waits'; g.t = 2.5 + ((g.seed * (g.rolls.length + 3)) % 40) / 10; if (totalOf(g.rolls) !== null) g.rolls = [] , (g.t += 6) }
    const r = person.root
    r.position.set(g.x, (g.z < hall.run ? LEVEL : FLOOR) - ground, g.z)
    r.rotation.y += Math.atan2(Math.sin(face - r.rotation.y), Math.cos(face - r.rotation.y)) * Math.min(1, seconds * 9)
    person.stride(seconds, pace, true)
    const has = g.at === 'goes' || (g.at === 'swings')
    g.ball.visible = has
    if (has || since !== null) held(person, has ? g.ball : null, back, since, w.clone().set(g.x, LEVEL, g.z))
    else person.hand(0, null), person.hand(1, null)
    if (g.at === 'looks' && g.glad && g.t < 0) person.wave(seconds)
  }

  // ---------- whoever has just come in ----------
  let game: { lane: Lane; rolls: number[]; /** The one that is on its way, and what stood there before: for the others. */ out?: { rolls: number[]; up: number; sent: [number, number, number, number] } } | null = null
  /** The ball of whoever plays: at the rack, in both hands, swung back since, on its way out of the hand. */
  let mine: 'rack' | 'hands' | 'back' | 'goes' = 'rack'
  let [since, power, spin, left, ends, age, stood, late]: [number, number, number, number, number, number, number, number] = [0, 0, 0, 0, 0, 0, 0, 0]
  let own: { of: string; ball: T.Group; hand: T.Group; other: T.Group } | null = null
  let by: Person | null = null
  let [my, off, aim]: [number, number, number] = [0, 0, 0]
  /** On its way from a hand to the line: from where, and for how long. */
  let flies: { from: T.Vector3; t: number; long: number; how: Parameters<typeof send>[1] } | null = null
  const drop = () => { if (own) for (const o of [own.ball, own.hand, own.other]) scrapped(o); own = null; by?.hand(0, null); by?.hand(1, null); by = null }
  const letGo = () => { mine = 'rack'; setHud({ cut: null }); drop(); for (const d of dots) d.visible = false }
  const free = (l: Lane) => !guests.some((g) => g.lane === l) && !theirs.has(l)

  // ---------- others who play here ----------
  /** key: the ball of theirs that was thrown here last. since: seconds after they let go of it. */
  const theirs = new Map<Lane, { id: string; ball: T.Group; key: string; since: number; back: number; shown: string; who: Person | null }>()
  function sign(l: Lane, name: string) {
    l.screen!.dispose()
    l.screen = screens[l.n] = screenOf(name)
    l.screen.mesh.position.set(l.x, s.high - 1.95, foul - SCREEN)
    live.add(l.screen.mesh)
  }
  function follow(all: Bowler[], seconds: number, lift: (x: number, z: number) => number) {
    const here = all.filter((b) => b.bowls.at === shopNumber(id))
    for (const [l, o] of theirs) if (l === game?.lane || !here.some((b) => b.id === o.id && b.bowls.lane === l.n)) {
      scrapped(o.ball)
      theirs.delete(l)
      if (l !== game?.lane) sign(l, `LANE ${l.n + 1}`), fresh(l)
    }
    for (const { id: by_, name, bowls, person } of here) {
      const l = lanes[bowls.lane]
      if (!l || l === game?.lane || guests.some((g) => g.lane === l)) continue
      let o = theirs.get(l)
      if (o && o.id !== by_) continue
      if (!o) {
        const ball = ballShape(BALLS[(l.n + id) % BALLS.length])
        theirs.set(l, (o = { id: by_, ball, key: '', since: 9, back: 0, shown: '', who: null }))
        sign(l, (name || 'Somebody').toUpperCase().slice(0, 14))
        l.screen!.show('ready', [])
      }
      o.since += seconds
      const key = bowls.sent ? `${bowls.rolls.length} ${bowls.sent}` : ''
      if (l.at === 'still') {
        // whoever has just come in, or missed one, begins with what stands there now
        if (key !== o.key || !key) if (bitsOf(standing(l.a)) !== bowls.up) { l.a = alley(long, pinsOf(bowls.up)); pose(l) }
        if (key && key !== o.key) {
          const [x, turn, power, spin] = bowls.sent!
          const before = bowls.rolls
          Object.assign(o, { key, since: THROW })
          roll(l, { x, turn, power, spin }, (fell) => {
            const rolls = [...before, fell]
            o.shown = `${rolls}`
            l.screen!.show(actOf(rolls, fell, standing(l.a)), rolls)
            const next = nextOf(rolls)
            return !!next && next.ball > 0 && next.pins < PINS
          })
        } else if (!key) {
          o.key = ''
          if (`${bowls.rolls}` !== o.shown) o.shown = `${bowls.rolls}`, l.screen!.show(bowls.rolls.length ? 'few' : 'ready', bowls.rolls)
        }
      }
      o.back = bowls.ball === 'back' ? Math.min(1, o.back + seconds / 0.5) : 0
      const swings_ = o.since < THROW + AFTER
      o.ball.visible = !!bowls.ball && person.root.visible
      if (o.ball.visible && live.parent && o.ball.parent !== live.parent) live.parent.add(o.ball)
      const p = person.root.position
      if (bowls.ball || swings_) held(person, bowls.ball ? o.ball : null, o.back, bowls.ball ? null : o.since, new T.Vector3(p.x, p.y + lift(p.x, p.z), p.z)), (o.who = person)
      else if (o.who) { o.who.hand(0, null); o.who.hand(1, null); o.who = null }
    }
  }
  const nearest = () => lanes.filter(free).sort((a, b) => Math.abs(a.x - my) - Math.abs(b.x - my))[0]
  const onApproach = () => off < hall.run + 0.5 && off > foul - 1
  const atRack = () => hall.racks.some(([x, z]) => Math.abs(x - my) < 3.6 && Math.abs(z - off) < 5)
  /** In front of the own lane, and looking down it. */
  const ready = () => !!game && onApproach() && Math.abs(my - game.lane.x) < HALF + 1.1 && Math.abs(aim) < 0.6
  const wild = (k: number) => (Math.random() + Math.random() - 1) * k
  /** How it would leave the hand right now. */
  const planned = () => { const turn = Math.max(-0.3, Math.min(0.3, aim)); return { x: my + 0.2 - game!.lane.x + Math.tan(turn) * Math.max(0, off - foul), turn, power, spin } }
  function starts(): boolean {
    if (!ready() || game!.lane.at !== 'still') return false
    ;[mine, since, spin, power] = ['back', 0, 0, 0]
    return true
  }
  function lets() {
    if (mine !== 'back') return false
    ;[mine, power, since] = ['goes', powerOf(since), 0]
    setHud({ cut: null })
    return true
  }
  function counted(fell: number): boolean {
    const g = game!
    g.rolls = [...g.rolls, fell]
    const up = standing(g.lane.a)
    const act = actOf(g.rolls, fell, up)
    g.lane.screen!.show(act, g.rolls)
    late = PLAYS
    const total = totalOf(g.rolls)
    if (act === 'strike' || act === 'turkey') sound.chime(act === 'turkey')
    else if (act === 'spare') sound.chime(false)
    if (total !== null) {
      const cash = story().cash
      deed({ do: 'bowl', rolls: g.rolls })
      const paid = story().cash - cash
      feat('bowling', total, true)
      note(paid ? `${total}. The house pays $${paid} for that` : story().bowled.done.length >= PAID ? `${total}. The house has paid you ${PAID} times today. This one was for the honor` : `${total}. That pays nothing, and the shoes stay here`, 'bowling')
      sound.chime(true)
      ends = 9
      return false
    }
    const next = nextOf(g.rolls)!
    note(act === 'turkey' ? 'Three strikes in a row. Something is wrong with the pins' : act === 'strike' ? 'Strike' : act === 'spare' ? 'Spare' : !fell ? 'Nothing. It was close to something, somewhere' : next.pins < PINS ? `${fell}. ${up.length === 1 ? 'One stands' : `${up.length} stand`}` : `${fell}`, 'bowling')
    return next.pins < PINS
  }
  function quits(why?: string) {
    if (!game) return
    letGo()
    sign(game.lane, `LANE ${game.lane.n + 1}`)
    game = null
    if (why) note(why, 'bowling')
  }

  return {
    /** Whether one has a ball in one's hands. */
    full: () => mine !== 'rack',
    /** Somebody swings, so walking to the side turns the ball instead. right: from -1 to 1. */
    swings(right: number): boolean {
      if (mine !== 'back' && mine !== 'goes') return false
      left = right
      return true
    },
    /** What the view is narrowed by while a ball is on its way, to see who falls. */
    zoom(): number {
      const l = game?.lane
      if (!l || l.at === 'still' || calm.matches || Math.abs(aim) > 0.35 || mine === 'hands') return 1
      // and until the bar has swept away whatever fell
      if (l.at === 'works') return l.t < SWEEP ? 0.4 : 1
      return 1 - 0.6 * ease((l.a.ball!.y / long - 0.12) / 0.5)
    },
    hint(): { say: string; hint: string } | null {
      if (mine === 'back') return { say: `Frame ${nextOf(game!.rolls)!.frame + 1}`, hint: 'Left and right give it a curl. Let go to throw, or E' }
      if (mine === 'goes') return null
      if (mine === 'hands') return ready() ? { say: `Lane ${game!.lane.n + 1}, frame ${nextOf(game!.rolls)!.frame + 1}`, hint: game!.lane.at === 'still' ? 'Look where it goes, and hold to swing. Or E. Q puts it back' : 'The machine is busy' } : onApproach() ? { say: 'Somebody else’s pins', hint: `Yours is lane ${game!.lane.n + 1}. Q puts the ball back` } : null
      if (game && !ends && onApproach()) return game.lane.at === 'still' && !flies ? { say: 'Your ball is back', hint: 'E to take it' } : null
      if (!game && atRack()) return { say: `Lane ${nearest().n + 1} is free`, hint: `E to bowl, $${GAME} for ten frames` }
      return null
    },
    key(code: string): boolean {
      if (code === 'KeyQ' && mine !== 'rack') return mine === 'goes' || letGo(), sound.thump(0.3), true
      if (code !== 'KeyE') return false
      if (mine === 'back') return lets()
      if (mine === 'goes') return true
      if (mine === 'hands') return starts() || onApproach()
      if (game) {
        if (ends || !onApproach() || game.lane.at !== 'still' || flies) return false
      } else {
        if (!atRack()) return false
        const l = nearest()
        if (l.at !== 'still') return true
        if (!pay(GAME)) return note(`A game is $${GAME}. The shoes are included`, 'bowling'), true
        sound.coin()
        note(`Lane ${l.n + 1}  -$${GAME}`, 'coin')
        fresh(l)
        game = { lane: l, rolls: [] }
        l.screen!.dispose()
        l.screen = screens[l.n] = screenOf('YOU')
        // larger than the others, in front of them, since it is one's own
        const size = Math.max(1, Math.min(1.6, (s.high - 7) / 3))
        l.screen.mesh.scale.setScalar(size)
        l.screen.mesh.position.set(l.x, s.high - 0.45 - 1.5 * size, foul - SCREEN + 0.3)
        l.screen.show('ready', [])
        live.add(l.screen.mesh)
      }
      ;[mine, age] = ['hands', 0]
      sound.thump(0.25)
      return true
    },
    /** The button is let go of. key: it is one on the keyboard, and only counts if it was held. */
    lets: (key = false) => (!key || since > 0.3) && lets(),
    /** Everything that is there by itself. u, v: where one is, in the feet of the shop. ground: how much higher the land is there. */
    tick(seconds: number, { u, v: z, inside, ground }: { u: number; v: number; inside: boolean; ground: number }) {
      ;[my, off] = [u, z]
      stood = inside ? 0 : stood + seconds
      if (game && stood > 20) quits('Your lane went to somebody else')
      // nobody looks: they wait
      if (!inside && Math.hypot(u, Math.max(0, z)) > 60) return
      for (const l of lanes) {
        const near = inside ? 1 / (1 + Math.max(0, Math.hypot(l.x - u, foul - z) - 14) * 0.09) : 0
        runs(l, seconds, l === game?.lane ? 1 : near * 0.45)
        const o = under[l.n]
        o.visible = l.ball.visible
        o.position.set(l.ball.position.x, (l.a.ball?.gutter ? FLOOR : LEVEL) + 0.025, l.ball.position.z)
      }
      for (const g of guests) plays(g, seconds, ground)
      late = Math.max(0, late - seconds)
      if (ends && (ends = Math.max(0, ends - seconds)) === 0) quits()
    },
    /** One's own ball. at: the eyes, in the scene. turn: which way the shop looks, in degrees. scene, who: as for a glass, see holding.ts. */
    play(seconds: number, at: Eye, scene: T.Object3D, visible: boolean, who: Person | null, up: number, turn: number) {
      const yaw = at.yaw + (turn * Math.PI) / 180
      aim = Math.atan2(Math.sin(-yaw), Math.cos(yaw))
      if (flies) {
        const [f, l] = [flies, game?.lane]
        f.t += seconds
        if (!l) flies = null
        else {
          const k = Math.min(1, f.t / f.long)
          l.ball.visible = true
          l.ball.position.lerpVectors(f.from, v.set(l.x + f.how.x, 0, foul), k)
          const fall = Math.min(1, f.t / 0.16)
          l.ball.position.y = LEVEL + BALL + (f.from.y - LEVEL - BALL) * (1 - fall * fall)
          if (k === 1) { sound.thump(0.3 + f.how.power * 0.4); game!.out = { rolls: game!.rolls, up: bitsOf(standing(l.a)), sent: [f.how.x, f.how.turn, f.how.power, f.how.spin] }; roll(l, f.how, counted); flies = null }
        }
      }
      if (mine === 'rack') return
      // the balls stay at the lanes. Without a keyboard that is also how one gets rid of it
      if (mine === 'hands' && off > Math.max(...hall.racks.map(([, z]) => z)) + 7) return letGo(), void sound.thump(0.3)
      if (!visible || !game) { if (mine !== 'goes') letGo(); return }
      age += seconds
      if (mine === 'back') {
        since += seconds
        power = powerOf(since)
        spin = Math.max(-1, Math.min(1, spin + left * seconds * 1.5))
        setHud({ cut: power })
      } else if (mine === 'goes') since += seconds
      const looks = me()?.looks ?? PLAIN
      const of = JSON.stringify([looks.skin, looks.top, looks.topColor])
      if (own?.of !== of) {
        drop()
        const [hand, other] = [cupping(looks, BALL), new T.Group().add(cupping(looks, BALL))]
        other.children[0].scale.x = -1
        own = { of, ball: ballShape(BALLS[(game.lane.n + id) % BALLS.length]), hand, other }
        scene.add(own.ball, hand, other)
      }
      const o = own!
      const t = mine === 'goes' ? since : null
      const swing = mine === 'back' ? Math.min(1, since / 0.4) * (0.45 + 0.55 * power) : mine === 'goes' ? 1 : 0
      // where it would go: the way it is really thrown, on a lane without pins
      const shows = mine !== 'goes' && ready() && game.lane.at === 'still'
      if (shows) {
        const a = alley(long, [])
        send(a, { ...planned(), power: mine === 'back' ? power : 0.5 })
        for (const [i, d] of dots.entries()) {
          const y = 2 + ((i + 1) * long * 0.62) / dots.length
          while (a.ball!.y < y) step(a)
          d.visible = !a.ball!.gutter
          d.position.set(game.lane.x + a.ball!.x, LEVEL + 0.03, foul - a.ball!.y)
        }
      } else for (const d of dots) d.visible = false
      q.setFromEuler(e.set(at.pitch, at.yaw, 0))
      if (who) {
        o.hand.visible = o.other.visible = false
        by = who
        o.ball.scale.setScalar(1)
        o.ball.visible = t === null || t < THROW
        held(who, o.ball, swing, t, new T.Vector3().copy(who.root.position).setY(who.root.position.y + up))
      } else {
        const near = Math.max(0.3, Math.min(1, innerWidth / innerHeight / 1.4))
        const p = new T.Vector3().copy(CARRY).lerp(SWUNG, ease(swing))
        const goes = t === null ? 0 : ease(t / THROW)
        p.lerp(OFF, goes)
        if (t !== null && t < THROW) p.y -= Math.sin((t / THROW) * Math.PI) * 0.22
        if (t !== null && t > THROW) p.lerp(w.set(0.26, -0.3, -0.95), ease((t - THROW) / 0.22)), (p.y -= ease((t - THROW - 0.25) / 0.4) * 0.8)
        p.x *= near
        p.y -= (1 - near) * 0.24 + (calm.matches ? 0 : (1 - ease(age / 0.3)) * 0.6)
        const spot = p.applyQuaternion(q).add(w.set(at.x, at.y, at.z))
        o.ball.visible = t === null || t < THROW
        o.hand.visible = true
        o.other.visible = swing < 0.98
        for (const h of [o.ball, o.hand, o.other]) { h.position.copy(spot); h.quaternion.copy(q); h.scale.setScalar(0.5) }
        // the hand goes under it, and the other one lets go
        o.hand.quaternion.multiply(new T.Quaternion().setFromEuler(new T.Euler(0, 0, -0.35 - ease(swing) * 0.75)))
        o.other.quaternion.multiply(new T.Quaternion().setFromEuler(new T.Euler(0, 0, 0.35)))
        o.other.position.add(w.set(-0.35, -0.8, 0.1).multiplyScalar(ease(swing * 1.4)).applyQuaternion(q))
        o.ball.rotateX(-1.1 * ease(swing) + goes * 1.4)
      }
      if (t !== null && t >= THROW && !flies && game.lane.at === 'still' && o.ball.parent) {
        const how = planned()
        // hard ones are harder to aim
        how.turn += wild(0.006 + Math.max(0, power - 0.72) * 0.07)
        how.x += wild(0.05)
        // the others get it with as many digits as this one is thrown with
        for (const k of ['x', 'turn', 'power', 'spin'] as const) how[k] = Math.round(how[k] * 1e5) / 1e5
        // in front of one's eyes everything is half as large, and half as far away
        const from = o.ball.position.clone()
        if (!who) from.sub(w.set(at.x, at.y, at.z)).multiplyScalar(2).add(w)
        live.worldToLocal(from)
        flies = { from, t: 0, long: Math.max(0.16, Math.max(0, off - foul) / (15 + 15 * power)), how }
        o.ball.removeFromParent()
      }
      if (t !== null && t > THROW + AFTER) letGo()
    },
    where: () => hall.racks,
    /** What the others are told about one's own game. */
    word(): Bowls | undefined {
      if (!game) return undefined
      if (game.out && game.lane.at === 'still') game.out = undefined
      const ball = mine === 'hands' ? 'held' : mine === 'back' || (mine === 'goes' && since < THROW) ? 'back' : undefined
      return { at: shopNumber(id), lane: game.lane.n, ...(game.out ?? { rolls: game.rolls, up: bitsOf(standing(game.lane.a)) }), ...(ball && { ball }) }
    },
    /** What the others play here. After their figures have taken their stride. */
    follow,
    dispose() {
      letGo()
      for (const o of theirs.values()) { scrapped(o.ball); o.who?.hand(0, null); o.who?.hand(1, null) }
      for (const l of lanes) { l.screen!.dispose(); scrapped(l.ball) }
      for (const g of guests) { g.person.dispose(); g.person.root.removeFromParent(); scrapped(g.ball) }
      for (const d of [...dots, ...under]) { d.geometry.dispose(); (d.material as T.Material).dispose(); d.removeFromParent() }
      cast.root.removeFromParent()
      cast.dispose()
    },
  }
}
export type AlleyRoom = ReturnType<typeof startAlley>
