/**
 * What rooms fit into somebody's model of a house. It is cut across at the height of each storey, what one can't get to from outside is
 * the inside, and the walls are drawn right behind that. The model is all anybody sees from the street; these are the walls that count:
 * one walks between them, and whoever brought it goes on from there in the Editor.
 */
import { apply } from '../building'
import type { Form, Opening } from '../form'
import { inside } from '../house'
import type { Point } from '../plan'
import { meantStairs, middleOf, stairsWrong } from '../storeys'
import { DOOR, GLASS, type Standing } from './bring'

const CELL = 0.5
const THICK = 0.5
/** From the outside of the model to the outside of the wall. */
const BEHIND = 0.45
/** A storey and what is between two of them. */
const [LEAST, USUAL, BETWEEN] = [7.4, 9, 1]
/** What has to fit for somebody to live in it. */
const SMALLEST = 90
const round = (n: number) => Math.round(n * 100) / 100

/** Squares of half a foot, a few wider than the model on every side. */
type Cells = { w: number; h: number; x0: number; z0: number; on: Uint8Array }
const like = (c: Cells): Cells => ({ ...c, on: new Uint8Array(c.on.length) })
const count = (c: Cells) => c.on.reduce((n, v) => n + v, 0) * CELL * CELL
function paper(s: Standing): Cells {
  const [w, h] = [Math.ceil(s.wide / CELL) + 12, Math.ceil(s.deep / CELL) + 12]
  return { w, h, x0: (-w * CELL) / 2, z0: (-h * CELL) / 2, on: new Uint8Array(w * h) }
}
/** Its outlines at a height, drawn into the squares. */
function slice({ corners: c, faces }: Standing, y: number, into: Cells) {
  const at: number[] = []
  for (let f = 0; f < faces.length; f += 3) {
    at.length = 0
    for (let k = 0; k < 3; k++) {
      const [a, b] = [faces[f + k] * 3, faces[f + ((k + 1) % 3)] * 3]
      const [p, q] = [c[a + 1] - y, c[b + 1] - y]
      if (p > 0 === q > 0) continue
      const t = p / (p - q)
      at.push(c[a] + (c[b] - c[a]) * t, c[a + 2] + (c[b + 2] - c[a + 2]) * t)
    }
    if (at.length < 4) continue
    const n = Math.ceil(Math.hypot(at[2] - at[0], at[3] - at[1]) / (CELL * 0.4)) || 1
    for (let i = 0; i <= n; i++) {
      const [x, z] = [Math.floor((at[0] + ((at[2] - at[0]) * i) / n - into.x0) / CELL), Math.floor((at[1] + ((at[3] - at[1]) * i) / n - into.z0) / CELL)]
      if (x >= 0 && z >= 0 && x < into.w && z < into.h) into.on[z * into.w + x] = 1
    }
  }
}
/** Grown by so many squares, or shrunk with a minus. */
function grown(c: Cells, by: number): Cells {
  let from = c
  for (let n = 0; n < Math.abs(by); n++) {
    const to = like(c)
    const want = by > 0 ? 1 : 0
    to.on.fill(1 - want)
    for (let z = 0; z < c.h; z++) for (let x = 0; x < c.w; x++) {
      let hit = from.on[z * c.w + x] === want
      // round in the end: every second time by the corners as well
      for (let dz = -1; dz <= 1 && !hit; dz++) for (let dx = -1; dx <= 1 && !hit; dx++) {
        if (dx && dz && n % 2) continue
        const [u, v] = [x + dx, z + dz]
        hit = (u < 0 || v < 0 || u >= c.w || v >= c.h ? 0 : from.on[v * c.w + u]) === want
      }
      if (hit) to.on[z * c.w + x] = want
    }
    from = to
  }
  return from
}
/** Whatever hangs together with a spot. */
function spread(free: (i: number) => boolean, c: Cells, from: number, on: (i: number) => void) {
  const line = [from]
  on(from)
  while (line.length) {
    const i = line.pop()!
    const x = i % c.w
    for (const o of [x ? i - 1 : -1, x < c.w - 1 ? i + 1 : -1, i - c.w, i + c.w]) if (o >= 0 && o < c.on.length && free(o)) { on(o); line.push(o) }
  }
}
/** All that is closed in between two heights, without what is only thin: the largest piece of it. */
function closed(s: Standing, low: number, high: number): Cells {
  const lines = paper(s)
  for (let y = low; y <= high; y += 0.5) slice(s, y, lines)
  // a crack or a gap under a door doesn't let anybody in
  const shut = grown(lines, 2)
  const out = like(shut)
  spread((i) => !shut.on[i] && !out.on[i], out, 0, (i) => { out.on[i] = 1 })
  for (let i = 0; i < out.on.length; i++) out.on[i] = 1 - out.on[i]
  return largest(grown(grown(out, -5), 3))
}
function largest(c: Cells): Cells {
  const seen = new Uint8Array(c.on.length)
  let best: number[] = []
  for (let i = 0; i < seen.length; i++) if (c.on[i] && !seen[i]) {
    const own: number[] = []
    spread((o) => !!c.on[o] && !seen[o], c, i, (o) => { seen[o] = 1; own.push(o) })
    if (own.length > best.length) best = own
  }
  const out = like(c)
  for (const i of best) out.on[i] = 1
  return out
}
const both = (a: Cells, b: Cells): Cells => { const out = like(a); for (let i = 0; i < a.on.length; i++) out.on[i] = a.on[i] & b.on[i]; return out }

