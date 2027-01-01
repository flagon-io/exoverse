import { expect, it } from 'vitest'
import { CROOKED } from './crooked'
import { offGrass } from './lawn'
import type { Plan, Point } from './plan'

const rect = (x: number, z: number, w: number, d: number): Point[] => [[x, z], [x + w, z], [x + w, z + d], [x, z + d]]
const plan = { ...CROOKED, site: { ...CROOKED.site, solids: [], apron: undefined, walks: [{ id: 'w', path: [[14, 32], [14, 60]], width: 4, made: 'concrete' }], sidewalk: [[-40, 66], [90, 66]],
  grounds: [['grass', rect(-40, -40, 130, 104)], ['road', rect(30, 24, 14, 40)], ['bed', rect(-10, 32, 8, 4)], ['grass', rect(34, 40, 4, 4)]] } } as unknown as Plan

it('finds the grass between driveway, walk and sidewalk', () => {
  expect(offGrass(plan, [0, 50], 2)).toBe(false)
  expect(offGrass(plan, [22, 50], 2)).toBe(false)
  expect(offGrass(plan, [37, 55], 2)).toBe(true)
  expect(offGrass(plan, [14, 45], 2)).toBe(true)
  expect(offGrass(plan, [0, 65], 2)).toBe(true)
  expect(offGrass(plan, [-6, 34])).toBe(true)
})
it('counts what is on top, and how wide the thing is', () => {
  expect(offGrass(plan, [36, 42])).toBe(false)
  expect(offGrass(plan, [36, 42], 3)).toBe(true)
  expect(offGrass(plan, [28.5, 55])).toBe(false)
  expect(offGrass(plan, [28.5, 55], 2)).toBe(true)
})
it('is no grass where a drawn yard has nothing', () => expect(offGrass({ ...plan, site: { ...plan.site, grounds: [['grass', rect(-40, -40, 60, 104)]] } } as unknown as Plan, [60, 50])).toBe(true))
it('is all grass where nothing was drawn', () => {
  const bare = { ...plan, site: { ...plan.site, grounds: undefined, walks: [], sidewalk: undefined } } as unknown as Plan
  expect(offGrass(bare, [37, 55], 2)).toBe(false)
})
