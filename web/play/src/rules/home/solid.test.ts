import { expect, it } from 'vitest'
import { parts } from './furniture'
import { CATALOGUE } from './layout'

it('lets nobody walk through what fills a piece of the floor', () => {
  // and the story puts nothing in there either, as it did with the fern in the dishwasher
  const big = CATALOGUE.filter((m) => m.size[2] > 2 && m.size[0] >= 1.5 && m.size[1] >= 1.5)
  expect(big.length).toBeGreaterThan(50)
  expect(big.filter((m) => !parts(m.kind, m.size[0], m.size[2], m.size[1]).some((p) => p.stop)).map((m) => m.kind)).toEqual([])
})