/** The outline of a piece, in straight walls: those that nearly run along the plan do. */
export function outlined(c: Cells): Point[] {
  const on = (x: number, z: number) => x >= 0 && z >= 0 && x < c.w && z < c.h && !!c.on[z * c.w + x]
  const start = c.on.indexOf(1)
  if (start < 0) return []
  const [sx, sz] = [start % c.w, Math.floor(start / c.w)]
  // around it, with the piece at the right
  const ring: Point[] = []
  let [x, z, d] = [sx, sz, 0]
  const ways = [[1, 0], [0, 1], [-1, 0], [0, -1]]
  do {
    ring.push([x, z])
    x += ways[d][0]; z += ways[d][1]
    // the two squares ahead, on either side of the way one goes
    const left = [[x, z - 1], [x, z], [x - 1, z], [x - 1, z - 1]][d]
    const right = [[x, z], [x - 1, z], [x - 1, z - 1], [x, z - 1]][d]
    if (on(left[0], left[1])) d = (d + 3) % 4
    else if (!on(right[0], right[1])) d = (d + 1) % 4
  } while ((x !== sx || z !== sz) && ring.length < c.on.length * 4)
  const feet = ring.map(([u, v]): Point => [c.x0 + u * CELL, c.z0 + v * CELL])
  return tidy(straightened(feet))
}
const off = (p: Point, a: Point, b: Point) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]); return l < 1e-9 ? Math.hypot(p[0] - a[0], p[1] - a[1]) : Math.abs((b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0])) / l }
/** Only the corners that count: whatever is less than this off a straight line isn't one. */
function straightened(ring: Point[], most = 0.72): Point[] {
  let far = 0
  ring.forEach((p, i) => { if (Math.hypot(p[0] - ring[0][0], p[1] - ring[0][1]) > Math.hypot(ring[far][0] - ring[0][0], ring[far][1] - ring[0][1])) far = i })
  const line = (from: number, to: number): Point[] => {
    let [best, at] = [most, -1]
    for (let i = from + 1; i < to; i++) { const d = off(ring[i % ring.length], ring[from], ring[to % ring.length]); if (d > best) [best, at] = [d, i] }
    return at < 0 ? [ring[from]] : [...line(from, at), ...line(at, to)]
  }
  return far ? [...line(0, far), ...line(far, ring.length)] : ring
}
function tidy(ring: Point[]): Point[] {
  let out = ring.map((p): Point => [...p])
  // a wall within 12 degrees of the plan runs along it, through its middle
  const n = out.length
  const along = out.map((p, i) => { const q = out[(i + 1) % n]; const [u, v] = [Math.abs(q[0] - p[0]), Math.abs(q[1] - p[1])]; return u > 2 && v < u * 0.21 ? 1 : v > 2 && u < v * 0.21 ? 0 : -1 })
  along.forEach((k, i) => {
    if (k !== 0 && k !== 1) return
    const j = (i + 1) % n
    const mid = Math.round(((out[i][k] + out[j][k]) / 2) * 4) / 4
    out[i][k] = mid; out[j][k] = mid
  })
  for (let again = true; again && out.length > 3; ) {
    again = false
    for (let i = 0; i < out.length && out.length > 3; i++) {
      const [a, b, c] = [out[(i + out.length - 1) % out.length], out[i], out[(i + 1) % out.length]]
      if (Math.hypot(b[0] - c[0], b[1] - c[1]) > 0.9 && off(b, a, c) > 0.2) continue
      // of a short wall, its two corners become one
      if (Math.hypot(b[0] - c[0], b[1] - c[1]) <= 0.9 && off(b, a, c) > 0.2) { const d = out[(i + 2) % out.length]; const m = corner(a, b, c, d); out[(i + 1) % out.length] = m ?? c }
      out.splice(i, 1)
      again = true
      break
    }
  }
  return (out = out.map(([x, z]): Point => [round(x), round(z)]))
}
/** Where two walls would meet, without the one between them, if that is close by. */
function corner(a: Point, b: Point, c: Point, d: Point): Point | null {
  const [ux, uz, vx, vz] = [b[0] - a[0], b[1] - a[1], d[0] - c[0], d[1] - c[1]]
  const det = ux * vz - uz * vx
  if (Math.abs(det) < 1e-6) return null
  const t = ((c[0] - a[0]) * vz - (c[1] - a[1]) * vx) / det
  const p: Point = [a[0] + ux * t, a[1] + uz * t]
  return Math.hypot(p[0] - b[0], p[1] - b[1]) < 1.5 ? p : null
}
const area = (q: Point[]) => Math.abs(q.reduce((s, [x, z], i) => { const [u, v] = q[(i + 1) % q.length]; return s + x * v - u * z }, 0) / 2)
/** The way out of a wall of a ring that runs clockwise on the plan. */
const outOf = (a: Point, b: Point): Point => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [(b[1] - a[1]) / l, -(b[0] - a[0]) / l] }
/** All its walls so much farther in, or null if nothing sensible is left. */
export function inset(q: Point[], by: number): Point[] | null {
  const out = q.map((b, i): Point => {
    const [a, c] = [q[(i + q.length - 1) % q.length], q[(i + 1) % q.length]]
    const [m, n] = [outOf(a, b), outOf(b, c)]
    const k = 1 + m[0] * n[0] + m[1] * n[1]
    return k < 0.2 ? [b[0] - m[0] * by, b[1] - m[1] * by] : [round(b[0] - ((m[0] + n[0]) / k) * by), round(b[1] - ((m[1] + n[1]) / k) * by)]
  })
  const [was, is] = [area(q), area(out)]
  // a wall that turned around has become too short for this
  const turned = out.some((a, i) => { const j = (i + 1) % out.length; return (out[j][0] - a[0]) * (q[j][0] - q[i][0]) + (out[j][1] - a[1]) * (q[j][1] - q[i][1]) < 0.05 })
  return is < was && !turned ? out : null
}

