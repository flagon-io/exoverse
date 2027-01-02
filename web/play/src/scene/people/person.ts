/** People, as if from a cartoon that runs late at night: grown-up, a bit crooked, and not impressed. What they are made of is cut once, and only colored for each of them. */
import * as T from 'three'
import { type Feeling, restingFace, temper } from '@/rules/people/faces'
import { isDress, type Looks, METALS, PLAIN, RESTING, someone, WIDE } from '@/rules/people/looks'
import { dice } from '@/rules/base/rough'
import { around, block, Clay, crudely, deep, egg, few as fewer, hem, type Egg, loft as lofted, plate as plated, type Ring, skinOf, slab, worm as wormed } from '@/engine/paint/clay'
import { buildFace, towards } from './face'
import type { Role } from './cast'
import { clothes, DOING, type Habit, HELD, type Pose } from './habits'
import { BAR, clench, holds, MIDDLE, SECOND, SLOPE, WRIST, wrap } from '@/scene/things/guns/clench'
import { type Corner, pen } from '@/engine/paint/solid'
import { gait, type Steps, type Stride, walker } from '@/scene/people/species/gait'

export type Person = { root: T.Group; /** The middle of the head and the space between the shoulders, for whatever is worn there: it moves along. */ head: T.Group; back: T.Group; /** What turns when they look somewhere, with the whole head on it. */ neck: T.Group; /** Closes its hand around something that is drawn as whatever is held: at the origin, with its front to -z. It hangs in the hand from then on, whatever the arm does. grip: by a handle under it, as a gun. two: with the other hand on a second one. bar: with the other hand over a bar that goes across. */ carry: (o: T.Object3D | null, how?: Grasp) => void; /** Aims what it carries, after a stride. pitch: up or down. kick: how much of a shot is still in the arm. */ hold: (pitch: number, kick?: number) => void; /** Holds what it carries with both hands on one shaft, after a stride. at: from between the shoulders. other: where the second hand is on it. long: it is the handle of something long, along its y, and each hand goes on where its arm ends. */ wield: (at: T.Vector3, turn: T.Quaternion, other: Corner, long?: boolean) => void; /** Puts a hand somewhere, closed around whatever is there, after a stride: in feet from between their own, with the front to -z. i: 0 is the left one. much: how far it has left what it was doing. at becomes where the middle of the hand really is, as an arm is only so long. No at: it opens again. */ hand: (i: 0 | 1, at: T.Vector3 | null, turn?: T.Quaternion, much?: number) => void; /** Holds something large between both open hands, after a stride: where each palm lies, the left one first, in feet from between their own, with the front to -z. under: from 0, flat against its sides with the thumbs up, to 1, below it. No at: they let go. */ bear: (at: readonly [T.Vector3, T.Vector3] | null, under?: number) => void; /** Goes down in the knees and bends over, after a stride and before the hands are put anywhere: from 0, standing, to 1, where they reach the floor. */ stoop: (much: number) => void; /** Moves the arms and legs for someone going this fast. */ stride: (seconds: number, speed: number, grounded: boolean) => void; /** Moves its mouth and its hands along with what it says. */ talk: (on: boolean) => void; /** Waves for a car. */ wave: (seconds: number) => void; /** Sits at a wheel or a handlebar. */ sit: () => void; /** Makes a face for a while, or from now on. */ feel: (what: Feeling, seconds?: number) => void; /** Keeps its eyes on something in the world, or on nothing in particular. */ look: (at: T.Vector3 | null) => void; /** Where it is in its step, and the same step for another figure of the same person, so that one can take the place of the other. */ beat: () => number[]; follow: (beat: number[]) => void; dispose: () => void }
/** How large a bowl fits over any head, in the measure of what hangs on `head`. */
export const BOWL = 1.5
/** How something is held: by the handle under it, with a second hand on a second handle, simply in the fist, or in an open hand. */
export type Grasp = 'grip' | 'two' | 'bar' | 'fist' | 'palm'
const SHOULDER = 4.0
/** From the elbow to where the hand turns. */
const TURNS = 0.66
const STRAIGHT = new T.Quaternion()
/** How somebody takes the world. Everybody has one of these, and keeps it. */
export type Mood = Feeling
/** How far they lean back with it, and how far the arms are out. */
const STANCE: Record<Feeling, [number, number]> = { neutral: [-0.02, 0], happy: [0.02, 0.04], bored: [-0.05, -0.02], suspicious: [0.05, 0.02], annoyed: [-0.08, 0.09], surprised: [0.05, 0.08], curious: [-0.05, 0.02], busy: [-0.06, 0.04], worried: [-0.05, -0.05], smug: [0.07, 0.05], tired: [-0.1, -0.03] }

// ---------- what is cut once ----------
/** Colors by their number, for whoever comes along: the first is how it is told from a real one, then how deep and how pale it is. */
const PAINTS = ['skin', 'shirt', 'trousers', 'hair', 'shoes', 'hat', 'cloth', 'sole', 'brow', 'stubble', 'shaved', 'strap', 'frame', 'beard', 'metal', 'scruff'] as const
type Paint = (typeof PAINTS)[number]
const of = (p: Paint, k = 1, light = 0) => new T.Color(100 + PAINTS.indexOf(p), k, light)
const lit = (c: string) => new T.Color(c)
const [WHITE, BLACK, UNDER] = [lit('#fffdf4'), lit('#1d1a24'), lit('#f6f1e6')]
type Cut = { points: Float32Array; normals: Float32Array; colors: Float32Array; index: Uint32Array; edges: Float32Array }
/** Clay that keeps its corners, so that there is less of it. */
class Pattern extends Clay {
  private index: number[] = []
  override add(g: T.BufferGeometry | T.BufferGeometry[], color: T.Color) {
    const flip = !!this.at && this.at.determinant() < 0
    for (const one of [g].flat()) {
      if (this.at) one.applyMatrix4(this.at)
      const [p, n, first] = [one.getAttribute('position'), one.getAttribute('normal'), this.points.length / 3]
      for (let i = 0; i < p.count; i++) this.points.push(p.getX(i), p.getY(i), p.getZ(i)), this.normals.push(n.getX(i), n.getY(i), n.getZ(i)), this.colors.push(color.r, color.g, color.b)
      const many = one.index?.count ?? p.count
      for (let i = 0; i < many; i++) { const j = flip ? i - (i % 3) + 2 - (i % 3) : i; this.index.push(first + (one.index ? one.index.getX(j) : j)) }
      one.dispose()
    }
    return this
  }
  override buried(rings: Ring[], soft = 3.2) {
    const all = rings.toSorted((a, b) => a[0] - b[0])
    /** How far out it is, from 0 in the middle to 1 where the coat is. */
    const off = (x: number, y: number, z: number) => {
      const n = all.findIndex((r) => r[0] > y)
      if (n < 1 || y < all[0][0] + 1e-4) return 2
      const [a, b] = [all[n - 1], all[n]]
      const k = (y - a[0]) / (b[0] - a[0])
      const [w, d, q, p] = [1, 2, 3, 4].map((j) => (a[j] ?? 0) + ((b[j] ?? 0) - (a[j] ?? 0)) * k)
      return (Math.abs(x - p) / w) ** soft + (Math.abs(z - q) / d) ** soft
    }
    const kept: number[] = []
    for (let i = 0; i < this.index.length; i += 3) {
      const t = this.index.slice(i, i + 3)
      const [x, y, z] = [0, 1, 2].map((j) => t.map((v) => this.points[v * 3 + j]))
      if (![0, 1, 2].every((n) => off(x[n], y[n], z[n]) < 1.001) || off((x[0] + x[1] + x[2]) / 3, (y[0] + y[1] + y[2]) / 3, (z[0] + z[1] + z[2]) / 3) > 0.88) kept.push(...t)
    }
    this.index = kept
    return this
  }
  cut = (): Cut => ({ points: new Float32Array(this.points), normals: new Float32Array(this.normals), colors: new Float32Array(this.colors), index: new Uint32Array(this.index), edges: new Float32Array(this.edges) })
}
const drawer = new Map<string, Cut>()
/** Whether it is being cut for somebody far away, of whom less is enough. */
let rough = false
/** From how far away somebody thrifty makes do with less, in feet. */
const AWAY = 20
/** While nobody is made yet, and only what they will be made of is cut: for how long. */
let early: { until: number; cuts: number } | null = null
const ENOUGH = Symbol('enough'), ALL_CUT = Symbol('all cut')
/** What was cut for this before, or else cuts it. */
function pattern(name: string, light: boolean, draw: (c: Clay) => void, less = false): Cut {
  const key = light ? `${name}~` : less ? `${name}<` : name
  let cut = drawer.get(key)
  if (cut) drawer.delete(key)
  else {
    if (early && early.cuts++ && performance.now() > early.until) throw ENOUGH
    const c = new Pattern()
    rough = light
    if (less) crudely(() => draw(c)); else draw(c)
    rough = false
    cut = c.cut()
    if (drawer.size > 500) drawer.delete(drawer.keys().next().value!)
  }
  // whatever was used last is thrown away last
  drawer.set(key, cut)
  return cut
}
const few = (n: number, least = 6) => (rough ? Math.max(least, Math.round(n * 0.45)) : n)
const loft = (rings: Ring[], { sides = 14, soft = 2.6, ...o }: Parameters<typeof lofted>[1] = {}) => lofted(rings, { ...o, soft, sides: few(sides) })
const line = (ring: Ring, o: Parameters<typeof hem>[1] = {}) => hem(ring, { soft: 2.6, ...o })
const worm = (points: Corner[], thick: number[], { sides = 6, steps = points.length * 2, flat = 1 } = {}) => wormed(points, thick, { sides: few(sides, 4), steps: few(steps, 2), flat })
const lump = (w: number, h: number, d: number, [x, y, z]: Corner, sides = 9) => new T.SphereGeometry(0.5, fewer(few(sides, 5)), fewer(few(Math.round(sides * 0.7), 4))).scale(w, h, d).translate(x, y, z)
const disc = (w: number, h: number, at: Corner, o: Parameters<typeof plated>[3] = {}) => plated(w, h, at, { sides: 14, ...o })
/** Pulls it out of shape, corner by corner. */
const pull = (g: T.BufferGeometry[], by: (x: number, y: number, z: number) => Corner) => {
  for (const one of g) { const p = one.getAttribute('position'); for (let i = 0; i < p.count; i++) p.setXYZ(i, ...by(p.getX(i), p.getY(i), p.getZ(i))); one.computeVertexNormals() }
  return g
}

// ---------- the body: feet on the floor, in feet ----------
const [HIP, KNEE, ANKLE, ELBOW, HAND, NECK, REACH] = [2.5, 1.18, 1.06, 0.86, 0.84, 4.46, 0.4]
/** From the seat up to the neck: narrow, with shoulders that have given up. */
const TRUNK: Ring[] = [[2.24, 0.24, 0.2], [2.36, 0.36, 0.27], [2.62, 0.405, 0.3], [3.0, 0.375, 0.275], [3.5, 0.385, 0.275], [3.8, 0.395, 0.265], [4.0, 0.35, 0.24], [4.16, 0.27, 0.2], [4.32, 0.17, 0.165], [4.44, 0.14, 0.15]]
type Frame = { wide: number; belly: number; stoop: number; shape?: number; chest?: number }
const between = (k: number) => Math.max(0, Math.min(1, k))
const frame = ({ wide, belly, stoop, shape = 0, chest = 0 }: Frame) => {
  const [hips, shoulders] = [Math.max(0, shape), Math.max(0, -shape)]
  const near = (y: number, at: number, by: number) => Math.exp(-(((y - at) / by) ** 2))
  return (y: number, off = 0): Ring => {
    const i = Math.max(1, TRUNK.findIndex((r) => r[0] >= y))
    const [a, b] = [TRUNK[i - 1], TRUNK[i]]
    const k = between((y - a[0]) / (b[0] - a[0]))
    const round = belly * Math.exp(-(((y - 2.86) / 0.46) ** 2))
    const neck = between((y - 4.1) / 0.3)
    const w = wide + (1 - wide) * neck * 0.5
    const more = 1 + near(y, 2.55, 0.32) * (hips * 0.2 - shoulders * 0.05) - near(y, 3.06, 0.27) * hips * 0.27 + near(y, 3.86, 0.4) * (shoulders * 0.2 - hips * 0.11)
    const full = chest * near(y, 3.5, 0.24)
    return [y, (a[1] + (b[1] - a[1]) * k) * w * more + round * 0.13 + full * 0.025 + off, (a[2] + (b[2] - a[2]) * k) * (0.5 + w / 2) * (0.6 + more * 0.4) + round * 0.2 + full * 0.085 + off, -round * 0.2 - full * 0.085 + stoop * 0.13 * Math.sin(Math.PI * between((y - 2.7) / 1.5)) - stoop * 0.3 * between((y - 3.3) / 1.1) ** 1.7]
  }
}

// ---------- heads: about two high and one and a third wide, the chin at 0 ----------
/** What a skull is like: half its size, how wide it is by how high, and where it is bent to. */
const SKULLS = {
  long: { w: 0.62, d: 0.66, h: 1.05, soft: 2.5, jaw: (s: number) => 0.97 - 0.2 * Math.max(0, -s) ** 1.5 - 0.05 * s, bend: (s: number): [number, number] => [0.03 * s, -0.05 * s * s], nose: 'hook', ear: 0.02 },
  bean: { w: 0.62, d: 0.64, h: 1.02, soft: 2.4, jaw: (s: number) => 0.96 - 0.07 * Math.cos(s * 2.6), bend: (s: number): [number, number] => [0.09 * s * s - 0.03, -0.17 * Math.max(0, -s) ** 1.6 + 0.04 * s], nose: 'droop', ear: -0.05 },
  wedge: { w: 0.72, d: 0.68, h: 0.96, soft: 2.8, jaw: (s: number) => 0.88 - 0.15 * s, bend: (s: number): [number, number] => [-0.03 * s, 0.02], nose: 'bump', ear: 0.04 },
  drop: { w: 0.7, d: 0.68, h: 1.01, soft: 2.5, jaw: (s: number) => 0.86 + 0.18 * s, bend: (s: number): [number, number] => [0.05 * Math.max(0, -s) ** 1.4, -0.05 * Math.max(0, -s)], nose: 'point', ear: 0 },
  block: { w: 0.66, d: 0.66, h: 0.97, soft: 3.6, jaw: (s: number) => 0.95 + (s < -0.35 ? 0.05 : 0), bend: (s: number): [number, number] => [0.025 * s, -0.09 * Math.max(0, -s)], nose: 'broken', ear: -0.03 },
  jowl: { w: 0.75, d: 0.72, h: 0.95, soft: 2.6, jaw: (s: number) => 0.8 + 0.2 * Math.cos((s + 0.5) * 1.9), bend: (s: number): [number, number] => [-0.03 * s, -0.04 * Math.max(0, -s)], nose: 'potato', ear: 0.05 },
  oval: { w: 0.63, d: 0.64, h: 0.98, soft: 2.3, jaw: (s: number) => 0.98 - 0.2 * Math.max(0, -s) ** 1.4, bend: (s: number): [number, number] => [0.02 * s, -0.06 * Math.max(0, -s) ** 1.5], nose: 'button', ear: 0 },
  heart: { w: 0.7, d: 0.67, h: 0.94, soft: 2.4, jaw: (s: number) => 0.96 - 0.36 * Math.max(0, -s - 0.1) ** 1.3, bend: (s: number): [number, number] => [-0.02 * s, -0.07 * Math.max(0, -s) ** 1.4], nose: 'button', ear: 0.02 },
  sharp: { w: 0.77, d: 0.7, h: 0.93, soft: 2.5, jaw: (s: number) => 0.97 - 0.42 * Math.max(0, -s - 0.05) ** 1.5 - 0.08 * Math.max(0, s), bend: (s: number): [number, number] => [0.05 * Math.max(0, -s), -0.1 * Math.max(0, -s) ** 1.4], nose: 'beak', ear: 0.03 },
} as const
type Face = keyof typeof SKULLS
const skulls = Object.fromEntries(Object.entries(SKULLS).map(([k, { w, d, h, soft, jaw, bend }]) => [k, egg({ w, d, h, y: 1, soft, up: 2.4, jaw, bend })])) as Record<Face, Egg>
/** Some have a face one would know anywhere. By their skin and build, as that doesn't change with their clothes. */
const KNOWN: Record<string, [Face, Feeling]> = { '#f3d3b8usual': ['bean', 'curious'] }
const X = new T.Vector3(1, 0, 0)
const UP = new T.Vector3(0, 1, 0)
const [EYE, MOUTH] = [1.13, 0.4]
/** Both eyes: where the middle is, and how large. Nobody's are the same. */
type Sight = { x: number; y: number; r: number }[]
const EYES: Sight = [{ x: -0.262, y: 0.01, r: 0.275 }, { x: 0.258, y: -0.012, r: 0.258 }]
/** The edge of whatever goes around the head: high in front, and as low as this at the side and behind. */
const rim = (front: number, side: number, behind: number) => (a: number) => { const c = Math.cos(a); return c > 0.45 ? front : c > 0 ? side + (front - side) * (c / 0.45) ** 3 : side + (behind - side) * Math.min(1, -c * 1.6) }
/** A few numbers that look like chance, and never change. */
const odd = (n: number) => { const v = Math.sin(n * 91.7 + 13.1) * 43758.5; return v - Math.floor(v) }

