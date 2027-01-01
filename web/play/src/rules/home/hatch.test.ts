import { describe, expect, it } from 'vitest'
import { bare } from './bare'
import { addHole, addRoom, compile, type Craft, empty } from './craft'
import { type House, inside, raise, turned } from './house'
import { type Locker, LOCKER_AT, lockerOf, lockersOf, wayDown, type Way } from './hatch'
import { type Item, original, outlineOf, overlap } from './layout'
import { landless } from './needs'
import type { Plan, Point } from './plan'
import { HOMES, shedless, starter } from './starters'

const box = (x0: number, z0: number, x1: number, z1: number): Point[] => [[x0, z0], [x1, z0], [x1, z1], [x0, z1]]
/** A shed that nobody has: ten feet by eight, with its door to the house. */
function withShed(plan: Plan, x = 24, z = -40, [w, d] = [10, 8]): Plan {
  const wall = (a: number, b: number, c: number, e: number): Plan['site']['solids'][number] => ['siding', box(x + a, z + b, x + c, z + e), 0, 7.5]
  const t = 0.3
  return { ...plan, site: { ...plan.site, shed: box(x, z, x + w, z + d), shed_door: [[x + 1, z + d - t / 2], [x + 4, z + d - t / 2]],
    solids: [...plan.site.solids, ['slab', box(x, z, x + w, z + d), 0, 0.2], wall(0, 0, w, t), wall(0, 0, t, d), wall(w - t, 0, w, d), wall(0, d - t, 1, d), wall(4, d - t, w, d)] } }
}
/** A house of one room, and a garage beside it with a wide door to the street and a small one into the house. */
function withGarage(things: Craft['things'] = [], wide = 20): Plan {
  let c: Craft = empty('Made up')
  c = addRoom(c, { floor: 'main', x: -12, z: -12, w: 24, d: 24, finish: 'plank' })
  c = addRoom(c, { floor: 'main', x: 12, z: -10, w: wide, d: 22, finish: 'slab' })
  for (const [x, z] of [[0, 12], [12, -6]]) c = addHole(c, 'door', 'main', x, z)!
  const [from, to] = [12 + wide / 2 - 5, 12 + wide / 2 + 5]
  c = { ...c, openings: [...c.openings, { floor: 'main', along: 'x', line: 12, from, to, sill: 0, head: 7 }], things }
  const plan = compile(c)
  return { ...plan, floors: { ...plan.floors, main: { ...plan.floors.main, devices: [{ id: 'cover.garage-1', kind: 'cover', name: 'Garage door', room: 'Garage', at: [(from + to) / 2, 12], y: 8, turn: 0, span: [from, 12, to, 12, 7] }] } } }
}
const car = (x: number, z: number): Craft['things'][number] => ({ floor: 'main', kind: 'perennial', x, z, w: 5.6, d: 14.9, h: 4.8, turn: 0, up: 1 })
const down = (plan: Plan, items = original(plan)) => { const house = raise(plan, 'h.'); return { house, items, way: wayDown(house, items) } }

/** That it is free, and that one can stand next to it. */
function sound({ house, items, way }: { house: House; items: Item[]; way: Way }) {
  const q = outlineOf(way.item)
  const { y } = way.item
  expect(house.BLOCKS.filter((b) => !b.movable && b.kind !== 'door' && b.kind !== 'cover' && b.low < y + 6 && b.high > y + 0.15 && overlap(q, b.outline)).map((b) => b.kind)).toEqual([])
  expect(items.filter((i) => i.h > 0.15 && i.y < y + 6 && i.y + i.h > y + 0.15 && overlap(q, outlineOf(i))).map((i) => i.key)).toEqual([])
  for (const d of house.DOORS) {
    const [x, z] = turned(d.x, d.z, d.closed, [d.width / 2, 0])
    if (Math.abs(d.y - y) < 2.5) expect(Math.hypot(x - way.item.x, z - way.item.z), d.name).toBeGreaterThan(2.4)
  }
}

