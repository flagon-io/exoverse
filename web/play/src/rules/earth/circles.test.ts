import { expect, it } from 'vitest'
import type { Point } from '../home/plan'
import { circleAt, type Ends, into } from './circles'
import { dice } from '../base/dice'
import { go, piece, setOff } from './roads'
import type { Road } from './tile'

const pairs = (line: Point[]) => line.slice(1).map((b, i): [Point, Point] => [line[i], b])
const street: Point[] = [[0, -300], [0, -100], [0, 0]]
const house = (x: number, z: number): Point[] => [[x - 15, z - 15], [x + 15, z - 15], [x + 15, z + 15], [x - 15, z + 15], [x - 15, z - 15]]
/** A sidewalk that comes down one side, goes around the end of the street and up the other. */
const loop = (x: number, z: number, r: number): Point[] => [[x - 24, -300], ...Array.from({ length: 13 }, (_, k): Point => { const a = Math.PI * (1.25 - (k / 12) * 1.5); return [x + Math.cos(a) * r, z + Math.sin(a) * r] }), [x + 24, -300]]
const ends = (more: Partial<Ends> = {}): Ends => ({ streets: pairs(street), walks: [], houses: [], even: true, ...more })
const around = [house(-80, 0), house(80, 0), house(0, 80), house(60, 60)]

it('is as large as the sidewalk around it says, and where that says', () => {
  const c = circleAt(ends({ walks: pairs(loop(4, 6, 50)) }), street, 30)!
  expect(c.round).toBeGreaterThan(38)
  expect(c.round).toBeLessThan(43)
  expect(Math.hypot(c.at[0] - 4, c.at[1] - 6)).toBeLessThan(2)
})
it('is told by the houses where nobody drew a sidewalk', () => {
  expect(circleAt(ends({ houses: around }), street, 30)).toEqual({ at: [0, 0], round: 40 })
  // houses close by, nobody ahead, or a sidewalk that goes straight on
  expect(circleAt(ends({ houses: [...around, house(-40, 0)] }), street, 30)).toBeNull()
  expect(circleAt(ends({ houses: around.slice(0, 2) }), street, 30)).toBeNull()
  expect(circleAt(ends({ houses: around, walks: pairs([[24, -300], [24, 300]]) }), street, 30)).toBeNull()
})
it('is told by a house that looks at it, and by what the street is called', () => {
  const askew: Point[] = [[-95, 10], [-70, -15], [-50, 5], [-75, 30], [-95, 10]]
  expect(circleAt(ends({ houses: [house(-80, -70), askew] }), street, 30)?.round).toBe(34)
  expect(circleAt(ends({ houses: [house(-80, -70), askew], even: false }), street, 30)).toBeNull()
  expect(circleAt(ends({ houses: [house(-80, -70)] }), street, 30)).toBeNull()
  for (const [name, has] of [['Sea Circle', true], ['Gull Ct', true], ['Cove Street', false], ['Circle Drive', false]] as const) expect(!!circleAt(ends({ houses: [house(-80, -70)] }), street, 30, name)).toBe(has)
})
it('is there with a sidewalk on one side of it, and with the street cut into pieces', () => {
  expect(circleAt(ends({ walks: pairs(loop(0, 0, 50).slice(6)) }), street, 30)!.round).toBeGreaterThan(35)
  expect(circleAt(ends({ walks: pairs([[24, -300], [24, 0], [24, 300]]) }), street, 30)).toBeNull()
  const last: Point[] = [[0, -35], [0, 0]]
  expect(circleAt(ends({ streets: [...pairs([[0, -300], [0, -35]]), ...pairs(last)], houses: around }), last, 30)?.round).toBe(40)
})
it('is not where a street goes on, or another one is in the way', () => {
  for (const other of [[[0, 0], [0, 200]], [[-200, 0], [200, 0]], [[-200, 42], [200, 42]]] as Point[][]) expect(circleAt(ends({ streets: [...pairs(street), ...pairs(other)], houses: around }), street, 30)).toBeNull()
})
it('covers all of the circle with a ring that begins where the street ends', () => {
  for (const at of [[0, 0], [5, -18], [-6, 25]] as Point[]) {
    const { line, ring } = into({ at, round: 40 }, street)!
    expect(ring[0]).toEqual(line.at(-1))
    expect(ring.at(-1)).toEqual(ring[0])
    for (const p of ring) expect(Math.hypot(p[0] - at[0], p[1] - at[1])).toBeCloseTo(20, 0)
  }
  expect(into({ at: [0, 0], round: 40 }, [[0, -10], [0, 0]])).toBeNull()
})
it('turns cars around on the right, and nobody on foot', () => {
  const { line, ring } = into({ at: [0, 0], round: 40 }, street)!
  const roads: Road[] = [{ line, width: 30, kind: 'street' }, { line: ring, width: 40, kind: 'street', one: 1, round: true }]
  const roll = dice(4)
  for (const person of [false, true]) {
    const g = setOff([piece(roads, [0, 0])], [0, -300], person, roll)!
    let [around, was, far, out] = [0, 0, -Infinity, 0]
    for (let n = 0; n < 4000 && !out; n++) {
      go(g, [piece(roads, [0, 0])], [], 0.1, roll)
      const r = Math.hypot(g.x, g.z)
      const a = Math.atan2(g.z, g.x)
      if (r < 40 && r > 5) around += Math.atan2(Math.sin(a - was), Math.cos(a - was))
      was = a
      far = Math.max(far, g.z)
      if (far > -40 && g.z < -150) out = n
    }
    expect(out).toBeGreaterThan(0)
    if (person) expect(far).toBeLessThan(0)
    else {
      expect(far).toBeGreaterThan(20)
      expect(far).toBeLessThan(40)
      expect(around).toBeLessThan(-2)
    }
  }
})
