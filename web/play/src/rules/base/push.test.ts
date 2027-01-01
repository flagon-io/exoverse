import { expect, it } from 'vitest'
import type { Point } from '../home/plan'
import { clearOf } from './push'

const box: Point[] = [[0, 0], [40, 0], [40, 20], [0, 20]]
it('pushes a spot out through the nearest wall, whichever way the outline runs', () => {
  for (const q of [box, [...box].reverse()]) {
    const { off, to } = clearOf(q, 20, 17, 8)
    expect(off).toBeCloseTo(-3)
    expect(to[0]).toBeCloseTo(20)
    expect(to[1]).toBeCloseTo(28)
    // right in the wall there is no way one stands from it
    expect(clearOf(q, 20, 20, 8).to[1]).toBeCloseTo(28)
  }
})
it('keeps whoever stands outside on their side, and tells how far off they are', () => {
  const { off, to } = clearOf(box, -3, 10, 8)
  expect(off).toBeCloseTo(3)
  expect(to[0]).toBeCloseTo(-8)
  expect(to[1]).toBeCloseTo(10)
})
