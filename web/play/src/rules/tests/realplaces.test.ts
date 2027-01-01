/** Small pieces of the real map, from places everybody may go. What has to come out of each is in places.want.json, and the server in Go is held to the same. */
import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import type { Point } from '../home/plan'
import { type Element, type MapTile, readTile } from '../earth/tile'

const HERE = join(import.meta.dirname, '../../../../../internal/land/testdata')
const want = JSON.parse(readFileSync(join(HERE, 'places.want.json'), 'utf8')) as Record<string, { says: string; counts: Record<string, number> }>
function tally(m: MapTile) {
  const n: Record<string, number> = {}
  const count = (k: string, by = 1) => { if (by) n[k] = (n[k] ?? 0) + by }
  for (const b of m.buildings) {
    count('building')
    count(b.is ?? 'unknown')
    if (b.holes?.length) count('courtyard')
    if (b.parts?.length) count('in parts')
  }
  for (const b of m.barriers ?? []) count(`~${b.kind}`)
  for (const a of m.areas) count(`ground ${a.kind}`)
  for (const r of m.roads) count(`way ${r.kind}`)
  for (const t of m.things ?? []) count(t.kind)
  count('gate', m.gates?.length ?? 0)
  count('tree', m.trees.length)
  count('rails', m.rails?.length ?? 0)
  return n
}
describe('what the map says about real places', () => {
  for (const file of readdirSync(join(HERE, 'places'))) {
    const name = file.replace('.json', '')
    it(`${name}: ${want[name].says}`, () => {
      const { at, within: r, elements } = JSON.parse(readFileSync(join(HERE, 'places', file), 'utf8')) as { at: { lat: number; lon: number }; within: number; elements: Element[] }
      const place = (p: { lat: number; lon: number }): Point => [(p.lon - at.lon) * 364000 * Math.cos((at.lat * Math.PI) / 180), (at.lat - p.lat) * 364000]
      // cut up, a park is as many pieces as whoever cuts likes: that it is there is what counts
      const got = tally(readTile(elements, place, ([x, z]) => Math.abs(x) < r && Math.abs(z) < r, [[-r, -r], [r, -r], [r, r], [-r, r]]))
      expect(Object.keys(got).sort()).toEqual(Object.keys(want[name].counts).sort())
      for (const [k, n] of Object.entries(want[name].counts)) if (!k.startsWith('ground ')) expect(got[k], k).toBe(n)
    })
  }
})
