import { expect, it } from 'vitest'
import { Color } from 'three'
import { rect } from '@/rules/home/house'
import { Solid } from '@/engine/paint/solid'
import { aside, type Bulk } from './aside'
import { bush, spruce, tree } from './foliage'

const house: Bulk[] = [{ outline: rect(0, 0, 15, 20), top: (x) => 10 + x * 0.5 }, { outline: rect(15, 0, 15, 20), top: (x) => 25 - x * 0.5 }]
const inIt = (s: Solid) => { const p = s.arrays().points; let n = 0; for (let i = 0; i < p.length; i += 3) if (p[i] > 0.01 && p[i] < 29.99 && p[i + 2] > 0.01 && p[i + 2] < 19.99 && p[i + 1] < 10 + Math.min(p[i], 30 - p[i]) * 0.5) n++; return n }

it.each([['a tree', (s: Solid, by?: ReturnType<typeof aside>) => tree(s, -4, 10, 7, 24, new Color('#5a8'), 1, by)], ['a tree at the corner', (s: Solid, by?: ReturnType<typeof aside>) => tree(s, -3, -3, 7, 24, new Color('#5a8'), 1, by)], ['a spruce', (s: Solid, by?: ReturnType<typeof aside>) => spruce(s, 12, 22, 5, 20, new Color('#5a8'), by)], ['a bush', (s: Solid, by?: ReturnType<typeof aside>) => bush(s, 5, -1, 2, 3, new Color('#5a8'), 1, by)]])('%s beside a house stays out of it', (_, grow) => {
  const [through, beside] = [new Solid(), new Solid()]
  grow(through)
  grow(beside, aside(house))
  expect(inIt(through)).toBeGreaterThan(0)
  expect(inIt(beside)).toBe(0)
})
it('leaves alone what has room', () => {
  expect(aside(house)!([-1, 5, 3])).toEqual([-1, 5, 3])
  expect(aside([])).toBeUndefined()
})
