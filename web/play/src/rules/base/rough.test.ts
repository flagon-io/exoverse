import { describe, expect, it } from 'vitest'
import type { Building, Road } from '../earth/tile'
import { inside } from '../home/house'
import type { Point } from '../home/plan'
import { pavedBefore, rough } from './rough'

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