describe('the way down', () => {
  it.each(Object.keys(HOMES) as (keyof typeof HOMES)[])('is behind the starter %s, where there was no room for its shed', (id) => {
    const all = down(shedless(id))
    const { way, house } = all
    expect([way.where, way.own]).toEqual(['yard', false])
    expect(way.item.z).toBeLessThan(Math.min(...house.SITE.house.map((p) => p[1])))
    expect(house.zone('main', way.item.x, way.item.z)).toBeUndefined()
    sound(all)
    expect(down(shedless(id)).way).toEqual(way)
  })
  it.each(Object.keys(HOMES) as (keyof typeof HOMES)[])('is in the shed of the starter %s', (id) => {
    const all = down(starter(id))
    expect(all.way).toMatchObject({ where: 'shed', own: false })
    sound(all)
  })
  it('is in the shed, on its floor and at its back', () => {
    const all = down(withShed(shedless('family')))
    expect(all.way).toMatchObject({ where: 'shed', own: false, item: { kind: 'hatch', y: 0.2 } })
    expect(outlineOf(all.way.item).every((p) => inside(all.house.SITE.shed, ...p))).toBe(true)
    sound(all)
  })
  it('is in a shed that stands at an angle to nothing in particular, too', () => {
    const plan = withShed(shedless('town'), 0, 0)
    const put = (p: Point) => turned(30, -40, 27, p)
    const all = down({ ...plan, site: { ...plan.site, shed: plan.site.shed.map(put), shed_door: plan.site.shed_door!.map(put), solids: plan.site.solids.map(([k, q, a, b]) => [k, q.map(put), a, b]) } })
    expect(all.way.where).toBe('shed')
    sound(all)
  })
  it('makes room for what is put there, and stays for what is not in its way', () => {
    const plan = withShed(shedless('family'))
    const { way, house, items } = down(plan)
    const crate = (x: number, z: number): Item => ({ key: 'new.a', kind: 'toolchest', layer: 'main', x, y: 0.2, z, turn: 0, w: 3, d: 2, h: 5 })
    const moved = down(plan, [...items, crate(way.item.x, way.item.z)])
    expect(moved.way.where).toBe('shed')
    expect([moved.way.item.x, moved.way.item.z]).not.toEqual([way.item.x, way.item.z])
    sound(moved)
    expect(wayDown(house, [...items, crate(-30, -30)])).toEqual(way)
  })
  it('is in the garage without a shed, or with one that is full or has no way in', () => {
    const plan = withGarage()
    const all = down(plan)
    expect(all.way.where).toBe('garage')
    expect(all.way.item.x).toBeGreaterThan(12)
    sound(all)
    const both = withShed(plan)
    expect(down(both).way.where).toBe('shed')
    const full = down(both, [...all.items, { key: 'new.a', kind: 'toolchest', layer: 'main', x: 29, y: 0.2, z: -36, turn: 0, w: 9, d: 7, h: 5 }])
    expect(full.way.where).toBe('garage')
    const { shed_door: _, ...site } = both.site
    expect(down({ ...both, site: { ...site, solids: [...site.solids, ['siding', box(25, -32.3, 28, -32), 0, 7.5]] } }).way.where).toBe('garage')
  })
  it('keeps clear of the cars, and goes outside where they leave no room', () => {
    const two = down(withGarage([car(17, 2), car(27, 2)]))
    expect(two.way.where).toBe('garage')
    sound(two)
    const tight = down(withGarage([car(18, 1)], 12))
    expect(tight.way.where).toBe('yard')
    sound(tight)
  })
  it('stays where it is in a home that has one', () => {
    const plan = withShed(withGarage())
    const own = (x: number, z: number, y: number): Plan => ({ ...plan, floors: { ...plan.floors, main: { ...plan.floors.main, things: [['hatch', x, z, 3.1, 3.1, 0, y, 0.09, 'today']] } } })
    for (const [x, z, y, where] of [[30, -36, 0.2, 'shed'], [22, 0, 1, 'garage'], [0, 0, 1, 'house'], [-30, 0, 0, 'yard']] as const) {
      const { way } = down(own(x, z, y))
      expect(way).toMatchObject({ where, own: true, item: { x, z, y } })
    }
  })
  it('keeps to the lot, and to what is free there', () => {
    const { house, items } = down(shedless('family'))
    const lot = box(-26, -34, 26, 40)
    const clear = (x: number) => x < -8
    const { item } = wayDown(house, items, { lot, clear })
    expect(item.x).toBeLessThan(-8)
    expect(outlineOf(item).every((p) => inside(lot, ...p))).toBe(true)
    // and somewhere, wherever the map is wrong
    expect(wayDown(house, items, { clear: () => false }).where).toBe('yard')
  })
  it('goes along when the yard is left behind', () => {
    expect(down(bare(withShed(withGarage()))).way.where).toBe('garage')
    expect(down(bare(withShed(shedless('narrow')))).way.where).toBe('yard')
  })
})

