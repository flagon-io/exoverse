/**
 * Where a walkway climbs too steeply to walk up it is a flight of stairs, whether or not the map says so. What a stretch is comes from what
 * the map tells, from how steep the ground is along it, and from how well that is known: a slope that was measured from space has to be
 * steeper and longer before anybody believes it.
 */
import type { Point } from './plan'

/** stairs: steps with landings, in town. ramp: a slope with something to hold on to. logs: a beam across a trail here and there. slope: just that. */
export type Climb = 'stairs' | 'ramp' | 'logs' | 'slope'
export type Told = { /** The map says these are steps. */ steps?: boolean; /** Bicycles or wheelchairs go there, or it runs along a street: never stairs. */ rolls?: boolean; town: boolean; /** The heights are from space. */ guess?: boolean; /** How long each step is, where the map has counted them. */ tread?: number; /** Whether a spot, and the way one walks there, belongs to a street: a sidewalk is as steep as that is. */ beside?: (at: Point, way: Point) => boolean; /** Whether a spot is in the middle of a street, where nobody builds stairs whatever the map says. */ street?: (at: Point) => boolean }
/** One flight, from its foot to its top, or a landing. In feet over the same level as the heights that came in. */
export type Flight = { from: Point; to: Point; low: number; high: number; /** How many steps. None is a landing. */ steps: number }
export type Stretch = { climb: Exclude<Climb, 'slope'>; flights: Flight[]; /** How far along the way it begins and ends, and the way in between. */ from: number; to: number; line: Point[]; /** Where it turns, and how high that landing is. */ turns: { at: Point; high: number }[] }

const EACH = 4 // feet between two looks at the ground
const RISER = 0.54 // feet, which is six and a half inches
const FLIGHT = 14 // steps before one may catch one's breath
const LANDING = 4 // feet
/** From how steep on it is what, in feet up a foot along. */
const FROM = { ramp: 0.12, stairs: 0.2, logs: 0.3 } as const
/** And how much steeper, longer and higher before a measurement from space counts. */
const DOUBT = { steep: 1.45, trail: 1.3, long: 40, rise: 8 } as const
const [LONG, RISE] = [15, 3]
/** Steeper than that nobody walks: it is the edge of a terrace, or a wall. */
const WALL = 1

/** What a spot on a walkway is, by how steep the ground is along it. */
export function climbOf(slope: number, { steps, rolls, town, guess }: Told): Climb {
  if (steps) return 'stairs'
  if (rolls) return 'slope'
  const k = guess ? DOUBT.steep : 1
  const steep = Math.abs(slope)
  if (steep > WALL) return 'slope'
  if (!town) return steep > FROM.logs * (guess ? DOUBT.trail : 1) ? 'logs' : 'slope'
  return steep > FROM.stairs * k ? 'stairs' : steep > FROM.ramp * k ? 'ramp' : 'slope'
}

/** A part of a line, from so far along it to so far. */
export function part(line: Point[], from: number, to: number): Point[] {
  const out: Point[] = []
  let u = 0
  for (let i = 1; i < line.length; i++) {
    const [[a, b], [c, d]] = [line[i - 1], line[i]]
    const l = Math.hypot(c - a, d - b)
    const [p, q] = [Math.max(from, u), Math.min(to, u + l)]
    if (l && q > p) {
      const on = (v: number): Point => (v === u ? line[i - 1] : v === u + l ? line[i] : [a + ((c - a) * (v - u)) / l, b + ((d - b) * (v - u)) / l])
      if (!out.length) out.push(on(p))
      out.push(on(q))
    }
    u += l
  }
  return out
}
/** What is left of a way without its flights of stairs. */
export function rest(line: Point[], all: Stretch[]): Point[][] {
  const stairs = all.filter((s) => s.climb === 'stairs')
  return [0, ...stairs.map((s) => s.to)].map((from, i) => part(line, from, stairs[i]?.from ?? Infinity)).filter((q) => q.length > 1)
}

