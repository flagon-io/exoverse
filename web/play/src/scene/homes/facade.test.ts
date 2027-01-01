import { expect, it } from 'vitest'
import * as T from 'three'
import { Solid } from '@/engine/paint/solid'
import type { Town } from '@/rules/home/townhouse'
import { walls } from './facade'

it('leaves out the wall that a taller neighbor stands against', () => {
  const wall = (a: [number, number], b: [number, number], low: number) => ({ a, b, low, x: (a[0] + b[0]) / 2, z: (a[1] + b[1]) / 2, out: [0, 1], along: [1, 0], turn: 0, long: 30, street: false })
  const s = new Solid(true)
  walls(s, { walls: [wall([0, 0], [30, 0], 0), wall([30, 0], [30, 30], 393)], eave: 28, ground: 12, floors: 2 } as unknown as Town, null, new T.Color('#fff'), null)
  const { points } = s.arrays()
  expect(Math.max(...points.filter((_, i) => i % 3 === 1))).toBe(28)
})