const shell = (k: Egg, o: Parameters<Egg['shell']>[0]) => k.shell({ ...o, sides: few(o.sides ?? 28, 12), rows: few(o.rows ?? 6, 3) })
/** A tuft that starts in the hair at some height, and goes out, up and aside from there. */
const tuft = (c: Clay, k: Egg, a: number, y: number, out: number, up: number, aside: number, thick: number, color = of('hair')) => {
  const [x, high, z] = k.at(a, y, -0.02)
  const [s, t] = [Math.sin(a), -Math.cos(a)]
  c.add(worm([[x, high, z], [x + s * out * 0.55 - t * aside * 0.3, high + up * 0.62, z + t * out * 0.55 + s * aside * 0.3], [x + s * out - t * aside, high + up, z + t * out + s * aside]], [thick, thick * 0.82, 0.012], { sides: 5, steps: 4 }), color)
}
/** Tied back, and what goes down past the ears. */
const [SWEPT, LONG]: Looks['cut'][][] = [['tail', 'bun', 'braid', 'pigtails'], ['long', 'bob', 'waves']]
/** A braid down along a way: one lump after the other, each to the other side. */
const plait = (c: Clay, way: Corner[], thick: number, many: number) => {
  const curve = new T.CatmullRomCurve3(way.map((p) => new T.Vector3(...p)))
  for (let i = 0; i < many; i++) { const t = i / many; const p = curve.getPointAt(t); const r = thick * (1 - t * 0.35); for (const s of [-1, 1]) c.add(lump(r * 1.15, r * 1.25, r * 1.05, [p.x + s * r * 0.3, p.y - (s > 0 ? 0 : r * 0.35), p.z], 8), of('hair', s > 0 ? 1 : 0.9)) }
  const end = curve.getPointAt(0.98)
  c.add(lump(thick * 0.8, thick * 0.4, thick * 0.8, [end.x, end.y, end.z]), of('strap')).add(worm([[end.x, end.y, end.z], [end.x + 0.02, end.y - 0.13, end.z + 0.01], [end.x - 0.03, end.y - 0.27, end.z - 0.02]], [thick * 0.35, thick * 0.42, 0.012], { sides: 6 }), of('hair'))
}
function drawHair(c: Clay, k: Egg, cut: Looks['cut'], hatted: boolean, helmet: boolean) {
  const hair = of('hair')
  const ink = (...l: Corner[][]) => { if (!rough) c.ink(...l) }
  if (cut === 'bald') return
  if (cut === 'mohawk') {
    if (!hatted || helmet) c.add(shell(k, { low: rim(1.68, 1.1, 0.5), off: 0.014 }), of('shaved'))
    if (hatted) return
    // a crest that was straight on Friday
    for (let i = 0; i < 8; i++) { const t = -0.75 + i * 0.36; const long = 0.42 + odd(i) * 0.24; const lean = (odd(i + 20) - 0.4) * 0.3; const on = (r: number, x = 0): Corner => [x, 1 + Math.cos(t) * k.h * r, k.z + Math.sin(t) * k.d * r]
      c.add(worm([on(0.86), on(1.12, lean * 0.3), on(1 + long, lean)], [0.2, 0.17, 0.02], { sides: 5, steps: 4 }), hair) }
    return
  }
  if (cut === 'quiff') {
    // next to nothing at the sides, and all that is left goes up and back
    const [low, high] = [rim(1.7, 1.04, 0.42), hatted ? 1.46 : 1.9]
    c.add(shell(k, { low: (a) => Math.min(low(a), high - 0.02), high: () => high, off: 0.035, sides: 34, rows: 8 }), of('shaved'))
    if (hatted) return
    const top = (a: number) => rim(1.7, 1.56, 1.36)(a) + 0.025 * Math.sin(a * 11 + 1)
    const lift = (a: number, t: number) => 0.05 + 0.1 * t * (0.6 + 0.4 * Math.cos(a))
    c.add(shell(k, { low: top, off: lift, sides: 34, rows: 6 }), hair)
    ink(Array.from({ length: 49 }, (_, i) => { const a = (i / 48) * Math.PI * 2; return k.at(a, top(a), lift(a, 0) + 0.012) }))
    // row after row from the front to the back: the first stands highest, and none of them is as straight as it was this morning
    for (const [j, [y, z, up, back, wide]] of ([[1.84, -0.42, 0.66, 0.14, 0.4], [1.96, -0.2, 0.56, 0.2, 0.42], [2.0, 0.06, 0.42, 0.24, 0.4], [1.95, 0.32, 0.26, 0.26, 0.34]] as const).entries()) for (let i = 0; i < 6; i++) {
      const t = (i + (j % 2) * 0.4) / 5 * 2 - 1
      if (t > 1.05) continue
      const [n, lean] = [i + j * 7, (odd(i + j * 7) - 0.4) * 0.14]
      const x = t * wide
      const low = y - 0.16 - t * t * 0.16
      const long = up * (0.8 + odd(n + 3) * 0.4) * (1 - Math.abs(t) * 0.2)
      c.add(worm([[x, low, z + t * t * 0.1], [x * 1.08, low + 0.16 + long * 0.5, z - 0.05 * (1 - j / 3) + t * t * 0.08], [x * 1.12 + lean, low + 0.16 + long, z + back + t * t * 0.08]], [0.17, 0.15, 0.015], { sides: 5, steps: 5 }), hair)
    }
    return
  }
  const behind = { bob: 0.2, waves: 0.2, braid: 0.45, pigtails: 0.5, afro: 0.45, long: 0.2, tail: 0.52, bun: 0.56, short: 0.5, mop: 0.4, spikes: 0.42, curls: 0.42 }[cut]
  if (hatted) {
    const low = (a: number) => (Math.cos(a) > 0.35 ? 1.56 : rim(1.56, LONG.includes(cut) ? 0.6 : 0.86, behind)(a) + (odd(Math.round(a * 4)) - 0.5) * 0.1)
    c.add(shell(k, { low, high: () => 1.62, off: 0.07, rows: 4 }), hair)
    ink(k.edge(low, 0.08, 28))
    // what a hat does to hair
    if (!SWEPT.includes(cut) && cut !== 'afro' && cut !== 'waves') for (let i = 0; i < 9; i++) { const a = 1.25 + (i / 8) * 3.78; tuft(c, k, a, low(a) + 0.12, 0.13 + odd(i) * 0.14, -0.22 - odd(i + 5) * 0.12, (odd(i + 9) - 0.5) * 0.2, 0.1) }
  } else {
    const [front, side, puff] = { bob: [1.62, 0.55, 0.12], waves: [1.7, 0.6, 0.11], braid: [1.72, 1.0, 0.05], pigtails: [1.7, 1.05, 0.05], afro: [1.66, 0.9, 0.12], mop: [1.68, 0.98, 0.07], short: [1.7, 1.06, 0.06], spikes: [1.72, 1.06, 0.05], long: [1.68, 0.6, 0.08], tail: [1.72, 1.05, 0.045], bun: [1.72, 1.05, 0.045], curls: [1.66, 0.8, 0.1] }[cut]
    const swept = SWEPT.includes(cut)
    // the edge goes up and down as if it were cut at home, which it was
    const low = (a: number) => rim(front, side, behind)(a) + (swept ? 0.02 : 0.055) * Math.sin(a * 9 + 1) + 0.03 * Math.sin(a * 4.3)
    const lift = (a: number, t: number) => puff * (1 + 0.35 * Math.sin(a * 5 + 2) * t) + 0.03
    c.add(shell(k, { low, off: lift, sides: 34, rows: 7 }), hair)
    ink(Array.from({ length: 49 }, (_, i) => { const a = (i / 48) * Math.PI * 2; return k.at(a, low(a), lift(a, 1) + 0.012) }))
    if (cut === 'mop') {
      // it all starts at one spot at the back, and none of it agrees on where to go
      const mess: [number, number, number, number, number][] = [[-0.62, 1.4, 0.16, 0.2, -0.9], [-0.22, 1.52, 0.2, 0.22, -0.5], [0.24, 1.44, 0.17, 0.22, -0.1], [0.72, 1.36, 0.2, 0.19, 0.5], [1.25, 1.1, 0.26, 0.2, 1], [1.75, 0.92, 0.3, 0.21, 1.6], [2.35, 0.62, 0.3, 0.22, 2.2], [2.9, 0.5, 0.24, 0.23, 2.8], [3.5, 0.6, 0.32, 0.23, 3.4], [4.05, 0.66, 0.26, 0.22, 4], [4.6, 0.98, 0.32, 0.21, 4.6], [5.1, 1.14, 0.22, 0.2, 5]]
      for (const [a, y, out, thick, from] of mess) c.add(worm([k.at(from + 0.5, 2.0, 0.02), k.at((a + from) / 2 + 0.15, 1.9, 0.1), k.at(a + 0.04, (y + 1.8) / 2, 0.12), k.at(a - 0.1, y, out)], [thick * 0.7, thick, thick * 0.85, 0.012], { sides: 6, steps: 7, flat: 0.75 }), hair)
      for (const [a, y, out, up, aside] of [[3.1, 1.94, 0.16, 0.34, 0.2], [2.2, 1.96, 0.1, 0.26, -0.2], [4.4, 1.94, 0.2, 0.2, 0.1]]) tuft(c, k, a, y, out, up, aside, 0.15)
    }
    if (cut === 'short') {
      for (const [a, y, out, up, aside] of [[-0.6, 1.86, 0.14, 0.2, 0.12], [-0.15, 1.9, 0.18, 0.25, 0.14], [0.35, 1.88, 0.12, 0.2, 0.16], [1.4, 1.9, 0.06, 0.18, 0.1], [2.9, 1.92, 0.12, 0.27, 0.16], [3.5, 1.9, 0.12, 0.14, -0.1], [4.8, 1.9, 0.08, 0.17, 0.12]]) tuft(c, k, a, y, out, up, aside, 0.17)
      for (const k2 of [-1, 1]) tuft(c, k, k2 * 1.5, 1.1, 0.03, -0.24, 0, 0.08)
    }
    if (cut === 'spikes') {
      // slept on one side of it
      for (const [a, y, out, up, aside, r] of [[-0.75, 1.76, 0.26, 0.3, -0.12, 0.2], [-0.2, 1.84, 0.26, 0.46, 0.06, 0.2], [0.35, 1.84, 0.24, 0.36, 0.2, 0.2], [0.95, 1.74, 0.34, 0.26, 0.14, 0.2], [1.6, 1.6, 0.42, 0.12, 0.05, 0.2], [2.2, 1.7, 0.4, 0.3, 0, 0.21], [2.9, 1.75, 0.36, 0.34, 0.1, 0.21], [3.6, 1.62, 0.42, 0.14, -0.1, 0.21], [4.3, 1.68, 0.42, 0.22, 0, 0.2], [4.85, 1.58, 0.3, 0.3, 0.1, 0.19], [3.1, 1.2, 0.36, 0.02, 0.1, 0.19], [2.3, 1.2, 0.3, -0.06, 0, 0.18], [4.0, 1.22, 0.3, 0, 0, 0.18], [1.5, 1.97, 0.12, 0.46, 0.1, 0.2], [4.6, 1.97, 0.06, 0.5, -0.1, 0.2]]) tuft(c, k, a, y, out, up, aside, r)
    }
    if (cut === 'long') for (const [a, y, out, up, aside, r] of [[-0.35, 1.93, 0.14, -0.42, -0.5, 0.16], [-0.95, 1.7, 0.16, -0.62, -0.1, 0.15], [0.2, 1.95, 0.16, -0.32, 0.46, 0.17], [0.85, 1.76, 0.16, -0.56, 0.14, 0.16], [3.4, 1.95, 0.08, 0.14, 0.3, 0.13]]) tuft(c, k, a, y, out, up, aside, r)
    if (swept) {
      if (!rough) for (const s of [-1, 1]) for (const [a0, a1, y0, y1] of [[0.4, 2.2, 1.9, 1.75], [0.9, 2.4, 1.62, 1.3]]) ink(Array.from({ length: 7 }, (_, i) => k.at(s * (a0 + ((a1 - a0) * i) / 6), y0 + ((y1 - y0) * i) / 6, 0.095)))
      // and what got away
      for (const [a, y, out, up, aside] of [[-1.15, 1.42, 0.12, -0.55, 0.06], [1.1, 1.5, 0.16, -0.4, -0.05], [0.3, 1.9, 0.2, 0.08, 0.2], [2.2, 0.9, 0.12, -0.3, 0.1]]) tuft(c, k, a, y, out, up, aside, 0.055)
    }
    if (cut === 'curls') for (const [i, [a, y, r]] of ([[-0.75, 1.72, 0.44], [-0.2, 1.84, 0.5], [0.35, 1.78, 0.42], [0.85, 1.74, 0.46], [1.5, 1.45, 0.5], [1.5, 1.05, 0.4], [2.2, 1.62, 0.56], [2.1, 1.02, 0.48], [2.8, 1.25, 0.54], [2.75, 0.72, 0.44], [3.5, 1.5, 0.58], [3.5, 0.86, 0.48], [4.1, 1.15, 0.52], [4.2, 1.68, 0.54], [4.75, 1.08, 0.42], [4.75, 1.5, 0.5], [1.2, 1.97, 0.52], [3.2, 1.97, 0.6], [5.0, 1.97, 0.54], [0, 2.05, 0.46]] as const).entries()) { const [x, q, z] = k.at(a, y, 0.06); c.add(lump(r, r * (0.85 + odd(i) * 0.3), r, [x, q, z], 8), hair) }
  }
  if (cut === 'long') {
    // down to the shoulders, and cut by whoever was awake
    const fall: Ring[] = [[-0.42, 0.44, 0.07, 0.44], [0.1, 0.62, 0.2, 0.4], [0.8, 0.68, 0.32, 0.34], [1.45, 0.62, 0.3, 0.28]]
    c.add(pull(loft(fall, { soft: 2.8, sides: 16 }), (x, y, z) => [x, y < -0.3 ? y + 0.12 * Math.sin(x * 11) + x * 0.12 : y, z]), hair)
    for (let i = 0; i < 6; i++) c.add(worm([[-0.48 + i * 0.19, 0.0, 0.5], [-0.5 + i * 0.2, -0.36, 0.5], [-0.54 + i * 0.21 + odd(i) * 0.06, -0.62 - odd(i + 2) * 0.22, 0.46]], [0.15, 0.14, 0.015], { sides: 5, steps: 3 }), hair)
    for (const s of [-1, 1]) c.add(worm([[s * 0.58, 1.5, -0.2], [s * 0.74, 1.05, -0.12], [s * 0.7, 0.4, -0.08], [s * 0.62, -0.3 - (s > 0 ? 0.14 : 0), -0.14]], [0.1, 0.16, 0.15, 0.015], { flat: 0.8 }), hair)
    ink([[-0.22, -0.35, 0.6], [-0.24, 0.3, 0.63], [-0.18, 1.0, 0.68]], [[0.26, -0.3, 0.6], [0.28, 0.2, 0.63], [0.22, 0.8, 0.67]])
  }
  if (cut === 'bob') {
    // to the chin, all of one length, and turned in at the ends
    c.add(loft([[0.12, 0.6, 0.2, 0.3], [0.2, 0.7, 0.3, 0.31], [0.55, 0.77, 0.4, 0.28], [1.1, 0.78, 0.46, 0.24], [1.5, 0.72, 0.42, 0.22]], { soft: 2.8, sides: 18 }), hair)
    for (const s of [-1, 1]) c.add(loft([[0.2, 0.05, 0.14, -0.2, s * 0.6], [0.28, 0.13, 0.25, -0.16, s * 0.67], [0.7, 0.13, 0.27, -0.12, s * 0.71], [1.2, 0.11, 0.27, -0.1, s * 0.7], [1.6, 0.07, 0.2, -0.12, s * 0.62]], { soft: 2.4, sides: 10 }), hair)
    if (!hatted) for (const [a, y, out, up, aside, r] of [[-0.62, 1.86, 0.16, -0.36, 0.05, 0.16], [-0.3, 1.9, 0.17, -0.38, 0.02, 0.17], [0.02, 1.91, 0.17, -0.37, 0, 0.17], [0.33, 1.9, 0.17, -0.39, -0.02, 0.17], [0.64, 1.86, 0.16, -0.35, -0.05, 0.16]]) tuft(c, k, a, y, out, up, aside, r)
    ink(Array.from({ length: 15 }, (_, i) => { const a = Math.PI * (0.55 + (i / 14) * 0.9); return [0.72 * Math.sin(a) ** 1, 0.2, 0.31 - 0.32 * Math.cos(a)] as Corner }))
  }
  if (cut === 'waves') {
    // down the back and over both shoulders, parted on one side
    const roll = (g: T.BufferGeometry[], by: number) => pull(g, (x, y, z) => { const f = Math.min(1, Math.max(0, (1.3 - y) / 0.8)); return [x + Math.sin(y * 7 + 1) * by * f, y, z + Math.sin(y * 7 + x * 4) * by * 0.7 * f] })
    c.add(roll(loft([[-0.95, 0.3, 0.06, 0.52], [-0.75, 0.52, 0.14, 0.5], [-0.35, 0.68, 0.2, 0.46], [0.05, 0.72, 0.24, 0.42], [0.45, 0.76, 0.3, 0.37], [0.85, 0.77, 0.36, 0.32], [1.45, 0.7, 0.36, 0.26]], { soft: 2.7, sides: 18 }), 0.045), hair)
    for (const s of [-1, 1]) c.add(worm([[s * 0.56, 1.62, -0.2], [s * 0.77, 1.2, -0.16], [s * 0.72, 0.8, -0.08], [s * 0.84, 0.4, -0.12], [s * 0.72, 0, -0.16], [s * 0.76, -0.36, -0.26], [s * 0.6, -0.68 - (s > 0 ? 0.1 : 0), -0.22]], [0.1, 0.19, 0.2, 0.2, 0.18, 0.14, 0.015], { sides: 8, steps: 14, flat: 0.85 }), hair)
    if (!hatted) for (const [a, y, out, up, aside, r] of [[-0.42, 1.95, 0.2, -0.32, -0.42, 0.18], [-0.95, 1.72, 0.2, -0.55, -0.16, 0.16], [0.05, 1.97, 0.22, -0.2, 0.5, 0.18], [0.6, 1.86, 0.21, -0.45, 0.3, 0.18], [1.05, 1.7, 0.18, -0.5, 0.1, 0.15]]) tuft(c, k, a, y, out, up, aside, r)
    ink(...[-0.3, 0.05, 0.36].map((x) => Array.from({ length: 10 }, (_, i): Corner => { const y = -0.6 + i * 0.17; return [x + Math.sin(y * 7 + 1) * 0.045, y, 0.42 + 0.27 * Math.min(1, (y + 1.1) / 0.9) + (y < 0 ? 0.03 : 0) + Math.sin(y * 7 + x * 4) * 0.03] })))
  }
  if (cut === 'braid') {
    const y = hatted ? 0.8 : 0.95
    c.add(lump(0.34, 0.34, 0.24, [0, y, 0.68]), hair)
    plait(c, [[0, y - 0.05, 0.76], [0.02, y - 0.5, 0.82], [0.05, y - 1.05, 0.78], [0.02, y - 1.65, 0.74]], 0.2, 9)
  }
  if (cut === 'pigtails') for (const s of [-1, 1]) {
    const y = hatted ? 0.7 : 1.08
    const x = Math.abs(k.at((s * Math.PI) / 2, y)[0]) + 0.05
    c.add(lump(0.2, 0.22, 0.22, [s * x, y, 0.22]), of('strap'))
    c.add(worm([[s * x, y, 0.22], [s * (x + 0.24), y + 0.1, 0.24], [s * (x + 0.33), y - 0.3, 0.22], [s * (x + 0.24), y - 0.78, 0.16], [s * (x + 0.34), y - 1.02, 0.12]], [0.09, 0.2, 0.22, 0.15, 0.015], { sides: 8, steps: 10 }), hair)
  }
  if (cut === 'afro') {
    // as round as it gets, a hat only presses it out at the sides
    const rows: [y: number, many: number, r: number, out: number][] = hatted ? [[1.2, 11, 0.5, 0.1], [0.85, 10, 0.44, 0.08]] : [[0.85, 11, 0.46, 0.1], [1.2, 13, 0.56, 0.2], [1.58, 13, 0.6, 0.27], [1.88, 9, 0.62, 0.32], [2.02, 4, 0.7, 0.3]]
    for (const [j, [y, many, r, out]] of rows.entries()) for (let i = 0; i < many; i++) {
      const a = ((i + (j % 2) / 2) / many) * Math.PI * 2
      if (Math.cos(a) > (y > 1.75 ? 2 : y > 1.5 ? 0.86 : 0.3)) continue
      const n = r * (0.92 + odd(i + j * 17) * 0.16)
      c.add(lump(n, n, n, k.at(a, y, out), 8), hair)
    }
  }
  if (cut === 'tail') {
    const y = hatted ? 0.86 : 1.42
    c.add(lump(0.26, 0.26, 0.2, [0.02, y, 0.72]), of('strap'))
    for (const [x, end, r] of [[0, -1.35, 0.17], [-0.13, -1.05, 0.11], [0.15, -0.85, 0.1]]) c.add(worm([[x * 0.4, y, 0.74], [x, y + 0.13, 0.98], [x * 1.3 + 0.03, y - 0.4, 1.08], [x * 1.9 + 0.08, y + end, 0.94]], [0.12, r, r, 0.015]), hair)
  }
  if (cut === 'bun') {
    // it was a bun this morning
    const [y, z] = hatted ? [0.66, 0.78] : [2.14, 0.22]
    for (const [x, q, t, r] of [[0, 0, 0, 0.56], [-0.16, 0.1, 0.06, 0.4], [0.17, 0.05, -0.06, 0.42], [0.03, 0.16, 0.05, 0.4]]) c.add(lump(r, r * 0.86, r, [x, y + q, z + t], 10), hair)
    c.add(loft([[y - 0.24, 0.2, 0.2, z], [y - 0.14, 0.24, 0.24, z]], { soft: 2, sides: 12 }), of('strap'))
    for (const [x, out, up] of [[-0.18, -0.34, 0.2], [0.2, 0.3, 0.26], [0.1, 0.12, 0.42]]) c.add(worm([[x, y + 0.1, z], [x + out * 0.6, y + 0.12 + up * 0.7, z + 0.04], [x + out, y + 0.06 + up, z + 0.1]], [0.09, 0.07, 0.01], { sides: 5 }), hair)
    if (hatted) for (const s of [-1, 1]) for (const [q, out, down] of [[1.36, 0.3, 0.1], [1.12, 0.36, 0.36], [0.92, 0.2, 0.5]]) c.add(worm([[s * 0.56, q, -0.02], [s * (0.68 + out * 0.4), q - down * 0.3, -0.04], [s * (0.68 + out), q - down, 0.04]], [0.13, 0.12, 0.015], { sides: 5 }), hair)
  }
}
function drawBeard(c: Clay, k: Egg, kind: Looks['beard']) {
  const hair = of('beard')
  const shave = (a: number) => { const q = Math.cos(a); return q > 0.62 ? 0.54 : q > -0.1 ? 0.54 + 0.5 * ((0.62 - q) / 0.72) : Math.max(0.05, 1.04 + (q + 0.1) * 3) }
  if (kind === 'stubble') return void c.add(shell(k, { high: shave, off: 0.012, sides: 34 }), of('stubble'))
  if (kind === 'scruff') {
    // a few days of it, and trimmed: it lies on the jaw, lets some skin through, and nothing hangs from it
    c.add(shell(k, { high: (a) => shave(a) - 0.03, off: 0.026, sides: 34, rows: 5 }), of('scruff'))
    for (const s of [-1, 1]) c.add(worm([[0, 0.6, k.front(0, 0.6) + 0.012], [s * 0.17, 0.585, k.front(0.17, 0.585) + 0.01], [s * 0.33, 0.49, k.front(0.33, 0.49) + 0.012], [s * 0.38, 0.38, k.front(0.38, 0.38) + 0.02]], [0.036, 0.05, 0.045, 0.03], { sides: 6 }), of('scruff'))
    if (!rough) for (let i = 0; i < 12; i++) { const a = -1.3 + (i / 11) * 2.6 + (odd(i + 3) - 0.5) * 0.2; const y = (Math.abs(a) < 0.55 ? 0.17 : shave(a) - 0.3) + (odd(i * 3) - 0.5) * 0.24; c.ink([k.at(a, y, 0.032), k.at(a * 0.99, y - 0.035, 0.034)]) }
    return
  }
  const beard = kind === 'full' || kind === 'long'
  if (beard) {
    const thick = (a: number, t: number) => 0.03 + 0.09 * Math.max(0, Math.cos(a)) * (0.3 + 0.7 * t) + 0.012 * Math.sin(a * 9)
    c.add(shell(k, { high: shave, off: thick, sides: 34, rows: 5 }), hair)
    if (!rough) c.ink(Array.from({ length: 25 }, (_, i) => { const a = -1.7 + (i / 24) * 3.4; return k.at(a, shave(a), thick(a, 0) + 0.02) }))
    const long = kind === 'long' ? 0.95 : 0.2
    for (let i = 0; i < 9; i++) { const t = (i - 4) / 4; const y = 0.1 + Math.abs(t) * 0.24; const z = k.front(t * 0.36, 0.2) - 0.04 + Math.abs(t) * 0.1; const end = -(long * (1 - Math.abs(t) * 0.62)) * (0.75 + odd(i) * 0.4)
      c.add(worm([[t * 0.46, y + 0.14, z], [t * 0.44, y + end * 0.5, z - 0.05], [t * 0.36 + (odd(i + 4) - 0.5) * 0.12, y + end, z + 0.02]], [0.13, kind === 'long' ? 0.17 : 0.12, 0.012], { sides: 5 }), hair) }
  }
  // one half of it was combed
  for (const s of [-1, 1]) { const z = k.front(0.1, 0.6) - 0.05; c.add(worm([[s * 0.01, 0.6, z], [s * 0.18, 0.61 + s * 0.015, z - 0.03], [s * 0.36, 0.5 - s * 0.03, k.front(0.36, 0.5) - 0.05], [s * 0.42, 0.42 + (s > 0 ? 0.1 : -0.06), k.front(0.4, 0.45) - 0.04]], [0.07, 0.105, 0.07, 0.01]), beard ? of('beard', 0.86) : hair) }
}
function drawHat(c: Clay, k: Egg, kind: Looks['hat']) {
  const [hat, shade] = [of('hat'), of('hat', 0.8)]
  const at = (y: number, off = 0): [number, number] => [k.at(Math.PI / 2, y, off)[0], -k.at(0, y, off)[2]]
  const ink = (...l: Corner[][]) => { if (!rough) c.ink(...l) }
  if (kind === 'cap') c.put({ turn: [0.03, 0.1, 0.05] }, () => {
    const low = rim(1.56, 1.46, 1.26)
    c.add(shell(k, { low, off: (_, t) => 0.12 + 0.05 * (1 - t) }), hat)
    ink(k.edge(low, 0.135, 28))
    // a peak that is bent the way one bends it for a week
    const [w, d] = at(1.6, 0.1)
    const peak = (y: number) => (u: number, v: number): Corner => { const a = -1.05 + u * 2.1; const [x, z] = around(a, w, d, 2.6); return [x * (1 + v * 0.05), 1.6 + y - x * x * 0.3 * v - v * 0.09, z - v * 0.62 * Math.cos(a * 0.62)] }
    c.add([skinOf(few(14), 3, (u, v) => peak(0.04)(1 - u, v), false), skinOf(few(14), 3, peak(-0.03), false), skinOf(few(14), 1, (u, v) => peak(v ? 0.04 : -0.03)(u, 1), false)], shade)
    ink(Array.from({ length: 17 }, (_, i) => peak(0.045)(i / 16, 1)))
    c.add(lump(0.14, 0.09, 0.14, [k.at(0, 1.99)[0], 2.17, 0]), shade)
  })
  if (kind === 'beanie') {
    // too long, and it hangs over to one side
    const low = rim(1.52, 1.42, 1.1)
    const top = (a: number) => low(a) + 0.28 + 0.03 * Math.sin(a + 1)
    c.add(pull(shell(k, { low: top, off: (_, t) => 0.1 + 0.3 * (1 - t) ** 1.2 }), (x, y, z) => { const u = Math.max(0, y - 1.85); return [x * (1 + u * 0.35) + u * 0.3, y - u * 0.22, z * (1 + u * 0.35) + u * 0.55] }), hat)
    c.add(shell(k, { low, high: top, off: 0.16, rows: 2 }), shade)
    ink(k.edge(low, 0.17, 28), k.edge(top, 0.17, 28))
    if (!rough) for (let i = 0; i < 16; i++) { const a = (i / 16) * Math.PI * 2; c.ink([k.at(a, low(a) + 0.05, 0.172), k.at(a, top(a) - 0.05, 0.172)]) }
  }
  if (kind === 'cowboy') c.put({ turn: [-0.05, 0, -0.06] }, () => {
    const [w, d] = at(1.62, 0.1)
    c.add(loft([[1.6, w, d], [1.95, w * 0.93, d * 0.92], [2.42, w * 0.8, d * 0.8], [2.55, w * 0.62, d * 0.66]], { sides: 18 }), hat).add(loft([[1.6, w + 0.03, d + 0.03], [1.77, w + 0.01, d + 0.01]], { sides: 18 }), of('hat', 0.5))
    ink(line([1.77, w + 0.01, d + 0.01]))
    c.add(worm([[0, 2.56, -0.4], [0, 2.49, 0], [0, 2.56, 0.4]], [0.04, 0.11, 0.04]), shade)
    const brim = (y: number) => (u: number, v: number): Corner => { const a = u * Math.PI * 2; const [x, z] = around(a, w * 0.96 + v * 0.62, d * 0.96 + v * 0.5, 2.3); return [x, 1.6 + y + (0.34 + 0.1 * Math.sign(Math.sin(a))) * v * v * Math.sin(a) ** 2 - 0.12 * v * v * Math.cos(a) ** 2, z] }
    const n = few(26, 14)
    c.add([skinOf(n, 3, (u, v) => brim(0.035)(u, 1 - v)), skinOf(n, 3, (u, v) => brim(-0.035)(u, v)), skinOf(n, 1, (u, v) => brim(v ? 0.035 : -0.035)(u, 1))], hat)
    ink(Array.from({ length: 33 }, (_, i) => brim(0.045)(i / 32, 1)))
  })
  if (kind === 'helmet') {
    const low = rim(1.62, 0.6, 0.34)
    c.add(shell(k, { low, off: 0.18, sides: 30, rows: 8 }), hat).add(shell(k, { low, high: (a) => low(a) + 0.11, off: 0.21, sides: 30, rows: 1 }), UNDER)
    ink(k.edge(low, 0.2, 34))
    // a stripe over the middle, so that it is faster
    const over = (x: number, t: number, off: number): Corner => { const a = 0.6 + t * (Math.PI - 0.75); return [x, 1 + Math.sin(a) ** (2 / 2.4) * (k.h + off), k.z - Math.sign(Math.cos(a)) * Math.abs(Math.cos(a)) ** (2 / 2.4) * (k.d * 0.96 + off)] }
    c.add([skinOf(1, few(16), (u, v) => over((0.5 - u) * 0.34, 1 - v, 0.21), false)], UNDER)
    for (const s of [-1, 1]) c.add(worm([[s * 0.7, 0.62, -0.06], [s * 0.6, 0.2, -0.24], [s * 0.24, -0.04, -0.44], [0, -0.06, -0.46]], [0.035, 0.035, 0.035], { sides: 5 }), BLACK)
  }
}
function drawEyewear(c: Clay, k: Egg, kind: Looks['eyewear'], hatted: boolean) {
  const z = k.front(0.05, EYE) - 0.16
  const temples = (y: number) => { for (const s of [-1, 1]) { const w = Math.abs(k.at((s * Math.PI) / 2, y)[0]) + 0.02; c.add(block(0.05, 0.075, 0.72, [s * w, y + s * 0.02, -0.34], { sides: 6 }), of('frame')).add(block(Math.max(0.08, w - 0.5), 0.075, 0.07, [s * (0.5 + w) / 2, y + s * 0.02, z + 0.05], { sides: 6 }), of('frame')) } }
  const rim = of('frame')
  if (kind === 'round' || kind === 'square' || kind === 'big' || kind === 'cat') {
    const [soft, w, h, thick] = { round: [2, 0.31, 0.32, 0.055], square: [4.4, 0.31, 0.28, 0.055], big: [2.7, 0.38, 0.37, 0.075], cat: [2.5, 0.33, 0.27, 0.07] }[kind]
    // a cat's eye runs out to the top of the outer side. side: which one that is
    const up = (p: number, q: number, side: number): [number, number] => { const k = kind === 'cat' ? Math.max(0, (p * side) / w) * Math.max(0, (q + h * 0.4) / (h * 1.4)) : 0; return [p + side * k * 0.1, q + k * 0.13] }
    const frame = (side: number) => { const [o, inner] = [new T.Shape(), new T.Path()]; const n = few(24, 12); for (let i = 0; i <= n; i++) { const a = (i / n) * Math.PI * 2; const [p, q] = up(...around(a, w, h, soft), side); const [r, s] = up(...around(a, w - thick, h - thick, soft), side); if (i) { o.lineTo(p, q); inner.lineTo(r, s) } else { o.moveTo(p, q); inner.moveTo(r, s) } } o.holes.push(inner); return new T.ExtrudeGeometry(o, { depth: 0.07, bevelEnabled: false }) }
    // they sit as straight as they did before somebody sat on them
    c.put({ turn: [0, 0, 0.04] }, () => { for (const { x, y } of EYES) c.add(frame(Math.sign(x)).translate(x * (kind === 'big' ? 1.26 : 1.1), EYE + y, z), rim); c.add(block(0.12, 0.06, 0.06, [0, EYE + 0.08, z + 0.03], { sides: 6 }), rim) })
    temples(EYE + 0.1)
  }
  if (kind === 'half') {
    // far down on the nose, to look over
    const n = few(12, 6)
    const edge = (w: number, h: number, top: number) => [[-w, top], ...Array.from({ length: n + 1 }, (_, i): [number, number] => { const a = Math.PI * (1 + i / n); return [Math.cos(a) * w, top + Math.sin(a) * h] }), [w, top]] as [number, number][]
    c.put({ turn: [0, 0, 0.04] }, () => { for (const { x } of EYES) { const o = new T.Shape(edge(0.28, 0.24, 0).map(([p, q]) => new T.Vector2(p, q))); o.holes.push(new T.Path(edge(0.225, 0.185, -0.05).map(([p, q]) => new T.Vector2(p, q)))); c.add(new T.ExtrudeGeometry(o, { depth: 0.07, bevelEnabled: false }).translate(x * 1.1, EYE - 0.13, z - 0.03), rim) } c.add(block(0.14, 0.055, 0.06, [0, EYE - 0.16, z], { sides: 6 }), rim) })
    temples(EYE - 0.12)
  }
  if (kind === 'shades') {
    c.put({ turn: [0, 0, -0.035] }, () => { for (const s of [-1, 1]) c.put({ size: [s, 1, 1] }, () => c.add(slab([[0.03, 1.32], [0.62, 1.36], [0.6, 1.02], [0.48, 0.86], [0.22, 0.86], [0.06, 1.02]], z, 0.1), of('frame')).add(slab([[0.36, 1.27], [0.46, 1.27], [0.33, 0.94], [0.23, 0.94]], z - 0.012, 0.02), lit('#5b6078'))); c.add(block(0.14, 0.09, 0.08, [0, 1.27, z + 0.05], { sides: 6 }), of('frame')) })
    temples(1.26)
  }
  if (kind === 'goggles') {
    // up on the forehead: whoever wears them the whole day has to see something in between
    const [y, off, tilt] = hatted ? [1.72, 0.18, -0.3] : [1.62, 0.12, -0.24]
    c.add(shell(k, { low: (a) => y - 0.08 - 0.1 * (1 - Math.cos(a)), high: (a) => y + 0.08 - 0.1 * (1 - Math.cos(a)), off, rows: 1 }), BLACK)
    for (const s of [-1, 1]) c.put({ x: s * 0.27, y: y + s * 0.025, z: k.front(s * 0.27, y) - off - 0.02, turn: [tilt, 0, 0] }, () => {
      c.add(disc(0.5, 0.42, [0, 0, -0.08], { deep: 0.24 }), hatted ? lit('#d9b25f') : of('hat')).add(disc(0.37, 0.3, [0, 0, -0.095]), lit('#7fd4e6')).add(slab([[-0.1, 0.1], [-0.02, 0.1], [-0.08, -0.09], [-0.14, -0.09]], -0.108, 0.02), UNDER)
      if (!rough) c.ink(Array.from({ length: 17 }, (_, i) => { const [p, q] = around((i / 16) * Math.PI * 2, 0.26, 0.22, 2.6); return [p, q, -0.09] as Corner }))
    })
  }
}
/** The head without anything on it: ears, a nose that isn't in the middle, and what the years have left under the eyes. */
function drawHead(c: Clay, face: Face, old: boolean, sight: Sight, nose: Looks['nose'] | 'beak' = SKULLS[face].nose) {
  const k = skulls[face]
  const { ear } = SKULLS[face]
  c.add(k.solid(few(20, 10), few(12, 7)), of('skin'))
  const big = old ? 1.3 : 1
  for (const s of [-1, 1]) { const y = 0.95 + s * ear; const x = k.at((s * Math.PI) / 2, 0.95)[0]; c.put({ x: x + s * 0.03, y, z: 0.05, turn: [0, 0, -s * 0.16] }, () => { c.add(block(0.15, 0.36 * big, 0.24 * big, [0, 0, 0], { sides: 10, bevel: 0.06, soft: 2.6 }), of('skin')); if (!rough) c.ink([[s * 0.085, 0.09 * big, 0.04], [s * 0.09, 0.07 * big, -0.05], [s * 0.09, -0.04, -0.03], [s * 0.085, -0.07 * big, 0.03]]) })}
  const f = (x: number, y: number, off = 0.0): Corner => [x, y, k.front(x, y) - off]
  const tip = of('skin', 0.9)
  if (nose === 'hook') c.add(worm([f(0, 0.98, -0.03), f(0.03, 0.86, 0.14), f(0.05, 0.7, 0.13), f(0.05, 0.64, 0.02)], [0.05, 0.085, 0.085, 0.05], { sides: 7, steps: 6 }), tip)
  if (nose === 'droop') c.add(worm([f(0, 0.95, -0.02), f(0.025, 0.8, 0.12), f(0.05, 0.63, 0.17)], [0.05, 0.085, 0.1], { sides: 7, steps: 5 }), tip).add(lump(0.21, 0.19, 0.2, f(0.055, 0.62, 0.16)), tip)
  if (nose === 'bump') c.add(lump(0.27, 0.2, 0.3, f(-0.045, 0.76, 0.05), 10), tip)
  if (nose === 'point') c.add(worm([f(0, 0.94, -0.02), f(-0.02, 0.8, 0.08), f(-0.05, 0.75, 0.3)], [0.05, 0.095, 0.03], { sides: 7, steps: 5 }), tip)
  if (nose === 'broken') c.add(worm([f(0.01, 0.98, -0.02), f(0.05, 0.86, 0.12), f(-0.035, 0.7, 0.15)], [0.06, 0.075, 0.1], { sides: 7, steps: 5 }), tip).add(lump(0.25, 0.17, 0.18, f(-0.035, 0.69, 0.09)), tip)
  if (nose === 'button') c.add(worm([f(0, 0.92, -0.03), f(0.008, 0.82, 0.04), f(0.012, 0.75, 0.09)], [0.035, 0.055, 0.07], { sides: 7, steps: 4 }), tip).add(lump(0.17, 0.15, 0.17, f(0.012, 0.745, 0.08)), tip)
  if (nose === 'potato') c.add(lump(0.34, 0.28, 0.34, f(0.05, 0.74, 0.08), 10), tip)
  if (nose === 'beak') c.add(worm([f(0, 1.0, -0.03), f(-0.02, 0.86, 0.13), f(-0.035, 0.73, 0.4), f(-0.03, 0.75, 0.47)], [0.055, 0.115, 0.08, 0.03], { sides: 8, steps: 7 }), tip)
  if (rough) return
  const under = (n: number, r: number, from: number, to: number) => c.ink(Array.from({ length: 8 }, (_, i) => { const a = from + ((to - from) * i) / 7; const e = sight[n]; return f(e.x + Math.sin(a) * e.r * r, EYE + e.y - Math.cos(a) * e.r * r, 0.012) }))
  // one line, for whoever has earned it: two under each eye look like a long night
  if (old || nose === 'droop') under(1, 1.27, -0.1, 0.7)
  if (old) {
    for (const s of [-1, 1]) for (const [y, up] of [[1.2, 0.07], [1.1, -0.03]]) { const x = Math.abs(sight[s > 0 ? 1 : 0].x) + sight[s > 0 ? 1 : 0].r; c.ink([f(s * (x + 0.05), y, 0.012), f(s * (x + 0.13), y + up, 0.012)]) }
    // whoever went white has seen a few things by then
    c.ink([f(-0.34, 1.68, 0.012), f(-0.08, 1.71, 0.012), f(0.22, 1.67, 0.012)], [f(-0.22, 1.79, 0.012), f(0.05, 1.81, 0.012), f(0.3, 1.77, 0.012)])
    for (const s of [-1, 1]) c.ink([f(s * 0.24, 0.68, 0.012), f(s * 0.38, 0.55, 0.012), f(s * 0.4 + 0.01, 0.38, 0.012)])
  }
}
function drawEarrings(c: Clay, k: Egg, ear: number, kind: NonNullable<Looks['earrings']>) {
  for (const s of [-1, 1]) {
    const y = 0.76 + s * ear
    const x = s * (Math.abs(k.at((s * Math.PI) / 2, 0.95)[0]) + 0.13)
    c.add(lump(0.09, 0.09, 0.09, [x, y, 0.0], 8), of('metal'))
    if (kind === 'hoops') c.add(new T.TorusGeometry(0.15, 0.024, few(6, 4), few(16, 8)).rotateY(Math.PI / 2 - s * 0.5).translate(x + s * 0.02, y - 0.17, 0), of('metal'))
    if (kind === 'drops') c.add(worm([[x, y, 0], [x + s * 0.015, y - 0.12, 0]], [0.016, 0.016], { sides: 4, steps: 2 }), of('metal')).add(loft([[y - 0.34, 0.03, 0.03, 0, x + s * 0.02], [y - 0.28, 0.066, 0.05, 0, x + s * 0.02], [y - 0.12, 0.02, 0.02, 0, x + s * 0.02]], { sides: 8, soft: 2 }), of('metal'))
  }
}
/** Through the lower lip, on one side or on both. off: how far a beard comes out in front of it. */
function drawLiprings(c: Clay, k: Egg, kind: NonNullable<Looks['lipring']>, off: number) {
  for (const s of kind === 'pair' ? [-1, 1] : [1]) { const x = 0.015 + s * 0.17; c.add(new T.TorusGeometry(0.052, 0.017, few(6, 4), few(14, 8)).rotateY(Math.PI / 2 - s * 0.35).translate(x, MOUTH - 0.085, k.front(x, MOUTH - 0.085) - off - 0.035), of('metal')) }
}
type Low = 0 | 0.03 | 0.13 // how far a beard is in front of the lips
const eyeAt = (k: Egg, i: number, sight: Sight): Corner => { const { x, y } = sight[i]; return [x, EYE + y, k.front(x * 0.9, EYE) + 0.035] }
/** How far the skull falls back beside the middle of an eye. The eye goes along, or from the side it looks like half a pair of goggles. */
const wrapOf = (k: Egg, i: number, sight: Sight) => { const at = sight[i].x * 0.9; const mid = k.front(at, EYE); return (x: number) => Math.min(0.3, (k.front(at + (x - sight[i].x) * 0.96, EYE) - mid) * 0.95) }
const [DEEP, EDGE] = [0.66, 0.026]
/** The whites of the eyes, plain and round. What moves in front of them is in face.ts. */
const drawEyes = (c: Clay, k: Egg, sight: Sight) => { for (const i of [0, 1]) { const { r } = sight[i]; const [x, y, z] = eyeAt(k, i, sight); const back = wrapOf(k, i, sight); const ball = (n: number, deepness: number) => { const g = new T.SphereGeometry(n, few(16, 8), few(10, 5)).scale(1, 1, deepness).translate(x, y, z); const p = g.getAttribute('position'); for (let j = 0; j < p.count; j++) p.setZ(j, p.getZ(j) + back(p.getX(j))); return g }; c.add(ball(r + EDGE, 0.12), BLACK).add(ball(r, DEEP), WHITE) } }

