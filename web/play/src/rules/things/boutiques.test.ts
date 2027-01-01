import { expect, it } from 'vitest'
import { ALL_BOUGHT, ALL_STORES, askedOn, backIn, BOUTIQUE, boutiqueOf, get, isHomely, isSeasonal, isStreet, noSale, OUT, SLOTS, stockOn, type StoreId, wear, withAll } from './boutiques'
import { after, DEED } from '../story/deeds'
import { GOODS } from './goods'
import { dayOf } from '../story/money'
import { SHELF } from './shop'
import { GODLY, NEW, type Story } from '../story/story'

const NOW = 1_800_000_000
const rich: Story = { ...NEW, kit: ['cutter', 'portalgun'], cash: 100_000, stash: Object.fromEntries(Object.keys(GOODS).map((g) => [g, 100])) }
/** A moment on the next day on which it is out. */
const when = (id: (typeof ALL_BOUGHT)[number]) => (stockOn(BOUTIQUE[id].store as StoreId, dayOf(NOW)).includes(id) ? NOW : NOW + backIn(id, NOW) * 86_400)

it('has a few things out in every store, others on other days, and all of them before long', () => {
  for (const store of ALL_STORES) {
    const all = ALL_BOUGHT.filter((b) => BOUTIQUE[b].store === store)
    expect(all.length).toBeGreaterThan(OUT)
    const seen = new Set<string>()
    for (let day = 21_000; day < 21_014; day++) {
      const out = stockOn(store, day)
      expect(new Set(out).size).toBe(OUT)
      expect(stockOn(store, day)).toEqual(out)
      out.forEach((o) => seen.add(o))
    }
    expect([...seen].sort()).toEqual([...all].sort())
  }
})
it('asks for money or for goods, and says something about everything', () => {
  for (const id of ALL_BOUGHT) {
    const b = boutiqueOf(id)
    expect(!!b.price, id).toBe(b.store !== 'swap' && b.store !== 'season')
    expect(!!b.cost, id).toBe(b.store === 'swap')
    if (b.cost) expect(Object.keys(b.cost)).toHaveLength(1)
    expect(b.slot === 'home', id).toBe(!!b.size)
    expect(b.say.length).toBeLessThan(110)
    expect(b.use.length).toBeLessThan(110)
  }
})
it('sells everything once, on a day when it is out', () => {
  for (const id of ALL_BOUGHT.filter((b) => !isStreet(b) && !isSeasonal(b))) {
    const now = when(id)
    const s = get(rich, id, now)!
    expect(s.bought).toEqual([id])
    expect(s.on).toEqual(isHomely(id) ? [] : [id])
    if (isHomely(id)) expect(s.things).toEqual({ [id]: 1 })
    expect(rich.cash - s.cash).toBe(askedOn(id, dayOf(now)))
    expect(get(s, id, now)).toBeNull()
    expect(noSale(s, id, now)).toBe('yours')
    expect(noSale({ ...rich, cash: 10, stash: {} }, id, now)).toMatch(/cash|goods/)
  }
  expect(noSale(NEW, 'halo', when('halo'))).toBe('shut')
})
it('still sells what somebody was looking at when midnight came', () => {
  const day = dayOf(NOW)
  const last = stockOn('physics', day).find((id) => !stockOn('physics', day + 1).includes(id)) ?? null
  if (!last) return
  const midnight = (day + 1) * 86_400
  expect(get(rich, last, midnight + 60)).not.toBeNull()
  expect(noSale(rich, last, midnight + 3600)).toBe('gone')
})
it('has one hat on at a time, and as many pets as one likes', () => {
  const all: Story = { ...rich, bought: [...ALL_BOUGHT] }
  const hats = wear(wear(all, 'halo', true)!, 'crown', true)!
  expect(hats.on).toEqual(['crown'])
  expect(wear(hats, 'crown', true)).toBeNull()
  expect(wear(hats, 'crown', false)!.on).toEqual([])
  expect(wear(wear(all, 'corner', true)!, 'hole', true)!.on).toEqual(['corner', 'hole'])
  expect(wear(rich, 'halo', true)).toBeNull()
  expect(wear(all, 'chair', true)).toBeNull()
  let s = all
  for (const id of ALL_BOUGHT) s = wear(s, id, true) ?? s
  for (const [slot, { many }] of Object.entries(SLOTS)) if (!many) expect(s.on.filter((o) => BOUTIQUE[o].slot === slot)).toHaveLength(1)
})
it('puts up at home what was bought for it, and packs it again', () => {
  const now = when('chair')
  const got = after(rich, { do: 'get', what: 'chair' }, now)!.story
  const up = after(got, { do: 'put', what: 'chair', x: 1, y: 0, z: 2, turn: 90 }, now)!.story
  expect([up.things, up.decor.length]).toEqual([{}, 1])
  expect(after(up, { do: 'take', n: 0 }, now)!.story.things).toEqual({ chair: 1 })
})
it('takes no other word for it', () => {
  expect(DEED.safeParse({ do: 'get', what: 'moon' }).success).toBe(false)
  expect(DEED.safeParse({ do: 'wear', what: 'halo' }).success).toBe(false)
  expect(DEED.safeParse({ do: 'wear', what: 'halo', on: true }).success).toBe(true)
  expect(withAll(GODLY).bought).toHaveLength(ALL_BOUGHT.length)
})
it('calls nothing the way the Heap calls it, since both lie in the same boxes', () => {
  expect(ALL_BOUGHT.filter((id) => isHomely(id) && id in SHELF)).toEqual([])
})
it('never has what belongs to the shops of the earth', () => {
  const street = ALL_BOUGHT.filter((id) => isStreet(id) || isSeasonal(id))
  expect(street.length).toBeGreaterThan(4)
  for (const id of street) { expect(get(rich, id, NOW)).toBeNull(); expect(noSale(rich, id, NOW)).toBe('gone') }
})
