import { expect, test } from 'vitest'
import { type Drop, DROPS, hasDrop, SHADES, type ShadeId } from '../things/palette'
import { GODLY, NEW, type Story } from '../story/story'
import { BOWL, DESK, tapAt, TUBE, TUBES } from './machine'
import { holdsOn, leads, runs } from './pipes'
import { whole } from './ring'

const with_ = (more: Partial<Story>): Story => ({ ...NEW, ...more })
test('nothing runs into a ring with a gap in it, and nothing that one does not have', () => {
  expect(runs(with_({ ring: 3 }), ['blue'])).toBeNull()
  expect(runs(with_({ ring: 4 }), ['blue'])).toBe('blue')
  expect(runs(with_({ ring: 4 }), ['blue', 'red'])).toBe('blue')
  expect(runs(with_({ ring: 4 }), [])).toBeNull()
})
test('whatever leads somewhere stays open, and what pops leads nowhere', () => {
  for (const id of Object.keys(SHADES) as ShadeId[]) if (leads(id)) expect(holdsOn(id), id).toBe(true)
})
test('there is a tube and a tap for every color, and none stands in another', () => {
  expect(TUBES.map((t) => t.of)).toEqual([...DROPS] as Drop[])
  for (const [i, t] of TUBES.entries()) {
    if (i) expect(t.u - TUBES[i - 1].u).toBeGreaterThan(TUBE.r * 2)
    expect(Math.abs(tapAt(i) - DESK.u)).toBeLessThan(DESK.w / 2 - 0.5)
  }
  expect(BOWL.u - BOWL.r).toBeGreaterThan(tapAt(5) + 0.4)
  expect(BOWL.u + BOWL.r).toBeLessThan(DESK.u + DESK.w / 2)
})

test('is whole, with every tube full, for whoever has everything at once', () => {
  expect(whole(GODLY)).toBe(true)
  expect(TUBES.filter((t) => !hasDrop(GODLY, t.of))).toEqual([])
})
