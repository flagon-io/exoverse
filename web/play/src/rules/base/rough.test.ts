import { describe, expect, it } from 'vitest'
import type { Building, Road } from '../earth/tile'
import { inside } from '../home/house'
import type { Point } from '../home/plan'
import { aroundOf, pavedBefore, rough } from './rough'

const street = { kind: 'street', width: 30, line: [[-300, 100], [300, 100]] } as unknown as Road
const house = (id: number, x = 0) => ({ id, kind: 'house', levels: 1, outline: [[x - 28, 0], [x + 28, 0], [x + 28, 40], [x - 28, 40]] }) as unknown as Building
const all = Array.from({ length: 30 }, (_, i) => house(i * 37 + 5))
const none = () => false

describe('what is paved before a house nobody has drawn', () => {
  it('is a drive from its garage to the street, and a walk from its door', () => {
    const paved = all.map((b) => ({ b, ...pavedBefore(b, rough(b, [street]), [street], none) }))
    expect(paved.filter((p) => p.drive).length).toBeGreaterThan(20)
    for (const { drive } of paved) if (drive) {
      const far = Math.max(...drive.map((p) => p[1]))
      expect(far).toBeGreaterThan(84)
      expect(far).toBeLessThan(90)
    }
    expect(paved.filter((p) => p.walk).length).toBeGreaterThan(20)
  })
  it('never runs through the house', () => {
    for (const b of all) for (const [x, z] of pavedBefore(b, rough(b, [street]), [street], none).walk ?? []) expect(inside(b.outline, x, z)).toBe(false)
  })
  it('is left out where something else is in the way', () => {
    const wall = (_: number, z: number) => z > 60 && z < 70
    for (const b of all) expect(pavedBefore(b, rough(b, [street]), [street], wall).drive).toBeUndefined()
  })
  it('goes nowhere without a street', () => {
    const b = all[0]
    const door = { x: 0, y: 0, z: 40, turn: 0, w: 3, h: 7 }
    expect(pavedBefore(b, { door }, [], none)).toEqual({ drive: undefined })
    const { walk } = pavedBefore(b, { door }, [street], none)
    expect(walk!.at(-1)!.map(Math.round) as Point).toEqual([0, 86])
  })
})

describe('where the door is', () => {
  const garage = (x: number, z: number, r: ReturnType<typeof rough>) => Math.hypot(r.garage!.x - x, r.garage!.z - z)
  it('is beside the garage, where the house steps back', () => {
    // a garage that sticks out to the street at the right
    for (let id = 1; id < 20; id++) {
      const r = rough({ id, kind: 'house', levels: 1, outline: [[-28, 0], [28, 0], [28, 60], [6, 60], [6, 40], [-28, 40]] } as unknown as Building, [street])
      expect(garage(17, 60, r)).toBeLessThan(3)
      expect(r.door!.z).toBeCloseTo(40, 0)
      expect(r.door!.x).toBeGreaterThan(-5)
      expect(r.door!.x).toBeLessThan(6)
    }
  })
  it('is on the porch, and no car is parked in there', () => {
    const r = rough({ id: 3, kind: 'house', levels: 1, outline: [[-28, 0], [28, 0], [28, 40], [-8, 40], [-8, 47], [-20, 47], [-20, 40], [-28, 40]] } as unknown as Building, [street])
    expect([r.door!.x, r.door!.z].map(Math.round)).toEqual([-14, 47])
    expect(r.garage!.z).toBeCloseTo(40, 0)
  })
  it('is where a path of the map ends, whichever side that is', () => {
    const path = { kind: 'walk', width: 5, line: [[80, 90], [60, 12], [30, 12]] } as unknown as Road
    const r = rough(house(4), [street, path])
    expect([r.door!.x, r.door!.z].map(Math.round)).toEqual([28, 12])
  })
  it('is there as well where no street comes close', () => {
    expect(rough(house(4), [{ ...street, line: [[-300, 900], [300, 900]] } as Road]).door).toBeTruthy()
  })
  it('of a shop or an office looks at the cars, and not at the main road behind it', () => {
    const main = { kind: 'main', width: 46, line: [[-400, -60], [400, -60]] } as unknown as Road
    const lot = { kind: 'parking', outline: [[-60, 60], [60, 60], [60, 130], [-60, 130]] as Point[] }
    for (const more of [{ trade: 'food' }, { is: 'office' }]) {
      const b = { id: 9, kind: 'hall', levels: 1, outline: [[-40, 0], [40, 0], [40, 50], [-40, 50]], ...more } as unknown as Building
      const r = rough(b, [main], aroundOf([b], [lot as never]))
      expect((r.shop ?? r.door)!.z).toBeCloseTo(50, 0)
    }
  })
})
