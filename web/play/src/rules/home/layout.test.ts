/** Everything in a house is furniture to whoever furnishes it: what came with it as well as what they put there. */
import { expect, it } from 'vitest'
import { carried } from './backed'
import { blocksWith } from './desks'
import { raise } from './house'
import { CROOKED } from './crooked'
import { EMPTY, type Item, outlineOf, overlap, rulesOf } from './layout'
import { LAYOUT } from './layout.schema'
import type { Plan, Point } from './plan'
import { settled } from './settle'
import { starter } from './starters'

const L: Point[] = [[2, 20], [10, 20], [10, 22], [4, 22], [4, 27], [2, 27]]
const plan: Plan = { ...CROOKED, floors: { ...CROOKED.floors, main: { ...CROOKED.floors.main, solids: [...CROOKED.floors.main.solids, [L, 0.8, 3.8, 'counter'], [[[14, 20], [16, 20], [16, 20.4], [14, 20.4]], 3.6, 3.8, 'counter']] } } }
const house = raise(plan)
const rules = rulesOf(house)
const of = (key: string, l = EMPTY) => rules.furnish(l).find((i) => i.key === key)!

it('has a built-in counter as a piece of its own, whatever its outline, and not the stone on a low wall', () => {
  expect(rules.ORIGINAL.filter((i) => i.kind === 'worktop').map((i) => [i.key, i.y, Math.round(i.h * 1000) / 1000, !!i.shape])).toEqual([['main.worktop.1', 1.4, 3, false], ['main.worktop.2', 0.8, 3, true]])
  outlineOf(of('main.worktop.2')).forEach((p, i) => p.forEach((n, k) => expect(n).toBeCloseTo(L[i][k])))
})
it('takes out, moves, turns, sizes and copies every piece that came with a house like one that was added', () => {
  for (const home of [rules, rulesOf(raise(starter('family')))]) for (const was of home.ORIGINAL) {
    expect(home.furnish(home.remove(EMPTY, was.key)).some((i) => i.key === was.key), was.key).toBe(false)
    const now: Item = { ...was, x: was.x + 1, turn: was.turn + 90, w: was.w + 1, h: was.h / 2 }
    const l = home.put(EMPTY, now)
    expect(home.furnish(l).find((i) => i.key === was.key)).toEqual(now)
    expect(LAYOUT.safeParse(l).success, was.key).toBe(true)
    expect(home.put(l, was).moved).toEqual({})
    const { part: _, ...copy } = { ...was, key: 'new.1' }
    expect(LAYOUT.safeParse(home.put(EMPTY, copy)).success, was.key).toBe(true)
  }
})
it('has nothing in the way anymore where a counter was', () => {
  const still = house.BLOCKS.filter((b) => !b.movable && b.kind === 'counter')
  expect(still).toHaveLength(1)
  const at = (items: Item[]) => blocksWith(items, () => 0).filter((b) => b.kind === 'counter').length
  expect([at(rules.ORIGINAL), at(rules.furnish(rules.remove(EMPTY, 'main.worktop.2')))]).toEqual([2, 1])
})
it('knows the corner of a counter that one can stand in', () => {
  const stool = (x: number, z: number) => rules.create({ kind: 'stool', name: '', group: '', size: [1.4, 1.4, 3.2] }, 'main', x, z)
  const all = rules.ORIGINAL.filter((i) => i.kind === 'worktop')
  expect(rules.problem(stool(7, 25), all)).toBeNull()
  expect(rules.problem(stool(3, 25), all)).toBe('Overlaps the kitchen counter')
  expect(overlap(L, [[5, 23], [9, 23], [9, 26], [5, 26]])).toBe(false)
})
it('takes what stands on a counter along with it, and the sink', () => {
  const sink = { ...rules.create({ kind: 'sink', name: '', group: '', size: [2, 1.6, 0.3], up: 3 }, 'main', 7, 21), key: 'sink' }
  const jar = { ...sink, key: 'jar', kind: 'jars', x: 3, z: 25, w: 0.5, d: 0.5 }
  const floor = { ...sink, key: 'floor', x: 8, z: 25 }
  const was = of('main.worktop.2')
  expect(carried(was, { ...was, x: was.x + 2 }, [was, sink, jar, floor]).map((i) => [i.key, Math.round(i.x)])).toEqual([[was.key, was.x + 2], ['sink', 9], ['jar', 5]])
  // and in any of them a basin hangs in the stone
  expect(settled([was, sink], plan).find((i) => i.key === 'sink')!.y).toBeCloseTo(3.8)
})
