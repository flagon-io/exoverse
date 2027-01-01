import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { readBlueprint } from './blueprint.schema'
import { apply, edgesOn, facing, feet, fromLot, heldBack, into, keepsWalks, HOLES, length, onWall, type Op, type Piece, roomFor, walksIn } from './building'
import { areaOf, spotIn } from '../base/cells'
import { CROOKED } from './crooked'
import { type Building, type Form, type Porch, readForm } from './form'
import { form, linesOn, roomsOn } from './forming'
import { raise } from './house'
import { open } from './opening'
import type { Point } from './plan'
import { TRIM } from './porches'

const frozen = <T,>(o: T): T => { if (o && typeof o === 'object') { Object.freeze(o); for (const v of Object.values(o)) frozen(v) } return o }
const from = (file: string) => frozen(readForm(JSON.parse(JSON.stringify(open(readBlueprint(JSON.parse(readFileSync(file, 'utf8')))).form))))
const read = (id: string) => from(`../../content/homes/starters/${id}.json`)
const HOMES: [string, Form][] = [...['bungalow', 'family', 'narrow', 'town'].map((id): [string, Form] => [id, read(id)]), ['crooked', frozen(open(readBlueprint(CROOKED)).form)]]
/** A plain house of two floors that nobody redecorates, for whatever needs to know where its walls are. */
const family = from('src/rules/home/house.fixture.json')
const house = (f: Form) => f.buildings[0]
/** The stretch of wall with this spot on it. */
function at(f: Form, level: string, p: Point): Piece {
  const b = house(f)
  for (const e of edgesOn(b, level)) {
    const [q, r] = [b.corners[e.a], b.corners[e.b]]
    const long = Math.hypot(r[0] - q[0], r[1] - q[1])
    const k = ((p[0] - q[0]) * (r[0] - q[0]) + (p[1] - q[1]) * (r[1] - q[1])) / long / long
    if (k > 0 && k < 1 && Math.hypot(q[0] + (r[0] - q[0]) * k - p[0], q[1] + (r[1] - q[1]) * k - p[1]) < 0.02) return { wall: e.of, i: e.i }
  }
  throw new Error(`no wall at ${p} on ${level}`)
}
const does = (f: Form, op: Op extends infer O ? (O extends Op ? Omit<O, 'of'> : never) : never): Form => frozen(readForm(JSON.parse(JSON.stringify(apply(f, { of: 'house', ...op } as Op)))))
const spot = (b: Building, id: string) => { const o = b.openings.find((e) => e.id === id)!; return onWall(b, b.walls.find((w) => w.id === o.wall)!, o.at).at.map((n) => Math.round(n * 100) / 100) }
const room = (f: Form, name: string) => { const b = house(f); for (const l of b.levels) for (const r of roomsOn(b, l).rooms) if (r.room.name === name) return r; return undefined }
const size = (f: Form, name: string) => { const r = room(f, name); return r ? Math.round((areaOf(r.cell.outline) - r.cell.holes.reduce((s, h) => s + Math.abs(areaOf(h)), 0)) * 100) / 100 : 0 }
const problems = (f: Form) => form(f).problems
const boxed = (f: Form) => { const q = form(f).plan.site.house; return [Math.min(...q.map((p) => p[0])), Math.min(...q.map((p) => p[1])), Math.max(...q.map((p) => p[0])), Math.max(...q.map((p) => p[1]))] }

describe('a room that is pushed', () => {
  const pushed = (f: Form, name: string, by: Point) => { const id = room(f, name)!.room.id; return heldBack(f, does(f, { do: 'move_room', room: id, by }), 'house', id, by) }
  it('says why it stays, and nothing when it goes', () => {
    expect(pushed(family, 'Landing', [0, 2])).toBeNull()
    expect(pushed(family, 'Landing', [2, 0])).toBeNull()
    expect(pushed(family, 'Kitchen', [1, 1])).toBeNull()
    expect(pushed(family, 'Bathroom', [60, 0])).toMatch(/no more room that way/)
  })
})

