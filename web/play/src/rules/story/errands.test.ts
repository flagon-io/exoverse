import { expect, it } from 'vitest'
import { clock, round } from './errands'
import { rect } from '../home/house'
import type { Point } from '../home/plan'
import { dice } from '../base/rough'

it('makes a round of front doors that are apart from each other', () => {
  const buildings = Array.from({ length: 20 }, (_, i) => ({ id: i, kind: 'house' as const, outline: rect((i % 10) * 140 + 10, i < 10 ? 40 : -80, 50, 38) }))
  const tile = { at: [100, 50] as Point, buildings, roads: [{ line: [[0, 0], [1400, 0]] as Point[], width: 30, kind: 'street' as const }] }
  const doors = round([tile], [100, 50], 5, dice(4))
  expect(doors).toHaveLength(5)
  doors.forEach((a, i) => {
    // between its house and the street
    expect(Math.abs(a[1] - 50)).toBeLessThan(45)
    for (const b of doors.slice(i + 1)) expect(Math.hypot(a[0] - b[0], a[1] - b[1])).toBeGreaterThan(130)
  })
  expect(round([], [0, 0], 5, dice(1))).toEqual([])
  expect(clock(125.4)).toBe('2:05')
})
