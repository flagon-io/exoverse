/**
 * What the map of the earth has on it: which kinds of places there are, how they are grouped, sorted and looked for, how the dots that lie on
 * top of each other are joined into a number, and which of them have room for a name. No screen in here: ui/pages/Atlas.tsx shows it, and
 * scene/earth/pins.ts draws it.
 */
import type { Trade } from './brands'
import { EATS } from './brands'
import type { Point } from '../home/plan'

// ---------- kinds and groups ----------
export type GroupId = 'quests' | 'yours' | 'gates' | 'todo' | 'been' | 'kept'
export const GROUPS: Record<GroupId, { name: string; color: string; glyph: Glyph }> = {
  quests: { name: 'Quests', color: '#ffcf2e', glyph: 'quest' },
  yours: { name: 'Home and friends', color: '#ff7a5c', glyph: 'home' },
  gates: { name: 'Gates that know you', color: '#3f8bff', glyph: 'gate' },
  todo: { name: 'Things to do', color: '#b7f04a', glyph: 'fun' },
  been: { name: 'Where you’ve been', color: '#c9a6ff', glyph: 'been' },
  kept: { name: 'Your own marks', color: '#ff8fc4', glyph: 'kept' },
}
export const GROUP_IDS = Object.keys(GROUPS) as GroupId[]
export type Glyph = 'quest' | 'home' | 'ship' | 'car' | 'friend' | 'gate' | 'food' | 'cafe' | 'bar' | 'fun' | 'bed' | 'tools' | 'shop' | 'service' | 'bureau' | 'sight' | 'capital' | 'been' | 'kept' | 'unknown'
export type Kind = 'quest' | 'home' | 'ship' | 'car' | 'mate' | 'other' | 'friend' | 'gate' | 'bureau' | 'sight' | 'capital' | 'fun' | 'bar' | 'food' | 'cafe' | 'bed' | 'tools' | 'shop' | 'service' | 'been' | 'kept' | 'spot' | 'unknown'
/** one, many: what it is called. dear: who keeps the dot and the name where there is room for one of them. from: how close the map has to be, in pixels to a foot. */
export const KINDS: Record<Kind, { group: GroupId | null; one: string; many: string; color: string; glyph: Glyph; dear: number; from: number }> = {
  quest: { group: 'quests', one: 'Quest', many: 'Quests', color: '#ffcf2e', glyph: 'quest', dear: 100, from: 0 },
  spot: { group: null, one: 'Picked', many: 'Picked', color: '#8dfc5a', glyph: 'kept', dear: 99, from: 0 },
  home: { group: 'yours', one: 'Home', many: 'Homes', color: '#ff7a5c', glyph: 'home', dear: 96, from: 0 },
  ship: { group: 'yours', one: 'Your ship', many: 'Your ship', color: '#8dfc5a', glyph: 'ship', dear: 94, from: 0 },
  mate: { group: 'yours', one: 'Playing right now', many: 'Friends playing', color: '#7cc8ff', glyph: 'friend', dear: 92, from: 0 },
  friend: { group: 'yours', one: 'A friend’s place', many: 'Friends’ places', color: '#7cc8ff', glyph: 'home', dear: 88, from: 0 },
  car: { group: 'yours', one: 'Your car', many: 'Your cars', color: '#ffb26b', glyph: 'car', dear: 84, from: 0.004 },
  gate: { group: 'gates', one: 'A gate that knows you', many: 'Gates', color: '#5b9dff', glyph: 'gate', dear: 80, from: 0 },
  kept: { group: 'kept', one: 'Your mark', many: 'Your marks', color: '#ff8fc4', glyph: 'kept', dear: 76, from: 0 },
  sight: { group: 'todo', one: 'Sight', many: 'Sights', color: '#ffd45c', glyph: 'sight', dear: 70, from: 0 },
  capital: { group: 'todo', one: 'Capitol', many: 'Capitols', color: '#ffb3d1', glyph: 'capital', dear: 66, from: 5e-5 },
  bureau: { group: 'todo', one: 'Tourist information', many: 'Visitors’ Bureaus', color: '#b98cff', glyph: 'bureau', dear: 64, from: 0.006 },
  been: { group: 'been', one: 'You’ve been here', many: 'Places you’ve been', color: '#c9a6ff', glyph: 'been', dear: 60, from: 0 },
  other: { group: null, one: 'Playing right now', many: 'Other players', color: '#c9f0ff', glyph: 'friend', dear: 58, from: 0.02 },
  unknown: { group: null, one: 'Not found yet', many: 'Not found yet', color: '#8f8aad', glyph: 'unknown', dear: 52, from: 0.02 },
  fun: { group: 'todo', one: 'Fun', many: 'Games and shows', color: '#b7f04a', glyph: 'fun', dear: 50, from: 0.02 },
  bar: { group: 'todo', one: 'Bar', many: 'Bars and pubs', color: '#ff9f43', glyph: 'bar', dear: 48, from: 0.02 },
  food: { group: 'todo', one: 'Food', many: 'Food', color: '#ff6f61', glyph: 'food', dear: 40, from: 0.02 },
  cafe: { group: 'todo', one: 'Café', many: 'Coffee and cake', color: '#c98a5b', glyph: 'cafe', dear: 36, from: 0.02 },
  bed: { group: 'todo', one: 'Hotel', many: 'Hotels', color: '#6fa8ff', glyph: 'bed', dear: 34, from: 0.02 },
  tools: { group: 'todo', one: 'Hardware', many: 'Tools, gas and garages', color: '#3fb8b0', glyph: 'tools', dear: 32, from: 0.02 },
  shop: { group: 'todo', one: 'Shop', many: 'Shops', color: '#ff8fc4', glyph: 'shop', dear: 24, from: 0.02 },
  service: { group: 'todo', one: 'Service', many: 'Everything else', color: '#a9add4', glyph: 'service', dear: 12, from: 0.02 },
}
export const KIND_IDS = Object.keys(KINDS) as Kind[]
/** From here on a place keeps its own face when others are joined to it. */
const FACE = 70
const OF: [Kind, readonly Trade[]][] = [
  ['bar', ['bar', 'pub', 'club', 'garden']],
  ['fun', ['bowling', 'pool', 'arcade', 'lasertag', 'rink', 'escape', 'cinema', 'theater', 'art', 'park']],
  ['cafe', ['coffee', 'tea', 'bakery', 'donuts', 'ice']],
  ['food', EATS],
  ['bed', ['hotel']],
  ['tools', ['hardware', 'garage', 'oil', 'tires', 'parts', 'dealer', 'luxury', 'cycles', 'fuel', 'wash', 'bikes']],
  ['service', ['bank', 'library', 'doctor', 'office', 'school', 'gym', 'salon', 'laundry', 'post', 'optician']],
]
const BY = new Map(OF.toReversed().flatMap(([kind, all]) => all.map((t) => [t, kind] as const)))
/** What one goes to a shop of that trade for. */
export const kindOf = (t: Trade): Kind => BY.get(t) ?? 'shop'