describe('a wall that is pushed', () => {
  it('takes the floor above, the openings, the porch and the roof along', () => {
    const f = does(family, { do: 'move_wall', at: at(family, 'main', [0, 14]), by: [0, 4] })
    expect(problems(f)).toEqual([])
    expect(boxed(f)).toEqual([-20, -14, 20, 18])
    expect(form(f).plan.house.zones.up.every(([q]) => q.every((p) => p[1] !== 14))).toBe(true)
    expect(spot(house(f), 'opening 2')).toEqual([0, 18])
    expect(spot(house(f), 'opening 9')).toEqual(spot(house(family), 'opening 9')) // on the wall that got longer
    expect(f.decks.map((d) => d.outline[0][1])).toEqual([18, -18, -26])
    expect(f.devices.find((d) => d.id === 'light.front-door')!.at).toEqual([3, 18.5])
    expect(f.devices.find((d) => d.id === 'computer.1')!.at).toEqual([18.6, 8.3]) // at the side, where nothing moved
    expect(f.site.plants.filter((p) => p.kind === 'shrub').every((p) => p.at[1] === 20.5)).toBe(true)
    expect(house(f).roofs[0].corners).toHaveLength(4)
    expect(Math.max(...form(f).plan.house.roofs.house.flatMap(([q]) => q.map((p) => p[1])))).toBeCloseTo(19.3)
  })
  it('is where it was once it is pushed back', () => {
    const f = does(family, { do: 'move_wall', at: at(family, 'main', [0, 14]), by: [0, 4] })
    expect(form(does(f, { do: 'move_wall', at: at(f, 'main', [0, 18]), by: [0, -4] })).plan).toEqual(form(family).plan)
  })
  it('pushes the television, and that what is in front of it', () => {
    const f = does(family, { do: 'move_wall', at: at(family, 'main', [-15, -1]), by: [0, 4] })
    const z = (g: Form, kind: string, x: number, from: number) => g.things.filter((t) => t.level === 'main' && t.kind === kind && t.at[0] === x && t.at[1] >= from).map((t) => t.at[1])[0]
    expect(z(family, 'tvstand', -15.7, -1)).toBe(0.1)
    expect(z(f, 'tvstand', -15.7, -1)).toBeGreaterThan(3.6)
    expect(z(f, 'television', -15.7, -1)).toBeCloseTo(z(f, 'tvstand', -15.7, -1) + z(family, 'television', -15.7, -1) - 0.1)
    expect(z(f, 'table', -15.7, -1) - z(f, 'tvstand', -15.7, -1)).toBeGreaterThan(1.4)
  })
  it('makes one room larger and the other smaller', () => {
    const f = does(family, { do: 'move_wall', at: at(family, 'main', [-4, -8]), by: [3, 0] })
    expect(problems(f)).toEqual([])
    expect([size(family, 'Kitchen'), size(f, 'Kitchen')]).toEqual([16 * 13, 19 * 13])
    expect(boxed(f)).toEqual(boxed(family))
    expect(f.devices.find((d) => d.id === 'wall.kitchen')!.at).toEqual([-1.4, -3])
    expect(f.devices.find((d) => d.id === 'light.kitchen')!.at[0]).toBeCloseTo(-10.5) // still in the middle
  })
  it('stops before the next one', () => {
    const f = does(family, { do: 'move_wall', at: at(family, 'main', [-4, -8]), by: [-90, 0] })
    expect(size(f, 'Kitchen')).toBe(13)
    expect(problems(f).filter((p) => p.say.startsWith('No walls'))).toEqual([])
  })
  it('leaves a step where only a part of it goes', () => {
    const f = does(family, { do: 'move_wall', at: at(family, 'main', [-12, -14]), by: [0, -5], alone: true })
    expect(problems(f)).toEqual([])
    expect(size(f, 'Kitchen')).toBe(16 * 18)
    expect(size(f, 'Living room')).toBe(size(family, 'Living room'))
    expect(boxed(f)).toEqual([-20, -19, 20, 14])
    expect(size(f, 'Primary bedroom')).toBe(16 * 19) // and upstairs with it
    // one roof over a house stays one roof
    expect(house(f).roofs.filter((r) => r.name !== 'shed')).toHaveLength(1)
    expect(house(f).roofs[0].corners).toBeUndefined()
  })
  it('goes as far as it was split', () => {
    let f = does(family, { do: 'split_wall', at: at(family, 'main', [15, 14]), from: 28 })
    f = does(f, { do: 'move_wall', at: at(f, 'main', [15, 14]), by: [0, 3] })
    expect(problems(f)).toEqual([])
    expect(size(f, 'Living room')).toBe(size(family, 'Living room') + 36)
    expect(size(f, 'Landing')).toBe(size(family, 'Landing') + 36)
  })
  it('keeps the angle of what is attached', () => {
    const b = house(family)
    const slanted = frozen({ ...family, buildings: [{ ...b, corners: { ...b.corners, 'main 4': [-6, -1] as Point } }] })
    const f = does(slanted, { do: 'move_wall', at: at(slanted, 'main', [-15, -1]), by: [0, 2] })
    const [p, q] = [house(f).corners['main 4'], house(f).corners['main 6']]
    expect((p[0] - q[0]) / (p[1] - q[1])).toBeCloseTo(-2 / 13)
    expect(p[1]).toBe(1)
  })
})

