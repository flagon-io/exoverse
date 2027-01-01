import { expect, it } from 'vitest'
import { rect } from '@/rules/home/house'
import { FINISHES, finishOf, made, madeOf, SIZES } from './finishes'
import { Solid } from './solid'

it('gives every finish a number of its own, in every size and at every age', () => {
  const all = Object.keys(FINISHES).flatMap((name) => SIZES.flatMap((size) => ([0, 1, 2, 3] as const).flatMap((wear) => [false, true].map((moss) => finishOf(name as keyof typeof FINISHES, { size, wear, moss }).code))))
  expect(new Set(all).size).toBe(all.length)
  // the shader gets it as a float of 32 bits, with 2 added
  expect(Math.max(...all)).toBeLessThan(2 ** 24)
})
it('costs nothing where there is none', () => {
  const s = new Solid()
  s.prism(rect(0, 0, 4, 4), 0, 8, made('brick', '#a65443').clone())
  expect(s.arrays().codes).toBeUndefined()
  expect(s.arrays().grain).toBeUndefined()
})
it('goes on from one piece of a wall to the next', () => {
  const brick = made('brick', '#a65443')
  const across = (x0: number, x1: number) => { const s = new Solid(); s.side([x0, 0], [x1, 0], [0, 0], [8, 8], brick, false); const { points, grain } = s.arrays(); return new Map(Array.from({ length: points.length / 3 }, (_, i) => [`${points[i * 3]} ${points[i * 3 + 1]}`, [grain![i * 2], grain![i * 2 + 1]]])) }
  const [left, right] = [across(0, 5), across(5, 9)]
  expect(left.get('5 8')).toEqual(right.get('5 8'))
})
it('survives being sent to a worker, and no mixing', () => {
  const c = made('scales', '#40304a', { size: 3, wear: 2 })
  expect(madeOf(structuredClone({ of: madeOf(c) }) as never)).toEqual(finishOf('scales', { size: 3, wear: 2 }))
  expect(madeOf(c.clone())).toBeNull()
})
