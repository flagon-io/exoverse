/**
 * The rules of the story as plain data, for every program that has to know them: this client, the server in Go, and whatever else gets
 * written. They are kept here, in TypeScript, and `npm run content` writes them to internal/content/content.json.
 */
import { ACROSS, ALOFT, DOCKS, HOMEWARD, LEAGUE, LEAGUES, OVER_LAND, RISES, SINKS, TIMES } from '../space/calling'
import { EARNED, MOST } from '../story/deeds'
import { ALL_FLUIDS, FLUIDS, REACHES, TANK } from '../things/fluids'
import { CROPS, GROUND, HANDFULS, INSIDE, THIRSTY, WET } from '../things/garden'
import { ALL_GOODS, GOODS } from '../things/goods'
import { LETTERS } from '../story/mail'
import { HOURLY, ITEMS, ORDERS, TIRED, WARES, WORK } from '../story/money'
import { LEFT, MINE } from '../lab/mine'
import { MEAL, WANTS } from '../lab/mother'
import { NEEDS } from '../home/needs'
import { IDEAS, PAGES } from '../story/notebook'
import { RING } from '../lab/ring'
import { PETS } from '../people/pets'
import { POST, SHELF } from '../things/shop'
import { THIN, TAPS } from '../story/taps'
import { ALL_BOUGHT, ALL_GEAR, ALL_STORES, boutiqueOf, GEAR_HERE, GRACE, OUT, SLOTS } from '../things/boutiques'
import { ALL_ARTICLES, articleOf, ATONCE, BAG, OUT as SHOWN, SHOPS, STOCK, TRADING } from '../things/stock'
import { BINS, DRAWERS, ERRANDS, PARTS, POCKETS, QUESTS, ROOM, START_CASH } from '../story/story'
import { A_DAY, LAGS, PAYS, SEASONS } from '../season/calendar'
import { AFTER, ENOUGH, EVENING, TONIGHT } from '../story/evening'
import { ACTS } from '../story/episodes'
import { LEARN } from '../lore/learnt'
import { TOLD } from '../lore/tellers'
import { RECORDS } from '../story/records'
import { achievements } from '../story/achievements'
import { CARRIED, DOORS, FAR, RING_OF } from '../space/range'
import { ENGINES } from '../space/warp'

const list = <K extends string, V extends object>(o: Record<K, V>) => (Object.keys(o) as K[]).map((id) => ({ id, ...o[id] }))
export const content = () => ({
  version: 1,
  limits: { pockets: POCKETS, room: ROOM, bins: BINS, tank: TANK, stone: MOST, drawers: DRAWERS.most, start: START_CASH, hourly: HOURLY, tired: TIRED },
  /** What only counts when it really happened, and not because somebody says so. */
  earned: EARNED.source,
  goods: ALL_GOODS.map((id) => ({ id, ...GOODS[id] })),
  parts: list(PARTS),
  /** Another row of drawers in the lab. */
  drawers: DRAWERS.cost,
  reaches: REACHES,
  fluids: ALL_FLUIDS.map((id) => ({ id, ...FLUIDS[id] })),
  errands: ERRANDS.map(([good, many, why]) => ({ good, many, why })),
  letters: LETTERS.map(({ shows: _, ...l }) => l),
  /** The most that one piece of each kind of work pays, what there is to buy, and what people order. */
  work: WORK,
  wares: WARES,
  items: ITEMS,
  orders: ORDERS,
  /** The shop on the computer: what it has, and how much of it one can have on the way, own and put up. */
  shelf: SHELF,
  post: POST,
  /** Who lives at a shop for pets, until somebody takes them home. */
  pets: PETS,
  /** The stores on Exo: how much of it is out on a day, where it goes, and what it costs, in money or in goods. */
  boutiques: { stores: ALL_STORES, out: OUT, grace: GRACE, slots: Object.fromEntries(Object.entries(SLOTS).map(([k, v]) => [k, v.many])), /** and what a shop on the earth has as well, for how much */ here: Object.fromEntries(ALL_GEAR.map((id) => [id, GEAR_HERE[id].price])), wares: ALL_BOUGHT.map((id) => { const { store, slot, price = 0, cost = {} } = boutiqueOf(id); return { id, store, slot, price, cost } }) },
  /** The shops on the earth: what each trade has on any day and what by turns, how much of it is out, and what one can carry. is: what of the Heap or of the boutiques it really is. */
  stock: { out: SHOWN, bag: BAG, atonce: ATONCE, shops: SHOPS, trades: TRADING.map((trade) => { const [always, some] = STOCK[trade]!; return { trade, always, some } }), articles: Object.fromEntries(ALL_ARTICLES.map((id) => { const a = articleOf(id); return [id, { price: a.price, kind: a.kind, ...('keeps' in a && { keeps: true }), ...('is' in a && { is: a.is }) }] })) },
  /** The seasons: from when to when, what a find pays, how many of them on a day, and after how many there is something to keep. */
  seasons: { pays: PAYS, day: A_DAY, lags: LAGS, all: SEASONS.map(({ id, from, to, gifts }) => ({ id, from, to, gifts: gifts.map(([many, what]) => ({ many, what })) })) },
  /** The moon mine: what is repaired in it, one after the other, and what fills the crate from then on. */
  mine: { left: LEFT, repairs: MINE },
  /** The ring in the lab: what is missing of it, one after the other. */
  ring: RING,
  /** The garden: how much of ten grows without water, how long that lasts in seconds, and what there is to sow. */
  garden: { wet: WET, thirsty: THIRSTY, ground: GROUND, handfuls: HANDFULS, inside: INSIDE, crops: CROPS.map(({ letter, name, each, look, high, days, herb }) => ({ letter, name, each, look, high, days, herb })) },
  /** Mother: what she wants, and how long a meal lasts her. */
  mother: { wants: WANTS, meal: MEAL },
  /** The notebook: what is written in it after which quest, and which two pages make an idea. */
  notebook: { pages: PAGES, ideas: IDEAS },
  /** The lines from the thin spots, by how good a tap is. */
  taps: THIN.map((id) => ({ id, name: TAPS[id].name, gives: TAPS[id].gives, levels: TAPS[id].levels })),
  /** How long the ship takes when it is called: see calling.ts. */
  calling: { leagues: LEAGUES, times: TIMES, land: OVER_LAND, across: ACROSS, homeward: HOMEWARD, aloft: ALOFT, rises: RISES, sinks: SINKS, of: LEAGUE, docks: DOCKS, engines: ENGINES, rings: RING_OF, doors: DOORS, carried: CARRIED, far: FAR },
  /** What there is to find out about everybody else, and how often it counts. */
  lore: LEARN,
  /** Who tells a comic, and after which quest each of its chapters. */
  tellers: TOLD,
  /** The last evening: whether there is one yet, what has to have happened before each part of it, which quest comes before all of it, and how many places it takes. */
  evening: { on: TONIGHT.on, hours: EVENING, after: AFTER, enough: ENOUGH },
  /** What one can achieve apart from the story, and what is written down for it. */
  achievements: achievements(),
  /** The numbers by which players are compared. */
  records: RECORDS.map(({ id, of }) => ({ id, of })),
  quests: QUESTS,
  /** The chapters with their episodes, for whoever puts a story somewhere else: see internal/story/jump.go. */
  acts: ACTS.map(({ name, side, episodes }) => ({ name, side, episodes: episodes.map((e) => e.name) })),
  /** What the story looks for in somebody's home. */
  needs: NEEDS,
})