describe('corners and rooms', () => {
  it('keeps a corner square', () => {
    const f = does(family, { do: 'move_corner', corner: 'main 2', to: [23, 16] })
    expect(boxed(f)).toEqual([-20, -14, 23, 16])
    expect(problems(f)).toEqual([])
    expect(house(f).roofs[0].corners).toHaveLength(4)
  })
  it('or lets it go anywhere, and the roof finds a way', () => {
    const f = does(family, { do: 'move_corner', corner: 'main 2', to: [26, 18], free: true })
    expect(form(f).plan.site.house).toContainEqual([26, 18])
    expect(house(f).corners['up 2']).toEqual([26, 18])
    expect(problems(f)).toEqual([])
    expect(house(f).roofs[0].corners).toBeUndefined()
  })
  it('keeps a wall straight that turns, on every floor', () => {
    const town = HOMES[3][1]
    const [[c]] = Object.entries(house(town).corners).filter(([k, p]) => k.startsWith('main') && p[0] === -12 && p[1] === 18)
    const f = does(town, { do: 'move_corner', corner: c, to: [-17, 23], free: true })
    const b = house(f)
    expect(problems(f)).toEqual([])
    const [joint] = Object.entries(house(town).corners).filter(([k, p]) => k.startsWith('up') && p[0] === 0 && p[1] === 18)
    const [x, z] = b.corners[joint[0]]
    expect(x).toBe(0) // the wall between the rooms keeps its line
    expect(z).toBeCloseTo(18 + (5 * 12) / 29, 3)
  })
  it('moves a room between its neighbors', () => {
    const f = does(family, { do: 'move_room', room: room(family, 'Bathroom')!.room.id, by: [2, 0] })
    expect(size(f, 'Bathroom')).toBe(size(family, 'Bathroom'))
    expect(size(f, 'Primary bedroom')).toBe(size(family, 'Primary bedroom') + 28)
    expect(size(f, 'Bedroom')).toBe(size(family, 'Bedroom') - 28)
    expect(spot(house(f), 'opening 14')[0]).toBe(spot(house(family), 'opening 14')[0] + 2)
    expect(f.devices.find((d) => d.id === 'light.bath')!.at).toEqual([2, -7])
    expect(problems(f)).toEqual([])
  })
  it('draws a room beside the house, sharing a wall', () => {
    const f = does(family, { do: 'add_room', level: 'main', corners: [[20, -14], [32, -14], [32, 0], [20, 0]] })
    expect(size(f, 'New room')).toBe(12 * 14)
    expect(edgesOn(house(f), 'main').filter((e) => house(f).corners[e.a][0] === 20 && house(f).corners[e.b][0] === 20).length).toBe(3)
    expect(house(f).roofs.filter((r) => r.name !== 'shed')).toHaveLength(2)
    expect(house(f).roofs.at(-1)).toMatchObject({ level: 'main' })
    expect(problems(f)).toEqual([])
    // and takes it away again
    const back = does(f, { do: 'remove_room', room: room(f, 'New room')!.room.id })
    expect(form(back).plan.site.house).toEqual(form(family).plan.site.house)
    expect(house(back).corners).toEqual(house(family).corners)
  })
})

