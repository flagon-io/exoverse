import { expect, it } from 'vitest'
import { stoolsAlong } from '@/rules/things/bars'
import { ALL_ARTICLES, articleOf } from '@/rules/things/stock'
import { isDrawn } from './articles'
import { tapsAlong } from '@/scene/homes/barroom'
import { EATEN } from '@/game/hands/eating'

it('has a picture of everything the shops sell', () => {
  expect(ALL_ARTICLES.filter((id) => !isDrawn(id))).toEqual([])
})

it('knows how to eat everything that is eaten on the spot', () => {
  expect(ALL_ARTICLES.filter((id) => { const a = articleOf(id); return a.kind === 'now' && a.use === 'eat' && !EATEN[id] })).toEqual([])
})

it('has a tap next to every stool, and none in front of one', () => {
  for (let long = 7; long < 70; long += 0.7) {
    const n = stoolsAlong(long)
    const taps = tapsAlong(long)
    expect(taps.length, `${long}`).toBeGreaterThan(0)
    for (let i = 0; i < n; i++) {
      const at = ((i + 0.5) / n - 0.5) * long
      const near = Math.min(...taps.map((u) => Math.abs(u - at)))
      expect(near, `${long}: ${at}`).toBeGreaterThan(1.2)
      expect(near, `${long}: ${at}`).toBeLessThan(6)
    }
  }
})
