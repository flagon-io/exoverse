import { describe, expect, it } from 'vitest'
import { inside } from '../home/house'
import { mown, original } from '../home/layout'
import { HOMES, starter } from '../home/starters'

describe('where no grass grows', () => {
  it('covers the front path of every starter home that has one, up to its edging', () => {
    for (const id of Object.keys(HOMES) as (keyof typeof HOMES)[]) for (const path of original(starter(id)).filter((i) => i.kind === 'path')) {
      const off = mown([path])
      for (const u of [-0.5, 0, 0.5]) for (const v of [-0.49, 0, 0.49]) expect(off.some((q) => inside(q, path.x + u * path.w, path.z + v * path.d))).toBe(true)
      expect(off.some((q) => inside(q, path.x + path.w / 2 + 1, path.z))).toBe(false)
    }
  })
  it('leaves the lawn under what only stands on it, and what is up on a deck', () => {
    const at = { layer: 'main' as const, key: 'a', x: 0, z: 0, turn: 0, w: 4, d: 4, h: 1 }
    expect(mown([{ ...at, kind: 'deckchair', y: 0 }])).toEqual([])
    expect(mown([{ ...at, kind: 'garden', y: 1 }])).toEqual([])
    expect(mown([{ ...at, kind: 'garden', y: 0 }])).toHaveLength(1)
  })
})
