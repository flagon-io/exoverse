import { describe, expect, it } from 'vitest'
import { readBlueprint } from './blueprint.schema'
import { LOAD, longOf, PILE, spread, type Stand, trip, wayFrom } from './errandway'
import { raise } from './house'
import { doorstep } from './placing'
import { HOMES, starter } from './starters'
import { addLot, push, support } from '../play/walk'

const all = (stand: Stand, far = 60) => { const g = spread(0, stand, () => 1, far); for (;;) { const s = g.next(); if (s.done) return s.value } }

it('goes around what is in the way, and not through a thin fence', () => {
  // a fence no thicker than a hand, with a gap far to the right
  const stand: Stand = (u, v) => (Math.abs(v - 5.3) < 0.7 && u < 12 ? null : 0)
  const there = all(stand).find((p) => p.u === 0 && p.v === 12)!
  expect(there.far).toBeGreaterThan(22)
  const way = wayFrom(there, stand)
  expect([way[0], way.at(-1)!.far]).toEqual([there, 0])
  expect(way.length).toBeLessThan(12)
  expect(way.some((p) => p.u >= 12)).toBe(true)
  // and with no gap at all there is nothing behind it
  expect(all((_, v) => (Math.abs(v - 5.3) < 0.7 ? null : 0)).every((p) => p.v < 6)).toBe(true)
})
it('takes as much as one can carry, and waits a little for the next one', () => {
  expect(trip([])).toBe(null)
  expect(trip([140])).toEqual({ many: 1, due: 140 })
  expect(trip([148, 140, 170])).toEqual({ many: 2, due: 148 })
  expect(trip([1, 1, 1, 1, 1, 1])).toEqual({ many: LOAD, due: 1 })
  expect(trip([1, 1, 1], 1)).toEqual({ many: 1, due: 1 })
  expect(new Set(PILE.map(([u, y]) => `${Math.round(u)} ${y}`)).size).toBe(PILE.length)
})
describe('gets to every home we give away', () => {
  for (const id of Object.keys(HOMES) as (keyof typeof HOMES)[]) it(id, () => {
    const house = raise(readBlueprint(starter(id)))
    addLot('home', house, { x: 0, z: 0, turn: 0 })
    const [x, z, turn] = house.HOUSE.start
    const at = doorstep([x, z], turn)
    const stand: Stand = (u, v, was) => {
      const w = { x: at.x + u, y: 0, z: at.z + v }
      w.y = support(w.x, w.z, was)
      if (!Number.isFinite(w.y) || w.y < was - 1.3) return null
      const [a, b] = [w.x, w.z]
      push(w, (d) => /gate/i.test(d), 0.8)
      return Math.hypot(w.x - a, w.z - b) < 0.05 ? w.y : null
    }
    // the box itself stands right at the door, so he begins next to it
    const from = [[0, 2], [2, 0], [-2, 0], [2, 2], [-2, 2]].find(([u, v]) => stand(u, v, at.y) !== null)
    expect(from).toBeDefined()
    const [u0, v0] = from!
    const spots = all((u, v, was) => stand(u + u0, v + v0, was), 90)
    const far = spots.filter((p) => p.far > 70)
    expect(far.length).toBeGreaterThan(20)
    for (const p of far.slice(0, 5)) {
      const way = wayFrom(p, (u, v, was) => stand(u + u0, v + v0, was))
      expect(longOf(way)).toBeLessThanOrEqual(p.far + 0.01)
      expect(longOf(way)).toBeGreaterThan(40)
    }
  })
})
