import { expect, it } from 'vitest'
import { bordersOf } from './square'

const line = (tags: Record<string, number>) => ({ layer: 'boundary', type: 2, tags, rings: [[[0, 0], [1, 1]] as [number, number][]] })
const all = [line({ admin_level: 2 }), line({ admin_level: 2, disputed: 1 }), line({ admin_level: 2, maritime: 1 }), line({ admin_level: 4 }), line({ admin_level: 8 })]
const many = (z: number) => { const b = bordersOf(all, z); return [b.lands.length, b.unsure.length, b.states.length] }

it('outlines countries from high up, states a little lower, and nothing near the ground', () => {
  expect(many(3)).toEqual([1, 1, 0])
  expect(many(6)).toEqual([1, 1, 1])
  expect(many(11)).toEqual([1, 1, 0])
  expect(many(12)).toEqual([0, 0, 0])
})
