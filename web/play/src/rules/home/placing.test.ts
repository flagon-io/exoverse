/** Where a chore puts things in rooms that nobody has made easy: made-up ones, somewhere at sea. */
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { rect } from './house'
import { against, aside, awayFrom, blowerAt, CRATE, doorstep, HEAP, heapsAround, inSight, perch, rakeAt, type Thing } from './placing'
import { addGround, type Bare, dropLot } from '../play/walk'

const thing = (kind: string, x: number, z: number, w: number, d: number, h: number, y = 0, turn = 0): Thing => ({ kind, x, y, z, w, d, h, turn })
const block = (kind: string, x: number, z: number, w: number, d: number, high: number, low = 0): Bare => ({ kind: kind as Bare['kind'], outline: rect(x, z, w, d), low, high })

describe('a shed that is full up to its walls', () => {
  // ten by ten, with its door open to the front. The cabinet fills the left corner, so that beside it there is only the outside
  const at = 5000
  const cabinet = thing('shedbase', at + 2.5, 1.2, 5, 2, 3)
  const shelf = thing('wirerack', at + 7, 1, 1.4, 1.4, 5)
  const roof = thing('shedroof', at + 5, 5, 11, 11, 9.5)
  beforeAll(() => addGround('shed', [
    block('wall', at - 0.2, -0.2, 0.2, 10.4, 8), block('wall', at + 10, -0.2, 0.2, 10.4, 8), block('wall', at - 0.2, -0.2, 10.4, 0.2, 8),
    ...[cabinet, shelf].map((t) => block('thing', t.x - t.w / 2, t.z - t.d / 2, t.w, t.d, t.h)), block('thing', at + 5, 0.2, 1.3, 2, 6),
  ], { x: 0, z: 0, turn: 0 }))
  afterAll(() => dropLot('shed'))

  it('puts the leaf blower on the cabinet, whatever roof is over it', () => {
    expect(perch(cabinet, [cabinet, roof])).not.toBeNull()
    expect(blowerAt([cabinet, shelf, roof])).toMatchObject({ y: 3 })
  })
  it('puts nothing on what is really taken', () => {
    expect(perch(cabinet, [cabinet, thing('box', cabinet.x, cabinet.z, 5, 2, 1, 3)])).toBeNull()
  })
  it('leans the rake inside, and not behind the wall', () => {
    expect(against(cabinet)).toBeNull()
    const rake = rakeAt([cabinet, shelf, roof])!
    expect(rake.leans).toBe(true)
    expect(rake.at.x).toBeGreaterThan(at)
    expect(rake.at.x).toBeLessThan(at + 10)
  })
  it('lays the leaf blower on a crate next to tables that are folded up, and not on their edge', () => {
    expect(blowerAt([thing('plytables', at + 2.5, 1.2, 3.4, 1.5, 3)])).toMatchObject({ y: CRATE, crate: true })
  })
  it('has a crate as well where somebody has filled the cabinet, and moves nothing for it', () => {
    const box = thing('box', cabinet.x, cabinet.z, 5, 2, 1, 3)
    expect(blowerAt([cabinet, shelf, roof, box])).toMatchObject({ y: CRATE, crate: true })
  })
  it('is never in a corner behind another cabinet', () => {
    // the other one is in front of the right end of it, as in a kitchen around a corner
    const other = thing('shedbase', at + 4.6, 3.2, 1.6, 2, 3, 0, 90)
    expect(blowerAt([cabinet, other, shelf, roof])!.x).toBeLessThan(at + 3.5)
  })
})

describe('a front door up some steps', () => {
  // steps of 0.8 ft up to a porch, and a crack of a hand between that and the wall
  const at = 6000
  const porch = (wide: number, gap: number) => [
    ...[0, 1, 2, 3, 4].map((i) => block('step', at - 3, 10 - (i + 1), 6, 1, 0.8 * (i + 1))),
    block('slab', at - wide / 2, -1, wide, 6, 4.8), block('slab', at - 8, -9, 16, 8 - gap, 4.8, 4.6), block('wall', at - 8, -3.2, 16, 0.2, 14, 4.8),
  ]
  afterAll(() => dropLot('porch'))
  it.each([[0], [0.3]])('has the parcels up there, with a crack of %s ft in front of the door', (gap) => {
    addGround('porch', porch(12, gap), { x: 0, z: 0, turn: 0 })
    const o = doorstep([at, 30], 0)
    expect(o.y).toBeCloseTo(4.8)
    expect(Math.abs(o.x - at)).toBeGreaterThan(2)
    expect(o.z).toBeLessThan(5)
    dropLot('porch')
  })
  it('stops where the ground ends', () => {
    addGround('porch', [block('slab', at - 6, 5, 12, 5, 0.8)], { x: 0, z: 0, turn: 0 })
    expect(doorstep([at, 30], 0).y).toBeCloseTo(0)
  })
})

