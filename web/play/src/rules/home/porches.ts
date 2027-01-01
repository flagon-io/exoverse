/**
 * What makes a house look like one from the street: a step, a stoop or a porch in front of a door, and the boards around its windows and
 * at its corners. All of it hangs on what is there already, a porch on its door and the boards on the walls, so it goes wherever they go
 * and nobody has to put it right. internal/form/porches.go does the same.
 */
import { beside, offEdge, round, within } from '../base/cells'
import type { Building, Level, Opening, Porch, Trim, Wall } from './form'
import type { Floor, Plan, Point } from './plan'

export type Look = { name: string; width: number; /** What it is wider than its door, if it isn't as wide as that. */ more: number; depth: number; made: NonNullable<Porch['made']>; roof?: boolean }
export const PORCHES: Record<Porch['kind'], Look> = {
  step: { name: 'Step', width: 0, more: 1, depth: 3, made: 'stone' },
  stoop: { name: 'Stoop', width: 6, more: 2, depth: 4.5, made: 'stone' },
  porch: { name: 'Porch', width: 12, more: 4, depth: 6, made: 'wood', roof: true },
  deck: { name: 'Deck', width: 14, more: 2, depth: 10, made: 'wood' },
}
export const WIDEST = 60
export const DEEPEST = [2, 24] as const
/** What a new house gets. */
export const TRIM: Trim = { corners: true, windows: 'boards', foot: true, band: true }
const [BOARD, RISE, TREAD] = [0.36, 0.62, 1]

type House = Plan['house']
type Bit = NonNullable<House['trims']>[number]
/** A straight piece of wall with a way out of the house. */
export type Side = { /** From here along it, on the middle of the wall. */ on: (d: number) => Point; from: number; to: number; dir: Point; /** Half its thickness. */ half: number }

const add = (p: Point, q: Point, k: number): Point => [p[0] + q[0] * k, p[1] + q[1] * k]
/** Which way is out of the house from a spot in a wall; null if it is in the middle of it, or stands in the open. */
export function outward(rings: Point[][], p: Point, dir: Point, half: number): Point | null {
  const n: Point = [-dir[1], dir[0]]
  const [one, two] = [1, -1].map((s) => rings.some((q) => within(q, add(p, n, s * (half + 0.3)))))
  return one === two ? null : one ? [-n[0] || 0, -n[1] || 0] : n
}
/** What has a place in front of it to stand on. */
export const opensOut = (o: Pick<Opening, 'kind'>) => o.kind === 'door' || o.kind === 'slider' || o.kind === 'arch'

/** Lengths to the right of the middle of a door and away from the wall, for whoever stands in front of the house. */
type Where = { mid: Point; right: Point; out: Point }
const where = ({ mid, right, out }: Where) => (u: number, v: number): Point => [round(mid[0] + right[0] * u + out[0] * v), round(mid[1] + right[1] * u + out[1] * v)]
const boxed = (at: ReturnType<typeof where>, u0: number, u1: number, v0: number, v1: number): Point[] => [at(u0, v0), at(u1, v0), at(u1, v1), at(u0, v1)]

/** How large it is, as far as there is wall for it: from the middle of its door to the left and to the right, and out. */
export function sizeOf(p: Porch, door: number, left: number, right: number) {
  const like = PORCHES[p.kind]
  const wide = Math.max(door, Math.min(p.width ?? Math.max(like.width, door + like.more), left + right))
  // the door is always in it
  const u0 = Math.min(Math.max((p.shift ?? 0) - wide / 2, -left, door / 2 - wide), -door / 2, Math.max(door / 2, right) - wide)
  return { u0: round(u0), u1: round(u0 + wide), deep: p.depth ?? like.depth }
}
/** Where one is of a door: which way is out, and how far the wall goes on to either side. */
export function frontOf(rings: Point[][], s: Side, at: number): (Where & { left: number; right_: number }) | null {
  const mid = s.on(at)
  const out = outward(rings, mid, s.dir, s.half)
  if (!out) return null
  const right: Point = [out[1], -out[0] || 0]
  const [back, on] = [at - s.from, s.to - at]
  return right[0] * s.dir[0] + right[1] * s.dir[1] > 0 ? { mid, right, out, left: back, right_: on } : { mid, right, out, left: on, right_: back }
}

