/**
 * Furnishing the house differently from how it is. A layout never touches the plan: it only lists which of the plan's furniture
 * was moved or taken away, and what was added. When a script corrects the house, every layout sits in the corrected house.
 */
import { STYLED } from './fittings'
import { fresh } from '../base/fresh'
import { parts } from './furniture'
import { isBed } from '../things/garden'
import { type Block, footprint, HOME, type House, inside, turned } from './house'
import { outlineOf, overlap } from './outlines'
import { type Floor, FLOORS, isWorktop, type Plan, type Point } from './plan'
import { type Around, dry, land as landIn, settled } from './settle'

/** Where something stands: x and z of its middle, y of its foot, all in feet, and its turn in degrees clockwise. */
export type Place = { layer: Floor; x: number; y: number; z: number; turn: number; /** Which of its looks it has, when not the first. */ look?: number; /** How big it is, where that isn't how big the plan has it. */ w?: number; d?: number; h?: number }
/** part: whether it belongs to the building or is only there today; nothing for what a layout added. */
export type Item = Place & { key: string; kind: string; w: number; d: number; h: number; part?: 'fixture' | 'today'; /** What it is called in the shop. */ name?: string; /** The outline of a worktop that isn't a plain rectangle, in parts of its width and depth from its middle. */ shape?: Point[]; /** Only for looking at it and bumping into it, and never saved: see settle.ts. */ as?: Around }
export type Layout = { moved: Record<string, Place>; removed: string[]; added: Item[] }

export { outlineOf, overlap }
export const EMPTY: Layout = { moved: {}, removed: [], added: [] }

/** What lies in the grass, and covers it. */
const COVERS = new Set(['path', 'porch', 'stoop', 'garden', 'border'])
/** Where no grass grows because of what was put there, with the edging of a path. */
export const mown = (items: readonly Item[]): Point[][] => items.filter((i) => COVERS.has(i.kind) && i.y < 0.4).map((i) => outlineOf(i.kind === 'path' ? { ...i, w: i.w + 0.72 } : i))

function shaped(outline: Point[]) {
  const [[x0, x1], [z0, z1]] = ([0, 1] as const).map((k) => [Math.min(...outline.map((p) => p[k])), Math.max(...outline.map((p) => p[k]))])
  const [x, z, w, d] = [(x0 + x1) / 2, (z0 + z1) / 2, x1 - x0, z1 - z0]
  const shape = outline.map(([u, v]): Point => [(u - x) / w, (v - z) / d])
  return { kind: 'worktop', x, z, w, d, ...(!(shape.length === 4 && shape.every((p) => p.every((n) => Math.abs(Math.abs(n) - 0.5) < 1e-6))) && { shape }) }
}
/** The furniture on the plan, its worktops with it. A key is the floor, the kind, and which one of that kind it is there. */
export const original = (plan: Plan): Item[] => FLOORS.flatMap((layer) => {
  const seen: Record<string, number> = {}
  // what was taken off the plan keeps its number, or the sofa in a layout would be another one
  const off = new Set(plan.floors[layer].gone?.map(([kind, which]) => `${kind} ${which}`))
  const next = (kind: string): number => { const n = (seen[kind] = (seen[kind] ?? 0) + 1); return off.has(`${kind} ${n}`) ? next(kind) : n }
  const style = plan.house.colors?.style
  return [...plan.floors[layer].solids.filter(isWorktop).map(([outline, y, high], n): Item => ({ key: `${layer}.worktop.${n + 1}`, layer, y, h: high - y, turn: 0, part: 'fixture', ...shaped(outline) })), ...plan.floors[layer].things.map(([kind, x, z, w, d, turn, y, h, part]) => ({ key: `${layer}.${kind}.${next(kind)}`, layer, kind, x, y, z, turn, w, d, h, part, ...(style && STYLED.has(kind) && { look: style }) }))]
})
const STOOD = new WeakMap<Plan, Item[]>()
/** The same, the way it stands there: to look at, and never to save. */
export const stood = (plan: Plan): Item[] => { let all = STOOD.get(plan); if (!all) STOOD.set(plan, (all = settled(original(plan), plan))); return all }
const SIZES = ['w', 'd', 'h'] as const
const place = (i: Item, plan: Item): Place => ({ layer: i.layer, x: i.x, y: i.y, z: i.z, turn: i.turn, ...(i.look !== undefined && { look: i.look }), ...Object.fromEntries(SIZES.filter((k) => i[k] !== plan[k]).map((k) => [k, i[k]])) })
const same = (a: Item, b: Item) => SIZES.every((k) => a[k] === b[k]) && a.layer === b.layer && Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z) < 0.01 && (a.turn - b.turn) % 360 === 0 && (a.look ?? 0) === (b.look ?? 0)

