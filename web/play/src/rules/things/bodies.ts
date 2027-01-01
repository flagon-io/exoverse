/**
 * The body of anything with a roof and four wheels, out of a page of measurements: skins over cross-sections, open wheel arches, and a cabin whose
 * sides are divided into panes and posts, so that no two of them ever share a plane. `far` makes the same thing out of a tenth of the triangles.
 *
 * A Look is measured as a workshop would: how far from the nose, and how high from the road. What comes out is in feet like all furniture, with its nose
 * towards +z and the ground at 0.
 */
import type { Part, Tone } from '../home/furniture'
import type { Point } from '../home/plan'

export type Corner = [x: number, y: number, z: number]
/** A line up the side of the cabin: where it stands on the belt, and where it ends under the roof. */
type Post = [foot: number, roof: number]
export type Look = {
  size: [w: number, d: number, h: number]
  paint?: Tone
  /** From the nose to the front axle, from there to the rear one, and the wheels themselves. */
  fore: number
  base: number
  wheel: number
  tire: number
  rim: 'cover' | 'five' | 'many' | 'steel' | 'dish'
  /** Along the body: how far from the nose, how high its top is, its share of the full width, and how high its foot is from here on. */
  line: [at: number, top: number, wide: number, low: number][]
  /** What share of its width the cabin takes up at its foot and at the roof. */
  cabin: [foot: number, roof: number]
  /** In the middle, from the nose: the foot of the windshield, the front of the roof, its end, and the foot of the back window. */
  glass: [number, number, number, number]
  /** How far around the windshield and the back window bend at their ends. */
  bend?: [front: number, back: number]
  /** The side of the cabin from the front to the back: a pane, a post, or a wall in the paint, and where each ends. The last one ends where the cabin does. */
  side: ['pane' | 'post' | 'wall', Post?][]
  /** From where to where up the cabin its glass goes: at the sides, in front and behind. */
  up?: { side?: Post; front?: Post; back?: Post }
  /** Two doors behind, with a window in each. */
  split?: true
  /** Seams of the doors on the body, each a line down from the belt. */
  doors: number[]
  /** Lamps: from where to where up the nose and how far around its side, and the same behind. in: how close to the middle they begin. */
  lamps: { front: [low: number, high: number, long: number, inside: number]; back: [low: number, high: number, long: number, inside: number] }
  /** A mouth: half its width below and above, and from where to where it goes. */
  mouths: [below: number, above: number, low: number, high: number][]
  /** Bumpers and sills without paint, up to here. */
  clad?: number
  /** An open bed, from here to there, and how deep. */
  bed?: [from: number, to: number, deep: number]
  /** Rails along the roof. */
  rails?: true
  /** It stands so much higher, on wheels as wide apart as this. */
  lift?: number
  out?: number
  more?: (at: Surface, far: boolean) => Part[]
}
/** Where things are on a body that is there already, for whatever goes onto it. off: how far off the paint. */
export type Surface = {
  b: number; f: number; W: number
  skin: (at: number, y: number, off?: number) => Corner
  lid: (at: number, u: number, off?: number) => Corner
  wall: (at: number, up: number, off?: number) => Corner
  pane: (u: number, up: number, off?: number, back?: boolean) => Corner
  wrap: (from: number, to: number, y: (at: number) => Post, off?: number) => Corner[][]
}
export const GLASS: Tone = '#2f3f50'
export const GLINT: Tone = '#6e8ba3'
export const DARK: Tone = '#262a31'
export const TIRE: Tone = '#2f3238'
export const CLAD: Tone = '#474d56'
export const STEEL: Tone = '#c6ccd2'
export const LAMP: Tone = '#f1f5f2'
export const RED: Tone = '#c4392f'
export const PLATE: Tone = '#eef0ea'
/** The paint of whoever drives it: whoever draws it knows. */
export const PAINT: Tone = 0.03
/** How much room there is around a wheel, and how many degrees the front ones turn at most. */
export const [GAP, TURNS] = [0.17, 34]