type Order = {
  house: House; rings: Point[][]; side: Side; opening: Opening
  /** The floor behind the door, how high its opening goes, and the ceiling there. */
  floor: number; head: number; top: number
  /** Whether a storey stands on this wall, and if not, whether a slope comes down to it. */
  above: (p: Point) => boolean; sloped: boolean
  wrong: (at: string, say: string) => void
}
/** What stands in front of a door: a floor to step out on, steps down from it, and rails, posts and a roof if it has them. */
export function porch({ house, rings, side, opening, floor, head, top, above, sloped, wrong }: Order) {
  const p = opening.porch
  const f = p && opensOut(opening) ? frontOf(rings, side, opening.at) : null
  if (!p || !f) return
  const { half } = side
  const at = where(f)
  const like = PORCHES[p.kind]
  const door = opening.width
  const { u0, u1, deep } = sizeOf(p, door, f.left, f.right_)
  const wide = u1 - u0
  const front = round(half + deep)
  if ([u0 + 0.2, (u0 + u1) / 2, u1 - 0.2].some((u) => [half + 0.5, front].some((v) => rings.some((q) => within(q, at(u, v)))))) return wrong(opening.id, 'What is in front of this door runs into a wall')
  const made = p.made ?? like.made
  const high = round(Math.max(0.1, floor - 0.05))
  const lay = (q: Point[], y: number) => void house.outside.push([q, y, 0, made])
  lay(boxed(at, u0, u1, 0, front), high)

  // ---------- steps ----------
  const down = p.kind === 'step' ? 'front' : (p.down ?? 'front')
  const rises = Math.max(1, Math.ceil(high / RISE - 1e-6))
  const broad = p.kind === 'step' ? wide : Math.min(down === 'front' ? wide : deep, door + 2)
  const [t0, t1] = down === 'front' ? [Math.min(Math.max(-broad / 2, u0), u1 - broad), 0] : [front - broad, 0]
  const foot = down === 'front' ? [t0, t0 + broad] : [t0, front + t1]
  for (let i = 0; i < rises - 1; i++) {
    const [near, far] = [(rises - 2 - i) * TREAD, (rises - 1 - i) * TREAD]
    const y = round((high * (i + 1)) / rises)
    lay(down === 'front' ? boxed(at, foot[0], foot[1], front + near, front + far) : down === 'left' ? boxed(at, u0 - far, u0 - near, foot[0], foot[1]) : boxed(at, u1 + near, u1 + far, foot[0], foot[1]), y)
  }

  // ---------- rails and posts ----------
  const roof = p.roof ?? !!like.roof
  const rails = p.rails ?? (p.kind === 'porch' || (p.kind !== 'step' && high > 2))
  const [l, r, e] = [u0 + 0.25, u1 - 0.25, front - 0.25]
  const posts = new Map<string, Point>()
  const post = (u: number, v: number) => void posts.set(`${round(u)} ${round(v)}`, at(u, v))
  if (rails) {
    const rail = (a: Point, b: Point) => { if (Math.hypot(b[0] - a[0], b[1] - a[1]) > 0.6) house.rails.push(['main', at(...a), at(...b), high, round(high + 3), 0, 0.05]) }
    /** Along one of its edges, with a gap where the steps go down. */
    const edge = (gap: boolean, a: number, b: number, line: (k: number) => Point) => {
      if (!gap) return rail(line(a), line(b))
      const [g0, g1] = [Math.max(a, foot[0]), Math.min(b, foot[1])]
      rail(line(a), line(g0)); rail(line(g1), line(b))
      if (g0 - a > 0.6) post(...line(g0))
      if (b - g1 > 0.6) post(...line(g1))
    }
    edge(down === 'left', half, e, (v) => [l, v])
    edge(down === 'right', half, e, (v) => [r, v])
    edge(down === 'front', l, r, (u) => [u, e])
  }
  if (rails || roof) { post(l, e); post(r, e) }
  const beam = floor + head + 0.3
  if (!roof) { for (const q of posts.values()) house.posts.push([q, high, round(high + 3.2), 'trim']); return }

  // ---------- a roof ----------
  if (wide > 13) { const n = Math.ceil((wide - 0.5) / 9); for (let i = 1; i < n; i++) { const u = l + ((r - l) * i) / n; if (Math.abs(u) > door / 2 + 0.5 && [...posts.keys()].every((k) => { const [o, v] = k.split(' ').map(Number); return v !== round(e) || Math.abs(o - u) > 3 })) post(u, e) } }
  for (const [k, q] of posts) {
    // those beside the steps carry it as well, if they aren't too close to the corners
    const [u, v] = k.split(' ').map(Number)
    const tall = v === round(e) && (wide > 9 || u === round(l) || u === round(r))
    house.posts.push([q, high, round(tall ? beam : high + 3.2), 'trim'])
  }
  const bit = (u: [number, number], v: [number, number], y0: number, y1: number, tone: Bit[4]) => (house.trims ??= []).push(['main', boxed(at, u[0], u[1], v[0], v[1]), round(y0), round(y1), tone])
  bit([u0 + 0.05, u1 - 0.05], [e - 0.2, e + 0.2], beam, beam + 0.4, 'trim')
  for (const u of [l, r]) bit([u - 0.2, u + 0.2], [half - 0.02, e - 0.2], beam, beam + 0.4, 'trim')
  const name = `porch ${1 + Object.keys(house.roofs).filter((k) => k.startsWith('porch ')).length}`
  const eave = beam + 0.7
  const storey = above(at(0, -1))
  const over = 0.6
  /** The height of a slope as it is over the lot, from how it goes to the right and out. */
  const plane = (y: number, a: number, b: number): [number, number, number] => {
    const [x, z] = [f.right[0] * a + f.out[0] * b, f.right[1] * a + f.out[1] * b]
    return [round(y - x * f.mid[0] - z * f.mid[1]), round(x), round(z)]
  }
  const gable = (line: [u: number, v: number, low: number, high: number][]) => void house.gables.push([line.map(([u, v, a, b]) => [...at(u, v), round(a), round(b)]), [false, false]])
  // a wall that goes up to a point of its own is behind all of it
  const wall = house.gables.flatMap(([line]) => line.slice(1).flatMap((d, i) => {
    const c = line[i]
    const [k, off] = beside([c[0], c[1]], [d[0], d[1]], f.mid)
    return off < 0.3 ? [c[3] + (d[3] - c[3]) * k] : []
  })).reduce((a, b) => Math.max(a, b), top)
  const pointed = wall > top + 0.3
  const limit = storey ? top + 3 : pointed ? wall : Infinity
  // under a level roof there is nothing for a ridge to run into
  if ((!storey && !sloped && !pointed) || (p.top ?? (storey && wide > 14 ? 'shed' : 'gable')) === 'shed') {
    const y = Math.max(eave + 0.15, Math.min(storey || pointed ? limit : top - 0.1, eave + (front - half) * 0.33))
    const slope = (eave - y) / (front - half)
    house.roofs[name] = [[boxed(at, u0 - over, u1 + over, half, front + over), plane(y - slope * half, 0, slope)]]
    for (const u of [l, r]) gable([[u, half, beam + 0.4, y], [u, e, beam + 0.4, eave + slope * (e - front)]])
    return
  }
  const m = (u0 + u1) / 2
  const slope = Math.min(0.5, Math.max(0.15, (limit - eave) / (wide / 2)))
  const ridge = eave + (slope * wide) / 2
  // what is higher than the wall goes on into the slope behind it, and nothing of it into the rooms
  const back = !storey && !pointed && ridge > top ? Math.min(9, 3 * (ridge - top)) : 0
  const u = back ? Math.min(wide / 2, (ridge - top) / slope) : 0
  house.roofs[name] = [-1, 1].map((s): House['roofs'][string][number] => {
    const q: Point[] = [[m + s * (wide / 2 + over), front + over], [m, front + over], ...(back ? [[m, half - back], [m + s * u, half]] as Point[] : [[m, half]] as Point[]), [m + s * (wide / 2 + over), half]]
    const shape = q.map((c) => at(...c))
    return [s > 0 ? shape.toReversed() : shape, plane(ridge + s * slope * m, -s * slope, 0)]
  })
  gable([[l, e, beam + 0.4, eave + slope * (l - u0)], [m, e, beam + 0.4, ridge], [r, e, beam + 0.4, eave + slope * (u1 - r)]])
}

