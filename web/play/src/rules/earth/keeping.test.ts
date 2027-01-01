import { expect, it } from 'vitest'
import { step, type Tile } from '../base/geo'
import { leaving, type Seen } from './keeping'

const SEA: Tile = [30000, 30000]
const seen = (tile: Tile, at = 0): Seen => ({ of: '', tile, at })
const at = (e: number, s = 0) => step(SEA, e, s)!

it('lets go of homes far from home and from where one is, and of nothing as long as there is room', () => {
  const all: [string, Seen][] = [['home', seen(SEA)], ['here', seen(at(900))], ['between', seen(at(400))], ['nowhere', seen(at(-700))]]
  expect(leaving(all, 4, [SEA], at(900))).toEqual([])
  expect(leaving(all, 2, [SEA], at(900))).toEqual(['between', 'nowhere'])
})
it('keeps the street at home longer than the one where one happens to be', () => {
  const all: [string, Seen][] = [['by home', seen(at(3), 1)], ['by here', seen(at(903), 2)]]
  expect(leaving(all, 1, [SEA], at(900))).toEqual(['by here'])
})
it('lets go of what was not looked at for the longest, if they are equally far', () => {
  expect(leaving([['old', seen(SEA, 1)], ['new', seen(SEA, 2)]], 1, [SEA], SEA)).toEqual(['old'])
})
it('knows that the world goes round', () => {
  const edge: Tile = [1, 30000]
  expect(leaving([['across', seen([65535, 30000])], ['inland', seen([60, 30000])]], 1, [edge], edge)).toEqual(['inland'])
})
