/** Bridges with a road one can be on: pavements, railings, and stone arches or piers that go down as far as they have to. */
import * as T from 'three'
import { aloft, along, arch, type Deck, type Over } from '@/rules/earth/bridges'
import type { Point } from '@/rules/home/plan'
import type { MapTile, Road } from '@/rules/earth/tile'
import { type Corner, type Mesh, mix, Solid } from '@/engine/paint/solid'

type High = Road & { over: Over }
/** Faces and lines, and for every corner of them between which two spots of the land it hangs and how much of the way it is. */
export type Drawn = Mesh & { spans: Float32Array; edgeSpans: Float32Array }

const KERB = 0.35 // feet the pavement is higher than the road
const RAIL = 3.4
const ONE = 44 // feet between two roads that are still on the same bridge
const [STONE, SHADE, PAVED, ROAD, DASH, STEEL] = ['#dccfb6', '#a89a86', '#d3cfcf', '#59626e', '#f0d684', '#b9bec6'].map((c) => new T.Color(c))

type Station = { at: Point; right: Point; part: number }
/** Spots along a road, near enough to each other for its curve; right: across it, longer where it bends. */
function stations({ line, over }: High, step: number): Station[] {
  const ways = line.slice(1).map((q, i): Point => { const l = Math.hypot(q[0] - line[i][0], q[1] - line[i][1]) || 1; return [(q[0] - line[i][0]) / l, (q[1] - line[i][1]) / l] })
  const out: Station[] = []
  line.forEach((p, i) => {
    const [a, b] = [ways[Math.max(0, i - 1)], ways[Math.min(ways.length - 1, i)]]
    const m: Point = [a[0] + b[0], a[1] + b[1]]
    const l = Math.hypot(...m) || 1
    const wide = Math.min(1.6, 1 / Math.max(0.4, (m[0] * a[0] + m[1] * a[1]) / l))
    out.push({ at: p, right: [(-m[1] / l) * wide, (m[0] / l) * wide], part: over.part[i] })
    if (i === ways.length) return
    const q = line[i + 1]
    const n = Math.ceil(Math.hypot(q[0] - p[0], q[1] - p[1]) / step)
    for (let k = 1; k < n; k++) out.push({ at: [p[0] + ((q[0] - p[0]) * k) / n, p[1] + ((q[1] - p[1]) * k) / n], right: [-ways[i][1], ways[i][0]], part: over.part[i] + ((over.part[i + 1] - over.part[i]) * k) / n })
  })
  return out
}

