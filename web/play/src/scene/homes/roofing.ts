/** What the hand of whoever builds finds on a roof: which one is under it, where it can be taken hold of, and what a drag makes of it. */
import { type Ray, Vector3 } from 'three'
import { apply, feet, fromLot, type Op } from '@/rules/home/building'
import { within } from '@/rules/base/cells'
import type { Building, Form, OnRoof, Roof } from '@/rules/home/form'
import { placing } from '@/rules/home/forming'
import type { Plane, Point } from '@/rules/home/plan'
import { type Laid, roofed, standing } from '@/rules/home/roofs'

export type Spot = [x: number, y: number, z: number]
/** Where a roof, or what stands on one, can be pulled. at: on the lot. way: which way it goes, on the plan of the building; none for up and down. */
export type Knob = { grip: 'pitch' | 'eave' | 'up' | 'turn' | 'width' | 'high'; at: Spot; way?: Point; text: string }
export type OnTop = { b: Building; roof: string; on?: string; /** On the plan of the building. */ at: Point; y: number; far: number }

const height = ([a, p, q]: Plane, [x, z]: Point) => a + p * x + q * z
const far = (a: Point, b: Point) => Math.hypot(a[0] - b[0], a[1] - b[1])
const known = new WeakMap<Building, Map<string, Laid>>()
/** The roofs of a building. They are asked for with every step of the pointer. */
export const laidOn = (b: Building) => known.get(b) ?? (known.set(b, roofed(b)), known.get(b)!)
const bare = new WeakMap<Building, Map<string, Laid>>()
/** The same with nothing standing on them. */
const slopesOf = (b: Building) => bare.get(b) ?? (bare.set(b, b.roofs.some((r) => r.on) ? roofed({ ...b, roofs: b.roofs.map(({ on: _, ...r }) => r) }) : laidOn(b)), bare.get(b)!)
const facesOf = (b: Building, r: Roof) => (r.kind === 'faces' ? r.faces! : (slopesOf(b).get(r.id)?.faces ?? []))
export const findOn = (b: Building, id: string) => b.roofs.flatMap((roof) => (roof.on ?? []).map((on) => ({ roof, on }))).find((o) => o.on.id === id)
/** The slope that something stands on. */
const slopeUnder = (b: Building, roof: Roof, o: Pick<OnRoof, 'at'>) => facesOf(b, roof).find(([q]) => within(q, o.at))?.[1]
/** What it is made of, if it stands anywhere. */
export function madeOf(b: Building, id: string) {
  const o = findOn(b, id)
  const plane = o && slopeUnder(b, o.roof, o.on)
  return o && plane ? { ...o, plane, made: standing(o.on, plane) } : null
}

/** The first roof on the way of a look. seat: how much higher they are drawn than planned. */
export function roofUnder(f: Form, { origin: o, direction: d }: Ray, seat: number): OnTop | null {
  let best: OnTop | null = null
  for (const b of f.buildings) {
    const p = fromLot(b, [o.x, o.z])
    const q = fromLot(b, [o.x + d.x, o.z + d.z])
    const v: Point = [q[0] - p[0], q[1] - p[1]]
    for (const r of b.roofs) for (const [shape, plane] of facesOf(b, r)) {
      const fall = d.y - plane[1] * v[0] - plane[2] * v[1]
      const k = (height(plane, p) + seat - o.y) / fall
      if (!(k > 0) || (best && best.far < k)) continue
      const at: Point = [p[0] + v[0] * k, p[1] + v[1] * k]
      if (within(shape, at)) best = { b, roof: r.id, at, y: o.y + d.y * k, far: k }
    }
  }
  if (!best) return null
  // a dormer is in front of the slope behind it, so it counts as soon as one looks past its walls
  const r = best.b.roofs.find((e) => e.id === best.roof)!
  const over = (r.on ?? []).find((e) => { const plane = slopeUnder(best.b, r, e); const made = plane && standing(e, plane); return made && within(made.covers, best.at) })
  return over ? { ...best, on: over.id } : best
}

