import { expect, it } from 'vitest'
import { funOf } from './fun'
import { inside, rect } from '../home/house'
import type { Point } from '../home/plan'
import { rough } from '../base/rough'
import type { Building, Road } from './tile'

it('puts mailboxes beside the street, and nothing on it, the same ones every time', () => {
  const buildings: Building[] = Array.from({ length: 24 }, (_, i) => ({ id: i * 3, kind: 'house', outline: rect((i % 12) * 100 + 10, i < 12 ? 45 : -85, 50, 40) }))
  const roads: Road[] = [{ line: [[0, 0], [600, 0], [1200, 0]] as Point[], width: 30, kind: 'street' }]
  const built = buildings.map((b) => rough(b, roads))
  const all = [1, 2, 3, 4, 5].map((seed) => funOf(seed, { buildings, roads }, built, () => true))
  expect(all[0]).toEqual(funOf(1, { buildings, roads }, built, () => true))
  for (const f of all) {
    expect(f.props.filter((p) => p.kind === 'mailbox').length).toBeGreaterThan(10)
    for (const p of f.props) expect(buildings.some((b) => inside(b.outline, p.x, p.z))).toBe(false)
    for (const p of f.props) expect(Math.abs(p.z)).toBeGreaterThan(14)
  }
})
