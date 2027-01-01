import { afterEach, describe, expect, it } from 'vitest'
import { readBlueprint } from '../home/blueprint.schema'
import { raise } from '../home/house'
import { homeNamed } from '../home/homes.fixture'
import { HOME_PLAN } from '../home/plan'
import { addLot, dropLot, startWalk, walk } from '../play/walk'

const cottage = homeNamed('cottage')
afterEach(() => dropLot('c'))

describe('blueprints', () => {
  it("passes the home's own, which the scripts write, unchanged", () => expect(readBlueprint(HOME_PLAN)).toEqual(HOME_PLAN))
  it('refuses what is not one', () => {
    expect(() => readBlueprint({ ...cottage, version: 2 })).toThrow()
    expect(() => readBlueprint({ ...cottage, extra: 1 })).toThrow()
    expect(() => readBlueprint({ ...cottage, site: { ...cottage.site, house: [[0, 0], [1e9, 0], [1, 1]] } })).toThrow()
  })
  it('makes a house to walk into from the example', () => {
    const house = raise(readBlueprint(cottage), 'c.')
    expect(house.DOORS.map((d) => d.id)).toEqual(['c.door.Front door', 'c.door.Bedroom door'])
    addLot('c', house, { x: 3000, z: 3000, turn: 90 })
    const w = { ...startWalk(), x: 3000 - 44, z: 3000 + 16.6 }
    const go = (open: boolean) => { for (let i = 0; i < 300; i++) walk(w, { forward: 1, right: 0, yaw: -Math.PI / 2, run: false, jump: false }, 1 / 60, () => open) }
    go(false)
    expect(w.x).toBeLessThan(3000 - 26)
    go(true)
    expect(w.x).toBeGreaterThan(3000 - 20)
    expect(w.y).toBeCloseTo(1)
  })
})
