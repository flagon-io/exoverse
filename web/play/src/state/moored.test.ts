import { expect, it } from 'vitest'
import type { Point } from '@/rules/home/plan'
import type { Ship } from '@/rules/space/calling'
import { berthAt, berthOn, type Ground, newsOf, spotOf, standsAt, tellTime } from './moored'

/** A town at sea whose plan is turned, with tiles of 1600 feet, and seen from a middle that has moved on. */
function town(turn: number, corner: Point, tile: [number, number] = [32768, 32768]): Ground {
  const [east, south]: [Point, Point] = [[1600 * Math.cos(turn), 1600 * Math.sin(turn)], [-1600 * Math.sin(turn), 1600 * Math.cos(turn)]]
  const k = 1 / (east[0] * south[1] - east[1] * south[0])
  return {
    stand: () => ({ tile, turn, high: 0 }) as unknown as ReturnType<Ground['stand']>,
    over: (x, z) => { const [dx, dz] = [x - corner[0], z - corner[1]]; return [(dx * south[1] - dz * south[0]) * k, (dz * east[0] - dx * east[1]) * k] },
    scene: ({ e, s, x, z }) => [corner[0] + e * east[0] + s * south[0] + x, corner[1] + e * east[1] + s * south[1] + z],
    sides: () => [east, south],
    north: () => Math.atan2(east[0], -east[1]) - Math.PI / 2,
  }
}

it('finds the same spot again, however the plan lies', () => {
  const g = town(0.4, [-800, -800])
  for (const [x, z, yaw] of [[24, -36, 2.7], [-5210, 900, -3], [40_000, -61_000, 0.1]]) {
    const b = berthOn(g, x, z, yaw)!
    const s = spotOf(g, b)!
    expect(Math.hypot(s.x - x, s.z - z)).toBeLessThan(0.2)
    expect(Math.cos(s.yaw - yaw)).toBeGreaterThan(0.9999)
    // and somebody who lives there with a plan that is turned otherwise finds it at the same place as well
    const other = town(-1.1, [300, 50])
    const [p, q] = [spotOf(other, b)!, berthOn(other, spotOf(other, b)!.x, spotOf(other, b)!.z, spotOf(other, b)!.yaw)!]
    expect(q.lat).toBeCloseTo(b.lat, 5)
    expect(Math.cos(q.yaw - b.yaw)).toBeGreaterThan(0.9999)
    expect(p.x).not.toBeCloseTo(x, 0)
  }
})
it('knows nothing before it knows where it is, and nothing of other worlds', () => {
  const g = town(0, [0, 0])
  expect(berthOn({ ...g, stand: () => null }, 0, 0, 0)).toBeNull()
  expect(spotOf(g, berthAt('moon', 'apollo11'))).toBeNull()
})
it('tells where the ship is', () => {
  const ship = (s: Partial<Ship>): { ship: Ship } => ({ ship: { at: berthAt('moon', 'tycho', 10, 20), up: 0, from: null, left: 0, there: 0, ...s } })
  expect(newsOf({ ship: null }, 100)).toBeNull()
  expect(newsOf(ship({ up: 90 }), 100)).toBeNull()
  expect(newsOf(ship({}), 100)!.say).toMatch(/^Parked at Tycho.*, the Moon$/)
  expect(newsOf(ship({ from: berthAt('mars', 'jezero'), left: 90, there: 150 }), 100)!.say).toMatch(/^On its way: 50 s out, going to Tycho/)
  expect(standsAt(ship({}).ship, 'moon', 'tycho', 100)).toBe(true)
  expect(standsAt(ship({ from: berthAt('mars', 'jezero'), left: 90, there: 150 }).ship, 'moon', 'tycho', 100)).toBe(false)
  expect([tellTime(12.2), tellTime(240)]).toEqual(['13 s', '4 min'])
})
