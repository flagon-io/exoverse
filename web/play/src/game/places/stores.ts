/**
 * Shops one walks into, each where it really stands. From down the street a shop is part of its tile, with a way in that is open; whoever
 * comes close gets the inside of it: the room from src/rules/things/stores.ts, what is sold there, and somebody at the till. The server says
 * which shops there are, for when a quest needs something from one. Whoever has none around orders it on a computer: see desk.ts.
 */
import * as T from 'three'
import type { Place, Where } from '@/rules/base/answers'
import { pavementOf, type Seat } from '@/rules/things/bars'
import { baysAt, entryOf } from '@/rules/earth/bays'
import { type Brand, brandOf, type Trade, isBar, signOf } from '@/rules/earth/brands'
import type { Kept } from '@/rules/places/galleria'
import { inside, turned } from '@/rules/home/house'
import { type ItemId, ITEMS, shopping } from '@/rules/story/money'
import { ALL_PETS, PETS } from '@/rules/people/pets'
import { hallOf } from '@/rules/play/bowling'
import type { Point } from '@/rules/home/plan'
import { type Around, dice, doorOf, off as offLine, rough, sortedOf } from '@/rules/base/rough'
import { type Fixture, furnish, type Store } from '@/rules/things/stores'
import { roomIn, whyShut } from '@/rules/things/closed'
import { type Ride, RIDES } from '@/rules/things/vehicles'
import { staffDoor } from '@/rules/things/station'
import { type Article, type ArticleId, articleOf, roomFor, shopNumber, STOCK, stockNow } from '@/rules/things/stock'
import type { Building } from '@/rules/earth/tile'
import { blocks, type Place as Chair, placesOf, type Ways, waysIn, wayTo } from '@/rules/people/waiter'
import { addGround, type Bare, dropLot, hollowOut, moveLot } from '@/rules/play/walk'
import { type Eyes, lookedAt } from '@/scene/homes/around'
import { type BarRoom, openBar } from './bars'
import { type AlleyRoom, type Bowler, drawLanes, type Eye, startAlley } from '@/game/work/bowling'
import { note } from '@/state/game'
import { made } from '@/engine/paint/finishes'
import { footShadow, lift, litRoom, snowy, stands } from '@/scene/earth/land'
import { fitOut } from '@/scene/earth/grand/keepers'
import { Kit } from '@/scene/earth/landmarks'
import { call } from '@/state/live'
import type { Neighborhood, Pad } from '@/scene/earth/neighborhood'
import { buildPerson, type Person } from '@/scene/people/person'
import { purse } from '@/state/purse'
import { meshOf, neon, pen, roomPaint } from '@/engine/paint/solid'
import type { Sound } from '@/engine/sound/sound'
import { clock, deed, speak, story } from '@/state/story'
import { quiet } from '@/state/track'
import { wishes } from '@/engine/base/wishes'
import { scrap } from '@/scene/space/surface'
import { hob } from '@/game/work/cooking'
import type { Visited } from '@/state/visited'
import { type Bench, cupOf, machine, mealOf, packed, type Served, startServing, type Table } from '@/game/work/serving'
import { openTill, type Row } from '@/state/till'
import { letsDown, toBureau } from './bureaus'
import { standCards, standPiece } from './showroom'
import { stationPiece, stationWalls } from './station'
import { board } from './towns'
import { scrapped } from '@/scene/things/wares'

/** From how far away the inside is there, until how far, in feet, and how many of them at once. */
const [CALL, LEAVE, ATONCE] = [380, 520, 3]
/** In feet a second: whoever goes faster than that is past a shop before it is open, and working one out costs more than a picture has. */
const PAST = 90
/** The same for one that is a room in something larger. Its walls are there already, and one only sees into it from close by. */
const [KEPT_CALL, KEPT_LEAVE] = [200, 260]
/** How far the wall at the back is from the outside: the shop behind it may have its sign there. */
const BACK = 2.8
const AISLES: Partial<Record<Trade, string[]>> = {
  hardware: ['SCREWS', 'MORE SCREWS', 'THE OTHER SCREWS', 'TAPE', 'PAINT', 'REGRETS'],
  groceries: ['CEREAL', 'SOUP', 'SOUP, BUT CLEAR', 'CHEESE-ISH', 'BEANS', 'SEASONAL BEANS'],
  sports: ['BALLS', 'THINGS FOR BALLS', 'SHOES', 'EXCUSES'],
  stuff: ['STUFF', 'OTHER STUFF', 'CANDLES', 'BASKETS FOR STUFF'],
  pharmacy: ['HEAD', 'SHOULDERS', 'KNEES', 'TOES'], pets: ['BIG', 'SMALL', 'WET', 'SCALY'], fuel: ['CHIPS', 'MORE CHIPS', 'JERKY', 'GUM', 'MAPS OF HERE', 'CANDY, EMERGENCY'], clothes: ['LEFT SLEEVES', 'RIGHT SLEEVES', 'NECKS'],
  corner: ['MILK', 'NOT MILK', 'STRING'], books: ['READ', 'NOT READ', 'MEANT TO READ'], wine: ['RED', 'NOT RED', 'FIZZY'], toys: ['LOUD', 'LOUDER', 'SMALL PARTS'], shoes: ['LEFT', 'RIGHT'], souvenirs: ['MAGNETS', 'SMALLER MAGNETS', 'SPOONS'], antiques: ['OLD', 'OLDER', 'BROKEN'], greens: ['ROUND', 'LONG', 'LEAFY'], beauty: ['BEFORE', 'AFTER'], bikes: ['WHEELS', 'BELLS', 'LYCRA'],
}
/** What the keeper of a shop says when something was bought: whatever it was, and then by the kind of thing. */
const SOLD = ['There you go.', 'Good choice. It was the only one.', 'Do you want a bag? The bag is extra. I am joking.', 'Keep the receipt. Nobody ever does.', 'That one goes fast. Well. It goes.', 'You will like that.']
const SOLD_AS: Partial<Record<Article['kind'], string[]>> = {
  home: ['It is in its box. You put it up at home.', 'Careful on the stairs with that.'],
  wear: ['It suits you. I say that a lot, but this time I looked.', 'Keep it on. Yes. Like that.'],
}
const THANKS = { posies: '“For me? Nobody ever.” They look for a glass, and find a mug', roses: '“Eleven! That is nearly too many.” They have to sit down for a moment', bottle: '“You should not have.” It goes under the counter, for later' }
/** How far somebody is from the edge of something on the floor. */
const beside = (f: Fixture, u: number, v: number) => Math.hypot(Math.max(0, Math.abs(u - f.x) - f.w / 2), Math.max(0, Math.abs(v - f.z) - f.d / 2))
/** How tall one has to be to look over a till. */
const TALL = 5.7
/** Whoever is at the till of a shop. */
type Till = { person: Person; made: T.BufferGeometry[]; till: Fixture; aim: { x: number; y: number; z: number; mid: number }; talk: number; wave: number; said: number; serving: ReturnType<typeof startServing>; bench: Bench; /** Where one sits at a table, and is served, and the ways there. */ chairs: Chair[]; ways: () => Ways; /** Where a cup would stand in something else. */ stands: number[]; /** What is for sale on the floor. */ rides: (Fixture & { ride: Ride })[]; brews?: ReturnType<typeof machine> }
/** Every one of them has a till, or is a bar and looks after itself: see bars.ts. */
type Up = { id: number; trade: Trade; brand: Brand; s: Store; /** It is a room in something larger, which has its own walls and lamps. */ kept?: true; /** The number of the Bureau under it, for a gas station. */ below?: string; at: Where; group: T.Group; live: T.Group; spot: Point } & ({ desk: Till; /** Lanes at the back, if there is room for them. */ alley?: AlleyRoom; bar?: undefined } | { bar: BarRoom; desk?: undefined; alley?: undefined })

