import { expect, it } from 'vitest'
import { type Blocks, bordersOf, raise } from './square'

const line = (tags: Record<string, number>) => ({ layer: 'boundary', type: 2, tags, rings: [[[0, 0], [1, 1]] as [number, number][]] })
const all = [line({ admin_level: 2 }), line({ admin_level: 2, disputed: 1 }), line({ admin_level: 2, maritime: 1 }), line({ admin_level: 4 }), line({ admin_level: 8 })]
const many = (z: number) => { const b = bordersOf(all, z); return [b.lands.length, b.unsure.length, b.states.length] }

it('outlines countries from high up, states a little lower, and nothing near the ground', () => {
  expect(many(3)).toEqual([1, 1, 0])
  expect(many(6)).toEqual([1, 1, 1])
  expect(many(11)).toEqual([1, 1, 0])
  expect(many(12)).toEqual([0, 0, 0])
})

it('needs ten corners for a house with a ridge, and each triangle gets its paint from the first of them', () => {
  const house = (rings: [number, number][][], render_height: number) => ({ layer: 'building', type: 3, tags: { render_height }, rings })
  const box: [number, number][] = [[0.5, 0.5], [0.52, 0.5], [0.52, 0.51], [0.5, 0.51]]
  const of = (h: number) => raise([house([box], h)], 14, 8192, 8192, [0, 0, 0], () => 0, { later: false, over: () => '#808080' } as never)
  const paints = (b: Blocks) => Array.from({ length: b.index.length / 3 }, (_, t) => { const k = b.index[t * 3] * 4; return `${b.corner[k + 3]}/${b.foot[k + 3]}` })
  const ridged = of(5)
  const b = (ridged.blocks ?? ridged.small)!
  expect([b.corner.length / 4, b.index.length / 3]).toEqual([10, 14])
  const p = paints(b)
  // both halves of a wall, and of a long side of the roof, are of one color
  for (const t of [0, 2, 4, 6, 8, 10]) expect(p[t]).toBe(p[t + 1])
  expect(new Set(p.slice(8)).size).toBe(3)
  expect(p[12]).toBe(p[13])
  const tower = of(80).blocks!
  expect([tower.corner.length / 4, tower.index.length / 3]).toEqual([8, 10])
  expect(new Set(paints(tower).slice(8)).size).toBe(1)
})
