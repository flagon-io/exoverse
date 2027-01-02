import { describe, expect, it } from 'vitest'
import { frameOf, tileOf, toEarth, toPlan } from '../base/geo'
import { aroundOf, rough } from '../base/rough'
import type { Point } from '../home/plan'
import { area, type Element, readTile } from './tile'

// a spot at sea, and another one where nobody builds strip malls
const SEA = { lat: 12.3456, lon: -142.7891 }
const row = (w: number, d: number, shops: [u: number, tags: Record<string, string>][], tags: Record<string, string> = {}, spot = SEA) => {
  const frame = frameOf(tileOf(spot), 0)
  const g = (q: Point[]) => q.map((p) => toEarth(frame, p))
  const all: Element[] = [
    { type: 'way', id: 77, tags: { building: 'retail', ...tags }, geometry: g([[500, 500], [500 + w, 500], [500 + w, 500 + d], [500, 500 + d], [500, 500]]) },
    { type: 'way', id: 78, tags: { highway: 'primary', name: 'Elm Street' }, geometry: g([[0, 800], [2000, 800]]) },
    { type: 'way', id: 79, tags: { amenity: 'parking' }, geometry: g([[480, 590], [520 + w, 590], [520 + w, 720], [480, 720], [480, 590]]) },
    ...shops.map(([u, tags], i): Element => ({ type: 'node', id: 100 + i, tags, ...g([[500 + u, 520]])[0] })),
  ]
  return readTile(all, (p) => toPlan(frame, p), () => true)
}
const wide = (q: Point[]) => Math.max(...q.map((p) => p[0])) - Math.min(...q.map((p) => p[0]))
const CAFE = { amenity: 'cafe' }

describe('a strip mall', () => {
  it('has shops of a believable width, without a hole between them', () => {
    const { buildings } = row(330, 60, [[20, CAFE], [150, { shop: 'hairdresser' }], [310, { shop: 'bakery' }]])
    expect(buildings.length).toBeGreaterThan(5)
    expect(buildings.length).toBeLessThan(9)
    for (const b of buildings) { expect(wide(b.outline)).toBeGreaterThan(17); expect(wide(b.outline)).toBeLessThan(69) }
    expect(buildings.reduce((sum, b) => sum + Math.abs(area(b.outline)), 0)).toBeCloseTo(330 * 60, -3)
    expect(new Set(buildings.map((b) => b.id)).size).toBe(buildings.length)
  })
  it('leaves room for a supermarket', () => {
    const { buildings } = row(330, 90, [[70, { shop: 'supermarket' }], [300, CAFE]])
    expect(wide(buildings.find((b) => b.trade === 'groceries')!.outline)).toBeGreaterThan(130)
  })
  it('looks one way, which is to those who park there', () => {
    const map = row(330, 60, [[20, CAFE], [150, { shop: 'hairdresser' }], [310, { shop: 'bakery' }]])
    for (const b of map.buildings) expect(rough(b, map.roads, aroundOf(map.buildings, map.areas)).shop!.z).toBeCloseTo(560, 0)
  })
  it('is there around a single shop as well, if it is long and shallow', () => {
    expect(row(200, 50, [[40, CAFE]]).buildings.length).toBeGreaterThan(2)
    expect(row(60, 50, [[40, CAFE]]).buildings.length).toBe(1)
    expect(row(200, 140, [[40, CAFE]]).buildings.length).toBe(1)
    expect(row(200, 90, [[100, { shop: 'supermarket' }]]).buildings.length).toBe(1)
  })
  it('is no tower, no school, and nothing in Paris', () => {
    expect(row(200, 50, [[40, CAFE]], { 'building:levels': '2' }).buildings.length).toBe(1)
    expect(row(200, 50, [[40, CAFE]], { building: 'apartments' }).buildings.length).toBe(1)
    expect(row(200, 50, [[40, CAFE]], {}, { lat: 48.86, lon: 2.35 }).buildings.length).toBe(1)
  })
})
it('is a shop on the ground floor of a tower, and not the tower', () => {
  // the map has towers of 350 feet with one floor in them
  const { buildings } = row(120, 90, [[60, { shop: 'gift' }]], { building: 'office', height: '107', 'building:levels': '1' })
  const b = buildings[0]
  const r = rough(b, [], aroundOf(buildings, []))
  expect(b.trade).toBe('souvenirs')
  expect(r.town!.floors).toBeGreaterThan(20)
  expect(r.shop!.h).toBeLessThan(15)
  expect(r.shop!.w).toBeLessThan(50)
})