const side = ([x, z]: Point): Point => [-z, x]
/** Everything that a roof can be pulled by. from: where whoever looks stands, on the lot. */
export function knobsOf(b: Building, id: string, seat: number, from: Point): Knob[] {
  const { put } = placing(b)
  const lot = ([x, z]: Point, y: number): Spot => { const p = put([x, z]); return [p[0], y + seat, p[1]] }
  const me = fromLot(b, from)
  const own = madeOf(b, id)
  if (own) {
    const { on, plane, made } = own
    if (!made) return []
    const s = Math.hypot(plane[1], plane[2]) || 1
    const up: Point = [plane[1] / s, plane[2] / s]
    const u = side(up)
    const k = (me[0] - on.at[0]) * u[0] + (me[1] - on.at[1]) * u[1] < 0 ? -1 : 1
    const way: Point = [u[0] * k, u[1] * k]
    const y = height(plane, on.at)
    if (on.kind === 'skylight') {
      const long = on.high / Math.hypot(1, s) / 2
      const top: Point = [on.at[0] + up[0] * long, on.at[1] + up[1] * long]
      return [{ grip: 'width', at: lot([on.at[0] + (way[0] * on.width) / 2, on.at[1] + (way[1] * on.width) / 2], y + 0.3), way, text: feet(on.width) }, { grip: 'high', at: lot(top, height(plane, top) + 0.3), way: up, text: feet(on.high) }]
    }
    return [{ grip: 'width', at: lot([on.at[0] + (way[0] * on.width) / 2, on.at[1] + (way[1] * on.width) / 2], y + on.high / 2), way, text: feet(on.width) }, { grip: 'high', at: lot(on.at, y + on.high), text: feet(on.high) }]
  }
  const r = b.roofs.find((o) => o.id === id)
  const laid = r && slopesOf(b).get(id)
  if (!r || !laid || laid.failed || r.kind === 'none' || r.kind === 'faces') return []
  const out: Knob[] = []
  const all = laid.faces.flatMap(([q, plane]) => q.map((p, i) => ({ a: p, b: q[(i + 1) % q.length], ha: height(plane, p), hb: height(plane, q[(i + 1) % q.length]) })))
  if (!all.length) return []
  const inside = (p: Point) => laid.rings.some((q) => within(q, p))
  const middle = (e: { a: Point; b: Point }): Point => [(e.a[0] + e.b[0]) / 2, (e.a[1] + e.b[1]) / 2]
  if (r.kind !== 'flat') {
    const top = Math.max(...all.map((e) => e.ha))
    const ridge = all.filter((e) => e.ha > top - 0.05 && e.hb > top - 0.05).sort((x, y) => far(y.a, y.b) - far(x.a, x.b))[0]
    const at = ridge ? middle(ridge) : all.find((e) => e.ha === top)!.a
    out.push({ grip: 'pitch', at: lot(at, top), text: `${+(laid.least ?? r.pitch ?? 0).toFixed(1)} in 12` })
    // what cannot turn has no knob for it
    if (ridge && turned(b, id)) {
      const end: Point = [ridge.a[0] + (ridge.b[0] - ridge.a[0]) * 0.85, ridge.a[1] + (ridge.b[1] - ridge.a[1]) * 0.85]
      out.push({ grip: 'turn', at: lot(end, top), text: 'Turn' })
    }
  }
  const eave = Math.max(0, ...(typeof r.eave === 'object' ? r.eave : [r.eave ?? 0]))
  const low = Math.min(...all.map((e) => e.ha))
  // the lowest edge that is over the ground, on the side of whoever looks
  const edges = all.filter((e) => far(e.a, e.b) > 2 && e.ha < low + 0.6 && e.hb < low + 0.6).map((e) => { const m = middle(e); const l = far(e.a, e.b); return { m, way: [(e.b[1] - e.a[1]) / l, -(e.b[0] - e.a[0]) / l] as Point, h: (e.ha + e.hb) / 2 } })
  const rim = edges.filter((e) => !inside([e.m[0] + e.way[0] * 0.3, e.m[1] + e.way[1] * 0.3])).sort((x, y) => far(x.m, me) - far(y.m, me))[0]
  if (rim) out.push({ grip: 'eave', at: lot(rim.m, rim.h), way: rim.way, text: `${feet(eave)} over` })
  // a corner that one sees, and not one where two parts of the house meet
  const all_ = [...slopesOf(b).values()].filter((l) => l.roof.level === r.level).flatMap((l) => l.rings)
  const open = laid.rings.flat().filter(([x, z]) => [[0.3, 0.3], [0.3, -0.3], [-0.3, 0.3], [-0.3, -0.3]].some(([u, v]) => !all_.some((q) => within(q, [x + u, z + v]))))
  const corner = (open.length ? open : laid.rings.flat()).toSorted((p, q) => far(p, me) - far(q, me))[0]
  out.push({ grip: 'up', at: lot(corner, laid.base), text: r.up && r.up > 0.1 ? `${feet(r.up)} up` : 'Raise' })
  return out
}