describe('walls that come and go', () => {
  it('divides a room and makes it one again', () => {
    const f = does(family, { do: 'add_wall', level: 'main', path: [[-6, -14], [-6, -1]] })
    expect(size(f, 'Kitchen') + size(f, 'New room')).toBe(16 * 13)
    expect(room(f, 'New room')!.room.finish).toBe('tile')
    const back = does(f, { do: 'remove_wall', at: at(f, 'main', [-6, -7]) })
    expect(form(back).plan).toEqual(form(family).plan)
  })
  it('takes the openings of a wall with it, and only there', () => {
    const f = does(family, { do: 'remove_wall', at: at(family, 'up', [0, 0]) })
    expect(house(f).openings.map((o) => o.id)).not.toContain('opening 17')
    expect(house(f).openings).toHaveLength(house(family).openings.length - 1)
    expect(house(f).rooms.map((r) => r.name)).not.toContain('Bathroom')
    expect(spot(house(f), 'opening 18')).toEqual(spot(house(family), 'opening 18'))
  })
  it('changes one stretch and nothing else', () => {
    const f = does(family, { do: 'set_wall', at: at(family, 'up', [0, 0]), to: { thick: 0.6, high: 3.5 } })
    expect(house(f).walls.filter((w) => w.high)).toHaveLength(1)
    for (const id of ['opening 16', 'opening 17', 'opening 18']) expect(spot(house(f), id)).toEqual(spot(house(family), id))
    const open = does(family, { do: 'set_wall', at: at(family, 'main', [-4, -8]), to: { open: true } })
    expect(size(open, 'Kitchen')).toBe(size(family, 'Kitchen'))
    expect(house(open).lines).toHaveLength(1)
  })
  it('builds a house on bare grass', () => {
    const bare = frozen({ ...family, things: [], devices: [], decks: [], buildings: [{ ...house(family), levels: [house(family).levels[0]], corners: {}, walls: [], openings: [], rooms: [], stairs: [], roofs: [] }] })
    let f = does(bare, { do: 'add_room', level: 'main', corners: [[0, 0], [20, 0], [20, 14], [0, 14]], finish: 'tile' })
    expect(house(f).roofs).toHaveLength(1)
    // its front door comes by itself, on the side of the street, with a porch, and boards on its walls
    expect(house(f).openings[0]).toMatchObject({ kind: 'door', doors: [{ name: 'Front door' }], porch: { kind: 'porch' } })
    expect(spot(house(f), 'opening 1')).toEqual([10, 14])
    // and a few windows: on both sides of the door, two in the long wall at the back, one at either end
    expect(house(f).openings.slice(1).map((o) => o.kind)).toEqual(Array(6).fill('window'))
    expect(house(f).openings.slice(1).map((o) => spot(house(f), o.id).map((n) => Math.round(n))).sort((p, q) => p[1] - q[1] || p[0] - q[0])).toEqual([[5, 0], [15, 0], [0, 7], [20, 7], [4, 14], [16, 14]])
    expect(form(f).problems).toEqual([])
    const small = house(does(bare, { do: 'add_room', level: 'main', corners: [[0, 0], [8, 0], [8, 5], [0, 5]] })).openings
    expect(small.map((o) => o.kind)).toEqual(['door', 'window'])
    f = { ...f, buildings: f.buildings.with(0, { ...house(f), openings: house(f).openings.slice(0, 1) }) }
    expect(house(f).trim).toEqual(TRIM)
    f = does(f, { do: 'add_opening', wall: at(f, 'main', [10, 0]).wall, from: 10, hole: 'door' })
    expect(house(f).openings[1]).toMatchObject({ doors: [{ name: 'Door 1' }], porch: { kind: 'step' } })
    // and a second room is only that
    f = does(f, { do: 'add_room', level: 'main', corners: [[20, 0], [30, 0], [30, 14], [20, 14]] })
    expect(form(f).plan.floors.main.doors).toHaveLength(2)
    expect(problems(f)).toEqual([])
  })
})

