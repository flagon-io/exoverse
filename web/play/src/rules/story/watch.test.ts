import { expect, it } from 'vitest'
import { daysAt } from '../space/planets'
import { noonAt, noonOver, overTheWall, turnsIn } from './watch'

it('has the earth over the wall for two weeks out of four', () => {
  const from = daysAt(Date.UTC(2026, 0, 1))
  const seen = Array.from({ length: 3650 }, (_, i) => overTheWall(from + i))
  expect(seen.filter(Boolean).length / seen.length).toBeCloseTo(0.5, 1)
  const turns = seen.filter((v, i) => i && v !== seen[i - 1]).length
  expect(3650 / (turns / 2)).toBeGreaterThan(26.5)
  expect(3650 / (turns / 2)).toBeLessThan(28)
  expect(turnsIn(from)).toBeLessThan(16)
})
it('knows where it is noon', () => {
  const june = noonAt(daysAt(Date.UTC(2026, 5, 21, 12)))
  expect(june.lat).toBeCloseTo(23.4, 0)
  expect(Math.abs(june.lon)).toBeLessThan(2)
  expect(noonAt(daysAt(Date.UTC(2026, 11, 21, 12))).lat).toBeCloseTo(-23.4, 0)
  expect(noonOver(daysAt(Date.UTC(2026, 2, 20, 11)))).toBe('Africa')
  expect(noonOver(daysAt(Date.UTC(2026, 2, 20, 17)))).toBe('the Americas')
})
