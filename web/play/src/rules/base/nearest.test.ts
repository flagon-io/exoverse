import { expect, it } from 'vitest'
import type { Road } from '../earth/tile'
import { dice } from './dice'
import { nearestOf, nearestRoad } from './rough'

const road = (kind: Road['kind'], width: number, ...line: Road['line']): Road => ({ kind, width, line })
const both = (roads: Road[], x: number, z: number, by?: number) => { const a = nearestOf(roads, by)(x, z); expect(a).toEqual(nearestRoad(roads, x, z)); return a }

it('finds a road that is far beyond what lies around the spot', () => {
  expect(both([road('street', 30, [5000, -100], [5000, 100])], 0, 0)?.far).toBe(5000)
  expect(both([], 0, 0)).toBeNull()
  expect(both([road('walk', 5, [0, 0], [10, 0])], 0, 0)).toBeNull()
})
it('does not settle for a main road close by when a street past the margin counts as closer', () => {
  // 90 feet to the main road count as 144, and the street is only 130 away
  const all = [road('main', 60, [-90, -500], [-90, 500]), road('street', 31, [130, -500], [130, 500])]
  expect(both(all, 0, 0, 100)?.width).toBe(31)
  expect(both([all[0]], 0, 0, 100)?.far).toBe(144)
})
it('takes the first of two that are equally far, in whatever order they come', () => {
  const [a, b] = [road('street', 30, [-40, -50], [-40, 50]), road('street', 44, [40, -50], [40, 50])]
  expect(both([a, b], 0, 0)?.width).toBe(30)
  expect(both([b, a], 0, 0)?.width).toBe(44)
  // one inside the margin and one right on it
  expect(both([road('street', 7, [100, -50], [100, 50]), road('street', 8, [-100, -50], [-100, 50])], 0, 0, 100)?.width).toBe(7)
})
it('says the same as asking all of them, wherever one stands', () => {
  const roll = dice(4)
  const at = (): [number, number] => [roll() * 1600 - 800, roll() * 1600 - 800]
  const kinds: Road['kind'][] = ['main', 'street', 'lane', 'walk']
  const all = Array.from({ length: 60 }, (_, i) => road(kinds[i % 4], 10 + i, at(), at(), at()))
  for (let i = 0; i < 400; i++) both(all, ...at(), [20, 60, 120][i % 3])
})
