import { readdirSync, readFileSync } from 'node:fs'
import { expect, it } from 'vitest'
import { MODELED, topOf } from '@/rules/earth/modeled'
import type { Point } from '@/rules/home/plan'
import { inside } from '@/rules/home/house'
import { Solid } from '@/engine/paint/solid'
import { drawModeled, solidsOf } from './faced'

const dir = new URL('../../../../../content/buildings/', import.meta.url)
const all = readdirSync(dir).flatMap((d) => readdirSync(new URL(`${d}/`, dir)).map((f) => MODELED.parse(JSON.parse(readFileSync(new URL(`${d}/${f}`, dir), 'utf8')))))
const lot: Point[] = [[-60, -60], [60, -60], [60, 60], [-60, 60]]
it.each(all)('$name is drawn whole, and not too fine for a laptop', (b) => {
  const s = new Solid()
  drawModeled(s, b, lot, [[1, 0], [0, 1]])
  const { points } = s.arrays() as unknown as { points: Float32Array }
  expect(points.every(Number.isFinite)).toBe(true)
  expect(s.size).toBeGreaterThan(20)
  expect(s.size).toBeLessThan(26_000)
  let top = 0
  for (let i = 1; i < points.length; i += 3) top = Math.max(top, points[i])
  expect(top).toBeGreaterThan(topOf(b) - 1)
  expect(top).toBeLessThan(topOf(b) + 12)
})

const drawn = (rest: object) => {
  const s = new Solid()
  drawModeled(s, MODELED.parse({ id: 'w1', name: 'A test', added: { by: 'somebody', on: '2026-12-30' }, credit: [{ what: 'A photo', by: 'Somebody', license: 'CC0', at: 'https://commons.wikimedia.org/wiki/File:A.jpg' }], fronts: { x: { wall: '#ffffff' } }, masses: [{ at: [-10, -10, 10, 10], to: 12, front: 'x' }], ...rest }), lot, [[1, 0], [0, 1]])
  const p = (s.arrays() as unknown as { points: Float32Array }).points
  return Array.from({ length: p.length / 3 }, (_, i) => [p[i * 3], p[i * 3 + 1], p[i * 3 + 2]])
}
it('bends a saddle down in the middle of its way, and up at both ends', () => {
  const top = drawn({ masses: [{ round: [0, 0, 20], to: 12, front: 'x', top: { kind: 'saddle', rise: 8, way: 90 } }] }).filter((p) => p[1] > 5)
  const at = (x: number, z: number) => Math.max(...top.filter((p) => Math.hypot(p[0] - x, p[2] - z) < 4).map((p) => p[1]))
  expect(at(20, 0)).toBeGreaterThan(19)
  expect(at(-20, 0)).toBeGreaterThan(19)
  expect(at(0, 20)).toBeLessThan(13)
})
it('lets one walk through the big opening in the wall of the library, and not through the rest of it', () => {
  const b = all.find((o) => o.id === 'w33194160')!
  const met = (x: number, z: number) => solidsOf(b, lot, [[1, 0], [0, 1]]).some((o) => o.low < 7 && inside(o.outline, x, z))
  // straight across, from the plaza to the lawn behind it
  const across = [[135, 0], [140, -3], [146, -8], [150, -12], [156, -16]] as const
  expect(across.map(([x, z]) => met(x, z))).toEqual(across.map(() => false))
  expect(met(-130, 20)).toBe(true)
  expect(met(18, -113)).toBe(true)
})
it('lets one see through a screen, unless there is glass in it, and has it fall', () => {
  const wall = { kind: 'screen', path: [[-60, -40, 40], [60, -40, 20]], wide: 0, bay: 20, floor: 12, pier: 4, beam: 2, rim: 4, thick: 2, color: '#ccbbaa' }
  const [open, glazed] = [drawn({ things: [wall] }), drawn({ things: [{ ...wall, glass: '#335566' }] })]
  expect(glazed.length).toBeGreaterThan(open.length)
  const high = (x: number) => Math.max(...open.filter((p) => p[2] < -30 && Math.abs(p[0] - x) < 1).map((p) => p[1]))
  expect(high(-60)).toBeCloseTo(40)
  expect(high(60)).toBeCloseTo(20)
})
