import { expect, test } from 'vitest'
import { berth, LOW, sink } from './landing'
import type { V3 } from './planets'

/** Lets it come down, and says how that went. */
function land(high: number, v: V3, to: [number, number], step = 1 / 60) {
  const at = [0, high, 0]
  let time = 0
  let last = 0
  while (at[1] > 0 && time < 60) {
    v = sink(v, [to[0] - at[0], to[1] - at[2]], at[1], step)
    last = v[1]
    for (let i = 0; i < 3; i++) at[i] += v[i] * step
    time += step
  }
  return { time, off: Math.hypot(at[0] - to[0], at[2] - to[1]), last }
}
test('it is down in a few seconds from as high as it can be told to, on its spot and softly', () => {
  for (const [high, v, to] of [[LOW, [300, 0, 0], [270, 0]], [400, [0, -30, 90], [0, 80]], [60, [0, 0, 0], [40, 30]], [8, [0, 0, 0], [0, 0]]] as [number, V3, [number, number]][]) {
    const { time, off, last } = land(high, v, to)
    expect(time).toBeLessThan(18)
    expect(off).toBeLessThan(1.5)
    expect(last).toBeGreaterThan(-6)
  }
})
test('slow pictures land it as well', () => {
  const { off, last } = land(900, [100, 0, 0], [80, 0], 0.1)
  expect(off).toBeLessThan(2)
  expect(last).toBeGreaterThan(-8)
})
test('it takes the closest place with room, or none', () => {
  expect(berth(5, 5, () => true)).toEqual([5, 5])
  const at = berth(0, 0, (x) => x > 40)!
  expect(at[0]).toBeGreaterThan(40)
  expect(Math.hypot(...at)).toBeLessThan(75)
  expect(berth(0, 0, () => false)).toBe(null)
})
