import { afterAll, describe, expect, it } from 'vitest'
import type { Point } from '@/rules/home/plan'
import { addDecks, addGround, dropLot, footing, landBy, startWalk, support, walk } from '@/rules/play/walk'
import { Kit } from '@/scene/earth/landmarks'
import { STONES } from '@/scene/earth/roman/parts'
import { ANGELO, HIGH, LAST } from './angelo'
import { FLIGHTS, FLOOR as NAVE, ROOFS, TOWER as NORTH } from './duomo'
import { CLIMB, DOOR as CORNER, FLOOR as FIRST, FLORENCE, FONT, GATE as OUT, RING as WALK, TOP as LANTERN, TOWER as ROUND, WAY as SHELLS } from './florence'
import { MIDDLE, ROOMS } from './galleria'
import { MILAN } from './milan'
import { GATE, PETERS, ROOF, STEPS, TOP, TOWER, WAY } from './peters'
import type { Level, Place } from './pieces'
import { PLACES } from './places'

const build = (all: Place['pieces'], fine: boolean) => {
  const k = new Kit()
  const s = STONES()
  for (const p of all) for (const d of p.draw) d(k, s, fine)
  return k
}
const size = (all: Place['pieces'], fine: boolean) => build(all, fine).s.size

describe.each(Object.entries(PLACES))('%s', (id, place) => {
  it('stays within what it may cost', () => {
    const { pieces, road } = place!
    const far = pieces.filter((p) => !p.inner)
    if (process.env.SAY) process.stderr.write(`${id}: ${size(pieces, true)}, far: ${size(far, false)}, each: ${pieces.map((p) => `${size([p], true)}/${p.inner ? 0 : size([p], false)}`).join(' ')}\n`)
    expect(size(pieces, true)).toBeLessThan(150_000)
    expect(size(far, false)).toBeLessThan(45_000)
    if (road) { const k = new Kit(); road(k, STONES()); expect(k.s.size).toBeLessThan(12_000) }
  })
  it('has nothing in it that isn\'t a number', () => {
    const m = build(place!.pieces, true).s.arrays()
    expect(m.points.every(Number.isFinite)).toBe(true)
    expect(m.edges.every(Number.isFinite)).toBe(true)
  })
  it('has level ground that never overlaps', () => {
    const { pads } = place!
    pads.forEach((a: Level, i) => pads.slice(i + 1).forEach((b) => expect(Math.abs(a.at[0] - b.at[0]) >= a.half + b.half || Math.abs(a.at[1] - b.at[1]) >= a.deep + b.deep).toBe(true)))
  })
})

/** Somebody who runs from spot to spot, the way the game does it. Gives back how high they got, or where they are stuck. */
const AWAY = 40_000
function run(start: Point, y: number, spots: Point[]) {
  const me = { ...startWalk(), x: start[0] + AWAY, z: start[1], y }
  let high = y
  for (const [i, [u, w]] of spots.entries()) {
    const [a, b] = [u + AWAY, w]
    for (let t = 0; Math.hypot(a - me.x, b - me.z) > 1.2; t++) {
      if (t > 1500) return `stuck on the way to ${i} (${u.toFixed(1)}, ${w.toFixed(1)}) at ${(me.x - AWAY).toFixed(1)}, ${me.z.toFixed(1)}, ${me.y.toFixed(1)} up`
      walk(me, { forward: 1, right: 0, yaw: Math.atan2(me.x - a, me.z - b), run: false, jump: false }, 0.05)
      high = Math.max(high, me.y)
    }
  }
  return Math.round(me.y * 10) / 10
}
const around = (r: number, a: number): Point => [Math.cos(a) * r, Math.sin(a) * r]

