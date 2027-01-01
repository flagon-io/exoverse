import { expect, it } from 'vitest'
import { CELL, heightOn, type Lattice } from '@/rules/earth/grading'
import type { Point } from '@/rules/home/plan'
import { climbs } from '@/rules/home/stairs'
import { addDecks, addGround, dropLot, landBy, stairsOver, support } from '@/rules/play/walk'
import { Solid } from '@/engine/paint/solid'
import { drawClimb } from './stairs'

const N = 20
/** Far from the home that stands at 0, or its own front steps would lie on the hill. */
const FAR = 5000
const over = (high: (x: number, z: number) => number): Lattice => ({ at: [FAR - 100, -20], across: N, down: N, high: Float32Array.from({ length: N * N }, (_, k) => high(-100 + (k % N) * CELL, -20 + Math.floor(k / N) * CELL)) })

for (const [name, high, way] of [
  ['up a hill', (_: number, z: number) => z * 0.35, [[0, 20], [0, 180]]],
  ['down across a slope', (x: number, z: number) => 60 - z * 0.3 + x * 0.15, [[0, 20], [0, 180]]],
  ['around a corner', (x: number, z: number) => (x + z) * 0.3, [[-80, 40], [0, 40], [0, 150]]],
] as [string, (x: number, z: number) => number, Point[]][]) it(`carries whoever walks ${name}, without a jump or a gap`, () => {
  const line = way.map(([x, z]): Point => [x + FAR, z])
  const land = over(high)
  const all = climbs((x, z) => heightOn(land, x, z), line, 3, { town: true })
  expect(all).toHaveLength(1)
  const s = new Solid()
  landBy((x, z) => heightOn(land, x, z))
  addGround('hill', [], { x: 0, z: 0, turn: 0 })
  addDecks('hill', all.flatMap((c) => drawClimb(() => s, land, c, { half: 3, town: true, open: () => false })))
  let feet = NaN
  let [most, off] = [0, 0]
  line.slice(1).forEach(([x, z], i) => {
    const [a, b] = line[i]
    for (let k = 0; k <= 800; k++) {
      const [u, v] = [a + ((x - a) * k) / 800, b + ((z - b) * k) / 800]
      const ground = heightOn(land, u, v)
      const now = support(u, v, Number.isNaN(feet) ? 0.4 : feet - ground) + ground
      if (!Number.isNaN(feet)) most = Math.max(most, Math.abs(now - feet))
      off = Math.max(off, now - ground)
      expect(now).toBeGreaterThanOrEqual(ground)
      expect(stairsOver(u, v)).toBeCloseTo(Math.max(0, now - ground), 5)
      feet = now
    }
  })
  dropLot('hill')
  landBy(() => 0)
  // a step is half a foot, and nobody is lifted by more than one at a time
  expect(most).toBeLessThan(0.65)
  expect(off).toBeLessThan(4)
  const { points } = s.arrays()
  expect(points.some(Number.isNaN)).toBe(false)
  expect(points.length / 9).toBeLessThan(3000)
})
