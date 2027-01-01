import { expect, test } from 'vitest'
import { after, type Deed } from '../story/deeds'
import { cropOf, GROUND, life, WET, worth } from '../things/garden'
import { HOURLY } from '../story/money'
import { feed, hungry, MEAL } from './mother'
import { NEW, open, QUESTS, type Story } from '../story/story'

const T0 = 1_800_000_000
const grower: Story = { ...NEW, begun: true, kit: ['cutter', 'portalgun', 'starter', 'blade'], done: QUESTS.slice(0, QUESTS.findIndex((q) => q.id === 'garden')).map((q) => q.id) }
const go = (s: Story, now: number, d: Deed) => { const out = after(s, d, now); expect(out, JSON.stringify(d)).not.toBe(null); return out!.story }
const lettuce = cropOf('l')!

test('leaves are sown, watered, picked, and one handful of them is kept', () => {
  let s = go(grower, T0, { do: 'sow', bed: 'b', square: 3, crop: 'l', q: 1 })
  expect(after(s, { do: 'pick', bed: 'b', square: 3 }, T0 + 10)).toBe(null)
  s = go(s, T0, { do: 'water', bed: 'b', squares: [3] })
  // watering it twice does nothing
  expect(after(s, { do: 'water', bed: 'b', squares: [3] }, T0 + 5)).toBe(null)
  expect(life(lettuce)).toBeLessThan(WET)
  s = go(s, T0 + life(lettuce), { do: 'pick', bed: 'b', square: 3 })
  expect([s.garden, s.basket, s.cash - grower.cash, s.done.includes('garden')]).toEqual([{}, { l: 1 }, worth(lettuce, 1) + 60, true])
  expect(open(s).map((q) => q.id)).toContain('mother')
})
test('tomatoes are no leaves', () => {
  const s = go(grower, T0, { do: 'sow', bed: 'b', square: 0, crop: 't', q: 15 })
  expect(s.at.garden).toBe(undefined)
  expect(after(grower, { do: 'sow', bed: 'b', square: 0, crop: 't', q: 1 }, T0)).toBe(null)
})
test('the neighbors have enough at some point, and the ground is not endless', () => {
  const ripe = { ...grower, garden: { b: { 0: [{ c: 'l', q: 15, g: 1e6, at: T0, wet: 0 }] } }, hour: { since: T0, sum: HOURLY - 1 } }
  const s = go(ripe, T0, { do: 'pick', bed: 'b', square: 0 })
  expect([s.hour.sum, s.basket]).toEqual([HOURLY, { l: 1 }])
  const full = { ...grower, garden: { b: Object.fromEntries(Array.from({ length: GROUND }, (_, i) => [i, [{ c: 't', q: 15, g: 0, at: T0, wet: 0 }]])) } }
  expect(after(full, { do: 'sow', bed: 'c', square: 0, crop: 'l', q: 1 }, T0)).toBe(null)
})
test('Mother wants leaves first, out of a jar, and then waits until she is hungry', () => {
  const has: Story = { ...grower, basket: { l: 2, t: 1 } }
  expect(feed(has, 'l', T0)).toBe(null)
  const s: Story = { ...has, mother: { ...has.mother, here: true } }
  expect(feed(s, 't', T0)).toBe(null)
  const fed = feed(s, 'l', T0)!
  expect([fed.told, fed.story.basket, fed.story.mother]).toEqual(['mother:green', { l: 1, t: 1 }, { here: true, given: ['green'], ate: 'l', at: T0 }])
  expect([hungry(fed.story, T0 + MEAL - 1), feed(fed.story, 't', T0 + 60)]).toEqual([false, null])
  expect(feed(fed.story, 't', T0 + MEAL)).toMatchObject({ told: 'mother:fed', story: { basket: { l: 1 }, mother: { given: ['green'], ate: 't' } } })
  expect(feed(fed.story, 'x', T0 + MEAL)).toBe(null)
})
