import { describe,expect,it } from 'vitest'
import { besideOf,hangBeside } from './cabinets'
import { parts } from './furniture'
import { type Item } from './layout'

const one = (key: string, kind: string, x: number, z: number, w: number, d: number, more: Partial<Item> = {}): Item => ({ key, kind, layer: 'main', x, z, y: 4.5, turn: 0, w, d, h: 2.4, ...more })
const corner = one('c', 'uppercorner', 1.05, 1.05, 2.1, 2.1, { h: 3.1 })

describe('cabinets on a wall', () => {
  it('know what hangs beside them, around a corner too', () => {
    const [back, left] = [one('b', 'uppers', 3.1, 0.525, 2, 1.05), one('l', 'uppers', 0.525, 3.1, 2, 1.05, { turn: 270 })]
    const all = [corner, back, left]
    expect(besideOf(corner, all)).toEqual([{ top: expect.closeTo(2.4), bend: 45, deep: 1.05 }, { top: expect.closeTo(2.4), bend: 45, deep: 1.05 }])
    expect(besideOf(back, all)).toEqual([{ top: expect.closeTo(3.1), bend: 45, deep: 1.05 }, null])
    expect(besideOf(left, all)?.[1]?.top).toBeCloseTo(3.1)
  })
  it('fall into place at the closest free side, turned the right way', () => {
    const at = hangBeside(one('n', 'uppers', 3.4, 0.8, 2, 1.05), [corner])
    expect([at.x, at.z, at.turn]).toEqual([expect.closeTo(3.1), expect.closeTo(0.525), 0])
    const down = hangBeside(one('n', 'uppers', 0.7, 3.4, 2, 1.05), [corner])
    expect([down.x, down.z, down.turn]).toEqual([expect.closeTo(0.525), expect.closeTo(3.1), 270])
    const far = one('n', 'uppers', 9, 9, 2, 1.05)
    expect(hangBeside(far, [corner])).toBe(far)
    // that side has one already
    const next = hangBeside(one('n', 'uppers', 3.3, 0.7, 2, 1.05), [corner, one('b', 'uppers', 3.1, 0.525, 2, 1.05)])
    expect(Math.hypot(next.x - 3.1, next.z - 0.525)).toBeGreaterThan(0.1)
  })
  it('end their molding flush where a higher one stands', () => {
    const wide = (b?: Parameters<typeof parts>[5]) => Math.max(...parts('uppers', 2, 2.4, 1.05, 0, b).flatMap((p) => p.faces?.flat() ?? []).map(([x]) => x))
    expect(wide()).toBeGreaterThan(1.2)
    expect(wide([null, { top: 3.1, bend: 45, deep: 1.05 }])).toBeCloseTo(1)
  })
})