/** Something on the map. at: in feet, as the scene has it. can: what there is to do. words: what else one may look for it by. */
export type Pin = { id: string; kind: Kind; name: string; say?: string; can?: string; words?: string; at: Point; /** Somebody has been in it, so it is among the places they have been to as well. */ been?: true }
/** Whether it is on the map at all, by what somebody has turned off: a group, or one kind of the things to do. */
export const isOff = (off: ReadonlySet<string>, kind: Kind) => { const { group } = KINDS[kind]; return !!group && (off.has(group) || off.has(kind)) }

const MILE = 5280
/** A way in words. */
export function away(feet: number, metric: boolean) {
  if (metric) return feet > 3280 ? `${(feet / 3280.84).toFixed(feet > 32800 ? 0 : 1)} km` : `${Math.round(feet * 0.3048 / 10) * 10} m`
  return feet > 1000 ? `${(feet / MILE).toFixed(feet > 10 * MILE ? 0 : 1)} mi` : `${Math.round(feet / 10) * 10} ft`
}

// ---------- looking for something ----------
const plain = (t: string) => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[’']/g, '').toLowerCase()
/** How well something fits what is looked for: 0 for not at all. All of the words have to be in it somewhere, and the name counts most. */
export function fits(find: string, p: Pick<Pin, 'name' | 'say' | 'can' | 'words'> & { kind?: Kind }): number {
  const wants = plain(find).split(/\s+/).filter(Boolean)
  if (!wants.length) return 1
  const name = plain(p.name)
  // what a shop says of itself is its trade
  const trade = p.kind && KINDS[p.kind].from === KINDS.shop.from ? (p.say ?? '') : ''
  const kind = p.kind ? plain(`${KINDS[p.kind].one} ${KINDS[p.kind].many} ${trade}`).split(/[\s,.]+/) : []
  const rest = plain(`${p.say ?? ''} ${p.can ?? ''} ${p.words ?? ''}`)
  let sum = 0
  for (const w of wants) {
    const one = name.split(' ').includes(w) || kind.includes(w) ? 9 : name.startsWith(w) ? 8 : kind.some((k) => k.startsWith(w)) ? 7 : name.includes(` ${w}`) ? 6 : name.includes(w) ? 4 : rest.split(/[\s,.]+/).some((r) => r.startsWith(w)) ? 3 : w.length > 2 && rest.includes(w) ? 1 : 0
    if (!one) return 0
    sum += one
  }
  return sum / wants.length
}
/** Two numbers that are a spot on earth, for whoever types those. */
export function spotIn(find: string): { lat: number; lon: number } | null {
  const m = /^\s*(-?\d{1,2}(?:\.\d+)?)\s*[,\s]\s*(-?\d{1,3}(?:\.\d+)?)\s*$/.exec(find)
  const [lat, lon] = m ? [+m[1], +m[2]] : [NaN, NaN]
  return Math.abs(lat) <= 85 && Math.abs(lon) <= 180 ? { lat, lon } : null
}

// ---------- the list ----------
export type Sort = 'near' | 'name'
/** What the list shows: where one can go, what one has standing around, or all of it. */
export const SHOWS = ['places', 'things', 'both'] as const
export type Show = (typeof SHOWS)[number]
const THINGS: ReadonlySet<Kind> = new Set(['ship', 'car'])
export type Row<P extends Pin = Pin> = { pin: P; far: number; fit: number }
export type Shelf<P extends Pin = Pin> = { id: GroupId; rows: Row<P>[]; /** The same by kind, for groups that have more than one. */ kinds: { id: Kind; rows: Row<P>[] }[] }
/** How far off the things to do are still nearby. */
export const NEARBY = 2.5 * MILE
/** One goes farther for a sight than for a sandwich. */
export const TRIP = 15 * MILE
/** Everything by group. from: where near is counted from. Without anything to look for, the things to do end where nearby does. What nobody has found isn't in here, so it can't be found by its name either. Whoever looks for something looks through all of it, whatever is shown. */
export function shelve<P extends Pin>(pins: readonly P[], { find, sort, from, show = 'both' }: { find: string; sort: Sort; from: Point; show?: Show }): Shelf<P>[] {
  const by = new Map<GroupId, Row<P>[]>(GROUP_IDS.map((g) => [g, []]))
  for (const pin of pins) {
    const { group } = KINDS[pin.kind]
    if (show !== 'both' && !find.trim() && THINGS.has(pin.kind) !== (show === 'things')) continue
    const fit = group ? fits(find, pin) : 0
    if (!group || !fit) continue
    const far = Math.hypot(pin.at[0] - from[0], pin.at[1] - from[1])
    if (pin.been && group !== 'been') by.get('been')!.push({ pin, far, fit })
    if (group === 'todo' && !find.trim() && far > (pin.kind === 'sight' || pin.kind === 'capital' || pin.kind === 'bureau' ? TRIP : NEARBY)) continue
    by.get(group)!.push({ pin, far, fit })
  }
  const names = (a: Row, b: Row) => a.pin.name.localeCompare(b.pin.name, 'en') || a.far - b.far
  const order = (a: Row, b: Row) => b.fit - a.fit || (sort === 'name' ? names(a, b) : a.far - b.far || names(a, b)) || (a.pin.id < b.pin.id ? -1 : 1)
  return [...by].map(([id, rows]) => {
    rows.sort(order)
    const kinds = KIND_IDS.filter((k) => KINDS[k].group === id).map((k) => ({ id: k, rows: rows.filter((r) => r.pin.kind === k) })).filter((k) => k.rows.length)
    return { id, rows, kinds }
  })
}

// ---------- dots ----------
/** How wide a dot is, how close two may come before they are one, and how high a name is, in pixels. */
export const [DOT, GAP, HIGH] = [26, 31, 20]
/** The longest name there is on the map. */
const LONG = 24
export type Side = 'right' | 'left' | 'under' | 'over'
/** A dot, or several that are too close together to be told apart. x, y: in pixels from the middle of the scene. */
export type Node<P extends Pin = Pin> = { id: string; lead: P; pins: P[]; /** It is only a number, and not one place that has others next to it. */ crowd: boolean; /** It has places of more than one kind. */ mixed: boolean; x: number; y: number; name: string; /** Where the name is, if there is room for it. */ side: Side | null; wide: number }
export type Box = [left: number, top: number, right: number, bottom: number]
/** Joins and names are worked out for steps of the scale, three each time it doubles, and always for the smaller one: closer up there is only more room. */
export const stepOfScale = (scale: number) => 2 ** (Math.floor(Math.log2(scale) * 3 + 1e-6) / 3)
const short = (name: string) => (name.length > LONG ? `${name.slice(0, LONG - 1).trimEnd()}…` : name)
/** Where a name goes on that side of its dot, about the middle of it. */
export function boxAt(side: Side, wide: number): Box {
  const [r, h] = [DOT / 2 + 3, HIGH / 2]
  return side === 'right' ? [r, -h, r + wide, h] : side === 'left' ? [-r - wide, -h, -r, h] : side === 'under' ? [-wide / 2, r, wide / 2, r + HIGH] : [-wide / 2, -r - HIGH, wide / 2, -r]
}
/** Squares of a sheet, to only look at what is close by. */
function sheet<V>(size: number) {
  const all = new Map<number, V[]>()
  // far more squares than there are across the earth at the closest look
  const key = (i: number, j: number) => i * 2 ** 26 + j
  return {
    put([a, b, c, d]: Box, v: V) {
      for (let i = Math.floor(a / size); i <= Math.floor(c / size); i++) for (let j = Math.floor(b / size); j <= Math.floor(d / size); j++) { const k = key(i, j); const o = all.get(k); if (o) o.push(v); else all.set(k, [v]) }
    },
    /** Whether any of what is around there is it. */
    some([a, b, c, d]: Box, is: (v: V) => boolean) {
      for (let i = Math.floor(a / size); i <= Math.floor(c / size); i++) for (let j = Math.floor(b / size); j <= Math.floor(d / size); j++) if (all.get(key(i, j))?.some(is)) return true
      return false
    },
  }
}
const cross = (a: Box, b: Box) => a[0] < b[2] && a[2] > b[0] && a[1] < b[3] && a[3] > b[1]
/**
 * All dots of a scale and a turn, wherever one looks: that is worked out once for each step of the scale and not by where the middle is, so
 * nothing comes or goes while the map is moved. The dearest come first, keep their place, and get their name first. wide: how wide a name
 * is drawn. chosen: the one that is picked, which is always there by itself.
 */
export function layOut<P extends Pin>(pins: readonly P[], { scale, turn, wide, chosen }: { scale: number; turn: number; wide: (text: string) => number; chosen?: string | null }): Node<P>[] {
  const [c, s] = [Math.cos(turn) * scale, Math.sin(turn) * scale]
  const dear = (p: Pin) => (p.id === chosen ? 1000 : KINDS[p.kind].dear)
  const order = pins.filter((p) => p.id === chosen || scale >= KINDS[p.kind].from).sort((a, b) => dear(b) - dear(a) || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0))
  const nodes: Node<P>[] = []
  const grid = sheet<Node<P>>(GAP)
  for (const p of order) {
    const [x, y] = [p.at[0] * c - p.at[1] * s, p.at[0] * s + p.at[1] * c]
    let to: Node<P> | null = null as Node<P> | null
    let least = GAP
    grid.some([x - GAP, y - GAP, x + GAP, y + GAP], (n) => { const far = Math.hypot(n.x - x, n.y - y); if (far < least) to = n, least = far; return false })
    if (to) { to.pins.push(p); continue }
    const n: Node<P> = { id: p.id, lead: p, pins: [p], crowd: false, mixed: false, x, y, name: '', side: null, wide: 0 }
    nodes.push(n)
    grid.put([x, y, x, y], n)
  }
  const taken = sheet<{ box: Box; of: Node<P> }>(64)
  const half = DOT / 2 + 1
  for (const n of nodes) { const box: Box = [n.x - half, n.y - half, n.x + half, n.y + half]; taken.put(box, { box, of: n }) }
  for (const n of nodes) {
    n.crowd = n.pins.length > 1 && dear(n.lead) < FACE
    n.mixed = n.crowd && n.pins.some((p) => p.kind !== n.lead.kind)
    n.name = n.crowd ? (!n.mixed ? KINDS[n.lead.kind].many : '') : n.lead.kind === 'unknown' ? '' : short(n.lead.name)
    if (!n.name) continue
    n.wide = wide(n.name) + 4
    for (const side of ['right', 'left', 'under', 'over'] as const) {
      const [a, b, d, e] = boxAt(side, n.wide)
      const box: Box = [n.x + a - 2, n.y + b, n.x + d + 2, n.y + e]
      if (taken.some(box, (o) => o.of !== n && cross(o.box, box))) continue
      n.side = side
      taken.put(box, { box, of: n })
      break
    }
  }
  return nodes
}
/** The closest there is to a full look at the ground. */
export const CLOSEST = 2.5
/** How to look at all of them at once, in a picture so wide and high, or null if even from the closest they would still be one. */
export function openUp(pins: readonly Pin[], w: number, h: number, most = CLOSEST): { x: number; z: number; scale: number } | null {
  const [xs, zs] = [pins.map((p) => p.at[0]), pins.map((p) => p.at[1])]
  const [a, b, c, d] = [Math.min(...xs), Math.max(...xs), Math.min(...zs), Math.max(...zs)]
  const long = Math.hypot(b - a, d - c)
  if (long * most < GAP * 1.05) return null
  // turned any way it still fits
  return { x: (a + b) / 2, z: (c + d) / 2, scale: Math.min(most, Math.max((Math.min(w, h) * 0.62) / long, (GAP * 1.3) / long)) }
}