export function drawBridges(map: Pick<MapTile, 'roads' | 'areas'>, wet: (x: number, z: number) => boolean, ink: T.Color): { drawn: Drawn[]; decks: Deck[] } {
  const all = map.roads.filter(aloft)
  const drawn: Drawn[] = []
  const decks: Deck[] = []
  for (const r of all) {
    const { over, line, width, kind } = r
    const half = width / 2
    const street = kind !== 'walk'
    const most = half + (street ? (kind === 'lane' ? 3 : 5.5) : 1.2)
    const beside = all.filter((o) => o !== r)
    // a path next to the road is on the same bridge, and built like it
    const mid_ = line[line.length >> 1]
    const grand = street || beside.some((o) => { const by = along(o.line, o.over.part, ...mid_); return o.kind !== 'walk' && by.far < half + o.width / 2 + ONE && Math.abs(by.across) > by.far - 1 })
    /** How far the pavement reaches on a side before the road next to it begins, and whether it has a railing there. */
    const reach = ({ at, right }: Station, side: 1 | -1): { out: number; rail: boolean } => {
      const way: Point = [right[1], -right[0]]
      let [out, rail] = [most, true]
      for (const o of beside) {
        const theirs = o.width / 2
        const spot = along(o.line, o.over.part, at[0], at[1])
        if (Math.abs(spot.way[0] * way[0] + spot.way[1] * way[1]) < 0.85 || spot.far > half + theirs + ONE) continue
        // past its end there is nothing beside this one
        if (Math.abs(spot.across) < spot.far - 1) continue
        const next = along(o.line, o.over.part, at[0] + right[0] * side * 2, at[1] + right[1] * side * 2)
        if (next.far >= spot.far && spot.far > 1) continue // it is on the other side
        // they meet halfway, so what the map has as several ways is one bridge
        const gap = Math.max(half, half + (spot.far - theirs - half) / 2)
        out = rail ? gap : Math.min(out, gap)
        rail = false
      }
      return { out, rail }
    }
    const spanned = line.some((_, i) => i && [0.25, 0.5, 0.75].some((k) => wet(line[i - 1][0] + (line[i][0] - line[i - 1][0]) * k, line[i - 1][1] + (line[i][1] - line[i - 1][1]) * k)))
    const arches = spanned && grand && over.long > 90 && over.long < 2400 ? Math.max(1, Math.round(over.long / 105)) : 0
    const all_ = stations(r, arches ? over.long / arches / 10 : 12)
    const sides = all_.map((s) => ({ right: reach(s, 1), left: reach(s, -1) }))
    const s = new Solid()
    const deck = (i: number) => arch(over, all_[i].part)
    const at = (i: number, across: number, y: number): Corner => { const { at: p, right } = all_[i]; return [p[0] + right[0] * across, deck(i) + y, p[1] + right[1] * across] }
    /** How deep the side of it goes. */
    const depth = (i: number) => {
      if (!arches) return grand ? 3.2 : 1.3
      const u = Math.abs((((all_[i].part * arches) % 1) + 1) % 1 - 0.5) * 2
      return 3 + 15 * (1 - Math.sqrt(1 - Math.min(1, u) ** 2 * 0.96))
    }
    const quad = (i: number, a: [number, number, number, number], b: [number, number, number, number], color: T.Color) => {
      const [p, q, r_, t] = [at(i, a[0], a[1]), at(i, a[2], a[3]), at(i + 1, b[2], b[3]), at(i + 1, b[0], b[1])]
      s.triangles([p, q, r_, p, r_, t], color)
    }
    const rails: Deck['rails'] = []
    const far = (i: number) => all_[i].part * over.long
    const [stone, below] = arches ? [STONE, SHADE] : [mix(STEEL, STONE, grand ? 0.5 : 0), mix(STEEL, ink, 0.3)]
    for (let i = 0; i + 1 < all_.length; i++) {
      const [mid, dash] = [0.25, kind === 'main' && Math.floor(far(i) / 12) % 2 === 0]
      quad(i, [-half, 0, -mid, 0], [-half, 0, -mid, 0], street ? ROAD : PAVED)
      quad(i, [-mid, 0, mid, 0], [-mid, 0, mid, 0], dash ? DASH : street ? ROAD : PAVED)
      quad(i, [mid, 0, half, 0], [mid, 0, half, 0], street ? ROAD : PAVED)
      for (const [side, k] of [['right', 1], ['left', -1]] as const) {
        const [a, b] = [sides[i][side], sides[i + 1][side]]
        const kerb = street ? KERB : 0
        if (a.out > half + 0.05 || b.out > half + 0.05) {
          if (kerb) quad(i, [k * half, 0, k * half, kerb], [k * half, 0, k * half, kerb], PAVED)
          quad(i, [k * half, kerb, k * a.out, kerb], [k * half, kerb, k * b.out, kerb], PAVED)
          if (kerb) s.line(at(i, k * half, kerb), at(i + 1, k * half, kerb))
        }
        const [low, lower] = [-depth(i), -depth(i + 1)]
        if (!a.rail || !b.rail) {
          // nothing but the dark between two that lie side by side
          if (!arches) quad(i, [k * a.out, low, k * a.out, kerb - 0.3], [k * b.out, lower, k * b.out, kerb - 0.3], below)
          continue
        }
        const thick = grand ? 0.9 : 0.3
        const railed = Math.min(far(i), far(i + 1)) > 6 && Math.max(far(i), far(i + 1)) < over.long - 6
        const top = railed ? RAIL : kerb
        quad(i, [k * a.out, low, k * a.out, top], [k * b.out, lower, k * b.out, top], stone)
        if (railed) {
          quad(i, [k * (a.out - thick), kerb, k * (a.out - thick), top], [k * (b.out - thick), kerb, k * (b.out - thick), top], stone)
          quad(i, [k * (a.out - thick), top, k * a.out, top], [k * (b.out - thick), top, k * b.out, top], stone)
          s.line(at(i, k * (a.out - thick), top), at(i + 1, k * (b.out - thick), top))
          s.line(at(i, k * a.out, -0.6), at(i + 1, k * b.out, -0.6))
          const spot = (n: number, o: number): Point => { const [x, , z] = at(n, k * o, 0); return [x, z] }
          rails.push([spot(i, a.out - thick / 2), spot(i + 1, b.out - thick / 2)])
        }
        s.line(at(i, k * a.out, top), at(i + 1, k * b.out, top))
        s.line(at(i, k * a.out, low), at(i + 1, k * b.out, lower))
      }
      quad(i, [-sides[i].left.out, -depth(i), sides[i].right.out, -depth(i)], [-sides[i + 1].left.out, -depth(i + 1), sides[i + 1].right.out, -depth(i + 1)], below)
    }
    // piers, wherever an arch ends; or a pair of columns where nothing runs under it
    const between = arches ? over.long / arches : 85
    const count = Math.round(over.long / between)
    all_.slice(1).forEach((b, i) => {
      const a = all_[i]
      const [low, high] = [Math.min(a.part, b.part), Math.max(a.part, b.part)]
      for (let n = 1; n < count; n++) {
        const part = n / count
        if (part < low || part >= high) continue
        const k = Math.abs(part - a.part) / (high - low || 1)
        const [x, z] = [a.at[0] + (b.at[0] - a.at[0]) * k, a.at[1] + (b.at[1] - a.at[1]) * k]
        if (!arches && map.roads.some((o) => !o.over && o.kind !== 'walk' && along(o.line, o.line.map(() => 0), x, z).far < o.width / 2 + 3)) continue
        const l = Math.hypot(...a.right)
        const [rx, rz] = [a.right[0] / l, a.right[1] / l]
        const [left, right] = [sides[i].left.out, sides[i].right.out]
        const spot = (across: number, on: number): Point => [x + rx * across - rz * on, z + rz * across + rx * on]
        const top = arch(over, part) - (grand ? 3 : 1.2)
        const box = (from: number, to: number, thick: number) => s.prism([spot(from, -thick), spot(to, -thick), spot(to, thick), spot(from, thick)], top - 95, top, below, stone)
        // a pointed foot against the current
        if (arches) s.prism([spot(-left - 0.8, -3.2), spot(-left - 4, 0), spot(-left - 0.8, 3.2), spot(right + 0.8, 3.2), spot(right + 4, 0), spot(right + 0.8, -3.2)], top - 95, top - 12, stone, stone)
        else if (street) { box(-left * 0.62 - 1.4, -left * 0.62 + 1.4, 1.4); box(right * 0.62 - 1.4, right * 0.62 + 1.4, 1.4) } else box(-0.6, 0.6, 0.6)
      }
    })
    const made = s.arrays()
    const hung = (corners: Float32Array) => {
      const out = new Float32Array((corners.length / 3) * 5)
      const [[ax, az], [bx, bz]] = over.ends
      for (let i = 0, n = 0; i < corners.length; i += 3, n += 5) out.set([ax, az, bx, bz, along(line, over.part, corners[i], corners[i + 2]).part], n)
      return out
    }
    drawn.push({ ...made, spans: hung(made.points), edgeSpans: hung(made.edges) })
    decks.push({ line, over, half: most, rails })
  }
  return { drawn, decks }
}