/** What the note on a door says, as somebody would read it to you. */
const whySaid = ({ trade, id }: { trade: Trade; id: number }) => whyShut(trade, id).toLowerCase().replace(/(^|\. )(.)/g, (_, a: string, b: string) => a + b.toUpperCase()).replace(/\btuesday|\bmonday/g, (d) => d[0].toUpperCase() + d.slice(1))
const said = ({ say }: Brand) => (/[.!?…]$/.test(say) ? say : `${say}.`)
/** Where there is a machine on the counter. */
const BREWS: Trade[] = ['coffee', 'bakery', 'donuts', 'tea']
/** Where there is a flame on it: wherever something comes out of a pan. */
const cooks = (trade: Trade) => !BREWS.includes(trade) && (STOCK[trade] ?? []).flat().some((id) => articleOf(id).make === 'grill')
/** Everything in the room, in the feet of the shop. */
function draw(s: Store, trade: Trade, brand: Brand, all: Fixture[], seed: number): Kit {
  const k = new Kit()
  const roll = dice(seed)
  const c = (v: string) => roomPaint(v)
  const [floor, wall, trim, steel, dark, wood, pale] = [trade === 'hardware' ? '#b9b4aa' : '#ddd5c4', '#f3ecdc', brand.band, '#8f98a3', '#3a4152', '#b07a48', '#fff6e2'].map(c)
  const goods = [brand.band, brand.ink, '#e2603a', '#2f9c95', '#f2b43c', '#6a7fd6', '#7fae55', '#f4efe0'].map(c)
  const pick = () => goods[Math.floor(roll() * goods.length)]
  const [W, D, H] = [s.w / 2 - 0.35, s.d - BACK, s.high]
  const { u, w: gap, h } = s.door
  // the floor and the ceiling, and walls that are only seen from in here
  k.quad([-W, 0.3, -0.1], [W, 0.3, -0.1], [W, 0.3, -D], [-W, 0.3, -D], floor)
  k.quad([-W, H, -0.1], [W, H, -0.1], [W, H, -D], [-W, H, -D], pale)
  const tile = Math.max(6, s.w / 24)
  for (let x = -W + tile; x < W - 1; x += tile) k.s.line([x, 0.31, -0.4], [x, 0.31, -D])
  for (let z = tile; z < D - 1; z += tile) k.s.line([-W, 0.31, -z], [W, 0.31, -z])
  const sheet = (a: Point, b: Point, low: number, high: number, color: T.Color) => { k.quad([a[0], low, a[1]], [b[0], low, b[1]], [b[0], high, b[1]], [a[0], high, a[1]], color); k.s.line([a[0], low, a[1]], [b[0], low, b[1]]); k.s.line([a[0], high, a[1]], [b[0], high, b[1]]) }
  const run = (a: Point, b: Point) => { sheet(a, b, 0.3, H, wall); const e: Point = [a[0] === b[0] ? -Math.sign(a[0]) * 0.03 : 0, a[1] === b[1] ? (a[1] < -1 ? 0.03 : -0.03) : 0]; sheet([a[0] + e[0], a[1] + e[1]], [b[0] + e[0], b[1] + e[1]], H - 2.2, H - 1, trim) }
  run([-W, -D], [W, -D])
  run([-W, -0.35], [-W, -D])
  run([W, -0.35], [W, -D])
  const [l, r] = [u - gap / 2, u + gap / 2]
  run([-W, -0.35], [l, -0.35])
  run([r, -0.35], [W, -0.35])
  sheet([l, -0.35], [r, -0.35], h, H, wall)
  for (const x of [l, r]) k.quad([x, 0.3, 0], [x, 0.3, -0.35], [x, h, -0.35], [x, h, 0], dark)
  for (const [x, z] of [[-W, -D], [W, -D], [-W, -0.35], [W, -0.35]]) k.s.line([x, 0.3, z], [x, H, z])
  if (trade === 'fuel') {
    // a door for the staff, and a thin line of blue under it that nobody ever asks about
    const { u: at, w: wide, h: tall } = staffDoor(s)
    const back = -D + 0.02
    for (const e of [-1, 1]) k.box(at + e * (wide / 2 + 0.18), back + 0.1, 0.36, 0.3, 0.3, tall + 0.66, steel)
    k.box(at, back + 0.1, wide + 0.72, 0.3, tall + 0.3, tall + 0.66, steel)
    k.box(at, back + 0.06, wide, 0.14, 0.42, tall + 0.3, c('#8a5a36'))
    k.box(at, back + 0.14, wide * 0.7, 0.05, 0.7, 1.7, steel)
    k.box(at - wide * 0.36, back + 0.2, 0.22, 0.24, 3.5, 4.1, c('#e8b23a'))
    k.box(at, back + 0.07, wide, 0.16, 0.31, 0.41, neon('#3f9dff'))
    stationWalls(k, s, D, all, brand, seed)
  }
  // daylight in the windows beside the door
  const day = c('#cfe6ee')
  for (const [a, b] of [[-W + 1.5, l - 0.6], [r + 0.6, W - 1.5]]) for (let n = Math.max(0, Math.round((b - a) / 7)), i = 0; i < n; i++) k.quad([a + ((b - a) * i) / n + 0.2, 2, -0.42], [a + ((b - a) * (i + 1)) / n - 0.2, 2, -0.42], [a + ((b - a) * (i + 1)) / n - 0.2, h, -0.42], [a + ((b - a) * i) / n + 0.2, h, -0.42], day, true)
  // tubes under the ceiling
  const [nx, nz] = [Math.min(9, Math.max(1, Math.round(s.w / 18))), Math.min(8, Math.max(1, Math.round(s.d / 20)))]
  for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) k.box(((i + 0.5) / nx - 0.5) * s.w, -((j + 0.5) / nz) * s.d, 0.5, Math.min(8, (s.d / nz) * 0.6), H - 0.25, H - 0.05, neon('#fff2d0'))
  // a mat that says one is welcome, without letters
  k.box(u, -2.6, gap * 0.8, 3, 0.3, 0.36, trim)
  for (const f of all) {
    if (stationPiece(k, f, brand, seed) || standPiece(k, f, brand)) continue
    const [x0, z0] = [f.x - f.w / 2, f.z - f.d / 2]
    const [y, top] = [0.3, 0.3 + f.h]
    if (f.kind === 'till') {
      k.box(f.x, f.z, f.w, f.d, y, top - 0.2, trim)
      k.box(f.x, f.z, f.w + 0.3, f.d + 0.3, top - 0.2, top, wood)
      k.box(f.x + f.w * 0.22, f.z - 0.2, 1.3, 0.9, top, top + 0.35, dark)
      k.box(f.x + f.w * 0.22, f.z + 0.1, 1.2, 0.12, top + 0.3, top + 1.2, steel)
      if (!BREWS.includes(trade) && !cooks(trade)) for (let i = 0; i < 4; i++) k.box(f.x - f.w * 0.38 + i * 0.5, f.z + 0.6, 0.36, 0.36, top, top + 0.5 + (i % 2) * 0.15, pick())
      k.solid([[x0, z0], [x0 + f.w, z0], [x0 + f.w, z0 + f.d], [x0, z0 + f.d]], 0, top)
    } else if (f.kind === 'shelf' || f.kind === 'cooler') {
      const along = f.d > f.w
      const long = Math.max(f.w, f.d)
      const deep = Math.min(f.w, f.d)
      const put = (a: number, b: number, w: number, d: number, low: number, high: number, color: T.Color) => (along ? k.box(f.x + b, f.z + a, d, w, low, high, color) : k.box(f.x + a, f.z + b, w, d, low, high, color))
      const cold = f.kind === 'cooler'
      const rack = trade === 'hardware' && along
      const levels = rack ? 3 : 4
      const each = (f.h - 0.5) / levels
      const frame = cold ? c('#e9eef0') : rack ? c('#e2662c') : steel
      put(0, 0, long, deep, y, y + 0.4, frame)
      // a shelf has a back in the middle, one against the wall has it behind
      put(0, along ? 0 : -deep / 2 + 0.08, long, 0.14, y + 0.4, top, cold ? c('#bfe0ea') : pale)
      for (const e of [-1, 1]) put(e * (long / 2 - 0.1), 0, 0.2, deep, y, top, frame)
      for (let i = 1; i <= levels; i++) put(0, 0, long - 0.4, deep, y + 0.4 + i * each - 0.12, y + 0.4 + i * each, frame)
      if (cold) put(0, 0, long, deep, top, top + 0.5, trim)
      const n = Math.max(1, Math.round((long - 0.6) / (rack ? 4.4 : 3)))
      const w = (long - 0.6) / n
      for (let i = 0; i < levels; i++) for (let j = 0; j < n; j++) for (const e of along ? [-1, 1] : [1]) {
        if (roll() < 0.08) continue // sold
        const tall = (each - 0.3) * (0.55 + roll() * 0.4)
        const thick = (along ? deep / 2 : deep) - 0.35
        put(((j + 0.5) / n - 0.5) * (long - 0.6), along ? e * (thick / 2 + 0.12) : 0.1, w * 0.88, thick, y + 0.4 + i * each, y + 0.4 + i * each + tall, pick())
      }
      k.solid([[x0, z0], [x0 + f.w, z0], [x0 + f.w, z0 + f.d], [x0, z0 + f.d]], 0, top)
    } else if (f.kind === 'rack') {
      const along = f.d > f.w
      const long = Math.max(f.w, f.d)
      const put = (a: number, w: number, d: number, low: number, high: number, color: T.Color) => (along ? k.box(f.x, f.z + a, d, w, low, high, color) : k.box(f.x + a, f.z, w, d, low, high, color))
      for (const e of [-1, 1]) put(e * (long / 2 - 0.2), 0.16, 1.4, y, top, steel)
      put(0, long, 0.14, top - 0.14, top, steel)
      for (let a = -long / 2 + 0.9; a < long / 2 - 0.6; a += 0.8) put(a, 0.42, 1.5, top - 2.7 - roll() * 0.6, top - 0.3, pick())
      k.solid([[x0, z0], [x0 + f.w, z0], [x0 + f.w, z0 + f.d], [x0, z0 + f.d]], 0, top)
    } else if (f.kind === 'table') {
      k.drum(f.x, f.z, 0.2, y, top, dark, 8)
      k.drum(f.x, f.z, 1.5, top - 0.16, top, wood, 18)
      k.drum(f.x + 0.5, f.z + 0.85, 0.18, top, top + 0.5, pick(), 10)
      // chairs, which are pushed in as far as they go
      for (const e of [-1, 1]) { k.box(f.x, f.z + e * 2, 1.4, 1.4, y + 1.4, y + 1.6, trim); k.box(f.x, f.z + e * 2.65, 1.4, 0.16, y + 1.6, y + 3, trim); k.drum(f.x, f.z + e * 2, 0.12, y, y + 1.4, dark, 6) }
      k.solid([[f.x - 1.1, f.z - 2.7], [f.x + 1.1, f.z - 2.7], [f.x + 1.1, f.z + 2.7], [f.x - 1.1, f.z + 2.7]], 0, top)
    } else if (f.kind === 'screen') {
      // where they look, all evening: something bright between two curtains, or a stage of boards
      const deep = trade === 'theater'
      if (deep) k.box(f.x, f.z, f.w, f.d, y, y + 2.4, made('planks', '#b07a48', { turn: 90 }))
      const back = f.z - f.d / 2 + 0.06
      k.box(f.x, back, f.w, 0.12, y + 2.8, top, deep ? c('#4a2f6b') : neon('#f4ecd8', 0.8))
      if (!deep) { k.box(f.x - f.w * 0.18, back + 0.1, f.w * 0.16, 0.05, y + 3.4, y + 3.4 + (f.h - 3) * 0.6, neon('#6fa8b8', 0.8)); k.box(f.x + f.w * 0.16, back + 0.1, f.w * 0.3, 0.05, y + 3.4, y + 3.4 + (f.h - 3) * 0.3, neon('#d8864a', 0.8)) }
      for (const e of [-1, 1]) for (let i = 0; i < 4; i++) k.drum(f.x + e * (f.w / 2 - 0.45 - i * 0.85), back + 0.5, 0.46, y + (deep ? 2.4 : 0.3), top, c(i % 2 ? '#a82a34' : '#c43a3f'), 8)
      k.box(f.x, back + 0.6, f.w, 0.9, top - 1.4, top, c('#a82a34'))
      k.solid([[x0, z0], [x0 + f.w, z0], [x0 + f.w, z0 + f.d], [x0, z0 + f.d]], 0, deep ? y + 2.4 : top)
    } else if (f.face === 180) {
      // rows of folding seats that look at the back
      const n = Math.max(1, Math.round(f.w / 2.1))
      for (let i = 0; i < n; i++) { const x = x0 + ((i + 0.5) * f.w) / n; k.box(x, f.z, f.w / n - 0.3, f.d - 0.3, y + 1.2, y + 1.6, trim); k.box(x, f.z + f.d / 2 - 0.2, f.w / n - 0.3, 0.3, y + 1.6, top, trim) }
      for (let i = 0; i <= n; i++) k.box(x0 + (i * f.w) / n, f.z, 0.2, f.d, y, y + 2.3, dark)
      k.solid([[x0, z0], [x0 + f.w, z0], [x0 + f.w, z0 + f.d], [x0, z0 + f.d]], 0, top)
    } else {
      k.box(f.x, f.z, f.w, f.d, y + 1.3, y + 1.6, trim)
      k.box(f.x, f.z - f.d / 2 + 0.12, f.w, 0.2, y + 1.6, top, trim)
      for (const e of [-1, 1]) k.box(f.x + e * (f.w / 2 - 0.5), f.z, 0.2, f.d - 0.3, y, y + 1.3, dark)
      k.solid([[x0, z0], [x0 + f.w, z0], [x0 + f.w, z0 + f.d], [x0, z0 + f.d]], 0, top)
    }
  }
  // what is solid of the building itself
  const slab = (x: number, z: number, x1: number, z1: number, low: number, high: number) => k.solid([[x, z], [x1, z], [x1, z1], [x, z1]], low, high)
  slab(-s.w / 2, -s.d, s.w / 2, 0, -0.5, 0.3)
  slab(-s.w / 2, -s.d, s.w / 2, 0, H, s.top)
  slab(-s.w / 2, -s.d, s.w / 2, -D, 0, s.top)
  slab(-s.w / 2, -s.d, -W, 0, 0, s.top)
  slab(W, -s.d, s.w / 2, 0, 0, s.top)
  slab(-s.w / 2, -0.45, l, 0.1, 0, s.top)
  slab(r, -0.45, s.w / 2, 0.1, 0, s.top)
  slab(l, -0.45, r, 0.1, h, s.top)
  for (const o of s.rest) k.solid(o.outline, 0, o.high)
  return k
}

