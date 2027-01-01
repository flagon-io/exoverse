import { describe, expect, it } from 'vitest'
import { NEW } from '../story/story'
import { blend, DEEP, type Drop, DROPS, HIGH, KEPT, LASTS, mixes, pose, type ShadeId, SHADES, TOYS, WIDE } from './palette'

const ALL = Array.from({ length: 64 }, (_, n) => DROPS.filter((_, i) => n & (1 << i)))
describe('the wheel of colors', () => {
  it('mixes the way paint does', () => {
    const say = (...of: Drop[]) => blend(of)
    expect(say('red', 'blue')).toBe('purple')
    expect(say('red', 'yellow')).toBe('orange')
    expect(say('yellow', 'blue')).toBe('green')
    // and some of the old in it
    expect(say('red', 'purple', 'blue')).toBe('true-purple')
    expect(say('red', 'orange', 'yellow')).toBe('orange')
    expect(say('yellow', 'green', 'blue')).toBe('true-green')
    // nobody can mix the first three, whatever they try
    expect(say('green', 'purple')).toBe('fake-blue')
    expect(say('green', 'blue', 'purple')).toBe('fake-blue')
    expect(say('orange', 'yellow', 'green')).toBe('fake-yellow')
    expect(ALL.filter((of) => ['red', 'yellow', 'blue'].includes(blend(of)!)).map((of) => of.length)).toEqual([1, 1, 1])
    expect(say('purple', 'red')).toBe('magenta')
    expect(say('red', 'yellow', 'blue')).toBe('mud')
    expect(say('red', 'green')).toBe('mud')
    expect(say(...DROPS)).toBe('gold')
    expect(say()).toBeNull()
  })
  it('gives every color by itself something to do, and no two of them the same', () => {
    for (const d of DROPS) expect(blend([d])).toBe(d)
    expect(new Set(Object.values(SHADES).map((s) => s.does)).size).toBe(Object.keys(SHADES).length)
  })
  it('never makes mud of two colors that aren’t opposites, and makes everything there is', () => {
    expect(ALL.filter((of) => of.length === 2 && blend(of) === 'mud')).toHaveLength(3)
    expect(new Set(ALL.map(blend).filter(Boolean))).toEqual(new Set([...KEPT, 'gold']))
  })
  it('is only nearly green before there is something alive in it', () => {
    expect(mixes(NEW, ['blue', 'yellow'])).toBe('nearly')
    expect(mixes({ ...NEW, done: ['awake'] }, ['blue', 'yellow'])).toBe('green')
    expect(mixes({ ...NEW, done: ['awake'] }, ['blue', 'green', 'yellow'])).toBe('true-green')
  })
  it('keeps what it is spilled on in the room, and puts it back', () => {
    for (const id of Object.keys(SHADES) as ShadeId[]) for (const i of TOYS.keys()) {
      expect(pose(id, i, LASTS)).toEqual(pose(null, i, 0))
      for (let t = 0; t < LASTS; t += 0.05) {
        const p = pose(id, i, t)
        for (const v of Object.values(p)) expect(Number.isFinite(v)).toBe(true)
        expect(Math.abs(p.x), id).toBeLessThan(WIDE)
        expect(Math.abs(p.z), id).toBeLessThan(DEEP)
        expect(p.y, id).toBeGreaterThanOrEqual(0)
        expect(p.y, id).toBeLessThanOrEqual(HIGH)
      }
    }
  })
})
