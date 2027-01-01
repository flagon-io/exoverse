/**
 * A house while somebody works on its walls: drawn anew for every picture, so that whatever is attached follows in the same moment as the
 * hand. It is the same house as model.ts builds, out of the same paints, without what takes that a second to work out.
 */
import * as T from 'three'
import { known, parts, SIZES } from '@/rules/home/furniture'
import { type Block, type House, inside, onShed, rect, turned, underRoofs } from '@/rules/home/house'
import type { Item } from '@/rules/home/layout'
import { type Floor, FLOORS, type Point } from '@/rules/home/plan'
import { skinAt } from '@/rules/home/skins'
import { coversOf, creases, framed, laidWith, skinned } from './covering'
import { bush, spruce, tree } from './foliage'
import { made } from '@/engine/paint/finishes'
import { drawFence, drawGate, vinyl } from './fences'
import { pen, Solid } from '@/engine/paint/solid'
import { cladding, FLOORS_IN, HOUSE as COLORS, LEAVES, NEEDLES, pick } from '@/engine/paint/tints'
import { paving, walksOn } from './walks'
import { floorsOf, HEAD_HIGH, type Site } from '@/game/build/workbench'

/** floor: the one that is worked on. walls: cut off at the chest, as high as they are, or with the roof on. */
export type Sight = { floor: Floor; walls: 'cut' | 'up' | 'roof' }
type Quad = [Point, Point, Point, Point]
const WOOD = new Set(['plank', 'grayplank', 'wide', 'board'])
const MANY: Record<string, number> = { plank: 1, grayplank: 1, wide: 1.5, board: 1 }

/** The stretches of a line that no other footprint covers, from 0 to 1. */
function bare(a: Point, b: Point, others: Quad[]): [number, number][] {
  let left: [number, number][] = [[0, 1]]
  for (const o of others) {
    const q = o.reduce((s, [x, z], i) => { const [u, v] = o[(i + 1) % 4]; return s + x * v - z * u }, 0) < 0 ? o.toReversed() : o
    let [from, to] = [0, 1]
    for (let i = 0; i < 4 && from < to; i++) {
      const [p, r] = [q[i], q[(i + 1) % 4]]
      const [nx, nz] = [-(r[1] - p[1]), r[0] - p[0]]
      const l = Math.hypot(nx, nz) || 1
      const [s, t] = [a, b].map((o) => ((o[0] - p[0]) * nx + (o[1] - p[1]) * nz) / l - 0.004)
      if (s <= 0 && t <= 0) from = 2
      else if (s <= 0) from = Math.max(from, s / (s - t))
      else if (t <= 0) to = Math.min(to, s / (s - t))
    }
    if (to - from < 1e-4) continue
    left = left.flatMap(([x, y]): [number, number][] => (to <= x || from >= y ? [[x, y]] : [[x, from], [to, y]].filter(([u, v]) => v - u > 1e-3) as [number, number][]))
  }
  return left
}

/** What stands outside from the ground up to the roof, and is cut with the walls. */
const RISES = new Set(['cornerboard', 'stack'])
/** A chimney that is cut is a block of its brick, and not a short one with a pot on it. */
const pieceOf = (kind: string, [w, h, d]: readonly number[], look: number | undefined, cut: boolean) =>
  cut && kind === 'stack' ? parts('cornerboard', w, h, d).slice(0, 1).map((p) => ({ ...p, tone: parts(kind, w, h, d, look)[0].tone })) : parts(kind, w, h, d, look)