// ---------- clothes ----------
/** Arms and legs get wider a little more slowly than the body does. */
const fatOf = (wide: number) => (wide > 1 ? 1 + (wide - 1) * 0.83 : wide)
const fat = (rings: Ring[], k: number): Ring[] => rings.map(([y, w, d, z = 0, x = 0]) => [y, w * k, d * k, z, x])
const LEG = (c: Clay, w: Look) => {
  const f = fatOf(w.wide) * (1 + w.shape * 0.06)
  const cloth = of(w.skirt ? 'skin' : 'trousers')
  if (w.low === 'trousers') return void c.add(loft(fat([[0.16, 0.13, 0.15], [0.02, 0.2, 0.215], [-0.5, 0.175, 0.19], [-1.05, 0.145, 0.155], [-1.26, 0.13, 0.135]], f)), cloth)
  if (w.low === 'leggings') return void c.add(loft(fat([[0.12, 0.13, 0.145], [0, 0.185, 0.2], [-0.6, 0.142, 0.154], [-1.05, 0.114, 0.124], [-1.26, 0.104, 0.11]], f)), cloth)
  c.add(loft(fat([[0.1, 0.12, 0.13], [0, 0.17, 0.18], [-0.6, 0.13, 0.14], [-1.05, 0.105, 0.115], [-1.24, 0.095, 0.1]], f)), of('skin'))
  if (w.skirt) return
  const leg = fat([[0.12, 0.14, 0.16], [0, 0.21, 0.225], [-0.5, 0.215, 0.23], [-0.86, 0.225, 0.24]], f)
  c.add(loft(leg), cloth)
  if (!rough) c.ink(line(leg[3]))
}
const SHIN = (c: Clay, w: Look, k: number) => {
  const f = fatOf(w.wide)
  const boots = w.shoe === 'boots'
  if (boots) {
    // up to under the knee, whatever is worn with them goes in
    const shaft = fat([[-1.16, 0.115, 0.135, 0.01], [-1.0, 0.118, 0.135, 0.01], [-0.62, 0.158, 0.178, 0.015], [-0.44, 0.166, 0.184, 0.015], [-0.4, 0.15, 0.168, 0.015]], f)
    c.add(loft(shaft), of('shoes'))
    if (!rough) c.ink(line(shaft[3]))
  }
  if (w.low !== 'trousers') {
    const tight = w.low === 'leggings'
    c.add(loft(fat([[0.1, 0.09, 0.1], [0, 0.105, 0.115], [-0.35, 0.105, 0.125, 0.015], [-0.95, 0.07, 0.075], [-1.14, 0.07, 0.075]], f)), of('skin'))
    if (tight) { const l = fat([[0.12, 0.1, 0.11], [0, 0.114, 0.124], [-0.35, 0.114, 0.134, 0.015], [-0.9, 0.082, 0.088], [-0.95, 0.084, 0.09]], f); c.add(loft(l), of('trousers')); if (!rough && !boots) c.ink(line(l[4])) }
    if (w.shoe !== 'sneakers') return
    // one sock is always lower than the other
    const y = k > 0 ? -0.62 : -0.8
    c.add(loft(fat([[y, 0.105, 0.115], [y - 0.05, 0.112, 0.122], [y - 0.09, 0.1, 0.11], [-1.14, 0.085, 0.1]], f)), UNDER)
  } else if (boots) c.add(loft(fat([[0.12, 0.11, 0.12], [0, 0.146, 0.157], [-0.35, 0.145, 0.16], [-0.44, 0.15, 0.165], [-0.5, 0.12, 0.13]], f)), of('trousers'))
  else {
    const cuff = fat([[-0.86, 0.15, 0.16], [-1.0, 0.17, 0.185], [-1.12, 0.165, 0.18], [-1.17, 0.185, 0.2, -0.01], [-1.21, 0.18, 0.195, -0.01]], f)
    c.add(loft([...fat([[0.12, 0.11, 0.12], [0, 0.146, 0.157], [-0.4, 0.14, 0.155]], f), ...cuff]), of('trousers'))
    if (!rough) c.ink(line(cuff[3]), line(cuff[1]).slice(2, 9))
  }
}
const SHOE = (c: Clay, kind: NonNullable<Looks['footwear']> = 'sneakers') => {
  if (kind === 'flats' || kind === 'heels') {
    // the foot is in it, and shows. On heels it stands on its toes, as far as an ankle that stays where it is lets it
    const up = kind === 'heels' ? 0.12 : 0
    const slope = (z: number) => up * Math.min(1, Math.max(0, (z + 0.3) / 0.28)) ** 1.3
    const lift = (g: T.BufferGeometry[]) => pull(g, (x, y, z) => [x, y + slope(z) * between((-1.1 - y) / 0.06), z])
    c.add(loft([[-1.27, 0.1, 0.24, -0.09], [-1.2, 0.11, 0.24, -0.09], [-1.12, 0.09, 0.13, -0.0], [-1.0, 0.072, 0.08, 0]], { soft: 2.3 }), of('skin'))
    const sole: Ring[] = [[-1.32, 0.115, 0.33, -0.13], [-1.29, 0.125, 0.345, -0.13]]
    c.add(lift(loft([...sole, [-1.27, 0.12, 0.34, -0.13]], { soft: 2.2 })), of('sole')).add(lift(loft([[-1.28, 0.122, 0.34, -0.13], [-1.23, 0.128, 0.335, -0.125], [-1.19, 0.118, 0.27, -0.09], [-1.19, 0.105, 0.17, -0.02]], { soft: 2.2 })), of('shoes'))
    // open on top: the toes are covered, and the heel is
    c.add(loft([[-1.26, 0.118, 0.13, -0.32], [-1.19, 0.105, 0.115, -0.31], [-1.15, 0.07, 0.08, -0.29]], { soft: 2.2 }), of('shoes')).add(loft([[-1.24 + up * 0.5, 0.1, 0.07, 0.11], [-1.08, 0.088, 0.06, 0.1], [-1.06, 0.07, 0.045, 0.1]], { soft: 2.3 }), of('shoes'))
    if (up) c.add(loft([[-1.32, 0.036, 0.038, 0.14], [-1.24, 0.04, 0.042, 0.13], [-1.16, 0.075, 0.08, 0.1]], { soft: 2.2, sides: 10 }), of('shoes', 0.8))
    if (!rough) { c.ink(line(sole[1], { soft: 2.2 }).map(([x, y, z]): Corner => [x, y + slope(z), z])); if (!up) c.add(lump(0.09, 0.05, 0.05, [0, -1.145, -0.35]), of('sole')) }
    return
  }
  if (kind === 'boots') {
    const sole: Ring[] = [[-1.32, 0.15, 0.345, -0.13], [-1.31, 0.16, 0.355, -0.13], [-1.27, 0.16, 0.35, -0.13]]
    c.add(loft(sole, { soft: 2.4 }), of('sole')).add(loft([[-1.27, 0.15, 0.34, -0.13], [-1.2, 0.15, 0.325, -0.12], [-1.12, 0.135, 0.24, -0.06], [-1.02, 0.125, 0.15, 0.0], [-0.94, 0.12, 0.138, 0.01]], { soft: 2.4 }), of('shoes'))
    if (!rough) c.ink(line(sole[2], { soft: 2.4 }))
    return
  }
  const sole: Ring[] = [[-1.32, 0.16, 0.36, -0.15], [-1.31, 0.175, 0.375, -0.15], [-1.25, 0.175, 0.37, -0.15]]
  c.add(loft(sole, { soft: 2.4 }), of('sole')).add(loft([[-1.25, 0.165, 0.355, -0.15], [-1.18, 0.165, 0.345, -0.14], [-1.1, 0.145, 0.27, -0.08], [-1.02, 0.125, 0.17, -0.0]], { soft: 2.4 }), of('shoes'))
  if (rough) return
  c.ink(line(sole[2], { soft: 2.4 }))
  c.add(block(0.13, 0.03, 0.17, [0, 0, 0], { sides: 8 }).map((g) => g.rotateX(-0.5).translate(0, -1.075, -0.25)), of('sole'))
}
const UPPER = (c: Clay, w: Look, k: number) => {
  const f = w.arm
  const sleeve = w.top === 'jacket' ? UNDER : of('cloth')
  const arm: Ring[] = [[0.13, 0.05, 0.07, 0, -k * 0.05], [0.07, 0.11, 0.125, 0, -k * 0.02], [-0.08, 0.145, 0.16], [-0.4, 0.13, 0.145]]
  if (w.top === 'tank' || w.top === 'sundress') return void c.add(loft(fat([[0.12, 0.045, 0.06, 0, -k * 0.05], [0.06, 0.1, 0.11, 0, -k * 0.02], [-0.08, 0.122, 0.13], [-0.4, 0.098, 0.108], [-0.75, 0.085, 0.095], [-0.94, 0.07, 0.078]], f)), of('skin'))
  // gathered at the shoulder
  if (w.top === 'blouse') { c.add(loft(fat([[0.15, 0.06, 0.08, 0, -k * 0.05], [0.1, 0.14, 0.155, 0, -k * 0.01], [-0.08, 0.182, 0.19], [-0.3, 0.165, 0.175], [-0.6, 0.128, 0.14], [-0.94, 0.11, 0.12]], f)), sleeve); return }
  if (w.long) { c.add(loft(fat([...arm, [-0.8, 0.118, 0.13], [-0.94, 0.09, 0.1]], f)), sleeve); return }
  const cuff = fat([[-0.4, 0.155, 0.17], [-0.46, 0.165, 0.18]], f)
  c.add(loft([...fat(arm.slice(0, 3), f), ...cuff]), sleeve).add(loft(fat([[-0.3, 0.09, 0.1], [-0.75, 0.085, 0.095], [-0.94, 0.07, 0.078]], f)), of('skin'))
  if (w.top === 'stripes') c.add(loft(fat([[-0.13, 0.152, 0.166], [-0.26, 0.156, 0.171]], f)), UNDER)
  if (!rough) c.ink(line(cuff[1]))
}
/** hand: whether there is one at the end of it. One that is closed around something is drawn with that. */
const LOWER = (c: Clay, w: Look, k: number, hand = true) => {
  const f = w.arm
  if (w.long) {
    if (w.top === 'blouse' || w.top === 'gown') {
      // wide, and gathered at the wrist, or wide and left at that
      const open = w.top === 'gown'
      const l = fat(open ? [[-0.62, 0.17, 0.19], [-0.6, 0.175, 0.195], [-0.3, 0.13, 0.14], [0, 0.115, 0.125], [0.09, 0.08, 0.09]] : [[-0.56, 0.11, 0.12], [-0.5, 0.15, 0.16], [-0.3, 0.155, 0.165], [0, 0.12, 0.13], [0.09, 0.08, 0.09]], f)
      c.add(loft(l), of('cloth'))
      const cuff = fat([[-0.68, 0.088, 0.1], [-0.66, 0.1, 0.112], [-0.56, 0.1, 0.112]], f)
      if (!open) c.add(loft(cuff), of('cloth', 0.86))
      if (!rough) c.ink(line(open ? l[1] : cuff[1]))
    } else {
    // sleeves for somebody with longer arms, one of them pushed up
    const y = k < 0 && w.top !== 'jacket' ? 0.1 : 0
    const cuff = fat([[-0.46 + y, 0.115, 0.125], [-0.48 + y, 0.14, 0.15], [-0.6 + y, 0.14, 0.15], [-0.62 + y, 0.12, 0.13]], f)
    c.add(loft(fat([[0.09, 0.08, 0.09], [0, 0.118, 0.13], [-0.46 + y, 0.12, 0.13]], f)), w.top === 'jacket' ? UNDER : of('cloth')).add(loft(cuff), w.top === 'jacket' ? of('trousers') : of('cloth', 0.86))
    if (!rough) c.ink(line(cuff[1]))
    }
  }
  c.add(loft(fat([[0.07, 0.06, 0.07], [0, 0.085, 0.092], [-0.4, 0.075, 0.085], [-0.68, 0.055, 0.07]], w.long ? 0.95 : f)), of('skin'))
  if (!hand) return
  if (rough) return void c.add(loft([[-0.62, 0.05, 0.07], [-0.78, 0.07, 0.12], [-1.0, 0.06, 0.11], [-1.08, 0.04, 0.07]]), of('skin'))
  c.add(loft([[-0.62, 0.05, 0.066], [-0.7, 0.066, 0.1], [-0.84, 0.07, 0.125], [-0.9, 0.055, 0.115]], { sides: 10 }), of('skin'))
  // three fingers with joints in them, and a thumb: nobody misses the fourth
  for (const [t, long] of [[-1, 0.27], [0, 0.31], [1, 0.25]]) c.add(worm([[0, -0.86, t * 0.082], [k * 0.012, -0.89 - long * 0.5, t * 0.098], [-k * 0.05, -0.88 - long, t * 0.088]], [0.042, 0.041, 0.026], { sides: 6, steps: 4 }), of('skin'))
  c.add(worm([[0, -0.7, -0.06], [-k * 0.02, -0.8, -0.165], [-k * 0.05, -0.95, -0.185]], [0.045, 0.045, 0.028], { sides: 6, steps: 4 }), of('skin'))
}
type Look = Pick<Looks, 'top'> & { wide: number; shape: number; chest: number; /** How thick its arms are. */ arm: number; /** What is on the legs: a dress is one, too. */ low: Looks['bottom'] | 'dress'; shoe: NonNullable<Looks['footwear']>; skirt: boolean; long: boolean }
function BODY(c: Clay, w: Look, over: (y: number, off?: number) => Ring) {
  const { top } = w
  const wide = fatOf(w.wide)
  const [shirt, trousers] = [of('shirt'), of('trousers')]
  const ink = (...l: Corner[][]) => { if (!rough) c.ink(...l) }
  const wrap = (...rows: [number, number][]) => rows.map(([y, off]) => over(y, off))
  const front = (y: number, off = 0) => { const r = over(y, off); return r[3]! - r[2] }
  /** No hem is level, once one has sat down in it. */
  const hang = (g: T.BufferGeometry[], below: number, by = 0.12) => pull(g, (x, y, z) => [x, y < below ? y + x * by + z * by * 0.6 : y, z])
  const hung = (l: Corner[], by = 0.12) => l.map(([x, y, z]): Corner => [x, y + x * by + z * by * 0.6, z])
  c.add(loft(wrap([2.24, 0], [2.36, 0], [2.62, 0], [2.9, 0]), { sides: 16 }), w.low === 'dress' ? shirt : trousers)
  if (top === 'shirt' || top === 'stripes' || top === 'tee') {
    const all = wrap([2.4, 0.03], [2.44, 0.05], [2.7, 0.045], [3.0, 0.04], [3.26, 0.035], [3.5, 0.03], [3.7, 0.026], [3.86, 0.022], [4.06, 0.022], [4.22, 0.022], [4.32, 0.01])
    c.add(hang(loft(all, { sides: 18 }), 2.6), shirt)
    ink(hung(line(all[1], { sides: 22 })))
    if (top === 'stripes') for (const y of [2.72, 3.08, 3.44, 3.8]) c.add(loft(wrap([y, 0.058], [y + 0.17, 0.05]), { sides: 18 }), UNDER)
    if (top === 'tee') {
      // from the hip on one side up to the shoulder on the other, in a deeper shade of what is worn below
      const edge = (x: number) => Math.max(2.5, Math.min(4.12, 3.2 - x * 1.5))
      const rows = [2.42, 2.7, 3.0, 3.26, 3.5, 3.7, 3.86, 4.06, 4.14]
      const size = (y: number) => over(y, y < 2.6 ? 0.062 : 0.05)
      c.add(hang(pull(loft(rows.map(size), { sides: 40 }), (x, y, z) => {
        const [a, b] = [size(y), size(Math.min(y, edge(x)))]
        const to = Math.min(y, edge(x))
        return [((x - (a[4] ?? 0)) / a[1]) * b[1] + (b[4] ?? 0), to, ((z - (a[3] ?? 0)) / a[2]) * b[2] + (b[3] ?? 0)]
      }), 2.6), of('trousers', 0.72))
    }
    if (top === 'shirt' && !rough) {
      // a collar of which one side is still up
      const z = front(4.2, 0.02)
      for (const s of [-1, 1]) c.put({ x: s * 0.02, y: 4.3, z: z + 0.01, turn: [0.35, s * -0.35, s > 0 ? 0.34 : -0.05], size: [s, 1, 1] }, () => { const p: [number, number][] = [[0, 0.02], [0.2, 0.1], [0.25, -0.05], [0.12, -0.19]]; c.add(slab(p, -0.03, 0.045), of('shirt', 0.86)).ink([...p, p[0]].map(([x, y]): Corner => [x, y, -0.035])) })
      ink([2.6, 3.0, 3.5, 4.0].map((y): Corner => [0.02, y, front(y, 0.05)]))
      for (const y of [2.8, 3.25, 3.7]) c.add(disc(0.055, 0.055, [0.05, y, front(y, 0.05)], { soft: 2, sides: 7, deep: 0.03 }), UNDER)
    } else c.add(loft(wrap([4.2, 0.03], [4.24, 0.04], [4.34, 0.035], [4.37, 0.015])), of(top === 'stripes' ? 'shirt' : 'shirt', 0.8))
  }
  if (top === 'dress') {
    const [, hw, hd] = over(2.55, 0.05)
    const flare: Ring[] = [[1.42, Math.max(0.58 * wide, hw + 0.06), Math.max(0.5, hd + 0.05)], [1.47, Math.max(0.59 * wide, hw + 0.07), Math.max(0.51, hd + 0.06)], [1.78, Math.max(0.545 * wide, hw + 0.05), Math.max(0.465, hd + 0.04)], [2.1, Math.max(0.5 * wide, hw + 0.02), Math.max(0.42, hd + 0.02)], ...wrap([2.62, 0.05], [3.0, 0.02], [3.26, 0.02], [3.5, 0.02], [3.7, 0.02], [3.86, 0.018], [4.06, 0.015], [4.2, 0.01])]
    c.add(hang(loft(flare, { open: true, sides: 20 }), 2.0, 0.07), shirt)
    ink(hung(line(flare[1], { sides: 22 }), 0.07))
    const sash = wrap([2.94, 0.04], [2.97, 0.055], [3.1, 0.045], [3.13, 0.025])
    c.add(loft(sash, { sides: 18 }), of('shirt', 0.7))
    ink(line(sash[1]))
    if (!rough) { const z = front(3.03, 0.05); c.add(worm([[0.2, 3.03, z + 0.02], [0.26, 2.8, z - 0.04], [0.2, 2.55, z - 0.04]], [0.05, 0.045, 0.03]), of('shirt', 0.7)).add(worm([[0.2, 3.03, z + 0.02], [0.36, 2.86, z], [0.4, 2.68, z - 0.02]], [0.05, 0.045, 0.03]), of('shirt', 0.7)).add(lump(0.14, 0.14, 0.1, [0.2, 3.04, z]), of('shirt', 0.7)) }
  }
  /** Rings from a hem that far out up to the widest of the hips. */
  const flaring = (hem: number, w: number, d: number, ys: number[]): Ring[] => {
    const [, hw, hd, hz] = over(2.55, 0.05)
    const [ew, ed] = [Math.max(w * wide, hw + 0.1), Math.max(d, hd + 0.08)]
    return [[hem, ew - 0.006, ed - 0.006], ...[hem + 0.05, ...ys].map((y): Ring => { const k = between((y - hem - 0.05) / (2.4 - hem)) ** 0.85; return [y, ew + (hw - ew) * k, ed + (hd - ed) * k, hz! * k] })]
  }
  /** A skirt, from the hips to its hem, with folds in it if somebody ironed them. */
  const skirt = (color: T.Color, hem: number, w: number, d: number, folds: boolean) => {
    const rows: Ring[] = [...flaring(hem, w, d, hem < 1.2 ? [0.95, 1.3, 1.7, 2.1, 2.36] : [1.85, 2.1, 2.36]), ...wrap( [2.62, 0.022], [2.9, 0.014], [3.02, 0.01])]
    c.add(hang(loft(rows, { open: true, sides: 22 }), 2, 0.05), color)
    ink(hung(line(rows[1], { sides: 22 }), 0.05))
    if (folds) for (const a of [-2.6, -1.9, -1.15, -0.45, 0.4, 1.1, 1.8, 2.55]) ink(rows.slice(1, -2).map((r): Corner => { const [x, z] = around(a, r[1] + 0.012, r[2] + 0.012, 2.6); return [x, r[0], z + (r[3] ?? 0)] }))
  }
  if (w.low === 'skirt') skirt(trousers, 1.6, 0.62, 0.54, true)
  if (w.low === 'longskirt') skirt(trousers, 0.62, 0.68, 0.6, true)
  if (top === 'blouse') {
    // tucked in, with a round collar and a bow
    c.add(loft(wrap([2.7, 0.018], [2.8, 0.03], [3.0, 0.03], [3.26, 0.028], [3.5, 0.026], [3.7, 0.024], [3.86, 0.02], [4.06, 0.02], [4.22, 0.02], [4.34, 0.012]), { sides: 18 }), shirt)
    if (!rough) {
      const z = front(4.2, 0.02)
      for (const s of [-1, 1]) c.put({ x: s * 0.015, y: 4.3, z: z + 0.01, turn: [0.4, s * -0.35, 0], size: [s, 1, 1] }, () => { const p: [number, number][] = [[0, 0.03], [0.2, 0.08], [0.27, -0.03], [0.22, -0.13], [0.11, -0.16], [0.02, -0.1]]; c.add(slab(p, -0.03, 0.045), UNDER).ink([...p, p[0]].map(([x, y]): Corner => [x, y, -0.035])) })
      const at = front(4.08, 0.05)
      for (const s of [-1, 1]) c.add(worm([[0, 4.12, at], [s * 0.1, 4.17, at - 0.03], [s * 0.15, 4.1, at - 0.02], [0, 4.11, at]], [0.03, 0.045, 0.045, 0.03], { sides: 5 }), of('shirt', 0.7)).add(worm([[0, 4.11, at], [s * 0.06, 3.96, at + 0.0], [s * 0.09, 3.8, front(3.8, 0.04)]], [0.03, 0.04, 0.02], { sides: 5 }), of('shirt', 0.7))
      ink([3.0, 3.3, 3.5, 3.7].map((y): Corner => [0.01, y, front(y, 0.04)]))
      for (const y of [3.1, 3.38, 3.62]) c.add(disc(0.045, 0.045, [0.03, y, front(y, 0.035)], { soft: 2, sides: 7, deep: 0.03 }), UNDER)
    }
  }
  if (top === 'tank' || top === 'sundress') {
    const tank = top === 'tank'
    // what it leaves of the shoulders
    c.add(loft(wrap([3.6, 0.004], [3.86, 0.004], [4.0, 0.004], [4.16, 0.004], [4.32, 0.004], [4.44, 0]), { sides: 16 }), of('skin'))
    const out = wrap([tank ? 2.7 : 2.9, 0.018], [3.02, 0.024], [3.26, 0.024], [3.5, 0.022], [3.7, 0.02], [3.84, 0.018], [3.87, 0.01])
    c.add(loft(out, { sides: 18 }), shirt)
    ink(line(out[5]))
    const thick = tank ? 0.055 : 0.03
    for (const s of [-1, 1]) { const x = s * 0.2 * wide * (1 - 0.12 * w.shape); const at = (y: number, back: boolean) => { const r = over(y, 0.022); return r[3]! + (back ? 1 : -1) * r[2] * Math.max(0, 1 - Math.abs(x / r[1]) ** 2.6) ** (1 / 2.6) }
      c.add(worm([[x, 3.8, at(3.8, false)], [x, 4.0, at(4.0, false)], [x, 4.27, over(4.2)[3]!], [x, 4.0, at(4.0, true)], [x, 3.8, at(3.8, true)]], [thick, thick, thick, thick, thick], { sides: 6, steps: 10, flat: tank ? 0.5 : 0.8 }), shirt) }
  }
  if (top === 'sundress') {
    skirt(shirt, 1.62, 0.6, 0.56, false)
    const band = wrap([2.92, 0.03], [2.95, 0.045], [3.04, 0.04], [3.07, 0.025])
    c.add(loft(band, { sides: 18 }), of('shirt', 0.7))
    ink(line(band[1]))
    // a pale edge at the hem
    const edge: Ring[] = [[1.67, 0.614 * wide, 0.574], [1.76, 0.6 * wide, 0.56]]
    c.add(hang(loft(edge, { open: true, thick: 0.02, sides: 22 }), 2, 0.05), UNDER)
  }
  if (top === 'gown') {
    const flare: Ring[] = [...flaring(0.42, 0.68, 0.62, [0.8, 1.1, 1.4, 1.7, 2.05, 2.36]), ...wrap([2.62, 0.04], [3.0, 0.018], [3.26, 0.018], [3.5, 0.018], [3.7, 0.018], [3.86, 0.016], [4.0, 0.014], [4.1, 0.008])]
    c.add(loft(wrap([3.8, 0.002], [4.06, 0.004], [4.2, 0.004], [4.32, 0.004], [4.44, 0]), { sides: 16 }), of('skin')).add(hang(loft(flare, { open: true, sides: 22 }), 1.9, 0.05), shirt)
    ink(hung(line(flare[1], { sides: 22 }), 0.05), line(flare.at(-2)!))
    // folds rise from the hem, none as high as the next, and lean to where the hip is
    for (const [a, high] of [[-2.7, 5], [-1.95, 3], [-1.1, 6], [-0.62, 3], [0.18, 4], [0.95, 6], [1.6, 3], [2.4, 5]]) ink(hung(flare.slice(1, 1 + high).map((r, i): Corner => { const [x, z] = around(a * (1 - i * 0.03), r[1] + 0.012, r[2] + 0.012, 2.6); return [x, r[0], z + (r[3] ?? 0)] }), 0))
    // the same darker cloth as its sash, along the hem
    const hemline = flaring(0.42, 0.68, 0.62, [0.62])
    c.add(hang(loft([1, 2].map((i): Ring => [hemline[i][0], hemline[i][1] + 0.012, hemline[i][2] + 0.012, hemline[i][3] ?? 0]), { open: true, thick: 0.02, sides: 22 }), 1.9, 0.05), of('shirt', 0.7))
    const sash = wrap([2.9, 0.03], [2.93, 0.046], [3.1, 0.042], [3.13, 0.024])
    c.add(loft(sash, { sides: 18 }), of('shirt', 0.7))
    ink(line(sash[1]))
  }
  if ((top === 'blouse' || top === 'tank')) {
    const belt = wrap([2.72, 0.028], [2.74, 0.042], [2.86, 0.04], [2.88, 0.028])
    c.add(loft(belt, { sides: 18 }), of('trousers', 0.72))
    ink(line(belt[2]))
    if (!rough && w.low === 'trousers') c.add(disc(0.13, 0.11, [0, 2.8, front(2.8, 0.045)], { soft: 3, deep: 0.03 }), of('metal'))
  }
  if (top === 'hoodie') {
    const all = wrap([2.5, 0.07], [2.75, 0.085], [3.1, 0.07], [3.3, 0.065], [3.5, 0.06], [3.7, 0.052], [3.86, 0.045], [4.06, 0.04], [4.22, 0.04], [4.34, 0.02])
    const rib = wrap([2.36, 0.03], [2.38, 0.055], [2.52, 0.055], [2.55, 0.05])
    c.add(loft(all, { sides: 18 }), shirt).add(loft(rib, { sides: 18 }), of('shirt', 0.86))
    ink(line(rib[2], { sides: 22 }))
    // the hood lies on the back like a bag that somebody forgot, and comes around to the front
    const z = over(4.2)[3]!
    c.add(pull(loft([[3.84, 0.24, 0.13, z + 0.24], [3.98, 0.34, 0.25, z + 0.14], [4.16, 0.36, 0.32, z + 0.07], [4.32, 0.32, 0.31, z + 0.05], [4.42, 0.25, 0.26, z + 0.04], [4.42, 0.25, 0.26, z + 0.04], [4.3, 0.17, 0.18, z]], { sides: 18 }), (x, y, q) => [x, y + x * 0.09, q]), shirt)
    if (rough) return
    ink(line([4.36, 0.315, 0.31, z + 0.05]).map(([x, y, q]): Corner => [x, y + x * 0.09, q]))
    const p = front(2.8, 0.085)
    const pocket: [number, number][] = [[-0.25, 2.56], [0.25, 2.56], [0.25, 2.72], [0.16, 2.96], [-0.16, 2.96], [-0.25, 2.72]]
    c.add(slab(pocket, p - 0.03, 0.12), of('shirt', 0.86)).ink(pocket.slice(2).map(([x, y]): Corner => [x, y, p - 0.04]))
    // one string got away through the hole years ago, nearly
    c.add(worm([[-0.09, 4.2, z - 0.28], [-0.1, 4.0, front(4, 0.06)], [-0.08, 3.66, front(3.66, 0.07)]], [0.018, 0.018, 0.028], { sides: 5 }), UNDER).add(worm([[0.1, 4.2, z - 0.28], [0.11, 4.08, front(4.05, 0.06)], [0.1, 3.98, front(3.98, 0.06)]], [0.018, 0.018, 0.028], { sides: 5 }), UNDER)
  }
  if (top === 'jacket') {
    c.add(loft(wrap([2.5, 0.01], [3.0, 0.015], [3.26, 0.014], [3.5, 0.012], [3.7, 0.011], [3.86, 0.01], [4.06, 0.01], [4.22, 0.015], [4.34, 0.012]), { sides: 16 }), of('trousers', 1, 0.62))
    const gap = 0.42
    const out = wrap([2.62, 0.07], [3.0, 0.08], [3.26, 0.07], [3.5, 0.06], [3.7, 0.055], [3.86, 0.05], [4.06, 0.045], [4.2, 0.045])
    const rib = wrap([2.42, 0.05], [2.44, 0.07], [2.6, 0.07], [2.63, 0.06])
    c.add(loft(out, { gap, thick: 0.05, sides: 18 }), shirt).add(loft(rib, { gap, thick: 0.05, sides: 18 }), trousers)
    ink(line(rib[2], { gap }))
    const z = over(4.3)[3]!
    c.add(pull(loft([[4.12, 0.28 * wide, 0.27, z], [4.26, 0.26, 0.25, z], [4.4, 0.24, 0.24, z]], { gap: 0.45, thick: 0.05 }), (x, y, q) => [x, y + x * 0.12, q]), trousers)
    if (rough) return
    for (const s of [-1, 1]) ink([2.62, 3.0, 3.5, 3.9, 4.15].map((y): Corner => { const r = over(y, 0.07); const [x, q] = around(s * gap, r[1], r[2], 2.6); return [x, y, q + r[3]! - 0.02] }))
    // a letter for something one was never on the team of
    c.add(slab([[0.2, 3.54], [0.32, 3.55], [0.31, 3.74], [0.19, 3.73]].map(([x, y]): [number, number] => [x * wide, y]), front(3.62, 0.055) + 0.02, 0.06), UNDER)
  }
  if (top === 'coat') {
    c.add(loft(wrap([2.4, 0.02], [2.7, 0.025], [3.0, 0.025], [3.26, 0.02], [3.5, 0.015], [3.7, 0.013], [3.86, 0.012], [4.06, 0.01], [4.22, 0.015], [4.34, 0.012]), { sides: 16 }), shirt)
    const gap = 0.36
    const out: Ring[] = [[1.5, 0.56 * wide, 0.46], [1.55, 0.565 * wide, 0.465], [2.1, 0.51 * wide, 0.41], ...wrap([2.62, 0.09], [3.0, 0.09], [3.26, 0.08], [3.5, 0.07], [3.7, 0.062], [3.86, 0.055], [4.06, 0.05], [4.2, 0.045])]
    c.add(hang(loft(out, { gap, thick: 0.05, sides: 20 }), 1.9, 0.08), of('cloth'))
    if (rough) return
    ink(hung(line(out[1], { gap, sides: 24 }), 0.08))
    for (const s of [-1, 1]) ink([1.6, 2.1, 2.62, 3.0, 3.5].map((y): Corner => { const r = y < 2.6 ? out[y < 2 ? 1 : 2] : over(y, 0.09); const [x, q] = around(s * gap, r[1], r[2], 2.6); return [x, y, q + (r[3] ?? 0) - 0.02] }))
    // lapels, two pockets that are always full, and three pens
    for (const s of [-1, 1]) c.put({ size: [s, 1, 1], y: s > 0 ? 0.03 : 0 }, () => { const z = front(3.7, 0.08); const l: [number, number][] = [[0.12, 3.2], [0.27 * wide, 3.62], [0.2, 3.72], [0.24, 3.98], [0.12, 4.14]]; c.add(slab(l, z - 0.03, 0.09), of('cloth', 0.86)).ink(l.map(([x, y]): Corner => [x, y, z - 0.04])) })
    for (const s of [-1, 1]) { const z = -0.43; const p: [number, number][] = [[s * 0.24 * wide, 2.1], [s * 0.44 * wide, 2.1 + s * 0.02], [s * 0.44 * wide, 2.4], [s * 0.24 * wide, 2.4]]; c.add(slab(s > 0 ? p : p.toReversed(), z - 0.04, 0.12), of('cloth', 0.86)).ink([[p[3][0], 2.4, z - 0.05], [p[2][0], 2.4, z - 0.05]]) }
    ;['#cf3a24', '#1a70c0', '#1d1a24'].forEach((p, i) => c.add(block(0.032, 0.17, 0.032, [(0.24 + i * 0.05) * wide, 3.42 + i * 0.012, front(3.42, 0.08)], { sides: 5 }), lit(p)))
  }
}
// ---------- where the arms go ----------
const NEAR = 1.4
const seen = new Map<string, Float32Array[]>()
/** How far a body in its clothes goes to the left and to the right, by how high, in steps of an inch from NEAR up. */
function sides(key: string, cuts: { cut: Cut }[]) {
  const was = seen.get(key)
  if (was) return was
  const wide = [new Float32Array(33), new Float32Array(33)]
  for (const { cut: { points: p, index } } of cuts) for (let i = 0; i < index.length; i++) {
    const [a, b] = [index[i] * 3, index[i % 3 === 2 ? i - 2 : i + 1] * 3]
    const [low, high] = p[a + 1] < p[b + 1] ? [a, b] : [b, a]
    const [from, to] = [(p[low + 1] - NEAR) * 12, (p[high + 1] - NEAR) * 12]
    for (let n = Math.max(0, Math.ceil(from)); n <= Math.min(32, to); n++) { const x = p[low] + (p[high] - p[low]) * (to > from ? (n - from) / (to - from) : 0); const w = wide[x > 0 ? 1 : 0]; w[n] = Math.max(w[n], Math.abs(x)) }
  }
  if (seen.size > 300) seen.clear()
  seen.set(key, wide)
  return wide
}
/** How an arm hangs that has nothing to do: away from the body as far as it takes to see daylight, and back in a little from the elbow down. */
function hanging(wide: Float32Array, from: number, fat: number): [out: number, back: number] {
  const at = (y: number) => wide[Math.max(0, Math.min(32, Math.round((y - NEAR) * 12)))]
  for (let a = 0.16; ; a += 0.02) {
    const back = Math.min(a * 0.6, 0.3)
    const free = Array.from({ length: 12 }, (_, i) => i / 11).every((t) => {
      const [down, turn] = [t * (ELBOW + 1.12), a - back]
      const past = Math.max(0, down - ELBOW)
      const y = SHOULDER - Math.min(down, ELBOW) * Math.cos(a) - past * Math.cos(turn)
      const x = from + Math.min(down, ELBOW) * Math.sin(a) + past * Math.sin(turn)
      return down < 0.75 || x - (past > 0.62 ? 0.13 : 0.15 * fat) - at(y) > 0.075
    })
    if (free || a > 0.8) return [a, back]
  }
}

