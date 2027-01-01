import { expect, it } from 'vitest'
import { BOOKS, spread, spreads } from './books'

it('has books whose pages all fit and can all be turned to', () => {
  expect(new Set(BOOKS.map((b) => b.title)).size).toBe(BOOKS.length)
  for (const b of BOOKS) {
    for (const p of b.pages) expect(p.length, p).toBeLessThan(175)
    expect(Array.from({ length: spreads(b) }, (_, n) => spread(b, n)).flat().filter(Boolean)).toEqual(b.pages)
  }
})
