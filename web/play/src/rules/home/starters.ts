/** The homes that whoever brings none can choose from, as they were built. `make content` writes them to content/homes/starters. */
import { addHole, addRoom, compile, type Craft, empty, type Hole, LEVELS, type Placed, type Room, STAIR, TALL } from './craft'
import { bare } from './bare'
import { turned } from './house'
import type { Floor, Plan, Point } from './plan'

type Spot = [hole: Hole, x: number, z: number]
type Size = [w: number, d: number, h: number]
const SIZE = {
  king: [6.4, 6.8, 4], queen: [5.1, 6.8, 4], twin: [3.3, 6.4, 3.5], sofa: [7, 3, 2.8], coffee: [4, 2, 1.4], dining: [6, 3.3, 2.5], chair: [1.5, 1.6, 3], greenchair: [2.3, 2.3, 4.4], desk: [5, 2.5, 2.45],
  fridge: [3, 2.6, 5.9], range: [2.5, 2.2, 3], dishwasher: [2, 2, 2.9], sink: [2.4, 1.9, 3.1], washer: [2.3, 2.3, 3.6], dryer: [2.3, 2.3, 3.6], toilet: [1.5, 2.3, 2.5], vanity: [3, 1.8, 2.8], tub: [5, 2.6, 1.6],
  shedbase: [5, 2, 3], toolrack: [3.4, 0.8, 3], toteshelf: [3.3, 1.6, 6], mower: [1.7, 3, 3.2], television: [4.6, 0.8, 2.9], tvstand: [5, 1.5, 1.7], bookcase: [2.4, 1.2, 6.3], dresser: [5, 1.6, 2.8], garagedesk: [5.5, 2.1, 2.9], toolchest: [4.3, 2, 5.4], lamp: [1.4, 1.4, 5], plant: [1.6, 1.6, 4], rug: [8, 5, 0.05], coatrack: [1.85, 1.05, 6],
  nightstand: [1.5, 1.4, 2], tablelamp: [0.9, 0.9, 1.5], smartclock: [0.5, 0.35, 0.34], small: [3, 3, 2.5], low: [3.6, 1.5, 1.4], hood: [2.5, 1.3, 3.1], coffeemaker: [0.7, 0.9, 1.15], steelbin: [0.9, 1.1, 2.2], linen: [2.8, 1.15, 6.8], bathmat: [4, 2.1, 0.06],
  monitor: [2.3, 0.7, 1.8], wide: [3, 0.7, 1.8], half: [2, 0.7, 1.75], keyboard: [1.5, 0.55, 0.1], mouse: [0.8, 0.7, 0.13],
} satisfies Record<string, Size>
const KIND: Partial<Record<keyof typeof SIZE, string>> = { king: 'bed', queen: 'bed', twin: 'bed', coffee: 'table', dining: 'table', small: 'table', low: 'table', wide: 'monitor', half: 'monitor' }
const BUILT_IN = ['sink', 'dishwasher', 'range', 'washer', 'dryer', 'toilet', 'vanity', 'tub']
const at = (floor: Floor) => (what: keyof typeof SIZE, x: number, z: number, turn = 0, on = 0): Placed => {
  const [w, d, h] = SIZE[what]
  return { floor, kind: KIND[what] ?? what, x, z, w, d, h, turn, up: LEVELS[floor] + on, ...(BUILT_IN.includes(what) && { fixed: true }) }
}
const [main, up] = [at('main'), at('up')]
/** What hangs over a counter, and how high. */
const OVER = 4.5
type Put = ReturnType<typeof at>
/** A television on its cabinet, whose back is to a wall. */
const watch = (x: number, z: number, turn: number) => [main('tvstand', x, z, turn), main('television', x, z, turn, SIZE.tvstand[2])]
/** A night stand with a lamp on it, and on one side of the bed the clock that everybody hits in the morning. */
const bedside = (put: Put, x: number, z: number, turn = 0, clock = false) => {
  const on = (what: 'tablelamp' | 'smartclock', u: number, v: number) => put(what, ...(turned(x, z, turn, [u, v]).map((n) => Math.round(n * 1000) / 1000) as Point), turn, SIZE.nightstand[2])
  return [put('nightstand', x, z, turn), on('tablelamp', clock ? -0.28 : 0, clock ? -0.1 : 0), ...(clock ? [on('smartclock', 0.45, 0.35)] : [])]
}
/** A table with a chair on either side of each half. */
const table = (x: number, z: number) => [main('dining', x, z), ...[-1.4, 1.4].flatMap((u) => [main('chair', x + u, z - 2.3), main('chair', x + u, z + 2.3, 180)])]
const rooms = (c: Craft, all: Room[]) => all.reduce(addRoom, c)
const holes = (c: Craft, floor: Floor, all: Spot[]) => all.reduce((now, [kind, x, z]) => {
  const next = addHole(now, kind, floor, x, z)
  if (!next) throw new Error(`${c.name}: no room for a ${kind} at ${x}, ${z}`)
  return next
}, c)

type Device = Plan['floors']['main']['devices'][number]
const lamp = (id: string, room: string, x: number, z: number, floor: Floor = 'main'): Device => ({ id: `light.${id}`, kind: 'light', name: `${room} light`, room, at: [x, z], y: LEVELS[floor] + 8.4, turn: 0, size: [1.2, 0.5, 1.2] })
const flip = (id: string, room: string, x: number, z: number, turn: number, floor: Floor = 'main'): Device => ({ id: `wall.${id}`, kind: 'wallswitch', name: 'Light switch', room, at: [x, z], y: LEVELS[floor] + 3.8, turn, works: [`light.${id}`] })
const porch = (x: number, z: number): Device => ({ id: 'light.front-door', kind: 'light', name: 'Front door light', room: 'Outdoors', at: [x, z], y: 7, turn: 180, size: [0.6, 1, 0.6] })
/** Somewhere to work: a desk, a chair that faces it, a keyboard, a mouse, and one screen, one wide one or a pair, with the computer and the router. */
function office(room: string, floor: Floor, x: number, z: number, turn: number, screens: 'monitor' | 'wide' | 'half'): { things: Placed[]; devices: Device[] } {
  const put = at(floor)
  const top = SIZE.desk[2]
  const on = (what: keyof typeof SIZE, u: number, v: number, more = 0, up = top) => { const [a, b] = turned(x, z, turn, [u, v]); return put(what, a, b, turn + more, up) }
  const spot = (u: number, v: number) => turned(x, z, turn, [u, v]).map((n) => Math.round(n * 100) / 100) as Point
  const pair = screens === 'half'
  return {
    things: [
      put('desk', x, z, turn), on('greenchair', 0, 2.4, 180, 0), ...(pair ? [on('half', -1.02, -0.4, -9), on('half', 1.02, -0.4, 9)] : [on(screens, 0, -0.45)]), on('keyboard', 0, 0.55), on('mouse', 1.25, 0.55),
    ],
    devices: [
      { id: 'router.1', kind: 'router', name: 'Router', room, at: pair ? spot(-1.8, 0.7) : spot(2, -0.7), y: LEVELS[floor] + top, turn, size: [0.9, 0.2, 0.6] },
      // next to one screen there is room for it, and under two there is not
      { id: 'computer.1', kind: 'computer', name: 'Desktop computer', room, at: pair ? spot(-1.9, -0.3) : spot(-2.05, -0.2), y: LEVELS[floor] + (pair ? 0 : top), turn, size: [0.7, 1.4, 1.4] },
    ],
  }
}
const heat = (room: string, x: number, z: number, turn: number): Device => ({ id: 'thermostat.1', kind: 'thermostat', name: 'Thermostat', room, at: [x, z], y: 5.5, turn })