type Bent = { up: number; z: number; a: number; b: number }
/** Cloth that hangs over both legs: what is on the left of it goes along with the left one, what is on the right with the right one, and what is between them does a little of both. So no knee ever comes through it, and in a car it lies on the lap. */
function flowing(o: T.Object3D) {
  const all = o.children.flatMap((c) => {
    if (!(c instanceof T.Mesh || c instanceof T.LineSegments)) return []
    const [at, turn] = [c.geometry.getAttribute('position') as T.BufferAttribute, c.geometry.getAttribute('normal') as T.BufferAttribute | undefined]
    const which: number[] = []
    for (let i = 0; i < at.count; i++) if (at.getY(i) < HIP) which.push(i)
    if (!which.length) return []
    for (const a of [at, turn]) a?.setUsage(T.DynamicDrawUsage).addUpdateRange(which[0] * 3, (which.at(-1)! - which[0] + 1) * 3)
    c.geometry.computeBoundingSphere()
    c.geometry.boundingSphere!.radius += 1
    return [{ at, turn, which, was: at.array.slice(), faced: turn?.array.slice() }]
  })
  const smooth = (v: number) => { const k = between(v); return k * k * (3 - 2 * k) }
  const last = new Float32Array(8).fill(9)
  return (legs: Bent[]) => {
    const now = legs.flatMap((l) => [l.up, l.z, l.a, l.b])
    if (now.every((v, i) => Math.abs(v - last[i]) < 2e-3)) return
    last.set(now)
    const turns = legs.map(({ a, b }) => [Math.cos(a), Math.sin(a), Math.cos(a + b), Math.sin(a + b)])
    for (const { at, turn, which, was, faced } of all) {
      const p = at.array, n = turn?.array
      // no pairs of numbers for each corner: a street full of people has tens of thousands
      for (const i of which) {
        const x = was[i * 3], y = was[i * 3 + 1], z = was[i * 3 + 2]
        const right = smooth(x / 0.5 + 0.5)
        const deep = HIP - y
        const much = smooth(deep / 0.4)
        const low = smooth((deep - KNEE + 0.15) / 0.3)
        let q = 0, r = 0, tilt = 0
        for (let k = 0; k < legs.length; k++) {
          const l = legs[k]
          const by = k ? right : 1 - right
          if (!by) continue
          const way = turns[k], ca = way[0], sa = way[1], cb = way[2], sb = way[3]
          // around the hip, and what is under the knee around that as well. What stands off the leg lies down on it as it comes up
          const off = z * (1 - 0.4 * Math.min(1, Math.abs(l.a) / 1.4))
          const y1 = HIP + l.up - deep * ca - off * sa, z1 = l.z - deep * sa + off * ca
          const past = deep - KNEE
          const y2 = HIP + l.up - KNEE * ca - past * cb - off * sb, z2 = l.z - KNEE * sa - past * sb + off * cb
          q += by * (y1 + (y2 - y1) * low)
          r += by * (z1 + (z2 - z1) * low)
          tilt += by * (l.a + l.b * low)
        }
        p[i * 3 + 1] = y + (q - y) * much
        p[i * 3 + 2] = z + (r - z) * much
        if (!n || !faced) continue
        const c = Math.cos(tilt * much), s = Math.sin(tilt * much)
        const ny = faced[i * 3 + 1], nz = faced[i * 3 + 2]
        n[i * 3 + 1] = ny * c - nz * s
        n[i * 3 + 2] = ny * s + nz * c
      }
      at.needsUpdate = true
      if (turn) turn.needsUpdate = true
    }
  }
}
/** The neck, bent forward the way necks are by now. */
const drawNeck = (c: Clay, over: (y: number, off?: number) => Ring) => { const z = over(4.3)[3]!; c.add(loft([[4.1, 0.14, 0.14, z], [4.4, 0.115, 0.12, z - 0.03], [4.72, 0.12, 0.12, z - 0.07]], { sides: 10 }), of('skin', 0.86)) }