/** The height on a pole in the ground that a look passes closest to. */
export function onPole({ origin: o, direction: d }: Ray, at: Spot): number {
  const w = new Vector3(at[0], 0, at[2]).sub(o)
  const flat = d.x * d.x + d.z * d.z
  return flat < 1e-6 ? at[1] : o.y + (d.y * (w.x * d.x + w.z * d.z)) / flat
}
/** How far a look is along a line that starts at a knob, at its height. */
export function alongWay(b: Building, { origin: o, direction: d }: Ray, k: Knob): number {
  const t = (k.at[1] - o.y) / d.y
  if (!(t > 0) || !k.way) return 0
  const p = fromLot(b, [o.x + d.x * t, o.z + d.z * t])
  const q = fromLot(b, [k.at[0], k.at[2]])
  return (p[0] - q[0]) * k.way[0] + (p[1] - q[1]) * k.way[1]
}
const steps = (n: number, by: number, free: boolean) => { const s = free ? by / 10 : by; return Math.round(n / s) * s }
const between = (n: number, low: number, high: number) => Math.max(low, Math.min(high, Math.round(n * 1e3) / 1e3))
/** What pulling a knob by so many feet does. free: not in whole steps. */
export function pulled(f: Form, b: Building, id: string, k: Knob, by: number, free: boolean): Form {
  const of = b.id
  const own = findOn(b, id)
  if (own) {
    const { on } = own
    return apply(f, { of, do: 'set_on', on: id, to: k.grip === 'width' ? { width: steps(on.width + by * 2, 0.5, free) } : { high: steps(on.high + by * (on.kind === 'skylight' ? 2 : 1), 0.5, free) } })
  }
  const r = b.roofs.find((o) => o.id === id)
  const laid = r && slopesOf(b).get(id)
  if (!r || !laid) return f
  if (k.grip === 'turn') return f
  if (k.grip === 'eave') return apply(f, { of, do: 'set_roof', roof: id, to: { eave: between(steps(Math.max(0, ...[r.eave ?? 0].flat()) + by, 0.25, free), 0, 6) } })
  if (k.grip === 'up') return apply(f, { of, do: 'set_roof', roof: id, to: { up: between(steps(Math.max(0, r.up ?? 0) + by, 0.5, free), 0, 12) || null } })
  const now = laid.least ?? r.pitch ?? 5
  const run = ((Math.max(...laid.faces.flatMap(([q, p]) => q.map((c) => height(p, c)))) - laid.base) * 12) / now
  return run > 0.5 ? apply(f, { of, do: 'set_roof', roof: id, to: { pitch: between(steps(now + (by * 12) / run, 0.5, free), 1, 24) } }) : f
}
/** The next way that a ridge can run, or that a lean-to can slope. */
export function turned(b: Building, id: string): Op | null {
  const r = b.roofs.find((o) => o.id === id)
  const laid = slopesOf(b).get(id)
  const plane = laid?.faces[0]?.[1]
  if (!r || !plane || (r.kind !== 'gable' && r.kind !== 'shed') || (r.kind === 'gable' && (laid.rings.length > 1 || laid.rings[0].length !== 4))) return null
  if (r.kind === 'gable') return { of: b.id, do: 'set_roof', roof: id, to: { ridge: Math.abs(plane[1]) > Math.abs(plane[2]) ? 'x' : 'z' } }
  const all = ['back', 'right', 'front', 'left'] as const
  const now = Math.abs(plane[1]) > Math.abs(plane[2]) ? (plane[1] < 0 ? 1 : 3) : plane[2] < 0 ? 2 : 0
  return { of: b.id, do: 'set_roof', roof: id, to: { falls: all[(now + 1) % 4] } }
}
