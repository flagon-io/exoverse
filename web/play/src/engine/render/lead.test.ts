import { expect, it } from 'vitest'
import { led } from './lead'

it('puts the corner that leads last where a machine looks there, and turns no triangle over', () => {
  expect([...led(new Uint16Array([0, 1, 2, 5, 4, 3]), false)]).toEqual([1, 2, 0, 4, 3, 5])
  expect([...led(new Uint16Array([0, 1, 2, 5, 4, 3]), true)]).toEqual([0, 1, 2, 5, 4, 3])
})