/** One of them belongs to somebody. */
const FACES = (Object.keys(SKULLS) as Face[]).filter((f) => f !== 'sharp' && f !== 'oval' && f !== 'heart') // who has one of those chose it
const hash = (s: string) => [...s].reduce((a, c) => (a * 31 + c.charCodeAt(0)) % 99991, 7)
/** Who somebody is under what they wear, which the colors of their clothes have no say in. */
export function nature(L: Looks, seed: number | null) {
  const roll = dice(seed === null ? hash(L.skin + L.build) : hash(`${seed}`))
  const tone = new T.Color(L.hair).getHSL({ h: 0, s: 0, l: 0 }, T.SRGBColorSpace)
  const old = tone.l > 0.68 && tone.s < 0.45 && !(L.cut === 'bald' && L.beard === 'none')
  const young = !old && L.tall < 5.45
  const known = seed === null ? KNOWN[L.skin + L.build] : undefined
  const face = known?.[0] ?? FACES[Math.floor(roll() * FACES.length)]
  const mood = known?.[1] ?? restingFace(seed ?? L.skin + L.build + L.cut)
  const heavy = roll()
  // in steps, so that what was cut for one fits the next
  const belly = L.build === 'broad' ? (heavy < 0.5 ? 1 : 0.7) : L.build === 'usual' ? (old || heavy < 0.35 ? 0.5 : 0.15) : heavy < 0.2 ? 0.35 : 0
  const stoop = old ? 1 : roll() < 0.35 ? 0.7 : 0.35
  const step = (v: number, by: number) => Math.round(Math.round(v / by) * by * 100) / 100
  // what they have chosen counts, and the dice above are thrown all the same
  return { roll, face: L.head ?? face, mood: L.mood ?? mood, old, wide: step(L.wide ?? WIDE[L.build], 0.04), belly: step(L.belly ?? belly, 0.05), stoop: step(L.stoop ?? stoop, 0.05), shape: step(L.shape ?? 0, 0.1), chest: step(L.chest ?? 0, 0.1), nose: L.nose ?? SKULLS[L.head ?? face].nose, big: Math.max(0.59, Math.min(0.8, 0.645 + (PLAIN.tall - L.tall) * 0.06 + (young ? 0.025 : 0))) }
}

