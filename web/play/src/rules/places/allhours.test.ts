import { describe, expect, it } from 'vitest'
import { within } from '../base/cells'
import type { Point } from '../home/plan'
import { BOWL, bowlAt, bowlHigh, bowlOut, CITY, LOT } from './allhours'

describe('how far Allhours goes', () => {
  it('doesn’t cross itself', () => {
    const side = ([ax, az]: Point, [bx, bz]: Point, [x, z]: Point) => Math.sign((bx - ax) * (z - az) - (bz - az) * (x - ax))
    const n = CITY.length
    for (let i = 0; i < n; i++) for (let j = i + 2; j < n; j++) {
      if (i === 0 && j === n - 1) continue
      const [a, b, c, d] = [CITY[i], CITY[i + 1], CITY[j], CITY[(j + 1) % n]]
      expect(side(a, b, c) * side(a, b, d) < 0 && side(c, d, a) * side(c, d, b) < 0, `${a} to ${b} and ${c} to ${d}`).toBe(false)
    }
  })
  it('has everything in it that one has to get to', () => {
    const spots: Record<string, Point> = { arrival: [0, 14], bar: [0, -140], stage: [0, -400], booth: [0, -434], yard: [0, -490], kitchen: [-28, 70], lot: [0, 150], lobby: [140, -19], auction: [104, -96], noodles: [-300, -122], 'hotel at midnight': [-360, -122], roofs: [-330, -162], wheel: [336, -196], beach: [440, 0], pier: [660, -96], 'end of the pier': [680, -71] }
    for (const [name, p] of Object.entries(spots)) expect(within(CITY, p), name).toBe(true)
  })
  it('ends before what is only there to be seen', () => {
    for (const p of [[0, -620], [-260, -380], [0, 260], [-200, 120], [190, 0], [160, -196], [500, 20], [410, 200], [410, -400]] as Point[]) expect(within(CITY, p), `${p}`).toBe(false)
  })
  it('has rows of seats that go up behind the front of the bowl', () => {
    for (let u = 0.1; u < 3; u += 0.1) for (const out of [2, 20, 40]) expect(bowlOut(...bowlAt(u, out))).toBeCloseTo(out, 0)
    expect(bowlHigh(0, -400)).toBeNull()
    expect(bowlHigh(BOWL.x + 1, -300)).toBe(BOWL.base)
    expect(bowlHigh(BOWL.x + 44, -300)).toBe(BOWL.base + (BOWL.rows - 1) * BOWL.up)
    expect(LOT.to).toBeGreaterThan(LOT.from)
  })
})