// ---------- how a room is dressed ----------
const HALF = 0.292 // of a wall
/** Something against a wall. turn: which way it faces, as furniture does. line: where that wall is, u: how far along it, on: how high above the floor. */
const wall = (floor: Floor, turn: number, line: number) => (kind: string, u: number, on: number, [w, d, h]: Size): Placed => {
  const off = line + (turn === 0 || turn === 270 ? 1 : -1) * (HALF + d / 2 + 0.01)
  const [x, z] = turn % 180 ? [off, u] : [u, off]
  return { floor, kind, x: Math.round(x * 1000) / 1000, z: Math.round(z * 1000) / 1000, w, d, h, turn, up: LEVELS[floor] + on }
}
/** Boards, paper, tiles or molding along a stretch of a wall. */
const strip = (floor: Floor, turn: number, line: number, from: number, to: number, kind: 'wainscot' | 'papered' | 'tiled' | 'crown', high = { wainscot: 3.2, papered: 8.6, tiled: 1.5, crown: 0.4 }[kind], on = { wainscot: 0, papered: 0, tiled: 3, crown: 8.6 }[kind]) => wall(floor, turn, line)(kind, (from + to) / 2, on, [to - from, { wainscot: 0.12, papered: 0.05, tiled: 0.07, crown: 0.34 }[kind], high])
/** Molding around a room, along its walls. */
const crowned = (floor: Floor, x0: number, z0: number, x1: number, z1: number) => [strip(floor, 0, z0, x0 + HALF, x1 - HALF, 'crown'), strip(floor, 180, z1, x0 + HALF, x1 - HALF, 'crown'), strip(floor, 270, x0, z0 + HALF, z1 - HALF, 'crown'), strip(floor, 90, x1, z0 + HALF, z1 - HALF, 'crown')]
/** Curtains at a window so many feet wide, from above it to the floor. */
const curtains = (floor: Floor, turn: number, line: number, u: number, wide: number, past = 0.85) => wall(floor, turn, line)('drapes', u, 0.08, [wide + 2 * past, 0.46, 7.35])
/** Something anywhere on a floor, of any size. on: above it. */
const put = (floor: Floor) => (kind: string, x: number, z: number, [w, d, h]: Size, turn = 0, on = 0): Placed => ({ floor, kind, x, z, w, d, h, turn, up: LEVELS[floor] + on })
/** Something outside, on the ground or above it. */
const out = (kind: string, x: number, z: number, [w, d, h]: Size, turn = 0, up = 0): Placed => ({ floor: 'main', kind, x, z, w, d, h, turn, up })
/** The drawing around a flight of stairs. */
const flight = ({ x, z, up }: Craft['stairs'][number]): Placed => ({ floor: 'main', kind: 'staircase', x: x + STAIR.long / 2, z: z + STAIR.wide / 2, w: STAIR.long, d: STAIR.wide, h: LEVELS.up - LEVELS.main, turn: up === 'E' ? 0 : 180, up: LEVELS.main, fixed: true })
/** A lamp that is part of the house, by its kind. y: where its top is, for what hangs from a ceiling. */
const LAMPS = { dome: [1.7, 0.6, 1.7], bowl: [1.5, 2.9, 1.5], chandelier: [3, 3, 3], fan: [4.6, 1.7, 4.6], vanitybar: [2.6, 0.7, 0.5], sconce: [0.7, 1.2, 0.7], loops: [3, 2.4, 3], wire: [2, 2.6, 2] } as const
const hung = (kind: keyof typeof LAMPS, id: string, room: string, x: number, z: number, floor: Floor = 'main', turn = 0, on?: number): Device => { const [w, h, d] = LAMPS[kind]; return { id: `light.${id}`, kind, name: `${room} light`, room, at: [x, z], y: LEVELS[floor] + (on ?? TALL - h), turn, size: [w, h, d] } }
/** A fan with a lamp under it. What a hub switches is its bulb. */
const fan = (id: string, room: string, x: number, z: number, floor: Floor = 'main'): Device[] => { const all = hung('fan', id, room, x, z, floor); return [all, { id: `bulb.${id}`, kind: 'bulb', name: `${room} bulb`, room, at: [x, z], y: all.y + 0.2, turn: 0, group: all.id }] }
/** A hole of another height than its kind has. */
const raised = (c: Craft, floor: Floor, x: number, z: number, sill: number, head: number): Craft => ({ ...c, openings: c.openings.map((o) => (o.floor === floor && Math.abs((o.along === 'x' ? z : x) - o.line) < 0.05 && Math.abs((o.along === 'x' ? x : z) - (o.from + o.to) / 2) < 0.6 ? { ...o, sill, head } : o)) })