describe('the locker', () => {
  const stands = (plan: Plan, items = original(plan)) => { const all = down(plan, items); return { ...all, locker: lockerOf(all.house, all.items, all.way) } }
  /** That it is free, that nobody has to climb over it to get through a door or down the hatch, and that it can be opened. */
  function sound({ house, items, way, locker: { item } }: { house: House; items: Item[]; way: Way; locker: Locker }) {
    const q = outlineOf(item)
    const open = [-1, 0, 1].map((u) => turned(item.x, item.z, item.turn, [u, item.d / 2 + 1.5]))
    for (const p of open) expect(house.BLOCKS.some((b) => !['door', 'cover', 'slab', 'step', 'tread'].includes(b.kind) && b.low < item.y + 5 && b.high > item.y + 1 && inside(b.outline, ...p))).toBe(false)
    expect(house.BLOCKS.filter((b) => !b.movable && b.kind !== 'door' && b.kind !== 'cover' && b.low < item.y + 6 && b.high > item.y + 0.15 && overlap(q, b.outline)).map((b) => b.kind)).toEqual([])
    expect(items.filter((i) => i.h > 0.15 && i.y < item.y + 6 && i.y + i.h > item.y + 0.15 && overlap(q, outlineOf(i))).map((i) => i.key)).toEqual([])
    if (Math.abs(way.item.y - item.y) < 2) expect(overlap(q, outlineOf(way.item))).toBe(false)
    for (const d of house.DOORS) { const [x, z] = turned(d.x, d.z, d.closed, [d.width / 2, 0]); if (Math.abs(d.y - item.y) < 2.5) expect(Math.hypot(x - item.x, z - item.z), d.name).toBeGreaterThan(2) }
  }
  it.each((Object.keys(HOMES) as (keyof typeof HOMES)[]).flatMap((id) => [[id, 'with its shed', starter(id)], [id, 'without', shedless(id)], [id, 'with its yard left behind', bare(shedless(id))]] as const))('has a place in the starter %s, %s', (_, __, plan) => {
    const all = stands(plan)
    expect(all.locker.where in LOCKER_AT).toBe(true)
    sound(all)
    expect(stands(plan).locker).toEqual(all.locker)
  })
  it('is in the shed with the hatch, or against it where that is full', () => {
    const all = stands(withShed(shedless('family'), 24, -40, [14, 12]))
    expect(all.locker.where).toBe('shed')
    sound(all)
    const tight = stands(withShed(shedless('family')))
    expect(tight.locker.where).toMatch(/^shed/)
    sound(tight)
  })
  it('is in the garage of a house that somebody has drawn, clear of the cars', () => {
    const all = stands(withGarage([car(17, 2)]))
    expect([all.way.where, all.locker.where]).toEqual(['garage', 'garage'])
    sound(all)
  })
  it('is outside, against a drawn house with neither shed, garage nor workbench', () => {
    let c: Craft = empty('Made up')
    c = addRoom(c, { floor: 'main', x: -12, z: -12, w: 24, d: 24, finish: 'plank' })
    c = addHole(c, 'door', 'main', 0, 12)!
    const all = stands(compile(c))
    expect(all.locker.where).toBe('behind')
    expect(all.house.zone('main', all.locker.item.x, all.locker.item.z)).toBeUndefined()
    // its back to the wall
    expect(all.locker.item.z).toBeGreaterThan(-14)
    sound(all)
    // next to a workbench inside, if there is one
    const bench = stands(compile({ ...c, things: [{ floor: 'main', kind: 'workbench', x: -6, z: -9, w: 5, d: 2.2, h: 3, turn: 0, up: 1 }] }))
    expect(bench.locker.where).toBe('bench')
    sound(bench)
  })
  const every = (plan: Plan, items = original(plan)) => { const all = down(plan, items); return { ...all, lockers: lockersOf(all.house, all.items, all.way) } }
  it.each((Object.keys(HOMES) as (keyof typeof HOMES)[]).map((id) => [id]))('is in the shed of the starter %s, and nowhere else', (id) => {
    const all = every(starter(id))
    const wheres = all.lockers.map((l) => l.where)
    expect(wheres).toEqual(['shed'])
    expect(all.lockers[0].item.h).toBeGreaterThan(5)
  })
  it('is in the garage and in the shed, where there are both', () => {
    const plan = withShed(withGarage([car(17, 2)]))
    expect(every(plan).lockers.map((l) => l.where)).toEqual([expect.stringMatching(/^shed/), 'garage'])
  })
  it('is where somebody has put it in the Editor, and comes back by itself when the last of them is gone', () => {
    const plan = withGarage([car(17, 2)])
    const own = { ...lockerOf(...(({ house, items, way }) => [house, items, way] as const)(down(plan))).item, key: 'mine 1', x: 3, z: 3 }
    expect(every(plan, [...original(plan), own]).lockers.map((l) => l.item.key)).toEqual(['mine 1'])
    expect(every(plan).lockers).toHaveLength(1)
  })
  it('stands somewhere even where the map is wrong about everything', () => {
    const { house, items, way } = down(shedless('family'))
    expect(lockerOf(house, items, way, { clear: () => false }).item.kind).toBe('locker')
  })
})

describe('ground of its own', () => {
  it('is under every house', () => {
    for (const id of Object.keys(HOMES) as (keyof typeof HOMES)[]) expect(landless(shedless(id))).toBeNull()
    expect(landless(withGarage())).toBeNull()
  })
  it('is not under a floor of a building, unless stairs lead up to it', () => {
    const plan = shedless('bungalow')
    const lift = (zones: Plan['house']['zones']['main']) => zones.map(([q, y, c]): (typeof zones)[number] => [q, y + 20, c + 20])
    const flat: Plan = { ...plan, house: { ...plan.house, steps: [], zones: { base: [], main: lift(plan.house.zones.main), up: [] } } }
    expect(landless(flat)).toMatch(/ground/)
    expect(landless({ ...flat, house: { ...flat.house, steps: [[box(0, 15, 4, 40), 'N', 34, 0, 21]] } })).toBeNull()
  })
})
