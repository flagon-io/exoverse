import { expect, it } from 'vitest'
import { HALL, KEPT, ROOM } from './galleria'
import { shopNumber, STOCK, stockAt } from '../things/stock'
import { blocks, placesOf, waysIn, wayTo } from '../people/waiter'

it('has nine shops, no two of them alike, and each with something to sell on any day', () => {
  expect(KEPT).toHaveLength(9)
  for (const all of [KEPT.map((k) => k.trade), KEPT.map((k) => k.brand.name), KEPT.map((k) => shopNumber(k.id))]) expect(new Set<unknown>(all).size).toBe(9)
  for (const { trade, id } of KEPT) { expect(STOCK[trade]).toBeDefined(); for (let day = 0; day < 9; day++) expect(stockAt(trade, shopNumber(id), day).length).toBeGreaterThan(2) }
})
it.each(KEPT.map((k) => [k.brand.name, k] as const))('%s has everything within its walls and nothing in anything else', (_, { all }) => {
  expect(all[0].kind).toBe('till')
  const boxes = blocks(all)
  for (const [a, b, c, d] of boxes) {
    expect(a).toBeGreaterThanOrEqual(-ROOM.wide / 2 - 0.01)
    expect(c).toBeLessThanOrEqual(ROOM.wide / 2 + 0.01)
    expect(b).toBeGreaterThanOrEqual(-HALL.d - 0.01)
    expect(d).toBeLessThan(-ROOM.door)
  }
  boxes.forEach((p, i) => boxes.slice(i + 1).forEach((q) => expect(p[0] < q[2] - 0.01 && q[0] < p[2] - 0.01 && p[1] < q[3] - 0.01 && q[1] < p[3] - 0.01).toBe(false)))
})
it('lets one walk up to every counter, and brings it to every chair', () => {
  let chairs = 0
  for (const { all } of KEPT) {
    const [ways, till] = [waysIn(HALL, blocks(all)), all[0]]
    expect(ways([0, -1.4], [till.x, till.z + 2.2])).not.toBeNull()
    for (const p of placesOf(all.filter((f) => f.kind === 'table'))) { chairs++; expect(wayTo(ways, [till.x, till.z - 2.4], p)).not.toBeNull() }
  }
  expect(chairs).toBeGreaterThanOrEqual(12)
})
