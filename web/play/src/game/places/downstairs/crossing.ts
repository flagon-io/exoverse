/**
 * What there is to see on the first crossing: the dark, the ink that lies flat, and what is in it. A reflection is the thing itself, upside down under a sheet
 * of dark glass, and nothing is rendered twice for it: for as long as the boat is alone, everything else is put away. When is in rules/story/crossing.ts.
 */
import * as T from 'three'
import { ALONE, boatAt, breathes, comes, covers, dark, ink, opens, over, shows, turnedBy, type Way, yawOf } from '@/rules/story/crossing'
import { RIVER } from '@/rules/places/downstairs'
import { dice } from '@/rules/base/rough'
import type { V3 } from '@/rules/space/planets'
import type { Corner } from '@/engine/paint/solid'
import type { Stage } from '@/game/places/towns'
import { still } from '@/scene/earth/land'
import { ferry, lantern } from './downparts'
import { type Draw, paint, poly, posed, troupe } from '@/scene/kit/kit'

const TAU = Math.PI * 2
const smooth = (a: number, b: number, v: number) => { const k = Math.max(0, Math.min(1, (v - a) / (b - a))); return k * k * (3 - 2 * k) }
const mix = (a: number, b: number, k: number) => a + (b - a) * k
/** Black, but not so black that a line of ink would get lost in it. */
const NIGHT = new T.Color('#0b0710')
/** What one sees through the ink: a hole in it, so wide and no wider, or it would end somewhere. */
const [CLEAR, SHEET] = [58, 420]
const RADIUS = 66

/** How far it leans, for each foot that it goes down: away from whoever looks into the ink from the side, so that they see all the way through it. */
const LEANS = 0.8
/** Up the shaft, which is down here: ledge over ledge, each lit along its edge by the fire below. */
const shaft: Draw = (q) => {
  const roll = dice(84)
  const n = 44
  const at = (i: number, r: number, y: number): Corner => [Math.cos((i / n) * TAU) * r + y * LEANS, y, Math.sin((i / n) * TAU) * r]
  const [rim, top] = ['#ff7a26', '#7a3a34'].map(paint)
  const walls = ['#4a2430', '#5a2c30', '#3d1d28'].map(paint)
  for (let k = 0; k < 6; k++) {
    const [y, low] = [-64 - k * 58, -64 - (k + 1) * 58]
    const inner = RADIUS - 13 + (k % 2) * 2
    for (let i = 0; i < n; i++) {
      const wall = walls[Math.floor(roll() * 3)]
      q.triangles([at(i, inner, y), at(i + 1, inner, y), at(i + 1, RADIUS, y), at(i, inner, y), at(i + 1, RADIUS, y), at(i, RADIUS, y)], top)
      q.triangles([at(i, inner, y), at(i + 1, inner, y), at(i + 1, inner, y - 3.4), at(i, inner, y), at(i + 1, inner, y - 3.4), at(i, inner, y - 3.4)], rim)
      q.triangles([at(i, RADIUS, y - 3), at(i + 1, RADIUS, y - 3), at(i + 1, RADIUS, low), at(i, RADIUS, y - 3), at(i + 1, RADIUS, low), at(i, RADIUS, low)], wall)
      q.line(at(i, inner, y), at(i + 1, inner, y))
      if (i % 2) q.line(at(i, RADIUS, y - 3), at(i, RADIUS, low))
    }
  }
  // the ceiling, with fire in its cracks
  const end = -64 - 6 * 58
  poly(q, Array.from({ length: n }, (_, i) => at(i, RADIUS, end)), paint('#5c2222'))
  for (let k = 0; k < 7; k++) { let [x, z, a] = [end * LEANS + (roll() - 0.5) * 70, (roll() - 0.5) * 70, roll() * TAU]; for (let j = 0; j < 4; j++) { a += (roll() - 0.5) * 1.4; const [u, v, w] = [x + Math.cos(a) * 24, z + Math.sin(a) * 24, 3.4 - j * 0.8]; q.triangles([[x - Math.sin(a) * w, end + 1, z + Math.cos(a) * w], [x + Math.sin(a) * w, end + 1, z - Math.cos(a) * w], [u, end + 1, v]], paint('#ffb032')); [x, z] = [u, v] } }
}

