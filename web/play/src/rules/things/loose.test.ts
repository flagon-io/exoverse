import { describe, expect, it } from 'vitest'
import { drift, HALF, many, POPS } from './loose'
import { type ShadeId, SHADES } from './palette'
import { STAYS, staysOf } from './puddle'

const ALL = Object.keys(SHADES) as ShadeId[]
describe('a door that isn’t ready', () => {
  it('comes of every color that isn’t a true one, and of no other', () => {
    expect(ALL.filter((of) => !many(of)).sort()).toEqual(['blue', 'red', 'true-green', 'true-purple'])
  })
  it('always pops, and its puddle goes with it', () => {
    for (const of of ALL) { const life = POPS[of]; if (!life) { expect(staysOf(of)).toBe(STAYS); continue } expect(drift(of, 0, life)).toBeNull(); expect(drift(of, 0, life - 0.05)).not.toBeNull(); expect(staysOf(of)).toBe(life) }
  })
  it('never hangs in the ground, and each does something else', () => {
    const seen = new Set<string>()
    for (const of of ALL.filter(many)) {
      for (let n = 0; n < many(of); n++) for (let t = 0; t < POPS[of]!; t += 0.05) { const p = drift(of, n, t)!; for (const v of Object.values(p)) expect(Number.isFinite(v)).toBe(true); expect(p.y - HALF * p.size, `${of} at ${t}`).toBeGreaterThan(-0.9) }
      if (!of.startsWith('fake')) seen.add(JSON.stringify([1, 2.3, 3.1].map((t) => drift(of, 0, t))))
    }
    expect(seen.size).toBe(ALL.filter((of) => many(of) && !of.startsWith('fake')).length)
  })
  it('flies off, if it is green', () => { const p = drift('green', 0, 8.9)!; expect(p.v).toBeGreaterThan(35); expect(p.y).toBeGreaterThan(25) })
})
