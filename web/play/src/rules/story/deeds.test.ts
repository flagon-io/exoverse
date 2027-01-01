import { expect, test } from 'vitest'
import { after, DEED, type Deed, HATCHES } from './deeds'
import { ALL_FLUIDS, FLUIDS, fluidFor, noPortal, reachTo, TANK } from '../things/fluids'
import { ALL_GOODS } from '../things/goods'
import { mainline } from './mainline.fixture'
import { dayOf, HOURLY, offer, orders } from './money'
import { type Made, GODLY, NEW, PARTS, POCKETS, QUESTS, type Story, wants } from './story'

const go = (s: Story, ...all: Deed[]) => all.reduce((now, d) => after(now, d, Math.floor(Date.now() / 1000))?.story ?? now, s)
const tell = (what: string): Deed => ({ do: 'tell', what, many: 1 })
const armed: Story = { ...NEW, begun: true, kit: ['cutter', 'portalgun'], done: QUESTS.slice(0, QUESTS.findIndex((q) => q.id === 'yard')).map((q) => q.id) }
const rich = Object.fromEntries(ALL_GOODS.map((g) => [g, 300]))

test('from the bed to the last step, by nothing but what a player can do, and never farther out than one gets by then', () => {
  const { stuck, story } = mainline()
  expect(stuck).toEqual([])
  expect(QUESTS.filter((q) => !q.soon && !story.done.includes(q.id))).toEqual([])
})
test('a chalk door takes chalk, there is only ever one, and nobody can just say that they drew it', () => {
  const at = (x: number): Deed => ({ do: 'chalk', x, y: 0, z: 4, turn: 180 })
  expect(after(armed, at(1), 0)).toBe(null)
  const ready: Story = { ...armed, kit: ['cutter', 'portalgun', 'chalk'], done: QUESTS.slice(0, QUESTS.findIndex((q) => q.id === 'lost')).map((q) => q.id) }
  expect(after(ready, tell('drawn'), 0)).toBe(null)
  const s = go(ready, at(1))
  expect([s.chalk, s.at.lost]).toEqual([{ x: 1, y: 0, z: 4, turn: 180 }, [1]])
  expect(go(s, at(7)).chalk).toEqual({ x: 7, y: 0, z: 4, turn: 180 })
  expect(DEED.safeParse({ ...at(1), x: 1e6 }).success).toBe(false)
})
test('the hatch goes where one says once Tilda has given one the lab, as often as one likes, in every home', () => {
  const at = (x: number, home = 'house'): Deed => ({ do: 'hatch', home, x, y: 0.1, z: 4, turn: 180 })
  const upTo = (id: string): Story => ({ ...armed, kit: ['cutter', 'portalgun', 'chalk'], done: QUESTS.slice(0, QUESTS.findIndex((q) => q.id === id)).map((q) => q.id) })
  expect(after(upTo('yard'), at(1), 0)).toBe(null)
  expect(after(upTo('bench'), tell('hatch:place'), 0)).toBe(null)
  let s = go(upTo('bench'), at(1))
  expect([s.hatch, s.at.bench]).toEqual([{ house: { x: 1, y: 0.1, z: 4, turn: 180 } }, [1]])
  // moved for nothing, and it is no second step
  s = go(s, at(7), at(3, 'way 12'))
  expect([s.hatch.house.x, s.hatch['way 12'].x, s.at.bench, s.cash]).toEqual([7, 3, [1], armed.cash])
  for (const bad of [{ x: 1e6 }, { y: 90 }, { home: '' }, { home: '<b>' }]) expect(DEED.safeParse({ ...at(1), ...bad }).success).toBe(false)
  // nobody collects homes
  const many = { ...s, hatch: Object.fromEntries(Array.from({ length: HATCHES }, (_, i) => [`way ${i}`, { x: 0, y: 0, z: 0, turn: 0 }])) }
  expect([after(many, at(1, 'one more'), 0), after(many, at(1, 'way 3'), 0)?.story.hatch['way 3'].x]).toEqual([null, 1])
})
test('a Bureau is stamped once, and its door eats a charge on the way out', () => {
  let s: Story = { ...armed, done: [...armed.done, 'capital', 'ship'], kit: ['cutter', 'portalgun', 'starter'], stash: { metal: 6 } }
  s = go(s, tell('stamp:0123456789ab'))
  expect(s.stamps).toEqual(['0123456789ab'])
  expect([after(s, tell('stamp:0123456789ab')), after(s, tell('stamp:nowhere')), after(s, tell('stamp'))]).toEqual([null, null, null])
  expect(after(s, { do: 'door' })).toBe(null)
  s = go(s, { do: 'brew', fluid: 'charge' }, { do: 'door' })
  expect([s.tank, s.stash]).toEqual([{ charge: 1 }, {}])
  // it is no fluid, and opens nothing in the air
  expect(fluidFor({ ...s, kit: ['cutter', 'portalgun', 'starter', 'door'] }, 'sun')).toBe(null)
})
test('blue doors cost nothing until there is a ship, and then the first trip to the capital is still on the house', () => {
  const before = (id: string): Story => ({ ...armed, done: QUESTS.slice(0, QUESTS.findIndex((q) => q.id === id)).filter((q) => q.id !== 'capital').map((q) => q.id) })
  expect(after(before('stub'), { do: 'door' })?.story.tank).toEqual({})
  expect(after(before('tinker'), { do: 'door' })?.story.tank).toEqual({})
  expect(after({ ...before('tinker'), done: [...before('tinker').done, 'capital'] }, { do: 'door' })).toBe(null)
})
test('an idea that somebody had early counts as soon as the quest for it is there', () => {
  const upTo = (id: string) => QUESTS.slice(0, QUESTS.findIndex((q) => q.id === id)).map((q) => q.id)
  const out = after({ ...armed, ideas: ['bends'], done: upTo('edge') }, { do: 'pay', cash: 1 }, 0)!
  expect([out.story.at.edge, out.said.length]).toEqual([[1], 1])
})
test('nobody gets ahead by saying so', () => {
  const s = go(NEW, { do: 'begin' })
  for (const what of ['made:door', 'brew:green', 'cut:rock', 'mother:shelf', 'store', 'opened', 'met', 'mail', 'errand']) expect(after(s, tell(what))).toBe(null)
  expect(after(s, { do: 'cut', what: { oddium: 5 } })).toBe(null)
  expect(after(armed, { do: 'cut', what: { oddium: 500 } })).toBe(null)
  expect(after(armed, { do: 'read', letter: 'gus' })).toBe(null)
  expect(DEED.safeParse({ do: 'cut', what: { rock: -5 } }).success).toBe(false)
})
test('green makes a door once somebody knows how to mix it, and each fluid has its reach', () => {
  expect([reachTo('moon'), reachTo('earth'), reachTo('pluto'), reachTo('sun')]).toEqual(['sun', 'sun', 'sun', 'sun'])
  expect([reachTo('hole'), reachTo('trappiste'), reachTo('x25b'), reachTo('earth', true)]).toEqual(['stars', 'stars', 'stars', 'stars'])
  expect([reachTo('andromeda'), reachTo('candy')]).toEqual(['beyond', 'beyond'])
  expect(noPortal(armed, 'sun')).toContain('ship')
  expect(after({ ...armed, stash: rich }, { do: 'brew', fluid: 'green' })).toBe(null)
  let s = go({ ...armed, done: QUESTS.slice(0, QUESTS.findIndex((q) => q.id === 'door')).map((q) => q.id), kit: ['cutter', 'portalgun', 'starter', 'door'], stash: rich }, { do: 'make', part: 'lens' }, { do: 'brew', fluid: 'green' }, { do: 'brew', fluid: 'purple' })
  expect(s.kit).toEqual(['cutter', 'portalgun', 'starter', 'door'])
  expect(s.tank).toEqual({ green: 6 })
  expect(noPortal(s, 'stars')).not.toContain('purple')
  s = go(s, { do: 'make', part: 'coil' }, { do: 'brew', fluid: 'purple' })
  // the plain one is used for what it can do
  expect([fluidFor(s, 'sun'), fluidFor(s, 'stars'), fluidFor(s, 'beyond')]).toEqual(['green', 'purple', null])
  // green is the strongest, once it has the lens for it
  expect(fluidFor({ ...s, kit: [...s.kit, 'lens'] }, 'beyond')).toBe('green')
  s = go(s, ...Array<Deed>(7).fill({ do: 'portal', to: 'sun' }))
  expect(s.tank).toEqual({ green: 0, purple: 4 })
})
test('blue goes to the gates that have stamped somebody, and to no other', () => {
  const [known, new_] = ['0123456789ab', 'ba9876543210']
  // with nothing but the cutter there is nothing to shoot with, whoever has stamped one
  expect(after({ ...armed, kit: ['cutter'], stamps: [known] }, { do: 'blue', to: known })).toBe(null)
  const s: Story = { ...armed, kit: ['cutter', 'portalgun'], stamps: [known], tank: { charge: 2, green: 1 } }
  const there = after(s, { do: 'blue', to: known })!
  // it costs nothing, and it is not the green one that the story waits for
  expect([there.story.tank, there.story.cash, there.story.tally.opened, there.said]).toEqual([s.tank, s.cash, 1, []])
  expect(after(s, { do: 'blue', to: new_ })).toBe(null)
  expect(after({ ...s, stamps: [] }, { do: 'blue', to: known })).toBe(null)
  // once one has walked there it knows them
  expect(after(go(s, tell(`stamp:${new_}`)), { do: 'blue', to: new_ })).not.toBe(null)
  // and no other place on the earth or off it before one can mix green
  expect(noPortal(s, 'sun')).toContain('blue')
  expect(after(s, { do: 'portal', to: 'sun' })).toBe(null)
})
test('the tank is full at some point, and every fluid can be paid for', () => {
  let s: Story = { ...armed, kit: ['cutter', 'portalgun', 'door'], stash: rich }
  for (let n = 0; n < 9; n++) s = go(s, { do: 'brew', fluid: 'green' })
  expect(s.tank.green).toBeLessThanOrEqual(TANK)
  for (const f of ALL_FLUIDS) {
    const { soon, needs } = FLUIDS[f]
    if (!soon && needs in PARTS) expect(PARTS[needs as Made].soon).toBeUndefined()
  }
  // how to mix green is something one finds out, and no part that can be made at a bench
  expect(DEED.safeParse({ do: 'make', part: 'door' }).success).toBe(false)
})