/** Back to where the plan has it. */
export function restore(l: Layout, key: string): Layout {
  const { [key]: _, ...moved } = l.moved
  return { ...l, moved, removed: l.removed.filter((k) => k !== key) }
}
export const changes = (l: Layout) => Object.keys(l.moved).length + l.removed.length + l.added.length

/** The parts of something that are in the way, as the walk bumps into them. */
export const blocks = (i: Item): Block[] => i.kind === 'worktop' ? [{ layer: i.layer, kind: 'counter', outline: outlineOf(i), low: i.y, high: i.y + i.h }] : parts(i.kind, i.w, i.h, i.d, i.look, undefined, i.as).filter((p) => p.stop).map((p) => ({ layer: i.layer, kind: 'thing', outline: footprint(p).map((q) => turned(i.x, i.z, i.turn, q)), low: i.y + p.y[0], high: i.y + p.y[1] }))

/** Flat on the floor, or light enough to go anywhere. */
const LOW = 0.15
const SLACK = 0.12 // things stand against walls, and the plan is drawn by hand

// ---------- the catalogue ----------
export type Model = { kind: string; name: string; group: string; size: [w: number, d: number, h: number]; /** Above the floor, for what hangs on a wall. */ up?: number; /** One's own, by its own name. */ own?: boolean }
const model = (group: string) => (kind: string, name: string, w: number, d: number, h: number, up?: number): Model => ({ group, kind, name, size: [w, d, h], up })
const [seat, sleep, table, store, kitchen, bath, play, build, garden, out, fun, too] = ['Seating', 'Beds', 'Tables', 'Storage', 'Kitchen and laundry', 'Bathroom', 'Living', 'Walls', 'Garden', 'Backyard', 'Fun', 'Far too much'].map(model)
export const CATALOGUE: Model[] = [
  seat('sofa', 'Sofa', 7, 3, 2.8), seat('sofa', 'Loveseat', 5, 3, 2.8), seat('sofa', 'Armchair', 3, 3, 2.8), seat('greenchair', 'Desk chair', 2.3, 2.3, 4.4), seat('redchair', 'Side chair', 1.9, 2, 3), seat('tufted', 'Tufted ottoman', 2.9, 2, 1.5), seat('chair', 'Chair', 1.5, 1.6, 3), seat('windowseat', 'Window seat', 4.4, 1.9, 1.7), seat('pouf', 'Pouf', 1.7, 1.7, 1.2), seat('bistro', 'Iron chair', 1.5, 1.6, 3.3), seat('stool', 'Bar stool', 1.4, 1.4, 3.2), seat('gamer', 'Gaming chair', 2.3, 2.3, 4.4), seat('ottoman', 'Ottoman', 2.5, 2, 1.4), seat('bench', 'Bench', 4, 1.3, 1.5),
  sleep('bed', 'King bed', 6.4, 6.8, 4), sleep('bed', 'Queen bed', 5.1, 6.8, 4), sleep('bed', 'Twin bed', 3.3, 6.4, 3.5),
  table('table', 'Dining table', 6, 3.3, 2.5), table('longtable', 'Long dark table', 7.6, 3.6, 2.5), table('table', 'Coffee table', 4, 2, 1.4), table('table', 'Side table', 1.6, 1.6, 2), table('sidetable', 'Round side table', 1.7, 1.7, 1.9), table('console', 'Hall table', 3.2, 1.1, 2.6), table('clover', 'Carved table', 2.3, 2.3, 1.5), table('desk', 'Desk', 5, 2.5, 2.45), table('darkdesk', 'Walnut desk', 6.2, 2.2, 2.5), table('desktop', 'Desk top, for on drawers', 6, 2.4, 0.13, 2.37), table('standdesk', 'Standing desk', 6.2, 2.2, 2.5),
  store('locker', 'Storage locker', 3, 1.5, 6.2), store('locker', 'Storage locker, for on a wall', 1.8, 0.8, 2.8, 3.4), store('shelves', 'Bookcase', 3, 1, 6), store('whitecase', 'White bookcase', 2.5, 1.15, 6), store('sideboard', 'Sideboard', 3.3, 1.4, 3.2), store('hallstand', 'Bench with hooks', 4.6, 1.5, 6.4), store('coatrack', 'Coat rack', 1.85, 1.05, 6), store('linen', 'Linen shelves', 2.8, 1.15, 6.8), store('labbins', 'Shelves of labeled bins', 3.7, 1.2, 4.9), store('labsafe', 'Low bins and a safe', 2.2, 1.2, 4.4), store('suitcase', 'Suitcase', 1.5, 0.85, 2.4), store('bookcase', 'Stepped bookcase', 2.4, 1.2, 6.3), store('zigcab', 'Zigzag cabinet', 2.6, 1.3, 2.3), store('cornershelf', 'Corner shelves', 1.2, 0.45, 4, 3), store('toteshelf', 'Shelves with totes', 3.3, 1.6, 6), store('toolchest', 'Tool chest', 4.3, 2, 5.4), store('binrack', 'Stacked bins', 2.4, 1.7, 5.4), store('garagecab', 'Garage cabinet', 6, 2, 3), store('garagedesk', 'Workshop desk', 5.5, 2.1, 2.9), store('plankshelf', 'Boards on brackets', 8, 1.1, 2, 6.2), store('toolrack', 'Tool rack', 2, 0.7, 2.4, 4), store('shedbase', 'Old oak cabinets', 4.8, 2, 3), store('shedtop', 'Open oak cabinets', 4.8, 1, 2.35, 4.6), store('wirerack', 'Wire shelves', 2.9, 1.35, 4.5), store('yardtools', 'Garden tools', 3.3, 0.5, 6.2), store('mower', 'Mower', 1.7, 3, 3.2), store('wagon', 'Wagon', 1.4, 3, 2), store('steelbin', 'Steel bin', 0.9, 1.1, 2.2), store('drawers', 'Drawers', 1.2, 1.9, 2.3), store('drawers5', 'Five drawers', 1.2, 1.9, 2.37), store('dresser', 'Dresser', 5, 1.6, 2.8), store('nightstand', 'Night stand', 1.5, 1.4, 2), store('builtin', 'Tall cabinets', 4.2, 2, 7.7),
  kitchen('fridge', 'Fridge', 3, 2.6, 5.9), kitchen('range', 'Range', 2.5, 2.2, 3), kitchen('dishwasher', 'Dishwasher', 2, 2, 2.9), kitchen('sink', 'Kitchen sink', 3, 2.1, 3), kitchen('laundrysink', 'Laundry sink', 2.2, 2.1, 3), kitchen('worktop', 'Kitchen counter', 6, 2.1, 3), kitchen('cabinet', 'Base cabinet', 3, 2.1, 3), kitchen('pantry', 'Pantry cabinet', 2.5, 2.1, 7.6), kitchen('uppers', 'Wall cabinets', 3, 1.05, 2.4, 4.5), kitchen('uppers', 'Wall cabinet, narrow', 1.5, 1.05, 2.4, 4.5), kitchen('uppercorner', 'Corner cabinet', 2.1, 2.1, 3.1, 4.5), kitchen('nook', 'End shelves', 1.05, 1.05, 3.1, 4.5), kitchen('valance', 'Window surround', 5.2, 1.05, 3.2, 4.5), kitchen('hood', 'Microwave and hood', 2.5, 1.3, 1.5, 4.6), kitchen('coffeemaker', 'Coffee machine', 0.7, 0.9, 1.15, 3), kitchen('washer', 'Washer', 2.3, 2.3, 3.6), kitchen('dryer', 'Dryer', 2.3, 2.3, 3.6),
  bath('toilet', 'Toilet', 1.5, 2.3, 2.5), bath('vanity', 'Bathroom vanity', 3, 1.8, 2.8), bath('tub', 'Bathtub', 5, 2.6, 1.6), bath('showercurtain', 'Shower curtain', 2.9, 0.2, 6.35, 0.35), bath('wallmirror', 'Mirror', 3.6, 0.06, 2.6, 3.4), bath('towelshelf', 'Bathroom shelf', 1.3, 0.55, 0.8, 4.2), bath('bathmat', 'Bath mat', 4, 2.1, 0.06),
  play('smartclock', 'Smart clock', 0.5, 0.35, 0.34, 2), play('router', 'Router', 0.9, 0.6, 0.2, 2.5), play('piano', 'Piano', 4.8, 2.1, 4.1), play('grandclock', 'Grandfather clock', 1.8, 1.1, 7.2), play('drapes', 'Curtains', 5.7, 0.46, 7.35, 0.08), play('gallery', 'Family pictures', 4.4, 0.1, 2.7, 4.2), play('worldsart', 'Chart of worlds', 4.2, 0.12, 2.4, 4.3), play('moonart', 'Picture of a moon', 3.2, 0.12, 2.6, 4.7), play('orrery', 'Orrery', 2, 1.3, 1.6), play('screen', 'TV on the wall', 3.9, 0.3, 2.25, 3.6), play('screen', 'Large TV, for on the wall', 5.6, 0.3, 3.2, 3.2), play('television', 'TV on a stand', 3.6, 0.65, 2.5), play('television', 'Large TV, for on a cabinet', 4.6, 0.8, 2.9, 1.7), play('tvstand', 'TV cabinet', 5, 1.5, 1.7), play('heroshelf', 'Collector shelves', 1.4, 0.75, 4.2, 3.7), play('greatsword', 'Key on a plaque', 1.35, 0.4, 4.6, 3.1), play('padposter', 'Poster of controllers', 2, 0.06, 3, 3.75), play('heroposter', 'Travel poster', 2.2, 0.06, 3.3, 3.6), play('sofatable', 'Sofa table', 7, 0.65, 2.6), play('watercolor', 'Watercolor in a frame', 0.9, 0.08, 1.4, 5.2), play('stickvac', 'Stick vacuum', 0.8, 0.7, 3.6), play('cattower', 'Cat castle', 4, 1.5, 6.1), play('nightposter', 'Night sky', 1.55, 0.08, 2.2, 4.3), play('buspicture', 'Bus under the stars', 2.05, 0.08, 1.45, 4.75), play('robodock', 'Vacuum dock', 1.12, 1.6, 1.7), play('robovac', 'Robot vacuum', 1.1, 1.1, 0.3), play('whiteboard', 'Whiteboard', 3.6, 0.15, 3.3, 3.3), play('windowac', 'Window air conditioner', 2.2, 1, 1.5, 3.6), play('foam', 'Sound panels', 6.6, 0.3, 4.3, 3.3), play('shutters', 'Shutters', 6, 0.2, 4.7, 2.2), play('curtain', 'Window curtain', 0.8, 0.45, 7.5, 0.1), play('records', 'Record player', 1.9, 1.5, 4.6), play('speaker', 'Speaker on a stand', 0.8, 0.8, 3.6), play('roundmirror', 'Round mirror', 2.7, 0.12, 2.7, 4.2), play('bigrug', 'Rug with waves', 11.7, 8.9, 0.05), play('patchrug', 'Patchwork runner', 2.2, 8, 0.05), play('flowerrug', 'Red rug with flowers', 6, 9, 0.05), play('computer', 'Computer tower', 0.7, 1.4, 1.4), play('bridge', 'Smart home hub', 0.3, 0.35, 0.1), play('ap', 'Access point', 0.5, 0.4, 0.6, 5.5), play('switch', 'Network switch', 1.45, 0.7, 0.14), play('server', 'Server', 1.45, 1.8, 0.14), play('ups', 'Battery backup', 0.6, 1.4, 0.75), play('hextiles', 'Felt hexagons', 5.2, 0.08, 4.2, 3.4), play('monitor', 'Monitor', 2.7, 0.3, 1.6, 2.5), play('monitor', 'Monitor on a foot', 2.3, 0.7, 1.8, 2.45), play('monitor', 'Wide monitor on a foot', 3, 0.7, 1.8, 2.45), play('tablelamp', 'Table lamp', 0.9, 0.9, 1.5, 2), play('laptop', 'Laptop', 0.95, 0.9, 0.6, 2.5), play('keyboard', 'Keyboard', 1.5, 0.55, 0.1, 2.5), play('deskmat', 'Mat for a whole desk', 6, 1.9, 0.02, 2.5), play('mouse', 'Mouse', 0.8, 0.7, 0.13, 2.5), play('monitorarm', 'Arm for two screens', 2.4, 0.6, 1.45, 2.5), play('pcshelf', 'Shelf for a computer', 0.85, 1.4, 1.67, 0.85), play('plant', 'Plant', 1.6, 1.6, 4), play('lamp', 'Floor lamp', 1.4, 1.4, 5), play('rug', 'Rug', 8, 5, 0.05), play('fireplace', 'Fireplace', 5, 1.5, 4.5), play('cattree', 'Cat tree', 2, 2, 5.5),
  build('partition', 'Wall', 8, 0.4, 8), build('partition', 'Half wall', 5, 0.4, 3.5), build('counter', 'Island', 5, 2.6, 3),
  garden('garden', 'Raised bed, 4 × 4', 4, 4, 1), garden('garden', 'Raised bed, 4 × 8', 8, 4, 1), garden('garden', 'Raised bed, 3 × 6', 6, 3, 1), garden('garden', 'Raised bed, 2 × 8', 8, 2, 1.5), garden('bench', 'Garden bench', 4.5, 1.6, 1.5), garden('table', 'Picnic table', 6, 2.8, 2.4), garden('plant', 'Potted tree', 2.4, 2.4, 6),
  out('grill', 'Pellet grill', 4.4, 2.4, 3.9), out('firepit', 'Fire pit', 3.4, 3.4, 1.3), out('hottub', 'Hot tub', 6, 6, 2.9), out('sauna', 'Sauna barrel', 6.4, 7.4, 6.9), out('outdoorkitchen', 'Outdoor kitchen', 8.5, 2.6, 4.3), out('patioheater', 'Patio heater', 2.8, 2.8, 7.4), out('patiotable', 'Patio table', 4, 4, 2.4), out('deckchair', 'Deck chair', 2.4, 3, 3.1), out('swing', 'Porch swing', 4.6, 2, 7), out('hammock', 'Hammock', 10, 4, 4.2), out('pergola', 'Pergola', 11, 10, 8.6), out('trampoline', 'Trampoline', 10, 10, 2.9), out('hoop', 'Basketball hoop', 4.2, 4.4, 10), out('swingset', 'Swing set', 9, 5.5, 7),
  fun('pool', 'Pool table', 8.6, 4.9, 2.7), fun('arcade', 'Arcade cabinet', 2.5, 3, 5.9), fun('jukebox', 'Jukebox', 2.9, 1.8, 5.1), fun('projector', 'Projector and screen', 8, 2, 6.4), fun('popcorn', 'Popcorn cart', 2.6, 1.9, 5.7), fun('aquarium', 'Aquarium', 5, 1.8, 4.6), fun('telescope', 'Telescope', 2.8, 4.2, 5.6), fun('serverrack', 'Server rack', 2.2, 2.8, 6.4), fun('wallpc', 'PC on the wall', 3.4, 0.7, 2.4, 3.2), fun('winerack', 'Wine rack', 1.2, 0.8, 3.2, 3), fun('glasscase', 'Glass cabinet', 3, 1.2, 6),
  too('cannon', 'Confetti cannon', 3, 5.4, 3.8), too('fountain', 'Fountain with a fish on it', 7, 7, 8), too('gardenmoon', 'Moon for the garden', 4.4, 4.4, 6), too('statue', 'Golden statue of you', 3.2, 3.2, 9),
]
const MORE: Record<string, string> = {
  labgate: 'Gate', labbench: 'Workbench', labdrawers: 'Wall of drawers', labfinds: 'Shelves of finds', labmachine: 'Big machine', labtubes: 'Tubes and taps', labjar: 'Shelf with a lamp', labtank: 'Tank', labscreens: 'Screens', labkettle: 'Kettle corner', labboard: 'Blackboard on wheels', labdesk: 'Desk with a hatch on it', labplant: 'Something in a pot', labcrates: 'Crates',
  moonart: 'Picture of a moon', worldsart: 'Chart of worlds', fernart: 'Pressed fern', cityart: 'Picture of a city', gigart: 'Concert poster', shipart: 'Picture of a ship', beetleart: 'Beetles in a frame', kidsart: 'Drawings', gallery: 'Family pictures', wainscot: 'Paneling', papered: 'Wallpaper', tiled: 'Tiles', crown: 'Crown molding', drapes: 'Curtains', cafe: 'Short curtain', lino: 'Kitchen floor', colonnade: 'Bookcase with a post',
  armchair: 'Armchair', hallstand: 'Bench with hooks', console: 'Hall table', sidetable: 'Side table', windowseat: 'Window seat', fruitbowl: 'Fruit bowl', breadboard: 'Cutting boards', plateshelf: 'Shelves with plates', bookstack: 'Stack of books', toybox: 'Toy box', grandclock: 'Grandfather clock', bunting: 'Paper flags', staircase: 'Stairs', sidings: 'Shutters', windowbox: 'Window box', cornerboard: 'Corner board', band: 'Trim', stack: 'Chimney', housenumber: 'House number', postbox: 'Mailbox', border: 'Flower bed', swing: 'Porch swing', deckchair: 'Deck chair', tub_plant: 'Potted plant', patiotable: 'Patio table', uppercorner: 'Corner cabinet', beadwall: 'Beaded boards', wallcabs: 'Cabinets in the wall', wallfoot: 'Air grille', wifisign: 'Sign', bottleopener: 'Bottle opener', winerack: 'Wine rack', fernshelf: 'Shelf with a fern', birdshelf: 'Shelf with a bird', romanshade: 'Shade', blinds: 'Wooden blind', hangplant: 'Hanging plant', catsign: 'Sign', orchid: 'Orchid', bouquet: 'Flowers', tabby: 'Cat', heroshelf2: 'Collector shelves', knitpillow: 'Knitted pillow', darkwall: 'Painted wall', copperwall: 'Copper wall', riser: 'Desk riser', keyshelf: 'Key shelf', calendar: 'Calendar', hats: 'Hats', cattree: 'Cat tree', sink: 'Sink', faucet: 'Faucet', glasscase: 'Glass cabinet', valance: 'Window board', nook: 'Open shelves', barshelf: 'Bar shelf', shower: 'Shower head', monitor: 'Monitor', television: 'TV on a stand', shutters: 'Shutters', bookcase: 'Stepped bookcase', worktable: 'Work table', drawers: 'Drawers', gamer: 'Gaming chair', foam: 'Sound panels', wallpc: 'PC on the wall', car: 'Car', perennial: 'Perennial', detour: 'Detour', fuse: 'Short Fuse', sunday: 'Slow Sunday', racks: 'Server racks', table: 'Table', bed: 'Bed', screen: 'TV', lamp: 'Lamp', uppers: 'Wall cabinets', builtin: 'Tall cabinets' }