export const lerp = (a: number, b: number, k: number) => a + (b - a) * k
const flip = ([x, y, z]: Corner): Corner => [-x, y, z]
export const both = (faces: Corner[][]) => [...faces, ...faces.map((f) => f.map(flip).reverse())]
export const bothLines = (lines: Corner[][]) => [...lines, ...lines.map((l) => l.map(flip))]
const cross = (f: Corner[]): Corner => {
  // around the whole face, as its first corners may lie in a line
  const n: Corner = [0, 0, 0]
  f.forEach((a, i) => { const b = f[(i + 1) % f.length]; n[0] += (a[1] - b[1]) * (a[2] + b[2]); n[1] += (a[2] - b[2]) * (a[0] + b[0]); n[2] += (a[0] - b[0]) * (a[1] + b[1]) })
  return n
}
/** Without faces that are nothing but a line. */
const real = (faces: Corner[][]) => faces.map((f) => f.filter((a, i) => { const b = f[(i + 1) % f.length]; return Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]) > 1e-4 })).filter((f) => f.length > 2 && Math.hypot(...cross(f)) > 1e-3)
/** Turns faces so that they look away from a spot. */
export const out = (faces: Corner[][], [x, y, z]: Corner) => faces.map((f) => { const n = cross(f); const [a, b, c] = [0, 1, 2].map((i) => f.reduce((s, p) => s + p[i], 0) / f.length); return n[0] * (a - x) + n[1] * (b - y) + n[2] * (c - z) < 0 ? [...f].reverse() : f })
/** Faces of any shape, all in one tone; its corners say how big it is. */
export function mesh(faces: Corner[][], tone: Tone, more: Partial<Part> = {}): Part {
  const all = [...faces, ...(more.lines ?? [])].flat()
  const span = (i: 0 | 1 | 2): [number, number] => [Math.min(...all.map((c) => c[i])), Math.max(...all.map((c) => c[i]))]
  return { form: 'mesh', x: span(0), y: span(1), z: span(2), tone, faces, ...more }
}
/** A skin over cross-sections that all have as many corners: each is its right half, from the bottom up, and the left one is its mirror. */
export function loft(sections: { z: number; half: Point[] }[]): Corner[][] {
  const rings = sections.map(({ z, half }) => [...half.map(([x, y]): Corner => [x, y, z]), ...half.map(([x, y]): Corner => [-x, y, z]).reverse()])
  const n = rings[0].length
  return real([
    ...rings.slice(1).flatMap((b, i) => b.map((_, k) => [rings[i][k], rings[i][(k + 1) % n], b[(k + 1) % n], b[k]])),
    [...rings[0]].reverse(),
    rings[rings.length - 1],
  ])
}
/** A box that tapers: its middle, its size at the foot, and how much of that is left at the top and in front. */
export function block(at: Corner, [w, h, d]: Corner, tone: Tone, { top = 0.8, front = 1, more = {} }: { top?: number; front?: number; more?: Partial<Part> } = {}): Part {
  const [x, y, z] = at
  const c = (i: number, j: number, k: number): Corner => { const s = (j > 0 ? top : 1) * (k > 0 ? front : 1); return [x + (i * w * s) / 2, y + (j * h * (k > 0 ? front : 1)) / 2, z + (k * d * (j > 0 ? top : 1)) / 2] }
  const f = [[c(-1, -1, -1), c(1, -1, -1), c(1, 1, -1), c(-1, 1, -1)], [c(-1, -1, 1), c(1, -1, 1), c(1, 1, 1), c(-1, 1, 1)], [c(1, -1, -1), c(1, -1, 1), c(1, 1, 1), c(1, 1, -1)], [c(-1, -1, -1), c(-1, -1, 1), c(-1, 1, 1), c(-1, 1, -1)], [c(-1, 1, -1), c(1, 1, -1), c(1, 1, 1), c(-1, 1, 1)], [c(-1, -1, -1), c(1, -1, -1), c(1, -1, 1), c(-1, -1, 1)]]
  // what is so small from afar has no underside
  return mesh(out(more.bare ? f.slice(0, 5) : f, at), tone, more)
}
/** A pipe through some spots. */
export function pipe(spots: Corner[], thick: number, tone: Tone, more: Partial<Part> = {}, sides = 6): Part {
  const faces = spots.slice(1).flatMap((b, i) => {
    const a = spots[i]
    const l = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) || 1
    const n: Corner = [(b[0] - a[0]) / l, (b[1] - a[1]) / l, (b[2] - a[2]) / l]
    const p: Corner = Math.abs(n[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0]
    const c = (u: Corner, v: Corner): Corner => { const w: Corner = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]; const m = Math.hypot(...w) || 1; return [w[0] / m, w[1] / m, w[2] / m] }
    const s = c(n, p)
    const t = c(s, n)
    const ring = (q: Corner) => Array.from({ length: sides }, (_, k): Corner => { const g = (k / sides) * Math.PI * 2; return [0, 1, 2].map((j) => q[j] + (s[j] * Math.cos(g) + t[j] * Math.sin(g)) * thick) as Corner })
    const [r, q] = [ring(a), ring(b)]
    const mid = a.map((v, j) => (v + b[j]) / 2) as Corner
    return out([...r.map((_, k) => [r[k], r[(k + 1) % sides], q[(k + 1) % sides], q[k]]), ...(i ? [] : [r]), ...(i === spots.length - 2 ? [q] : [])], mid)
  })
  return mesh(faces, tone, { crease: 62, ...more })
}

