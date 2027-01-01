import { describe, expect, it } from 'vitest'
import { giant, type GiantKind, GIANTS } from './giants'

const all = Object.keys(GIANTS) as GiantKind[]
const walking = all.filter((k) => giant(k).feet().length)
describe('large ones', () => {
  it('come in three sizes above a person', () => {
    const high = (size: string) => all.filter((k) => GIANTS[k].size === size).map((k) => GIANTS[k].high)
    for (const h of high('big')) expect(h).toBeGreaterThan(8.9), expect(h).toBeLessThan(14.1)
    for (const h of high('huge')) expect(h).toBeGreaterThan(24.9), expect(h).toBeLessThan(50.1)
    for (const h of high('vast')) expect(h).toBeGreaterThan(99)
    expect(high('vast').length).toBeGreaterThan(0)
  })
  it.each(walking)('%s keeps a foot where it was put', (kind) => {
    const g = giant(kind)
    g.root.position.set(100, 0, 40)
    let was = (g.tick(0.02, 0, false), g.feet())
    let steps = 0
    for (let i = 0; i < 900; i++) {
      g.root.position.z -= 0.02 * 4
      g.tick(0.02, 4, false)
      const now = g.feet()
      now.forEach((f, n) => { if (f.down && was[n].down) expect(Math.hypot(f.x - was[n].x, f.z - was[n].z)).toBe(0); if (f.down && !was[n].down) steps++ })
      expect(now.filter((f) => !f.down).length).toBeLessThanOrEqual(Math.max(1, Math.floor(now.length * 0.4)))
      was = now
    }
    expect(steps).toBeGreaterThan(g.feet().length)
    // and it has come along
    for (const f of g.feet()) expect(Math.abs(f.z - g.root.position.z)).toBeLessThan(GIANTS[kind].high)
  })
  it.each(walking)('%s has legs that one walks around', (kind) => {
    const g = giant(kind)
    g.root.position.set(-30, 0, 12)
    g.root.rotation.y = 0.8
    g.tick(0.02, 0, false)
    g.root.updateMatrixWorld(true)
    for (const f of g.feet()) { const [x, z] = g.push(f.x + 0.01, f.z, 0, 0.8); expect(Math.hypot(x - f.x, z - f.z)).toBeGreaterThan(0.8) }
  })
  it.each(all.filter((k) => giant(k).under > 7))('%s lets one walk under it', (kind) => {
    const g = giant(kind)
    g.tick(0.02, 0, false)
    g.root.updateMatrixWorld(true)
    expect(g.push(0, 0, 0, 0.8)).toEqual([0, 0])
    expect(g.push(0, 0, g.under, 0.8)).not.toEqual([0, 0])
  })
  it('Lunch can be walked into, up the tongue', () => {
    const g = giant('lunch')
    g.tick(0.02, 0, false)
    g.root.updateMatrixWorld(true)
    let y = 0
    for (let z = -20.05; z < 5; z += 0.1) {
      const floor = Math.max(0, ...g.deck(0, z).filter((d) => d < y + 1.2))
      expect(Math.abs(floor - y)).toBeLessThan(1)
      y = floor
      expect(g.push(0, z, y, 0.8)).toEqual([0, z])
    }
    expect(y).toBeGreaterThan(6)
  })
  it('stays where the ground is', () => {
    const g = giant('slacks', { ground: (x) => x * 0.1 })
    g.tick(0.02, 0, false)
    for (const f of g.feet()) expect(f.y).toBeCloseTo(f.x * 0.1)
  })
})