describe('in front of a house where the map has no street', () => {
  const at = 7000
  const lies = (n: number) => { afterAll(() => dropLot(`front ${n}`)) }
  it.each([0, 90, 200])('puts a mailbox beside the way out, and what goes next to it somewhere else, turned by %i', (turn) => {
    const post = aside([at, 0], turn, 1.6)!
    const cover = aside([at, 0], turn, 2, [post])!
    expect(Math.hypot(post.x - cover.x, post.z - cover.z)).toBeGreaterThan(4)
    // nothing right ahead of the door, whichever way that looks
    for (const p of [post, cover]) {
      const [c, s] = [Math.cos((turn * Math.PI) / 180), Math.sin((turn * Math.PI) / 180)]
      expect(Math.abs((p.x - at) * c + p.z * s)).toBeGreaterThan(6)
      expect(-(p.x - at) * s + p.z * c).toBeGreaterThan(4)
    }
  })
  lies(1)
  it('goes around what stands there', () => {
    const first = aside([at, 0], 0, 1.6)!
    addGround('front 1', [block('wall', first.x - 2, first.z - 2, 4, 4, 6)], { x: 0, z: 0, turn: 0 })
    const next = aside([at, 0], 0, 1.6)!
    expect(Math.hypot(next.x - first.x, next.z - first.z)).toBeGreaterThan(3)
  })
})

describe('where a walk begins, in front of the house', () => {
  const at = 11000
  // the house is 14 feet ahead, which is up the plan
  const house = (x: number, z: number) => Math.abs(x - at) < 12 && z < -14 && z > -50
  afterAll(() => dropLot('sight'))
  it('is right there if there is nothing in the way', () => {
    expect(inSight([at, 0], 0, house)).toEqual([at, 0])
  })
  it.each([['a fence', block('fence', at - 30, -4, 60, 0.4, 5)], ['a tree', block('tree', at - 1.5, -5, 3, 3, 20)]])('is somewhere else behind %s', (_, thing) => {
    addGround('sight', [thing], { x: 0, z: 0, turn: 0 })
    const to = inSight([at, 0], 0, house)!
    expect(to).not.toEqual([at, 0])
    expect(house(...to)).toBe(false)
    expect(Math.hypot(to[0] - at, to[1])).toBeLessThan(13)
    dropLot('sight')
  })
})

describe('heaps of leaves', () => {
  const at = 9000
  it('lie on nothing that one has to use, and not on the way to the door', () => {
    const free = heapsAround([at, 0], 0, [], [() => true])
    expect(free).toHaveLength(5)
    // a hatch, a bin or a bed right where they would be
    const things = free.slice(0, 3).map(([x, z], n) => thing('hatch', x + 1, z, 3.1, 3.1, 0.09, 0, n * 30))
    const around = heapsAround([at, 0], 0, things, [() => true])
    expect(around).toHaveLength(5)
    for (const p of [...free, ...around]) expect(Math.abs(p[0] - at) >= HEAP || p[1] >= 14).toBe(true)
    for (const p of around) for (const t of things) expect(awayFrom(t, p)).toBeGreaterThanOrEqual(HEAP)
  })
  it('stay on one’s own lawn', () => {
    const all = heapsAround([at, 0], 0, [], [([x]) => x < at])
    expect(all.length).toBeGreaterThan(2)
    expect(all.every(([x]) => x < at)).toBe(true)
  })
  it('are as many as somebody has to rake, even where hardly any grass is', () => {
    const grass = ([x, z]: [number, number]) => Math.abs(x - at - 12) < 4 && z > 0
    const all = heapsAround([at, 0], 0, [], [grass, () => true])
    expect(all).toHaveLength(5)
    expect(grass(all[0])).toBe(true)
  })
})