type Dress = { house: House; trim: Trim; floor: Floor; level: Level; rings: Point[][]; /** The outlines of the storey under it. */ under?: Point[][]; /** The top of the storey under it. */ below?: number; walls: { wall: Pick<Wall, 'thick'>; side: Side; openings: Opening[] }[]; floorAt: (p: Point) => number; usual: Building['usual'] }
/** Boards around the windows and doors of a storey, at its corners and along its foot. */
export function dress({ house, trim, floor, level, rings, under, below, walls, floorAt, usual }: Dress) {
  const out: Bit[] = []
  const bit = (q: Point[], y0: number, y1: number, tone: Bit[4]) => { if (y1 - y0 > 0.02) out.push([floor, q, round(y0), round(y1), tone]) }
  const top = level.floor + level.height
  const outer = walls.flatMap(({ side, openings }) => openings.flatMap((o) => { const f = o.shape ? null : frontOf(rings, side, o.at); return f ? [{ o, f, side, openings }] : [] }))

  if (trim.windows) for (const { o, f, side, openings } of outer) {
    const at = where(f)
    const w = o.width / 2
    const [low, high] = [level.floor + (o.kind === 'window' ? (o.sill ?? usual.sill) : 0), level.floor + (o.head ?? (o.kind === 'window' || o.kind === 'slider' ? usual.head : usual.door))]
    /** What is free on one side of it: half the way to the next, or all the way to the corner. */
    const free = (s: number) => {
      const way = s * (f.right[0] * side.dir[0] + f.right[1] * side.dir[1]) > 0 ? 1 : -1
      const next = openings.filter((q) => q !== o && (q.at - o.at) * way > 0).map((q) => ((q.at - o.at) * way - q.width / 2 - w) / 2)
      return Math.max(0, Math.min((s > 0 ? f.right_ : f.left) - w, ...next))
    }
    const [v0, face] = [side.half - 0.02, side.half]
    const room = [free(-1), free(1)]
    const [l, r] = room.map((n) => Math.min(BOARD, n))
    const box = (a: number, b: number, far: number, y0: number, y1: number, tone: Bit[4] = 'trim') => bit(boxed(at, a, b, v0, face + far), y0, y1, tone)
    const foot = o.kind === 'window' ? low : floorAt(add(f.mid, f.out, -(side.half + 0.3)))
    if (l > 0.05) box(-w - l, -w, 0.1, foot, high)
    if (r > 0.05) box(w, w + r, 0.1, foot, high)
    const [a, b] = [Math.min(room[0], l + 0.06), Math.min(room[1], r + 0.06)]
    box(-w - a, w + b, 0.13, high, Math.min(high + 0.42, top))
    if (high + 0.56 < top) box(-w - Math.min(room[0], a + 0.1), w + Math.min(room[1], b + 0.1), 0.26, high + 0.42, high + 0.54)
    if (o.kind === 'window') {
      box(-w - a, w + b, 0.28, low - 0.18, low)
      const leaf = Math.min(1.5, Math.max(0.8, w))
      if (trim.windows === 'shutters' && o.width <= 6.5 && room.every((n) => n > BOARD + leaf + 0.14)) for (const s of [-1, 1]) {
        const [c, d] = [s * (w + BOARD + 0.08), s * (w + BOARD + 0.08 + leaf)].sort((p, q) => p - q)
        box(c, d, 0.13, low - 0.05, high + 0.15, 'door')
        const mid = (low + high) / 2
        for (const [y0, y1] of [[low + 0.15, mid - 0.08], [mid + 0.08, high - 0.05]]) box(c + 0.16, d - 0.16, 0.18, y0, y1, 'door')
      }
    }
  }

  // ---------- along the outline ----------
  /** How thick the wall is that runs along there, half of it. */
  const halfAt = (p: Point) => walls.find(({ side }) => offEdge([side.on(side.from), side.on(side.to)], p) < 0.05)?.side.half ?? null
  const footed = floor === 'main' && trim.foot && level.floor >= 0.5
  for (const ring of rings) {
    const n = ring.length
    const edges = ring.map((p, i) => {
      const q = ring[(i + 1) % n]
      const long = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1
      const dir: Point = [(q[0] - p[0]) / long, (q[1] - p[1]) / long]
      const mid: Point = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2]
      const half = halfAt(mid)
      const o = half === null ? null : outward([ring], mid, dir, half)
      return { p, q, long, dir, half: half ?? 0, out: o, mid }
    })
    /** Whether the wall turns away from whoever stands in front of the corner after an edge. */
    const sticks = edges.map((e, i) => { const g = edges[(i + 1) % n]; return !!e.out && !!g.out && e.out[0] * g.dir[0] + e.out[1] * g.dir[1] < -0.3 })
    edges.forEach((e, i) => {
      const g = edges[(i + 1) % n]
      if (trim.corners && sticks[i] && e.out && g.out && Math.abs(e.dir[0] * g.dir[0] + e.dir[1] * g.dir[1]) < 0.95) {
        // where both faces meet, a little way out
        const cross = e.dir[0] * g.dir[1] - e.dir[1] * g.dir[0]
        const [a, b] = [add(e.q, e.out, e.half + 0.1), add(e.q, g.out, g.half + 0.1)]
        const k = ((b[0] - a[0]) * g.dir[1] - (b[1] - a[1]) * g.dir[0]) / cross
        const tip = add(a, e.dir, k)
        const q = [add(tip, e.dir, -0.55), tip, add(tip, g.dir, 0.55), e.q].map(([x, z]): Point => [round(x), round(z)])
        const low = floor === 'main' ? (footed ? level.floor - 0.1 : 0) : (below ?? level.floor)
        if (floor !== 'base') bit(q, low, top, 'trim')
      }
      if (!e.out) return
      // it goes around the corners that stick out
      const before = edges[(i + n - 1) % n]
      const [from, to] = [sticks[(i + n - 1) % n] ? -before.half : before.half, sticks[i] ? e.long + g.half : e.long - g.half]
      const on = (d: number, v: number): Point => { const p = add(add(e.p, e.dir, d), e.out!, v); return [round(p[0]), round(p[1])] }
      const strip = (a: number, b: number, far: number, y0: number, y1: number, tone: Bit[4]) => { if (b - a > 0.05) bit([on(a, e.half - 0.02), on(b, e.half - 0.02), on(b, e.half + far), on(a, e.half + far)], y0, y1, tone) }
      if (footed) {
        // not where one drives or walks in lower down
        const cuts = outer.filter(({ o, f }) => o.kind !== 'window' && offEdge([e.p, e.q], f.mid) < 0.05 && floorAt(add(f.mid, f.out, -1)) < level.floor - 0.2)
          .map(({ o, f }): Point => { const d = (f.mid[0] - e.p[0]) * e.dir[0] + (f.mid[1] - e.p[1]) * e.dir[1]; return [d - o.width / 2 - BOARD, d + o.width / 2 + BOARD] }).sort((a, b) => a[0] - b[0])
        let a = from - (sticks[(i + n - 1) % n] ? 0.12 : 0)
        const end = to + (sticks[i] ? 0.12 : 0)
        for (const [c, d] of cuts) { strip(a, c, 0.12, 0, level.floor - 0.1, 'stone'); a = Math.max(a, d) }
        strip(a, end, 0.12, 0, level.floor - 0.1, 'stone')
      }
      if (floor === 'up' && trim.band && below !== undefined && under?.some((q) => offEdge(q, e.mid) < 0.1)) strip(from - (sticks[(i + n - 1) % n] ? 0.14 : 0), to + (sticks[i] ? 0.14 : 0), 0.14, below - 0.1, level.floor - 0.1, 'trim')
    })
  }
  if (out.length) (house.trims ??= []).push(...out)
}
