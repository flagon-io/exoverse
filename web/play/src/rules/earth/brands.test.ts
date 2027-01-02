import { expect, it } from 'vitest'
import { BRANDS, brandOf, chainOf, CHAINS, EATS, type Trade, TRADES, tradeOf } from './brands'
import { rect } from '../home/house'
import { named, OWN } from './names'
import type { Point } from '../home/plan'
import { type Element, readTile } from './tile'

it('makes one of ours of every chain, and not the same one of two that compete', () => {
  expect(['7-Eleven', 'Maverik', 'Chevron', 'Holiday Oil'].map((n) => chainOf(n)?.trade)).toEqual(['corner', 'fuel', 'fuel', 'fuel'])
  for (const [a, b, trade] of [['Lowe’s', 'The Home Depot', 'hardware'], ['Starbucks', 'Costa', 'coffee'], ['Walgreens', 'CVS', 'pharmacy'], ['McDonald’s', 'Burger King', 'burgers'], ['Tesco', 'Sainsbury’s', 'groceries'], ['Shell', 'BP', 'fuel'], ['Zara', 'H&M', 'clothes'], ['Chase', 'Wells Fargo', 'bank'], ['ファミリーマート', 'ローソン', 'corner']]) {
    expect([chainOf(a)?.trade, chainOf(b)?.trade]).toEqual([trade, trade])
    expect(chainOf(a)!.no, a).not.toBe(chainOf(b)!.no)
  }
  // a name with a chain's somewhere in it is no chain
  expect(chainOf('Little Orange', true)).toBe(null)
  expect(chainOf('The Home Depot', true)?.trade).toBe('hardware')
  expect(chainOf('Somebody and Daughters')).toBe(null)
  expect(tradeOf({ shop: 'yes', brand: 'Lowe’s' })).toBe('hardware')
  expect(tradeOf({ shop: 'yes', name: 'Somebody and Daughters' })).toBe('stuff')
  expect(tradeOf({ amenity: 'place_of_worship', name: 'Chapel on Chase' })).toBe(null)
  expect(tradeOf({ building: 'house' })).toBe(null)
})
it('knows what a shop for cars is for, by its name', () => {
  const at = (shop: string, name: string) => tradeOf({ shop, name })
  expect([at('car_repair', 'Somebody’s Garage'), at('car_repair', 'Somebody’s Tire & Lube'), at('car_repair', 'Somebody Tires'), at('car_repair', 'AutoZone'), at('car', 'Somebody'), at('car_parts', 'Somebody'), at('car_repair', 'Jiffy Lube')]).toEqual(['garage', 'oil', 'tires', 'parts', 'dealer', 'parts', 'oil'])
})
it('tells one kitchen from the next', () => {
  const at = (cuisine: string, name = 'Somebody and Daughters', amenity = 'restaurant') => tradeOf({ amenity, cuisine, name })
  expect([at('burger'), at('pizza;pasta'), at('mexican'), at('vietnamese'), at('')]).toEqual(['burgers', 'pizza', 'tacos', 'noodles', 'food'])
  expect([at('', 'Wendy’s', 'fast_food'), at('', 'Dairy Queen', 'fast_food'), tradeOf({ amenity: 'ice_cream' }), tradeOf({ amenity: 'cafe', name: 'Dunkin’' })]).toEqual(['burgers', 'ice', 'ice', 'donuts'])
  expect(tradeOf({ amenity: 'cafe', name: 'Somebody and Daughters' })).toBe('coffee')
  // a bank stays one, whatever it is called
  expect(tradeOf({ amenity: 'bank', name: 'Pizza Bank' })).toBe('bank')
  for (const t of EATS) expect(BRANDS[t]).toBeTruthy()
})
it('takes a dealer for luxury cars or for motorcycles by its name, and nothing else', () => {
  const dealer = (name: string, shop = 'car') => tradeOf({ shop, name })
  expect(['Porsche Somewhere', 'Lotus of the Valley', 'Ferrari of the Valley', 'Budget Exotics'].map((n) => dealer(n))).toEqual(['luxury', 'luxury', 'luxury', 'luxury'])
  expect([dealer('Yamaha of the Valley'), dealer('Anything', 'motorcycle'), dealer('Valley Powersports')]).toEqual(['cycles', 'cycles', 'cycles'])
  expect([dealer('Valley Autos'), dealer('Lotus Nails', 'beauty'), dealer('Triumph', 'clothes')]).toEqual(['dealer', 'beauty', 'clothes'])
})
it('has names that are nobody else’s', () => {
  for (const b of Object.values(CHAINS).flat()) expect(chainOf(b.name), b.name).toBe(null)
  for (const trade of Object.keys(OWN) as Trade[]) {
    expect(BRANDS[trade], trade).toBeTruthy()
    for (let n = 0; ; n++) {
      const { name, say } = named(trade, n)!
      if (/No\. 2$/.test(name)) break
      expect(chainOf(name), name).toBe(null)
      // there is a letter for all of it
      expect(name.toUpperCase()).toMatch(/^[A-Z0-9 .,&!?’'-]+$/)
      expect(name.length + say.length).toBeLessThan(90)
    }
  }
  for (const t of Object.keys(BRANDS)) expect(t in TRADES).toBe(true)
})

const way = (id: number, line: Point[], tags: Record<string, string>): Element => ({ type: 'way', id, tags, geometry: line.map(([lon, lat]) => ({ lat, lon })) })
const block = (x: number, z: number, w: number, d: number) => { const q = rect(x, z, w, d); return [...q, q[0]] }
const read = (...all: Element[]) => readTile(all, (p) => [p.lon, p.lat], () => true).buildings
const road = way(1, [[-400, 0], [400, 0]], { highway: 'secondary' })
it('has a name for nothing twice, in all trades together', () => {
  const seen = new Map<string, string>()
  for (const trade of Object.keys(OWN) as Trade[]) for (let n = 0; ; n++) {
    const { name } = named(trade, n)!
    if (/No\. 2$/.test(name)) break
    expect(seen.get(name), `${name} in ${trade}`).toBeUndefined()
    seen.set(name, trade)
  }
  expect(brandOf('coffee', -2)).toBe(CHAINS.coffee![1])
  expect(brandOf('coffee', 0)).toBe(BRANDS.coffee)
  expect(brandOf('school', 3)).toBeUndefined()
})
it('knows a gas station by its roof, where the map has no name for it', () => {
  const [roof, store] = read(road, way(2, block(-35, 60, 70, 40), { building: 'roof' }), way(3, block(-30, 160, 60, 50), { building: 'yes' }))
  expect(roof).toMatchObject({ kind: 'roof', trade: 'fuel' })
  expect(store).toMatchObject({ kind: 'hall', trade: 'fuel' })
})
it('leaves other roofs alone', () => {
  // one that hangs on a building, one far from any street, and a picnic shelter
  expect(read(road, way(2, block(-35, 60, 70, 40), { building: 'roof' }), way(3, block(-30, 101, 60, 50), { building: 'yes' }))[0].trade).toBeUndefined()
  expect(read(road, way(2, block(-35, 560, 70, 40), { building: 'roof' }), way(3, block(-30, 660, 60, 50), { building: 'yes' }))[0].trade).toBeUndefined()
  expect(read(road, way(2, block(-35, 60, 70, 40), { building: 'roof', amenity: 'shelter' }), way(3, block(-30, 160, 60, 50), { building: 'yes' }))[0].trade).toBeUndefined()
})
it('has the bars that are only a point on the map', () => {
  const bar = (lon: number, lat: number): Element => ({ type: 'node', id: 9, lat, lon, tags: { amenity: 'pub' } })
  const home = (kind: string) => way(3, block(0, 0, 60, 50), { building: kind })
  const trades = (...all: Element[]) => read(road, ...all).map((b) => b.trade)
  expect(trades(home('apartments'), bar(30, 25))).toEqual(['pub'])
  // at the door, on the pavement, and across the street
  expect(trades(home('yes'), bar(30, 58))).toEqual(['pub'])
  expect(trades(home('yes'), bar(30, 120))).toEqual([undefined])
  // next to a church it is not in the church, and one that has a building isn't in the next one as well
  expect(trades(home('church'), bar(30, 58))).toEqual([undefined])
  expect(trades(home('yes'), way(4, block(0, 52, 60, 50), { building: 'commercial' }), bar(30, 55))).toEqual([undefined, 'pub'])
})