/** The body somebody has, chosen or not, as something they could have chosen. A passer-by can also look busy or tired, and a player can't: that is nothing in particular then. */
export function body(l: Looks) {
  const { wide, belly, stoop, shape, chest, nose, face, mood } = nature(l, null)
  return { wide, belly, stoop, shape, chest, nose: nose as Looks['nose'], head: face as Looks['head'], mood: (mood in RESTING ? mood : 'neutral') as Looks['mood'] }
}

const [HERE, THERE, AHEAD] = [new T.Vector3(), new T.Vector3(), new T.Vector3()]
/** Something that is there twice, first with all it has and then with less, up to all: from far away it is drawn with less. Its shadow always has all of it, or it would lie on itself in specks. */
function either(o: T.Mesh | T.LineSegments, first: number, all: number) {
  o.geometry.setDrawRange(0, first)
  o.onBeforeRender = (_r, _s, camera) => { const far = HERE.setFromMatrixPosition(o.matrixWorld).distanceToSquared(THERE.setFromMatrixPosition(camera.matrixWorld)) > AWAY * AWAY; if (far) o.geometry.setDrawRange(first, all - first); else o.geometry.setDrawRange(0, first) }
  o.onBeforeShadow = () => o.geometry.setDrawRange(0, first)
}
/** A part of a face, which is only drawn for whoever could see it. */
function facing(o: T.Mesh, head: T.Object3D) {
  const [was, all] = [o.onBeforeRender, o.geometry.index!.count]
  o.onBeforeRender = function (this: T.Mesh, ...so: Parameters<typeof was>) {
    was.apply(this, so)
    AHEAD.set(0, 0, -1).transformDirection(head.matrixWorld)
    if (AHEAD.dot(THERE.setFromMatrixPosition(so[2].matrixWorld).sub(HERE.setFromMatrixPosition(head.matrixWorld)).normalize()) < -0.6) o.geometry.setDrawRange(0, 0)
    else if (o.geometry.drawRange.count === 0) o.geometry.setDrawRange(0, all)
  }
}

/** Makes one mesh of the few that somebody far away is made of: every corner goes along with the limb it was on, so that a whole crowd is drawn with one call for each of them. */
function joined(figure: T.Object3D, root: T.Object3D, paint: T.Material): T.Skeleton {
  const all: T.Mesh[] = []
  figure.traverse((o) => { if (o instanceof T.Mesh) all.push(o) })
  const sum = (f: (m: T.Mesh) => number) => all.reduce((n, m) => n + f(m), 0)
  const corners = sum((m) => m.geometry.getAttribute('position').count)
  const g = new T.BufferGeometry()
  for (const name of ['position', 'normal', 'color']) {
    const list = new Float32Array(corners * 3)
    let at = 0
    for (const m of all) { const own = m.geometry.getAttribute(name).array as Float32Array; list.set(own, at); at += own.length }
    g.setAttribute(name, new T.BufferAttribute(list, 3))
  }
  const [index, limb, much] = [new Uint16Array(sum((m) => m.geometry.index!.count)), new Uint8Array(corners * 4), new Uint8Array(corners * 4)]
  let [from, at] = [0, 0]
  all.forEach((m, n) => {
    const [own, count] = [m.geometry.index!.array, m.geometry.getAttribute('position').count]
    for (let i = 0; i < own.length; i++) index[at + i] = own[i] + from
    for (let i = from; i < from + count; i++) { limb[i * 4] = n; much[i * 4] = 255 }
    at += own.length
    from += count
  })
  g.setIndex(new T.BufferAttribute(index, 1)).setAttribute('skinIndex', new T.BufferAttribute(limb, 4)).setAttribute('skinWeight', new T.BufferAttribute(much, 4, true))
  const one = new T.SkinnedMesh(g, paint)
  one.castShadow = one.receiveShadow = true
  one.raycast = () => {}
  // with room for the arms, whatever they do
  one.boundingSphere = new T.Sphere(new T.Vector3(0, 3, 0), 5)
  const skeleton = new T.Skeleton(all.map((m) => m.parent as T.Bone), all.map(() => new T.Matrix4()))
  for (const m of all) { m.removeFromParent(); m.geometry.dispose() }
  one.bind(skeleton, new T.Matrix4())
  root.add(one)
  return skeleton
}

/** Cuts what somebody will be made of, until then. Whether that was all of it: then they are made in a third of the time. */
export function cutFor(until: number, ...who: Parameters<typeof buildPerson>) {
  early = { until, cuts: 0 }
  try { buildPerson(...who) } catch (e) {
    if (e === ENOUGH) return false
    if (e !== ALL_CUT) throw e
  } finally { early = null }
  return true
}

