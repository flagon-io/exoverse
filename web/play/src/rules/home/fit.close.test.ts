import { expect, it } from 'vitest'
import { close } from './fit'
import type { Point } from './plan'

const box = (x: number, z: number, w: number, d: number): Point[] => [[x, z], [x + w, z], [x + w, z + d], [x, z + d]]
it('tells when two houses are in each other’s way', () => {
  expect(close(box(0, 0, 40, 30), box(60, 0, 40, 30), 8)).toBe(false)
  expect(close(box(0, 0, 40, 30), box(45, 0, 40, 30), 8)).toBe(true)
  expect(close(box(0, 0, 40, 30), box(45, 0, 40, 30))).toBe(false)
  // a cross, where no corner of either lies in the other
  expect(close(box(0, 10, 60, 8), box(26, -10, 8, 60))).toBe(true)
  expect(close(box(0, 0, 90, 90), box(40, 40, 5, 5))).toBe(true)
})