export function startStores(root: T.Object3D, hood: Neighborhood, sound: Sound, paper: string, tellPads: (pads: Pad[]) => void, kept: () => (Kept & { s: Store })[] = () => [], deliver: (what: Ride) => boolean = () => false) {
  const faces = snowy(new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide }), 0.8)
  const lines = pen(0.8)
  for (const m of [faces, lines]) stands(m, { on: 'foot', clear: 0.13 })
  const shadow = footShadow()
  const up = new Map<number, Up>()
  const rooms = new Map<number, Store | null>()
  let shops: Place[] = []
  let [to, item, aim]: [Place | null, ItemId | null, Up | null] = [null, null, null]
  /** Whose till one stands at, wherever one looks. */
  let atTill: Up | null = null
  /** Who one is in, how far along its front one stands, and what one sits on there. */
  let host: Up | null = null
  let [me, off] = [0, 0]
  let seat: { of: Up; at: Seat; table?: Chair } | null = null
  /** Whose door for the staff one is looking at. */
  let back: Up | null = null
  /** A chair one could sit down on. */
  let chair: Chair | null = null
  /** What one looks at on the floor of a shop that sells such things. */
  let shown: Ride | null = null
  const none = new Set<number>()
  /** A room behind the front of a building: it is no lump any more, and its doors are open. */
  const openUp = (id: number, on: boolean) => { hollowOut(id, on); hood.openShop(id, on) }
  let [asked, wait, look, asks, gone] = ['', 0, 0, 0, false]
  /** Where somebody was when one last looked around, and when. */
  let [was, then] = [hood.where(0, 0), -Infinity]

  /** What stands around the buildings of a tile, sorted by where it is, as they are drawn by. */
  const sorts = new WeakMap<Building[], Around>()
  const aroundIn = (c: ReturnType<Neighborhood['charts']>[number]) => { let a = sorts.get(c.buildings); if (!a) sorts.set(c.buildings, (a = sortedOf(c.buildings, c.areas, c.ways))); return a }
  /** Until when rooms may be worked out: each takes some milliseconds, and a street has many. Those that are left over are late, and have their turn in the next picture. */
  let [until, late] = [Infinity, false]
  const roomOf = (b: Building, c: ReturnType<Neighborhood['charts']>[number]) => {
    if (!rooms.has(b.id) && performance.now() > until) { late = true; return null }
    // that is as much as one picture has time for
    if (until < Infinity && b.trade && !rooms.has(b.id) && !sorts.has(c.buildings)) { aroundIn(c); until = 0; late = true; return null }
    if (!rooms.has(b.id)) rooms.set(b.id, b.trade && b.kind !== 'roof' && brandOf(b.trade, signOf(b)) ? roomIn(b.trade, rough(b, c.ways, aroundIn(c))) : null)
    return rooms.get(b.id)!
  }
  /** The doors of those that are closed, in the feet of their tile, once somebody has been close to them. */
  const shuts = new Map<number, Point | null>()
  /** The one that is right in front of somebody, if any. */
  function shutBy(x: number, z: number): { trade: Trade; id: number; name: string } | null {
    for (const c of hood.charts()) for (const b of c.buildings) {
      // its door is in one of its walls
      if (!b.trade || b.kind === 'roof' || Math.abs(b.outline[0][0] + c.at[0] - x) > 500 || Math.abs(b.outline[0][1] + c.at[1] - z) > 500 || offLine([...b.outline, b.outline[0]], x - c.at[0], z - c.at[1]) > 12 || roomOf(b, c) || !rooms.has(b.id)) continue
      if (!shuts.has(b.id)) { const r = rough(b, c.ways, aroundIn(c)); const f = brandOf(b.trade, signOf(b)) && r.shop; shuts.set(b.id, f ? turned(f.x, f.z, f.turn, [entryOf(f, baysAt(b, r)), 1]) : null) }
      const at = shuts.get(b.id)
      if (at && Math.hypot(at[0] + c.at[0] - x, at[1] + c.at[1] - z) < 6.5) return { trade: b.trade, id: b.id, name: brandOf(b.trade, signOf(b))!.name }
    }
    return null
  }
  /** Those around a spot, with where their door is. */
  function around(x: number, z: number, most: number) {
    const out: { b: Building; s: Store; door: Point; far: number; c: ReturnType<Neighborhood['charts']>[number] }[] = []
    for (const c of hood.charts()) for (const b of c.buildings) {
      if (!b.trade || Math.abs(b.outline[0][0] + c.at[0] - x) > most + 700 || Math.abs(b.outline[0][1] + c.at[1] - z) > most + 700) continue
      const s = roomOf(b, c)
      if (!s) continue
      const [p, q] = turned(s.x, s.z, s.turn, [s.door.u, 0])
      const door: Point = [p + c.at[0], q + c.at[1]]
      // from the door, or from anywhere in it
      const [u, v] = turned(0, 0, -s.turn, [x - c.at[0] - s.x, z - c.at[1] - s.z])
      const far = Math.min(Math.hypot(door[0] - x, door[1] - z), Math.hypot(Math.max(0, Math.abs(u) - s.w / 2), Math.max(0, v, -s.d - v)) + 40)
      if (far < most) out.push({ b, c, s: { ...s, x: s.x + c.at[0], z: s.z + c.at[1] }, door, far })
    }
    return out.sort((a, b) => a.far - b.far)
  }
  function pub(b: Building, s: Store, c: ReturnType<Neighborhood['charts']>[number]) {
    if (!isBar(b.trade)) return
    const [brand, f] = [brandOf(b.trade, signOf(b))!, rough(b, c.ways, aroundIn(c)).shop!]
    const [group, live] = [new T.Group(), new T.Group()]
    for (const g of [group, live]) g.rotation.y = (-s.turn * Math.PI) / 180
    root.add(group, live)
    const bar = openBar({
      id: b.id, kind: b.trade, brand, s, paper, sound, group, live, faces, lines, shadow, outside: pavementOf(b.trade, b.id, f, c), door: doorOf(f).u,
      solid(blocks) {
        openUp(b.id, !!blocks)
        dropLot(`store ${b.id}`)
        if (blocks) { const [x, z] = hood.scene(o.at); addGround(`store ${b.id}`, blocks, { x, z, turn: s.turn }) }
      },
    })
    const o: Up = { id: b.id, trade: b.trade, brand, s, at: hood.where(s.x, s.z), group, live, bar, spot: [s.x, s.z] }
    up.set(b.id, o)
  }
  function build(b: Building, s: Store) {
    const [trade, brand] = [b.trade!, brandOf(b.trade!, signOf(b))!]
    const hall = trade === 'bowling' ? hallOf({ ...s, d: s.d - BACK + 0.35 }) : null
    const all = hall?.all ?? furnish({ ...s, d: s.d - BACK + 0.35 }, trade, b.id % 9973)
    const kit = draw(s, trade, brand, all, b.id % 7919)
    if (hall) drawLanes(kit, hall, s, brand, s.d - BACK)
    openUp(b.id, true)
    staff({ id: b.id, trade, brand, s, all }, kit, s.d - BACK + 0.35, hall, false, b.bureau)
  }
  /** A room in something larger: what stands in it. */
  function keep(k: Kept & { s: Store }) {
    const kit = new Kit()
    fitOut(kit, k)
    staff(k, kit, k.s.d, null, true)
  }
  /** Puts it up, with whoever works there and all they need for it. d: how deep it is. */
  function staff({ id, trade, brand, s, all }: Kept & { s: Store }, kit: Kit, d: number, hall: ReturnType<typeof hallOf>, kept = false, below?: string) {
    const no = Math.abs(id)
    const drawn = meshOf(kit.s.arrays(), faces, lines, true) as T.Mesh[]
    drawn[0].customDepthMaterial = shadow
    for (const m of drawn) m.frustumCulled = false
    addGround(`store ${id}`, kit.blocks as Bare[], { x: s.x, z: s.z, turn: s.turn })
    const group = new T.Group().add(...drawn)
    const live = new T.Group()
    for (const g of [group, live]) g.rotation.y = (-s.turn * Math.PI) / 180
    const till = all[0]
    const person = buildPerson(paper, ((no % 89) + 1) / 91, undefined, { does: (['polish', 'count', 'sip', 'hips', 'fold'] as const)[no % 5], wears: 'apron', color: brand.band }, { least: TALL, lit: true })
    person.root.position.set(till.x, 0.3, till.z - 2.4)
    person.root.rotation.y = Math.PI
    live.add(person.root)
    const say = (text: string, high: number, x: number, y: number, z: number) => { for (const way of [1, -1]) { const o = board(text, high, brand.ink, brand.band); o.position.set(x, y, z + way * 0.03); if (way < 0) o.rotation.y = Math.PI; live.add(o) } }
    say(ITEMS.plug.trades.includes(trade as never) && shopping(story()) ? 'SPARK PLUGS: ASK HERE' : 'PAY HERE, PLEASE', 0.8, till.x, Math.min(s.high - 0.7, 8.2), till.z)
    for (const o of standCards(all, brand)) live.add(o)
    if (trade === 'fuel' && !kept) { const o = board('STAFF ONLY', 0.56, '#3a4152', '#fff6e2'); o.position.set(staffDoor(s).u, 5.5, -s.d + BACK + 0.2); live.add(o) }
    const names = kept ? [] : AISLES[trade] ?? []
    const lanes = [...new Set(all.filter((f) => f.kind !== 'till' && f.kind !== 'brew' && f.d > f.w).map((f) => f.x))].sort((p, q) => p - q)
    const front = Math.max(...all.filter((f) => f.kind !== 'brew' && f.d > f.w).map((f) => f.z + f.d / 2))
    if (s.high > 9) for (let i = 0; i < Math.min(names.length, lanes.length); i++) say(names[i], 1, lanes[Math.floor((i * lanes.length) / Math.min(names.length, lanes.length))], s.high - 1.3, front + 0.3)
    // the till is to the left of whoever works there, and the machine to their right
    const bench: Bench = { at: (p, q) => [till.x + p, till.z + q], turn: Math.PI, high: 0.3 + till.h, floor: 0.3, rear: -till.d / 2, front: till.d / 2, from: -till.w / 2 + 0.5, to: till.w / 2 - 0.5, stand: -2 }
    const brews = BREWS.includes(trade) ? machine() : undefined
    if (brews) {
      bench.machine = [-Math.max(0.95, till.w / 2 - 1.2), -0.68]
      brews.root.position.set(till.x + bench.machine[0], bench.high, till.z + bench.machine[1])
      live.add(brews.root)
    }
    const stove = cooks(trade) ? hob() : undefined
    if (stove) {
      bench.hob = [-Math.max(0.95, till.w / 2 - 1.2), -0.62]
      stove.position.set(till.x + bench.hob[0], bench.high, till.z + bench.hob[1])
      stove.rotation.y = Math.PI
      live.add(stove)
    }
    // on the side of the till where there is some room
    bench.room = [bench.from + 0.6, Math.max(bench.from + 0.6, till.w * 0.22 - 1.6)]
    const serving = startServing(live, sound)
    serving.lights(bench)
    let ways: Ways | null = null
    root.add(group, live)
    const o: Up = { id, trade, brand, s, ...(kept && { kept: true as const }), below, at: hood.where(s.x, s.z), group, live, spot: [s.x, s.z], alley: hall ? startAlley({ hall, s, live, sound, id, paper }) : undefined, desk: { made: drawn.map((m) => m.geometry), person, till, aim: { x: 0, y: 0, z: 0, mid: 4.6 }, talk: 0, wave: 0, said: 0, serving, bench, brews, chairs: placesOf(all), ways: () => (ways ??= waysIn({ w: s.w, d }, blocks(all))), rides: all.flatMap((f) => (f.ride ? [{ ...f, ride: f.ride }] : [])), stands: brews || stove ? [] : [0, 1, 2, 3].map((i) => i * 0.5 - till.w * 0.38) } }
    up.set(id, o)
  }
  function drop(o: Up) {
    if (seat?.of === o) seat = null
    o.alley?.dispose()
    if (o.desk) { o.desk.serving.dispose(); if (o.desk.brews) scrapped(o.desk.brews.root); o.desk.person.dispose(); o.desk.person.root.removeFromParent(); o.desk.made.forEach((g) => g.dispose()) } else o.bar.dispose()
    o.group.removeFromParent()
    o.live.removeFromParent()
    scrap(o.live)
    dropLot(`store ${o.id}`)
    litRoom(`store ${o.id}`, null)
    if (!o.kept) openUp(o.id, false)
    up.delete(o.id)
  }
  const pave = () => tellPads([...up.values()].filter((o) => !o.kept).map((o) => { const [x, z] = turned(o.spot[0], o.spot[1], o.s.turn, [0, -o.s.d / 2]); return { at: hood.where(x, z), turn: o.s.turn, half: o.s.w / 2 + 1, deep: o.s.d / 2 + 3 } }))
  const local = (o: Up, x: number, z: number) => turned(0, 0, -o.s.turn, [x - o.spot[0], z - o.spot[1]])
  const holds = (o: Up, x: number, z: number) => { const [u, v] = local(o, x, z); return Math.abs(u) < o.s.w / 2 && v < 0 && v > -o.s.d }

  /** Where the door for the staff is, and a step into the shop from it. */
  const behind = (o: Up, off = 0) => turned(o.spot[0], o.spot[1], o.s.turn, [staffDoor(o.s).u, -o.s.d + BACK + off])
  /** The gas station over a Bureau, if its street is here. */
  function station(id: string) {
    for (const c of hood.charts()) for (const b of c.buildings) if (b.bureau === id) { const s = roomOf(b, c); return { b, c, s: s && { ...s, x: s.x + c.at[0], z: s.z + c.at[1] } } }
    return null
  }
  /** The way to where somebody sits: past the tables, and then up to it from the side. */
  function tableOf(o: Up): Table | undefined {
    if (seat?.of !== o || !seat.table || !o.desk) return undefined
    const [t, { till, ways }] = [seat.table, o.desk]
    const path = wayTo(ways(), [till.x, till.z - 2.4], t)
    return path ? { path, spot: t.spot, high: 0.3 + t.high } : undefined
  }
  /** What is on the list of a shop: what one came for, who needs a home, and what is out today. */
  function rows(o: Up, first: Ride | null = null): Row[] {
    if (!o.desk) return []
    const [s, { cash }, now, d] = [story(), purse(), clock(), o.desk]
    const short = (price: number) => (cash < price ? `$${price - cash} short` : '')
    const sold = (price: number, what: string) => { d.talk = 3.5; sound.coin(); note(`${what}  -$${price}`, 'coin') }
    const next = (all: string[]) => all[d.said++ % all.length]
    const out: Row[] = []
    if (item && ITEMS[item].trades.includes(o.trade as never)) {
      const [id, { name, price }] = [item, ITEMS[item]]
      out.push({ key: 'item', name: `A ${name.toLowerCase()}`, mark: 'What you came for', say: 'For the leaf blower at home. It is what is missing', price: `$${price}`, each: price, most: 1, shot: 'a:plug', no: short(price) && `${short(price)}. The computer at home has work`, buy() {
        if (!deed({ do: 'fetch', item: id })) return null
        item = null
        sold(price, `One ${name.toLowerCase()}`)
        d.serving.order(packed('plug', 1), d.person, d.bench, me - d.till.x, d.stands, tableOf(o))
        return { says: 'For a leaf blower? In this town? You are the third one this week. The other two have not come back.' }
      } })
    }
    for (const pet of o.trade === 'pets' ? ALL_PETS : []) if (!s.pets.includes(pet)) {
      const { name, price, say } = PETS[pet]
      out.push({ key: pet, name, mark: 'Needs a home', say: `${say}. The money is for the vet`, price: `$${price}`, each: price, most: 1, shot: `a:${pet}`, no: short(price), buy() {
        if (!deed({ do: 'adopt', pet })) return null
        sold(price, name)
        if (pet === 'dog') sound.bark(); else sound.purr()
        return { says: pet === 'dog' ? 'He has packed already. We will bring him to your yard.' : 'She has looked at you, and she will allow it. You find her at home.' }
      } })
    }
    // what one stood in front of comes first
    for (const ride of [...new Set(d.rides.map((f) => f.ride))].sort((p, q) => +(q === first) - +(p === first))) {
      const { name, price, say, top } = RIDES[ride]
      const have = s.rides.includes(ride)
      out.push({ key: ride, name, ...(ride === first && { mark: 'The one you looked at' }), say: `${say} Up to ${Math.round(top * 0.6818)} mph`, price: `$${price.toLocaleString('en-US')}`, each: price, most: 1, shot: `r:${ride}`, no: have ? 'You have this one already. It is in your garage' : short(price), buy() {
        if (!deed({ do: 'buy', ware: ride })) return null
        sold(price, name)
        sound.door()
        return { says: deliver(ride) ? 'It is outside at the curb, with the key in it. Mind the first corner.' : 'The key is yours. It is in your garage whenever you want it.' }
      } })
    }
    const at = shopNumber(o.id)
    for (const id of stockNow(o.trade, at, now)) {
      const [a, room] = [articleOf(id), roomFor(s, id)]
      const no = room ? short(a.price) : a.kind === 'wear' ? 'You have one already' : a.kind === 'home' ? 'You have more boxes at home than home' : 'keeps' in a && s.bag[id] ? 'You have one already. One is enough' : 'Your bag is full'
      out.push({ key: id, name: a.name, say: a.kind === 'wear' && !no ? `${a.say} You put it on right away.` : a.say, price: `$${a.price}`, each: a.price, most: Math.max(1, Math.min(room, Math.floor(cash / a.price))), shot: `a:${id}`, no, buy(many) {
        if (!deed({ do: 'shop', trade: o.trade, at, what: id, many })) return null
        d.talk = 3.5
        sound.coin()
        const made = cupOf(id) ?? mealOf(id)
        d.serving.order(made ?? packed(id, many), d.person, d.bench, me - d.till.x, d.stands, tableOf(o))
        // what is made here is worth a look, and the list is in the way of it
        if (made) return note(`${a.name}  -$${a.price}`, 'coin'), { leave: true }
        return { says: next(d.said % 2 ? SOLD : SOLD_AS[a.kind] ?? SOLD) }
      } })
    }
    return out
  }
  /** Looks for a shop that has what a quest needs. */
  function errand(eyes: Eyes) {
    item = shopping(story())
    if (!item) return void (to = null)
    const w = hood.where(eyes.x, eyes.z)
    const [e, s] = [w.e, w.s].map((n) => Math.round(n / 4) * 4)
    // the map around a place comes in bit by bit, so it is asked again now and then
    if (asked !== `${e} ${s}` || (wait -= 0.5) < 0) {
      asked = `${e} ${s}`
      wait = ++asks > 4 ? 90 : 6
      call<Place[]>('GET', `/api/world/shops?e=${e}&s=${s}`).then((all) => { if (!gone) shops = all }, (o: Error) => console.warn('No shops:', o.message))
    }
    const trades: string[] = ITEMS[item].trades
    // a shop that is all about such things is worth a longer drive than one that may have it
    const away = (p: Place) => { const [x, z] = hood.scene(p.at); return Math.hypot(x - eyes.x, z - eyes.z) * (trades.indexOf(p.trade) ? 20 : 1) }
    const left = shops.filter((p) => trades.includes(p.trade) && !none.has(p.id)).sort((p, q) => away(p) - away(q))
    const next = left[0] ?? null
    // no running from one to the other: the one that was chosen stays, unless another is a lot closer
    if (!to || none.has(to.id) || (next && away(next) < away(to) * 0.6)) to = next
  }
  /** The door of the shop one is on the way to, once its building is there. */
  function doorTo(): Point | null {
    if (!to) return null
    const [x, z] = hood.scene(to.at)
    for (const c of hood.charts()) for (const b of c.buildings) {
      // on the map a building has eight numbers, one for each part it may have
      if (Math.floor(b.id / 8) !== to.id && !(Math.abs(b.outline[0][0] + c.at[0] - x) < 900 && inside(b.outline, x - c.at[0], z - c.at[1]))) continue
      const s = roomOf(b, c)
      if (!s || !ITEMS[item!].trades.includes(b.trade as never)) { none.add(to.id); return null }
      const [p, q] = turned(s.x, s.z, s.turn, [s.door.u, 1])
      return [p + c.at[0], q + c.at[1]]
    }
    return null
  }
  let door: Point | null = null
  let shut: ReturnType<typeof shutBy> = null
  let heard: { near: number; open: number; tune: number; crowd: number } | null = null
  return {
    tick(eyes: Eyes, seconds: number, streams: boolean) {
      if ((look -= seconds) < 0) {
        look = 0.5
        errand(eyes)
        const now = performance.now()
        const [x0, z0] = hood.scene(was)
        const past = Math.hypot(eyes.x - x0, eyes.z - z0) > PAST * Math.min(5, (now - then) / 1000)
        ;[was, then] = [hood.where(eyes.x, eyes.z), now]
        // those that are known already still go when one leaves them
        ;[until, late] = [past ? -Infinity : now + 2, false]
        shut = streams && !host && !past ? shutBy(eyes.x, eyes.z) : null
        door = doorTo()
        const near = streams ? around(eyes.x, eyes.z, LEAVE) : []
        until = Infinity
        if (late && !past) look = 0
        let moved = false
        const rooms = streams ? kept().map((k) => ({ k, far: Math.hypot(k.s.x - eyes.x, k.s.z - eyes.z) })) : []
        for (const o of [...up.values()]) if (o.kept && !rooms.some((r) => r.k.id === o.id && r.far < KEPT_LEAVE)) drop(o)
        const closest = rooms.filter((r) => r.far < KEPT_CALL && !up.has(r.k.id)).sort((p, q) => p.far - q.far)[0]
        if (closest) keep(closest.k)
        for (const o of [...up.values()]) if (!o.kept && !near.some((n) => n.b.id === o.id)) drop(o), (moved = true)
        const next = past ? undefined : near.find((n) => n.far < CALL && !up.has(n.b.id))
        const many = [...up.values()].filter((o) => !o.kept).length
        if (next && many >= ATONCE) {
          const last = near.filter((n) => up.has(n.b.id)).at(-1)
          if (last && last.far > next.far + 60) drop(up.get(last.b.id)!), (moved = true)
        }
        if (next && [...up.values()].filter((o) => !o.kept).length < ATONCE) (isBar(next.b.trade) ? pub(next.b, next.s, next.c) : build(next.b, next.s)), (moved = true)
        if (moved) pave()
      }
      aim = atTill = chair = back = shown = null
      heard = null
      host = [...up.values()].find((o) => holds(o, eyes.x, eyes.z)) ?? null
      for (const o of up.values()) {
        const spot = hood.scene(o.at)
        if (spot[0] !== o.spot[0] || spot[1] !== o.spot[1]) { o.spot = spot; moveLot(`store ${o.id}`, { x: spot[0], z: spot[1], turn: o.s.turn }) }
        o.group.position.set(spot[0], 0, spot[1])
        o.live.position.set(spot[0], lift(...spot), spot[1])
        if (!o.kept) litRoom(`store ${o.id}`, { x: spot[0], z: spot[1], y: o.live.position.y + 0.3, turn: o.s.turn, half: o.s.w / 2 - 0.3, deep: o.s.d - BACK, high: o.s.high })
        const [u, v] = local(o, eyes.x, eyes.z)
        const in_ = o === host
        if (in_) [me, off] = seat?.table ? [seat.at.x, seat.at.z] : [u, v]
        if (o.bar) {
          const now = o.bar.tick({ spot, eyes, u, v, inside: in_, walled: !!host && !in_, seconds })
          if (now && now.near > (heard?.near ?? 0)) heard = now
          if (in_ ? o.bar.aimed() : !!o.bar.aimed() && !host) aim = o
          continue
        }
        const d = o.desk
        o.alley?.tick(seconds, { u, v, inside: in_, ground: lift(...spot) })
        // people are put on the land by the graphics card, and the signs aren't
        d.person.root.position.y = 0.3 - lift(...turned(spot[0], spot[1], o.s.turn, [d.person.root.position.x, d.person.root.position.z]))
        d.talk = Math.max(0, d.talk - seconds)
        if (!in_) d.serving.finish()
        const busy = d.serving.walk(seconds)
        const turn = in_ ? Math.atan2(d.till.x - u, d.till.z - 2.4 - v) : Math.PI
        const p = d.person.root
        let pace = busy ?? 0
        if (busy === null) {
          // back to where they stand, from wherever they made it
          const [dx, dz] = [d.till.x - p.position.x, d.till.z - 2.4 - p.position.z]
          const far = Math.hypot(dx, dz)
          if (far > 0.05) { pace = Math.min(3, far * 3); p.position.x += (dx / far) * Math.min(far, pace * seconds); p.position.z += (dz / far) * Math.min(far, pace * seconds) }
          p.rotation.y += Math.atan2(Math.sin(turn - p.rotation.y), Math.cos(turn - p.rotation.y)) * Math.min(1, seconds * 5)
        }
        d.person.stride(seconds, pace > 0.3 ? pace : 0, true)
        if (busy !== null) d.serving.tick()
        if (d.brews) d.brews.hopper.position.x = d.serving.grinds() ? Math.sin(performance.now() * 0.09) * 0.016 : 0
        if ((d.wave = Math.max(0, d.wave - seconds))) d.person.wave(seconds)
        if (d.talk && busy === null) d.person.talk(true)
        const [x, z] = turned(spot[0], spot[1], o.s.turn, [d.till.x, d.till.z - 2.4])
        Object.assign(d.aim, { x, z })
        if (in_ && Math.hypot(d.till.x - u, d.till.z - v) < 13) atTill = o
        if (in_ && !seat && o.below) {
          const [x, z] = behind(o)
          if (lookedAt(eyes, [{ x, y: 0, z, mid: 4.4, reach: 8 }], 8, () => true, 0.8)) { back = o; continue }
        }
        if (in_ && seat?.of === o) aim = o
        else if (in_ && lookedAt(eyes, [{ ...d.aim, reach: 12 }], 12, () => true, 0.8)) aim = o
        else if (in_ && d.rides.length) {
          const close = d.rides.filter((f) => beside(f, u, v) < 5).map((f) => { const [x, z] = turned(spot[0], spot[1], o.s.turn, [f.x, f.z]); return { f, x, y: 0, z, mid: 2.6, reach: 20, in: true } })
          shown = lookedAt(eyes, close, 20, () => true, 0.7)?.f.ride ?? null
        } else if (in_ && !seat && STOCK[o.trade]) {
          const close = d.chairs.filter((q) => Math.hypot(q.x - u, q.z - v) < 6).map((q) => { const [x, z] = turned(spot[0], spot[1], o.s.turn, [q.x, q.z]); return { q, x, y: 0, z, mid: 2.4, reach: 7, in: true } })
          chair = lookedAt(eyes, close, 7, () => true, 0.86)?.q ?? null
        }
      }
      sound.bar(heard)
    },
    /** Whether that is in a shop, and which one. */
    within: (x: number, z: number) => [...up.values()].find((o) => holds(o, x, z))?.brand.name ?? null,
    /** The one somebody is in, for the map to remember. */
    visited: (x: number, z: number): Visited | null => { const o = [...up.values()].find((o) => holds(o, x, z)); return o ? { id: `shop ${o.id}`, name: o.brand.name, trade: o.trade, at: o.at } : null },
    /** Something to drink that waits for whoever is there, if nothing else is looked at more. */
    ready(): Served | null { return !host ? null : host.bar ? host.bar.ready() : host.desk!.serving.near(me, off) },
    /** Bowling: whether one has a ball in one's hands, whether walking to the side turns it instead, and what the view is narrowed by. */
    laden: () => !!host?.alley?.full(),
    swings: (right: number) => !!host?.alley?.swings(right),
    zoom: () => host?.alley?.zoom() ?? 1,
    /** The button is let go of, or the key. */
    lets: (key = false) => void host?.alley?.lets(key),
    /** What is in one's hands there. As for a glass: see holding.ts. */
    play(seconds: number, at: Eye, scene: T.Object3D, visible: boolean, who: Person | null, raised: number) { for (const o of up.values()) o.alley?.play(seconds, at, scene, visible && o === host, who, raised, o.s.turn) },
    /** One's own game of bowling, for whoever is near, and theirs. */
    word: () => [...up.values()].map((o) => o.alley?.word()).find((w) => !!w),
    bowlers(all: Bowler[], seconds: number) { for (const o of up.values()) o.alley?.follow(all, seconds, lift) },
    /** Where one sits, in the scene. */
    seat(): { x: number; y: number; z: number; yaw: number; lie: boolean; wet: boolean; /** How far one looks down from there. */ look: number; eye?: undefined } | null {
      const at = seat && seat.of === host ? (seat.table ? seat.at : seat.of.bar?.seat()) : null
      if (!at) return null
      const { spot, s } = seat!.of
      const [x, z] = turned(spot[0], spot[1], s.turn, [at.x, at.z])
      return { x, z, y: 0.3 + at.y - 2.1 + (2.75 * wishes().tall) / 5.8, yaw: Math.PI - ((at.face + s.turn) * Math.PI) / 180, lie: false, wet: false, look: -0.4 }
    },
    /** Whether one could order something right now. */
    sells: () => !!aim && !aim.bar && !host?.desk?.serving.busy(),
    /** Gets up. Gives back where to stand, if it is not where one sat: next to a table, and not in it. */
    rise(): Point | null {
      const [of, at, t] = [seat?.of, seat?.at, seat?.table]
      of?.bar?.rise()
      seat = null
      return of && t ? turned(of.spot[0], of.spot[1], of.s.turn, [t.x + (t.x > 0 ? -2.5 : 2.5), at!.z]) : null
    },
    /** Takes what waits. */
    pick(): { is: Served; from: T.Vector3; turn: number } | null {
      const is = this.ready()
      const from = is && (host!.bar ?? host!.desk!.serving).take(is)
      return from && { is: is!, ...from }
    },
    /** What was packed here for whoever is here, once it is ready. */
    handed(): { is: Served; from: T.Vector3; turn: number } | null {
      const serving = host?.desk?.serving
      const is = serving?.packed(me, off)
      const from = is && serving!.take(is)
      return from ? { is, ...from } : null
    },
    hint(): { say: string; hint: string } | null {
      if (back) return { say: 'Staff only', hint: letsDown() ? 'E to go in. There are stairs' : 'locked. Something hums, a long way down' }
      const bowls = host?.alley?.hint()
      if (bowls) return bowls
      const serving = host?.desk?.serving
      const [made, waits] = [serving?.busy(), serving && this.ready()]
      if (made) return { say: made.name, hint: 'On its way. E to have it now' }
      if (waits) return { say: waits.name, hint: 'E to pick it up' }
      if (chair) return { say: 'A chair', hint: 'E to sit down. They bring it to you' }
      if (shown) {
        const { name, price } = RIDES[shown]
        return { say: `${name}, $${price.toLocaleString('en-US')}`, hint: story().rides.includes(shown) ? 'You have one of these already' : 'E to talk about it' }
      }
      if (!aim) return shut && { say: shut.name, hint: `Closed. ${whySaid(shut)}` }
      if (seat?.table) return { say: aim.brand.name, hint: 'E to order' }
      if (aim.bar) return aim.bar.hint()
      const need = item && ITEMS[item].trades.includes(aim.trade as never) ? ITEMS[item] : null
      return { say: aim.brand.name, hint: need ? `E to ask for a ${need.name.toLowerCase()}` : rows(aim).length ? `E to see what they have` : 'E to ask for something' }
    },
    key(code: string): boolean {
      if (host?.alley?.key(code)) return true
      if (code !== 'KeyE') return false
      if (back) {
        if (letsDown()) return sound.door(), toBureau(back.below!, true), true
        sound.rattle()
        note('Locked. It says staff only, and it means it')
        return true
      }
      if (host?.desk?.serving.busy()) return host.desk.serving.finish(), true
      if (chair && host) return (seat = { of: host, at: chair, table: chair }), sound.click(), true
      const first = shown
      const o = aim ?? (first ? host : null)
      if (!o && shut) return sound.rattle(), true
      if (!o) return false
      if (o.bar) { const done = o.bar.key(code); if (!seat && o.bar.seat()) seat = { of: o, at: o.bar.seat()! }; return done }
      const d = o.desk
      d.talk = 3
      if (!rows(o).length) return speak(`Somebody at ${o.brand.name}`, [said(o.brand)]), true
      sound.click()
      openTill({
        name: o.brand.name, band: o.brand.band, ink: o.brand.ink, says: item && ITEMS[item].trades.includes(o.trade as never) ? 'You look like somebody with a leaf blower. What can I do?' : said(o.brand),
        rows: () => rows(o, first), here: () => up.get(o.id) === o && (atTill === o || seat?.of === o || (host === o && d.rides.some((f) => f.ride === first && beside(f, me, off) < 7))),
        tick: (what) => (what === 'no' ? sound.tock(0.4) : sound.click()),
      })
      return true
    },
    /** Whoever stands behind the counter right in front of one, to be given something. */
    keeper(): ((what: ArticleId) => string) | null {
      const d = aim?.desk
      if (!d) return null
      return (what) => { d.talk = 4; d.wave = 1.6; return THANKS[what as 'posies'] ?? 'They do not know what to say' }
    },
    /** Where to go for a quest. */
    where: (): Point[] => (door ? [door] : to && !quiet('plug') ? [hood.scene(to.at)] : []),
    /** The way down to a Bureau: the door of its shop, and for whoever is in there the one at the back. Null while its street isn't here. */
    wayDown(id: string): Point | 'none' | null {
      const o = [...up.values()].find((q) => q.below === id)
      if (o && o === host) return behind(o, 1)
      const at = station(id)
      if (!at) return null
      return at.s ? turned(at.s.x, at.s.z, at.s.turn, [at.s.door.u, 1]) : 'none'
    },
    /** Where somebody comes out who has come up the stairs of one, with the shop around them, or null if nobody gets into that one. */
    wayUp(id: string): { x: number; z: number; turn: number } | null {
      const at = station(id)
      if (!at?.s) return null
      if (!up.has(at.b.id)) { const far = [...up.values()].filter((o) => !o.kept); if (far.length >= ATONCE) drop(far[0]); build(at.b, at.s); pave() }
      const [x, z] = behind(up.get(at.b.id)!, 2.6)
      return { x, z, turn: at.s.turn }
    },
    /** Where the doors around here are, for looking after them while this is being built. */
    doors: (x: number, z: number, most = 3000) => around(x, z, most).map(({ b, door, s }) => ({ id: b.id, trade: b.trade, door, turn: s.turn, w: Math.round(s.w), d: Math.round(s.d) })),
    /** And every front there is, open or not. */
    fronts: (x: number, z: number, most = 1500) => hood.charts().flatMap((c) => c.buildings.flatMap((b) => { const r = b.trade && b.kind !== 'roof' && brandOf(b.trade, signOf(b)) && rough(b, c.ways, aroundIn(c)); const f = r && r.shop; if (!f) return []; const [p, q] = turned(f.x, f.z, f.turn, [entryOf(f, baysAt(b, r)), 0]); const door: Point = [p + c.at[0], q + c.at[1]]; return [{ id: b.id, trade: b.trade, door, turn: f.turn, w: Math.round(f.w), d: 0, open: !!roomOf(b, c), far: Math.hypot(door[0] - x, door[1] - z) }] })).filter((o) => o.far < most).sort((p, q) => p.far - q.far),
    /** Those that are drawn right now, for the same. */
    rooms: () => [...up.values()],
    shift([x, z]: Point) { if (door) door = [door[0] - x, door[1] - z]; for (const o of up.values()) o.spot = [NaN, NaN] },
    dispose() {
      gone = true
      for (const o of [...up.values()]) drop(o)
      for (const m of [faces, lines, shadow]) m.dispose()
    },
  }
}