/** one: how someone looks, somebody from cast.ts, or a number from 0 to 1 for a stranger, who always looks the same under it. mood: if it isn't left to them. habit: what they do while they stand around. light: for far away, in one piece and with a face, knees and hands that stay as they are. thrifty: for a crowd in one room, with less of whatever nobody sees. */
export function buildPerson(paper: string, one: number | Looks | Role = 0, mood?: Mood, does?: Habit, { light = false, thrifty = false, least = 0, lit: shine = false } = {}): Person {
  const role = typeof one === 'object' && 'looks' in one ? one : null
  const who = role?.looks ?? (one as number | Looks)
  const habit = does ?? role?.habit
  const as = role ? `|${role.id}` : ''
  const L = typeof who !== 'number' ? who : who ? someone(who * 9973) : PLAIN
  const root = new T.Group()
  root.scale.setScalar(Math.max(least, L.tall) / PLAIN.tall)
  const night = new T.Color(paper).getHSL({ h: 0, s: 0, l: 0 }).l < 0.4 ? 0.42 : 1
  const { roll, old, big, wide, shape, chest, ...own } = nature(L, typeof who === 'number' && who ? who : null)
  const [face, belly, stoop, sight]: [Face, number, number, Sight] = [role?.skull ?? own.face, role?.belly ?? own.belly, role?.stoop ?? own.stoop, role?.eyes ?? EYES]
  const rest = mood ?? role?.mood ?? own.mood
  const under = isDress(L.top) ? 'dress' : L.bottom
  const w: Look = { top: L.top, wide, shape, chest, arm: Math.round(fatOf(wide) * (1 - 0.12 * shape) * 100) / 100, low: under, shoe: L.footwear ?? 'sneakers', skirt: under === 'dress' || under === 'skirt' || under === 'longskirt', long: ['hoodie', 'coat', 'jacket', 'blouse', 'gown'].includes(L.top) }
  const bright = (c: T.Color) => c.getHSL({ h: 0, s: 0, l: 0 }).l
  const [skin, hair, shoes, shirt] = [L.skin, L.hair, L.shoes, L.topColor].map(lit)
  const paints: Record<Paint, T.Color> = {
    skin, hair, shoes, shirt, trousers: lit(L.bottomColor), hat: lit(L.hatColor), cloth: L.top === 'coat' ? lit(role?.cloth ?? '#f7f5ee') : shirt,
    sole: bright(shoes) > 0.6 ? deep(shoes, 0.62) : UNDER, strap: lit(L.hatColor), frame: L.frame ? lit(L.frame) : BLACK, beard: L.beardColor ? lit(L.beardColor) : hair, metal: lit(L.metal ?? METALS[0]),
    brow: role?.brow ? lit(role.brow.color) : L.cut === 'bald' && L.beard === 'none' ? deep(skin, 0.4) : deep(hair, bright(hair) > 0.45 ? 0.6 : 0.8),
    stubble: skin.clone().lerp(L.beardColor ? lit(L.beardColor) : hair, 0.32), scruff: skin.clone().lerp(L.beardColor ? lit(L.beardColor) : hair, 0.72), shaved: skin.clone().lerp(hair, 0.55),
  }
  const palette = PAINTS.map((p) => paints[p])
  const flesh = new T.MeshLambertMaterial({ vertexColors: true })
  // a lamp over whoever stands under one, and more of it where a face is dark: next to a bright one it would be a hole
  if (shine) flesh.color.setScalar(1.12 + 0.9 * Math.max(0, 0.55 - bright(skin)))
  const drawn = new T.MeshBasicMaterial({ vertexColors: true })
  const lines = pen(0.7)
  const made = [flesh, drawn, lines]
  /** Sews cuts together, in the colors of whoever it is for. */
  const sew = <O extends T.Object3D>(o: O, some: { cut: Cut; less?: Cut; at?: T.Matrix4 }[], faces: T.Material = flesh, shade = true): O => {
    if (early) return o
    // whoever is thrifty has it twice, one after the other, and only one of them is ever drawn
    const cuts = thrifty ? [...some, ...some.map(({ cut, less = cut, at }) => ({ cut: less, at }))] : some
    const sum = (k: keyof Cut, all = cuts) => all.reduce((n, { cut }) => n + cut[k].length, 0)
    const [points, normals, colors, index, edges] = [new Float32Array(sum('points')), new Float32Array(sum('normals')), new Float32Array(sum('colors')), new Uint32Array(sum('index')), new Float32Array(light ? 0 : sum('edges'))]
    let [p, i, e] = [0, 0, 0]
    for (const { cut, at } of cuts) {
      points.set(cut.points, p)
      normals.set(cut.normals, p)
      if (at) {
        const turn = new T.Matrix3().getNormalMatrix(at)
        const v = new T.Vector3()
        for (let n = p; n < p + cut.points.length; n += 3) v.fromArray(points, n).applyMatrix4(at).toArray(points, n), v.fromArray(normals, n).applyNormalMatrix(turn).toArray(normals, n)
      }
      for (let n = 0; n < cut.colors.length; n += 3) {
        const [r, g, b] = [cut.colors[n], cut.colors[n + 1], cut.colors[n + 2]]
        if (r < 100) colors[p + n] = r * night, colors[p + n + 1] = g * night, colors[p + n + 2] = b * night
        else { const c = palette[r - 100]; colors[p + n] = (c.r * g * (1 - b) + b) * night; colors[p + n + 1] = (c.g * g * (1 - b) + b) * night; colors[p + n + 2] = (c.b * g * (1 - b) + b) * night }
      }
      for (let n = 0; n < cut.index.length; n++) index[i + n] = cut.index[n] + p / 3
      if (!light) {
        edges.set(cut.edges, e)
        // its ink goes where it goes
        if (at) { const v = new T.Vector3(); for (let n = e; n < e + cut.edges.length; n += 3) v.fromArray(edges, n).applyMatrix4(at).toArray(edges, n) }
        e += cut.edges.length
      }
      p += cut.points.length
      i += cut.index.length
    }
    const g = new T.BufferGeometry().setIndex(new T.BufferAttribute(index, 1))
    for (const [name, list] of [['position', points], ['normal', normals], ['color', colors]] as const) g.setAttribute(name, new T.BufferAttribute(list, 3))
    const m = new T.Mesh(g, faces)
    m.castShadow = m.receiveShadow = shade
    o.add(m)
    if (thrifty) either(m, sum('index', some), sum('index'))
    if (edges.length) {
      const l = new T.LineSegments(new T.BufferGeometry().setAttribute('position', new T.BufferAttribute(edges, 3)), lines)
      l.raycast = () => {}
      o.add(l)
      if (thrifty) either(l, sum('edges', some) / 3, sum('edges') / 3)
    }
    return o
  }
  const cut = (name: string, draw: (c: Clay) => void) => ({ cut: pattern(name, light, draw), ...(thrifty && { less: pattern(name, light, draw, true) }) })
  const moved = (part: { cut: Cut }, x: number, y: number, z: number, turn = 0, size = 1) => ({ ...part, at: new T.Matrix4().makeRotationX(turn).scale(new T.Vector3(size, size, size)).setPosition(x, y, z) })
  const over = frame({ wide, belly, stoop, shape, chest })
  const cloths = [w.top, w.low, wide, shape, chest].join('|')

  // ---------- legs and arms ----------
  const shins: T.Object3D[] = []
  const feet: T.Object3D[] = []
  const legs = [-1, 1].map((k) => {
    const [upper, lower] = [cut(`leg|${w.low}|${wide}|${shape}`, (c) => LEG(c, w)), cut(`shin|${w.low}|${w.shoe}|${wide}|${k}${role?.shin ? as : ''}`, (c) => (role?.shin ? role.shin(c, k) : SHIN(c, w, k)))]
    const shoe = cut(`shoe|${role?.shoe ? `${k}${as}` : w.shoe}`, (c) => (role?.shoe ? role.shoe(c, k) : SHOE(c, w.shoe)))
    const thigh = sew(new T.Group(), light ? [upper, moved(lower, 0, -KNEE, 0), moved(shoe, 0, -KNEE, 0)] : [upper])
    thigh.position.set(k * 0.2 * (1 + (wide - 1) * (wide < 1 ? 0.75 : 0.92)) * (1 + Math.max(0, shape) * 0.14), HIP, 0)
    const shin = light ? new T.Group() : sew(new T.Group(), [lower])
    shin.position.y = -KNEE
    // the foot is a part of its own, so that it can stand flat while the leg goes on over it. One is turned out more than the other
    const foot = light ? new T.Group() : sew(new T.Group(), [moved(shoe, 0, ANKLE, 0)])
    foot.position.y = -ANKLE
    foot.rotation.y = -k * (k > 0 ? 0.26 : 0.14)
    if (!light) shin.userData.foot = foot
    thigh.add(shin.add(foot))
    shins.push(shin)
    feet.push(foot)
    return thigh
  })
  const forearms: T.Object3D[] = []
  const shoulder = over(SHOULDER)
  const arms = [-1, 1].map((k) => {
    const [high, low] = [cut(`upper|${cloths}|${k}`, (c) => UPPER(c, w, k)), cut(`lower|${cloths}|${k}${as}`, (c) => { LOWER(c, w, k); role?.hands?.[k > 0 ? 1 : 0]?.(c) })]
    const upper = sew(new T.Group(), light ? [high, moved(low, 0, -ELBOW, 0, 0.25)] : [high])
    // one shoulder is always a little lower
    upper.position.set(k * (shoulder[1] - 0.01), SHOULDER - (k > 0 ? 0.03 : 0), shoulder[3]!)
    const lower = light ? new T.Group() : sew(new T.Group(), [low])
    lower.name = 'forearm'
    lower.position.y = -ELBOW
    upper.add(lower)
    forearms.push(lower)
    return upper
  })

  // ---------- the body, and what they always have with them ----------
  const [trunk, body] = [new T.Group(), new T.Group()]
  const torso = [cut(`body|${cloths}|${belly}|${stoop}${as}`, (c) => { if (role?.body) role.body(c, over); else BODY(c, w, over); role?.over?.(c, over); drawNeck(c, over) })]
  if (habit?.wears) torso.push(cut(`${habit.wears}|${habit.color}|${wide}|${belly}|${stoop}|${shape}|${chest}`, (c) => clothes(c, habit, over)))
  const hang = sides(`${cloths}|${belly}|${stoop}${as}|${habit?.wears}`, torso).map((side) => hanging(side, shoulder[1] - 0.01, w.arm * (w.top === 'blouse' || w.top === 'gown' ? 1.3 : 1)))
  /** Puts an arm where a pose wants it, with the elbow out as far as this body needs. What the elbow gives, the hand takes back. */
  const place = (i: number, [x, y, z]: Pose['arms'][0], [ex, ey, ez]: Pose['arms'][0], much = 1) => {
    const k = i ? 1 : -1
    const [out, back] = hang[i]
    const need = out * (1 - 0.75 * between((x - 0.7) / 0.6))
    const more = Math.max(0, need - k * z)
    const to = [x, y, z + k * more, ex, ey, ez - k * more * (back / out + (1 - back / out) * between(ex - 0.3))]
    const [a, b] = [arms[i].rotation, forearms[i].rotation]
    const go = (from: number, n: number) => from + (to[n] - from) * much
    a.set(go(a.x, 0), go(a.y, 1), go(a.z, 2))
    b.set(go(b.x, 3), go(b.y, 4), go(b.z, 5))
  }
  /** An arm that has nothing to do. swing: to the front. */
  const loose = (i: number, swing = 0, bend = 0.26, more = 0) => { const k = i ? 1 : -1; arms[i].rotation.set(swing, 0, k * (hang[i][0] + more)); forearms[i].rotation.set(bend, k * 0.28, -k * hang[i][1]) }
  const held = light ? undefined : habit && HELD[habit.does]?.map((draw, i) => {
    if (!draw) return null
    const o = sew(new T.Group(), [cut(`held|${habit.does}|${i}|${habit.color}`, (c) => draw(c, lit(habit.color ?? '#3f7a6a')))])
    o.position.y = -HAND
    o.scale.setScalar(0.74)
    forearms[i].add(o)
    return o
  })

  // ---------- the head ----------
  const k = skulls[face]
  const head = new T.Group()
  const nape = over(4.3)[3]! - 0.09
  head.position.set(0, NECK, nape)
  const hatted = L.hat !== 'none'
  const nose = role ? SKULLS[face].nose : own.nose
  const beard = L.beard === 'full' || L.beard === 'long'
  const low: Low = beard ? 0.13 : L.beard === 'scruff' ? 0.03 : 0
  const skull = [cut(`head|${face}|${old}|${nose}${as}`, (c) => drawHead(c, face, old, sight, nose))]
  if (role?.hair) skull.push(cut(`hair${as}`, (c) => role.hair!(c, k)))
  else if (L.cut !== 'bald') skull.push(cut(`hair|${face}|${L.cut}|${hatted}|${L.hat === 'helmet'}`, (c) => drawHair(c, k, L.cut, hatted, L.hat === 'helmet')))
  if (L.beard !== 'none') skull.push(cut(`beard|${face}|${L.beard}`, (c) => drawBeard(c, k, L.beard)))
  if (hatted) skull.push(cut(`hat|${face}|${L.hat}`, (c) => drawHat(c, k, L.hat)))
  if (L.eyewear !== 'none') skull.push(cut(`glasses|${face}|${L.eyewear}|${hatted}`, (c) => drawEyewear(c, k, L.eyewear, hatted)))
  if (L.earrings && L.earrings !== 'none') skull.push(cut(`ears|${face}|${L.earrings}`, (c) => drawEarrings(c, k, SKULLS[face].ear, L.earrings!)))
  if (L.lipring && L.lipring !== 'none') skull.push(cut(`lip|${face}|${L.lipring}|${low}`, (c) => drawLiprings(c, k, L.lipring!, low)))
  const looking = L.eyewear !== 'shades'
  // who has shades on has no eyes, and feels things with the brows
  const shaded = (c: T.Color) => c.clone().multiplyScalar(night)
  const mind = temper(rest, roll() * 50, role?.face)
  const eyes = cut(`eyes|${face}${as}`, (c) => drawEyes(c, k, sight))
  const moving = buildFace({
    ink: shaded(BLACK),
    eyes: looking ? sight.map(({ r }, i) => ({ at: eyeAt(k, i, sight), w: r * 2, h: r * 2, ball: r * DEEP, wrap: wrapOf(k, i, sight), lid: i ? 0.3 : 0.26, tilt: i ? 0.03 : -0.02, skin: shaded(deep(skin, 0.9)), shadow: L.shadow ? shaded(skin.clone().lerp(lit(L.shadow), 0.7)) : undefined, lashes: { none: 0, some: 0.2, long: 0.31 }[L.lashes ?? 'none'], rim: 0.03, pupil: [0.12, 0.13] as [number, number] })) : [],
    brows: sight.map(({ x, y, r }, i) => ({ at: [x + (i ? 0.02 : -0.02), EYE + y + r + (role?.brow?.up ?? 0.07), k.front(x, EYE + 0.4) - 0.03] as Corner, w: role?.brow?.w ?? 0.44, thick: role?.brow?.thick ?? { usual: 0.1, fine: 0.052, bushy: 0.17 }[L.brows ?? 'usual'], color: shaded(paints.brow), eye: r * 2, most: hatted ? 1.52 : 1.75, on3: k.front })),
    mouths: [{ at: [0.015, MOUTH, 0], w: L.lips ? 0.54 : 0.6, thick: L.lips ? 0.038 : 0.05, open: 0.44, paint: L.lips ? shaded(lit(L.lips)) : undefined, tongue: shaded(lit('#d8574a')), teeth: shaded(WHITE), on3: (x, y) => k.front(x, y) - low }],
  }, flesh)
  moving.set(mind.now)
  const late = role?.sways && cut(`sways${as}`, role.sways.draw)
  const sways = late && !light ? sew(new T.Group(), [late]) : null
  sways?.position.set(...role!.sways!.at)
  if (light && late) skull.push(late)
  if (light) {
    if (looking) skull.push(eyes)
    const g = moving.mesh.geometry
    const [points, normals, colors] = ['position', 'normal', 'color'].map((n) => g.getAttribute(n).array as Float32Array)
    skull.push({ cut: { points, normals, colors: colors.map((v) => v / night), index: new Uint32Array(g.index!.array), edges: new Float32Array(0) } })
    torso.push(...skull.map((p) => { const [x, y, z] = late && p.cut === late.cut ? role!.sways!.at : [0, 0, 0]; return moved(p, x * big, NECK + y * big, nape + z * big, 0, big) }))
    g.dispose()
  } else {
    sew(head, skull)
    if (sways) head.add(sways)
    if (looking) sew(head, [eyes], drawn, false)
    head.add(moving.mesh)
    // from behind there is no face to be seen
    if (thrifty) for (const o of head.children) if (o === moving.mesh || (o instanceof T.Mesh && o.material === drawn)) facing(o as T.Mesh, head)
  }
  if (early) throw ALL_CUT
  sew(trunk, torso)
  trunk.name = 'trunk'
  const hem = w.skirt && !light ? flowing(trunk) : null
  head.scale.setScalar(big)
  const [crown, back] = [new T.Group(), new T.Group()]
  crown.position.y = 1.1
  crown.scale.setScalar(0.94)
  back.position.set(0, 3.5, over(3.5)[3]! + over(3.5)[2] + 0.04)
  back.scale.setScalar(0.8)
  // where its front and its back are, for straps: across and up from between the shoulders, at the scale of what is worn there
  back.userData.trunk = (x: number, y: number): [number, number] => {
    const r = over(3.5 + y * 0.8)
    const deep = r[2] * Math.max(0, 1 - Math.abs((x * 0.8) / r[1]) ** 2.6) ** (1 / 2.6)
    return [(r[3]! - deep - back.position.z) / 0.8, (r[3]! + deep - back.position.z) / 0.8]
  }
  head.add(crown)
  // it leans from the hips
  body.position.y = HIP
  trunk.position.y = -HIP
  trunk.add(head, back, ...arms)
  body.add(trunk)
  const figure = new T.Group().add(body, ...legs)
  // whoever has a large head is no taller for it
  const whole = PLAIN.tall / (NECK + k.h * 2 * big)
  root.add(new T.Group().add(figure))
  root.children[0].scale.setScalar(whole)

  let [phase, swing, time, squash, flying, says] = [roll() * 6, 0, roll() * 50, 0, 0, false]
  /** The legs, from where the feet are: see species/gait.ts. */
  const steps = walker(legs, light ? {} : { mids: shins }, HIP * 2)
  // only now, as the steps are measured by the legs
  const skeleton = light ? joined(figure, root, flesh) : null
  const how: Steps = { mids: light ? undefined : shins, lift: 0.1, narrow: 0.3, sway: 0.045, ease: 0.05, rest: [[-0.03, 0.02], [0.05, 0.12]] }
  const m: Stride = { phase, seconds: 0, going: 0, pace: 0, turn: 0, gait: gait(1, HIP), ride: 0, shift: 0 }
  /** From 0 on the ground to 1 in the air, and which way it looked the last time. */
  let [aloft, faced]: [number, number | null] = [0, null]
  const hips = legs.map((l) => l.position.x)
  const legAt = (o: T.Object3D, x: number, y: number, z: number, much: number) => { const r = o.rotation; r.set(r.x + (x - r.x) * much, r.y + (y - r.y) * much, r.z + (z - r.z) * much) }
  const legsMove = (seconds: number, speed: number, grounded: boolean, v: number) => {
    const size = whole * (root.scale.y || 1)
    const yaw = root.rotation.y
    const turned = seconds > 0 && faced !== null ? Math.atan2(Math.sin(yaw - faced), Math.cos(yaw - faced)) / seconds : 0
    faced = yaw
    m.turn += (Math.max(-5, Math.min(5, Math.abs(turned) > 12 ? 0 : turned)) - m.turn) * Math.min(1, seconds * 14)
    if (Math.abs(m.turn) < 0.04) m.turn = 0
    const quick = Math.max(speed < 0.3 ? 0 : speed, Math.abs(m.turn) * HIP * size * 0.5)
    m.gait = quick ? gait(quick, HIP * size, true) : { duty: 0.62, period: 1, cycle: 0, tread: 0 }
    if (quick || (grounded && steps.restless)) phase += (seconds / m.gait.period) * Math.PI * 2
    m.going += (Math.min(1, speed / 3) - m.going) * Math.min(1, seconds * 10)
    Object.assign(m, { phase, seconds, pace: speed < 0.3 ? 0 : speed / size })
    aloft += ((grounded ? 0 : 1) - aloft) * Math.min(1, seconds * 12)
    if (!grounded) steps.lose()
    steps.move(m, how)
    if (aloft < 0.02) return
    // nothing to stand on: they go on running in the air, for all the good it does
    ;[v, -v].forEach((u, i) => {
      const o = legs[i].position
      o.set(o.x + (hips[i] - o.x) * aloft, o.y + (HIP - o.y) * aloft, o.z * (1 - aloft))
      legAt(legs[i], u * 0.82, 0, i ? 0.05 : -0.03, aloft)
      if (light) return
      legAt(shins[i], -Math.max(0, Math.cos(phase + i * Math.PI)) * swing * 1.25 - 0.15, 0, 0, aloft)
      legAt(feet[i], -0.25, feet[i].rotation.y, 0, aloft)
    })
    m.ride *= 1 - aloft
    m.shift *= 1 - aloft
  }
  /** The skirt goes along with the legs. */
  const drape = () => hem?.(legs.map((l, i) => ({ up: l.position.y - body.position.y, z: l.position.z - body.position.z, a: l.rotation.x - body.rotation.x, b: shins[i].rotation.x })))
  let load: { o: T.Object3D; how: Grasp } | null = null
  const both = () => load?.how === 'two' || load?.how === 'bar'
  /** The hands that are closed around something, by arm: drawn when they are needed for the first time. */
  const fists: ({ open: T.Object3D[]; stump: T.Group; grasp: T.Group } | undefined)[] = []
  const closed = (i: number) => (fists[i] ??= (() => {
    const k = i ? 1 : -1
    const open = [...forearms[i].children]
    const stump = sew(new T.Group(), [cut(`stump|${cloths}|${k}${as}`, (c) => { LOWER(c, w, k, false) })])
    // what is held is in the measure of the hand, and turns around the wrist
    const grasp = new T.Group()
    grasp.position.y = -TURNS
    const fist = sew(new T.Group(), [cut(`fist|${k}`, (c) => clench((g) => c.add(g, of('skin')), k))])
    fist.position.set(-k * WRIST[0], -WRIST[1], -WRIST[2])
    grasp.add(fist)
    forearms[i].add(stump, grasp)
    return { open, stump, grasp }
  })())
  /** The same, as they lie around a long handle. */
  const longs: (T.Group | undefined)[] = []
  const long = (i: number) => {
    const { grasp } = closed(i)
    grasp.children[0].visible = false
    const it = (longs[i] ??= (() => { const g = sew(new T.Group(), [cut(`long|${i ? 1 : -1}`, (c) => wrap((o) => c.add(o, of('skin')), i ? 1 : -1))]); grasp.add(g); return g })())
    it.visible = true
    return it
  }
  /** Whether it has carried something large: whatever it used to have in its hands went into a pocket for that, and stays there. */
  let borne = false
  const shut = (i: number, on: boolean) => {
    if (longs[i]) longs[i].visible = false
    if (!on && !fists[i]) return
    const { open, stump, grasp } = closed(i)
    for (const o of open) o.visible = !on && !(borne && held?.includes(o as T.Group))
    stump.visible = grasp.visible = grasp.children[0].visible = on
  }
  /** Puts a wrist somewhere, measured from the back, with the hand turned like that. The elbow goes down and out. */
  const reach = (i: number, to: T.Vector3, turn: T.Quaternion) => {
    const [a, b] = [ELBOW, TURNS]
    const way = to.clone().sub(arms[i].position)
    const far = Math.max(Math.abs(a - b) + 0.05, Math.min(a + b - 0.01, way.length()))
    way.normalize()
    const cos = (a * a + far * far - b * b) / (2 * a * far)
    const aside = new T.Vector3(i ? 0.55 : -0.55, -1, 0.3)
    aside.addScaledVector(way, -aside.dot(way)).normalize()
    const upper = way.clone().multiplyScalar(cos).addScaledVector(aside, Math.sqrt(Math.max(0, 1 - cos * cos)))
    const lower = way.clone().multiplyScalar(far).addScaledVector(upper, -a).normalize()
    const x = upper.clone().cross(lower).normalize()
    const y = upper.clone().negate()
    arms[i].quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(x, y, x.clone().cross(y)))
    forearms[i].rotation.set(Math.acos(Math.max(-1, Math.min(1, upper.dot(lower)))), 0, 0)
    closed(i).grasp.quaternion.copy(arms[i].quaternion).multiply(forearms[i].quaternion).invert().multiply(turn)
  }
  /** Lays a hand around a handle that goes along there, and says how it is turned. */
  const wraps = (i: number, mid: T.Vector3, along: T.Vector3) => {
    // the hand follows the arm, and the arm the hand: a few turns, and they agree
    let it = holds(i ? 1 : -1, along, arms[i].position.clone().sub(mid))
    for (let n = 0; n < 5; n++) {
      reach(i, mid.clone().add(it.wrist), it.turn)
      it = holds(i ? 1 : -1, along, new T.Vector3(0, -ELBOW, 0).applyQuaternion(arms[i].quaternion).add(arms[i].position).sub(mid))
    }
    reach(i, mid.clone().add(it.wrist), it.turn)
    const back = it.turn.clone().invert()
    long(i).position.copy(it.wrist).negate().applyQuaternion(back)
    return { it, back }
  }
  let nod = 0
  /** How far the hair is behind: a weight on a spring, aside and to the back. */
  const lag = [0, 0, 0, 0]
  let eyed: T.Vector3 | null = null
  let [lean, out] = STANCE[rest]
  /** A face that has something to do, and a body that springs back. */
  const live = (seconds: number) => {
    time += seconds
    squash *= Math.exp(-9 * seconds)
    const s = 1 - squash * 0.16
    figure.scale.set(1 / Math.sqrt(s), s, 1 / Math.sqrt(s))
    figure.position.y = 0
    if (light) return
    const beat = Math.floor(time / 1.7)
    const at = (n: number) => { const v = Math.sin(beat * 127.1 + n * 311.7) * 43758.5453; return v - Math.floor(v) }
    nod += ((at(4) - 0.5) * 0.24 - nod) * (1 - Math.exp(-3 * seconds))
    mind.look(towards(root, eyed, 5.1))
    if (sways) {
      const t = Math.min(0.05, seconds)
      for (const [i, to] of [-head.rotation.z * 0.9 - body.rotation.z, -head.rotation.x * 0.7 - body.rotation.x * 0.6].entries()) { lag[i + 2] += ((to - lag[i]) * 90 - lag[i + 2] * 7) * t; lag[i] += lag[i + 2] * t }
      sways.rotation.set(lag[1], 0, lag[0])
    }
    if (mind.tick(seconds, says)) moving.set(mind.now)
  }
  return {
    root, head: crown, back, neck: head,
    stride(seconds, speed, grounded) {
      if (grounded && flying > 0.25) squash = Math.min(1.4, flying * 1.6)
      flying = grounded ? 0 : flying + seconds
      // the second hand is only on it while it is aimed
      shut(0, false)
      swing += ((grounded ? Math.min(1, speed * 0.13) : 0.6) - swing) * Math.min(1, seconds * 10)
      live(seconds)
      legsMove(seconds, speed, grounded, Math.sin(phase) * swing)
      const a = Math.sin(phase) * swing
      const rest = 1 - Math.min(1, swing * 3)
      ;[a, -a].forEach((v, i) => {
        // an elbow is always bent a little
        if (grounded) loose(1 - i, v * 0.72, 0.26 + swing * 0.8 + v * 0.4, swing * 0.03 + rest * (0.012 + Math.sin(time * 1.9) * 0.012 + Math.max(0, out)))
        else arms[1 - i].rotation.set(v * 0.72, 0, (i ? -1 : 1) * 1.15), forearms[1 - i].rotation.set(0.2 + swing * 0.85 + v * 0.4, 0, 0)
      })
      // whoever stands puts their weight on one leg
      body.position.set(m.shift, HIP + m.ride + rest * Math.sin(time * 1.9) * 0.01, 0)
      body.rotation.set(-Math.min(0.2, speed * 0.014), a * 0.05, -Math.cos(phase) * m.going * 0.03 - rest * 0.045)
      head.rotation.set(Math.min(0.14, speed * 0.01) + nod * 0.3 * rest, a * -0.045 + Math.sin(time * 0.5) * (speed < 0.3 ? 0.16 : 0.04), Math.cos(phase) * m.going * 0.03 + (0.05 + nod * 0.4) * rest)
      body.rotation.x += lean * rest
      head.rotation.x += mind.now.chin * 1.4 - lean * 0.6 * rest
      head.rotation.z += mind.now.tilt * rest
      if (habit && !light) {
        const pose = DOING[habit.does](time)
        for (const i of [0, 1]) place(i, pose.arms[i], pose.elbows[i], rest)
        if (pose.head) head.rotation.x += pose.head[0] * rest, head.rotation.y = pose.head[1] * rest, (head.rotation.z += pose.head[2] * rest)
        const o = held?.[1]
        if (o && pose.up !== undefined) { const v = arms[1].rotation.x + forearms[1].rotation.x; o.position.set(0, -HAND + Math.cos(v) * pose.up, -Math.sin(v) * pose.up); o.rotation.x = pose.spin ?? 0 }
      }
      drape()
      if (says) this.talk(false)
    },
    /** Holds something out in front, after a stride. pitch: up or down. */
    carry(o, how = 'grip') {
      if (light || (o === (load?.o ?? null) && how === (load?.how ?? how))) return
      load?.o.removeFromParent()
      load = o && { o, how }
      shut(1, !!o)
      shut(0, false)
      if (!o) return
      const { open, stump, grasp } = closed(1)
      if (how === 'palm') for (const p of [...open, stump, grasp.children[0]]) p.visible = p !== stump && p !== grasp.children[0]
      o.position.set(...WRIST).negate()
      // whatever has no handle is held by its middle
      if (how === 'fist') o.position.add(new T.Vector3(0, MIDDLE, 0.04))
      if (how === 'palm') o.position.set(-0.05, 0.16, -0.34)
      o.quaternion.identity()
      o.scale.setScalar(1)
      grasp.add(o)
    },
    hold(pitch, kick = 0) {
      if (light || !load) return
      const [two, bar] = [both(), load.how === 'bar']
      const aim = Math.max(-1.15, Math.min(1.25, pitch))
      const [run, breath] = [Math.min(1, swing), Math.sin(time * 1.9) * 0.012]
      const q = new T.Quaternion().setFromEuler(new T.Euler(aim + Math.min(1.6, kick) * 0.12 + breath * 0.6 + Math.cos(phase * 2) * 0.03 * run, 0, Math.sin(phase) * 0.05 * run))
      // out from the shoulder, and a large one against it
      const from = bar ? [0.02, -0.62, -0.86] : two ? [0.0, -0.24, -0.78] : [0.2, -0.36, -1.14]
      const at = new T.Vector3(from[0], from[1] + breath + Math.cos(phase * 2) * 0.035 * run, from[2] + run * (two ? -0.1 : 0.12) + Math.min(1.6, kick) * (two ? 0.04 : 0.09)).applyAxisAngle(X, aim)
      // up past one's own nose, not through it
      at.x += Math.max(0, aim) * (two ? 0.34 : 0.12)
      // and down past one's stomach
      if (two) at.x += Math.max(0, -aim) * 0.16, at.z -= Math.max(0, -aim) * 0.42
      at.add(new T.Vector3(arms[1].position.x, SHOULDER, arms[1].position.z))
      // whatever the hips and the back are doing, the arms make up for it
      body.updateMatrix()
      trunk.updateMatrix()
      const into = body.matrix.clone().multiply(trunk.matrix).invert()
      const turn = new T.Quaternion().setFromRotationMatrix(into).multiply(q)
      const wrist = (k: number, [x, y, z]: Corner = [0, 0, 0]) => new T.Vector3(k * WRIST[0] + x, WRIST[1] + y, WRIST[2] + z).applyQuaternion(q).add(at).applyMatrix4(into)
      reach(1, wrist(1), turn)
      if (two) shut(0, true)
      if (bar) wraps(0, new T.Vector3(...BAR).applyQuaternion(q).add(at).applyMatrix4(into), new T.Vector3(...SLOPE).applyQuaternion(turn))
      else if (two) reach(0, wrist(-1, SECOND), turn)
    },
    wield(way, q, other, lies = false) {
      if (light || !load) return
      body.updateMatrix()
      trunk.updateMatrix()
      const into = body.matrix.clone().multiply(trunk.matrix).invert()
      const turn = new T.Quaternion().setFromRotationMatrix(into).multiply(q)
      const at = way.clone().add(new T.Vector3(0, SHOULDER, 0))
      if (lies) {
        shut(0, true)
        const along = UP.clone().applyQuaternion(turn)
        for (const i of [1, 0]) {
          const mid = new T.Vector3(...(i ? [0, 0, 0] : other)).applyQuaternion(q).add(at).applyMatrix4(into)
          const { it, back } = wraps(i, mid, along)
          if (i) load.o.position.copy(it.wrist).negate().applyQuaternion(back), load.o.quaternion.copy(back).multiply(turn)
        }
        return
      }
      const wrist = (k: number, [x, y, z]: Corner = [0, 0, 0]) => new T.Vector3(k * WRIST[0] + x, WRIST[1] + y, WRIST[2] + z).applyQuaternion(q).add(at).applyMatrix4(into)
      reach(1, wrist(1), turn)
      shut(0, true)
      reach(0, wrist(-1, other), turn)
    },
    hand(i, at, turn = STRAIGHT, much = 1) {
      if (light) return
      if (!at) return shut(i, false)
      const [arm, fore, k] = [arms[i], forearms[i], i ? 1 : -1]
      const [a, b] = [arm.quaternion.clone(), fore.quaternion.clone()]
      body.updateMatrix()
      trunk.updateMatrix()
      const into = body.matrix.clone().multiply(trunk.matrix).invert()
      const q = new T.Quaternion().setFromRotationMatrix(into).multiply(turn)
      reach(i, new T.Vector3(k * WRIST[0], WRIST[1] - MIDDLE, WRIST[2] - 0.04).applyQuaternion(turn).addScaledVector(at, 1 / whole).applyMatrix4(into), q)
      shut(i, true)
      const { grasp } = closed(i)
      if (much < 1) {
        arm.quaternion.slerpQuaternions(a, arm.quaternion.clone(), much)
        fore.quaternion.slerpQuaternions(b, fore.quaternion.clone(), much)
        grasp.quaternion.copy(arm.quaternion).multiply(fore.quaternion).invert().multiply(q)
      }
      grasp.updateWorldMatrix(true, false)
      root.worldToLocal(at.set(-k * WRIST[0], MIDDLE - WRIST[1], 0.04 - WRIST[2]).applyMatrix4(grasp.matrixWorld))
    },
    bear(at, under = 0) {
      if (light) return
      if (!at) return
      borne = true
      for (const o of held ?? []) if (o) o.visible = false
      body.updateMatrix()
      trunk.updateMatrix()
      const into = body.matrix.clone().multiply(trunk.matrix).invert()
      for (const i of [0, 1]) {
        const k = i ? 1 : -1
        const to = at[i].clone().divideScalar(whole).applyMatrix4(into)
        // from the wrist to the skin of the palm, which goes on where the arm ends: a few turns, and arm and hand agree
        const palm = new T.Vector3(0, TURNS - HAND, 0)
        const twist = new T.Quaternion().setFromAxisAngle(UP, (-k * under * Math.PI) / 2)
        for (let n = 0; n < 5; n++) {
          reach(i, to.clone().sub(palm), STRAIGHT)
          palm.set(-k * 0.075, TURNS - HAND, 0).applyQuaternion(arms[i].quaternion.clone().multiply(forearms[i].quaternion).multiply(twist))
        }
        forearms[i].quaternion.multiply(twist)
        shut(i, false)
      }
    },
    stoop(much) {
      if (light || much <= 0) return
      const [a, b] = [KNEE, ANKLE]
      const [drop, back, lean] = [1.05 * much, 0.42 * much, 1.2 * much]
      const down = HIP - drop - (HIP - KNEE - ANKLE)
      const far = Math.min(a + b - 0.005, Math.hypot(down, back))
      const knee = Math.PI - Math.acos((a * a + b * b - far * far) / (2 * a * b))
      const thigh = Math.atan2(back, down) + Math.acos((a * a + far * far - b * b) / (2 * a * far))
      legs.forEach((l, i) => {
        l.position.set(hips[i], HIP - drop, back)
        l.rotation.set(thigh, 0, (i ? 1 : -1) * 0.2 * much)
        shins[i].rotation.set(-knee, 0, 0)
        feet[i].rotation.set(knee - thigh, (i ? -1 : 1) * 0.2, 0)
      })
      steps.lose()
      body.position.set(0, HIP - drop, back)
      body.rotation.set(body.rotation.x - lean, 0, 0)
      head.rotation.x += lean * 0.45
      drape()
    },
    /** Goes along with what it says, until it is told to be quiet. */
    talk(on) {
      says = on
      if (!on) return
      const o = held?.[1]
      if (o) o.position.set(0, -HAND, 0), (o.rotation.x = 0)
      if (role?.talk) {
        const pose = role.talk(time)
        for (const i of [0, 1]) place(i, pose.arms[i], pose.elbows[i])
        if (pose.head) head.rotation.set(...pose.head)
        if (load) this.hold(-0.3)
        return
      }
      // whoever carries something talks with the other hand
      const k = load ? -1 : 1
      place(load ? 0 : 1, [0.45 + Math.sin(time * 5) * 0.25, 0, k * 0.34], [1.35 + Math.sin(time * 6.3) * 0.35, 0, k * -0.1])
      if (!both()) this.hold(-0.3)
      head.rotation.z = 0.04 + Math.sin(time * 4) * 0.06
      head.rotation.x = Math.sin(time * 7.1) * 0.04
    },
    wave(seconds) {
      phase += seconds
      live(seconds)
      const [i, k] = load ? [0, -1] : [1, 1]
      loose(1 - i, 0.06, 0.32, 0.03 + Math.sin(phase * 3.5) * 0.02)
      shut(0, false)
      // from the elbow, which stays low: a straight arm in the air is a salute
      arms[i].rotation.set(0.15, 0, k * (1.05 + Math.sin(phase * 7) * 0.05))
      forearms[i].rotation.set(0.1, 0, k * (1.95 + Math.sin(phase * 7) * 0.4))
      body.position.y = HIP + Math.abs(Math.sin(phase * 3.5)) * 0.08
      head.rotation.set(-0.02, 0, Math.sin(phase * 3.5) * 0.1)
      if (!both()) this.hold(-0.3)
    },
    sit() {
      swing = 0
      legs.forEach((l, i) => { l.position.set(hips[i], HIP, 0); l.rotation.set(1.42, 0, i ? 0.12 : -0.12) })
      shins.forEach((l) => l.rotation.set(-1.2, 0, 0))
      if (!light) feet.forEach((l, i) => l.rotation.set(-0.2, i ? -0.26 : 0.14, 0))
      steps.lose()
      for (const i of [0, 1]) place(i, [REACH * 2.2, 0, 0], [REACH * 1.4, 0, 0])
      body.position.set(0, HIP, 0)
      body.rotation.set(-0.06, 0, 0)
      drape()
      if (load) this.hold(0)
    },
    feel(what, seconds) { mind.feel(what, seconds); if (seconds === undefined) [lean, out] = STANCE[what] },
    look(at) { eyed = at },
    beat: () => [phase, swing, time],
    follow([a, b, c]) { [phase, swing, time] = [a, b, c] },
    dispose() {
      load?.o.removeFromParent()
      load = null
      root.traverse((o) => (o instanceof T.Mesh || o instanceof T.LineSegments) && o.geometry.dispose())
      skeleton?.dispose()
      for (const m of made) m.dispose()
    },
  }
}
