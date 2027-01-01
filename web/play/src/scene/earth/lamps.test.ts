import { expect, it } from 'vitest'
import type { Road } from '@/rules/earth/tile'
import type { WorldTile } from '@/rules/base/answers'
import type { Point } from '@/rules/home/plan'
import { drawTile, LAMP } from './sketch'

const road = (z: number, one: 1 | -1, width = 46): Road => ({ line: [[20, z], [980, z]], width, kind: 'main', one })
const tile = (more: Partial<WorldTile>): WorldTile => ({ buildings: [], roads: [], areas: [], channels: [], trees: [], plots: [], lots: [], held: [], east: [1000, 0], south: [0, 1000], more: false, ...more }) as unknown as WorldTile
const poles = (map: WorldTile) => drawTile({ e: 0, s: 0, map, theme: 'light', yard: null, lattice: [0, 0], land: null }).solids.flatMap((o) => (o.kind === 'post' && o.high === LAMP ? [(o.outline[0][1] + o.outline[2][1]) / 2] : []))
const on = (z: number, all: Road[]) => all.some((r) => Math.abs(z - r.line[0][1]) < r.width / 2)

it('stands no lamp in the other half of a wide street', () => {
  const roads = [road(500, 1), road(545, -1)]
  const all = poles(tile({ roads }))
  expect(all.length).toBeGreaterThan(3)
  expect(all.filter((z) => on(z, roads))).toEqual([])
})
it('waits with those that could be in a street of the next tile, until that is known', () => {
  const roads = [road(975, 1)]
  const next = [road(1015, -1)]
  expect(poles(tile({ roads, more: true })).filter((z) => on(z, next))).toEqual([])
  expect(poles(tile({ roads, beside: next })).filter((z) => on(z, next))).toEqual([])
})
it('moves those of the map out of the asphalt', () => {
  const roads = [road(500, 1)]
  const map = tile({ roads, things: [{ kind: 'lamp', at: [300, 512] }, { kind: 'lamp', at: [600, 500] }] })
  const all = drawTile({ e: 0, s: 0, map, theme: 'light', yard: null, lattice: [0, 0], land: null }).solids.flatMap((o) => (o.kind === 'furniture' ? [o.outline[0][1]] : []))
  expect(all).toHaveLength(1)
  expect(on(all[0], roads)).toBe(false)
})
it('hangs their light over the street and never over somebody’s lawn', () => {
  const drawn = drawTile({ e: 0, s: 0, map: tile({ roads: [road(500, 1)] }), theme: 'light', yard: null, lattice: [0, 0], land: null })
  const lamps = drawn.solids.flatMap((o) => (o.kind === 'post' && o.high === LAMP ? [[(o.outline[0][0] + o.outline[2][0]) / 2, (o.outline[0][1] + o.outline[2][1]) / 2]] : []))
  const { points } = drawn.flat.glow
  expect(lamps.some(([, z]) => z > 500) && lamps.some(([, z]) => z < 500)).toBe(true)
  for (const [x, z] of lamps) {
    let [sum, n] = [0, 0]
    for (let i = 0; i < points.length; i += 3) if (Math.hypot(points[i] - x, points[i + 2] - z) < 30) [sum, n] = [sum + points[i + 2], n + 1]
    expect(n).toBeGreaterThan(20)
    expect(Math.abs(sum / n - 500)).toBeLessThan(Math.abs(z - 500) - 3)
  }
})
it('stands none in the driveway of a home, and moves it along the street instead', () => {
  const roads = [road(500, 1)]
  const there = (paved?: Point[][]) => drawTile({ e: 0, s: 0, map: tile({ roads, paved }), theme: 'light', yard: null, lattice: [0, 0], land: null }).solids.flatMap((o): Point[] => (o.kind === 'post' && o.high === LAMP ? [[(o.outline[0][0] + o.outline[2][0]) / 2, (o.outline[0][1] + o.outline[2][1]) / 2]] : []))
  const was = there()
  const [x, z] = was[0]
  const out = Math.sign(z - 500)
  // it ends at the lot, ten feet short of the lamp, and goes on over the sidewalk
  const now = there([[[x - 9, z + out * 10], [x + 9, z + out * 10], [x + 9, z + out * 40], [x - 9, z + out * 40]]])
  expect(now).toHaveLength(was.length)
  expect(Math.abs(now[0][0] - x)).toBeGreaterThan(11)
  expect(Math.abs(now[0][0] - x)).toBeLessThan(31)
  expect(now.slice(1)).toEqual(was.slice(1))
})
it('leaves out one of the map that stands in a driveway', () => {
  const things = [{ kind: 'lamp' as const, at: [300, 527] as Point }, { kind: 'lamp' as const, at: [600, 527] as Point }]
  const all = drawTile({ e: 0, s: 0, map: tile({ roads: [road(500, 1)], things, paved: [[[290, 530], [310, 530], [310, 560], [290, 560]]] }), theme: 'light', yard: null, lattice: [0, 0], land: null }).solids.flatMap((o) => (o.kind === 'furniture' ? [o.outline[0][0]] : []))
  expect(all).toHaveLength(1)
  expect(all[0]).toBeGreaterThan(590)
})