/** A wheel with a tire, a rim that lies back in it, and a hub. x: its outer side, k: whether that is the left or the right one. */
export function wheel(x: number, k: number, y: number, z: number, r: number, wide: number, rim: Look['rim'], far = false): Part[] {
  const n = far ? 10 : 24
  const at = (deep: number, far_: number, a: number): Corner => [k * (x - deep), y + Math.cos(a) * far_, z + Math.sin(a) * far_]
  const ring = (deep: number, far_: number, m = n) => Array.from({ length: m }, (_, i) => at(deep, far_, (i / m) * Math.PI * 2))
  /** What lies between two rings; from: something behind it. */
  const band = (a: Corner[], b: Corner[]) => a.map((_, i) => [a[i], a[(i + 1) % a.length], b[(i + 1) % a.length], b[i]])
  const of = (faces: Corner[][], tone: Tone, lines: Corner[][] = []) => mesh(out(faces, at(wide / 2, 0, 0)), tone, { bare: true, wheel: true, lines })
  const closed = (c: Corner[]) => [...c, c[0]]
  const rr = r * (rim === 'dish' ? 0.5 : 0.68)
  if (far) return [mesh(out([ring(0, r), ...band(ring(0, r), ring(wide, r))], at(wide / 2, 0, 0)), TIRE, { bare: true, wheel: true }), mesh(out([ring(-0.03, rr * 0.92, 6)], at(wide / 2, 0, 0)), rim === 'dish' ? '#e8ebe6' : rim === 'cover' || rim === 'steel' ? '#b0b6bc' : rim === 'many' ? '#858c94' : '#989fa6', { bare: true, wheel: true })]
  const s = r * 0.06
  const profile: [number, number][] = [[s * 0.4, rr], [0, rr + s], [0, r - s * 1.6], [s * 1.4, r], [wide - s * 1.4, r], [wide, r - s * 1.6], [wide, rr * 0.9]]
  const tire = profile.slice(1).flatMap(([d, q], i) => band(ring(profile[i][0], profile[i][1]), ring(d, q)))
  const back = r * 0.13
  const spokes: Corner[][] = []
  const lines: Corner[][] = []
  const spoke = (a: number, near: number, wide_: number, foot: number, deep: number) => {
    const q = (u: number, v: number, d: number): Corner => { const c = Math.cos(a), t = Math.sin(a); return [k * (x - d), y + c * v - t * u, z + t * v + c * u] }
    const top = [q(-foot, near, deep), q(foot, near, deep), q(wide_, rr * 0.95, deep * 0.55), q(-wide_, rr * 0.95, deep * 0.55)]
    const low = [q(-foot, near, back), q(foot, near, back), q(wide_, rr * 0.95, back), q(-wide_, rr * 0.95, back)]
    spokes.push(top, [top[0], top[3], low[3], low[0]], [top[1], top[2], low[2], low[1]])
    lines.push([top[0], top[3]], [top[1], top[2]])
  }
  if (rim === 'five') for (let i = 0; i < 5; i++) spoke((i / 5) * Math.PI * 2, r * 0.12, r * 0.12, r * 0.09, r * 0.03)
  if (rim === 'many') for (let i = 0; i < 10; i++) spoke((i / 10) * Math.PI * 2, r * 0.13, r * 0.045, r * 0.035, r * 0.03)
  const disc = rim === 'cover' || rim === 'steel' || rim === 'dish'
  const m = rim === 'cover' ? 9 : rim === 'dish' ? 6 : 8
  const holes = disc ? Array.from({ length: m }, (_, i) => {
    const [a, h] = [(i / m) * Math.PI * 2, (rim === 'cover' ? 0.24 : 0.17) * (9 / m)]
    const [q0, q1] = rim === 'cover' ? [0.52, 0.78] : [0.58, 0.82]
    return [[-h, q0], [h, q0], [h * 0.8, q1], [-h * 0.8, q1]].map(([u, v]) => at(r * 0.045 - 0.012, rr * v, a + u))
  }) : []
  const face = disc ? r * 0.045 : back
  return [
    of(tire, TIRE, [closed(ring(-0.004, r - s * 1.6)), closed(ring(s * 0.4 - 0.006, rr))]),
    of([...band(ring(s * 0.4, rr), ring(face, rr * 0.93)), ...(disc ? [ring(face, rr * 0.93)] : [])], rim === 'cover' ? '#aeb5bc' : rim === 'dish' ? '#e8ebe6' : STEEL),
    ...(disc ? [of(holes, DARK, holes.map(closed))] : [of([ring(face, rr * 0.93)], DARK), of(spokes, STEEL, lines)]),
    // the hub, with a cap on it, and what is seen of the wheel from the other side
    of([...band(ring(face, r * 0.17, 12), ring(r * 0.01, r * 0.14, 12)), ring(r * 0.01, r * 0.14, 12)], STEEL, [closed(ring(r * 0.01 - 0.006, r * 0.14, 12))]),
    of([ring(r * 0.01 - 0.008, r * 0.07, 8)], DARK),
    of([ring(wide - s * 2, rr * 0.92, 12)], DARK),
  ]
}

/** The same part somewhere else, and larger or smaller. */
export function moved(p: Part, [dx, dy, dz]: Corner, k = 1): Part {
  const span = (s: [number, number], by: number): [number, number] => [s[0] * k + by, s[1] * k + by]
  const spot = ([x, y, z]: Corner): Corner => [x * k + dx, y * k + dy, z * k + dz]
  const side = p.side?.map(([u, v]): Point => (p.form === 'front' ? [u * k + dx, v * k + dy] : p.form === 'flat' ? [u * k + dx, v * k + dz] : [u * k + dz, v * k + dy]))
  return { ...p, x: span(p.x, dx), y: span(p.y, dy), z: span(p.z, dz), ...(side && { side }), ...(p.faces && { faces: p.faces.map((f) => f.map(spot)) }), ...(p.lines && { lines: p.lines.map((f) => f.map(spot)) }) }
}

/** How high the axles are, seen from the body, and how large the arch around them is. */
export const archOf = (o: Look) => ({ y: o.wheel - (o.lift ?? 0), r: o.wheel + GAP * Math.max(1, o.wheel / 1.3) })
/** Half as wide as the wheels stand apart, on the outside. */
export const trackOf = (o: Look) => o.out ?? o.size[0] / 2 - 0.05

