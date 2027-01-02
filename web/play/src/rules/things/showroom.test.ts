import { expect, it } from 'vitest'
import { shallow } from './showroom'
import { furnish, type Store } from './stores'
import { RIDES, soldAt } from './vehicles'

const room = (w: number, d: number, u = 0): Store => ({ x: 0, z: 0, turn: 0, w, d, high: 13, top: 15, door: { u, w: 6, h: 9 }, rest: [] })
it.each(['luxury', 'cycles'] as const)('has what it sells on stands, in a room that has the space, for %s', (trade) => {
  for (const [w, d] of [[46, 50], [60, 40], [90, 110], [34, 70]]) for (let seed = 0; seed < 12; seed++) {
    const all = furnish(room(w, d, seed % 3 ? 3 : -3), trade, seed)
    const stands = all.filter((f) => f.kind === 'stand')
    expect(all[0].kind).toBe('till')
    expect(new Set(stands.map((f) => f.ride)).size, `${w} by ${d}`).toBe(soldAt(trade).length)
    for (const [i, f] of all.entries()) {
      expect(Math.abs(f.x) + f.w / 2).toBeLessThan(w / 2)
      expect(f.z - f.d / 2).toBeGreaterThan(-d)
      for (const o of all.slice(i + 1)) expect(Math.abs(f.x - o.x) >= (f.w + o.w) / 2 + 1.9 || Math.abs(f.z - o.z) >= (f.d + o.d) / 2 + 1.9, `${f.kind} ${o.kind}`).toBe(true)
    }
  }
})
it('only sells what there is, and is a shop even where nothing fits', () => {
  for (const t of ['luxury', 'cycles']) for (const r of soldAt(t)) expect(RIDES[r].price).toBeGreaterThan(0)
  expect(soldAt('luxury').length).toBeGreaterThan(1)
  expect(furnish(room(14, 14), 'luxury', 1)).toHaveLength(1)
})
it('ends where the workshop begins, and that is still a building', () => {
  const s = shallow(room(50, 110))
  expect(s.d).toBeLessThan(50)
  expect(s.rest).toHaveLength(1)
  expect(Math.min(...s.rest[0].outline.map((p) => p[1]))).toBe(-110)
  expect(shallow(room(50, 40)).rest).toHaveLength(0)
})
