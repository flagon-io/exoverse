/**
 * A home that can be edited: `exoverse-home`, the one form for what is drawn by hand, sent in as a file or built by an AI. Walls share
 * corners, openings belong to a wall, a room is a spot with a name, and a roof is a kind and a pitch, so whatever is attached follows.
 * forming.ts makes the blueprint of it that the game draws, and opening.ts turns a blueprint into one. docs/bring-your-home.md has the why.
 *
 * Feet and degrees. x goes right and z to the street, a turn is clockwise, and 0 is the back of the house. Heights of what belongs to a
 * level count from its floor, so that all of it comes along when the level moves; everything else counts from the ground.
 */
import { z } from '../base/zod'
import { COVERS, FENCE, LAID, MODEL, PIECES, SKINS, TONES, WALK } from './blueprint.schema'
import { CREDIT } from './credit'
import { LAYOUT } from './layout.schema'
import type { Plan } from './plan'

const n = z.number().min(-2000).max(2000)
const size = z.number().min(0).max(400)
const id = z.string().regex(/^[\w .'-]{1,80}$/)
const word = z.string().max(80)
const color = z.string().regex(/^#[0-9a-f]{6}$/i)
const at = z.tuple([n, n])
const outline = z.array(at).min(3).max(400)
const many = <T extends z.ZodType>(of: T, most = 2000) => z.array(of).max(most)
const plane = z.tuple([z.number(), z.number(), z.number()])

/** A storey, the lowest first. basement: it is under the one that one walks into. */
const LEVEL = z.strictObject({ id, name: word.optional(), floor: n, height: size, basement: z.boolean().optional() })
/** What one side of a wall is painted and made of, if not like the rest of the room or the house. */
const SKIN = z.strictObject({ color: color.optional(), made: z.enum(SKINS).optional() })
/** From corner to corner. left, right: what is on that side of it, for whoever goes along it. short: how far it stops before its first and last corner, or goes past them with a minus. high: for one that doesn't reach the ceiling. */
const WALL = z.strictObject({ id, level: id, path: z.array(id).min(2).max(200), thick: size, high: size.optional(), short: z.tuple([n, n]).optional(), left: SKIN.optional(), right: SKIN.optional() })
/** Where a room ends without a wall: another floor, or a step. */
const LINE = z.strictObject({ id, level: id, path: z.array(id).min(2).max(200) })
/** The leaf of a door. hinge: at which end of the opening, going along the wall. swing: to which side, for whoever goes along it. jammed: it looks like any other, and doesn't open. */
const LEAF = z.strictObject({ name: id, hinge: z.enum(['start', 'end']), swing: z.enum(['left', 'right']), open: z.number().min(0).max(180).optional(), shut: z.boolean().optional(), jammed: z.boolean().optional(), inset: n.optional(), off: n.optional(), width: size.optional(), up: n.optional() })
/** What stands in front of a door that leads out. All that is left out is as usual for its kind: see PORCHES in porches.ts. shift: how far its middle is to the right of the door's, for whoever stands before it. down: where its steps go. */
const PORCH = z.strictObject({
  kind: z.enum(['step', 'stoop', 'porch', 'deck']), width: size.optional(), depth: size.optional(), shift: n.optional(), down: z.enum(['front', 'left', 'right']).optional(),
  rails: z.boolean().optional(), roof: z.boolean().optional(), top: z.enum(['gable', 'shed']).optional(), made: z.enum(LAID).optional(),
})
/** Boards on the outside: at the corners, around windows and doors, along the foot of the house, and between its storeys. */
const TRIM = z.strictObject({ corners: z.boolean().optional(), windows: z.enum(['boards', 'shutters']).optional(), foot: z.boolean().optional(), band: z.boolean().optional() })
/** at: its middle, along the wall from its first corner. garage: a wide door that rolls up. */
const OPENING = z.strictObject({
  id, wall: id, at: n, width: size, kind: z.enum(['door', 'arch', 'window', 'slider', 'garage']), sill: size.optional(), head: size.optional(), doors: z.array(LEAF).max(4).optional(),
  /** For a window with an arch and the like: the piece of wall around it and its panes, from its middle and the floor of the level. */
  shape: z.strictObject({ thick: size, around: outline, panes: many(outline, 60) }).optional(),
  porch: PORCH.optional(),
})
/** at: any spot in it. floor: how much higher or lower than the level. outline: for one that walls don't close, or that is no shape of theirs. under: where its ceiling is, if not everywhere. */
const ROOM = z.strictObject({ id, level: id, at, name: word.optional(), finish: word.optional(), floor: n.optional(), height: size.optional(), paint: color.optional(), foot: color.nullable().optional(), outline: outline.optional(), under: z.array(at).max(400).optional() })
/** at: the middle of its lowest edge. turn: the way it climbs. low, high: where it begins and ends, if not at the floors. bend: they go around a corner, with a landing after so many of the steps; the length is that of both flights without it. open: it cuts its own opening. rails: at the opening and along its free side. */
const STAIRS = z.strictObject({ id, level: id, to: id, at, turn: n, length: size, width: size, steps: z.int().min(1).max(60), bend: z.strictObject({ to: z.enum(['left', 'right']), after: z.int().min(1).max(59) }).optional(), low: n.optional(), high: n.optional(), open: z.boolean().optional(), rails: z.boolean().optional() })
/** What stands on a roof. at: the middle of its front, or of the whole of a skylight. high: of the wall in front, or how far a skylight goes up the slope. top: what is over a dormer. */
const ON = z.strictObject({ id, kind: z.enum(['dormer', 'skylight']), at, width: size, high: size, top: z.enum(['gable', 'shed']).optional() })
/** Over four corners, or without them over all of its level that nothing else covers, wherever the walls go. pitch: inches up for each foot. eave: how far it hangs over, or back, right, front and left. up: from the ceiling to where it sits on the wall. gables: whether walls close its ends, or how far below it they stop. faces: one that no kind describes, each a shape and its height a + b·x + c·z. last: what it was before the walls became something that no roof can be worked out for. falls: the side that a lean-to slopes down to. meets: it is laid together with the ones beside it. gutters: along every eave. color, made: if not like the rest of the house. */
const ROOF = z.strictObject({
  id, name: word.optional(), level: id, kind: z.enum(['gable', 'hip', 'shed', 'flat', 'none', 'faces']), corners: z.array(id).length(4).optional(), pitch: z.number().min(0).max(60).optional(), ridge: z.enum(['x', 'z']).optional(),
  eave: z.union([size, z.tuple([size, size, size, size])]).optional(), up: n.optional(), gables: z.union([z.boolean(), size]).optional(), faces: many(z.tuple([outline, plane]), 200).optional(), last: many(z.tuple([outline, plane]), 200).optional(),
  falls: z.enum(['back', 'right', 'front', 'left']).optional(), meets: z.boolean().optional(), gutters: z.boolean().optional(), color: color.optional(), made: z.enum(COVERS).optional(), on: many(ON, 60).optional(),
})
const BUILDING = z.strictObject({
  id, name: word.optional(), at, turn: n,
  /** What sills and heads are if nothing else is said, and how high the leaf of a door is. */
  usual: z.strictObject({ sill: size, head: size, door: size }),
  levels: z.array(LEVEL).min(1).max(40), corners: z.record(id, at), walls: many(WALL), lines: many(LINE), openings: many(OPENING), rooms: many(ROOM, 400), stairs: many(STAIRS, 40), roofs: many(ROOF, 100), trim: TRIM.optional(),
})
const THING = z.strictObject({ level: id, kind: z.string().max(700), at, size: z.tuple([size, size, size]), turn: n, up: n.optional(), part: z.enum(['fixture', 'today']) })
const DEVICE = z.strictObject({
  id, level: id, kind: word, name: word, room: word, at, up: n, turn: n, size: z.tuple([size, size, size]).optional(), note: z.string().max(300).optional(), span: z.tuple([n, n, n, n, size]).optional(),
  group: id.optional(), door: id.optional(), spots: z.array(at).max(40).optional(), works: z.array(id).max(12).optional(),
})

export const FORM = z.strictObject({
  $schema: z.string().max(200).optional(),
  format: z.literal('exoverse-home'),
  version: z.literal(1),
  name: z.string().trim().min(1).max(80),
  units: z.literal('ft'),
  /** Whose work it is. The server takes it out of the form when it comes in, and keeps it next to the home. */
  credit: CREDIT.optional(),
  /** The lot it is meant for: a street with its number and town, or latitude and longitude. The server only finds the lot with it, tells nobody, and takes it out of the form like the credit. */
  address: z.string().max(200).optional(),
  buildings: z.array(BUILDING).min(1).max(20),
  colors: z.strictObject({ wall: color, roof: color, trim: color, door: color, cloth: z.array(color).max(12).optional(), style: z.number().int().min(0).max(8).optional() }).optional(),
  /**
   * A 3D model as its outside. In a file `glb` is the model itself, a GLB with flat colors in feet, as base64: with it goes the whole home from
   * one server to another. The server takes it out when it comes in and keeps it by its fingerprint, `id`. One of the two has to be there.
   */
  model: MODEL.partial({ id: true }).extend({ glb: z.string().max(1_400_000).optional() }).refine((m) => m.id || m.glb, 'needs an id or a glb').optional(),
  things: many(THING), devices: many(DEVICE, 500),
  /** Which of a kind on a level were taken away, so that the others are still called the same in every layout. */
  gone: many(z.tuple([id, z.string().max(700), z.int().min(1).max(5000)])).optional(),
  /** Beside the house and on it, from the ground up. */
  decks: many(z.strictObject({ id, outline, height: n, under: n.optional(), made: z.enum(LAID).optional() }), 200),
  steps: many(z.strictObject({ id, outline: z.array(at).length(4), up: z.enum(['N', 'S', 'E']), count: z.int().min(1).max(60), low: n, high: n }), 60),
  posts: many(z.strictObject({ at, low: n, high: n, tone: TONES.optional() }), 400),
  rails: many(z.strictObject({ level: id, from: at, to: at, low: n, high: n, climb: n, half: size }), 400),
  solids: many(z.strictObject({ level: id, kind: word, outline, low: n, high: n })),
  site: z.strictObject({
    plants: many(z.strictObject({ kind: z.enum(['tree', 'street', 'shrub', 'spruce', 'juniper']), at, radius: size })),
    fences: many(many(at, 400), 200),
    gates: many(z.strictObject({ from: at, to: at, swing: z.enum(['back', 'street']).optional() }), 60),
    solids: many(z.strictObject({ kind: word, outline, low: n, high: n })),
    ground: many(z.strictObject({ kind: z.enum(['grass', 'bed', 'road', 'kerb', 'joint', 'walk']), outline })).optional(),
    /** The outline of the house, if it is known better than from its walls. Whatever changes the outer walls drops it. */
    house: outline.optional(),
    shed: many(at, 400).optional(), shed_door: z.array(at).length(2).optional(), planned: many(at, 400).optional(), lot: outline.optional(), sidewalk: many(at, 400).optional(), apron: outline.optional(), mailbox: at.optional(),
    /** From its doors to the street. Left out, it gets some by itself; an empty list is none at all. */
    walks: many(WALK, 40).optional(),
    /** Fences and hedges that were drawn, with their gates. */
    fencing: many(FENCE, 60).optional(),
  }),
  start: z.strictObject({ at, turn: n }),
  page: z.array(n).length(3).optional(),
  /** How it is furnished differently from `things`, for taking a home from one server to another with all that stands in it. The server takes it out of the form when it comes in, and makes a layout of it. */
  furniture: LAYOUT.optional(),
  /** Pieces of the blueprint this was made from that the form has no word for. They stay as they were until somebody takes them off. */
  kept: PIECES.optional(),
})
export type Form = Omit<z.infer<typeof FORM>, 'kept'> & { kept?: Kept }
export type Kept = { house?: Partial<Plan['house']>; site?: Partial<Plan['site']>; floors?: { [K in keyof Plan['floors']]?: Partial<Plan['floors'][K]> } }
export type Building = Form['buildings'][number]
export type Level = Building['levels'][number]
export type Wall = Building['walls'][number]
export type Opening = Building['openings'][number]
export type Porch = NonNullable<Opening['porch']>
export type Skin = z.infer<typeof SKIN>
export type Trim = NonNullable<Building['trim']>
export type Leaf = NonNullable<Opening['doors']>[number]
export type Room = Building['rooms'][number]
export type Stairs = Building['stairs'][number]
export type Roof = Building['roofs'][number]
/** A dormer or a skylight. */
export type OnRoof = NonNullable<Roof['on']>[number]

/** What makes a file no home at all, in words. The server asks the same: internal/form. */
export function broken(f: Form): string | null {
  const levels = new Set<string>()
  for (const b of f.buildings) {
    for (const l of b.levels) {
      if (levels.has(l.id)) return `two levels are called ${l.id}`
      levels.add(l.id)
    }
    if (b.levels.slice(1).some((l) => l.basement)) return `${b.id}: only the lowest level can be a basement`
    const own = new Set(b.levels.map((l) => l.id))
    const ids = new Set<string>()
    for (const o of [...b.walls, ...b.lines, ...b.openings, ...b.rooms, ...b.stairs, ...b.roofs, ...b.roofs.flatMap((r) => r.on ?? [])]) {
      if (ids.has(o.id)) return `two things are called ${o.id}`
      ids.add(o.id)
    }
    for (const o of [...b.walls, ...b.lines, ...b.rooms, ...b.stairs, ...b.roofs]) if (!own.has(o.level)) return `${o.id} is on ${o.level}, and there is no such level`
    for (const s of b.stairs) if (!own.has(s.to)) return `${s.id} goes to ${s.to}, and there is no such level`
    const used = new Map<string, string>()
    for (const o of [...b.walls, ...b.lines]) for (const c of o.path) {
      if (!Object.hasOwn(b.corners, c)) return `${o.id} goes to the corner ${c}, and there is none`
      if ((used.get(c) ?? o.level) !== o.level) return `the corner ${c} is on two levels`
      used.set(c, o.level)
    }
    for (const o of b.openings) if (!b.walls.some((w) => w.id === o.wall)) return `${o.id} is in ${o.wall}, and there is no such wall`
    for (const o of b.roofs) {
      if (o.kind === 'faces' && !o.faces?.length) return `${o.id} has no shape`
      for (const c of o.corners ?? []) if (!Object.hasOwn(b.corners, c)) return `${o.id} goes to the corner ${c}, and there is none`
    }
  }
  for (const o of [...f.things, ...f.devices, ...f.rails, ...f.solids]) if (!levels.has(o.level)) return `something is on ${o.level}, and there is no such level`
  const doors = new Set(f.buildings.flatMap((b) => b.openings.flatMap((o) => (o.doors ?? []).map((d) => d.name))))
  const walks = new Set<string>()
  for (const w of f.site.walks ?? []) {
    if (walks.has(w.id)) return `two walks are called ${w.id}`
    walks.add(w.id)
    for (const h of [w.from, w.to]) {
      if (typeof h !== 'object') continue
      if ('door' in h && !doors.has(h.door)) return `${w.id} goes to ${h.door}, and there is no such door`
      if ('gate' in h && h.gate >= f.site.gates.length) return `${w.id} goes to gate ${h.gate}, and there is no such gate`
    }
  }
  const fences = new Set<string>()
  for (const o of f.site.fencing ?? []) {
    if (fences.has(o.id)) return `two fences are called ${o.id}`
    fences.add(o.id)
    if (new Set(o.gates?.map((g) => g.id)).size !== (o.gates?.length ?? 0)) return `two gates of ${o.id} are called the same`
  }
  for (const [l] of f.gone ?? []) if (!levels.has(l)) return `something is on ${l}, and there is no such level`
  return null
}
/** Reads a file, or says what is wrong with it. */
export function readForm(data: unknown): Form {
  const f = FORM.parse(data) as Form
  const why = broken(f)
  if (why) throw new Error(why)
  return f
}