/** The parts of a walkway that are more than a slope. half: half its width. */
export function climbs(high: (x: number, z: number) => number, line: Point[], half: number, told: Told): Stretch[] {
  const far = [0]
  for (let i = 1; i < line.length; i++) far.push(far[i - 1] + Math.hypot(line[i][0] - line[i - 1][0], line[i][1] - line[i - 1][1]))
  const all = far[far.length - 1]
  if (all < (told.steps ? 3 : LONG)) return []
  const spot = (u: number): { at: Point; way: Point } => {
    let i = 1
    while (i < line.length - 1 && u > far[i]) i++
    const [[a, b], [c, d]] = [line[i - 1], line[i]]
    const l = far[i] - far[i - 1] || 1
    const k = Math.max(0, Math.min(1, (u - far[i - 1]) / l))
    return { at: [a + (c - a) * k, b + (d - b) * k], way: [(c - a) / l, (d - b) / l] }
  }
  // it is looked at every few feet, and wherever it turns
  const us = [...new Set([...Array.from({ length: Math.max(2, Math.round(all / EACH) + 1) }, (_, i, ) => (i / Math.max(1, Math.round(all / EACH))) * all), ...far])].sort((a, b) => a - b).filter((u, i, q) => u <= all && (!i || u - q[i - 1] > 0.5 || far.includes(u)))
  const mid = us.map((u) => high(...spot(u).at))
  const slope = us.map((u) => {
    const [a, b] = [Math.max(0, u - 8), Math.min(all, u + 8)]
    return (high(...spot(b).at) - high(...spot(a).at)) / (b - a)
  })
  const kinds = slope.map((s, i) => told.street?.(spot(us[i]).at) ? 'slope' : climbOf(s, told.beside && !told.steps && !told.rolls && Math.abs(s) > FROM.ramp && told.beside(spot(us[i]).at, spot(us[i]).way) ? { ...told, rolls: true } : told))
  // two flights with a few feet between them are one
  for (let i = 0; i < kinds.length; i++) {
    if (kinds[i] === kinds[i - 1] || !i) continue
    let j = i
    while (j < kinds.length && kinds[j] === kinds[i]) j++
    if (j < kinds.length && kinds[j] === kinds[i - 1] && us[j] - us[i] < 10 && kinds[i - 1] !== 'slope') for (let k = i; k < j; k++) kinds[k] = kinds[i - 1]
  }
  const out: Stretch[] = []
  let turns: Stretch['turns'] = []
  const [least, up] = told.steps ? [0, 1.2] : told.guess ? [DOUBT.long, DOUBT.rise] : [LONG, RISE]
  for (let i = 0; i < kinds.length; ) {
    let j = i
    while (j + 1 < kinds.length && kinds[j + 1] === kinds[i]) j++
    const climb = kinds[i]
    let rise = 0
    turns = []
    for (let k = i + 1; k <= j; k++) rise += Math.abs(mid[k] - mid[k - 1])
    if (climb !== 'slope' && us[j] - us[i] >= least && rise >= up) out.push({ climb, from: us[i], to: us[j], line: part(line, us[i], us[j]), flights: climb === 'stairs' ? flightsOf(i, j, rise) : climb === 'logs' ? logs(us[i], us[j]) : [], turns })
    i = j + 1
  }
  return out

  /** The ground across the whole width: steps lie on the higher side, or the hill would come through them. */
  function over(i: number, first: number, last: number) {
    if (i === first || i === last) return mid[i]
    return across(us[i])
  }
  function across(u: number) {
    const { at: [x, z], way: [dx, dz] } = spot(u)
    return 0.04 + Math.max(high(x, z), high(x - dz * half, z + dx * half), high(x + dz * half, z - dx * half))
  }
  function flightsOf(first: number, last: number, climbed_: number): Flight[] {
    // as many as the map has counted, if one could climb them
    const own = told.tread ? climbed_ / ((us[last] - us[first]) / told.tread) : RISER
    const riser = own > 0.35 && own < 0.75 ? own : RISER
    let y = Array.from({ length: last - first + 1 }, (_, k) => over(first + k, first, last))
    let u = us.slice(first, last + 1)
    // it begins on the ground and is over all of it one step later, also where that lies askew
    if (u[u.length - 1] - u[0] > 6) for (const v of [u[0] + 1.3, u[u.length - 1] - 1.3]) {
      const h = across(v)
      if (h - high(...spot(v).at) < 0.2) continue
      const all = [...u.map((o, n) => [o, y[n]]), [v, h]].sort((m, n) => m[0] - n[0])
      ;[u, y] = [all.map((o) => o[0]), all.map((o) => o[1])]
    }
    // where it turns there is a landing as wide as the turn needs, as high as the ground gets on it
    const must = new Set<number>()
    far.forEach((t, i) => {
      if (i < 1 || i > line.length - 2 || t <= us[first] || t >= us[last]) return
      const [p, q] = [i, i + 1].map((k): Point => { const l = far[k] - far[k - 1] || 1; return [(line[k][0] - line[k - 1][0]) / l, (line[k][1] - line[k - 1][1]) / l] })
      const turn = Math.acos(Math.max(-1, Math.min(1, p[0] * q[0] + p[1] * q[1])))
      if (turn < 0.3) return
      const wide = (half + 0.5) * Math.min(1.4, Math.tan(turn / 2))
      const [a, b] = [t - Math.min(wide, (t - Math.max(us[first], far[i - 1])) * 0.45), t + Math.min(wide, (Math.min(us[last], far[i + 1]) - t) * 0.45)]
      const on = (v: number) => { let k = 1; while (k < u.length - 1 && u[k] < v) k++; return y[k - 1] + ((y[k] - y[k - 1]) * (v - u[k - 1])) / (u[k] - u[k - 1] || 1) }
      const level = Math.max(on(a), on(b), on(t))
      const all = [...u.map((v, k) => [v, y[k]]).filter(([v]) => v < a - 0.01 || v > b + 0.01), [a, level], [t, level], [b, level]].sort((m, n) => m[0] - n[0])
      ;[u, y] = [all.map((o) => o[0]), all.map((o) => o[1])]
      for (const v of [a, t, b]) must.add(v)
      turns.push({ at: line[i], high: level })
    })
    // straight as long as the ground is: it may not come through, nor lie far below
    const stops = [0]
    const split = (a: number, b: number) => {
      let [most, at] = [0.25, -1]
      for (let k = a + 1; k < b; k++) {
        // under the ground is worse than over it
        const d = y[k] - y[a] - ((y[b] - y[a]) * (u[k] - u[a])) / (u[b] - u[a])
        const off = d > 0 ? d * 2 : -d / 2
        if (off > most) [most, at] = [off, k]
        // and it turns only where one can stand
        if (off <= 0.25 && at < 0 && (must.has(u[k]) || far.includes(u[k]))) at = k
      }
      if (at < 0) { stops.push(b); return }
      split(a, at); split(at, b)
    }
    split(0, y.length - 1)
    const flights: Flight[] = []
    let climbed = 0
    const lay = (a: number, b: number, p: number, q: number) => {
      if (b - a < 0.2) return
      const steps = Math.abs(q - p) < 0.2 ? 0 : Math.max(1, Math.round(Math.abs(q - p) / riser))
      flights.push({ from: spot(a).at, to: spot(b).at, low: p, high: q, steps })
    }
    for (let k = 1; k < stops.length; k++) {
      let [a, p] = [u[stops[k - 1]], y[stops[k - 1]]]
      const [b, q] = [u[stops[k]], y[stops[k]]]
      const rise = q - p
      if (told.steps ? Math.abs(rise) < 0.2 : Math.abs(rise) / (b - a) < 0.06) { lay(a, b, p, q); continue }
      const count = Math.max(1, Math.round(Math.abs(rise) / riser))
      // as many steps as one likes, and then a landing, at the upper end of its flight: there it lies over the ground and not in it
      const parts = Math.max(1, Math.ceil((count + (climbed ? climbed * 0.5 : 0)) / FLIGHT))
      const long = (b - a) / parts
      for (let n = 0; n < parts; n++) {
        const to = p + rise / parts
        const flat = Math.abs(rise) / parts / Math.max(0.1, long - LANDING) < 0.85 && count / parts >= 8 ? LANDING : 0
        const c = a + long
        if (rise > 0) { lay(a, c - flat, p, to); if (flat) lay(c - flat, c, to, to) }
        else { if (flat) lay(a, a + flat, p, p); lay(a + flat, c, p, to) }
        ;[a, p] = [c, to]
      }
      climbed = count % FLIGHT
    }
    return flights
  }
  /** A beam wherever the ground has risen by a foot. */
  function logs(a: number, b: number): Flight[] {
    const out: Flight[] = []
    let last = high(...spot(a).at)
    for (let u = a; u <= b; u += 0.5) {
      const h = high(...spot(u).at)
      if (Math.abs(h - last) < 1.1) continue
      last = h
      const { at, way } = spot(u)
      out.push({ from: [at[0] - way[1] * half, at[1] + way[0] * half], to: [at[0] + way[1] * half, at[1] - way[0] * half], low: h, high: h, steps: 0 })
    }
    return out
  }
}