/** Pieces of one kind that hang together or nearly do, as boxes. */
function pieces({ corners: c, faces, paint }: Standing, kinds: number[], kind: number) {
  let all: number[][] = []
  for (let f = 0; f < paint.length; f++) {
    if (kinds[paint[f]] !== kind) continue
    const v = [0, 1, 2].map((k) => faces[f * 3 + k] * 3)
    let box = [0, 1, 2].map((k) => Math.min(...v.map((i) => c[i + k]))).concat([0, 1, 2].map((k) => Math.max(...v.map((i) => c[i + k]))))
    all = all.filter((o) => {
      if ([0, 1, 2].some((k) => o[k] > box[k + 3] + 0.35 || o[k + 3] < box[k] - 0.35)) return true
      box = box.map((b, k) => (k < 3 ? Math.min(b, o[k]) : Math.max(b, o[k])))
      return false
    })
    all.push(box)
  }
  return all.filter((b) => b[4] - b[1] > 0.8 && Math.max(b[3] - b[0], b[5] - b[2]) > 0.8)
}

/** The colors that most of its walls, its roof and the rest have. */
function colored(s: Standing, colors: string[], kinds: number[], eave: number) {
  const [walls, roofs] = [colors.map(() => 0), colors.map(() => 0)]
  const c = s.corners
  for (let f = 0; f < s.paint.length; f++) {
    const [a, b, d] = [0, 1, 2].map((k) => s.faces[f * 3 + k] * 3)
    const [ux, uy, uz, vx, vy, vz] = [c[b] - c[a], c[b + 1] - c[a + 1], c[b + 2] - c[a + 2], c[d] - c[a], c[d + 1] - c[a + 1], c[d + 2] - c[a + 2]]
    const [x, y, z] = [uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx]
    if (Math.abs(y) < Math.hypot(x, z) * 0.3) walls[s.paint[f]] += Math.hypot(x, z)
    else if ((c[a + 1] + c[b + 1] + c[d + 1]) / 3 > eave - 1) roofs[s.paint[f]] += Math.abs(y)
  }
  const top = (of: number[], not: number[] = []) => { const ok = of.map((v, i) => (kinds[i] === 0 && !not.includes(i) ? v : -1)); const i = ok.indexOf(Math.max(...ok)); return ok[i] > 0 ? i : -1 }
  const wall = top(walls)
  const roof = top(roofs)
  const second = top(walls, [wall, roof])
  const door = kinds.indexOf(DOOR)
  const or = (i: number, usual: string) => colors[i] ?? usual
  return { wall: or(wall, '#d9cdb8'), roof: or(roof, '#6d6470'), trim: or(second, '#f3ead8'), door: or(door, '#8a5a3c') }
}

