import { expect, test } from 'vitest'
import type { Point } from './plan'
import { along, cornersOf, DOTS, kept, laid, LEAST, MOST, moved, scaled, sized, straightened, traceOf, turned } from './tracing'

const far = (a: Point, b: Point) => Math.hypot(a[0] - b[0], a[1] - b[1])
const near = (a: Point, b: Point) => expect(far(a, b)).toBeLessThan(0.01)
const plan = laid('main', [1000, 500], [10, -4])

test('a new picture lies around the house, the right way up', () => {
  const [a, b, c] = cornersOf(plan)
  near(a, [-20, -19])
  near(b, [40, -19])
  near(c, [40, 11])
})
test('one known length sets the scale, and its line stays where it is', () => {
  const line: [Point, Point] = [[0, 0], [12, 5]]
  const next = scaled(plan, line, 26)
  expect(next.feet).toBeCloseTo(plan.feet * 2)
  const [a, b] = line.map((p) => along(plan, next, p))
  expect(far(a, b)).toBeCloseTo(26, 1)
  near([(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], [6, 2.5])
  // also if the picture had been turned before
  const askew = turned(plan, 33)
  const again = scaled(askew, line, 6.5)
  expect(far(along(askew, again, line[0]), along(askew, again, line[1]))).toBeCloseTo(6.5, 1)
})
test('nothing comes of a line that is no line, or of no length', () => {
  expect(scaled(plan, [[1, 1], [1, 1.1]], 10)).toBe(plan)
  expect(scaled(plan, [[1, 1], [9, 1]], 0)).toBe(plan)
  expect(scaled(plan, [[1, 1], [9, 1]], NaN)).toBe(plan)
  expect(straightened(plan, [[1, 1], [1, 1]])).toBe(plan)
})
test('a crooked scan is made straight, the short way around', () => {
  for (const [to, angle] of [[[10, 1], 0], [[-10, 1], 180], [[1, 10], 90], [[-1, -10], -90]] as [Point, number][]) {
    const next = straightened(plan, [[0, 0], to])
    expect(Math.abs(next.turn)).toBeLessThan(7)
    const [a, b] = [along(plan, next, [0, 0]), along(plan, next, to)]
    const is = (Math.atan2(b[1] - a[1], b[0] - a[0]) * 180) / Math.PI
    expect(Math.abs(((is - angle + 540) % 360) - 180)).toBeLessThan(0.05)
  }
})
test('moving and turning don’t change its size, and a full turn changes nothing', () => {
  const next = turned(turned(moved(plan, [3, 4]), 270), 360)
  expect(next).toEqual({ ...plan, at: [13, 0] })
  expect(turned(plan, 190).turn).toBe(-170)
})
test('it neither vanishes nor covers the county', () => {
  expect(sized(plan, 1e-9).feet * 1000).toBeCloseTo(LEAST)
  expect(sized(plan, 1e9).feet * 1000).toBeCloseTo(MOST)
})
test('a large picture is kept smaller, and a small one as it is', () => {
  expect(kept([9600, 4800])).toEqual([DOTS, DOTS / 2])
  expect(kept([300, 200])).toEqual([300, 200])
  expect(kept([100000, 3])).toEqual([DOTS, 1])
})
test('what makes no sense is not taken for one', () => {
  expect(traceOf(JSON.parse(JSON.stringify(plan)))).toEqual(plan)
  for (const bad of [null, {}, { ...plan, feet: 0 }, { ...plan, at: [1] }, { ...plan, size: [0, 5] }, { ...plan, turn: null }]) expect(traceOf(bad)).toBeNull()
})
