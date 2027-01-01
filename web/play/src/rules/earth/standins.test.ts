import { expect, it } from 'vitest'
import { FRONTS } from './fronts'
import { rect } from '../home/house'
import { rough, sortedOf } from '../base/rough'
import { STANDINS, standins } from './standins'
import { storeOf } from '../things/stores'
import { isPlain, onPaper } from './styles'
import { area, type Building, type Road } from './tile'
import { TRADES } from './brands'

const size = (b: Building) => Math.abs(area(b.outline))
const house = (id: number, x: number, more: Partial<Building> = {}): Building => ({ id, kind: 'hall', levels: 5, look: 'rome', outline: rect(x, 0, 60, 50), ...more })
const street: Road = { line: [[-500, 75], [1500, 75]], width: 30, kind: 'street' }
const built = (all: Building[]) => { const near = sortedOf(all, [], [street]); return all.map((b) => rough(b, [street], near)) }

it('gives a building the same stand-in in whatever order they come, and no neighbor the same', () => {
  for (const is of ['church', 'school', 'museum', 'hospital', 'office'] as const) {
    const all = Array.from({ length: 12 }, (_, i) => house(1000 + i * 37, i * 90, { is }))
    const [a, b] = [all, [...all].reverse()].map((l) => standins(l, built(l).map((r) => r.town), size))
    expect(a.size, is).toBe(12)
    for (const h of all) expect(b.get(h.id)?.id).toBe(a.get(h.id)!.id)
    expect(new Set([...a.values()].map((o) => o.id)).size, is).toBeGreaterThan(1)
  }
})
it('has at least two of every kind, but for a tower', () => {
  for (const kind of new Set(STANDINS.flatMap((o) => o.of))) if (kind !== 'tower') expect(STANDINS.filter((o) => o.of.includes(kind)).length, kind).toBeGreaterThan(1)
  for (const t of Object.keys(FRONTS)) expect(t in TRADES, t).toBe(true)
})
it('builds a street wall to wall, with the shop at the street and a room behind it', () => {
  const all = [0, 1, 2].map((i) => house(i + 1, i * 60, { trade: 'bakery' }))
  for (const r of built(all)) {
    expect(r.town!.floors).toBe(5)
    expect(r.town!.walls.filter((w) => w.street)).toHaveLength(1)
    expect(r.shop!.z).toBeCloseTo(50)
    expect(r.shop!.w).toBeLessThanOrEqual(38)
    expect(storeOf(r)!.d).toBeGreaterThan(40)
  }
  // the one in the middle has a house right against both of its sides
  expect(built(all)[1].town!.walls.filter((w) => w.low > 9)).toHaveLength(2)
})
it('leaves a warehouse without floors', () => {
  const [r] = built([house(5, 0, { look: 'american', levels: 2, trade: 'furniture' })])
  expect(r.town).toMatchObject({ box: true, floors: 1 })
  expect(r.shop!.h).toBe(r.town!.eave)
})
it('keeps what nobody modeled on blank paper, shops as well', () => {
  expect(onPaper({ kind: 'hall', is: 'shop' }) && onPaper({ kind: 'hall', is: 'hotel' }) && onPaper({ kind: 'house' })).toBe(true)
  expect(onPaper({ kind: 'roof' })).toBe(false)
  expect(isPlain({ kind: 'hall', trade: 'bakery' })).toBe(false)
})