export const nameOf = (kind: string) => isBed(kind) ? 'Raised bed' : MORE[kind] ?? CATALOGUE.find((m) => m.kind === kind)?.name ?? kind[0].toUpperCase() + kind.slice(1)

/** Made to have other things in them. */
export const HOLDS = ['racks', 'serverrack', 'pcshelf']
/** One stands under it, so it is only in the way of another one, and of what is taller than its beams. */
const above = (a: Item, b: Item) => a.kind === 'shedroof' || (HOLDS.includes(a.kind) && !HOLDS.includes(b.kind) && b.w * b.d < a.w * a.d) || a.kind === 'pergola' && b.kind !== 'pergola' && b.y + b.h < a.y + a.h * 0.88
/** What a worktop goes on over: its cupboards leave room for it. */
const UNDER = new Set(['sink', 'faucet', 'range', 'dishwasher', 'washer', 'dryer', 'cabinet', 'fridge'])
/** A sink belongs in a worktop, and so do some others. */
const basin = (a: Item, b: Item) => (a.kind === 'sink' && ['cabinet', 'counter', 'island', 'worktop'].includes(b.kind) && b.w > a.w - 0.01) || (b.kind === 'worktop' && UNDER.has(a.kind))

// ---------- in one house ----------
/** What there is to know of a house for whoever moves furniture around in it. */
export function rulesOf({ plan, zone, HOUSE, BLOCKS, LEVEL }: House) {
  const ORIGINAL = original(plan)
  const PLAN = new Map(ORIGINAL.map((i) => [i.key, i]))
  const FIXED = BLOCKS.filter((b) => !b.movable && ['wall', 'counter', 'rail', 'post', 'column', 'chimney', 'tread'].includes(b.kind))
  /** The height of the floor there: rooms on one storey can be on different levels, and there is a yard around them. */
  function floorAt(layer: Floor, x: number, z: number): number | undefined {
    const room = zone(layer, x, z)
    if (room) return room.y
    if (layer !== 'main') return undefined
    return HOUSE.outside.find(([o]) => inside(o, x, z))?.[1] ?? 0
  }
  return {
    ORIGINAL,
    floorAt,
    fromPlan: (key: string) => PLAN.has(key),
    /** Everything that stands in the house with this layout. */
    furnish(l: Layout): Item[] {
      const gone = new Set(l.removed)
      return [...ORIGINAL.filter((i) => !gone.has(i.key)).map((i) => (l.moved[i.key] ? { ...i, ...l.moved[i.key] } : i)), ...l.added]
    },
    /** Puts something from the plan elsewhere, or adds or changes something of one's own. */
    put(l: Layout, item: Item): Layout {
      const plan = PLAN.get(item.key)
      if (!plan) return { ...l, added: l.added.some((a) => a.key === item.key) ? l.added.map((a) => (a.key === item.key ? item : a)) : [...l.added, item] }
      const { [item.key]: _, ...moved } = l.moved
      return { ...l, removed: l.removed.filter((k) => k !== item.key), moved: same(plan, item) ? moved : { ...moved, [item.key]: place(item, plan) } }
    },
    remove(l: Layout, key: string): Layout {
      if (!PLAN.has(key)) return { ...l, added: l.added.filter((a) => a.key !== key) }
      const { [key]: _, ...moved } = l.moved
      return { ...l, moved, removed: [...l.removed.filter((k) => k !== key), key] }
    },
    /** Moves something along the floor; what hung or stood above it keeps its height, up or down the half levels. */
    slide(i: Item, x: number, z: number): Item {
      const [from, to] = [floorAt(i.layer, i.x, i.z), floorAt(i.layer, x, z)]
      return to === undefined ? i : { ...i, x, z, y: to + (i.y - (from ?? i.y)) }
    },
    /** What is wrong with where something stands, in a few words, or null. */
    problem(item: Item, all: Item[]): string | null {
      if (floorAt(item.layer, item.x, item.z) === undefined) return 'Outside the house'
      if (item.h < LOW) return null
      const useless = dry(item, all, plan)
      if (useless) return useless
      const mine = outlineOf(item, SLACK)
      const [low, high] = [item.y + LOW, item.y + item.h - LOW]
      const wall = FIXED.find((b) => b.layer === item.layer && b.low < high && b.high > low && overlap(mine, b.outline))
      if (wall) return wall.kind === 'wall' ? 'Stands in a wall' : wall.kind === 'counter' && item.kind === 'sink' ? null : wall.kind === 'counter' ? 'Stands in the counter' : 'Something is in the way'
      const other = all.find((o) => o.key !== item.key && !basin(item, o) && !basin(o, item) && !above(item, o) && !above(o, item) && o.layer === item.layer && o.h >= LOW && o.y + LOW < high && o.y + o.h - LOW > low && overlap(mine, outlineOf(o, SLACK)))
      return other ? `Overlaps the ${other.name ?? nameOf(other.kind).toLowerCase()}` : null
    },
    /** Where it goes if it is let go of here: a sink into a worktop or against a wall, a screen onto what is under it. */
    land: <I extends Item>(item: I, all: readonly Item[]): I => landIn(item, all, plan),
    /** Something new from the catalogue, standing somewhere. */
    create({ kind, name, own, size: [w, d, h], up = 0 }: Model, layer: Floor, x: number, z: number, turn = 0): Item {
      return { key: `new.${fresh()}`, kind, layer, x, z, y: (floorAt(layer, x, z) ?? (layer === 'base' ? LEVEL.basement : LEVEL.primary) ?? 0) + up, turn, w, d, h, ...(own && { name }) }
    },
  }
}
export type Rules = ReturnType<typeof rulesOf>
/** Those of one's own home, which most of the game is about. */
export const OWN = rulesOf(HOME)
export const { ORIGINAL, floorAt, fromPlan, furnish, put, remove, slide, problem, create, land } = OWN
export const LIMITS: Record<'w' | 'd' | 'h', [number, number]> = { w: [0.5, 24], d: [0.2, 24], h: [0.05, 10] }
