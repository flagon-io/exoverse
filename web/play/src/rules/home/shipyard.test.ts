import { expect, it } from 'vitest'
import { PADS } from '../space/landing'
import { readBlueprint } from './blueprint.schema'
import { inside, raise } from './house'
import { shipyard } from './shipyard'
import { HOMES, shedless, starter } from './starters'

it('never parks a ship in a wall, whatever home it is', () => {
  for (const id of Object.keys(HOMES) as (keyof typeof HOMES)[]) for (const plan of [starter(id), shedless(id)]) {
    const p = readBlueprint(plan)
    const { ZONES } = raise(p)
    const [x, z] = shipyard(p.site, ZONES)
    for (const [u, v] of PADS) for (const q of [...ZONES.map((o) => o.outline), p.site.shed]) expect(inside(q, x + u, z + v), `${id} at ${x} ${z}`).toBe(false)
    expect(shipyard(p.site, ZONES)).toEqual([x, z])
  }
})

it('keeps off the house next door as well', () => {
  const p = readBlueprint(starter('family'))
  const { ZONES } = raise(p)
  const [x, z] = shipyard(p.site, ZONES, (_, v) => v < -20)
  for (const [, v] of PADS) expect(z + v).toBeGreaterThanOrEqual(-20)
  expect(Math.hypot(x, z)).toBeLessThan(200)
})
