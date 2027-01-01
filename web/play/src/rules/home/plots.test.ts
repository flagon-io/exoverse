import { expect, it } from 'vitest'
import type { Point } from './plan'
import { guessed } from './plots'
import { area } from '../earth/tile'

it('guesses lots where there is no map of them: up to the street, and halfway to the next house', () => {
  const house = (id: number, x: number) => ({ id, kind: 'house' as const, outline: [[x - 20, 80], [x + 20, 80], [x + 20, 110], [x - 20, 110]] as Point[] })
  const lots = guessed([house(1, 100), house(2, 170)], [{ line: [[0, 30], [400, 30]], width: 30, kind: 'street' }], [[0, 0], [400, 0], [400, 400], [0, 400]])
  expect(lots).toHaveLength(2)
  const [a, b] = lots.map((l) => l.outline.map((p) => p.map(Math.round)))
  expect([Math.max(...a.map((p) => p[0])), Math.min(...b.map((p) => p[0]))]).toEqual([135, 135])
  expect(Math.min(...a.map((p) => p[1]))).toBe(48)
  expect(lots.every((l) => area(l.outline) > 0)).toBe(true)
})
