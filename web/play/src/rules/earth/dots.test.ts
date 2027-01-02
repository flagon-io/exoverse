import { expect, it } from 'vitest'
import { EARTH } from './climate'
import { dotsOf, HIGH, WIDE } from './dots'

it('draws the sea, the land, and ink between them', () => {
  // an island on the equator, half the world wide
  const [W, H] = [64, 32]
  const dots = dotsOf(Int16Array.from({ length: W * H }, (_, k) => (k % W >= 16 && k % W < 48 ? 300 : -5000)), W, H)
  const at = (x: number, y = HIGH / 2) => [...dots.slice((y * WIDE + x) * 4, (y * WIDE + x) * 4 + 4)]
  expect(at(0)).toEqual([...EARTH.deep.map(Math.round), 255])
  expect(at(WIDE / 2)).not.toEqual(at(0))
  expect(Array.from({ length: WIDE }, (_, x) => at(x)).filter(([r, g, b]) => r === 29 && g === 21 && b === 38)).toHaveLength(2)
})