/** The same line without the bends that nobody sees from afar: how its ends are rounded, and whatever is nearly straight. */
const fewer = (line: Look['line']) => line.reduce<Look['line']>((kept, l, i) => {
  if (!i || i === line.length - 1) return [...kept, l]
  const [p, q] = [kept[kept.length - 1], line[i + 1]]
  const k = (l[0] - p[0]) / (q[0] - p[0])
  return i === 1 || i === line.length - 2 || [0.09, 0.03, 0.09].every((most, n) => Math.abs(lerp(p[n + 1], q[n + 1], k) - l[n + 1]) < most) ? kept : [...kept, l]
}, [])

export function body(o: Look, far = false): Part[] {
  const [w, d, h_] = o.size
  const lift = o.lift ?? 0
  const [b, f, W, h] = [-d / 2, d / 2, (o.lift ? o.size[0] * 0.63 : w) / 2, h_ - lift]
  const paint = o.paint ?? PAINT
  const z = (at: number) => f - at
  const { glass, cabin } = o
  const line = far ? fewer(o.line) : o.line
  // ---------- the lower half ----------
  const share = (at: number) => { let i = 1; while (i < line.length - 1 && line[i][0] < at) i++; return [i, Math.max(0, Math.min(1, (at - line[i - 1][0]) / (line[i][0] - line[i - 1][0] || 1)))] as const }
  const on = (at: number, n: 1 | 2 | 3) => { const [i, k] = share(at); return lerp(line[i - 1][n], line[i][n], k) }
  type Cut = { at: number; low: number; sunk?: number }
  const shoulder = Math.min(0.975, (cabin[0] + 1) / 2 + 0.02)
  /** The right half of a section, from its foot to the middle of its top. */
  const rows = (at: number): Point[] => {
    const [top, x, low] = [on(at, 1), W * on(at, 2), on(at, 3)]
    const all: Point[] = [[x * 0.93, low], [x * 0.985, low + 0.3], [x, Math.min(low + 0.86, lerp(low, top, 0.56))], [x * 0.978, top - 0.24], [x * shoulder, top - 0.06], [x * cabin[0], top], [x * 0.42, top + 0.05]]
    return far ? [all[0], all[1], all[3], all[5], all[6]] : all
  }
  /** How far out the side is at some height. */
  const across = (half: Point[], y: number) => {
    const side = half.slice(0, -1)
    const n = Math.max(1, side.findIndex((p) => p[1] >= y))
    const i = side[side.length - 1][1] < y ? side.length - 1 : n
    const k = Math.max(0, Math.min(1, (y - side[i - 1][1]) / (side[i][1] - side[i - 1][1] || 1)))
    return lerp(side[i - 1][0], side[i][0], k)
  }
  const section = ({ at, low, sunk = 0 }: Cut): { z: number; half: Point[] } => {
    const all = rows(at)
    const half = all.map(([x, y]): Point => (y < low ? [across(all, low), low] : [x, y]))
    if (sunk) half[half.length - 1] = [half[half.length - 2][0] - 0.16, half[half.length - 2][1] - sunk]
    return { z: z(at), half }
  }
  const arch = archOf(o)
  const axles = [o.fore, o.fore + o.base]
  const arches = axles.map((c): Cut[] => {
    const low = on(c, 3)
    // it begins at the foot of the body, or straight above that where the wheel's middle is higher
    const from = Math.asin(Math.max(0, Math.min(1, (low - arch.y) / arch.r)))
    const n = far ? 3 : 12
    const cuts = Array.from({ length: n + 1 }, (_, i): Cut => { const a = lerp(Math.PI - from, from, i / n); return { at: c + Math.cos(a) * arch.r, low: Math.max(low, arch.y + Math.sin(a) * arch.r) } })
    return [{ at: cuts[0].at, low: on(cuts[0].at, 3) }, ...cuts, { at: cuts[n].at, low: on(cuts[n].at, 3) }]
  })
  const free = (at: number) => arches.every((a) => at < a[0].at - 0.02 || at > a[a.length - 1].at + 0.02)
  const lowAt = (at: number) => { const a = arches.find((c) => at >= c[0].at && at <= c[c.length - 1].at); if (!a) return on(at, 3); const i = Math.max(1, a.findIndex((c) => c.at >= at)); return lerp(a[i - 1].low, a[i].low, (at - a[i - 1].at) / (a[i].at - a[i - 1].at || 1)) }
  // what the line has inside of an arch counts as well: only its foot is another
  const plain = line.map(([at]): Cut => ({ at, low: free(at) ? on(at, 3) : lowAt(at) }))
  const bed: Cut[] = o.bed ? [{ at: o.bed[0], low: 0 }, { at: o.bed[0] + 0.01, low: 0, sunk: o.bed[2] }, { at: o.bed[1] - 0.01, low: 0, sunk: o.bed[2] }, { at: o.bed[1], low: 0 }] : []
  const cuts = [...plain, ...arches.flat(), ...bed].map((c, i) => ({ ...c, i })).sort((p, q) => p.at - q.at || p.i - q.i).filter((c, i, all) => !i || c.at - all[i - 1].at > 1e-6 || c.low !== all[i - 1].low)
    .map((c) => ({ ...c, low: c.low || lowAt(c.at), sunk: o.bed && c.at > o.bed[0] + 0.005 && c.at < o.bed[1] - 0.005 ? o.bed[2] : 0 }))
  const rings = [...cuts].reverse().map(section)
  const [skins, under]: [Corner[][], Corner[][]] = [[], []]
  const n = rings[0].half.length
  const right = (r: (typeof rings)[number], k: number): Corner => [r.half[k][0], r.half[k][1], r.z]
  for (let i = 1; i < rings.length; i++) {
    const [p, q] = [rings[i - 1], rings[i]]
    for (let k = 1; k < n; k++) skins.push(...both([[right(p, k - 1), right(p, k), right(q, k), right(q, k - 1)]]))
    skins.push([right(p, n - 1), flip(right(p, n - 1)), flip(right(q, n - 1)), right(q, n - 1)])
    if (!far) under.push([flip(right(p, 0)), right(p, 0), right(q, 0), flip(right(q, 0))])
  }
  const cap = (r: (typeof rings)[number]) => [...r.half.map(([x, y]): Corner => [x, y, r.z]), ...r.half.map(([x, y]): Corner => [-x, y, r.z]).reverse()]
  skins.push([...cap(rings[0])].reverse(), cap(rings[rings.length - 1]))

  // ---------- where things are on it ----------
  const skin = (at: number, y: number, off = 0.014): Corner => [across(rows(at), y) + off, y, z(at)]
  /** On top of it; u: from the middle to the side. */
  const lid = (at: number, u: number, off = 0.014): Corner => { const half = rows(at); const [e, m] = [half[half.length - 2], half[half.length - 1]]; const x = u * e[0]; return [x, x < m[0] ? m[1] + off : lerp(m[1], e[1], (x - m[0]) / (e[0] - m[0])) + off, z(at)] }
  const wrap = (from: number, to: number, y: (at: number) => Post, off = 0.02) => {
    const at = [from, ...line.map((l) => l[0]).filter((s) => s > from + 0.01 && s < to - 0.01), to]
    // bent where the body is, or that would come through
    const up = (s: number) => { const [low, high] = y(s); return far ? [low, high].map((v) => skin(s, v, off)) : [low, ...rows(s).slice(1, -2).map((p) => Math.max(low, Math.min(high, p[1]))), high].map((v) => skin(s, v, off)) }
    return real(at.slice(1).flatMap((s, i) => { const [p, q] = [up(at[i]), up(s)]; return p.slice(1).map((_, k): Corner[] => [p[k], p[k + 1], q[k + 1], q[k]]) }))
  }

  // ---------- the cabin ----------
  const [bf, bb] = o.bend ?? [0.42, 0.22]
  const belt = (at: number) => on(at, 1) - 0.02
  const [g0, g1, g2, g3] = glass
  const eave = (at: number) => { const k = Math.max(0, Math.min(1, (at - g1) / (g2 - g1))); return h - 0.17 - 0.12 * (1 - Math.sin(Math.min(1, k * 1.6 + 0.12) * Math.PI * 0.5)) - 0.12 * Math.max(0, (k - 0.55) / 0.45) ** 2 }
  const level = belt(g0)
  const flank = (at: number, y: number) => W * Math.min(on(at, 2) + 0.02, 1) * lerp(cabin[0], cabin[1], (y - level) / (h - level))
  const roofed = (u: number, t: number): Corner => {
    const at = lerp(g1 + bf * 0.45 * u * u, g2 - bb * 0.5 * u * u, t)
    const y = eave(at)
    return [u * flank(at, y), y + Math.sqrt(Math.max(0, 1 - u * u)) * 0.17, z(at)]
  }
  /** Up a line on its side. */
  const along = ([foot, roof]: Post, v: number, off = 0): Corner => { const [at, y] = [lerp(foot, roof, v), lerp(belt(foot), eave(roof), v)]; return [flank(at, y) + off, y, z(at)] }
  const front = (u: number, v: number, off = 0): Corner => { const at = g0 + bf * u * u; const y = belt(at); const [p, q] = [[u * flank(at, y), y + 0.05 * (1 - u * u), z(at)], roofed(u, 0)]; return [lerp(p[0], q[0], v), lerp(p[1], q[1], v) + off, lerp(p[2], q[2], v) + off] }
  const rear = (u: number, v: number, off = 0): Corner => { const at = g3 - bb * u * u; const y = belt(at); const [p, q] = [[u * flank(at, y), y + 0.03 * (1 - u * u), z(at)], roofed(u, 1)]; return [lerp(p[0], q[0], v), lerp(p[1], q[1], v) + off * 0.5, lerp(p[2], q[2], v) - off] }
  /** What isn't glass: around the windows in front and behind, which are whole, and along one side, which has a mirror. */
  const [painted, black, wallPaint, wallBlack]: Corner[][][] = [[], [], [], []]
  const panes: Record<'front' | 'side' | 'back', { glass: Corner[][]; glint: Corner[][]; lines: Corner[][] }> = { front: { glass: [], glint: [], lines: [] }, side: { glass: [], glint: [], lines: [] }, back: { glass: [], glint: [], lines: [] } }
  const lines: Corner[][] = []
  // windshield and back window: columns of glass between two posts, a black foot, and the roof above
  const window = (which: 'front' | 'back', at: (u: number, v: number, off?: number) => Corner, [low, high]: Post) => {
    const p = o.split && which === 'back' ? 0.86 : which === 'back' && g3 - g2 < 0.9 ? 0.88 : 0.93
    const us = o.split && which === 'back' ? [-1, -p, -0.12, 0.12, p, 1] : far ? [-1, -p, 0, p, 1] : [-1, -p, -p * 0.5, 0, p * 0.5, p, 1]
    for (let i = 1; i < us.length; i++) {
      const [u, v] = [us[i - 1], us[i]]
      const q = (a: number, c: number, e = a, g = c) => [at(u, a), at(v, c), at(v, g), at(u, e)]
      const solid = i === 1 || i === us.length - 1 || (o.split && which === 'back' && i === 3)
      if (solid) { painted.push(q(0, 0, 1, 1)); continue }
      ;(which === 'front' ? black : painted).push(q(0, 0, low, low))
      painted.push(q(high, high, 1, 1))
      // the light falls across it at a slant, with a hard edge
      const lit = which === 'front' ? i === (far ? 3 : 4) : !far && i === 2
      if (!lit) panes[which].glass.push(q(low, low, high, high))
      else {
        const [k0, k1, m0, m1] = far ? [0.1, 0.28, 0.25, 0.43] : [0.2, 0.55, 0.5, 0.85]
        const g = (k: number, y: number) => at(lerp(u, v, k), y)
        panes[which].glass.push([g(0, low), g(k0, low), g(m0, high), g(0, high)], [g(k1, low), g(1, low), g(1, high), g(m1, high)])
        panes[which].glint.push([g(k0, low), g(k1, low), g(m1, high), g(m0, high)])
      }
    }
    const rim = (u0: number, u1: number) => { const n_ = far ? 1 : 4; const bow = (v: number, a: number, e: number) => Array.from({ length: n_ + 1 }, (_, i) => at(lerp(a, e, i / n_), v, 0.01)); panes[which].lines.push([...bow(low, u0, u1), ...bow(high, u1, u0), at(u0, low, 0.01)]) }
    if (o.split && which === 'back') { rim(-p, -0.12); rim(0.12, p); lines.push([rear(0, 0, 0.015), rear(0, 1, 0.015)]) } else rim(-p, p)
  }
  window('front', front, o.up?.front ?? [0.06, 0.94])
  window('back', rear, o.up?.back ?? [0.07, 0.92])
  // its sides, from one post to the next
  const [v0, v1] = o.up?.side ?? [0.06, 0.93]
  let from: Post = [g0 + bf, g1 + bf * 0.45]
  const last: Post = [g3 - bb, g2 - bb * 0.5]
  for (const [i, [what, till = last]] of o.side.entries()) {
    const start = from
    const cols = far ? 1 : Math.max(1, Math.ceil(Math.max(till[0] - from[0], till[1] - from[1]) / 1.3))
    const post = (k: number, slant = 0): Post => [lerp(start[0], till[0], k + (k > 0 && k < 1 ? slant : 0)), lerp(start[1], till[1], k)]
    const quad = (p: Post, q: Post, a: number, c: number) => [along(p, a), along(p, c), along(q, c), along(q, a)]
    for (let c = 0; c < cols; c++) {
      const [p, q] = [post(c / cols), post((c + 1) / cols)]
      if (what !== 'pane') { (what === 'post' ? wallBlack : wallPaint).push(quad(p, q, what === 'post' ? v0 : 0, what === 'post' ? v1 : 1)); if (what === 'post') wallPaint.push(quad(p, q, 0, v0), quad(p, q, v1, 1)); continue }
      wallPaint.push(quad(p, q, 0, v0), quad(p, q, v1, 1))
    }
    if (what === 'pane') {
      const wide = Math.min(till[0] - from[0], till[1] - from[1])
      const edge = (p: Post, v: number) => along(p, v)
      const strip = (a: [number, number], c: [number, number], into: Corner[][]) => into.push([edge(post(a[0]), v0), edge(post(a[1]), v1), edge(post(c[1]), v1), edge(post(c[0]), v0)])
      if (far || wide < 0.9) strip([0, 0], [1, 1], panes.side.glass)
      else {
        // it leans back everywhere as much, whatever its frame does
        const lean = 0.42
        const [a0, a1] = [Math.max(from[0], from[1] - lean), Math.min(till[0], till[1] - lean)]
        const slant = (k: number): [number, number] => { const s = lerp(a0, a1, k); return [(s - from[0]) / (till[0] - from[0]), (s + lean - from[1]) / (till[1] - from[1])] }
        const [k, g] = [slant(i ? 0.22 : 0.35), slant(i ? 0.42 : 0.55)]
        strip([0, 0], k, panes.side.glass)
        strip(k, g, panes.side.glint)
        strip(g, [1, 1], panes.side.glass)
      }
      const top = Array.from({ length: cols + 1 }, (_, c) => along(post(c / cols), v1, 0.01))
      panes.side.lines.push([along(from, v0, 0.01), ...top, along(till, v0, 0.01), along(from, v0, 0.01)])
    } else if (what === 'wall' && i < o.side.length - 1) lines.push([along(till, 0, 0.012), along(till, 1, 0.012)])
    from = till
  }
  const us = far ? [0.6, 1] : [0.42, 0.78, 0.94, 1]
  const ts = far ? [0, 0.5, 1] : [0, 0.12, 0.3, 0.5, 0.7, 0.88, 1]
  const roof: Corner[][] = []
  for (let i = 1; i < ts.length; i++) {
    us.forEach((u, j) => { if (j) roof.push(...both([[roofed(us[j - 1], ts[i - 1]), roofed(u, ts[i - 1]), roofed(u, ts[i]), roofed(us[j - 1], ts[i])]])) })
    roof.push([roofed(-us[0], ts[i - 1]), roofed(us[0], ts[i - 1]), roofed(us[0], ts[i]), roofed(-us[0], ts[i])])
  }
  const mid: Corner = [0, level + 0.2, z((g1 + g2) / 2)]
  const side = (all: Corner[][]) => out(both(all), mid)
  const seen = (all: Corner[][]) => out(all, mid)

  // ---------- what is on it ----------
  // its ink: along its foot, over the wheels, and around both ends; whatever else bends does so without a line
  const foot = (from: number, to: number) => { const at = [from, ...line.map((l) => l[0]).filter((s) => s > from + 0.01 && s < to - 0.01), to]; return at.map((s) => skin(s, on(s, 3), 0.01)) }
  const edges = [...bothLines([foot(0, arches[0][0].at), foot(arches[0][arches[0].length - 1].at, arches[1][0].at), foot(arches[1][arches[1].length - 1].at, d)]), ...[0, d].map((s) => { const p = skin(s, on(s, 3), 0.01); return [p, flip(p)] }),
    ...(o.bed ? bothLines([[lid(o.bed[0], 0), lid(o.bed[0], 0.96), lid(o.bed[1], 0.96), lid(o.bed[1], 0)], [skin(o.bed[0] - 0.2, on(o.bed[0], 1) - 0.03), skin(o.bed[0] - 0.2, on(d / 2, 3))]]) : [])]
  const arc = arches.map((a) => a.slice(1, -1).map((c) => skin(c.at, c.low + 0.02, 0.012)))
  const [nose, tail] = [on(0, 2) * W, on(d, 2) * W]
  const [fl, fh, fs, fi] = o.lamps.front
  const [rl, rh, rs, ri] = o.lamps.back
  const face = (x0: number, x1: number, low: number, high: number, off = 0.02): Corner[] => [[x0, low, f + off], [x1, low, f + off], [x1, high, f + off], [x0, high, f + off]]
  const stern = (x0: number, x1: number, low: number, high: number, off = 0.02): Corner[] => [[x1, low, b - off], [x0, low, b - off], [x0, high, b - off], [x1, high, b - off]]
  const slim = (at: number) => { const k = Math.min(1, at / fs); return [lerp(fl, lerp(fl, fh, 0.45), k), lerp(fh, fh + (on(Math.min(fs, 1), 1) - on(0, 1)) * 0.42, k)] as Post }
  // what goes around it from afar isn't bent as it is, and has to stay outside of it
  const snug = far ? 0.15 : 0.05
  const surface: Surface = { b, f, W, skin, lid, wall: (at, up, off = 0.014) => { const y = lerp(belt(at), eave(at), up); return [flank(at, y) + off, y, z(at)] }, pane: (u, v, off = 0.02, back = false) => (back ? rear : front)(u, v, off), wrap }
  const all: Part[] = [
    mesh(real(skins), paint, { stop: true, bare: true, lines: far ? [] : edges }),
    ...(far ? [] : [mesh(real(under), DARK, { bare: true })]),
    mesh([...seen(painted), ...side(wallPaint)], paint, { bare: true, stop: true }),
    mesh([...seen(black), ...side(wallBlack)], DARK, { bare: true }),
    mesh(seen(roof), paint, { bare: true, stop: true, lines: far ? [] : [...lines.flatMap((l) => (l[0][0] === 0 ? [l] : bothLines([l]))), ...bothLines([ts.map((t) => roofed(1, t)).map(([x, y, q]): Corner => [x + 0.012, y, q])]), ...[0, 1].map((t) => [-1, -0.94, -0.78, -0.42, 0, 0.42, 0.78, 0.94, 1].map((u): Corner => { const [x, y, q] = roofed(u, t); return [x, y + 0.012, q + (t ? -0.01 : 0.01)] }))] }),
    ...(['front', 'side', 'back'] as const).flatMap((k): Part[] => [
      mesh(k === 'side' ? side(panes[k].glass) : seen(panes[k].glass), GLASS, { bare: true, stop: true, glass: k, lines: far ? [] : k === 'side' ? bothLines(panes[k].lines) : panes[k].lines }),
      ...(panes[k].glint.length ? [mesh(k === 'side' ? side(panes[k].glint) : seen(panes[k].glint), GLINT, { bare: true, glass: k })] : []),
    ]),
    mesh(out(both([...(nose * fi < nose ? [face(nose * fi, nose, fl, fh)] : []), ...wrap(0.001, fs, slim)]), [0, fl, 0]), LAMP, { lamp: 'head', bare: far, crease: 60 }),
    mesh(out(both([...(ri < 1 ? [stern(tail * ri, tail, rl, rh)] : []), ...wrap(d - rs, d - 0.001, (at) => { const k = (d - at) / rs; return [lerp(rl, lerp(rl, rh, 0.2), k), rh] })]), [0, rl, 0]), RED, { lamp: 'tail', bare: far, crease: 60 }),
    mesh(o.mouths.map(([x0, x1, low, high]) => [[-x0, low, f + 0.02], [x0, low, f + 0.02], [x1, high, f + 0.02], [-x1, high, f + 0.02]] as Corner[]), DARK, { bare: far }),
    ...(o.clad ? [mesh(out(both([face(0, nose, on(0, 3), o.clad, 0.05), ...wrap(0.001, arches[0][0].at - 0.02, () => [on(1, 3) + 0.02, o.clad!], snug), stern(0, tail, on(d, 3), o.clad, 0.05), ...wrap(arches[1][arches[1].length - 1].at + 0.02, d - 0.001, () => [on(d - 1, 3) + 0.02, o.clad!], snug), ...wrap(arches[0][arches[0].length - 1].at + 0.02, arches[1][0].at - 0.02, () => [on(d / 2, 3) + 0.01, o.clad! - 0.22], snug - 0.02)]), [0, 1, 0]), CLAD, { bare: far, crease: 60 })] : []),
    // what is between the wheels, so that nobody looks through it from one side to the other
    { form: 'box', x: [-W + 1.5, W - 1.5], y: [on(d / 2, 3) - 0.06, on(d / 2, 1) - 0.7], z: [b + 1, f - 1], tone: DARK, bare: true },
    ...axles.flatMap((c) => [-1, 1].flatMap((k) => wheel(trackOf(o), k, o.wheel - lift, z(c), o.wheel, o.tire, o.rim, far))),
    ...[-1, 1].map((k) => { const at = g0 + bf + 0.42; const [x, y] = [flank(at, belt(at)), belt(at)]; return block([k * (x + 0.27), y + 0.3, z(at)], [0.46, 0.34, 0.28], paint, { top: 0.86, front: 0.78, more: { bare: far } }) }),
  ]
  if (!far) {
    const seam = (at: number): Corner[] => {
      // down from the belt, and around the rear wheel where that is in the way
      const low = on(at, 3) + 0.14
      const arch_ = arches[1][0].at - 0.12
      const from_ = Math.min(at, arch_)
      return [skin(at, on(at, 1) - 0.07), skin(at, 2.45), ...(at > arch_ ? [skin(lerp(from_, at, 0.55), 2.0), skin(from_, 1.45)] : [skin(at, 1.4)]), skin(from_, low)]
    }
    const seams = o.doors.map(seam)
    const foot = seams.map((s) => s[s.length - 1])
    seams.push(...foot.slice(1).map((q, i) => [foot[i], q]))
    // the hood, from the windshield to above the lamps
    seams.push([lid(g0 - 0.1, 0.97), lid(lerp(g0, 1, 0.5), 0.95), lid(1.0, 0.9), lid(0.55, 0.78), lid(0.5, 0)])
    // the trunk, or whatever else opens behind
    if (d - g3 > 1.2 && !o.bed) seams.push([lid(g3 + 0.12, 0.97), lid(d - 0.7, 0.95), [tail * 0.93, rh + 0.12, b - 0.012]], [[tail * 0.93, rh + 0.12, b - 0.012], [tail * 0.93, 1.95, b - 0.012], [0, 1.9, b - 0.012]])
    else if (!o.split) seams.push([[tail * 0.95, on(d, 1) - 0.12, b - 0.012], [tail * 0.95, (o.clad ?? 1.35) + 0.12, b - 0.012], [0, (o.clad ?? 1.35) + 0.12, b - 0.012]])
    else seams.push([[0, on(d, 1), b - 0.012], [0, o.clad! + 0.74, b - 0.012]])
    all.push(
      mesh([], DARK, { lines: bothLines([...seams, ...arc]) }),
      // where one fills it up, on one side only
      mesh([], DARK, { lines: [[[0, 0], [0.42, 0], [0.42, 0.42], [0, 0.42], [0, 0]].map(([u, y]) => flip(skin(o.fore + o.base - 0.2 + u, on(o.fore + o.base, 1) - 0.72 + y)))] }),
      ...o.doors.slice(1).flatMap((at) => [-1, 1].map((k) => { const [x, y] = [skin(at - 0.42, on(at, 1) - 0.36)[0], on(at, 1) - 0.36]; return block([k * (x + 0.03), y, z(at - 0.42)], [0.09, 0.11, 0.5], paint, { top: 0.7 }) })),
      // wipers, a plate at each end, a third brake light, and the exhaust
      mesh([[-0.72, -0.08], [0.0, 0.62]].map(([u, v]) => [front(u, 0.06, 0.05), front(u + 0.03, 0.1, 0.05), front(v, 0.25, 0.05), front(v, 0.2, 0.05)]), DARK, { bare: true }),
      ...(o.lift ? [] : [mesh([stern(-0.5, 0.5, ...(o.clad ? [o.clad + 0.2, o.clad + 0.68] as Post : [1.4, 1.88] as Post), 0.03)], PLATE)]),
      mesh([[rear(-0.12, 0.945, 0.03), rear(0.12, 0.945, 0.03), rear(0.12, 0.985, 0.03), rear(-0.12, 0.985, 0.03)]], RED, { lamp: 'tail', bare: true }),
      ...(o.lift || o.bed || o.split ? [] : [mesh([stern(-W * 0.62, W * 0.62, on(d, 3) + 0.02, on(d, 3) + 0.26, 0.016)], DARK), pipe([[W * 0.45, on(d, 3) + 0.06, b + 0.8], [W * 0.45, on(d, 3) + 0.04, b - 0.09]], 0.1, STEEL)]),
      ...(o.rails ? [-1, 1].map((k) => pipe([0.06, 0.12, 0.88, 0.94].map((t, i): Corner => { const [x, y, q] = roofed(0.93, t); return [k * x, y + (i % 3 ? 0.13 : 0), q] }), 0.05, CLAD)) : []),
    )
  }
  all.push(...(o.more?.(surface, far) ?? []))
  return lift ? all.map((p) => moved(p, [0, lift, 0])) : all
}
