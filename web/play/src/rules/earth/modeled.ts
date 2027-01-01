/**
 * Real buildings, each in a file of its own under content/buildings: how high its pieces are, and what is on their walls. The numbers are
 * from laser scans and from photos that anybody may use. docs/real-buildings.md says how one is made, content/README.md how to add one.
 *
 * All of it is in feet: x to the east and z to the south of the middle of its outline on the map.
 */
import { z } from '../base/zod'
import type { Point } from '../home/plan'

const color = z.string().regex(/^#[0-9a-f]{6}$/, 'a color like #d9a93a')
const feet = z.number().min(-1200).max(1200)
const up = z.number().min(-60).max(2000)
export const SIDES = ['n', 'e', 's', 'w'] as const
export type Side = (typeof SIDES)[number]

/** One rule for a whole wall: so many windows next to and on top of each other, and what sticks out between them. */
const FRONT = z.strictObject({
  wall: color,
  of: z.enum(['brick', 'ashlar', 'concrete', 'plaster', 'plates', 'planks']).optional(),
  glass: color.optional(),
  /** From the middle of one window to the next, sideways and upwards: 10 and 13 if nobody says. It is fitted so that a whole number of them goes onto the wall. */
  bay: z.number().min(2).max(120).optional(),
  floor: z.number().min(5).max(120).optional(),
  /** How much of that is glass, half of it and 0.6 if nobody says. 1: it goes on into the next one. */
  pane: z.tuple([z.number().min(0.05).max(1), z.number().min(0.05).max(1)]).optional(),
  /** Feet of plain wall below the lowest row, above the highest, and at both ends. */
  below: z.number().min(0).max(200).optional(),
  above: z.number().min(0).max(200).optional(),
  beside: z.number().min(0).max(200).optional(),
  /** Round on top. */
  arch: z.boolean().optional(),
  /** Piers between the windows, from the foot to the top. every: at each so many bays, else at each. */
  rib: z.strictObject({ every: z.int().min(1).max(40).optional(), wide: z.number().min(0.2).max(30), out: z.number().min(0.1).max(20), color }).optional(),
  /** Ledges between the floors. */
  band: z.strictObject({ every: z.int().min(1).max(40).optional(), high: z.number().min(0.2).max(30), out: z.number().min(0.1).max(20), color }).optional(),
  /** What it ends in on top, and what it stands on. */
  cap: z.strictObject({ high: z.number().min(0.3).max(60), out: z.number().min(0.1).max(20), color }).optional(),
  base: z.strictObject({ high: z.number().min(0.3).max(60), out: z.number().min(0.1).max(20), color }).optional(),
})
/** What is above the walls of a piece. rise: feet from there to its top. */
const TOP = z.strictObject({ kind: z.enum(['gable', 'hip', 'dome', 'slope', 'saddle']), rise: z.number().min(0.5).max(400), color: color.optional(), /** Which way the ridge runs, or which side is the high one. */ to: z.enum(SIDES).optional(), /** For a slope or a saddle that runs askew, in place of that: degrees clockwise from north. A saddle is low in the middle of that way, and high at both ends of it. */ way: z.number().min(-180).max(180).optional() })
/** A piece of the building. Without an outline it is all of it. */
const MASS = z.strictObject({
  at: z.tuple([feet, feet, feet, feet]).optional(),
  outline: z.array(z.tuple([feet, feet])).min(3).max(60).optional(),
  round: z.tuple([feet, feet, z.number().min(1).max(600)]).optional(),
  /** Corners cut off, so many feet along each wall. */
  cut: z.number().min(0.5).max(200).optional(),
  from: up.optional(),
  to: up,
  /** Its front all around, or one for each side. */
  front: z.union([z.string(), z.strictObject({ n: z.string().optional(), e: z.string().optional(), s: z.string().optional(), w: z.string().optional(), all: z.string() })]),
  cover: color.optional(),
  top: TOP.optional(),
})
const THING = z.discriminatedUnion('kind', [
  z.strictObject({ kind: z.literal('mast'), at: z.tuple([feet, feet]), from: up, to: up, wide: z.number().min(0.2).max(40), color }),
  z.strictObject({ kind: z.literal('spire'), at: z.tuple([feet, feet]), from: up, to: up, wide: z.number().min(0.5).max(120), sides: z.int().min(4).max(24).optional(), color }),
  z.strictObject({ kind: z.literal('ball'), at: z.tuple([feet, feet]), y: up, wide: z.number().min(0.5).max(200), color }),
  /** Round columns in a row, from one spot to another. */
  z.strictObject({ kind: z.literal('columns'), line: z.tuple([feet, feet, feet, feet]), many: z.int().min(1).max(60), from: up, to: up, wide: z.number().min(0.5).max(30), color }),
  /** A clock on a wall. at: its middle, on the wall. Its face is lit after dark. */
  z.strictObject({ kind: z.literal('clock'), side: z.enum(SIDES), at: z.tuple([feet, feet]), y: up, wide: z.number().min(1).max(60), color }),
  /**
   * A wall that one sees through, along a curve: piers and beams with nothing in between, or with glass. path: its outer face, clockwise as
   * seen from above, each spot with how high the wall is there. wide: how far its other side is behind it, with a way along the top; with
   * glass only the outer side is drawn. lean: how far it leans inwards for each foot up.
   */
  z.strictObject({ kind: z.literal('screen'), path: z.array(z.tuple([feet, feet, up])).min(2).max(40), wide: z.number().min(0).max(80), bay: z.number().min(4).max(80), floor: z.number().min(6).max(60), pier: z.number().min(0.5).max(20), beam: z.number().min(0.5).max(20), rim: z.number().min(0.5).max(20), thick: z.number().min(0.5).max(10), lean: z.number().min(0).max(0.6).optional(), glass: color.optional(), color }),
  /** A name in plain letters. at: its middle, on the wall. Never a logo. lit: it glows after dark. */
  z.strictObject({ kind: z.literal('text'), text: z.string().min(1).max(40).regex(/^[A-Z0-9 .&'-]+$/), side: z.enum(SIDES), at: z.tuple([feet, feet]), y: up, high: z.number().min(0.5).max(60), color, lit: z.boolean().optional() }),
])
/** Who brought it here, and on which day. Whoever made it, or what it was made from, stands in its credit. */
export const ADDED = z.strictObject({ by: z.string().min(1).max(40), on: z.iso.date() })
export type Added = z.infer<typeof ADDED>
/** A model by somebody else that stands here, and what we did to it. */
export type Work = { what: string; by: string; at: string; license: string; changed: string }
export const MODELED = z.strictObject({
  /** What the map calls it: w and the number of the way there, or r and that of the relation. The file has any name one likes. */
  id: z.string().regex(/^[wr]\d{1,12}$/, 'like w32333201, from openstreetmap.org'),
  name: z.string().min(2).max(80),
  /** When it was finished. */
  year: z.int().min(-4000).max(2100).optional(),
  /** Two sentences at most, and true ones. */
  say: z.string().min(10).max(240).optional(),
  added: ADDED,
  /** Whose photos and scans it was made from. */
  credit: z.array(z.strictObject({ what: z.string().min(2).max(120), by: z.string().min(1).max(80), license: z.string().min(2).max(40), at: z.url() })).min(1).max(8),
  /** Degrees clockwise from here to how it stands, where its walls don't run north and east. */
  turn: z.number().min(-180).max(180).optional(),
  fronts: z.record(z.string(), FRONT),
  masses: z.array(MASS).min(1).max(60),
  things: z.array(THING).max(60).optional(),
})
export type Modeled = z.infer<typeof MODELED>
export type Front = z.infer<typeof FRONT>
export type Mass = z.infer<typeof MASS>
export type Thing = z.infer<typeof THING>

/** The outline of a piece, in the feet of its building: clockwise as seen from above. */
export function outlineOf(m: Mass, whole: Point[]): Point[] {
  let q: Point[] = m.outline ?? whole
  if (m.at) { const [a, b, c, d] = m.at; q = [[a, b], [c, b], [c, d], [a, d]] }
  if (m.round) { const [x, y, r] = m.round; const n = r > 60 ? 32 : r > 12 ? 20 : 12; q = Array.from({ length: n }, (_, i): Point => [x + Math.cos((i / n) * Math.PI * 2) * r, y + Math.sin((i / n) * Math.PI * 2) * r]) }
  const cut = m.cut
  if (cut) q = q.flatMap((p, i): Point[] => [q.at(i - 1)!, q[(i + 1) % q.length]].map((o): Point => { const l = Math.hypot(o[0] - p[0], o[1] - p[1]); const k = Math.min(cut / l, 0.5); return [p[0] + (o[0] - p[0]) * k, p[1] + (o[1] - p[1]) * k] }))
  const turned = q.reduce((sum, [x, y], i) => { const [u, v] = q[(i + 1) % q.length]; return sum + x * v - u * y }, 0) < 0
  return turned ? [...q].reverse() : q
}
/** Which side a wall is on that goes from a to b, with the building to its right. */
export function sideOf(a: Point, b: Point): Side {
  const [east, south] = [b[1] - a[1], a[0] - b[0]]
  return Math.abs(east) > Math.abs(south) ? (east > 0 ? 'e' : 'w') : south > 0 ? 's' : 'n'
}
/** How high it is up to the tip. */
export const topOf = (b: Modeled) => Math.max(...b.masses.map((m) => m.to + (m.top?.rise ?? 0)), ...(b.things ?? []).map((t) => ('to' in t ? t.to : t.kind === 'ball' ? t.y + t.wide / 2 : t.kind === 'screen' ? Math.max(...t.path.map((p) => p[2])) : 0)))
/** What is wrong with it that its shape doesn't say. */
export function wrongWith(b: Modeled): string[] {
  const out: string[] = []
  for (const m of b.masses) {
    if (m.to <= (m.from ?? 0)) out.push(`a piece from ${m.from ?? 0} to ${m.to} has no height`)
    if (+!!m.at + +!!m.outline + +!!m.round > 1) out.push('a piece has more than one outline')
    for (const f of typeof m.front === 'string' ? [m.front] : Object.values(m.front)) if (f && !b.fronts[f]) out.push(`no front is called ${f}`)
  }
  const used = new Set(b.masses.flatMap((m) => (typeof m.front === 'string' ? [m.front] : Object.values(m.front))))
  for (const f of Object.keys(b.fronts)) if (!used.has(f)) out.push(`nothing has the front ${f}`)
  return out
}
