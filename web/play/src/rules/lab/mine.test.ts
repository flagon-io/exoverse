import { expect, test } from 'vitest'
import { after, type Deed } from '../story/deeds'
import { TANK } from '../things/fluids'
import { ALL_GOODS, count } from '../things/goods'
import { broken, crate, crateIn, empty, endless, LEFT, MINE, mend } from './mine'
import { doorNeeds, flies, GODLY, MINED, NEW, open, POCKETS, QUESTS, type Story } from '../story/story'

const T0 = 1_800_000_000
/** Somebody with a ship that runs, on the moon, with full pockets. */
const pilot: Story = { ...NEW, begun: true, kit: ['cutter', 'portalgun', 'starter', 'blade'], done: QUESTS.slice(0, QUESTS.findIndex((q) => q.id === 'mine')).map((q) => q.id) }
const go = (s: Story, now: number, ...all: Deed[]) => all.reduce((was, d) => { const out = after(was, d, now); expect(out, JSON.stringify(d)).not.toBe(null); return out!.story }, s)
const at = (built: number, s: Partial<Story> = {}): Story => ({ ...pilot, ...s, mine: { built, at: T0 } })

test('it is repaired in order, and only when its turn has come', () => {
  expect([MINE.length, MINED, endless(GODLY), broken(GODLY)]).toEqual([4, 4, true, null])
  expect(open(pilot).map((q) => q.id).slice(0, 3)).toEqual(['mine', 'stones', 'tape'])
  expect(mend({ ...pilot, goods: MINE[0].cost }, 'drill', T0)).toBe(null) // nobody has found it yet
  let s = go(pilot, T0, { do: 'tell', what: 'rails', many: 1 })
  expect(after(s, { do: 'mend', what: 'drill' }, T0)).toBe(null) // with nothing in one's pockets
  expect(after({ ...s, goods: MINE[1].cost }, { do: 'mend', what: 'cart' }, T0)).toBe(null)
  s = go({ ...s, goods: MINE[0].cost }, T0, { do: 'mend', what: 'drill' })
  expect([s.goods, crate(s, T0)]).toEqual([{}, { what: 'metal', many: LEFT, holds: 20 }])
  expect(after(s, { do: 'tell', what: 'mine:empty', many: 1 }, T0)).toBe(null)
  s = go(s, T0, { do: 'empty' })
  expect([s.goods, crate(s, T0)?.many]).toEqual([{ metal: LEFT }, 0])
  for (const m of MINE.slice(1)) s = go({ ...s, goods: m.cost }, T0, { do: 'mend', what: m.id })
  expect([endless(s), s.done.includes('mine'), open(s)[0].id]).toEqual([true, true, 'stones'])
})
test('everything it needs lies around on the moon, and fits into the pockets', () => {
  for (const m of MINE) { expect(count(m.cost)).toBeLessThan(POCKETS); expect(ALL_GOODS.filter((g) => m.cost[g] && !['rock', 'metal', 'crystal'].includes(g))).toEqual([]) }
})
test('the crate fills while nobody looks, up to what it holds', () => {
  const s = at(2)
  const [, cart] = MINE
  expect([0, cart.every - 1, cart.every, 1e9, -500].map((t) => crate(s, T0 + t)?.many)).toEqual([0, 0, 1, cart.holds, 0])
  expect(crate(pilot, T0)).toBe(null)
  expect(empty(s, T0 + 5)).toBe(null)
  // what was half done goes on, and nothing is made twice
  const some = empty(s, T0 + cart.every * 3 + 20)!
  expect([some.many, crate(some.story, T0 + cart.every * 4)?.many]).toEqual([3, 1])
  // a full crate and half full pockets: the rest stays there
  const now = T0 + 1e6
  const half = empty({ ...s, goods: { rock: POCKETS - 25 } }, now)!
  expect([half.many, crate(half.story, now)?.many, empty(half.story, now)]).toEqual([25, cart.holds - 25, null])
  // what is in it when the next part is repaired is not lost
  const pressed = mend({ ...s, goods: MINE[2].cost, at: { mine: [1, 1, 1, 1] } }, 'press', now)!
  expect([pressed.goods, crate(pressed, now)]).toEqual([{ metal: cart.holds }, { what: 'charge', many: 0, holds: 12 }])
})
test('charges are counted until all of it runs', () => {
  const now = T0 + 1e6
  expect(empty(at(3, { tank: { charge: TANK - 5 } }), now)).toMatchObject({ many: 5, story: { tank: { charge: TANK } } })
  // the ship takes none of them, and the doors do
  expect([after(pilot, { do: 'launch' }, now)?.story.tank, after(pilot, { do: 'door' }, now)]).toEqual([pilot.tank, null])
  expect(after({ ...NEW, begun: true, tank: { charge: 3 } }, { do: 'launch' }, now)).toBe(null)
  expect(go({ ...pilot, tank: { charge: 2 } }, now, { do: 'launch' }, { do: 'door' }).tank).toEqual({ charge: 1 })
  expect(go(at(4), now, { do: 'launch' }, { do: 'launch' }, { do: 'door' }).tank).toEqual({})
})
test('nobody is stuck on the earth: a ship that runs always leaves it', () => {
  expect(flies(pilot)).toBe(true)
  for (const s of [pilot, { ...pilot, tank: { charge: 1 } }, { ...pilot, stash: { metal: 6 } }, at(4)]) expect(doorNeeds(s)).toBe(null)
})
test('says when the next one comes, and when there is no room for more', () => {
  const s = { ...NEW, mine: { built: 1, at: 1000 } }
  const m = MINE[0]
  expect(crateIn(NEW, 1000)).toBeNull()
  expect(crateIn(s, 1000)).toEqual({ next: m.every, full: m.every * m.holds })
  expect(crateIn(s, 1000 + m.every + 10)).toEqual({ next: m.every - 10, full: m.every * (m.holds - 1) - 10 })
  expect(crateIn(s, 1000 + m.every * m.holds)).toBeNull()
})
