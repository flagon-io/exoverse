/**
 * What the rules in here make of some made up things, written down for the server in Go, which has to come to the same. All of it is
 * on an open spot of the sea. Run "npm run content" after a change to the rules, and then the tests of the server.
 */
import { expect, it } from 'vitest'
import { compile, STARTERS } from '../home/craft'
import { fit, lie } from '../home/fit'
import { type Anchor, corner, frameOf, sides, tileOf, toEarth, toPlan } from '../base/geo'
import { without } from '../earth/landmarks'
import { nameFor } from '../space/outposts'
import type { Point } from '../home/plan'
import { siteAt } from '../space/planets'
import { guessed } from '../home/plots'
import { measured, piece, route } from '../earth/roads'
import { dice, nearestRoad } from '../base/rough'
import { shopsOn } from '../earth/shops'
import { findOf, findsOn } from '../space/species'
import { LAST, NESTS, nestOf, systemOf } from '../space/systems'
import { cubeOf, FIELDS, type Galaxy, galaxyOf, heapOf, HOME, into, keyOf, nameIn, strew } from '../space/deep'
import { area, type Element, middle, readTile } from '../earth/tile'

const SEA = { lat: 12.3456, lon: -142.7891 }
/** A town that isn't there: streets in a grid that is a little askew, houses along them, water, and a few of everything else. */
function town(seed: number): Element[] {
  const roll = dice(seed)
  const of = <T,>(all: readonly T[]) => all[Math.floor(roll() * all.length)]
  const frame: Anchor = { ...corner(tileOf(SEA)), turn: roll() * 40 - 20 }
  const g = (points: Point[]) => points.map((p) => { const { lat, lon } = toEarth(frame, p); return { lat: Math.round(lat * 1e7) / 1e7, lon: Math.round(lon * 1e7) / 1e7 } })
  const box = (x: number, z: number, w: number, d: number): Point[] => [[x, z], [x + w, z], [x + w, z + d], [x, z + d], [x, z]]
  const out: Element[] = []
  let id = 100
  const way = (points: Point[], tags: Record<string, string>) => void out.push({ type: 'way', id: id++, tags, geometry: g(points) })
  const KINDS = ['residential', 'residential', 'residential', 'tertiary', 'secondary', 'service', 'footway', 'cycleway', 'primary', 'track']
  for (let i = -1; i < 9; i++) {
    const [x, z] = [i * 260 + roll() * 20, i * 240 + roll() * 20]
    const more = () => ({ ...(roll() < 0.3 && { lanes: `${2 + Math.floor(roll() * 5)}` }), ...(roll() < 0.2 && { oneway: 'yes' }), ...(roll() < 0.1 && { oneway: '-1' }), ...(roll() < 0.6 && { name: `${of(['Oak', 'Elm', 'Canal', 'Mill'])} ${of(['Street', 'Trail', 'Road'])}` }), ...(roll() < 0.2 && { surface: of(['gravel', 'asphalt', 'dirt']) }) })
    way([[x, -300], [x + 6, 400], [x, 900], [x - 9, 2300]], { highway: of(KINDS), ...more() })
    way([[-300, z], [500, z + 5], [1100, z - 4], [2300, z]], { highway: of(KINDS), ...more() })
    if (roll() < 0.4) way([[x + 90, 300 + i * 40], [x + 120, 420 + i * 40]], { highway: 'secondary', bridge: 'yes', ...(roll() < 0.4 && { cut: of(['start', 'end', 'both']) }) })
  }
  for (let i = 0; i < 150; i++) {
    const [x, z] = [roll() * 2100 - 60, roll() * 2100 - 60]
    const [w, d] = [24 + roll() * 50, 20 + roll() * 44]
    const tags: Record<string, string> = { building: of(['yes', 'house', 'detached', 'garage', 'shed', 'retail', 'church', 'school', 'roof', 'commercial']) }
    if (roll() < 0.2) tags['building:levels'] = of(['1', '2', '3', '12', '2.5', 'two'])
    if (roll() < 0.2) Object.assign(tags, of([{ shop: 'supermarket' }, { amenity: 'fuel' }, { shop: 'yes', name: 'The Home Depot' }, { amenity: 'cafe' }, { amenity: 'place_of_worship' }, { shop: 'convenience', brand: '7-Eleven' }, { shop: 'vacant' }, { leisure: 'fitness_centre' }, { shop: 'car' }, { shop: 'motorcycle' }, { shop: 'car_repair', name: 'Somebody’s Motorsports' }]))
    if (roll() < 0.3) Object.assign(tags, { 'addr:street': `${of(['Oak', 'Elm', 'Mill'])} ${of(['Street', 'Road'])}` })
    const q: Point[] = roll() < 0.3 ? [[x, z], [x + w, z], [x + w, z + d], [x + w / 2, z + d], [x + w / 2, z + d + 14], [x, z + d + 14], [x, z]] : box(x, z, w, d)
    way(roll() < 0.5 ? q : q.toReversed(), tags)
    if (roll() < 0.25) way([[x + w / 2, z + d + 60], [x + w / 2, z + d + 1]], { highway: 'service', service: 'driveway' })
  }
  way([[-200, 700], [600, 760], [1400, 640], [2300, 700]], { waterway: 'canal', ...(roll() < 0.5 && { width: of(['30', '40 ft', '9 m']) }) })
  way([[300, -200], [380, 900], [340, 2300]], { waterway: of(['stream', 'river', 'ditch']), ...(roll() < 0.4 && { intermittent: 'yes' }) })
  way([[-200, 790], [600, 850], [1400, 720], [2300, 790]], { highway: 'cycleway', name: 'Canal Trail' })
  out.push({ type: 'relation', id: id++, tags: { natural: 'water' }, members: [{ role: 'outer', geometry: g([[900, 900], [1300, 880], [1350, 1300]]) }, { role: 'outer', geometry: g([[1350, 1300], [950, 1350], [900, 900]]) }, { role: 'inner', geometry: g(box(1080, 1050, 60, 70)) }] })
  way(box(1500, 1400, 40, 24), { leisure: 'swimming_pool' })
  way(box(1700, 300, 90, 50), { leisure: 'pitch' })
  way(box(500, 1500, 200, 140), { amenity: 'parking' })
  way(box(100, 1800, 150, 90), { natural: 'sand' })
  for (let i = 0; i < 40; i++) { const [at] = g([[roll() * 2400 - 150, roll() * 2400 - 150]]); out.push({ type: 'node', id: id++, tags: i % 5 ? { natural: 'tree' } : of<Record<string, string>>([{ amenity: 'restaurant', name: 'Nobody’s' }, { shop: 'bakery' }, { leisure: 'park' }]), ...at }) }
  // a row of shops, two of them in the same spot, askew, and the lot before it
  way([[1200, 1500], [1440, 1530], [1433, 1590], [1193, 1560], [1200, 1500]], { building: 'retail' })
  for (const [x, z, tags] of [[1220, 1530, { amenity: 'cafe' }], [1290, 1545, { shop: 'pet' }], [1295, 1545, { shop: 'clothes' }], [1400, 1560, { amenity: 'bank' }]] as [number, number, Record<string, string>][]) out.push({ type: 'node', id: id++, tags, ...g([[x, z]])[0] })
  way([[1190, 1640], [1430, 1670]], { highway: 'service', service: 'parking_aisle' })
  // strip malls: with one shop that is known, with some of them, with too many, and one that is too long to be one
  for (const [x, z, w, d, at] of [[200, 1950, 190, 50, [30]], [460, 1950, 330, 60, [20, 150, 310]], [860, 1950, 300, 60, [10, 45, 80, 120, 160, 200, 235, 270, 290]], [1230, 1950, 600, 90, [100, 420]], [200, 2050, 240, 50, [120]]] as [number, number, number, number, number[]][]) {
    way(box(x, z, w, d), { building: of(['yes', 'retail', 'commercial']) })
    for (const u of at) out.push({ type: 'node', id: id++, tags: of<Record<string, string>>([{ shop: 'supermarket' }, { shop: 'hairdresser' }, { amenity: 'cafe' }, { shop: 'laundry' }, { amenity: 'fast_food', cuisine: 'pizza' }]), ...g([[x + u, z + 20]])[0] })
  }
  // shops that are only a point: in a building that says nothing, in a small one that may be a home, and in one with a trade of its own
  for (const [x, w, tags] of [[200, 120, { building: 'yes' }], [500, 50, { building: 'yes' }], [700, 60, { building: 'retail' }], [900, 90, { building: 'retail', shop: 'supermarket' }]] as [number, number, Record<string, string>][]) {
    way(box(x, 1250, w, 60), tags)
    const [at] = g([[x + 20, 1280]])
    out.push({ type: 'node', id: id++, tags: { shop: 'hardware' }, ...at })
  }
  // under flats, around a courtyard, in one of two houses that are one thing on the map, and at the door instead of behind it
  const yard = (x: number, z: number, tags: Record<string, string>) => void out.push({ type: 'relation', id: id++, tags, members: [{ role: 'outer', geometry: g(box(x, z, 160, 90)) }, { role: 'inner', geometry: g(box(x + 40, z + 30, 80, 30)) }] })
  const dot = (x: number, z: number, tags: Record<string, string>) => void out.push({ type: 'node', id: id++, tags, ...g([[x, z]])[0] })
  yard(200, 1020, { building: 'apartments' })
  dot(215, 1030, { shop: 'bakery' }); dot(345, 1032, { shop: 'hairdresser' })
  out.push({ type: 'relation', id: id++, tags: { building: 'yes', height: '40' }, members: [{ role: 'outer', geometry: g(box(480, 1040, 80, 70)) }, { role: 'outer', geometry: g(box(580, 1040, 80, 70)) }] })
  dot(600, 1060, { amenity: 'pharmacy' }); dot(630, 1060, { amenity: 'bank' })
  way(box(700, 1040, 90, 60), { building: 'residential' })
  dot(740, 1115, { leisure: 'bowling_alley' }); dot(780, 1135, { shop: 'books' })
  way(box(820, 1040, 30, 40), { building: 'residential' })
  dot(830, 1050, { shop: 'shoes' })
  way(box(900, 1040, 110, 80), { building: 'commercial', 'our:is': 'hotel' })
  dot(930, 1060, { 'our:trade': 'arcade', 'our:chain': '0' }); dot(980, 1060, { 'our:trade': 'food' })
  // what else there is on the ground, and buildings that are none
  way(box(600, 1500, 90, 3.2), { building: 'yes' })
  way([[1480, 200], [1560, 200], [1560, 206], [1486, 206], [1486, 330], [1480, 330], [1480, 200]], { building: 'yes', historic: 'castle' })
  way(box(1000, 200, 300, 260), { historic: 'archaeological_site' })
  way(box(1040, 240, 40, 30), { building: 'yes' })
  way(box(1040, 240, 40, 30), { building: 'yes', height: '3' })
  way(box(1046, 246, 12, 10), { building: 'yes' })
  way(box(-300, 1000, 700, 500), { landuse: 'residential' })
  way(box(-200, 1600, 900, 900), { landuse: 'industrial' })
  way(Array.from({ length: 17 }, (_, i): Point => [300 + 40 * Math.cos((i * Math.PI) / 8), 2000 + 40 * Math.sin((i * Math.PI) / 8)]), { building: 'yes' })
  way([[-80, 420], [700, 470], [720, 300], [2400, 380]], { barrier: 'fence', fence_type: of(['wood', 'chain_link', 'railing']), height: of(['1.2', '4 ft', 'high']) })
  way([[420, 1500], [420, 1700], [500, 1700]], { barrier: 'hedge' })
  way([[1420, 900], [1700, 900], [1700, 907], [1420, 907], [1420, 900]], { barrier: 'wall', material: 'brick' })
  way([[100, 2300], [100, -200]], { historic: 'city_wall', ruins: 'yes' })
  way([[-60, 520], [900, 560], [2400, 500]], { railway: 'tram' })
  way([[300, 1400], [600, 1420]], { natural: 'tree_row' })
  way([[800, 700], [800, 900]], { man_made: 'pier' })
  way(box(1500, 1700, 400, 500), { landuse: of(['farmland', 'vineyard', 'cemetery']) })
  way(box(700, 1700, 60, 60), { highway: 'pedestrian', area: 'yes' })
  way([[900, 1700], [930, 1760]], { highway: 'steps' })
  way([[960, 1700], [990, 1760], [990, 1790]], { highway: 'steps', step_count: '60', width: '2.5', handrail: 'yes', 'ramp:bicycle': 'yes' })
  way([[1020, 1700], [1050, 1760]], { highway: 'footway', wheelchair: 'yes' })
  out.push({ type: 'relation', id: id++, tags: { landuse: 'forest' }, members: [{ role: 'outer', geometry: g(box(1300, 200, 160, 160)) }, { role: 'inner', geometry: g(box(1340, 240, 40, 40)) }] })
  out.push({ type: 'way', id: id++, tags: { building: 'yes', parts: 'one', height: '30', 'roof:shape': 'gabled', 'building:colour': '#Abc' }, geometry: g(box(1750, 700, 120, 100)), members: [{ role: 'inner', geometry: g(box(1790, 730, 30, 30)) }] })
  way(box(1750, 700, 40, 100), { 'building:part': 'yes', part_of: 'one', height: '40', min_height: '12' })
  way(box(1830, 700, 40, 100), { 'building:part': 'yes', part_of: 'one', 'building:levels': '5', 'building:material': 'glass' })
  way(box(1900, 1200, 80, 60), { building: 'yes', layer: '-1' })
  way(box(100, 100, 70, 60), { building: 'yes', amenity: 'place_of_worship', religion: 'muslim' })
  for (const [x, tags] of [[450, { barrier: 'gate' }], [460, { barrier: 'entrance' }], [470, { amenity: 'bench' }], [480, { tourism: 'artwork', artwork_type: 'mural' }], [490, { historic: 'memorial', memorial: 'statue' }]] as [number, Record<string, string>][]) out.push({ type: 'node', id: id++, tags, ...g([[x, 455]])[0] })
  return out
}
const flat = (q: Point[]) => q.map((p) => p.map((v) => Math.round(v * 1000) / 1000 + 0))
/** Streets that stop: in a circle with a sidewalk around it, in one with only houses around it, and between houses without any. */
function stops(): Element[] {
  const out: Element[] = []
  const way = (line: Point[], tags: Record<string, string>) => void out.push({ type: 'way', id: out.length + 1, tags, geometry: line.map((p) => toEarth(frameOf(tileOf(SEA), 0), p)) })
  const house = (x: number, z: number) => way([[x - 15, z - 12], [x + 15, z - 12], [x + 15, z + 12], [x - 15, z + 12], [x - 15, z - 12]], { building: 'house' })
  way([[200, 200], [1100, 200]], { highway: 'residential', name: 'Sea Street' })
  for (const x of [300, 650, 1000]) way([[x, 200], [x + 4, 400], [x, 600]], { highway: 'residential', name: `Stop ${x}` })
  way([[276, 224], ...Array.from({ length: 13 }, (_, k): Point => { const a = Math.PI * (1.25 - (k / 12) * 1.5); return [303 + Math.cos(a) * 52, 604 + Math.sin(a) * 52] }), [324, 224]], { highway: 'footway', footway: 'sidewalk' })
  for (const x of [300, 650]) for (const [u, v] of [[-85, 0], [85, 0], [0, 85], [-65, 62]]) house(x + u, 600 + v)
  for (const [u, v] of [[-40, 0], [40, 0], [0, 50]]) house(1000 + u, 600 + v)
  // a hall in a courtyard, of which nobody knows how high it is, and one that stands free beside it
  const box = (x: number, z: number, w: number, d: number): Point[] => [[x, z], [x + w, z], [x + w, z + d], [x, z + d], [x, z]]
  const g = (line: Point[]) => line.map((p) => toEarth(frameOf(tileOf(SEA), 0), p))
  out.push({ type: 'relation', id: 900, tags: { building: 'yes', 'building:levels': '5' }, members: [{ role: 'outer', geometry: g(box(300, 900, 200, 160)) }, { role: 'inner', geometry: g(box(340, 940, 120, 80)) }] })
  way(box(340, 940, 120, 80), { building: 'yes' })
  way(box(500, 900, 90, 80), { building: 'yes' })
  return out
}
it('has a circle at the end of a street that stops in one, and a hall in a courtyard as high as what is around it', () => {
  const t = tileOf(SEA)
  const frame = frameOf(t, 0)
  const { roads, buildings } = readTile(stops(), (p) => toPlan(frame, p), (p) => tileOf(toEarth(frame, p)).join() === t.join())
  expect(roads.filter((r) => r.round).map((r) => r.name)).toEqual(['Stop 300', 'Stop 650'])
  expect(buildings.slice(-3).map((b) => b.high)).toEqual([undefined, 62, undefined])
})
function lands() {
  return [3, 17, 40, 77, 101, 0].map((seed) => {
    const all = seed ? town(seed) : stops()
    const t = tileOf(SEA)
    const turn = seed % 2 ? 11.5 : 0
    const frame = frameOf(t, turn)
    const [e, s] = sides(t, turn)
    const [place, here] = [(p: { lat: number; lon: number }) => toPlan(frame, p), (p: Point) => tileOf(toEarth(frame, p)).join() === t.join()]
    const edge: Point[] = [[0, 0], e, [e[0] + s[0], e[1] + s[1]], s]
    const map = readTile(all, place, here, edge)
    const roll = dice(seed)
    const spot = (): Point => [roll() * 1700, roll() * 1700]
    const homes = map.buildings.filter((b) => b.kind === 'house').slice(0, 4)
    const pieces = [piece(map.roads, [0, 0])]
    return {
      tile: t, turn, elements: all, sides: [e, s], map, shops: shopsOn(all, place, here),
      guessed: guessed(map.buildings, map.roads, edge).map((g) => ({ of: flat([g.of])[0], outline: flat(g.outline) })),
      near: [spot(), spot(), spot()].map((p) => { const r = nearestRoad(map.roads, ...p); return { p, x: r?.x, z: r?.z, far: r?.far } }),
      ways: [[spot(), spot()], [spot(), spot()], [spot(), spot()]].map(([a, b]) => ({ a, b, line: flat(route(pieces, a, b)) })),
      fits: homes.map((h) => { const plan: Point[] = [[-20, -14], [24, -14], [24, 10], [6, 10], [6, 16], [-20, 16]]; const l = lie(map.roads, middle(h.outline)); return { plan, outline: h.outline, lie: l, street: h.front ?? null, ...fit(plan, h.outline, l, h.front && { x: h.front[0], z: h.front[1] }) } }),
      measured: flat(measured([[0, 0], [100, 3], [220, 0], [400, 20]], [[60, 6], [150, 9], [260, 5]])),
      without: without([[0, -900], [3, -100], [2, 400], [60, 700]], [20, -300, 300], (p) => p).map(flat),
      areas: map.areas.map((a) => Math.round(area(a.outline))),
    }
  })
}
it('writes down what comes of a map', async () => { await expect(`${JSON.stringify(lands())}\n`).toMatchFileSnapshot('../../../../../internal/land/testdata/lands.json') }, 90_000)
it('writes down what there is to find', async () => {
  const stars = [0, 1, 2, 77, 4999, 12_345, 41_999, ...NESTS.flatMap((id) => { const { first, stars: all } = nestOf(id); return [first, first + 1, first + Math.floor(all.length / 2), first + all.length - 1, first + all.length] }), LAST - 1, LAST]
  // and those without a number, in ours and in others of every shape
  const roll = dice(40)
  const cubes = (g: Galaxy, many: number) => Array.from({ length: many }, () => strew(g.parts, roll).at).flatMap((at) => { const c = cubeOf(g, ...(at.map((v, i) => Math.floor(v / g.side + g.many[i] / 2)) as [number, number, number])); return c ? [nameIn(c, 0), nameIn(c, Math.floor(c.count / 2)), nameIn(c, c.count - 1), nameIn(c, c.count)] : [] })
  const others = Array.from({ length: 60 }, () => { for (;;) { const at = [0, 0, 0].map(() => Math.floor(roll() * FIELDS)) as [number, number, number]; const g = galaxyOf(keyOf(...at, Math.floor(roll() * (heapOf(...at)?.count ?? 1)))); if (g) return g } })
  const home = cubeOf(HOME, ...(into(HOME, [0, 0, 0]).map((v, i) => Math.floor(v / HOME.side + HOME.many[i] / 2)) as [number, number, number]))!
  const deep = [...cubes(HOME, 12), ...cubes(galaxyOf('andromeda')!, 6), ...others.flatMap((g) => cubes(g, 2)), nameIn(home, 0), 'x0000000-0', 'xzzzzzzz-0', 'x00000zz0000000-0', 'xzzzzzzz000000000-0']
  const finds = [...stars.map((n) => `x${n}`), 'x90000', 'x90007', 'x90011', ...deep].map((id) => ({ star: id, worlds: systemOf(id).map((b) => ({ id: b.id, gravity: b.gravity ?? 0, radius: b.radius, star: !!b.star, name: b.name, finds: b.world ? findsOn(b) : [] })) }))
  const none = ['', 'x', 'x01', 'x1z', 'x1b/p9', 'x1/p0', 'y1b', 'x99999b', 'moon', 'x1b2'].filter((id) => !findOf(id))
  const sites = [['moon', 0.6, 23.4], ['moon', -61.24, 179.96], ['mars', 18.4, 77.4], ['sun', -50, 90], ['x77b', 12.349, -0.04], ['pluto', 0, -180], ['io', 1, 2]].filter(([on]) => on !== 'io').map(([on, lat, lon]) => { const s = siteAt(on as 'moon', lat as number, lon as number); return { on, lat, lon, site: { id: s.id, name: s.name, lat: s.lat, lon: s.lon }, name: nameFor(s.id) } })
  await expect(`${JSON.stringify({ finds, none, sites })}\n`).toMatchFileSnapshot('../../../../../internal/space/testdata/finds.json')
}, 30_000)
it('writes down the houses one can begin with', async () => {
  const all = Object.entries(STARTERS).filter(([id]) => id !== 'home').flatMap(([, s]) => (['gable', 'hip', 'flat', 'none'] as const).map((roof) => ({ ...s.make(), roof })))
  const painted = { ...STARTERS.family.make(), stairs: [{ x: -6, z: 1, up: 'W' as const }] }
  painted.rooms = painted.rooms.map((r, i) => (i % 2 ? { ...r, paint: '#112233' } : r))
  await expect(`${JSON.stringify([...all, painted].map((craft) => ({ craft, plan: compile(craft) })))}\n`).toMatchFileSnapshot('../../../../../internal/craft/testdata/crafts.json')
})
