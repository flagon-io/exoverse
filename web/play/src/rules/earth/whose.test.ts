import { expect, it } from 'vitest'
import { brandOf } from './brands'
import { frameOf, tileOf, toPlan } from '../base/geo'
import { LOOKS, lookAt, REGIONS } from './regions'
import { dice } from '../base/rough'
import type { Element } from './tile'
import { SIGHT, signsOf, tradeAt } from './whose'

const SEA = { lat: 12.3456, lon: -142.7891 }
const frame = frameOf(tileOf(SEA), 0)
const place = (p: { lat: number; lon: number }) => toPlan(frame, p)
const tags = [{ amenity: 'cafe' }, { amenity: 'cafe', name: 'Starbucks' }, { shop: 'clothes' }, { shop: 'clothes', name: 'Zara' }, { amenity: 'bar' }, { amenity: 'pharmacy', name: 'CVS' }, { amenity: 'restaurant' }] as Record<string, string>[]
const roll = dice(5)
/** Five tiles by five, with more shops than any street has. */
const town: Element[] = Array.from({ length: 1500 }, (_, i) => ({ type: 'node', id: 1000 + i * 7, lat: SEA.lat + roll() * 0.027, lon: SEA.lon + roll() * 0.027, tags: tags[Math.floor(roll() * tags.length)] }))
const spot = (e: Element) => tileOf(e as { lat: number; lon: number })
/** What a tile gets to see: its own shops, and those of the tiles around it. */
const seen = ([x, y]: readonly number[]) => town.filter((e) => { const [u, v] = spot(e); return Math.max(Math.abs(u - x), Math.abs(v - y)) < 2 })

it('has nothing twice within sight', () => {
  const signs = signsOf(town, place)
  const all = town.map((e) => ({ name: brandOf(tradeAt(e)!, signs.get(e)!)!.name, at: place(e as { lat: number; lon: number }) }))
  const names = new Map<string, typeof all>()
  for (const o of all) {
    for (const p of names.get(o.name) ?? []) expect(Math.hypot(p.at[0] - o.at[0], p.at[1] - o.at[1]), o.name).toBeGreaterThan(SIGHT)
    names.set(o.name, [...(names.get(o.name) ?? []), o])
  }
  expect(names.size).toBeGreaterThan(700)
  expect(all.filter((o) => o.name === 'Moonbean').length).toBeGreaterThan(5)
})
it('says the same of a shop on every tile that knows of it, in whichever order it is read', () => {
  const whole = signsOf(town, place)
  const [x, y] = tileOf({ lat: SEA.lat + 0.0135, lon: SEA.lon + 0.0135 })
  for (const at of [[x, y], [x + 1, y], [x, y - 1]]) {
    const some = signsOf(seen(at).toReversed(), place)
    // what is on the tile itself, and in the row of houses across its edge
    const mine = town.filter((e) => spot(e).join() === at.join())
    expect(mine.length).toBeGreaterThan(20)
    for (const e of mine) expect(some.get(e)).toBe(whole.get(e))
  }
})
it('knows what a street looks like', () => {
  const at = { rome: [41.89, 12.49], paris: [48.87, 2.34], london: [51.51, -0.13], tokyo: [35.66, 139.7], newyork: [40.72, -74], american: [40.93, -74.3], dutch: [52.37, 4.89], central: [52.52, 13.4], south: [41.39, 2.17], '': [SEA.lat, SEA.lon] } as Record<string, [number, number]>
  for (const [look, spot] of Object.entries(at)) expect(lookAt(...spot)).toBe(look)
  expect(new Set(REGIONS.map(([look]) => look))).toEqual(new Set(LOOKS))
  expect(lookAt(41.9, 12.5) && ['trattoria', 'pizza', 'seafood']).toContain(tradeAt({ type: 'node', id: 4, lat: 41.9, lon: 12.5, tags: { amenity: 'restaurant', name: 'Nobody’s' } }))
})
it('makes some car dealers the expensive kind, and no chain', () => {
  const all = Array.from({ length: 1000 }, (_, i) => ({ type: 'node' as const, id: 77 + i * 13, ...SEA, tags: { shop: 'car' } }))
  const many = all.filter((e) => tradeAt(e) === 'luxury').length
  expect(many).toBeGreaterThan(220)
  expect(many).toBeLessThan(380)
  expect(all.some((e) => tradeAt({ ...e, tags: { shop: 'car', brand: 'Toyota' } }) === 'luxury')).toBe(false)
})
