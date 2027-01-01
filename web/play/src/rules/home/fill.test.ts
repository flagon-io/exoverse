import { describe, expect, it } from 'vitest'
import { homeNamed as file } from './homes.fixture'
import { compile, STARTERS } from './craft'
import { fill, outfit } from './fill'
import { inside, raise } from './house'
import { CATALOGUE, original, rulesOf } from './layout'
import { lacks, TOPS } from './needs'
import type { Plan } from './plan'
import { countPriced } from './priced'

const strip = (plan: Plan, keep: (kind: string) => boolean): Plan => ({ ...plan, floors: Object.fromEntries(Object.entries(plan.floors).map(([k, f]) => [k, { ...f, things: f.things.filter(([kind]) => keep(kind)), devices: [] }])) as unknown as Plan['floors'] })
const HOMES = ['cottage', 'starters/family', 'starters/narrow', 'starters/bungalow', 'starters/town']

describe.each(HOMES)('adding what is missing in %s', (name) => {
  it.each([['an empty shell', () => false], ['a home without the kitchen and the laundry', (k: string) => !['fridge', 'range', 'sink', 'dishwasher', 'washer', 'dryer', 'tub', 'vanity', 'pantry'].includes(k)], ['a home without tables, beds and screens', (k: string) => ![...TOPS, 'bed', 'sofa', 'monitor', 'garden'].includes(k)]])('%s', (_, keep) => {
    const plan = strip(file(name), keep)
    const house = raise(plan)
    const items = original(plan)
    const { added, left } = fill(house, items)
    expect(left.map((l) => l.what)).toEqual([])
    // as few as do it
    expect(added.length).toBeLessThan(18)
    const rules = rulesOf(house)
    const all = [...items, ...added]
    expect(added.map((i) => [i.kind, rules.problem(i, all)]).filter(([, p]) => p)).toEqual([])
    for (const i of added) {
      expect(!!house.zone(i.layer, i.x, i.z), i.kind).toBe(i.kind !== 'garden')
      if (i.kind === 'garden' && house.SITE.lot) expect(inside(house.SITE.lot, i.x, i.z)).toBe(true)
    }
    const screen = added.find((i) => i.kind === 'monitor')
    if (screen) expect(all.some((o) => TOPS.includes(o.kind) && Math.abs(o.y + o.h - screen.y) < 0.02 && Math.hypot(o.x - screen.x, o.z - screen.z) < 2.5)).toBe(true)
  })
})
it('leaves a home alone that has everything', () => {
  const plan = file('starters/family')
  const garden = { kind: 'garden', key: 'new.g', layer: 'main' as const, x: 60, y: 0, z: 60, turn: 0, w: 4, d: 4, h: 1 }
  expect(fill(raise(plan), [...original(plan), garden]).added).toEqual([])
  expect(CATALOGUE.some((m) => m.name === 'Desk')).toBe(true)
})

it.each([['cabin', compile(STARTERS.cabin.make())], ['two floors', compile(STARTERS.family.make())], ['an empty shell', strip(file('starters/family'), () => false)]] as [string, Plan][])('furnishes %s with a kitchen, a living room, a bedroom, a bath and the laundry', (_, plan) => {
  const house = raise(plan)
  const items = original(plan)
  const added = outfit(house, items)
  const all = [...items, ...added]
  expect(lacks(plan, all).map((l) => l.what)).toEqual([])
  for (const kind of ['fridge', 'range', 'sink', 'table', 'television', 'sofa', 'bed', 'monitor', 'washer', 'dryer', 'smartclock', 'router']) expect(all.map((i) => i.kind)).toContain(kind)
  expect(countPriced(added)).toEqual({})
  const rules = rulesOf(house)
  expect(added.map((i) => [i.kind, rules.problem(i, all)]).filter(([, p]) => p)).toEqual([])
})
