import { expect, it } from 'vitest'
import type { Point } from '@/rules/home/plan'
import { piece } from '@/rules/earth/roads'
import { parked } from '@/rules/play/drive'
import { lane, startComeback } from './comeback'

const roads = [piece([{ line: [[-500, 0], [0, 0], [600, 0]], kind: 'street', width: 30 }, { line: [[600, 0], [600, 500]], kind: 'street', width: 30 }], [0, 0])]
const setOff = () => {
  const car = parked('own perennial', 9000, 0, 9000, 0, [6, 15, 5])
  const there: string[] = []
  const back = startComeback([car], { roads: () => roads, curb: (c) => (Object.assign(c, { x: 60, z: 7, yaw: -Math.PI / 2 }), true), put: () => {}, there: (c) => void there.push(c.key) })
  return { car, there, back }
}
it('keeps to the right', () => expect(lane([[0, 0], [100, 0]] as Point[])).toEqual([[0, 7], [100, 7]]))
it('comes up the street and parks in front of the house', () => {
  const { car, there, back } = setOff()
  let was: Point | null = null
  for (let t = 0; t < 60 && !there.length; t += 1 / 60) {
    back.tick(1 / 60, { x: 0, z: 200 })
    if (car.x < 9000) { if (was) expect(Math.hypot(car.x - was[0], car.z - was[1])).toBeLessThan(2); was = [car.x, car.z] }
  }
  expect(there).toEqual(['own perennial'])
  expect([car.x, car.z, car.yaw]).toEqual([60, 7, -Math.PI / 2])
})
it('waits for whoever stands in its way', () => {
  const { car, there, back } = setOff()
  for (let t = 0; t < 40; t += 1 / 60) back.tick(1 / 60, { x: -100, z: 7 })
  expect(there).toEqual([])
  expect(Math.hypot(car.x + 100, car.z - 7)).toBeGreaterThan(8)
})
