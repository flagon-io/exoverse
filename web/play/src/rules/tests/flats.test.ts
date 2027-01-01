import { expect, it } from 'vitest'
import { type Element, readTile } from '../earth/tile'

// both spots are at sea; internal/land has the same test
it.each([
  [45, -53, 'apartments', 100, 'hairdresser', 0, undefined],
  [45, -53, 'apartments', 100, 'bakery', 0, 'bakery'],
  [41.5, 11, 'apartments', 100, 'hairdresser', 0, 'salon'],
  [41.5, 11, 'residential', 40, 'bakery', 0, undefined],
  [41.5, 11, 'residential', 100, 'bakery', 0, 'bakery'],
  [41.5, 11, 'school', 100, 'bakery', 0, undefined],
  [41.5, 11, 'yes', 100, 'bakery', 20, 'bakery'],
  [41.5, 11, 'yes', 100, 'bakery', 45, undefined],
] as const)('at %d, %d: %s of %d feet with a %s %d feet off is %s', (lat, lon, building, s, shop, off, want) => {
  const wide = 364_000 * Math.cos((lat * Math.PI) / 180)
  const earth = (x: number, z: number) => ({ lat: lat - z / 364_000, lon: lon + x / wide })
  const all = [
    { type: 'way', id: 1, tags: { building }, geometry: [earth(0, 0), earth(s, 0), earth(s, s), earth(0, s), earth(0, 0)] },
    { type: 'node', id: 2, tags: { shop }, ...earth(s / 2, s * 0.9 + off + s * 0.1 * Math.min(1, off)) },
  ] as Element[]
  const { buildings } = readTile(all, (p) => [(p.lon - lon) * wide, (lat - p.lat) * 364_000], () => true)
  expect(buildings).toHaveLength(1)
  expect(buildings[0].trade).toBe(want)
})
