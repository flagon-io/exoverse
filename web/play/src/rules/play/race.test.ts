import { expect, it } from 'vitest'
import { along, chase, course, gates, track } from './race'
import { piece } from '../earth/roads'

const t = track([[0, 0], [400, 0], [400, 0.5], [400, 300], [0, 300]])
it('knows the way around, and where the gates are', () => {
  expect(t.long).toBeCloseTo(1100, 0)
  expect(along(t, 500).at[1]).toBeCloseTo(100, 0)
  expect(along(t, 9999).at).toEqual([0, 300])
  expect(gates(t, 300)).toHaveLength(4)
  expect(gates(t, 300).at(-1)).toBeCloseTo(t.long)
})
it('has rivals who brake for bends and reach the finish', () => {
  const r = { far: 0, speed: 0, top: 60, off: 0 }
  let [time, fastest, bend] = [0, 0, Infinity]
  while (r.far < t.long && time < 120) {
    chase(t, r, 1 / 60)
    time += 1 / 60
    fastest = Math.max(fastest, r.speed)
    if (Math.abs(r.far - 385) < 8) bend = Math.min(bend, r.speed)
  }
  expect(time).toBeLessThan(40)
  expect(fastest).toBeGreaterThan(45)
  expect(bend).toBeLessThan(30)
})
it('lays a course around the block, and none where there are no streets', () => {
  const street = (line: [number, number][]) => ({ kind: 'street' as const, line, width: 30 })
  const lines: [number, number][][] = []
  for (let k = 0; k <= 4; k++) {
    lines.push([0, 1, 2, 3, 4].map((i) => [i * 600, k * 600]), [0, 1, 2, 3, 4].map((i) => [k * 600, i * 600]))
  }
  let n = 7
  const roll = () => ((n = (n * 16807) % 2147483647) % 1000) / 1000
  const c = course([piece(lines.map(street), [0, 0])], [1210, 1150], roll)
  expect(c!.long).toBeGreaterThan(1500)
  expect(course([], [0, 0], roll)).toBeNull()
})