test('money only comes from what pays, and goes where there is enough of it', () => {
  const T = 1_800_000_000
  const at = (s: Story, now: number, ...all: Deed[]) => all.reduce((s, d) => after(s, d, now)?.story ?? s, s)
  expect(NEW.cash).toBe(200)
  expect(at(NEW, T, { do: 'earn', by: 'letter', cash: 12 }).cash).toBe(212)
  expect(after(NEW, { do: 'earn', by: 'letter', cash: 13 }, T)).toBe(null)
  // a whole hour of nothing but winning is as much as there is
  const greedy = at(NEW, T, ...Array.from({ length: 50 }, (): Deed => ({ do: 'earn', by: 'knock', cash: 200 })))
  expect(greedy.cash).toBe(200 + HOURLY)
  expect(at(greedy, T + 3600, { do: 'earn', by: 'knock', cash: 200 }).cash).toBe(400 + HOURLY)
  // bought once, and only for money
  expect(after(NEW, { do: 'buy', ware: 'moto' }, T)).toBe(null)
  const rider = at({ ...NEW, cash: 700 }, T, { do: 'buy', ware: 'moto' }, { do: 'buy', ware: 'moto' }, { do: 'pay', cash: 250 }, { do: 'pay', cash: 7 })
  expect([rider.cash, rider.rides]).toEqual([193, ['moto']])
})
test('a clerk gets tired of a thing, and has forgotten it a day later', () => {
  const T = 1_800_000_000
  const s: Story = { ...armed, cash: 0, goods: { metal: 100, rock: 3 } }
  const once = after(s, { do: 'sell', what: { metal: 60 } }, T)!.story
  const twice = after(once, { do: 'sell', what: { metal: 40 } }, T)!.story
  expect([once.goods, once.cash > 150 && once.cash < 240, twice.cash - once.cash]).toEqual([{ metal: 40, rock: 3 }, true, Math.floor((40 * 4) / 3)])
  expect(offer(twice, 'metal', 1, T + 86_400)).toBe(4)
  // all at once or one by one comes to about the same
  let slow = s
  for (let i = 0; i < 60; i++) slow = after(slow, { do: 'sell', what: { metal: 1 } }, T)!.story
  expect(Math.abs(slow.cash - once.cash)).toBeLessThan(40)
  expect([after(s, { do: 'sell', what: { crystal: 1 } }, T), after(s, { do: 'sell', what: {} }, T), after({ ...NEW, goods: { rock: 9 } }, { do: 'sell', what: { rock: 1 } }, T)]).toEqual([null, null, null])
})
test('orders ask for what one can get, pay better than the counter, and are done once', () => {
  const T = 1_800_000_000
  for (let d = 0; d < 60; d++) {
    const now = T + d * 86_400
    expect(orders(armed, now).map((o) => o.good).sort()).toEqual(['fiber', 'rock'])
    const later = orders(GODLY, now)
    expect(new Set(later.map((o) => o.good)).size).toBe(3)
    for (const o of later) {
      expect(o.many).toBeLessThanOrEqual(POCKETS)
      expect(o.pays).toBeGreaterThan(offer(GODLY, o.good, o.many, now) * 1.5)
    }
  }
  const [o] = orders(armed, T)
  const s: Story = { ...armed, cash: 0, goods: { [o.good]: o.many + 1 } }
  const done = after(s, { do: 'order', day: dayOf(T), n: o.n }, T)!.story
  expect([done.cash, done.goods, done.tally.sold]).toEqual([o.pays, { [o.good]: 1 }, o.many])
  // whoever has to sell something has done so with that
  const asked: Story = { ...s, done: QUESTS.slice(0, QUESTS.findIndex((q) => q.id === 'bureau')).map((q) => q.id), at: { bureau: [1, 1, 1] } }
  expect([asked, after(asked, { do: 'order', day: dayOf(T), n: o.n }, T)!.story].map((a) => wants(a, 'sold'))).toEqual([true, false])
  expect(after({ ...done, goods: s.goods }, { do: 'order', day: dayOf(T), n: o.n }, T)).toBe(null)
  expect(after(s, { do: 'order', day: dayOf(T) - 1, n: o.n }, T)).toBe(null)
  expect(orders(done, T)[0].done && !orders(done, T + 86_400)[0].done).toBe(true)
})