export function mockup(site: Pick<Site, 'thing' | 'color'>) {
  const root = new T.Group()
  const faces = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide })
  const lines = pen(0.8)
  const glass = new T.MeshBasicMaterial({ color: '#8fd0dc', transparent: true, opacity: 0.28, side: T.DoubleSide, depthWrite: false })
  const [shell, garden, panes] = [new T.Group(), new T.Group(), new T.Mesh(new T.BufferGeometry(), glass)]
  const inside_ = new T.Group()
  root.add(shell, garden, panes, inside_)
  const empty = (g: T.Group) => { for (const o of [...g.children]) { o.removeFromParent(); (o as T.Mesh).geometry?.dispose() } }
  const show = (g: T.Group, s: Solid) => {
    empty(g)
    if (!s.size) return
    const [solid, ink] = s.build(faces, lines) as [T.Mesh, T.LineSegments]
    solid.castShadow = solid.receiveShadow = true
    g.add(solid, ink)
  }
  const paints = new Map<string, T.Color>()
  const once = (key: string, make: () => T.Color) => paints.get(key) ?? (paints.set(key, make()), paints.get(key)!)
  const plain = (c: string) => once(c, () => new T.Color(c))
  let planted = ''
  const own_ = paving()
  const walks = new T.Group()
  root.add(walks)
  let paved = ''
  const pieces: { name: string; group: T.Group }[] = []

  function furniture(house: House, items: Item[], { floor, walls }: Sight) {
    const top = Math.max(...floorsOf(house, floor)) + HEAD_HIGH
    const all = [
      ...items.filter((i) => i.layer === floor && walls !== 'roof' && known(i.kind)).map((i) => ({ kind: i.kind, size: [i.w, RISES.has(i.kind) && walls === 'cut' ? Math.max(0.1, Math.min(i.h, top - i.y)) : i.h, i.d], look: i.look, x: i.x, y: i.y, z: i.z, turn: i.turn })),
      ...house.DEVICES.filter((d) => d.floor === floor && !d.span && (walls !== 'roof' || !inside(house.SITE.house, ...d.at))).map((d) => ({ kind: d.kind, size: d.size ?? SIZES[d.kind] ?? [0, 0, 0], look: undefined, x: d.at[0], y: d.y, z: d.at[1], turn: d.turn })),
    ].filter((o) => walls !== 'cut' || o.y < top + (RISES.has(o.kind) ? 0 : 1))
    all.forEach((o, i) => {
      const cut = walls === 'cut'
      const name = `mock ${o.kind} ${o.size} ${o.look ?? 0}${cut && RISES.has(o.kind) ? ' cut' : ''}`
      if (pieces[i]?.name !== name) {
        pieces[i]?.group.removeFromParent()
        const group = site.thing(name, (s, tone) => { for (const p of pieceOf(o.kind, o.size, o.look, cut)) if (p.tone !== 'none') s.part(p, 0, 0, 0, 0, site.color(p.tone, tone)) })
        for (const c of group.children) if (c instanceof T.Mesh) c.castShadow = c.receiveShadow = true
        pieces[i] = { name, group }
        inside_.add(group)
      }
      pieces[i].group.position.set(o.x, o.y, o.z)
      pieces[i].group.rotation.y = (-o.turn * Math.PI) / 180
    })
    for (const p of pieces.splice(all.length)) p.group.removeFromParent()
  }

  function draw(house: House, items: Item[], sight: Sight) {
    const { floor, walls } = sight
    const { HOUSE, ZONES, DOORWAYS, DOORS, ROOFS, TREADS, FLOOR_PLANS, SITE, DEVICES } = house
    const { BLOCKS, GABLES } = walls === 'roof' ? underRoofs(house) : house
    const own = HOUSE.colors
    const [wall, trim, door] = [own?.wall ?? COLORS.stucco, plain(own?.trim ?? COLORS.trim), plain(own?.door ?? COLORS.door)]
    const facade = once(`out ${wall}`, () => cladding(wall))
    const styled = !!HOUSE.colors?.style
    const shed = once(`shed ${wall} ${styled}`, () => made('planks', styled ? wall : '#eae5d9', { size: 1.5 }))
    const room = (c: string) => once(`in ${c}`, () => made('plaster', c))
    const s = new Solid()
    const here = FLOORS.indexOf(floor)
    const seen = (k: string) => { const i = FLOORS.indexOf(k as Floor); return i < 0 ? true : i <= here || walls === 'roof' }
    const whole = (k: string) => k !== floor || walls !== 'cut'
    const base = Math.max(...floorsOf(house, floor))
    const top = base + HEAD_HIGH

    // ---------- floors ----------
    for (const z of ZONES) if (seen(z.layer)) {
      const ring = z.outline.reduce((sum, [x, y], i) => { const [u, v] = z.outline[(i + 1) % z.outline.length]; return sum + x * v - y * u }, 0) > 0 ? z.outline.toReversed() : z.outline
      s.flat(z.outline, () => z.y, plain('#b9a88e'))
      ring.forEach((p, i) => s.side(p, ring[(i + 1) % ring.length], [z.y - 0.33, z.y - 0.33], [z.y, z.y], plain('#b9a88e'), false))
    }
    for (const layer of FLOORS) if (seen(layer)) for (const [finish, outline] of FLOOR_PLANS[layer].finishes) {
      const spot = ZONES.find((z) => z.layer === layer && z.outline.length > 2 && inside(outline, ...spotOf(z.outline)))
      if (!spot) continue
      const c = (FLOORS_IN[finish] ?? FLOORS_IN.carpet)[0]
      const paint = once(`floor ${finish}`, () => (WOOD.has(finish) ? made('planks', c, { size: MANY[finish], turn: 90 }) : finish === 'tile' ? made('tile', c, { size: 2 }) : finish === 'slab' ? made('concrete', c) : new T.Color(c)))
      // not over the stairs that come up there
      for (const z of ZONES) if (z.layer === layer && z.y === spot.y && inside(outline, ...spotOf(z.outline))) s.flat(z.outline, () => z.y + 0.02, paint)
    }

    // ---------- walls ----------
    const painted = (HOUSE.paint ?? []).map(([k, outline, color]) => ({ k, outline, color }))
    const zoneAt = (k: Floor, p: Point) => ZONES.find((z) => z.layer === k && inside(z.outline, ...p))
    const paintAt = (k: Floor, p: Point) => (zoneAt(k, p) ? room(painted.find((o) => o.k === k && inside(o.outline, ...p))?.color ?? wall) : facade)
    /** What somebody put on a side of a wall. p: in the middle of it, beside: where one stands and looks at it. */
    const skinOn = (k: Floor | null, p: Point, out: Point, beside: Point) => {
      const own = skinAt(HOUSE.skins, k, p, out)
      if (!own) return null
      const zone = zoneAt(k ?? own[0], beside)
      const usual = zone && k ? (painted.find((o) => o.k === k && inside(o.outline, ...beside))?.color ?? wall) : wall
      return once(`skin ${own[3]} ${own[4]} ${usual} ${!!zone}`, () => skinned(own, usual, !!zone))
    }
    const panesOf: number[] = []
    for (const layer of FLOORS) if (seen(layer)) {
      const own = BLOCKS.filter((b) => b.layer === layer && (b.kind === 'wall' || b.kind === 'sill' || b.kind === 'glass') && !b.hidden && b.outline.length === 4)
      const solid = own.filter((b) => b.kind === 'wall')
      const cap = (b: Block) => (whole(layer) ? b.high : Math.min(b.high, top))
      // under a roof one floor goes over into the next, and into the roof
      const [lowest, highest] = walls === 'roof' ? [Math.min(...solid.map((b) => b.low)) + 0.4, Math.max(...solid.map((b) => b.high)) - 0.4] : [-Infinity, Infinity]
      for (const b of own) {
        const [p, q, r, t] = b.outline as Quad
        const [low, high] = [b.low, cap(b)]
        if (high - low < 0.02) continue
        if (b.kind === 'glass') {
          for (const [u, v] of [[p, q], [t, r]]) panesOf.push(u[0], low, u[1], v[0], low, v[1], v[0], high, v[1], u[0], low, u[1], v[0], high, v[1], u[0], high, u[1])
          // a frame all around, and a bar where it is wide
          const long = Math.hypot(q[0] - p[0], q[1] - p[1])
          const [ux, uz] = [(q[0] - p[0]) / long, (q[1] - p[1]) / long]
          const m: Point = [(p[0] + t[0]) / 2, (p[1] + t[1]) / 2]
          const bar = (from: number, to: number, y0: number, y1: number) => s.prism([[from, -0.13], [to, -0.13], [to, 0.13], [from, 0.13]].map(([u, v]): Point => [m[0] + ux * u - uz * v, m[1] + uz * u + ux * v]), y0, y1, trim)
          bar(0, long, low, low + 0.14)
          if (high >= b.high - 0.01) bar(0, long, high - 0.14, high)
          bar(0, 0.14, low, high)
          bar(long - 0.14, long, low, high)
          const n = Math.round(long / 3.2)
          for (let i = 1; i < n; i++) bar((long * i) / n - 0.06, (long * i) / n + 0.06, low, high)
          continue
        }
        const [mx, mz] = [(p[0] + r[0]) / 2, (p[1] + r[1]) / 2]
        const wide = Math.hypot(t[0] - p[0], t[1] - p[1]) || 1
        const out: Point = [(p[0] - t[0]) / wide, (p[1] - t[1]) / wide]
        const at = (k: number): Point => [mx + out[0] * (wide / 2 + 0.3) * k, mz + out[1] * (wide / 2 + 0.3) * k]
        const [one, two] = [1, -1].map((k) => skinOn(layer, [mx, mz], [out[0] * k, out[1] * k], at(k)) ?? paintAt(layer, at(k)))
        // its ends lie a hair inside the wall that it meets, or two paints would be in one place
        const long = Math.hypot(q[0] - p[0], q[1] - p[1])
        const [ux, uz] = [(q[0] - p[0]) / long, (q[1] - p[1]) / long]
        // two pieces in one line lie over each other where they meet: each gets half of that, or two paints would flicker there
        const halved = (k: number) => {
          for (const o of solid) {
            if (o === b || o.low > low + 0.01 || cap(o) < high - 0.01) continue
            const along = o.outline.map((a) => (a[0] - p[0]) * ux + (a[1] - p[1]) * uz)
            const aside = o.outline.map((a) => (a[0] - p[0]) * out[0] + (a[1] - p[1]) * out[1])
            if (Math.abs(Math.max(...aside)) > 0.01 || Math.abs(Math.min(...aside) + wide) > 0.01) continue
            const [from, to] = k ? [long - Math.min(...along), Math.max(...along) - long] : [Math.max(...along), -Math.min(...along)]
            if (from > 0.01 && from < wide * 1.5 && to > 0.01) return o.low > low - 0.01 && cap(o) < high + 0.01 ? from / 2 : from
          }
          return b.ends?.[k] ? 0.012 : 0
        }
        const [e0, e1] = [halved(0), halved(1)]
        const [P, Q, R, S]: Quad = [[p[0] + ux * e0, p[1] + uz * e0], [q[0] - ux * e1, q[1] - uz * e1], [r[0] - ux * e1, r[1] - uz * e1], [t[0] + ux * e0, t[1] + uz * e0]]
        const outer = one === facade ? one : two
        // at a corner the end of one wall is a part of the face of the other
        const ends = [1, -1].map((k) => { const l = Math.hypot(q[0] - p[0], q[1] - p[1]); const u: Point = [((q[0] - p[0]) / l) * k, ((q[1] - p[1]) / l) * k]; return skinOn(layer, [mx + u[0] * (l / 2 - wide / 2), mz + u[1] * (l / 2 - wide / 2)], u, [mx + u[0] * (l / 2 + 0.3), mz + u[1] * (l / 2 + 0.3)]) ?? outer })
        s.side(P, Q, [low, low], [high, high], one, false)
        s.side(R, S, [low, low], [high, high], two, false)
        s.side(Q, R, [low, low], [high, high], ends[0], false)
        s.side(S, P, [low, low], [high, high], ends[1], false)
        s.flat([P, Q, R, S], () => high, b.kind === 'sill' ? trim : high < b.high - 0.01 ? plain('#574f5c') : outer)
        if (b.kind === 'sill') continue
        const others = solid.filter((o) => o !== b && o.high > low + 0.1 && Math.abs((o.outline[0][0] + o.outline[2][0]) / 2 - mx) < 90).map((o) => o.outline as Quad)
        for (const [u, v] of [[P, Q], [R, S]] as [Point, Point][]) for (const [from, to] of bare(u, v, others)) {
          const on = (k: number): Point => [u[0] + (v[0] - u[0]) * k, u[1] + (v[1] - u[1]) * k]
          const [x, y] = [on(from), on(to)]
          if (high < highest) s.line([x[0], high + 0.01, x[1]], [y[0], high + 0.01, y[1]])
          if (low > lowest && (low > base + 0.5 || low < base - 0.5)) s.line([x[0], low, x[1]], [y[0], low, y[1]])
          // where it runs into another there is an edge as well
          if (from > 0) s.line([x[0], low, x[1]], [x[0], high, x[1]])
          if (to < 1) s.line([y[0], low, y[1]], [y[0], high, y[1]])
        }
        for (const [u, v, k] of [[t, p, -1], [q, r, 1]] as [Point, Point, number][]) {
          const [dx, dz, nx, nz] = [((q[0] - p[0]) / long) * 0.05, ((q[1] - p[1]) / long) * 0.05, out[0] * 0.05, out[1] * 0.05]
          const [cx, cz] = [(u[0] + v[0]) / 2, (u[1] + v[1]) / 2]
          const near = solid.filter((o) => o.outline.some((a, i) => { const c = o.outline[(i + 2) % 4]; return Math.min(a[0], c[0]) < cx + 1 && Math.max(a[0], c[0]) > cx - 1 && Math.min(a[1], c[1]) < cz + 1 && Math.max(a[1], c[1]) > cz - 1 }))
          const [ex, ez] = [cx + dx * k, cz + dz * k]
          if (high < highest && !near.some((o) => o.low < high - 0.01 && cap(o) > high - 0.01 && inside(o.outline, ex, ez))) s.line([u[0], high + 0.01, u[1]], [v[0], high + 0.01, v[1]])
          // an edge is where a corner sticks out or in. Two pieces of one wall in a row have none between them
          const steps = [low, high, ...near.flatMap((o) => [o.low, cap(o)])].filter((y) => y >= low && y <= high).sort((a, b) => a - b)
          for (const c of [u, v]) steps.slice(1).forEach((y, i) => {
            if (y - steps[i] < 0.02) return
            const m = (y + steps[i]) / 2
            const full = [[1, 1], [1, -1], [-1, -1], [-1, 1]].filter(([f, g]) => near.some((o) => o.low < m && cap(o) > m && inside(o.outline, c[0] + dx * f + nx * g, c[1] + dz * f + nz * g))).length
            if (full % 2) s.line([c[0], steps[i], c[1]], [c[0], y, c[1]])
          })
        }
      }
      // the frame of a doorway, and how its door swings
      for (const d of DOORWAYS) if (d.layer === layer && d.outline.length === 4) {
        const [p, q, r, t] = d.outline as Quad
        const high = cap(d)
        for (const [u, v] of [[p, t], [q, r]]) s.line([u[0], d.low, u[1]], [u[0], high, u[1]], [v[0], high, v[1]], [v[0], d.low, v[1]])
      }
      for (const d of DOORS) if (d.layer === layer && !d.gate && !d.barn) {
        const high = whole(layer) ? d.y + d.high : Math.min(d.y + d.high, top)
        const leaf = (turn: number, wide: number, far = 0) => ([[0, -0.07], [wide, -0.07], [wide, 0.07], [0, 0.07]] as Point[]).map(([u, v]) => turned(d.x, d.z, turn, [u + far, v]))
        if (d.slide) continue
        s.prism(leaf(d.open, d.width), d.y + 0.03, high, door)
        const n = 8
        const arc = Array.from({ length: n + 1 }, (_, i) => { const [x, z] = turned(d.x, d.z, d.open + ((d.closed - d.open) * i) / n, [d.width, 0]); return [x, d.y + 0.06, z] as [number, number, number] })
        s.line(...arc)
      }
    }
    for (const d of DEVICES) if (d.span && seen(d.floor)) {
      const [x1, z1, x2, z2, high] = d.span
      const long = Math.hypot(x2 - x1, z2 - z1)
      const n: Point = [(-(z2 - z1) / long) * 0.1, ((x2 - x1) / long) * 0.1]
      const y = HOUSE.levels.garage ?? 0
      s.prism([[x1 + n[0], z1 + n[1]], [x2 + n[0], z2 + n[1]], [x2 - n[0], z2 - n[1]], [x1 - n[0], z1 - n[1]]], y, whole(d.floor) ? y + high : Math.min(y + high, top), trim)
    }

    // ---------- stairs, decks and what else stands there ----------
    for (const t of TREADS) if (seen(t.layer) && (t.layer !== floor || t.low < top)) s.prism(t.outline, t.low, t.high, plain('#dcc6a4'))
    const MADE: Record<string, () => T.Color> = { slab: () => made('concrete', '#cdc3b0'), step: () => made('concrete', '#d5cbb8'), post: () => made('wood', '#a5774f'), chimney: () => made('brick', COLORS.brick, { wear: 1 }), counter: () => new T.Color(COLORS.cabinet), furniture: () => new T.Color('#e8dcc4'), hedge: () => new T.Color(LEAVES[0]), bed: () => new T.Color('#93674a'), siding: () => shed }
    const toned = (what: string) => (what === 'trim' ? trim : what === 'door' ? door : once(`laid ${what}`, () => laidWith(what)))
    /** A level rail: a bar along its foot, one along its top if that isn't cut off, and thin sticks between them. */
    const railing = ({ outline: [p, q, r, t], low, high }: Block, to: number, paint: T.Color) => {
      if (to >= high) s.prism([p, q, r, t], high - 0.16, high, paint)
      s.prism([p, q, r, t], low + 0.02, Math.min(low + 0.14, to), paint)
      const [a, b]: Point[] = [[(p[0] + t[0]) / 2, (p[1] + t[1]) / 2], [(q[0] + r[0]) / 2, (q[1] + r[1]) / 2]]
      const n = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.46))
      for (let k = 0; k < n; k++) {
        const [x, z] = [a[0] + ((b[0] - a[0]) * (k + 0.5)) / n, a[1] + ((b[1] - a[1]) * (k + 0.5)) / n]
        s.prism(rect(x - 0.04, z - 0.04, 0.08, 0.08), low + 0.14, Math.min(high - 0.16, to), paint, paint, false)
      }
    }
    for (const b of BLOCKS) {
      if (b.fence || ['wall', 'sill', 'glass', 'door', 'cover', 'tread', 'thing', 'opening', 'fence'].includes(b.kind) || !seen(b.layer) || (floor === 'base' && !FLOORS.includes(b.layer as Floor)) || (b.layer === floor && walls === 'cut' && b.low > top)) continue
      const paint = b.tone ? toned(b.tone) : once(b.kind === 'siding' ? `shed ${wall} ${styled}` : `of ${b.kind}`, MADE[b.kind] ?? (() => new T.Color('#e4dac6')))
      const high = b.layer === floor && walls === 'cut' ? Math.min(b.high, Math.max(top, b.low + 0.1)) : b.high
      if (b.kind === 'rail' && !b.climb && b.high - b.low > 2 && b.high - b.low < 3.5) { railing(b, high, trim); continue }
      if (!b.climb) { s.prism(b.outline, b.low, high, paint); continue }
      // a rail ends where the stairs are cut off
      const far = b.layer === floor && walls === 'cut' ? Math.min(1, (top - (b.climb < 0 ? b.low + b.climb : b.low)) / Math.abs(b.climb)) : 1
      if (far <= 0.02) continue
      const [a0, a1] = b.climb < 0 ? [1 - far, 1] : [0, far]
      const cut = (a: Point, c: Point): [Point, Point] => [[a[0] + (c[0] - a[0]) * a0, a[1] + (c[1] - a[1]) * a0], [a[0] + (c[0] - a[0]) * a1, a[1] + (c[1] - a[1]) * a1]]
      const [[p, q], [t, r]] = [cut(b.outline[0], b.outline[1]), cut(b.outline[3], b.outline[2])]
      const up = (k: number) => b.low + b.climb! * k
      for (const y of [b.high - b.low - 0.2, 0]) { s.side(p, q, [up(a0) + y, up(a1) + y], [up(a0) + y + 0.2, up(a1) + y + 0.2], paint); s.side(r, t, [up(a1) + y, up(a0) + y], [up(a1) + y + 0.2, up(a0) + y + 0.2], paint) }
    }

    for (const [layer, outline, low, high, tone] of HOUSE.trims ?? []) if (seen(layer)) {
      const to = whole(layer) ? high : Math.min(high, top)
      if (to - low > 0.02) s.prism(outline, low, to, toned(tone))
    }

    // ---------- the roof ----------
    if (walls === 'roof') {
      const covers = coversOf(HOUSE)
      for (const { name, outline, height } of ROOFS) {
        const { level, laid } = covers(name)
        s.flat(outline, height, Math.hypot(height(1, 0) - height(0, 0), height(0, 1) - height(0, 0)) < 0.05 ? level : laid)
        s.flat(outline, (x, z) => height(x, z) - 0.35, trim, true)
        outline.forEach((p, i) => {
          const q = outline[(i + 1) % outline.length]
          // not along a cut that only leads to something in the middle of it, nor where another slope goes on
          if (outline.some((o, k) => o[0] === q[0] && o[1] === q[1] && outline[(k + 1) % outline.length][0] === p[0] && outline[(k + 1) % outline.length][1] === p[1])) return
          s.side(p, q, [height(...p) - 0.35, height(...q) - 0.35], [height(...p), height(...q)], trim, false)
          const l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1
          const beside = [0.04, -0.04].map((k): Point => [(p[0] + q[0]) / 2 + ((q[1] - p[1]) / l) * k, (p[1] + q[1]) / 2 - ((q[0] - p[0]) / l) * k])
          if (ROOFS.some((r) => r.outline !== outline && beside.some(([x, z]) => inside(r.outline, x, z) && Math.abs(r.height(x, z) - height(x, z)) < 0.1))) return
          s.line([p[0], height(...p) + 0.01, p[1]], [q[0], height(...q) + 0.01, q[1]])
          s.line([p[0], height(...p) - 0.35, p[1]], [q[0], height(...q) - 0.35, q[1]])
        })
      }
      for (const [a, b] of creases(ROOFS)) s.line([a[0], a[1] + 0.02, a[2]], [b[0], b[1] + 0.02, b[2]])
      for (const q of HOUSE.panes ?? []) panesOf.push(...framed(s, q, trim))
      for (const [line] of GABLES) line.slice(1).forEach((q, i) => {
        const p = line[i]
        const l = Math.hypot(q[0] - p[0], q[1] - p[1])
        if (l < 0.02) return
        // as thick as the wall under it
        const [mx, mz] = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2]
        const under = BLOCKS.find((b) => b.kind === 'wall' && b.outline.length === 4 && Math.abs(b.high - Math.min(p[2], q[2])) < 1.5 && inside(b.outline, mx, mz))
        const half = under ? Math.min(...[1, 2].map((k) => Math.hypot(under.outline[k][0] - under.outline[k - 1][0], under.outline[k][1] - under.outline[k - 1][1]))) / 2 : 0.2
        const foot = under && under.high < Math.min(p[2], q[2]) ? under.high : Infinity // no light between the two
        for (const k of [-half, half]) { const [x, z] = [(-(q[1] - p[1]) / l) * k, ((q[0] - p[0]) / l) * k]; const out: Point = [x / half, z / half]; const up = skinOn(null, [mx, mz], out, [mx + x * 2, mz + z * 2]) ?? (HOUSE.colors && onShed(BLOCKS, mx, mz) ? shed : null); s.side([p[0] + x, p[1] + z], [q[0] + x, q[1] + z], [Math.min(p[2], foot), Math.min(q[2], foot)], [p[3], q[3]], up ?? facade, false) }
      })
    }
    show(shell, s)
    panes.geometry.dispose()
    panes.geometry = new T.BufferGeometry().setAttribute('position', new T.Float32BufferAttribute(panesOf, 3))
    panes.visible = panesOf.length > 0
    furniture(house, items, sight)

    const fences = BLOCKS.filter((b) => b.kind === 'fence' || b.fence)
    const gates = DOORS.filter((d) => d.look)
    const key = JSON.stringify([SITE.trees, SITE.street, SITE.shrubs, SITE.spruces, SITE.junipers, fences.map((b) => [b.outline, b.low, b.high, b.fence]), gates.map((d) => [d.x, d.z, d.width, d.closed, d.open, d.look])])
    if (key !== planted) {
      planted = key
      const g = new Solid()
      const green = (x: number, z: number) => plain(pick(LEAVES, Math.round(x * 7 + z * 13)))
      for (const [x, z, r] of [...SITE.trees, ...SITE.street]) tree(g, x, z, r, 9 + r * 1.7, green(x, z), 1)
      for (const [x, z, r] of SITE.shrubs) bush(g, x, z, r, Math.max(1.6, r * 1.9), green(x, z), 1)
      for (const [x, z, r] of SITE.spruces) spruce(g, x, z, r * 1.15, r * 4, plain(NEEDLES[0]))
      for (const [x, z, r] of SITE.junipers) bush(g, x, z, r, r * 1.7, plain(NEEDLES[2]))
      for (const b of fences) if (b.fence) drawFence(g, b.outline, b.fence); else vinyl(g, b.outline, b.low, b.high, plain(COLORS.fence))
      for (const d of gates) {
        drawGate(g, d.width, d.look!, plain('#6b6470'), (u, v) => turned(d.x, d.z, d.closed, [u, v]))
        // which way it opens
        const n = 8
        g.line(...Array.from({ length: n + 1 }, (_, i) => { const [x, z] = turned(d.x, d.z, d.open + ((d.closed - d.open) * i) / n, [d.width, 0]); return [x, d.y + 0.08, z] as [number, number, number] }))
      }
      show(garden, g)
    }
    garden.visible = walks.visible = floor !== 'base'
    // the ways to its doors, which go with them
    const way = SITE.walks ? JSON.stringify([SITE.walks, SITE.sidewalk, SITE.house]) : JSON.stringify([SITE, HOUSE.outside, HOUSE.colors?.wall, FLOOR_PLANS.main.doors, FLOOR_PLANS.main.things.filter((t) => t[0] === 'path')])
    if (way !== paved) {
      paved = way
      empty(walks)
      for (const o of [...walksOn(own_, house.plan, -40).children]) walks.add(o)
    }
  }
  return {
    root, draw,
    dispose() {
      root.removeFromParent()
      empty(shell)
      empty(garden)
      panes.geometry.dispose()
      for (const p of pieces) p.group.removeFromParent() // their drawings belong to the board
      empty(walks)
      own_.dispose()
      for (const m of [faces, lines, glass]) m.dispose()
    },
  }
}
export type Mockup = ReturnType<typeof mockup>

/** Some spot inside of a shape. */
function spotOf(q: Point[]): Point {
  const zs = [...new Set(q.map((p) => p[1]))].sort((a, b) => a - b)
  let [best, wide]: [Point, number] = [q[0], -1]
  for (let i = 1; i < zs.length; i++) {
    const z = (zs[i] + zs[i - 1]) / 2
    const xs = q.flatMap(([a, b], k) => { const [c, d] = q[(k + 1) % q.length]; return b > z !== d > z ? [a + ((c - a) * (z - b)) / (d - b)] : [] }).sort((a, b) => a - b)
    for (let k = 1; k < xs.length; k += 2) if ((xs[k] - xs[k - 1]) * (zs[i] - zs[i - 1]) > wide) [best, wide] = [[(xs[k] + xs[k - 1]) / 2, z], (xs[k] - xs[k - 1]) * (zs[i] - zs[i - 1])]
  }
  return best
}
