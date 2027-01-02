/**
 * Two homes that are too close, and too far apart in height, for a terrace each: the ground between them lies as low as the lower one, and
 * the higher one stands on a foundation that shows. The land knows nothing of that, as it has one height to every spot. So whatever
 * is on that foundation is told apart from it here: where the house, its decks and its steps are, in as few rectangles as that takes.
 */
import { type House, turned } from '../home/house'
import type { Point } from '../home/plan'
import { apart, type Flat } from './grading'

export type Box = { x: number; z: number; half: number; deep: number }
/** What a house stands on. boxes: all of it. sides: the line around it, which is where its foundation shows. */
export type Footing = { boxes: Box[]; sides: [Point, Point][] }
/** A box of it out in the scene. high: where the ground floor is. */
export type Propped = Box & { turn: number; high: number }

const known = new WeakMap<House['plan'], Footing>()
export function footingOf({ plan, ZONES, HOUSE, SITE }: Pick<House, 'plan' | 'ZONES' | 'HOUSE' | 'SITE'>): Footing {
  const was = known.get(plan)
  if (was) return was
  const made = covered([...ZONES.map((q) => q.outline), ...HOUSE.outside.map(([o]) => o), ...HOUSE.steps.map(([o]) => o), SITE.shed])
  known.set(plan, made)
  return made
}
/** What lies under any of some outlines. Whatever isn't square counts with all that is around it. */
export function covered(outlines: Point[][]): Footing {
  const near = (n: number) => Math.round(n * 10) / 10
  const all = outlines.filter((o) => o.length > 2).map((o) => {
    const [xs, zs] = [o.map((p) => near(p[0])), o.map((p) => near(p[1]))]
    const square = o.every((p, k) => { const q = o[(k + 1) % o.length]; return Math.abs(p[0] - q[0]) < 0.05 || Math.abs(p[1] - q[1]) < 0.05 })
    return { b: [Math.min(...xs), Math.min(...zs), Math.max(...xs), Math.max(...zs)], o: square && o.length > 4 ? o : null }
  })
  const line = (k: 0 | 1) => [...new Set(all.flatMap(({ b, o }) => [b[k], b[k + 2], ...(o ?? []).map((p) => near(p[k]))]))].sort((a, b) => a - b)
  const [xs, zs] = [line(0), line(1)]
  const within = (o: Point[], x: number, z: number) => o.reduce((on, [a, b], i) => { const [c, d] = o[(i + 1) % o.length]; return b > z !== d > z && x < a + ((c - a) * (z - b)) / (d - b) ? !on : on }, false)
  const on = zs.slice(1).map((z1, j) => xs.slice(1).map((x1, i) => {
    const [x, z] = [(xs[i] + x1) / 2, (zs[j] + z1) / 2]
    return all.some(({ b, o }) => x > b[0] && x < b[2] && z > b[1] && z < b[3] && (!o || within(o, x, z)))
  }))
  const is = (i: number, j: number) => !!on[j]?.[i]
  // the largest first, whatever of it was had already
  const left = on.map((row) => [...row])
  const boxes: Box[] = []
  for (;;) {
    let best: { i: number; j: number; m: number; n: number; size: number } | null = null
    for (let j = 0; j < on.length; j++) for (let i = 0; i < on[j].length; i++) {
      if (!left[j][i]) continue
      // as far as it goes to either side, and from there as far as it goes up and down, or the other way around
      for (const wide of [true, false]) {
        let [a, b, c, d] = [i, i, j, j]
        const row = (v: number) => { for (let u = a; u <= b; u++) if (!is(u, v)) return false; return true }
        const column = (u: number) => { for (let v = c; v <= d; v++) if (!is(u, v)) return false; return true }
        const sideways = () => { while (column(a - 1)) a--; while (column(b + 1)) b++ }
        const upright = () => { while (row(c - 1)) c--; while (row(d + 1)) d++ }
        if (wide) { sideways(); upright() } else { upright(); sideways() }
        let size = 0
        for (let v = c; v <= d; v++) for (let u = a; u <= b; u++) if (left[v][u]) size += (xs[u + 1] - xs[u]) * (zs[v + 1] - zs[v])
        if (!best || size > best.size + 1e-6) best = { i: a, j: c, m: b, n: d, size }
      }
    }
    if (!best) break
    const { i, j, m, n } = best
    for (let v = j; v <= n; v++) for (let u = i; u <= m; u++) left[v][u] = false
    boxes.push({ x: (xs[i] + xs[m + 1]) / 2, z: (zs[j] + zs[n + 1]) / 2, half: (xs[m + 1] - xs[i]) / 2, deep: (zs[n + 1] - zs[j]) / 2 })
  }
  const sides: Footing['sides'] = []
  const along = (count: number, edge: (k: number) => boolean, at: (k: number) => Point) => {
    for (let k = 0, from = -1; k <= count; k++) {
      const open = k < count && edge(k)
      if (open && from < 0) from = k
      if (!open && from >= 0) { sides.push([at(from), at(k)]); from = -1 }
    }
  }
  for (let j = 0; j < zs.length; j++) along(xs.length - 1, (i) => is(i, j - 1) !== is(i, j), (i) => [xs[i], zs[j]])
  for (let i = 0; i < xs.length; i++) along(zs.length - 1, (j) => is(i - 1, j) !== is(i, j), (j) => [xs[i], zs[j]])
  return { boxes, sides }
}

/** Which of some homes stand above the ground next to the one below them, and by how much. */
export function propped(homes: Flat[]): Map<Flat, number> {
  const out = new Map<Flat, number>()
  for (const f of homes) {
    const by = Math.max(0, ...homes.filter((o) => o !== f && o.high < f.high - 0.05 && !apart(o, f)).map((o) => f.high - o.high))
    if (by) out.set(f, by)
  }
  return out
}
/** All that a house stands on, out in the scene. */
export const boxesOf = (house: House, at: { x: number; z: number; turn: number }, high: number): Propped[] => footingOf(house).boxes.map((b) => {
  const [x, z] = turned(at.x, at.z, at.turn, [b.x, b.z])
  return { ...b, x, z, turn: at.turn, high }
})

/** How far next to a wall one is still on its foundation, and how far what is up there goes along: eaves reach out over the yard, which a lawn and its bushes don't. */
export const [EDGE, EAVES, OVERHEAD] = [0.5, 4.5, 7]
/** How high something stands on any of them, or null where it stands on the land. y: how high above the floor it is. */
export function proppedAt(all: Propped[], x: number, z: number, y = 0): number | null {
  let best = y > OVERHEAD ? EAVES : EDGE, high: number | null = null
  // asked thousands of times a picture, and nearly always about something far away: no sine for that, and nothing for the garbage
  for (const p of all) {
    const a = x - p.x, b = z - p.z, i = p.half + best, j = p.deep + best
    if (a * a + b * b >= i * i + j * j) continue
    const turn = (-p.turn * Math.PI) / 180, c = Math.cos(turn), s = Math.sin(turn)
    const far = Math.max(Math.abs(a * c - b * s) - p.half, Math.abs(a * s + b * c) - p.deep)
    if (far < best) { best = far; high = p.high }
  }
  return high
}