describe('what is in front of a door', () => {
  const bare = does({ ...family, decks: [], buildings: [{ ...house(family), openings: house(family).openings.map(({ porch: _, ...o }) => o) }] }, { do: 'set_trim', to: { corners: true } })
  const put = (to: Partial<Porch> | null, f = bare) => does(f, { do: 'set_porch', opening: 'opening 2', to: to as Porch })
  const laid = (f: Form) => form(f).plan.house.outside
  it('is put there, changed and taken away again', () => {
    const f = put({ kind: 'porch', width: 14 })
    expect(house(f).openings.find((o) => o.id === 'opening 2')!.porch).toEqual({ kind: 'porch', width: 14 })
    expect(laid(f)).toHaveLength(laid(bare).length + 2)
    expect(house(put({ depth: 40 }, f)).openings.find((o) => o.id === 'opening 2')!.porch).toEqual({ kind: 'porch', width: 14, depth: 24 })
    // another kind begins with its own size, but its steps stay where they go
    expect(house(put({ kind: 'deck' }, put({ down: 'left' }, f))).openings.find((o) => o.id === 'opening 2')!.porch).toEqual({ kind: 'deck', down: 'left' })
    expect(put({ width: null } as never, f).buildings[0].openings.find((o) => o.id === 'opening 2')!.porch).toEqual({ kind: 'porch' })
    expect(form(put(null, f)).plan).toEqual(form(bare).plan)
  })
  it('goes along with the wall and with its door', () => {
    const f = put({ kind: 'stoop' })
    const pushed = does(f, { do: 'move_wall', at: at(f, 'main', [0, 14]), by: [0, 4] })
    const z = (g: Form) => Math.max(...laid(g).slice(laid(bare).length).flatMap(([q]) => q.map((p) => p[1])))
    expect(z(pushed)).toBeCloseTo(z(f) + 4)
    const slid = does(f, { do: 'move_opening', opening: 'opening 2', wall: 'wall 1', from: 24 })
    expect(laid(slid).at(-1)![0][0][0]).toBeCloseTo(laid(f).at(-1)![0][0][0] + 4)
  })
  it('is only for doors that lead out', () => {
    const inner = house(family).openings.find((o) => o.kind === 'door' && !['opening 2'].includes(o.id) && !facing(house(family), o))!
    expect(does(bare, { do: 'set_porch', opening: inner.id, to: { kind: 'step' } })).toEqual(bare)
    const window = does(put({ kind: 'step' }), { do: 'set_opening', opening: 'opening 2', to: { hole: 'window' } })
    expect(house(window).openings.find((o) => o.id === 'opening 2')!.porch).toBeUndefined()
  })
  it('takes the step at the back, the bed beside it, the floor covering and the stones along', () => {
    const f = read('narrow')
    const b = house(f)
    const back = Math.min(...edgesOn(b, 'main').map((e) => b.corners[e.a][1]))
    const wall = edgesOn(b, 'main').find((e) => b.corners[e.a][1] === back && b.corners[e.b][1] === back)!
    const stones = (g: Form) => walksIn(g).filter((w) => w.made === 'stones').length
    expect(stones(f)).toBe(1)
    for (const by of [2, 4, 8]) {
      const now = does(f, { do: 'move_wall', at: { wall: wall.of, i: wall.i }, by: [0, -by] })
      const [bed, lino] = ['garden', 'lino'].map((k) => now.things.find((t) => t.kind === k)!)
      expect(lino.size[1]).toBeCloseTo(f.things.find((t) => t.kind === 'lino')!.size[1] + by)
      for (const { outline: [p, q, r] } of now.decks) expect(into({ at: bed.at, turn: bed.turn, w: bed.size[0], d: bed.size[1] }, { at: [(p[0] + r[0]) / 2, (p[1] + r[1]) / 2], turn: 0, w: Math.abs(q[0] - p[0]), d: Math.abs(r[1] - q[1]) })).toBe(false)
      expect(stones(keepsWalks(f, now))).toBe(1)
    }
    expect(keepsWalks(f, f)).toBe(f)
  })
  it('leaves homes as they were that say nothing about it', () => {
    for (const [, f] of HOMES) expect(form(f).plan.house.trims).toBeUndefined()
  })
})

