/** Checks a blueprint that comes in over the network, before anything is built from it. docs/homes.md explains each part. */
import { z } from '../base/zod'
import { CRAFT } from './craft'
import type { Plan } from './plan'

const n = z.number().min(-2000).max(2000)
const size = z.number().min(0).max(400)
const word = z.string().max(80)
const id = z.string().regex(/^[\w .'-]{1,80}$/)
const hex = z.string().regex(/^#[0-9a-f]{6}$/i)
const point = z.tuple([n, n])
const outline = z.array(point).min(3).max(400)
const floor = z.enum(['base', 'main', 'up'])
const layer = z.enum(['ground', 'base', 'main', 'up', 'roofs'])
const plane = z.tuple([z.number(), z.number(), z.number()])
const many = <T extends z.ZodType>(of: T, most = 2000) => z.array(of).max(most)
const floors = <T extends z.ZodType>(of: T) => z.strictObject({ base: of, main: of, up: of })
const round = many(z.tuple([n, n, size]))

const FLOOR = z.strictObject({
  walls: many(z.tuple([n, n, n, n, many(z.array(n).min(2).max(3), 60), many(z.array(n).min(2).max(4), 60), size])),
  diag: many(z.array(n).length(6)),
  free: many(z.union([z.tuple([n, n, n, n, many(z.array(n).min(2).max(3), 60), many(z.array(n).min(2).max(4), 60), size]), z.tuple([n, n, n, n, many(z.array(n).min(2).max(3), 60), many(z.array(n).min(2).max(4), 60), size, size])])).optional(),
  stairs: many(z.array(z.union([n, word])).min(6).max(8), 40),
  solids: many(z.tuple([outline, n, n, word])),
  things: many(z.tuple([z.string().max(700), n, n, size, size, n, n, size, z.enum(['fixture', 'today'])])),
  gone: many(z.tuple([z.string().max(700), z.int().min(1).max(5000)])).optional(),
  doors: many(z.union([z.tuple([id, n, n, size, n, n, n, z.boolean()]), z.tuple([id, n, n, size, n, n, n, z.boolean(), z.boolean()])]), 200),
  devices: many(z.strictObject({ id, kind: word, name: word, room: word, at: point, y: n, turn: n, size: z.tuple([size, size, size]).optional(), note: z.string().max(300).optional(), span: z.tuple([n, n, n, n, size]).optional(), group: id.optional(), door: id.optional(), spots: z.array(point).max(40).optional(), works: z.array(id).max(12).optional() }), 500),
  finishes: many(z.tuple([word, outline]), 200),
})

const HUNG = z.union([z.strictObject({ door: id }), z.strictObject({ gate: z.int().min(0).max(59) }), z.enum(['drive', 'street'])])
/** A walk to a door: see walks.ts. */
export const WALK = z.strictObject({
  id, path: z.array(point).min(2).max(60), width: z.number().min(1).max(16), made: z.enum(['concrete', 'brick', 'herringbone', 'flagstone', 'pavers', 'gravel', 'stones']),
  edge: z.enum(['none', 'brick', 'stone', 'steel']).optional(), round: z.number().min(0).max(40).optional(), color: hex.optional(), from: HUNG.optional(), to: HUNG.optional(),
})
/** A fence or a hedge that somebody drew: see fencing.ts. at: the middle of a gate, so far along the line. gap: an opening with nothing in it. swing: to which side it opens, for whoever goes along the line. */
export const FENCE = z.strictObject({
  id, kind: z.enum(['picket', 'panel', 'boards', 'rails', 'iron', 'hedge']), path: z.array(point).min(2).max(200), high: z.number().min(1).max(12).optional(), color: hex.optional(),
  gates: z.array(z.strictObject({ id, at: size, width: z.number().min(1).max(60), gap: z.boolean().optional(), swing: z.enum(['left', 'right']).optional() })).max(20).optional(),
})
const SITE = z.strictObject({
  house: outline,
  shed: many(point, 400),
  shed_door: z.array(point).length(2).optional(),
  planned: many(point, 400),
  fences: many(many(point, 400), 200),
  gates: many(z.array(point).length(2), 60),
  swing: many(z.enum(['back', 'street']), 60),
  solids: many(z.tuple([word, outline, n, n])),
  trees: round, street: round, shrubs: round, spruces: round, junipers: round,
  lot: outline.optional(),
  sidewalk: many(point, 400).optional(),
  more: many(z.array(point).min(3).max(400), 40).optional(),
  apron: outline.optional(),
  grounds: many(z.tuple([z.enum(['grass', 'bed', 'road', 'kerb', 'joint', 'walk']), outline])).optional(),
  mailbox: point.optional(),
  walks: many(WALK, 40).optional(),
  fencing: many(FENCE, 60).optional(),
})
/**
 * A 3D model as the outside of a home: its fingerprint, and where its middle stands on the plan. The rooms are drawn as ever, and the model
 * is all one sees from the street. The server keeps the model itself.
 */
export const MODEL = z.strictObject({ id: z.string().regex(/^[0-9a-f]{64}$/), at: z.tuple([n, n, n]).optional(), turn: n.optional() })
/** What a roof can be covered with. */
export const COVERS = ['shingles', 'tiles', 'metal', 'planks'] as const
/** What a deck, a porch or a step is made of. */
export const LAID = ['wood', 'stone', 'brick'] as const
/** What one side of a wall can be made of. */
export const SKINS = ['paint', 'plaster', 'paper', 'boards', 'planks', 'shingles', 'brick', 'stone', 'tile', 'concrete'] as const
/** What boards and posts are painted like. */
export const TONES = z.union([z.enum(['trim', 'door', 'wood', 'stone', 'brick']), z.templateLiteral([z.enum(['wood', 'stone', 'brick']), ':', z.string().regex(/^#[0-9a-f]{6}$/)])])
const HOUSE = z.strictObject({
  levels: z.record(word, n).refine((l) => 'basement' in l && 'garage' in l, 'needs at least the levels basement and garage, even when they are 0'),
  basement: many(point, 400),
  bay_window: z.tuple([many(point, 40), n, n, n, n]).optional(),
  lowered: many(z.tuple([outline, n]), 100),
  slider: z.enum(['start', 'end']).optional(),
  start: z.tuple([n, n, n]),
  infill: many(z.tuple([layer, point, point, n, z.tuple([n, n])]), 200),
  zones: floors(many(z.union([z.tuple([outline, n, n]), z.tuple([outline, n, n, z.array(point).max(400)])]), 200)),
  /** z: it climbs along z instead of x. */
  flights: many(z.union([z.tuple([floor, outline, n, word, n, word, z.int().min(1).max(60)]), z.tuple([floor, outline, n, word, n, word, z.int().min(1).max(60), z.literal('z')])]), 40),
  outside: many(z.union([z.tuple([outline, n]), z.tuple([outline, n, n]), z.tuple([outline, n, n, z.enum(LAID)])]), 400),
  steps: many(z.tuple([z.array(point).length(4), z.enum(['N', 'S', 'E']), z.int().min(1).max(60), n, n]), 60),
  sill: size, head: size, door: size,
  roofs: z.record(word, many(z.tuple([outline, plane]), 200)),
  covers: z.record(word, z.strictObject({ color: hex.optional(), made: z.enum(COVERS).optional() })).optional(),
  panes: many(z.array(z.tuple([n, n, n])).length(4), 200).optional(),
  gables: many(z.tuple([many(z.tuple([n, n, n, n]), 60), z.tuple([z.boolean(), z.boolean()])]), 100),
  wells: many(z.tuple([outline, plane]), 40),
  shaped: many(z.union([z.tuple([layer, n, size, outline, many(outline, 60)]), z.tuple([layer, n, size, outline, many(outline, 60), z.literal('x')])]), 60),
  yard: many(z.tuple([outline, n, n, layer, word])),
  posts: many(z.union([z.tuple([point, n, n]), z.tuple([point, n, n, TONES])]), 800),
  trims: many(z.tuple([floor, outline, n, n, TONES]), 8000).optional(),
  gutters: many(z.tuple([layer, point, point, n, point]), 100).optional(),
  pipes: many(z.tuple([layer, many(z.tuple([n, n, n]), 40)]), 100).optional(),
  rails: many(z.tuple([floor, point, point, n, n, n, size]), 400),
  newels: many(z.tuple([floor, point, n, n]), 100).optional(),
  sides: many(z.tuple([floor, outline, n, n]), 400).optional(),
  wider: many(z.tuple([floor, outline, n, n]), 100).optional(),
  skirts: many(z.tuple([floor, point, point, z.tuple([n, n]), z.tuple([n, n])]), 100).optional(),
  paint: many(z.tuple([floor, outline, z.string().regex(/^#[0-9a-f]{6}$/i), z.string().regex(/^#[0-9a-f]{6}$/i).nullish()]), 400).optional(),
  cables: many(many(z.tuple([floor, n, n, n]), 60), 200),
  skins: many(z.tuple([floor, point, point, hex.nullable(), z.enum(SKINS).nullable()]), 2000).optional(),
  facings: many(z.union([z.tuple([floor, point, point, n, size]), z.tuple([floor, point, point, n, size, hex])]), 400).optional(),
  framed: many(z.union([z.tuple([floor, point, point]), z.tuple([floor, point, point, hex])]), 400).optional(),
  clipped: z.number().min(0).max(3).optional(),
  model: MODEL.optional(),
  colors: z.strictObject({ wall: hex, roof: hex, trim: hex, door: hex, cloth: z.array(hex).max(12).optional(), /** What its furniture is made of, unless a piece says so itself: see STYLES in fittings.ts. */ style: z.number().int().min(0).max(8).optional() }).optional(),
})
export const BLUEPRINT = z.strictObject({
  format: z.literal('house-blueprint'),
  version: z.literal(1),
  id,
  name: z.string().trim().min(1).max(80),
  window: z.array(n).length(3),
  craft: CRAFT.optional(),
  floors: floors(FLOOR),
  site: SITE,
  house: HOUSE.refine((h) => h.flights.every(([, , , from, , to]) => from in h.levels && to in h.levels), 'a flight of stairs goes to a level that is not listed'),
})
/** Pieces of one, for a home that keeps them as they were: see form.ts. */
export const PIECES = z.strictObject({ house: HOUSE.partial(), site: SITE.partial(), floors: floors(FLOOR.partial()).partial() }).partial()
export const readBlueprint = (data: unknown) => BLUEPRINT.parse(data) as Plan
