import { expect, it } from 'vitest'
import { shared } from './share'

const list = (...n: number[]) => ({ of: new Float32Array(n), each: 2 })
it('names a corner once, and finds every one of them again', () => {
  const all = list(0, 0, 1, 0, 1, 1, 0, 0, 1, 1, 0, 1)
  const s = shared(6, [all])
  expect(s.many).toBe(4)
  const left = s.only(all)
  expect([...s.index].flatMap((i) => [left[i * 2], left[i * 2 + 1]])).toEqual([...all.of])
})
it('keeps the corners of each thing to itself', () => {
  const s = shared(4, [list(0, 0, 0, 0, 0, 0, 5, 5)], [0, 2])
  expect(s.many).toBe(3)
  expect(s.starts).toEqual([0, 1])
  expect([...s.index]).toEqual([0, 0, 1, 2])
})