export type Measured = { form: Form; /** What was found: how much room there is on each floor, in square feet. */ rooms: number[]; windows: number; doors: number }
/**
 * A home to go with a model that stands. storeys: one or two, or as many as it looks like. model: what the form calls it.
 * It says in words why nobody can live in one.
 */
export function measured(s: Standing, colors: string[], kinds: number[], name: string, model: Form['model'], storeys?: 1 | 2): Measured {
  const doors = pieces(s, kinds, DOOR).filter((b) => b[1] < 6 && b[4] - b[1] > 4 && b[4] - b[1] < 12)
  const front = doors.toSorted((a, b) => b[5] - a[5])[0]
  // a door that somebody made says where the floor is
  const floor = round(front ? Math.max(0.35, Math.min(5, front[1])) : 0.6)
  const first = closed(s, floor + 0.3, floor + 6.6)
  const ground = count(first)
  if (ground < SMALLEST) throw new Error('No room fits into it. Make it larger, or turn it onto its feet')
  // the storeys go as high as it is nearly as wide as below
  let eave = floor + LEAST
  for (let y = floor + LEAST; y < s.high; y += 1) { if (count(closed(s, y - 1.5, y)) < ground * 0.55) break; eave = y }
  const two = storeys ? storeys === 2 : eave - floor > LEAST * 2 + BETWEEN - 0.6
  // a wall that leans in takes room away at the top of a storey
  const over = (low: number, high: number) => { const [a, b] = [closed(s, low, high), closed(s, high - 0.4, high)]; const c = both(a, b); return count(c) > count(a) * 0.4 ? largest(grown(grown(c, -2), 2)) : a }
  /** Walls inside of a piece. Around a tower a straight one would come out between its corners, so there they stand farther in. */
  const ringOf = (cells: Cells) => {
    const q = outlined(cells)
    const free = grown(cells, -1)
    const out = (ring: Point[]) => ring.reduce((n, a, i) => {
      const c = ring[(i + 1) % ring.length]
      const l = Math.hypot(c[0] - a[0], c[1] - a[1])
      for (let d = 0; d < l; d += CELL) { const [x, z] = [a[0] + ((c[0] - a[0]) * d) / l, a[1] + ((c[1] - a[1]) * d) / l]; if (!free.on[Math.floor((z - cells.z0) / CELL) * cells.w + Math.floor((x - cells.x0) / CELL)]) n++ }
      return n
    }, 0)
    const all = [BEHIND + THICK / 2, 0.9, 1.1, 1.3, 1.5, 1.8, 0.5, 0.25].map((by) => inset(q, by)).filter((o) => o !== null)
    return all.find((o) => !out(o)) ?? all.toSorted((m, n) => out(m) - out(n))[0] ?? q
  }
  /** How high walls on this outline go before they come out through a roof, up to most. */
  const under = (q: Point[], from: number, most: number) => {
    const fits = (y: number) => {
      const c = closed(s, y - 0.15, y + 0.25)
      let [all, out] = [0, 0]
      for (let i = 0; i < c.on.length; i++) if (inside(q, c.x0 + ((i % c.w) + 0.5) * CELL, c.z0 + (Math.floor(i / c.w) + 0.5) * CELL)) { all++; if (!c.on[i]) out++ }
      return out <= all * 0.02
    }
    let high = LEAST
    for (const step of [2, 0.5]) while (high + step <= most && fits(from + high + step)) high += step
    // the squares are half a foot, and what hangs over the eaves counts as inside
    return Math.max(LEAST, high - 0.9)
  }
  const main = over(floor + 0.3, floor + LEAST)
  const lower = ringOf(main)
  if (lower.length < 3 || area(lower) < SMALLEST) throw new Error('No room fits into it. Make it larger, or turn it onto its feet')
  const free_ = under(lower, floor, two ? 24 : 12)
  // two storeys share what is upright; under a roof that begins too low for that the upper one is narrower
  let height = round(two ? (free_ >= LEAST * 2 + BETWEEN ? Math.min(11, (free_ - BETWEEN) / 2) : Math.min(USUAL, free_)) : free_)
  let upper: Point[] | null = null
  let above = round(floor + height + BETWEEN)
  let tall = height
  if (two) {
    // nothing upstairs hangs over the street: the wall under it carries it
    const q = ringOf(both(over(above + 0.3, above + LEAST), main))
    if (q.length > 2 && area(q) >= SMALLEST) {
      upper = area(q) > area(lower) * 0.93 && under(lower, above, LEAST + 0.25) > LEAST ? lower : q
      tall = round(under(upper, above, 11))
      // the same above as below looks best, where there is room for it
      if (Math.abs(tall - height) < 1) tall = Math.min(tall, height)
    } else { height = round(Math.min(12, free_)); above = floor }
  }

  const b: Form['buildings'][number] = {
    id: 'house', at: [0, 0], turn: 0, usual: { sill: Math.min(3, height - 5), head: Math.min(6.9, height - 0.6), door: Math.min(6.9, height - 0.6) },
    levels: [{ id: 'main', name: 'Main floor', floor, height }, ...(upper ? [{ id: 'up', name: 'Upstairs', floor: above, height: tall }] : [])],
    corners: {}, walls: [], lines: [], openings: [], rooms: [], stairs: [], roofs: [],
  }
  const rings: [string, Point[]][] = [['main', lower], ...(upper ? [['up', upper] as [string, Point[]]] : [])]
  for (const [level, ring] of rings) {
    const ids = ring.map((p, i) => { const id = `${level} ${i + 1}`; b.corners[id] = p; return id })
    ids.forEach((id, i) => b.walls.push({ id: `${level} wall ${i + 1}`, level, path: [id, ids[(i + 1) % ids.length]], thick: THICK }))
    b.rooms.push({ id: `${level} room`, level, at: within(ring), finish: 'wide' })
  }
  const top = upper ? 'up' : 'main'
  const peak = s.high - (b.levels.at(-1)!.floor + b.levels.at(-1)!.height)
  const ring = upper ?? lower
  const span = Math.min(...[0, 1].map((k) => Math.max(...ring.map((p) => p[k])) - Math.min(...ring.map((p) => p[k]))))
  const pitch = Math.round(Math.max(3, Math.min(14, (peak / (span / 2 || 1)) * 12)) * 2) / 2
  b.roofs.push({ id: 'roof 1', level: top, kind: peak < 3 ? 'flat' : ring.length === 4 ? 'gable' : 'hip', ...(peak >= 3 && { pitch, eave: 1 }) })
  if (upper && upper !== lower && area(upper) < area(lower) * 0.93) b.roofs.push({ id: 'roof 2', level: 'main', kind: 'flat' })

  // ---------- doors and windows, where the model has them ----------
  const wallsOf = (level: string) => b.walls.filter((w) => w.level === level).map((w) => { const [p, q] = w.path.map((c) => b.corners[c]); return { w, p, q, long: Math.hypot(q[0] - p[0], q[1] - p[1]), out: outOf(p, q) } })
  const lies = (box: number[], level: string) => {
    const [mx, mz] = [(box[0] + box[3]) / 2, (box[2] + box[5]) / 2]
    let best: { wall: ReturnType<typeof wallsOf>[number]; at: number; width: number; far: number } | null = null
    for (const wall of wallsOf(level)) {
      const { p, q, long, out } = wall
      const [ux, uz] = [(q[0] - p[0]) / long, (q[1] - p[1]) / long]
      const far = (mx - p[0]) * out[0] + (mz - p[1]) * out[1]
      const at = (mx - p[0]) * ux + (mz - p[1]) * uz
      const width = Math.abs(ux) * (box[3] - box[0]) + Math.abs(uz) * (box[5] - box[2])
      const deep = Math.abs(out[0]) * (box[3] - box[0]) + Math.abs(out[1]) * (box[5] - box[2])
      if (far < -1 || far > 4 || at < 0.8 || at > long - 0.8 || deep > width) continue
      if (!best || Math.abs(far) < Math.abs(best.far)) best = { wall, at, width, far }
    }
    return best
  }
  const free = (wall: string, at: number, width: number) => b.openings.every((o) => o.wall !== wall || Math.abs(o.at - at) >= (o.width + width) / 2 + 0.4)
  const put = (o: Omit<Opening, 'id'>) => { b.openings.push({ id: `opening ${b.openings.length + 1}`, ...o }) }
  const enter = (at: ReturnType<typeof lies>, front_: boolean) => {
    if (!at) return false
    const width = round(Math.max(3, Math.min(3.6, at.width)))
    if (at.wall.long < width + 1) return false
    const mid = round(Math.max(width / 2 + 0.5, Math.min(at.wall.long - width / 2 - 0.5, at.at)))
    if (!free(at.wall.w.id, mid, width)) return false
    put({ wall: at.wall.w.id, at: mid, width, kind: 'door', doors: [{ name: front_ ? 'Front door' : `Door ${b.openings.length + 1}`, hinge: 'start', swing: 'right', inset: 0.1 }], ...(floor > 0.8 && { porch: { kind: 'stoop' as const } }), ...(floor <= 0.8 && { porch: { kind: 'step' as const, depth: 4 } }) })
    return true
  }
  let entered = 0
  for (const box of doors.toSorted((p, q) => q[5] - p[5]).slice(0, 6)) if (enter(lies(box, 'main'), !entered)) entered++
  if (!entered) {
    // the wall that looks to the street and is closest to it, unless it is only a corner
    const best = wallsOf('main').filter((w) => w.long > 5).toSorted((p, q) => worth(q) - worth(p))[0] ?? wallsOf('main').toSorted((p, q) => q.long - p.long)[0]
    enter({ wall: best, at: best.long / 2, width: 3.2, far: 0 }, true)
    entered = 1
  }
  const glass = pieces(s, kinds, GLASS)
  let windows = 0
  for (const l of b.levels) {
    const [low, high] = [l.floor + 0.35, l.floor + l.height - 0.45]
    for (const box of glass) {
      const [y0, y1] = [Math.max(low, box[1]), Math.min(high, box[4])]
      if (y1 - y0 < 1.2 || y1 - y0 < (box[4] - box[1]) * 0.35 || b.openings.length > 60) continue
      const at = lies(box, l.id)
      if (!at) continue
      const width = round(Math.max(1.2, Math.min(at.width, at.wall.long - 1.2, 14)))
      const mid = round(Math.max(width / 2 + 0.5, Math.min(at.wall.long - width / 2 - 0.5, at.at)))
      if (width < 1.2 || !free(at.wall.w.id, mid, width)) continue
      put({ wall: at.wall.w.id, at: mid, width, kind: 'window', sill: round(y0 - l.floor), head: round(y1 - l.floor) })
      windows++
    }
  }
  // nobody said where its windows are: some along every wall, so that there is light in it
  if (!windows) for (const l of b.levels) for (const { w, long } of wallsOf(l.id)) {
    const n = Math.min(4, Math.floor(long / 9))
    for (let i = 0; i < n; i++) { const at = round((long * (i + 0.5)) / n); if (free(w.id, at, 3)) { put({ wall: w.id, at, width: 3, kind: 'window' }); windows++ } }
  }

  const door = b.openings.find((o) => o.doors?.[0].name === 'Front door')!
  const { p, q, long, out } = wallsOf('main').find(({ w }) => w.id === door.wall)!
  const out_ = (by: number): Point => [round(p[0] + ((q[0] - p[0]) * door.at) / long + out[0] * by), round(p[1] + ((q[1] - p[1]) * door.at) / long + out[1] * by)]
  let form: Form = {
    format: 'exoverse-home', version: 1, name, units: 'ft', buildings: [b], colors: colored(s, colors, kinds, eave), ...(model && { model }), things: [], devices: [], decks: [], steps: [], posts: [], rails: [], solids: [],
    site: { plants: [], fences: [], gates: [], solids: [] }, start: { at: out_(16), turn: 0 },
  }
  if (upper) {
    const made = climb(form, lower, upper, door)
    // without a way up there is no upstairs
    if (made) form = made
    else return measured(s, colors, kinds, name, model, 1)
  }
  return { form, rooms: rings.map(([, r]) => Math.round(area(r))), windows, doors: entered }
}
const worth = ({ p, q, long, out }: { p: Point; q: Point; long: number; out: Point }) => out[1] * 30 + (p[1] + q[1]) * 0.3 + Math.min(long, 24) * 0.8
/** A spot well inside of an outline. */
function within(ring: Point[]): Point {
  const [xs, zs] = [0, 1].map((k) => ring.map((p) => p[k]))
  let [best, at] = [-1, ring[0]]
  for (let x = Math.min(...xs) + 1; x < Math.max(...xs); x += 1.5) for (let z = Math.min(...zs) + 1; z < Math.max(...zs); z += 1.5) {
    if (!inside(ring, x, z)) continue
    const d = Math.min(...ring.map((a, i) => { const c = ring[(i + 1) % ring.length]; const l = (c[0] - a[0]) ** 2 + (c[1] - a[1]) ** 2 || 1; const k = Math.max(0, Math.min(1, ((x - a[0]) * (c[0] - a[0]) + (z - a[1]) * (c[1] - a[1])) / l)); return Math.hypot(x - a[0] - (c[0] - a[0]) * k, z - a[1] - (c[1] - a[1]) * k) }))
    if (d > best) [best, at] = [d, [round(x), round(z)]]
  }
  return at
}
/** Stairs along a wall, away from the front door. */
function climb(form: Form, lower: Point[], upper: Point[], door: Opening): Form | null {
  const b = form.buildings[0]
  const w = b.walls.find((o) => o.id === door.wall)!
  const [p, q] = w.path.map((c) => b.corners[c])
  const long = Math.hypot(q[0] - p[0], q[1] - p[1])
  const at: Point = [p[0] + ((q[0] - p[0]) * door.at) / long, p[1] + ((q[1] - p[1]) * door.at) / long]
  const [xs, zs] = [0, 1].map((k) => upper.map((c) => c[k]))
  const spots: { at: Point; far: number }[] = []
  for (let x = Math.min(...xs) + 2; x < Math.max(...xs); x += 2) for (let z = Math.min(...zs) + 2; z < Math.max(...zs); z += 2) if (inside(upper, x, z) && inside(lower, x, z)) spots.push({ at: [x, z], far: Math.hypot(x - at[0], z - at[1]) })
  // beside a wall first, and rather far from the door
  const edge = ({ at: [x, z] }: { at: Point }) => Math.min(...upper.map((a, i) => off([x, z], a, upper[(i + 1) % upper.length])))
  spots.sort((m, n) => (edge(m) > 3.2 ? 100 : 0) - m.far - ((edge(n) > 3.2 ? 100 : 0) - n.far))
  for (const bend of [undefined, 'left', 'right'] as const) for (const s of spots.slice(0, 60)) {
    const made = meantStairs(b, 'main', s.at, null, { width: 3.2, bend })
    if (!made || made.wrong || stairsWrong(b, made.stairs)) continue
    const m = made.stairs
    const next = apply(form, { of: 'house', do: 'add_stairs', level: 'main', at: middleOf(m), turn: m.turn, width: 3.2, bend })
    return next.buildings[0].stairs.length ? next : null
  }
  return null
}
