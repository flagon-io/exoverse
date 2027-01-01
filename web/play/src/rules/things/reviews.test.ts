import { expect, test } from 'vitest'
import { nudge, REVIEWS, short } from './reviews'
import { SHELF, TRINKETS } from './shop'

test('somebody has reviewed everything that is for sale, and nothing else', () => {
  expect(Object.keys(REVIEWS).sort()).toEqual(TRINKETS.filter((t) => !('given' in SHELF[t])).sort())
  for (let n = 0; n < 40; n++) expect(nudge(n)).toBeTruthy()
})
test('what is missing is counted in emails', () => {
  expect(short(24, 12, 12)).toMatch(/^One more/)
  expect(short(900, 0, 12)).toMatch(/^75 more/)
  expect(short(9_999_999, 45, 12)).toMatch(/^833,330 more/)
})