describe('openings', () => {
  const b = house(family)
  const front = b.walls.find((w) => w.id === 'wall 1')!
  it('finds room between the others', () => {
    expect(roomFor(b, front, 8, 3, 'opening 1')).toBe(8)
    expect(roomFor(b, front, 19, 3)).toBeCloseTo(16.85)
    expect(roomFor(b, front, 0, 3)).toBeCloseTo(1.756, 2)
    expect(roomFor(b, front, 10, 12)).toBeNull()
  })
  it('slides, grows and turns into something else', () => {
    let f = does(family, { do: 'move_opening', opening: 'opening 2', wall: 'wall 1', from: 24 })
    expect(spot(house(f), 'opening 2')).toEqual([4, 14])
    f = does(f, { do: 'set_opening', opening: 'opening 2', to: { hole: 'double', hinge: true } })
    expect(house(f).openings.find((o) => o.id === 'opening 2')).toMatchObject({ width: 5, doors: [{ name: 'Front door' }, {}] })
    f = does(f, { do: 'set_opening', opening: 'opening 2', to: { hole: 'window', sill: 2 } })
    expect(house(f).openings.find((o) => o.id === 'opening 2')).toMatchObject({ kind: 'window', sill: 2 })
    f = does(f, { do: 'move_opening', opening: 'opening 2', wall: 'wall 9', from: 14 })
    expect(spot(house(f), 'opening 2')).toEqual([-6, 14])
    expect(problems(f)).toEqual([])
  })
  it('makes room for a wall that ends there, and is never cut in two', () => {
    const f = does(family, { do: 'add_wall', level: 'main', path: [[-12, 5], [-12, 14]] })
    const o = house(f).openings.find((e) => e.id === 'opening 1')!
    expect(Math.abs(o.at - 8)).toBeGreaterThan(o.width / 2)
    expect(problems(f)).toEqual([])
    const g = does(family, { do: 'split_wall', at: at(family, 'main', [-1, 14]), from: 7 })
    const b = house(g)
    expect(Object.values(b.corners)).toContainEqual([-15.5, 14])
  })
})

describe('lengths', () => {
  it('reads what people type', () => {
    for (const [t, n] of [['12', 12], ["12' 6\"", 12.5], ['12′6″', 12.5], ['12 6', 12.5], ['6"', 0.5], ['3.048 m', 10], ['305cm', 305 / 30.48], ['12.25', 12.25], ['12 ft 3 in', 12.25], ['-2', -2], ['12′ 6½″', 12 + 6.5 / 12]] as const) expect(length(t), t).toBeCloseTo(n)
    for (const t of ['', 'wide', '1 2 3', "'"]) expect(length(t), t).toBeNull()
  })
  it('writes them so that it can read them again', () => {
    expect([12.5, 0.5, 12, 9 + 1 / 48].map(feet)).toEqual(['12′ 6″', '6″', '12′', '9′ ¼″'])
    for (const n of [12.5, 0.25, 7.125, 9 + 1 / 48, 31]) expect(length(feet(n))).toBeCloseTo(n, 1)
  })
})

