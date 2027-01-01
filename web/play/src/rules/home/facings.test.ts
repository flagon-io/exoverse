import { expect, it } from 'vitest'
import { CROOKED } from './crooked'
import { readBlueprint } from './blueprint.schema'
import { type Facing, facedAlong, framedAt, type Framed } from './facings'
import { form } from './forming'
import { open } from './opening'
import type { Plan } from './plan'

// a wall along the front of a made-up house, half a foot thick, whose front looks to +z: its left end is the one with the higher x
const front: Facing = ['main', [30, 20], [10, 20], 4, 1]

it('puts brick only along the piece it is drawn for', () => {
  expect(facedAlong([front], 'main', [40, 20.25], [0, 20.25])).toEqual([{ from: 0, to: 10, facing: null }, { from: 10, to: 30, facing: front }, { from: 30, to: 40, facing: null }])
  expect(facedAlong([front], 'main', [25, 20.25], [15, 20.25])).toEqual([{ from: 0, to: 10, facing: front }])
})
it('leaves the other side, other floors and other walls alone', () => {
  const bare = [{ from: 0, to: 20, facing: null }]
  expect(facedAlong([front], 'main', [10, 19.75], [30, 19.75])).toEqual(bare)
  expect(facedAlong([front], 'base', [30, 20.25], [10, 20.25])).toEqual(bare)
  expect(facedAlong([front], 'main', [30, 24], [10, 24])).toEqual(bare)
  expect(facedAlong([front], 'main', [30, 20.25], [30, 0.25])).toEqual(bare)
  expect(facedAlong(undefined, 'main', [30, 20.25], [10, 20.25])).toEqual(bare)
})
it('steps from one height to the next', () => {
  const low: Facing = ['main', [10, 20], [0, 20], 2, 1]
  expect(facedAlong([low, front], 'main', [30, 20.25], [0, 20.25]).map((p) => [p.from, p.to, p.facing?.[3]])).toEqual([[0, 20, 4], [20, 30, 2]])
})
it('frames an opening whose middle is on the line', () => {
  const framed: Framed[] = [['main', [30, 20], [10, 20], '#8a7a6a']]
  expect(framedAt(framed, 'main', [22, 20.25], [18, 20.25])).toBe(framed[0])
  expect(framedAt(framed, 'main', [18, 19.75], [22, 19.75])).toBeUndefined()
  expect(framedAt(framed, 'main', [12, 20.25], [4, 20.25])).toBeUndefined()
  expect(framedAt(framed, 'up', [22, 20.25], [18, 20.25])).toBeUndefined()
  expect(framedAt(framed, null, [22, 20.25], [18, 20.25])).toBe(framed[0])
})
it('is a part of a plan, and stays when that is opened in the Editor', () => {
  const dressed = { facings: [front], framed: [['main', [30, 20], [10, 20]]] as Framed[], clipped: 1 }
  const plan = readBlueprint({ ...CROOKED, house: { ...CROOKED.house, ...dressed } })
  expect(plan.house).toMatchObject(dressed)
  expect(form(open(plan as Plan).form).plan.house).toMatchObject(dressed)
  // one from before there was any of this
  expect(readBlueprint(CROOKED).house).not.toHaveProperty('facings')
})