/** The house everybody ends up at: five people, one bathroom, and a door that is never locked. */
function family(): [Craft, Record<'main' | 'up', Device[]>] {
  const desk = office('Study', 'main', 18.3, 10.2, 90, 'half')
  const stair: Craft['stairs'][number] = { x: -6, z: 4, up: 'E' }
  let c: Craft = { ...empty('Family house'), colors: { wall: '#9cc7d6', roof: '#4f6478', trim: '#fffaf0', door: '#ef6f4e', style: 1 }, stairs: [stair] }
  c = rooms(c, [
    { floor: 'main', x: -20, z: -14, w: 40, d: 28, finish: 'plank', paint: '#fbedcb' }, { floor: 'main', x: -20, z: -14, w: 16, d: 13, finish: 'tile', paint: '#fbdf94' }, { floor: 'main', x: 10, z: -14, w: 10, d: 11, finish: 'tile', paint: '#c4e2d4' }, { floor: 'main', x: 8, z: -3, w: 12, d: 17, finish: 'plank', paint: '#a9d0c8' },
    { floor: 'up', x: -20, z: -14, w: 40, d: 28, finish: 'plank', paint: '#fbedcb' }, { floor: 'up', x: -20, z: -14, w: 16, d: 14, finish: 'carpet', paint: '#c3dccb' }, { floor: 'up', x: -4, z: -14, w: 8, d: 14, finish: 'tile', paint: '#bfe3e6' }, { floor: 'up', x: 4, z: -14, w: 16, d: 14, finish: 'plank', paint: '#f8cfae' }, { floor: 'up', x: 10, z: 0, w: 10, d: 14, finish: 'plank', paint: '#a9d6e6' },
  ])
  c = holes(c, 'main', [['door', 0, 14], ['picture', -13, 14], ['picture', 13, 14], ['slider', 4, -14], ['window', -12, -14], ['window', 16, -14], ['arch', -10, -1], ['door', 14.5, -3], ['window', -20, 11.5], ['window', 20, 4], ['arch', -4, -7.5], ['arch', 8, 10.5]])
  c = holes(c, 'up', [['window', -13, 14], ['window', 0, 14], ['window', 13, 14], ['window', -17.4, -14], ['high', -2, -14], ['window', 17, -14], ['door', -8, 0], ['door', 0, 0], ['door', 7.5, 0], ['window', -6.6, -14], ['door', 10, 2.6], ['window', 7, -14]])
  c = raised(c, 'main', -12, -14, 3.5, 7)
  const [north, south, west, east] = [wall('main', 0, -14), wall('main', 180, 14), wall('main', 270, -20), wall('main', 90, 20)]
  const [m, u] = [put('main'), put('up')]
  c = {
    ...c, decks: [{ x: -3, z: -26, w: 14, d: 12 }, { x: -7, z: 14.3, w: 14, d: 7 }], plants: [{ kind: 'tree', x: -28, z: 21, r: 7 }, { kind: 'tree', x: 26, z: -20, r: 6 }, { kind: 'bush', x: 22.5, z: 10, r: 1.7 }, { kind: 'bush', x: 22.5, z: 5, r: 1.5 }],
    things: [
      // kitchen
      north('cabinet', -16.65, 0, [6.1, 2.1, 3]), { ...north('sink', -12, 0, [3.2, 2.1, 3]), fixed: true }, main('dishwasher', -9.35, -12.66), north('cabinet', -6.35, 0, [4, 2.1, 3]), m('cabinet', -18.65, -10.78, [1.7, 2.1, 3], 270), main('range', -18.58, -8.65, 270), m('cabinet', -18.65, -6.72, [1.3, 2.1, 3], 270), main('fridge', -18.35, -4.5, 270),
      { ...north('uppers', -17.2, OVER, [5, 1.05, 2.9]), fixed: true }, { ...north('uppers', -6.95, OVER, [5.2, 1.05, 2.9]), fixed: true }, { ...west('hood', -8.65, OVER + 0.2, [2.7, 1.7, 4.2]), fixed: true },
      strip('main', 0, -14, -19.7, -14.3, 'tiled'), strip('main', 0, -14, -9.7, -4.3, 'tiled'), strip('main', 270, -20, -13.7, -6.1, 'tiled'), north('cafe', -12, 3.6, [4.4, 0.2, 1.7]),
      m('island', -10.6, -6.4, [5.4, 2.6, 3]), ...[-12, -9.2].map((x) => m('stool', x, -4.2, [1.4, 1.4, 3.2], 180)), m('fruitbowl', -11.8, -6.6, [1.1, 1.1, 0.6], 0, 3),
      main('coffeemaker', -5.4, -13, 0, 3), m('kettle', -18.7, -10.6, [0.75, 0.75, 0.8], 270, 3), m('jars', -16.4, -13.1, [1.6, 0.5, 0.95], 0, 3), m('breadboard', -7.3, -13.2, [1.5, 0.8, 1.2], 0, 3), wall('main', 180, -1)('kidsart', -15.4, 4.2, [4.4, 0.1, 1.7]), wall('main', 90, -4)('wallclock', -2.7, 6, [1.5, 0.12, 1.5]), main('steelbin', -4.85, -11, 90),
      // where one eats, at the doors to the yard
      m('rug', 3, -7.6, [8.4, 6.4, 0.05]), ...table(3, -7.6), m('vase', 3, -7.6, [1, 1, 1.8], 0, 2.5), wall('main', 90, 10)('sideboard', -7.6, 0, [4.4, 1.5, 3.1]), wall('main', 90, 10)('worldsart', -7.6, 4.3, [4.2, 0.12, 2.4]), curtains('main', 0, -14, 4, 6), wall('main', 270, -4)('fernart', -12.3, 4.2, [1.7, 0.1, 2.3]),
      // the way in
      south('hallstand', 5, 0, [4.6, 1.5, 6.4]), south('console', -4.3, 0, [3.2, 1.1, 2.6]), south('roundmirror', -4.3, 3.7, [2.5, 0.12, 2.5]), m('rug', 0, 11, [5, 3.4, 0.05]), flight(stair), strip('main', 180, 14, 1.8, 7.7, 'wainscot'), strip('main', 180, 14, -7.4, -1.8, 'wainscot'),
      // living room
      m('tvstand', -18.85, 4.8, [5, 1.5, 1.7], 270), m('television', -18.85, 4.8, [4.6, 0.8, 2.9], 270, 1.7), west('bookcase', 1.4, 0, [1.6, 1.1, 7.4]), west('bookcase', 8.2, 0, [1.6, 1.1, 7.4]), west('windowseat', 11.7, 0, [3.8, 1.9, 1.7]), curtains('main', 270, -20, 11.5, 4, 0.35),
      m('rug', -14, 4.8, [9.2, 6.6, 0.05], 90), m('sofa', -11, 4.8, [6.8, 3, 2.8], 90), main('coffee', -15.3, 4.8, 90), m('sidetable', -10.6, 9.3, [1.7, 1.7, 1.9]), m('tablelamp', -10.6, 9.3, [1, 1, 1.6], 0, 1.9), m('armchair', -13.9, 11.3, [3.2, 3, 2.8], 165), m('plant', -7.4, 12.4, [2, 2, 5.6]), curtains('main', 180, 14, -13, 7), m('pouf', -14.9, 8.2, [1.7, 1.7, 1.2]),
      // study, where the piano is too
      ...desk.things, m('piano', 9.42, 3, [4.8, 2.1, 4.1], 270), m('stool', 11.9, 3, [1.4, 1.4, 1.9]), wall('main', 270, 8)('gallery', 3, 5, [4.4, 0.1, 2.7]), east('bookcase', -0.9, 0, [3.4, 1.1, 7.4]), m('rug', 14.2, 5.4, [7.6, 5.6, 0.05], 90), curtains('main', 180, 14, 13, 7), curtains('main', 90, 20, 4, 4, 0.35), m('lamp', 18.9, 7.03, [1.2, 1.2, 5.2]), m('plant', 9.2, 12.4, [1.5, 1.5, 2.9]),
      // laundry
      main('washer', 18.5, -12.5, 90), main('dryer', 18.5, -10, 90), main('garagedesk', 18.6, -6, 90), main('toolchest', 11.4, -11, 270), { ...east('uppers', -11.2, OVER + 0.3, [4.8, 1.05, 2.6]), fixed: true }, m('basket', 11.4, -5.2, [1.6, 1.3, 1.5], 270), strip('main', 270, 10, -13.7, -3.3, 'wainscot', 4), wall('main', 270, 10)('towels', -6.6, 4.6, [2.4, 0.3, 1.6]),
      ...crowned('main', 10, -14, 20, -3), ...crowned('main', 8, -3, 20, 14), ...crowned('main', -20, -14, -4, -1), strip('main', 270, -20, -0.7, 13.7, 'crown'), strip('main', 180, 14, -19.7, 7.7, 'crown'), strip('main', 0, -1, -19.7, -3.7, 'crown'), strip('main', 0, -14, -3.7, 9.7, 'crown'), strip('main', 270, -4, -13.7, -1, 'crown'), strip('main', 90, 10, -13.7, -3, 'crown'), strip('main', 90, 8, -3, 13.7, 'crown'),
      // the parents
      u('rug', -12, -7.6, [10, 7.4, 0.05]), up('king', -12, -10.27), ...bedside(up, -16.1, -12.5, 0, true), ...bedside(up, -7.9, -12.5), wall('up', 0, -14)('moonart', -12, 4.7, [3.2, 0.12, 2.6]), curtains('up', 0, -14, -17.4, 3.4, 0.35), curtains('up', 0, -14, -6.6, 3.4, 0.35), up('dresser', -18.88, -5, 270), wall('up', 270, -20)('wallmirror', -5, 3.6, [3.4, 0.06, 2.7]), u('ottoman', -12, -5.4, [4.4, 1.6, 1.5]), u('plant', -18.6, -1.6, [1.8, 1.8, 5]), u('armchair', -5.9, -3.8, [3, 3, 2.8], 90), ...crowned('up', -20, -14, -4, 0),
      // the one bathroom
      up('toilet', -2.7, -12.5), up('vanity', 1.7, -12.8), up('tub', 2.35, -7.5, 90), up('bathmat', -0.3, -7.5, 90), strip('up', 270, -4, -13.7, -0.3, 'tiled', 4, 0), strip('up', 90, 4, -13.7, -0.3, 'tiled', 4, 0), strip('up', 0, -14, -3.7, -0.1, 'tiled', 4, 0), wall('up', 270, -4)('towels', -7.6, 4.2, [2.6, 0.3, 1.7]), u('basket', -2.9, -2, [1.5, 1.3, 1.5]), u('plant', -3.1, -10.2, [1, 1, 2]), wall('up', 90, 4)('fernart', -7.5, 5, [1.6, 0.1, 2.1]), ...crowned('up', -4, -14, 4, 0),
      // the eldest
      u('rug', 12, -7.8, [8.4, 6.4, 0.05]), up('queen', 12, -10.27), ...bedside(up, 8.5, -12.5, 0, true), ...bedside(up, 15.5, -12.5), wall('up', 0, -14)('cityart', 12, 4.8, [3, 0.1, 2.3]), up('dresser', 18.88, -4.4, 90), wall('up', 90, 20)('gigart', -9, 3.4, [1.9, 0.1, 2.8]), wall('up', 270, 4)('bookcase', -4.4, 0, [3, 1.1, 5]), curtains('up', 0, -14, 17, 3.4, 0.35), curtains('up', 0, -14, 7, 3.4, 0.35), wall('up', 180, 0)('bunting', 14, 6.6, [8, 0.03, 1.8]), u('records', 18.8, -8.8, [1.9, 1.5, 4.6], 90), ...crowned('up', 4, -14, 20, 0),
      // the smallest
      strip('up', 90, 20, 0.3, 13.7, 'papered'), up('twin', 16.5, 5.4, 90), ...bedside(up, 19, 2.6, 90, true), u('rug', 14.2, 9.6, [5, 3.6, 0.05]), u('toybox', 18.9, 9.6, [2.8, 1.4, 1.6], 90), wall('up', 270, 10)('kidsart', 9, 3.4, [4.2, 0.1, 1.7]), wall('up', 90, 20)('moonart', 5.4, 4.6, [1.8, 0.1, 2.3]), curtains('up', 180, 14, 13, 4), wall('up', 0, 0)('bookcase', 13.4, 0, [3, 1.1, 4]), u('globe', 13.4, 0.85, [0.9, 0.9, 1.2], 0, 4), ...crowned('up', 10, 0, 20, 14),
      // the landing is where everybody reads
      wall('up', 0, 0)('bookcase', -14.6, 0, [7.4, 1.1, 7.4]), u('rug', -14, 7.4, [9, 6.4, 0.05]), up('sofa', -14, 10.9, 180), up('coffee', -14, 6.4), u('sidetable', -9.4, 11, [1.7, 1.7, 1.9]), u('tablelamp', -9.4, 11, [1, 1, 1.6], 0, 1.9), curtains('up', 180, 14, -13, 4), curtains('up', 180, 14, 0, 4), u('windowseat', 0, 12.7, [5, 1.9, 1.7], 180), u('plant', 8.7, 12.6, [1.8, 1.8, 5]), wall('up', 270, -20)('worldsart', 7.6, 4, [4.4, 0.12, 2.5]), u('lamp', -18.7, 11.8, [1.4, 1.4, 5.2]), u('toybox', -18.9, 4.2, [2.8, 1.4, 1.6], 270), wall('up', 0, 0)('gallery', -3.9, 4.2, [4, 0.1, 2.6]),
      // outside
      out('stack', -21.4, 4.8, [4.4, 2.2, 32], 90), out('porch', 0, 17.8, [14, 7, 10.8]), out('path', 0, 28, [4.6, 9.4, 0.07]), out('swing', -4.4, 15.8, [4.2, 1.9, 8.2], 0, 0.95), out('deckchair', 4.6, 16.4, [2.3, 2.6, 3.2], 20, 0.95), out('tub_plant', 2.55, 15.2, [1.4, 1.4, 2.3], 0, 0.95), out('housenumber', -2.5, 14.36, [0.9, 0.08, 0.7], 0, 6), out('postbox', -2.5, 14.5, [1.1, 0.4, 0.9], 0, 4.3),
      ...[-13, 13].flatMap((x) => [out('sidings', x, 14.38, [9.7, 0.16, 6], 0, 2.3), out('windowbox', x, 14.72, [7, 0.85, 1.4], 0, 1.5), out('border', x + Math.sign(x) * 0.4, 16.4, [12, 2.8, 2], 0, 0), out('band', x + Math.sign(x) * 0.4, 14.36, [13.2, 0.16, 0.6], 0, 10.2)]), ...[-13, 0, 13].map((x) => out('sidings', x, 14.38, [6.7, 0.16, 4.2], 0, 13.7)), out('windowbox', 0, 14.72, [4, 0.85, 1.4], 0, 13),
      ...[-20.1, 20.1].flatMap((x) => [-14.1, 14.1].map((z) => out('cornerboard', x, z, [0.62, 0.62, 19.9]))),
      out('garden', 15, -18.6, [5, 3, 1]), out('patiotable', 1.2, -20.6, [5.4, 3.2, 2.4], 0, 0.95), ...[-1.2, 1.2].flatMap((k) => [out('bistro', 1.2 + k, -22.9, [1.5, 1.6, 3.3], 0, 0.95), out('bistro', 1.2 + k, -18.3, [1.5, 1.6, 3.3], 180, 0.95)]), out('tub_plant', 9.6, -15.6, [1.6, 1.6, 2.6], 0, 0.95), out('deckchair', 9, -23.8, [2.3, 2.6, 3.2], 35, 0.95),
    ],
  }
  return [c, {
    main: [hung('bowl', 'kitchen', 'Kitchen', -10.6, -6.4), ...fan('living', 'Living room', -13.4, 5), hung('chandelier', 'dining', 'Dining room', 3, -7.6), hung('dome', 'laundry', 'Laundry', 15, -8.5), hung('dome', 'hall', 'Entry', 1, 11), hung('dome', 'study', 'Study', 14, 6), porch(3, 14.5), ...desk.devices, heat('Dining room', -3.6, -3, 270), flip('kitchen', 'Kitchen', -4.4, -4, 90), flip('living', 'Living room', -6.6, -0.6, 0)],
    up: [...fan('bed1', 'Primary bedroom', -12, -6, 'up'), hung('dome', 'bed2', 'Bedroom', 12, -6, 'up'), hung('dome', 'bed3', 'Small bedroom', 15, 7, 'up'), hung('vanitybar', 'bath', 'Bathroom', 1.7, -13.4, 'up', 0, 6.6), hung('dome', 'landing', 'Landing', -4, 10, 'up'), ...fan('nook', 'Landing', -14, 6, 'up')],
  }]
}
/** A bungalow of a hundred years ago: oak that was never painted, green tiles, and more plants than its owner can name. */
function bungalow(): [Craft, Record<'main' | 'up', Device[]>] {
  const desk = office('Study', 'main', 18.8, 13.4, 180, 'wide')
  let c: Craft = { ...empty('Bungalow'), roof: 'hip', colors: { wall: '#93a878', roof: '#7a4b3a', trim: '#f3e6c4', door: '#c4582f', style: 2 } }
  c = rooms(c, [
    { floor: 'main', x: -22, z: -15, w: 44, d: 30, finish: 'wide', paint: '#efd9a0' }, { floor: 'main', x: -22, z: -15, w: 12, d: 13, finish: 'tile', paint: '#e9d28c' }, { floor: 'main', x: -10, z: -15, w: 10, d: 13, finish: 'tile', paint: '#dcd9ab' },
    { floor: 'main', x: 0, z: -15, w: 8, d: 10, finish: 'tile', paint: '#e6e0b4' }, { floor: 'main', x: 8, z: -15, w: 14, d: 13, finish: 'wide', paint: '#a9bd8d' }, { floor: 'main', x: 8, z: 3, w: 14, d: 12, finish: 'wide', paint: '#dfa877' },
  ])
  c = holes(c, 'main', [['door', 3, 15], ['picture', -13, 15], ['window', 14, 15], ['window', -22, 11], ['window', -16.5, -15], ['door', -5.6, -15], ['high', 2, -15], ['window', 22, -8], ['window', 22, 0.5], ['window', 22, 10], ['arch', -14, -2], ['door', -2, -2], ['door', 2.2, -5], ['door', 11, -2], ['door', 8, 9]])
  c = raised(c, 'main', -16.5, -15, 3.5, 7)
  const [north, south, west, east] = [wall('main', 0, -15), wall('main', 180, 15), wall('main', 270, -22), wall('main', 90, 22)]
  const m = put('main')
  c = {
    ...c, decks: [{ x: -4, z: 15.3, w: 14, d: 7 }, { x: -12.6, z: -23, w: 14, d: 8 }], plants: [{ kind: 'tree', x: 31, z: 3, r: 7 }, { kind: 'spruce', x: -30, z: -8, r: 5 }, { kind: 'bush', x: 24.5, z: 9, r: 1.7 }, { kind: 'bush', x: -24.5, z: 7, r: 1.8 }, { kind: 'bush', x: -24.7, z: 11, r: 1.5 }],
    things: [
      // kitchen, with a table for one and a guest
      north('cabinet', -19.86, 0, [3.6, 2.1, 3]), { ...north('sink', -16.5, 0, [3.1, 2.1, 3]), fixed: true }, north('cabinet', -11.5, 0, [2.5, 2.1, 3]), main('dishwasher', -13.85, -13.66), m('cabinet', -20.65, -11.8, [1.7, 2.1, 3], 270), main('range', -20.58, -9.7, 270), m('cabinet', -20.65, -7.8, [1.2, 2.1, 3], 270), main('fridge', -20.35, -5.5, 270),
      { ...north('uppers', -20.2, OVER, [3, 1.05, 2.9]), fixed: true }, { ...north('uppers', -12.4, OVER, [4, 1.05, 2.9]), fixed: true }, { ...west('hood', -9.7, OVER + 0.2, [2.7, 1.7, 4.2]), fixed: true }, strip('main', 0, -15, -21.7, -18.8, 'tiled'), strip('main', 0, -15, -14.2, -10.3, 'tiled'), strip('main', 270, -22, -14.7, -7.1, 'tiled'), north('cafe', -16.5, 3.6, [4.1, 0.2, 1.7]),
m('lino', -16, -8.5, [11.4, 12.4, 0.03]), m('kettle', -20.7, -11.8, [0.75, 0.75, 0.8], 270, 3), m('jars', -19.6, -14.1, [1.6, 0.5, 0.95], 0, 3), main('coffeemaker', -13.8, -14, 0, 3), m('breadboard', -12.2, -14.2, [1.5, 0.8, 1.2], 0, 3), main('steelbin', -10.95, -10.9, 90),
      m('table', -14.6, -7.4, [2.39, 2.39, 2.5]), main('chair', -14.6, -9.3), main('chair', -14.6, -5.5, 180), m('fruitbowl', -14.6, -7.4, [0.9, 0.9, 0.5], 0, 2.5), wall('main', 90, -10)('plateshelf', -6.6, 4.2, [3.6, 0.8, 2.4]), wall('main', 180, -2)('fernart', -19.4, 4.4, [1.6, 0.1, 2.1]),
      // laundry, where the seedlings are too
      main('washer', -1.45, -13.2, 90), main('dryer', -1.45, -10.7, 90), wall('main', 90, 0)('plateshelf', -12, 5, [4.4, 0.8, 2.4]), main('garagedesk', -8.62, -7.6, 270), main('toolchest', -1.35, -6.4, 90), m('basket', -3.6, -13.8, [1.6, 1.3, 1.5]), m('plant', -8.8, -13.5, [1.7, 1.7, 4.6]), wall('main', 270, -10)('beetleart', -7.6, 4.6, [1.7, 0.1, 1.9]),
      // bathroom
      main('toilet', 1.6, -13.5), main('vanity', 5.8, -13.8), main('tub', 6.4, -8.6, 90), main('bathmat', 3.8, -8.6, 90), strip('main', 270, 0, -14.7, -5.3, 'tiled', 4.4, 0), strip('main', 90, 8, -14.7, -5.3, 'tiled', 4.4, 0), strip('main', 0, -15, 0.3, 4.2, 'tiled', 4.4, 0), wall('main', 270, 0)('towels', -9.2, 4.5, [2.6, 0.3, 1.7]), m('plant', 1, -10.9, [1, 1, 2.2]), wall('main', 90, 8)('fernart', -8.6, 5, [1.6, 0.1, 2.1]),
      // bedroom
      m('rug', 15, -8.4, [10, 7.4, 0.05]), main('queen', 15, -11.27), ...bedside(main, 11.6, -13.95, 0, true), ...bedside(main, 18.4, -13.95), north('fernart', 12.9, 4.9, [1.7, 0.1, 2.3]), north('beetleart', 15, 4.9, [1.8, 0.1, 2.3]), north('fernart', 17.1, 4.9, [1.7, 0.1, 2.3]), m('dresser', 20.88, -3.95, [3, 1.6, 2.8], 90), east('roundmirror', -3.95, 3.6, [2.4, 0.12, 2.4]), curtains('main', 90, 22, -8, 4, 0.35), m('armchair', 9.75, -5.3, [2.7, 2.8, 2.8], 270), m('lamp', 9.1, -7.6, [1.4, 1.4, 5.2]), m('plant', 20.4, -12.6, [1.8, 1.8, 5.2]), m('ottoman', 15, -6.4, [4.4, 1.5, 1.5]), strip('main', 0, -15, 8.3, 21.7, 'wainscot', 4), strip('main', 270, 8, -14.7, -2.3, 'wainscot', 4),
      // the grandchildren sleep where the seed catalogs are
      strip('main', 0, 3, 8.3, 21.7, 'papered'), main('twin', 18.35, 5.3, 90), ...bedside(main, 20.95, 7.8, 90, true), ...desk.things, m('rug', 14, 8.4, [6, 4.6, 0.05]), wall('main', 270, 8)('bookcase', 5.3, 0, [3.6, 1.1, 7.4]), wall('main', 0, 3)('fernart', 17.8, 4.4, [1.7, 0.1, 2.2]), curtains('main', 180, 15, 13.4, 3.2), m('plant', 9.4, 13.6, [1.8, 1.8, 4.8]),
      // living room, behind two bookcases with a post on each
      ...watch(-20.86, 4.4, 270), west('bookcase', 0.62, 0, [2, 1.1, 6.6]), west('bookcase', 8.18, 0, [1.8, 1.1, 6.6]), west('windowseat', 11.7, 0, [4.4, 1.9, 1.7]), m('rug', -15.6, 4.6, [10, 7, 0.05], 90), main('sofa', -12.6, 4.4, 90), main('coffee', -17, 4.4, 90), m('armchair', -15.4, 11.2, [3.2, 3, 2.8], 172), m('sidetable', -12.6, 9.2, [1.7, 1.7, 1.9]), m('tablelamp', -12.6, 9.2, [1.1, 1.1, 1.7], 0, 1.9), curtains('main', 180, 15, -13, 7), m('plant', -7.6, 13.4, [2, 2, 5.8]), m('lamp', -9.4, -0.8, [1.5, 1.5, 5.4]), wall('main', 0, -2)('shipart', -9.4, 4.3, [2.4, 0.1, 1.9]),
      m('colonnade', -5, -0.35, [2.6, 1.1, 8.4], 270), m('colonnade', -5, 12.5, [4.2, 1.1, 8.4], 270), m('beam', -5, 6.5, [16.4, 0.8, 0.65], 90, 8.35), ...[-17.6, -13.2, -8.8].map((x) => m('beam', x, 6.5, [16.4, 0.45, 0.4], 90, 8.55)),
      // dining, between the door and the kitchen
      m('rug', 1.4, 4, [8.6, 6.6, 0.05]), ...table(1.4, 4), m('vase', 1.4, 4, [1, 1, 1.8], 0, 2.5), wall('main', 0, -5)('sideboard', 5.8, 0, [3.6, 1.5, 3.1]), wall('main', 0, -5)('worldsart', 5.8, 4.4, [3.4, 0.12, 2]),
      // the way in
      m('rug', 3, 12.2, [5, 3, 0.05]), south('hallstand', 6.15, 0, [2.9, 1.5, 6.4]), south('console', -0.9, 0, [3, 1.1, 2.6]), south('roundmirror', -0.9, 3.7, [2.4, 0.12, 2.4]),
      // the hall ends at a window with a seat
      m('rug', 14.2, 0.5, [9.4, 2.6, 0.05]), east('windowseat', 0.5, 0, [4.2, 1.9, 1.7]), curtains('main', 90, 22, 0.5, 3.4), wall('main', 180, 3)('gallery', 15.4, 4.2, [4.4, 0.1, 2.7]), wall('main', 0, -2)('grandclock', 17.4, 0, [1.8, 1.1, 7.2]), m('plant', 14.9, -1.05, [1.1, 1.1, 2.4]),
      strip('main', 180, 15, -9, 1.2, 'wainscot'), strip('main', 180, 15, 4.8, 7.7, 'wainscot'), strip('main', 90, 8, 3.3, 7.1, 'wainscot'), strip('main', 90, 8, 10.9, 14.7, 'wainscot'), strip('main', 0, -2, -11.2, -3.8, 'wainscot'), strip('main', 0, -2, 12.9, 21.7, 'wainscot'), strip('main', 180, 3, 8.3, 21.7, 'wainscot'),
      strip('main', 270, -22, -1.7, 14.7, 'crown'), strip('main', 180, 15, -21.7, 7.7, 'crown'), strip('main', 90, 8, 3.3, 14.7, 'crown'), strip('main', 0, -2, -21.7, 0, 'crown'), strip('main', 0, -5, 0.3, 7.7, 'crown'), strip('main', 0, -2, 8, 21.7, 'crown'), strip('main', 180, 3, 8, 21.7, 'crown'), ...crowned('main', -22, -15, -10, -2), ...crowned('main', 0, -15, 8, -5), ...crowned('main', 8, -15, 22, -2), ...crowned('main', 8, 3, 22, 15),
      // outside
      out('porch', 3, 18.8, [14, 7, 9.5]), out('path', 3, 28.6, [4.6, 8.4, 0.07]), out('swing', -1.4, 16.8, [4, 1.9, 6.9], 0, 0.95), out('deckchair', 7.8, 17.3, [2.3, 2.6, 3.2], 20, 0.95), out('tub_plant', 5.4, 16.2, [1.4, 1.4, 2.3], 0, 0.95), out('tub_plant', -3.1, 20.7, [1.3, 1.3, 2.1], 0, 0.95), out('housenumber', 5.4, 15.36, [0.9, 0.08, 0.7], 0, 6), out('postbox', 0.4, 15.5, [1.1, 0.4, 0.9], 0, 4.3), out('stack', -23.4, 4.4, [4.4, 2.2, 19], 90),
      out('border', -13.2, 17.2, [17, 3, 2.2]), out('border', 16.4, 17.2, [11.4, 3, 2.2]), out('windowbox', -13, 15.72, [7, 0.85, 1.4], 0, 1.5), out('windowbox', 14, 15.72, [4.2, 0.85, 1.4], 0, 2.6), ...[-22.1, 22.1].flatMap((x) => [-15.1, 15.1].map((z) => out('cornerboard', x, z, [0.62, 0.62, 9.8]))),
      out('patiotable', -8.4, -19.6, [4.6, 2.8, 2.4], 0, 0.95), ...[-1.1, 1.1].flatMap((k) => [out('bistro', -8.4 + k, -21.9, [1.5, 1.6, 3.3], 0, 0.95)]), out('deckchair', -1, -20.4, [2.3, 2.6, 3.2], -25, 0.95), out('tub_plant', -11.6, -16.3, [1.6, 1.6, 2.8], 0, 0.95), out('tub_plant', -1.4, -16.3, [1.6, 1.6, 2.4], 0, 0.95),
      ...[-15, -9.5].map((z) => out('garden', 26.6, z, [3, 5, 1])),
    ],
  }
  return [c, {
    main: [hung('bowl', 'kitchen', 'Kitchen', -14.6, -7.4), hung('dome', 'living', 'Living room', -15.4, 5), hung('bowl', 'dining', 'Dining room', 1.4, 4), hung('dome', 'laundry', 'Laundry', -5, -8.5), hung('vanitybar', 'bath', 'Bathroom', 5.8, -14.4, 'main', 0, 6.7), ...fan('bed1', 'Bedroom', 15, -7), hung('dome', 'study', 'Study', 14, 9), hung('dome', 'hall', 'Hall', 13, 0.5), hung('dome', 'entry', 'Entry', 3, 11.6), porch(0.6, 15.5), ...desk.devices, heat('Living room', -10.9, -1.6, 0), flip('kitchen', 'Kitchen', -10.4, -4.2, 90), flip('living', 'Living room', -17.4, -1.6, 0)], up: [],
  }]
}
/** Bricks between two others in a street, with records up to the ceiling and a piano that the neighbors know well. */
function town(): [Craft, Record<'main' | 'up', Device[]>] {
  const desk = office('Study', 'up', 10.3, 11.6, 90, 'half')
  const stair: Craft['stairs'][number] = { x: -7, z: -2, up: 'E' }
  let c: Craft = { ...empty('Town house'), roof: 'flat', colors: { wall: '#b5533c', roof: '#3d4450', trim: '#f4e6ca', door: '#e8b23a', style: 3 }, stairs: [stair] }
  c = rooms(c, [
    { floor: 'main', x: -12, z: -18, w: 24, d: 36, finish: 'board', paint: '#efe6d3' }, { floor: 'main', x: -12, z: -18, w: 11, d: 9, finish: 'tile', paint: '#cbd3da' },
    { floor: 'up', x: -12, z: -18, w: 24, d: 36, finish: 'plank', paint: '#efe6d3' }, { floor: 'up', x: -12, z: -18, w: 15, d: 13, finish: 'plank', paint: '#8fa7bd' }, { floor: 'up', x: 3, z: -18, w: 9, d: 13, finish: 'tile', paint: '#e8dccb' },
    { floor: 'up', x: -12, z: 5, w: 12, d: 13, finish: 'plank', paint: '#d9a196' }, { floor: 'up', x: 0, z: 5, w: 12, d: 13, finish: 'plank', paint: '#e9c777' },
  ])
  c = holes(c, 'main', [['door', 7, 18], ['picture', -5, 18], ['door', -6, -18], ['window', 7.6, -18], ['door', -3, -9], ['window', 12, 9], ['window', 12, -11.8], ['window', -12, -5.4]])
  c = holes(c, 'up', [['window', -8, 18], ['window', -2, 18], ['window', 7, 18], ['window', -9.5, -18], ['high', 5.5, -18], ['window', 12, 0], ['window', -12, 0], ['door', -3, -5], ['door', 8, -5], ['door', -5, 5], ['door', 7, 5]])
  c = raised(raised(c, 'main', 7.6, -18, 3.5, 7), 'main', 12, -11.8, 3.5, 7)
  const [north, south, west, east] = [wall('main', 0, -18), wall('main', 180, 18), wall('main', 270, -12), wall('main', 90, 12)]
  const [m, u] = [put('main'), put('up')]
  c = {
    ...c, rooms: [...c.rooms, { floor: 'main', x: -1, z: -18, w: 13, d: 14, finish: 'tile', paint: '#dbe3e2' }], decks: [{ x: -1, z: -26, w: 13, d: 8 }], plants: [{ kind: 'tree', x: 21, z: 6, r: 6 }, { kind: 'bush', x: 14.2, z: 12, r: 1.6 }, { kind: 'bush', x: 14, z: 8.6, r: 1.3 }],
    things: [
      // kitchen, white marble and blue doors
      main('fridge', 1, -16.35), north('cabinet', 3.25, 0, [1.4, 2.1, 3]), main('range', 5.25, -16.6), north('cabinet', 8.1, 0, [3.1, 2.1, 3]), east('cabinet', -15.65, 0, [4, 2.1, 3]), { ...east('sink', -12, 0, [3.2, 2.1, 3]), fixed: true }, main('dishwasher', 10.66, -9.36, 90), east('cabinet', -7.1, 0, [2.4, 2.1, 3]),
      { ...east('uppers', -15.9, OVER, [3.6, 1.05, 2.9]), fixed: true }, { ...east('uppers', -7.6, OVER, [3.6, 1.05, 2.9]), fixed: true }, { ...north('hood', 5.25, OVER + 0.2, [2.4, 1.7, 4.2]), fixed: true }, strip('main', 0, -18, 2.6, 5.3, 'tiled', 3.4), strip('main', 0, -18, 9.7, 11.7, 'tiled'), strip('main', 90, 12, -17.7, -14, 'tiled'), strip('main', 90, 12, -9.6, -5.9, 'tiled'), east('cafe', -11.8, 3.6, [4.4, 0.2, 1.7]),
      m('lino', 5.6, -10.9, [12.2, 13.6, 0.03]), m('coffeemaker', 11, -7.6, [0.7, 0.9, 1.15], 90, 3), m('kettle', 3.2, -16.5, [0.75, 0.75, 0.8], 0, 3), m('jars', 11.1, -15.4, [1.6, 0.5, 0.95], 90, 3), m('fruitbowl', 8.3, -16.7, [1.1, 1.1, 0.6], 0, 3), main('steelbin', -0.1, -14.4, 270), m('rug', 3.4, -8.8, [8.4, 6, 0.05]), ...table(3.4, -8.8), m('vase', 3.4, -8.8, [1, 1, 1.8], 0, 2.5), wall('main', 270, -1)('cityart', -11.6, 4.2, [3, 0.1, 2.3]),
      // laundry
      main('washer', -10.5, -16.4, 270), main('dryer', -10.5, -13.9, 270), main('garagedesk', -8.6, -10.36, 180), main('toolchest', -2.4, -14.2, 90), { ...west('uppers', -15.1, OVER + 0.3, [4.8, 1.05, 2.6]), fixed: true }, wall('main', 180, -9)('towels', -8.8, 4.6, [2.4, 0.3, 1.6]),
      // the piano has the quiet corner behind the stairs
      strip('main', 0, -9, -11.7, -4.8, 'papered'), wall('main', 0, -9)('piano', -8.8, 0, [4.8, 2.1, 4.1]), m('stool', -8.8, -5.2, [1.4, 1.4, 1.9]), wall('main', 0, -9)('gigart', -8.8, 5, [2, 0.1, 2.9]), curtains('main', 270, -12, -5.4, 3, 0.35), m('rug', -8.4, -5, [6, 4.4, 0.05]), m('plant', -11, -2.8, [1.3, 1.3, 2.7]),
      // living room
      m('tvstand', -10.86, 10, [5, 1.5, 1.7], 270), m('television', -10.86, 10, [4.6, 0.8, 2.9], 270, 1.7), west('bookcase', 5.6, 0, [3.4, 1.1, 8.4]), west('bookcase', 14.6, 0, [3.8, 1.1, 8.4]), m('rug', -5.9, 10, [9.4, 7.2, 0.05], 90), main('sofa', -2.2, 10, 90), main('coffee', -6.6, 10, 90), m('armchair', -6, 15, [3, 3, 2.8], 172), m('sidetable', -2.4, 14.8, [1.7, 1.7, 1.9]), m('tablelamp', -2.4, 14.8, [1, 1, 1.6], 0, 1.9), curtains('main', 180, 18, -5, 7), m('records', -4.6, 3, [1.9, 1.5, 4.6], 0), m('speaker', -6.6, 2.8, [0.8, 0.8, 3.6]), m('speaker', -2.6, 2.8, [0.8, 0.8, 3.6]), m('lamp', -1.6, 5, [1.4, 1.4, 5.4]), flight(stair),
      // the way in
      east('hallstand', 13.6, 0, [4.4, 1.5, 6.4]), m('rug', 7, 12.6, [8, 3.4, 0.05], 90), east('console', 5, 0, [3.4, 1.1, 2.6]), east('roundmirror', 5, 3.7, [2.6, 0.12, 2.6]), curtains('main', 90, 12, 9, 3.4, 0.35), south('cityart', 2.4, 4, [2.6, 0.1, 2.1]), m('plant', 3.2, 16.6, [1.8, 1.8, 5]), strip('main', 90, 12, -3.7, 17.7, 'wainscot'), strip('main', 180, 18, -0.9, 5.2, 'wainscot'), strip('main', 270, -12, 7.4, 12.6, 'wainscot'),
      strip('main', 270, -12, -8.7, 17.7, 'crown'), strip('main', 180, 18, -11.7, 11.7, 'crown'), strip('main', 90, 12, -17.7, 17.7, 'crown'), strip('main', 0, -18, -0.7, 11.7, 'crown'), strip('main', 270, -1, -17.7, -9, 'crown'), strip('main', 0, -9, -11.7, -1, 'crown'),
      // the large bedroom
      strip('up', 0, -18, -11.7, 2.7, 'wainscot', 4.4), u('rug', -4, -11.6, [9.6, 7.2, 0.05]), up('king', -4, -14.27), ...bedside(up, -8.1, -16.5, 0, true), ...bedside(up, 0.1, -16.5), wall('up', 0, -18)('cityart', -4, 4.9, [3.4, 0.12, 2.5]), curtains('up', 0, -18, -9.5, 3.2, 0.35), up('dresser', -10.88, -9.4, 270), wall('up', 270, -12)('roundmirror', -9.4, 3.5, [2.6, 0.12, 2.6]), u('armchair', 1.1, -7.1, [2.9, 3, 2.8], 90), u('plant', 2, -10, [1.3, 1.3, 4.2]), u('plant', -10.9, -6.1, [1.5, 1.5, 4.4]), ...crowned('up', -12, -18, 3, -5),
      // bathroom
      up('toilet', 4.6, -16.5), up('vanity', 9.6, -16.8), up('tub', 10.35, -11, 90), up('bathmat', 7.6, -11, 90), strip('up', 0, -18, 3.3, 7.9, 'tiled', 4.4, 0), strip('up', 90, 12, -17.7, -5.3, 'tiled', 4.4, 0), strip('up', 270, 3, -17.7, -5.3, 'tiled', 4.4, 0), wall('up', 270, 3)('towels', -10.6, 4.5, [2.6, 0.3, 1.7]), wall('up', 90, 12)('gigart', -11, 5, [1.6, 0.1, 2.3]), u('plant', 4, -7.4, [1, 1, 2.2]), u('basket', 10.9, -6.2, [1.5, 1.3, 1.5]), ...crowned('up', 3, -18, 12, -5),
      // landing
      wall('up', 90, 12)('windowseat', 0, 0, [5, 1.9, 1.7]), curtains('up', 90, 12, 0, 4), wall('up', 270, -12)('console', 0, 0, [3.2, 1.1, 2.6]), u('globe', -11, -0.8, [0.9, 0.9, 1.2], 270, 2.6), wall('up', 180, 5)('gallery', 1.4, 4.2, [4.4, 0.1, 2.7]), wall('up', 180, 5)('bookcase', -9.4, 0, [3.6, 1.1, 7.4]), wall('up', 0, -5)('cityart', 2.6, 4.2, [3, 0.1, 2.3]), u('plant', 10.9, 3.9, [1.4, 1.4, 3.4]), u('rug', 8.6, -0.2, [5.6, 3, 0.05], 90), ...crowned('up', -12, -5, 12, 5),
      // for whoever stays the night
      strip('up', 270, -12, 5.3, 17.7, 'papered'), u('rug', -8, 11.5, [8, 6.6, 0.05], 90), up('queen', -8.27, 11.5, 270), ...bedside(up, -10.95, 8, 270, true), u('nightstand', -10.95, 15, [1.5, 1.4, 2], 270), u('tablelamp', -10.95, 15, [0.9, 0.9, 1.5], 270, 2), wall('up', 270, -12)('shipart', 11.5, 4.7, [2.8, 0.1, 2.1]), up('dresser', -1.12, 13.4, 90), wall('up', 90, 0)('wallmirror', 13.4, 3.6, [3.2, 0.06, 2.6]), curtains('up', 180, 18, -2.2, 3), curtains('up', 180, 18, -8, 3.6), u('plant', -1.2, 8.6, [1.5, 1.5, 3.8]), ...crowned('up', -12, 5, 0, 18),
      // study
      ...desk.things, wall('up', 270, 0)('bookcase', 10.4, 0, [6.6, 1.1, 8.2]), u('rug', 5.4, 11.8, [7, 5.4, 0.05], 90), u('armchair', 2.6, 15.6, [3, 3, 2.8], 215), u('lamp', 10.7, 16.6, [1.4, 1.4, 5.4]), curtains('up', 180, 18, 7, 4), u('plant', 10.9, 6.6, [1.5, 1.5, 4]), wall('up', 90, 12)('gigart', 11.6, 5.2, [1.8, 0.1, 2.5]), ...crowned('up', 0, 5, 12, 18),
      // outside
      out('stoop', 7, 20.35, [5, 4, 0.98]), out('path', 7, 27.4, [5, 9.6, 0.07]), out('awning', -5, 19.35, [8.4, 2, 1.7], 0, 8), out('housenumber', 9.5, 18.36, [0.9, 0.08, 0.7], 0, 6), out('postbox', 4.5, 18.5, [1.1, 0.4, 0.9], 0, 4.3), out('border', -5.4, 20, [12.4, 2.8, 2.2]), out('band', 0, 18.36, [24.4, 0.16, 0.7], 0, 10), out('band', 0, 18.36, [24.4, 0.16, 0.5], 0, 1.4), out('band', 0, 18.42, [24.6, 0.3, 0.9], 0, 19.2),
      ...[-8, -2, 7].flatMap((x) => [out('windowbox', x, 18.72, [4.2, 0.85, 1.4], 0, 12.6), out('band', x, 18.38, [5.2, 0.2, 0.55], 0, 17.95)]), out('band', 7, 18.38, [4.4, 0.24, 0.6], 0, 8), out('tub_plant', 10.6, 19.4, [1.5, 1.5, 3], 0, 0), out('tub_plant', 3.6, 19.4, [1.5, 1.5, 3], 0, 0),
      out('garden', 15.5, -12, [3, 5, 1]), out('patiotable', 7.6, -22.4, [4.4, 2.8, 2.4], 0, 0.95), ...[-1, 1].flatMap((k) => [out('bistro', 7.6 + k, -24.6, [1.5, 1.6, 3.3], 0, 0.95), out('bistro', 7.6 + k, -20.2, [1.5, 1.6, 3.3], 180, 0.95)]), out('deckchair', 1.4, -23, [2.3, 2.6, 3.2], -20, 0.95), out('tub_plant', 0.4, -19.4, [1.5, 1.5, 2.8], 0, 0.95),
    ],
  }
  return [c, {
    main: [hung('chandelier', 'kitchen', 'Kitchen', 3.4, -8.8), hung('dome', 'laundry', 'Laundry', -6, -13.5), hung('loops', 'living', 'Living room', -6, 10), hung('dome', 'hall', 'Entry', 7, 9), hung('dome', 'piano', 'Piano corner', -7, -5), porch(4.6, 18.5), heat('Living room', 11.6, 1, 90), flip('living', 'Living room', 11.6, 7.2, 90), flip('laundry', 'Laundry', -1.4, -10, 90)],
    up: [hung('loops', 'bed1', 'Primary bedroom', -4.5, -10, 'up'), hung('vanitybar', 'bath', 'Bathroom', 9.6, -17.4, 'up', 0, 6.7), hung('dome', 'bed2', 'Bedroom', -5, 11, 'up'), hung('dome', 'study', 'Study', 5.6, 11, 'up'), hung('dome', 'landing', 'Landing', 8, 1, 'up'), ...desk.devices],
  }]
}
/** The narrowest house of the street, and the fullest: whoever lives here collects beetles, clocks and worlds, and paints whatever stands still. */
function narrow(): [Craft, Record<'main' | 'up', Device[]>] {
  const desk = office('Bedroom', 'up', 6.3, 8.8, 90, 'monitor')
  const stair: Craft['stairs'][number] = { x: -8, z: -3, up: 'E' } // there has to be a floor in front of the lowest step as well
  let c: Craft = { ...empty('Narrow house'), colors: { wall: '#b49bd0', roof: '#5b4a78', trim: '#fdf0d4', door: '#e0559a', style: 4 }, stairs: [stair] }
  c = rooms(c, [
    { floor: 'main', x: -11, z: -14, w: 19, d: 28, finish: 'plank', paint: '#6aa39c' }, { floor: 'main', x: -11, z: -14, w: 19, d: 11, finish: 'tile', paint: '#f3cf80' },
    { floor: 'up', x: -11, z: -14, w: 19, d: 28, finish: 'plank', paint: '#e8a77c' }, { floor: 'up', x: -11, z: -14, w: 19, d: 10, finish: 'tile', paint: '#9fd0bb' }, { floor: 'up', x: -11, z: 2, w: 19, d: 12, finish: 'plank', paint: '#a88bc4' },
  ])
  c = holes(c, 'main', [['door', 5, 14], ['picture', -5.5, 14], ['window', -0.4, -14], ['door', 6.1, -14], ['arch', 5.2, -3], ['window', 8, 5]])
  c = holes(c, 'up', [['window', -5.5, 14], ['window', 5, 14], ['high', -1.5, -14], ['door', 6, -4], ['door', 6, 2]])
  c = raised(c, 'main', -0.4, -14, 3.5, 7)
  const [north, south, west, east] = [wall('main', 0, -14), wall('main', 180, 14), wall('main', 270, -11), wall('main', 90, 8)]
  const [m, u] = [put('main'), put('up')]
  c = {
    ...c, decks: [{ x: -1, z: 14.3, w: 9, d: 5 }], plants: [{ kind: 'bush', x: 10.4, z: 9, r: 1.5 }],
    things: [
      // kitchen: mint, copper and a yellow stove
      main('fridge', -9.2, -12.35), north('cabinet', -6.95, 0, [1.3, 2.1, 3]), main('range', -5.05, -12.6), north('cabinet', -2.95, 0, [1.6, 2.1, 3]), { ...north('sink', -0.6, 0, [3, 2.1, 3]), fixed: true }, main('dishwasher', 1.95, -12.66), north('cabinet', 3.65, 0, [1.3, 2.1, 3]), { ...north('hood', -5.05, OVER + 0.2, [2.5, 1.7, 4.2]), fixed: true }, { ...north('uppers', 3, OVER, [2.4, 1.05, 2.9]), fixed: true }, strip('main', 0, -14, -7.7, -2.7, 'tiled'), strip('main', 0, -14, 1.9, 4.3, 'tiled'), north('cafe', -0.4, 3.6, [4.4, 0.2, 1.7]),
m('lino', -1.5, -8.5, [18.4, 10.4, 0.03]), m('kettle', -7, -12.7, [0.75, 0.75, 0.8], 0, 3), m('coffeemaker', 3.6, -13.1, [0.7, 0.9, 1.15], 0, 3), m('jars', -3, -13.1, [1.3, 0.5, 0.95], 0, 3), main('steelbin', 7.05, -11.4, 90), main('washer', -9.55, -9, 270), main('dryer', -9.55, -6.5, 270), west('plateshelf', -7.8, 4.8, [4.6, 0.8, 2.4]), main('garagedesk', -1.2, -4.38, 180), main('toolrack', 7.3, -11.9, 90, 4),wall('main', 180, -3)('mugs', -0.55, 4.6, [3.4, 0.6, 1.2]),
      m('rug', -2.2, -9, [6, 3, 0.05]),
      // living room
      m('tvstand', -9.86, 8, [5, 1.5, 1.7], 270), m('television', -9.86, 8, [4.6, 0.8, 2.9], 270, 1.7), west('bookcase', 4, 0, [2.8, 1.1, 8.4]), west('bookcase', 12.1, 0, [2.8, 1.1, 8.4]), m('rug', -5.4, 8, [8.4, 7, 0.05], 90), main('sofa', -1.7, 8, 90), main('low', -6, 8, 90), curtains('main', 180, 14, -5.5, 6.6), south('bookcase', 0.7, 0, [3.6, 1.1, 8.4]), m('pouf', -5.8, 11.6, [1.7, 1.7, 1.2]), m('lamp', -1, 3.2, [1.5, 1.5, 5.4]), flight(stair),
      m('table', 6, 5, [2.39, 2.39, 2.5]), main('chair', 6, 3.1), main('chair', 6, 6.9, 180), m('orrery', 6, 5, [1.7, 1.2, 1.4], 90, 2.5), curtains('main', 90, 8, 5, 3), east('grandclock', 1.3, 0, [1.8, 1.1, 7.2]), east('hallstand', 10.6, 0, [3.2, 1.5, 6.4]), m('rug', 4.6, 11.4, [4, 3, 0.05]), m('plant', -2, 12.5, [1.4, 1.4, 4.8]), strip('main', 90, 8, 0, 13.7, 'wainscot'), strip('main', 180, 14, 2.6, 3.2, 'wainscot'),
      strip('main', 270, -11, -2.7, 13.7, 'crown'), strip('main', 180, 14, -10.7, 7.7, 'crown'), strip('main', 90, 8, -2.7, 13.7, 'crown'), ...crowned('main', -11, -14, 8, -3),
      // a bathroom as large as a bedroom, as that is what it was
      strip('up', 270, -11, -13.7, -4.3, 'papered'), strip('up', 0, -14, -10.7, 7.7, 'wainscot', 3.6), up('toilet', 6.6, -12.4), up('vanity', 2.8, -12.75), up('tub', -7.2, -10), up('bathmat', -7.2, -7.2), wall('up', 270, -11)('beetleart', -9.8, 4.4, [2.2, 0.1, 2.6]), wall('up', 180, -4)('sideboard', -2.6, 0, [4.4, 1.5, 3.1]), u('globe', -1.4, -5.1, [0.9, 0.9, 1.3], 180, 3.1), u('vase', -3.6, -5.1, [0.9, 0.9, 1.7], 180, 3.1), wall('up', 180, -4)('gallery', -2.6, 4.4, [4, 0.1, 2.6]), u('rug', -1.6, -9.4, [6.4, 4, 0.05]), u('pouf', -0.4, -9.2, [1.7, 1.7, 1.2]), strip('up', 180, -4, -10.7, 4.1, 'wainscot', 3.6), u('basket', 4.9, -12.8, [1.3, 1.2, 1.4]), wall('up', 0, -14)('towels', -4.6, 4.4, [2.4, 0.3, 1.7]), u('armchair', -9.1, -6.4, [2.6, 2.6, 2.8], 270), u('plant', -9.9, -13, [1.5, 1.5, 4.4]), u('plant', 7, -9.6, [1.2, 1.2, 3]), wall('up', 90, 8)('shipart', -8, 4.4, [2.6, 0.1, 2]), ...crowned('up', -11, -14, 8, -4),
      // landing
      wall('up', 90, 8)('moonart', -1, 4.2, [2, 0.1, 2.6]), wall('up', 270, -11)('bookcase', -1, 0, [4.2, 1.1, 7.6]),
      // bedroom
      strip('up', 270, -11, 2.3, 13.7, 'papered'), u('rug', -6.8, 8.6, [8, 7, 0.05], 90), up('queen', -7.27, 8.6, 270), ...bedside(up, -9.95, 5.1, 270, true), u('nightstand', -9.95, 12.1, [1.5, 1.4, 2], 270), u('tablelamp', -9.95, 12.1, [0.9, 0.9, 1.5], 270, 2), wall('up', 270, -11)('worldsart', 8.6, 4.9, [4, 0.12, 2.3]), wall('up', 0, 2)('dresser', -5.6, 0, [5, 1.6, 2.8]), u('orrery', -6.4, 3.1, [2, 1.3, 1.6], 0, 2.8), u('globe', -4, 3.1, [0.9, 0.9, 1.2], 0, 2.8), wall('up', 0, 2)('gallery', -0.4, 4, [4, 0.1, 2.6]), ...desk.things, curtains('up', 180, 14, -5.5, 4), curtains('up', 180, 14, 5, 3.4), wall('up', 180, 14)('bookcase', -0.2, 0, [3.6, 1.1, 8]), wall('up', 90, 8)('beetleart', 4.4, 4.4, [1.7, 0.1, 2]), u('plant', 2.5, 12.6, [1.1, 1.1, 2.8], 180), ...crowned('up', -11, 2, 8, 14),
      // outside
      out('porch', 3.5, 16.8, [9, 5, 10.4]), out('path', 3.5, 26, [4.2, 10.4, 0.07]), out('housenumber', 2.4, 14.36, [0.9, 0.08, 0.7], 0, 6), out('postbox', 2.4, 14.5, [1.1, 0.4, 0.9], 0, 4.3), out('tub_plant', 0.6, 15.5, [1.4, 1.4, 2.6], 0, 0.95), out('sidings', -5.5, 14.38, [9.6, 0.16, 6], 0, 2.3), out('windowbox', -5.5, 14.72, [6.8, 0.85, 1.4], 0, 1.5), out('border', -6.2, 16, [9.4, 2.8, 2.2]),
      ...[-5.5, 5].flatMap((x) => [out('sidings', x, 14.38, [6.6, 0.16, 4.2], 0, 13.7), out('windowbox', x, 14.72, [4, 0.85, 1.4], 0, 12.6)]), out('band', -1.5, 14.38, [19.2, 0.18, 0.7], 0, 10.6), ...[-11.1, 8.1].flatMap((x) => [-14.1, 14.1].map((z) => out('cornerboard', x, z, [0.6, 0.6, 19.9]))), out('stack', -12.2, -5, [3.6, 1.8, 28], 90),
      out('garden', 8.6, -19.6, [5, 3, 1]), out('deckchair', -4, -19, [2.3, 2.6, 3.2], -20), out('tub_plant', 3.2, -15.6, [1.4, 1.4, 2.6]), out('tub_plant', -5.6, -15.6, [1.4, 1.4, 2.2]),
    ],
  }
  return [c, {
    main: [hung('wire', 'kitchen', 'Kitchen', -1.5, -8.6), hung('loops', 'living', 'Living room', -5, 8), hung('dome', 'hall', 'Entry', 5, 11), porch(7.3, 14.5), heat('Living room', 7.6, 8.4, 90), flip('kitchen', 'Kitchen', 2.2, -3.4, 180), flip('living', 'Living room', 2.2, 13.6, 180)],
    up: [hung('dome', 'bath', 'Bathroom', -3, -9, 'up'), hung('loops', 'bed1', 'Bedroom', -2, 8, 'up'), hung('dome', 'landing', 'Landing', 6.2, -1, 'up'), ...desk.devices],
  }]
}
export const HOMES = { family, bungalow, town, narrow }

