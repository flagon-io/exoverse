import { expect, it } from 'vitest'
import { BOUTIQUE } from './boutiques'
import { type Trade, TRADES } from '../earth/brands'
import { after, DEED } from '../story/deeds'
import { SHELF } from './shop'
import { ALL_ARTICLES, type ArticleId, articleOf, BAG, inBag, OUT, roomFor, shopNumber, SHOPS, STOCK, stockAt, stockNow, TRADING } from './stock'
import { NEW, type Story } from '../story/story'

const NOW = 1_800_000_000
const rich: Story = { ...NEW, begun: true, cash: 10_000 }
/** Some shop that has something out now. */
function where(id: ArticleId): { trade: Trade; at: number } {
  for (const trade of TRADING) for (let at = 0; at < 60; at++) if (stockNow(trade, at, NOW).includes(id)) return { trade, at }
  throw new Error(`nobody ever has ${id}`)
}
const buy = (s: Story, id: ArticleId, many = 1, now = NOW) => after(s, { do: 'shop', ...where(id), what: id, many }, now)?.story ?? null

it('has a few things out in every shop, the same ones for everybody, and others tomorrow', () => {
  for (const trade of TRADING) {
    const [always, some] = STOCK[trade]!
    expect(trade in TRADES).toBe(true)
    expect(new Set([...always, ...some]).size, trade).toBe(always.length + some.length)
    const seen = new Set<string>()
    for (let day = 20_000; day < 20_060; day++) {
      const out = stockAt(trade, 77, day)
      expect(out).toEqual(stockAt(trade, 77, day))
      expect(new Set(out).size).toBe(out.length)
      expect(out.length, trade).toBeGreaterThanOrEqual(4)
      expect(out.length, trade).toBeLessThanOrEqual(OUT)
      expect(out.slice(0, always.length)).toEqual(always)
      out.forEach((o) => seen.add(o))
    }
    expect(seen.size, trade).toBe(always.length + some.length)
  }
  expect(stockAt('bank', 1, 20_000)).toEqual([])
  expect(stockAt('groceries', 1, 20_000)).not.toEqual(stockAt('groceries', 2, 20_000))
})
it('sells nothing that nobody has, and nothing without a word about what it does', () => {
  for (const id of ALL_ARTICLES) {
    const a = articleOf(id)
    expect(() => where(id)).not.toThrow()
    expect(a.price).toBeGreaterThan(0)
    expect(a.say.length, id).toBeLessThan(130)
    if (a.kind === 'home') expect(SHELF[a.is].price).toBe(a.price)
    if (a.kind === 'wear') expect(['head', 'back', 'hand']).toContain(BOUTIQUE[a.is].slot)
    if (a.kind === 'now') expect(a.after?.length, id).toBeGreaterThan(0)
    // whatever is read has something in it
    if (a.kind === 'bag' && a.use === 'read') expect(a.after?.length, id).toBeGreaterThan(1)
  }
})
it('puts everything where it belongs', () => {
  expect(buy(rich, 'coffee')).toEqual({ ...rich, cash: rich.cash - 5 })
  expect(buy(rich, 'apple', 3)).toMatchObject({ bag: { apple: 3 }, cash: rich.cash - 6 })
  expect(buy(rich, 'gnome', 2)).toMatchObject({ things: { gnome: 2 }, cash: rich.cash - 50 })
  const hat = buy(rich, 'beanie')!
  expect(hat).toMatchObject({ bought: ['beanie'], on: ['beanie'] })
  expect(buy(hat, 'beanie')).toBeNull()
  expect(buy(hat, 'shades')).toMatchObject({ bought: ['beanie', 'shades'], on: ['shades'] })
})
it('takes no more than there is money and room for', () => {
  expect(buy({ ...rich, cash: 4 }, 'coffee')).toBeNull()
  expect(buy({ ...rich, cash: 5 }, 'apple', 3)).toBeNull()
  expect(buy(rich, 'coffee', 2)).toBeNull()
  const full = buy(buy(rich, 'apple', 9)!, 'apple', 3)!
  expect([inBag(full), roomFor(full, 'apple'), roomFor(full, 'novel'), roomFor(full, 'coffee')]).toEqual([BAG, 0, 0, 1])
  expect(buy(full, 'apple')).toBeNull()
  const read = buy(rich, 'novel')!
  expect(buy(read, 'novel')).toBeNull()
})
it('sells only what the shop has out, and what it had when midnight came', () => {
  const day = Math.floor(NOW / 86_400)
  const midnight = (day + 1) * 86_400
  const [trade, at] = ['stuff' as const, 5]
  const out = ALL_ARTICLES.find((id) => !stockAt(trade, at, day).includes(id))!
  expect(after(rich, { do: 'shop', trade, at, what: out, many: 1 }, NOW)).toBeNull()
  const last = stockAt(trade, at, day).find((id) => !stockAt(trade, at, day + 1).includes(id))
  if (!last) return
  expect(after(rich, { do: 'shop', trade, at, what: last, many: 1 }, midnight + 60)).not.toBeNull()
  expect(after(rich, { do: 'shop', trade, at, what: last, many: 1 }, midnight + 3600)).toBeNull()
})
it('uses up what is in the bag, and no more than that', () => {
  const s = buy(rich, 'apple', 2)!
  const one = after(s, { do: 'use', what: 'apple' }, NOW)!.story
  expect(one.bag).toEqual({ apple: 1 })
  expect(after(one, { do: 'use', what: 'apple' }, NOW)!.story.bag).toEqual({})
  expect(after(rich, { do: 'use', what: 'apple' }, NOW)).toBeNull()
})
it('takes no other word for it', () => {
  const deed = { do: 'shop', trade: 'groceries', at: 4, what: 'apple', many: 1 }
  expect(DEED.safeParse(deed).success).toBe(true)
  for (const wrong of [{ many: 0 }, { many: 10 }, { at: SHOPS }, { trade: 'bank' }, { what: 'moon' }, { free: true }]) expect(DEED.safeParse({ ...deed, ...wrong }).success, JSON.stringify(wrong)).toBe(false)
  expect(shopNumber(9973 * 5 + 12)).toBe(12)
})