describe('Saint Peter\'s', () => {
  addGround('peters test', build(PETERS.pieces.slice(0, 2), true).blocks, { x: AWAY, z: 0, turn: 0 })
  afterAll(() => dropLot('peters test'))
  it('can be walked into through the middle, and around the canopy', () => {
    expect(run([0, 484], 0.5, [[0, 440], [0, 380], [0, 100], [34, 34], [120, 0], [180, 20], [180, -20], [34, -34], [0, -150], [-34, -34], [-150, 0], [-34, 34], [0, 120], [30, 130], [77, 130], [77, 340], [77, 410]])).toBe(0.5)
  })
  it('has a way up to the roof', () => {
    const [u, w] = TOWER.at
    const turn = Array.from({ length: 8 * 16 }, (_, i): Point => { const a = Math.PI + 0.25 + (i / 16) * Math.PI * 2; return [u + Math.cos(a) * 5.4, w + Math.sin(a) * 5.4] })
    expect(run([100, w], 0.5, [[130, w], ...turn, [u - 5.4, w - 0.6], [u - 20, w], [86, 380], [86, 120], [77, 77]])).toBe(ROOF)
  })
  it('has another one between the two shells of the dome, out to the walk inside and up to the lantern', () => {
    const at = (s: { a: number; r: number }): Point => around(s.r, s.a)
    const door = around(74, WAY[0].a)
    const inside = WAY.filter((s) => s.y <= 176)
    const mid = (GATE[0] + GATE[1]) / 2
    expect(run([80, 80], ROOF, [door, ...inside.slice(1, -2).map(at), around(73, mid), around(65, mid), around(65, mid + 0.4)])).toBe(176)
    expect(run(door, ROOF, [...WAY.slice(1).map(at), around(21, WAY.at(-1)!.a + 0.2), around(27.5, WAY.at(-1)!.a + 1), around(27.5, WAY.at(-1)!.a + 2.5)])).toBe(TOP)
  })
  it('lets nobody fall off the roof by walking on', () => {
    expect(support(AWAY + 86, 200, ROOF)).toBe(ROOF)
    expect(run([86, 200], ROOF, [[190, 200]])).toContain('stuck')
  })
})
describe('Castel Sant\'Angelo', () => {
  addGround('angelo test', build(ANGELO.pieces.slice(0, 1), true).blocks, { x: AWAY, z: 3000, turn: 0 })
  afterAll(() => dropLot('angelo test'))
  it('can be climbed from the gate to the top', () => {
    const n = 90
    const start = Math.PI / 2 + 0.1
    const way = Array.from({ length: n + 1 }, (_, i): Point => around(84, start + ((LAST - start) * i) / n))
    const shift = (q: Point[]): Point[] => q.map(([a, b]) => [a, b + 3000])
    expect(run([6, 3190], 0, shift([[6, 150], [0, 125], [0, 85], ...way, around(84, LAST + 0.1), around(98, LAST + 0.3)]))).toBe(HIGH)
  })
})
describe('Milan', () => {
  const put = { x: AWAY, z: 6000, turn: 0 }
  addGround('milan test', build(MILAN.pieces, true).blocks, put)
  afterAll(() => dropLot('milan test'))
  const at = (q: Point[]): Point[] => q.map(([a, b]) => [a, b + 6000])
  const go = ([a, b]: Point, y: number, q: Point[]) => run([a, b + 6000], y, at(q))
  /** A spot in the Galleria, from the middle of its dome, z to the square. */
  const under = (x: number, z: number): Point => [MIDDLE[0] + z, MIDDLE[1] - x]
  it('has a cathedral one can walk into, along the aisles and around the choir', () => {
    expect(go([0, 360], 0, [[0, 330], [0, 270], [0, 60], [0, 20], [47, 16], [110, 0], [110, 47], [47, 47], [47, -80], [44, -120], [0, -145], [-44, -120], [-47, -80], [-47, 47], [-78, 80], [-78, 300], [-48, 300], [-48.7, 350]])).toBeLessThan(NAVE)
    expect(go([0, 270], NAVE, [[0, -20], [0, -34], [0, -52]])).toBeCloseTo(NAVE + 2.4)
  })
  it('has a way up to all three of its roofs, and nobody falls off them by walking on', () => {
    const [u, w] = NORTH.at
    const turn = Array.from({ length: 6 * 16 - 4 }, (_, i): Point => { const a = Math.PI / 2 + 0.1 + (i / 16) * Math.PI * 2; return [u + Math.cos(a) * 4.6, w + Math.sin(a) * 4.6] })
    const [one, two] = FLIGHTS
    const [a, b] = [one, two].map((f) => (f.u[0] + f.u[1]) / 2)
    expect(go([u, w + 14], 0, [[u, w + 5], ...turn, [u + 4.8, w - 0.8], [-90, w], [-82, 200], [a, one.w[0] - 6], [a, one.w[1] + 4], [-50, one.w[1] + 5], [b, two.w[0] + 6], [b, two.w[1] - 3], [-20, two.w[1] - 3], [0, 260], [0, 60]])).toBe(ROOFS[2])
    for (const [from, y, to] of [[[-82, 200], ROOFS[0], [-130, 200]], [[50, 200], ROOFS[1], [90, 200]], [[0, 200], ROOFS[2], [60, 205]]] as [Point, number, Point][]) expect(go(from, y, [to])).toContain('stuck')
  })
  it('has a street under glass that goes through to all four sides', () => {
    expect(go(under(0, 330), 0, [under(0, 0), under(0, -300)])).toBeLessThan(0.5)
    expect(go(under(200, 0), 0, [under(0, 0), under(-200, 0)])).toBeLessThan(0.5)
  })
  it('has shops one can walk into, but not through', () => {
    expect(ROOMS.length).toBeGreaterThanOrEqual(8)
    for (const { at: [u, w], turn, deep } of ROOMS) {
      const a = (turn * Math.PI) / 180
      const out = (d: number): Point => [u - Math.sin(a) * d, w + Math.cos(a) * d]
      expect(go(out(deep / 2 + 12), 0.3, [out(0)])).toBeLessThan(0.5)
      expect(go(out(0), 0.3, [out(-deep)])).toContain('stuck')
    }
  })
})
describe('Florence', () => {
  addGround('florence test', build(FLORENCE.pieces, true).blocks, { x: AWAY, z: 9000, turn: 0 })
  afterAll(() => dropLot('florence test'))
  const go = ([a, b]: Point, y: number, q: Point[]) => run([a, b + 9000], y, q.map(([u, w]) => [u, w + 9000]))
  const deep = CLIMB.at(CLIMB.low).reduce((a, b) => a + b) / 2
  const [u, w] = ROUND.at
  const by = (r: number, a: number): Point => [u + Math.cos(a) * r, w + Math.sin(a) * r]
  it('has a cathedral one can walk into, under the dome and into its three arms', () => {
    expect(go([0, 380], 0, [[0, 340], [0, 100], [0, 50], [40, 40], [90, 0], [115, 0], [60, 0], [38, -38], [0, -60], [0, -115], [0, -60], [-38, -38], [-60, 0], [-115, 0]])).toBeCloseTo(FIRST)
    expect(go([52, 380], 0, [[52, 340], [50, 300], [50, 180], [0, 185]])).toBeCloseTo(FIRST)
  })
  it('has stairs in its body, then between the shells: to the walk inside, and up to the lantern', () => {
    const turns = Array.from({ length: 13 * 8 - 1 }, (_, i): Point => by(4.6, CORNER + 0.15 + (i / 8) * Math.PI))
    expect(go(by(26, CORNER), 0, [by(10, CORNER), by(4.6, CORNER), ...turns, by(4.6, CORNER + Math.PI + 0.1), around(88, CORNER), around(deep, CORNER)])).toBeGreaterThanOrEqual(CLIMB.low)
    const at = (s: { a: number; r: number }): Point => around(s.r, s.a)
    const mid = (OUT[0] + OUT[1]) / 2
    expect(go(around(deep, CORNER), CLIMB.low, [...SHELLS.filter((s) => s.y <= WALK).slice(1, -2).map(at), around(79, mid), around(70, mid), around(70, mid + 0.4), around(70, mid + 2)])).toBe(WALK)
    const last = SHELLS.at(-1)!.a
    expect(go(around(deep, CORNER), CLIMB.low, [...SHELLS.slice(1).map(at), around(20, last + 0.2), around(27.5, last + 1), around(27.5, last + 2.5)])).toBe(LANTERN)
    expect(go(around(27.5, last + 2), LANTERN, [around(50, last + 2)])).toContain('stuck')
    expect(go(around(70, mid), WALK, [[0, 0]])).toContain('stuck')
  })
  it('has a baptistery that goes from one side to the other', () => {
    expect(go([FONT[0] + 80, FONT[1]], 0, [FONT, [FONT[0] - 14, FONT[1] + 12], [FONT[0] - 40, FONT[1]], [FONT[0] - 80, FONT[1]]])).toBeLessThan(1)
  })
})
describe('people on the ways of the map', () => {
  afterAll(() => { landBy(() => 0); for (const n of ['steps test', 'floor test']) dropLot(n) })
  it('go up the broad steps, also when they turn up halfway', () => {
    const steps = PETERS.decks![0]
    expect(steps.steps).toBe(true)
    // the land falls under them, from the church down to the square, but not as evenly as they do
    landBy((_, z) => (z < 505 ? 0 : z > 620 ? -26 : -26 * ((z - 505) / 115) ** 3))
    addGround('steps test', [], { x: AWAY, z: 0, turn: 0 })
    addDecks('steps test', [{ line: steps.line, half: steps.half, rails: [], stairs: 'flight', over: { ends: [steps.line[0], steps.line[1]], high: steps.high, part: [0, 1], rise: 0, long: STEPS.to - STEPS.from + 1 } }])
    let was = 0
    for (let z = STEPS.to - 1; z > STEPS.from; z -= 0.5) { was = footing(AWAY, z, was); expect(was).toBe(support(AWAY, z, 60)) }
    landBy((_, z) => (z < 487 ? 0 : -26))
    expect(footing(AWAY, 560, 0)).toBeGreaterThan(10)
    landBy(() => 0)
  })
  it('stand on a floor they can step up to, and go under a roof', () => {
    const box = (x: number, high: number, low = 0) => ({ outline: [[x, -5], [x + 30, -5], [x + 30, 5], [x, 5]] as Point[], low, high })
    addGround('floor test', [box(0, 0.7), box(1, 1.4), box(0, 48, 44)] as never, { x: AWAY, z: 9000, turn: 0 })
    let was = 0
    for (let x = -3; x < 20; x += 0.25) was = footing(AWAY + x, 9000, was)
    expect(was).toBeCloseTo(1.4)
    expect(footing(AWAY + 40, 9000, was)).toBe(0)
  })
})