/** Where the shed of each stands: behind the house, its door to it. x and z are the corner at the back, on the left. */
const SHEDS: Record<keyof typeof HOMES, [x: number, z: number, w: number, d: number]> = { family: [-20, -36, 14, 12], bungalow: [4, -37, 14, 12], town: [-1, -39, 13, 11], narrow: [-7, -35, 13, 11] }
/** A shed of boards with a floor and a counter, and nothing else: the leaf blower, the rake and the locker come by themselves, and the rest of the floor is for walking. */
function withShed(plan: Plan, [x, z, w, d]: [x: number, z: number, w: number, d: number]): Plan {
  const [thick, floor, eave, pitch] = [0.5, 0.2, 7.5, 0.55]
  const box = (a: number, b: number, c: number, e: number): Point[] => [[x + a, z + b], [x + c, z + b], [x + c, z + e], [x + a, z + e]]
  type Solid = Plan['site']['solids'][number]
  const wall = (a: number, b: number, c: number, e: number, low = 0, high = eave): Solid => ['siding', box(a, b, c, e), low, high]
  const post = (a: number, b: number, c: number, e: number, low = 0, high = eave): Solid => ['batten', box(a, b, c, e), low, high]
  const [from, to, lintel] = [3, 6.8, 6.67] // the door
  const [left, right, sill, head] = [d / 2 - 1.5, d / 2 + 1.5, 4, 6.2] // the window
  const mid = z + d / 2
  const top = eave + 0.3 + pitch * (d / 2)
  const roof = (a: number, b: number, way: number): [Point[], [number, number, number]] => [[[x - 0.8, a], [x + w + 0.8, a], [x + w + 0.8, b], [x - 0.8, b]], [top - way * pitch * mid, 0, way * pitch]]
  const put = (what: keyof typeof SIZE, u: number, v: number, turn = 0, up = floor): Plan['floors']['main']['things'][number] => { const [a, b, h] = SIZE[what]; return [what, x + u, z + v, a, b, turn, up, h, 'today'] }
  const { main: m } = plan.floors
  return {
    ...plan,
    site: {
      ...plan.site, shed: box(0, 0, w, d), shed_door: [[x + from + 0.04, z + d - thick / 2], [x + to - 0.04, z + d - thick / 2]],
      solids: [
        ...plan.site.solids, ['slab', box(0, 0, w, d), 0, floor],
        wall(0, 0, w, thick), wall(0, thick, thick, d - thick), wall(0, d - thick, from, d), wall(to, d - thick, w, d), wall(from, d - thick, to, d, lintel),
        wall(w - thick, thick, w, left), wall(w - thick, right, w, d - thick), wall(w - thick, left, w, right, 0, sill), wall(w - thick, left, w, right, head), ['glass', box(w - 0.3, left, w - 0.2, right), sill, head],
        ...[[-0.1, -0.1], [w - 0.4, -0.1], [-0.1, d - 0.4], [w - 0.4, d - 0.4]].map(([a, b]) => post(a, b, a + 0.5, b + 0.5)),
        post(from - 0.4, d - 0.05, from, d + 0.1, 0, lintel), post(to, d - 0.05, to + 0.4, d + 0.1, 0, lintel), post(from - 0.4, d - 0.05, to + 0.4, d + 0.1, lintel, lintel + 0.4),
      ],
    },
    house: {
      ...plan.house, roofs: { ...plan.house.roofs, shed: [roof(z - 0.8, mid, 1), roof(mid, z + d + 0.8, -1)] },
      gables: [...plan.house.gables, ...[x + thick / 2, x + w - thick / 2].map((u): Plan['house']['gables'][number] => [[[u, z, eave, eave], [u, mid, eave, top - 0.3], [u, z + d, eave, eave]], [false, false]])],
    },
    floors: {
      ...plan.floors, main: {
        ...m, things: [...m.things, put('shedbase', 3.1, 1.55)],
        devices: [...m.devices, { ...lamp('shed', 'Shed', x + w / 2, mid), room: 'Outdoors', y: 7.3 }, { ...flip('shed', 'Outdoors', x + to + 0.8, z + d - thick - 0.05, 180), y: 4 }],
      },
    },
  }
}

/** A home as a file. How it was put together is left out: it is a house like any other. */
export function starter(id: keyof typeof HOMES): Plan {
  const [c, devices] = HOMES[id]()
  const { craft: _, ...plan } = compile(c)
  return withShed({ ...plan, id: 'home', floors: { ...plan.floors, main: { ...plan.floors.main, devices: devices.main }, up: { ...plan.floors.up, devices: devices.up } } }, SHEDS[id])
}
/** The same for a lot with no room behind the house. */
export const shedless = (id: keyof typeof HOMES): Plan => bare(starter(id), ['shed'])