/** Whatever somebody does, one after the other. */
describe.each(HOMES)('a day of building on the %s house', (_, first) => {
  it('always leaves a home that can be drawn, and never touches the one before', () => {
    let seed = 7
    const dice = () => (seed = (seed * 16807) % 2147483647) / 2147483647
    const pick = <T,>(all: T[]) => all[Math.floor(dice() * all.length)]
    const range = (a: number, b: number) => Math.round((a + dice() * (b - a)) * 2) / 2
    let f = first
    let ran = 0
    for (let n = 0; n < 160; n++) {
      if (n % 40 === 0) f = first
      const b = house(f)
      const level = pick(b.levels).id
      const edge = pick(edgesOn(b, level))
      if (!edge) continue
      const p = b.corners[edge.a]
      const wall = b.walls.find((w) => w.id === edge.of)
      const op = pick<() => Op | null>([
        () => ({ of: b.id, do: 'move_wall', at: { wall: edge.of, i: edge.i }, by: [range(-6, 6), range(-6, 6)], alone: dice() < 0.4 }),
        () => ({ of: b.id, do: 'move_wall', at: { wall: edge.of, i: edge.i }, by: [range(-3, 3), range(-3, 3)] }),
        () => ({ of: b.id, do: 'move_corner', corner: edge.a, to: [p[0] + range(-3, 3), p[1] + range(-3, 3)], free: dice() < 0.3 }),
        () => ({ of: b.id, do: 'move_room', room: pick(b.rooms)?.id ?? '', by: [range(-3, 3), range(-3, 3)] }),
        () => ({ of: b.id, do: 'add_wall', level, path: [p, dice() < 0.5 ? [p[0] + range(-14, 14), p[1]] : [p[0], p[1] + range(-14, 14)]] }),
        () => { const [x, z, w, d] = [p[0] + range(-9, 9), p[1] + range(-9, 9), range(4, 14), range(4, 14)]; return { of: b.id, do: 'add_room', level, corners: [[x, z], [x + w, z], [x + w, z + d], [x, z + d]] } },
        () => ({ of: b.id, do: 'split_wall', at: { wall: edge.of, i: edge.i }, from: range(1, 20) }),
        () => ({ of: b.id, do: 'set_wall', at: { wall: edge.of, i: edge.i }, to: pick([{ thick: 0.55 }, { high: 3.5 }, { open: true }, { open: false }]) }),
        () => ({ of: b.id, do: 'remove_wall', at: { wall: edge.of, i: edge.i } }),
        () => (wall ? { of: b.id, do: 'add_opening', wall: wall.id, from: range(0, 30), hole: pick(Object.keys(HOLES) as (keyof typeof HOLES)[]) } : null),
        () => (wall && b.openings.length ? { of: b.id, do: 'move_opening', opening: pick(b.openings).id, wall: wall.id, from: range(0, 30) } : null),
        () => (b.openings.length ? { of: b.id, do: 'set_opening', opening: pick(b.openings).id, to: { width: range(2, 8), hinge: true } } : null),
        () => ({ of: b.id, do: 'remove_room', room: pick(b.rooms)?.id ?? '' }),
      ])()
      if (!op) continue
      const what = () => `${n}: ${JSON.stringify(op)}`
      let next: Form
      try { next = apply(f, op) } catch (e) { throw new Error(`${what()}: ${(e as Error).stack}`) }
      const text = JSON.stringify(next)
      expect(/null|NaN/.test(text.replaceAll('"foot":null', '')), what()).toBe(false)
      frozen(next)
      expect(() => readForm(JSON.parse(text)), what()).not.toThrow()
      const made = form(next)
      expect(() => raise(made.plan), what()).not.toThrow()
      const now = house(next)
      if (op.do === 'move_wall' || op.do === 'move_corner' || op.do === 'move_room') {
        expect(now.rooms.map((r) => r.id), what()).toEqual(b.rooms.map((r) => r.id))
        expect(now.openings.length, what()).toBe(b.openings.length)
      }
      // two walls are never in one place, and corners never on top of each other without being one
      for (const l of now.levels) {
        const seen = new Set<string>()
        for (const e of edgesOn(now, l.id)) {
          const key = [now.corners[e.a], now.corners[e.b]].map((q) => q.map((v) => v.toFixed(2)).join()).sort().join(' ')
          expect(e.a !== e.b, what()).toBe(true)
          expect(seen.has(key), `${what()} twice ${key}`).toBe(false)
          seen.add(key)
        }
      }
      for (const l of now.levels) for (const r of roomsOn(now, l).rooms) spotIn(r.cell)
      ran++
      f = next
    }
    expect(ran).toBeGreaterThan(110)
  }, 60_000)
})
it('knows the lot from the building', () => {
  const b = { at: [10, 5] as Point, turn: 90 }
  expect(fromLot(b, [10, 15]).map((n) => Math.round(n) + 0)).toEqual([10, 0])
  expect(linesOn(house(family), 'main').length).toBeGreaterThan(5)
})
