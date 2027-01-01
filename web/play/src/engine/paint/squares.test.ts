import { expect, it } from 'vitest'
import { squared, stretches } from './squares'

/** So many small triangles, here and there on a tile. */
const strewn = (n: number) => new Float32Array(Array.from({ length: n }, (_, i) => { const [x, z] = [(i * 7919) % 2000, (i * 104729) % 1700]; return [x, 0, z, x + 5, 0, z, x, 0, z + 5] }).flat())
const each = (p: Float32Array) => Array.from({ length: p.length / 9 }, (_, i) => p.subarray(i * 9, i * 9 + 9).join()).sort()

it('leaves a few triangles in one piece, as they are', () => {
  const few = strewn(900)
  const { points, squares } = squared(few)
  expect(points).toBe(few)
  expect(squares).toHaveLength(1)
  expect(squares[0]).toMatchObject({ from: 0, count: 2700 })
  expect(squared(new Float32Array())).toEqual({ points: new Float32Array(), squares: [] })
})
it('sorts many into squares, loses none, and says where each of them is', () => {
  const many = strewn(40_000)
  const { points, squares } = squared(many)
  expect(squares).toHaveLength(16)
  expect(each(points)).toEqual(each(many))
  let next = 0
  for (const { from, count, at, far } of squares) {
    expect(from).toBe(next)
    next += count
    for (let i = from * 3; i < next * 3; i += 3) expect(Math.hypot(points[i] - at[0], points[i + 2] - at[1])).toBeLessThanOrEqual(far + 0.01)
    expect(far).toBeLessThan(360)
  }
  expect(next).toBe(120_000)
})
it('draws squares that follow each other at once, and leaves out the others', () => {
  const all = Array.from({ length: 6 }, (_, i) => ({ from: i * 30, count: 30, at: [i, 0] as [number, number], half: [1, 1] as [number, number], far: 1, off: i === 4 }))
  expect(stretches(all, () => true)).toEqual([{ start: 0, count: 120 }, { start: 150, count: 30 }])
  expect(stretches(all, (s) => s.at[0] > 1)).toEqual([{ start: 60, count: 60 }, { start: 150, count: 30 }])
  expect(stretches(all, () => false)).toEqual([])
  expect(stretches(all.map((s, i) => ({ ...s, behind: i < 2 })), () => true)).toEqual([{ start: 60, count: 60 }, { start: 150, count: 30 }])
})
