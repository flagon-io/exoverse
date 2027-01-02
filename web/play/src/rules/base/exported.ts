/**
 * What else the server has to know, as plain data: whose shop is whose, where the famous things are, what there is off the earth, and
 * the shape of everything that comes in over the network. `npm run content` writes it to internal/content, next to the rules.
 */
import { z } from './zod'
import { FROM } from '../space/basekit'
import { BEYOND } from '../space/beyond'
import { BLUEPRINT } from '../home/blueprint.schema'
import { AMENITY, ANCHORS, BRANDS, CHAINS, CUISINE, EATS, FILLERS, HOMELY, KNOWN as KNOWN_CHAINS, LEISURE, LOCAL, SHOP, TOURISM, TRADES, WORKSHOP } from '../earth/brands'
import { CAPITAL } from '../earth/capitals'
import { MODELED } from '../earth/modeled'
import { CARRIED } from '../story/carried'
import { CRAFT, STARTERS } from '../home/craft'
import { QUIET, TAKEN } from '../space/deep'
import { FORM } from '../home/form'
import { FOUND, SORTS } from '../earth/found'
import { KNOWN } from '../home/furniture'
import { HERE } from './here'
import { STANDS } from '../home/hub'
import { labRules } from '../lab/labwork'
import { LANDMARKS, stays } from '../earth/landmarks'
import { LAYOUT } from '../home/layout.schema'
import { LOOKS } from '../people/looks'
import { formsOf, NAMES, OWN } from '../earth/names'
import { KINDS, MODULES, SPOT } from '../space/outposts'
import { bodyIdOf, FIRST, HOMES, STARS } from '../lore/homes'
import { BODIES, body, SITES } from '../space/planets'
import { ALL_PRICED, countPriced, PRICED } from '../home/priced'
import { REGIONS } from '../earth/regions'
import { ROOFING } from '../earth/roofing'
import { FRONT } from '../earth/shops'
import { SIGHTS } from '../space/sights'
import { INCOMING, STATE, WANTED } from '../home/state.schema'
import { IDEA, WORKS } from '../universes/works'

function begun() {
  const all = Object.values(STARTERS).map((s) => countPriced(s.make().things))
  return Object.fromEntries(ALL_PRICED.map((id) => [id, Math.max(...all.map((c) => c[id] ?? 0))] as const).filter(([, n]) => n > 0))
}
export const world = () => ({
  /** The worlds that somebody calls home. They go around stars that come after all the others: see lore/homes.ts. */
  homes: [
    ...STARS.map((_, i) => body(`x${FIRST + i}`)).map((b) => ({ id: b.id, name: b.name, radius: b.radius, gravity: b.gravity, star: true })),
    ...HOMES.map((h) => { const b = body(bodyIdOf(h.id)!); return { id: b.id, name: b.name, radius: b.radius, gravity: b.gravity, kind: h.kind, green: b.world!.green } }),
  ],
  brands: { trades: TRADES, names: Object.fromEntries(Object.entries(BRANDS).map(([t, b]) => [t, b.name])), front: FRONT,
    ours: Object.fromEntries(Object.entries(CHAINS).map(([t, all]) => [t, all.map((b) => b.name)])), eats: EATS, homely: HOMELY, anchors: ANCHORS, fillers: FILLERS, shop: SHOP, amenity: AMENITY, tourism: TOURISM, leisure: LEISURE, local: LOCAL, found: FOUND, sorts: SORTS,
    chains: KNOWN_CHAINS.map(({ trade, no, is }) => ({ trade, no, is: is.source })), cuisine: CUISINE.map(([trade, is]) => ({ trade, is: is.source })),
    workshop: WORKSHOP.map(([trade, is]) => ({ trade, is: is.source })), pools: NAMES, own: Object.fromEntries(Object.entries(OWN).map(([t, o]) => [t, { hand: o.hand.map(([name]) => name), forms: formsOf(t as keyof typeof OWN) }])),
    regions: REGIONS.map(([look, boxes]) => ({ look, boxes })),
  },
  landmarks: LANDMARKS.map((l) => ({ ...l, stays: stays(l) || undefined })),
  /** What roofs are painted in, and what those look like from the air. */
  roofing: ROOFING,
  /** Around what is really there nothing is made up: x, y, z and how far, in light years. See deep.ts. */
  quiet: QUIET.map(([at, r]) => [...at, r]), taken: TAKEN.map(([at, r]) => [...at, r]),
  bodies: [...new Map([...BODIES, ...BEYOND].map((b) => [b.id, { id: b.id, name: b.name, radius: b.radius, gravity: b.gravity, star: !!b.star || undefined }])).values()],
  sites: SITES.map(({ id, on, name, lat, lon, left, town }) => ({ id, on, name, lat, lon, open: !left?.length && !town })),
  /** Universes that are still being built, each with a mailbox for ideas. */
  works: { places: WORKS.map((w) => w.id), idea: IDEA },
  modules: Object.entries(KINDS).map(([id, k]) => ({ id, name: k.name, cost: k.cost, ...FROM[id as keyof typeof FROM] })),
  sights: Object.fromEntries(Object.entries(SIGHTS).map(([id, s]) => [id, s.source])),
  furniture: KNOWN,
  carried: CARRIED,
  /** What costs money in a home: see priced.ts. */
  priced: Object.entries(PRICED).map(([id, p]) => ({ id, ...p })),
  /** The most there is of each in what one begins to build from in the game. That comes with it, and the rest of what is put in there doesn't. */
  begun: begun(),
  /** What the devices of the house do before anybody touches them, by the kind of device and by name. */
  devices: STANDS,
  /** What stands in everybody's lab to begin with, and what has to be so in it. */
  lab: labRules(),
})

/** A row of so many things, one after the other, and not one more. */
function exact(s: unknown): unknown {
  if (Array.isArray(s)) return s.map(exact)
  if (!s || typeof s !== 'object') return s
  const o = Object.fromEntries(Object.entries(s).map(([k, v]) => [k, exact(v)])) as Record<string, unknown>
  return Array.isArray(o.prefixItems) ? { ...o, minItems: o.prefixItems.length, items: o.items ?? false } : o
}
const SHAPES = { blueprint: BLUEPRINT, building: MODELED, capital: CAPITAL, craft: CRAFT, form: FORM, here: HERE, incoming: INCOMING, layout: LAYOUT, looks: LOOKS, modules: MODULES, spot: SPOT, state: STATE, wanted: WANTED }
export const schemas = () => Object.fromEntries(Object.entries(SHAPES).map(([name, of]) => [name, exact(z.toJSONSchema(of, { io: 'input' }))]))
