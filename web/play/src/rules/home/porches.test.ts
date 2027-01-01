import { describe, expect, it } from 'vitest'
import { readBlueprint } from './blueprint.schema'
import { within } from '../base/cells'
import { readForm } from './form'
import { form } from './forming'
import { inside, raise } from './house'
import { open } from './opening'
import { manyPorches, porched } from './porches.fixture'
import { faults } from './roofs.fixture'
import { sizeOf } from './porches'
import { exits } from './walks'

const homes = manyPorches()
const raised = (f: (typeof homes)[number]) => raise(readBlueprint(form(f).plan))

describe('what stands in front of a door', () => {
  it('is a home like any other, and nothing of it hangs in a room', () => {
    for (const f of homes.slice(0, -1)) {
      expect(faults(readForm(JSON.parse(JSON.stringify(f))))).toEqual([])
      const h = raised(f)
      for (const b of h.BLOCKS) if (b.kind === 'post' || b.kind === 'rail') expect(h.ZONES.some((z) => b.outline.some((p) => inside(z.outline, ...p)))).toBe(false)
    }
  })
  it('can be walked up to, and out of the door', () => {
    for (const f of homes.slice(0, -1)) {
      const { plan } = form(f)
      const floor = f.buildings[0].levels[0].floor
      const own = plan.house.outside.map((o) => o[1]).sort((a, b) => a - b)
      // from the grass up, no step is higher than a stair, and the last one is the door's
      expect(own[0]).toBeLessThan(0.7)
      expect(own.at(-1)).toBeCloseTo(floor - 0.05)
      for (const [i, y] of own.slice(1).entries()) expect(y - own[i]).toBeLessThan(0.7)
      // nothing stands in the way of who comes out
      for (const e of exits(plan)) for (const d of [0.5, 1.5, 2.5]) for (const s of [-1, 0, 1]) {
        const door = plan.floors.main.doors.find((o) => o[0] === e.name)
        if (!door) continue
        const mid = [e.mid[0] + e.out[0] * d - e.out[1] * s, e.mid[1] + e.out[1] * d + e.out[0] * s] as [number, number]
        expect(raised(f).BLOCKS.filter((b) => (b.kind === 'post' || b.kind === 'rail') && inside(b.outline, ...mid))).toEqual([])
      }
    }
  })
  it('only takes the wall there is, and keeps the door in it', () => {
    expect(sizeOf({ kind: 'porch' }, 3, 20, 20)).toEqual({ u0: -6, u1: 6, deep: 6 })
    expect(sizeOf({ kind: 'porch' }, 3, 3, 20)).toEqual({ u0: -3, u1: 9, deep: 6 })
    expect(sizeOf({ kind: 'porch' }, 3, 3, 4)).toEqual({ u0: -3, u1: 4, deep: 6 })
    expect(sizeOf({ kind: 'porch', shift: 30 }, 3, 20, 20)).toEqual({ u0: -1.5, u1: 10.5, deep: 6 })
  })
  it('says so when it runs into the house', () => {
    expect(form(homes.at(-1)!).problems).toEqual([{ at: 'way in', say: 'What is in front of this door runs into a wall' }])
  })
  it('stays as it is when a blueprint without its form is opened again', () => {
    const { plan } = form(porched({ kind: 'porch' }))
    const again = form(open(readBlueprint(JSON.parse(JSON.stringify(plan)))).form).plan
    for (const k of ['outside', 'posts', 'trims', 'rails'] as const) expect(again.house[k]).toEqual(plan.house[k])
  })
})

describe('boards on the walls', () => {
  it('are on the outside of it, and over none of its doors and windows', () => {
    for (const f of homes) {
      const h = raised(f)
      for (const [layer, outline, low, high, tone] of h.HOUSE.trims ?? []) {
        const [x, z] = [0, 1].map((k) => outline.reduce((s, p) => s + p[k], 0) / outline.length)
        expect(high).toBeGreaterThan(low)
        if (tone !== 'stone') for (const d of [...h.DOORWAYS, ...h.BLOCKS.filter((b) => b.kind === 'glass')]) if (d.layer === layer && d.low < high - 0.05 && d.high > low + 0.05) expect(within(d.outline, [x, z])).toBe(false)
      }
    }
  })
  it('are at every corner that sticks out, once', () => {
    const f = porched(undefined)
    f.buildings[0].trim = { corners: true }
    expect(form(f).plan.house.trims).toHaveLength(5)
  })
})
