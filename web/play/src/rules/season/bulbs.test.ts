import { describe, expect, it } from 'vitest'
import { readBlueprint } from '../home/blueprint.schema'
import { inside, raise } from '../home/house'
import { HOMES, starter } from '../home/starters'
import { bulbsOf } from './bulbs'

describe('the lights along a roof', () => {
  it.each(Object.keys(HOMES) as (keyof typeof HOMES)[])('hang outside of the starter %s, and none comes through a ceiling', (id) => {
    const { ROOFS, ZONES, BLOCKS, HOUSE } = raise(readBlueprint(starter(id)))
    const bulbs = bulbsOf(ROOFS, BLOCKS, (HOUSE.gutters ?? []).map(([, a, b]) => ({ a, b, out: 0.46 })))
    expect(bulbs.length).toBeGreaterThan(20)
    // and none sits in the roof it hangs on, in another one or in a wall
    expect(bulbs.filter(([x, y, z]) => ROOFS.some((r) => inside(r.outline, x, z) && Math.abs(r.height(x, z) - 0.18 - y) < 0.4) || BLOCKS.some((b) => b.low < y && b.high > y && inside(b.outline, x, z)))).toEqual([])
    // well inside of a room, and not only over the wall around it
    expect(bulbs.filter(([x, y, z]) => ZONES.some((q) => y > q.y && y < q.ceiling + 2 && [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]].every(([a, b]) => inside(q.outline, x + a, z + b))))).toEqual([])
  })
})
