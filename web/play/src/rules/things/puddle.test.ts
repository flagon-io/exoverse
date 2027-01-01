import { describe, expect, it } from 'vitest'
import { type ShadeId, SHADES } from './palette'
import { type Feet, otherEnd, type Puddle, ROUND, startWading } from './puddle'

const PULL = 32
/** Somebody on flat ground who walks or stands, for so many seconds. */
function play(of: ShadeId, seconds: number, { from = [0, 0], walk = 0, pull = PULL }: { from?: [number, number]; walk?: number; pull?: number } = {}) {
  const w: Feet = { x: from[0], y: 0, z: from[1], vx: 0, vy: 0, vz: 0, grounded: true }
  const [wading, all] = [startWading(), [{ of, x: 0, y: 0, z: 0 }] as Puddle[]]
  let [top, far, steps, lens] = [0, 0, 0, 0]
  for (let t = 0; t < seconds; t += 1 / 60) {
    const grip = 1 - Math.exp(-(w.grounded ? 20 : 3) / 60)
    w.vx += -w.vx * grip
    w.vz += (-walk - w.vz) * grip
    w.x += w.vx / 60; w.z += w.vz / 60
    w.vy -= pull / 60
    w.y += w.vy / 60
    if (w.y <= 0) Object.assign(w, { y: 0, vy: 0, grounded: true }); else w.grounded = false
    if (wading.step(w, all, { yaw: 0, pull }, 1 / 60)) steps++
    top = Math.max(top, w.y); far = Math.max(far, Math.hypot(w.x, w.z)); lens = wading.lens() || lens
  }
  return { w, top, far, steps, lens, still: wading.of() }
}
describe('a puddle', () => {
  it('does nothing to anybody who isn’t in it, but for red', () => {
    for (const of of Object.keys(SHADES) as ShadeId[]) expect([of, play(of, 2, { from: [10, 0] }).far < 10.01 && play(of, 2, { from: [30, 0] }).w.x === 30]).toEqual([of, true])
    expect(play('red', 3, { from: [10, 0] }).w.x).toBeLessThan(6)
  })
  it('makes one jump as high wherever one is', () => {
    for (const pull of [32, 12, 5.3]) { const { top } = play('orange', 6, { pull }); expect(top).toBeGreaterThan(10); expect(top).toBeLessThan(13) }
  })
  it('sends whoever looks ahead there, and is over', () => {
    const { w, still } = play('blue', 3)
    expect(w.z).toBeLessThan(-34)
    expect(Math.abs(w.x)).toBeLessThan(0.1)
    expect(still).toBe(null)
  })
  it('lets one out of every single one', () => {
    for (const of of Object.keys(SHADES) as ShadeId[]) { const { far } = play(of, 25, { walk: 14 }); expect([of, far > ROUND]).toEqual([of, true]) }
  })
  it('hangs whoever is in amber where they are', () => { const { w } = play('amber', 5); expect(w.y).toBeCloseTo(8, 0) })
  it('goes around, at one distance', () => { for (const of of ['teal', 'magenta'] as const) { const { w } = play(of, 4, { from: [2, 0] }); expect(Math.hypot(w.x, w.z)).toBeGreaterThan(6) } })
  it('changes how much one sees, for a while', () => { expect(play('purple', 1).lens).toBeGreaterThan(0); expect(play('true-purple', 1).lens).toBeLessThan(0); expect(play('purple', 9).still).toBe(null) })
  it('is stepped into once, and not again with every hop', () => { for (const of of ['orange', 'lime', 'vermilion', 'yellow'] as const) expect([of, play(of, 4).steps]).toEqual([of, 1]) })
  it('has another end if there are two', () => {
    const [a, b, c]: Puddle[] = [{ of: 'true-green', x: 0, y: 0, z: 0 }, { of: 'true-green', x: 9, y: 0, z: 0 }, { of: 'green', x: 20, y: 0, z: 0 }]
    expect(otherEnd(a, [a, c])).toBe(null)
    expect(otherEnd(a, [a, b, c])).toBe(b)
  })
})