/** Half as long as the eye is, from one corner to the other. */
const LONG = 30
const bulge = (x: number, z: number) => 5 * Math.max(0, 1 - (x / 42) ** 2 - (z / 30) ** 2)
const sag = (x: number) => 4.5 * (1 - (x / LONG) ** 2)
/** Its face, as far as one sees any of it: a hide like a hill, with one eye. x along the eye, -z to the brow. */
const hide: Draw = (q) => {
  const [W, D, step] = [150, 104, 4]
  const high = (x: number, z: number) => {
    const far = (x / W) ** 2 + (z / D) ** 2
    const brow = 9 * Math.exp(-(((z + 21 + (x / 34) ** 2 * 3) / 6) ** 2)) * smooth(74, 30, Math.abs(x + 4))
    const cheek = 5 * Math.exp(-(((z - 23 - (x / 40) ** 2 * 2) / 7) ** 2)) * smooth(66, 20, Math.abs(x))
    const folds = 1.5 * Math.sin((Math.hypot(x * 0.55, z) - 18) * 0.42) * smooth(30, 40, Math.hypot(x * 0.6, z)) * smooth(110, 50, Math.hypot(x, z))
    return -30 * far - 16 * Math.max(0, far - 0.55) ** 2 * 6 + brow + cheek + folds - 3
  }
  const shades = ['#351d30', '#472a40', '#5c3850', '#734a5e'].map(paint)
  const light = new T.Vector3(0.35, 0.72, -0.6).normalize()
  /** How much light a spot gets. Where that crosses from one shade to the next, the triangle is cut there: else the edge would be a staircase. */
  const lit = (x: number, z: number) => new T.Vector3(high(x - 1, z) - high(x + 1, z), 2, high(x, z - 1) - high(x, z + 1)).normalize().dot(light)
  const steps = [-2, 0.52, 0.72, 0.86, 2]
  type Lit = [p: Corner, n: number]
  const cut = (all: Lit[], at: number, side: number): Lit[] => all.flatMap(([p, n], i): Lit[] => {
    const [q, m] = all[(i + 1) % all.length]
    const [a, b] = [(n - at) * side, (m - at) * side]
    const u = a / (a - b)
    return [...(a >= 0 ? [[p, n] as Lit] : []), ...(a * b < 0 ? [[[mix(p[0], q[0], u), mix(p[1], q[1], u), mix(p[2], q[2], u)], at] as Lit] : [])]
  })
  for (let x = -W; x < W; x += step) for (let z = -D; z < D; z += step) {
    const corners = ([[0, 0], [step, 0], [step, step], [0, step]] as const).map(([i, j]) => [x + i, z + j] as const)
    if (corners.every(([i, j]) => Math.hypot(i / W, j / D) >= 1)) continue
    // what is over the edge goes back onto it, or it would end in teeth
    const p = corners.map(([i, j]): Lit => { const k = Math.max(1, Math.hypot(i / W, j / D)); const [u, v] = [i / k, j / k]; return [[u, high(u, v), v], lit(u, v)] })
    for (const three of [[p[0], p[1], p[2]], [p[0], p[2], p[3]]]) for (let k = 0; k < 4; k++) {
      const some = cut(cut(three, steps[k], 1), steps[k + 1], -1)
      if (some.length > 2) poly(q, some.map(([o]) => o), shades[k], false)
    }
  }
  const wrinkle = (from: number, till: number, z: (x: number) => number) => { const w: Corner[] = []; for (let x = from; x <= till; x += 4) w.push([x, high(x, z(x)) + 0.4, z(x)]); q.line(...w) }
  wrinkle(-44, 40, (x) => -15 - (x / 40) ** 2 * -5); wrinkle(-52, 46, (x) => -27 + (x / 40) ** 2 * 4); wrinkle(-30, 36, (x) => 18 - (x / 34) ** 2 * 6); wrinkle(-20, 40, (x) => 28 - (x / 40) ** 2 * 5)
}
/** The ball, and lids as far apart as said. Both pictures of it have the same corners in the same order. */
const eye = (open: number): Draw => (q) => {
  const n = 30
  const x = (i: number) => -LONG + (i / n) * LONG * 2
  const lens = (i: number) => 1 - (x(i) / LONG) ** 2
  const [upper, lower] = [(i: number) => sag(x(i)) - open * 17 * lens(i) ** 0.8, (i: number) => sag(x(i)) + open * 5 * lens(i)]
  const on = (i: number, z: number, up: number): Corner => [x(i), bulge(x(i), z) + up, z]
  const strip = (from: (i: number) => number, to: (i: number) => number, rows: number, up: number | ((i: number) => number), c: (r: number) => T.Color) => {
    const o = (i: number, z: number) => on(i, z, typeof up === 'number' ? up : up(i))
    for (let r = 0; r < rows; r++) for (let i = 0; i < n; i++) {
      const z = (k: number, j: number) => mix(from(k), to(k), j / rows)
      q.triangles([o(i, z(i, r)), o(i + 1, z(i + 1, r)), o(i + 1, z(i + 1, r + 1)), o(i, z(i, r)), o(i + 1, z(i + 1, r + 1)), o(i, z(i, r + 1))], c(r))
    }
  }
  const [back, front] = [(i: number) => -17 * lens(i) ** 0.7 - 2, (i: number) => 16 * lens(i) ** 0.7 + 2]
  // as wide as the lids are apart and a little more, right into the corners, where it meets them. Behind closed lids it lies deeper
  const tucked = (i: number) => Math.min(1, lens(i) * 3)
  strip((i) => upper(i) - 2.5 * tucked(i), (i) => lower(i) + 2.5 * tucked(i), 4, (i) => (-3.4 - (1 - open) * 5) * tucked(i), () => paint('#ffb52e'))
  // the iris is round, and what is in the middle of it is not
  const round = (r: number, w: number, up: number, c: T.Color) => { const m = 22; const at = (i: number): Corner => { const [u, v] = [Math.cos((i / m) * TAU) * r * w, Math.sin((i / m) * TAU) * r - 1]; return [u, bulge(u, v) + up, v] }; for (let i = 0; i < m; i++) q.triangles([[0, bulge(0, -1) + up, -1], at(i), at(i + 1)], c) }
  round(14.5, 1, -2.9, paint('#e8781a')); round(11.5, 1, -2.6, paint('#ffd060')); round(11, 0.3, -2.2, paint('#22080f'))
  strip(back, upper, 5, 0, (r) => paint(['#5c3850', '#6b4358', '#734a5e', '#7d5265', '#6b4358'][r]))
  strip(lower, front, 3, 0, (r) => paint(['#6b4358', '#5c3850', '#472a40'][r]))
  // where they meet
  strip((i) => upper(i) - 1.5, upper, 1, 0.3, () => paint('#1c0a12')); strip(lower, (i) => lower(i) + 1, 1, 0.3, () => paint('#1c0a12'))
  for (const [k, u] of [[0.3, 1], [0.62, 1]] as const) q.line(...Array.from({ length: n - 5 }, (_, i) => on(i + 3, mix(back(i + 3), upper(i + 3), k), 0.4 * u)))
}
/** The same thing upside down, and as dark as ink makes it. */
function under(draw: Draw, much: number) {
  const p = posed(draw)
  for (const all of [p.q.points, p.q.edges]) for (let i = 1; i < all.length; i += 3) all[i] = -all[i]
  for (let i = 0; i < p.q.colors.length; i++) p.q.colors[i] *= much
  return p
}
/** Whoever holds the oar, as much of them as one sees in ink. */
const somebody: Draw = (q) => { q.add(new T.CylinderGeometry(0.8, 1.7, 3.8, 14).translate(0, 1.9, 0), paint('#4a3344'), 40); q.add(new T.SphereGeometry(1.2, 14, 9).translate(0, 4.5, 0), paint('#57394e'), 40); q.add(new T.ConeGeometry(0.8, 1.8, 10).translate(0, 6, 0), paint('#4a3344'), 40) }

/** Between the ink and the eyes: round spots and rings that lie on it. */
const flat = (r: number, c: string): Draw => (q) => poly(q, Array.from({ length: 28 }, (_, i): Corner => [Math.cos((i / 28) * TAU) * r, 0, Math.sin((i / 28) * TAU) * r]), paint(c), false)
const ripple: Draw = (q) => { const m = 56; for (let i = 0; i < m; i++) { const at = (k: number, r: number): Corner => [Math.cos((k / m) * TAU) * r * 0.62, 0, Math.sin((k / m) * TAU) * r]; q.triangles([at(i, 1), at(i + 1, 1), at(i + 1, 0.985), at(i, 1), at(i + 1, 0.985), at(i, 0.985)], paint('#4c3346')) } }

/** Everything for it, or for a place where it has been seen: then it is never made. stays: what is not put away. */
export function nightfall(s: Stage, stays: () => T.Object3D[]) {
  const root = new T.Group()
  s.root.add(root)
  const cast = troupe(root, 11, { lit: true, near: [200, 700] })
  const [hole, skin, lids, warm, hot, ...rings] = [posed(shaft), posed(hide), posed(eye(0), eye(1)), posed(flat(4.4, '#241114')), posed(flat(2.2, '#4a2214')), posed(ripple), posed(ripple), posed(ripple)].map((p) => cast.add(p))
  const [hull, rower, light] = [under((q) => ferry(q, q, q), 0.6), under(somebody, 0.8), under(lantern(0), 0.8)].map((p) => cast.add(p))
  // the ink itself: clear in the middle, and black before it ends
  const [around, rows] = [48, [0, 0.45, 0.72, 0.9, 1, SHEET / CLEAR]]
  const [points, colors, index]: [number[], number[], number[]] = [[], [], []]
  rows.forEach((r, j) => { for (let i = 0; i < around; i++) { const a = (i / around) * TAU; points.push(Math.cos(a) * r * CLEAR, 0, Math.sin(a) * r * CLEAR); colors.push(NIGHT.r, NIGHT.g, NIGHT.b, 1); if (j) { const [p, u] = [(j - 1) * around, (i + 1) % around]; index.push(p + i, p + around + i, p + u, p + u, p + around + i, p + around + u) } } })
  const tint = new T.BufferAttribute(new Float32Array(colors), 4)
  const glass = still(new T.MeshBasicMaterial({ vertexColors: true, transparent: true, side: T.DoubleSide, fog: false }))
  const sheet = new T.Mesh(new T.BufferGeometry().setAttribute('position', new T.Float32BufferAttribute(points, 3)).setAttribute('color', tint).setIndex(index), glass)
  sheet.frustumCulled = false
  sheet.renderOrder = 3
  root.add(sheet)
  cast.build()
  let away: T.Object3D[] = []
  let was: T.Color | null = null
  const back = () => { for (const o of away) o.visible = true; away = [] }
  /** Nothing of it, but there: so that it doesn't have to be got ready when it is wanted. */
  const rest = () => {
    back()
    const scene = s.root.parent
    if (was && scene instanceof T.Scene) { (scene.background as T.Color).copy(was); scene.fog?.color.copy(was) }
    was = null
    s.own.dusk = null
    for (const i of [hole, skin, lids, warm, hot, ...rings, hull, rower, light]) cast.set(i, 0, RIVER.y - 30, -600, 0, 0)
    cast.moved()
    glass.opacity = 0
    const [x, y, z] = boatAt(0.5, 1)
    sheet.position.set(x, y - 1, z)
  }
  rest()
  return {
    rest,
    /** How it is at that time. */
    at(t: number, way: Way, lamp: V3, who: V3) {
      const scene = s.root.parent
      if (!(scene instanceof T.Scene)) return
      was ??= (scene.background as T.Color).clone()
      const [d, k, seen, cover] = [dark(t), ink(t), shows(t), covers(t)]
      const alone = t > ALONE[0] && t < ALONE[1]
      ;(scene.background as T.Color).copy(was).lerp(NIGHT, d)
      scene.fog?.color.copy(scene.background as T.Color)
      // it comes closer by the same share every moment. Once nothing else is there it can go again, but for the end of the shaft
      s.own.dusk = alone ? { near: mix(70, 34, cover), far: mix(520, 250, cover) } : { near: 900 * (19 / 900) ** d, far: 9000 * (31 / 9000) ** d }
      back()
      if (alone) { const kept = new Set([root, ...stays()]); for (const o of s.root.children) if (o.visible && !kept.has(o)) { o.visible = false; away.push(o) } }
      const middle = boatAt(over(9), way)
      const yaw = yawOf(way)
      const put = (i: number, p: V3, scale = 1, sway = 0, turn = 0, pitch = 0, roll = 0) => { const [x, y, z] = turnedBy(p, way); cast.set(i, middle[0] + x, RIVER.y + y, middle[2] + z, yaw + turn, scale, sway, pitch, roll) }
      const [come, open] = [comes(t), opens(t)]
      // the bottom falls away to make room, along the way it leans
      const falls = 80 * smooth(9, 11.4, t)
      put(hole, [-falls * LEANS, -falls, 0], alone ? 1 : 0)
      // it breathes, and then it doesn't
      const air = 1.6 * Math.sin(t * 1.4) * breathes(t)
      const p: V3 = [mix(-60, -3, come), -30 - (1 - come) * 24 + air + open * 3, mix(170, 0, come)]
      for (const i of [skin, lids]) put(i, p, alone && come > 0 ? 1 : 0, i === lids ? open : 0, Math.PI / 2, 0, 0)
      const [bx, , bz] = boatAt(over(t), way)
      const out = Math.min(k, 1) * (1 - 0.72 * cover) * (1 + 0.03 * Math.sin(t * 7))
      cast.set(warm, lamp[0], RIVER.y + 0.2, lamp[2], 0, out); cast.set(hot, lamp[0], RIVER.y + 0.26, lamp[2], 0, out)
      // and what is in the boat, once more
      cast.set(hull, bx, RIVER.y, bz, yawOf(1) + Math.PI, alone ? 1 : 0); cast.set(rower, who[0], 2 * RIVER.y - who[1], who[2], 0, alone ? 1 : 0); cast.set(light, lamp[0], 2 * RIVER.y - lamp[1], lamp[2], 0, alone ? 1 - 0.7 * cover : 0)
      rings.forEach((i, j) => { const u = (t - 5.6 - j * 0.9) / 4.4; cast.set(i, bx, RIVER.y + 0.16, bz, yaw, u > 0 && u < 1 && k > 0.9 ? 12 + u * 44 : 0) })
      cast.moved()
      sheet.position.set(middle[0], RIVER.y + 0.12, middle[2])
      glass.opacity = k
      for (let j = 0; j < rows.length; j++) { const a = mix(1, [0.34, 0.4, 0.62, 0.9, 1, 1][j], seen); for (let i = 0; i < around; i++) tint.setW(j * around + i, a) }
      tint.needsUpdate = true
    },
  }
}
