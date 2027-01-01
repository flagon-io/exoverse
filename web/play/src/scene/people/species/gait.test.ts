import * as T from 'three'
import { describe, expect, it } from 'vitest'
import { PEOPLES } from '@/rules/people/peoples'
import { type Shape, stranger } from '@/scene/people/aliens'
import { gait, type Walker } from './gait'

const walkers = (root: T.Object3D) => { let all: Walker[] = []; root.traverse((o) => { if (o.userData.of) all = o.userData.of.walkers }); return all }
/** Whatever of a leg touches the ground, in the measures of its foot or of the leg itself. */
const soles = (l: Walker['limbs'][number]) => {
  const on = l.foot ?? l.hip
  const all: T.Vector3[] = []
  on.traverse((m) => { if (!(m instanceof T.Mesh) || m.parent !== on) return; const p = m.geometry.getAttribute('position'); for (let i = 0; i < p.count; i++) all.push(new T.Vector3().fromBufferAttribute(p, i)) })
  const low = Math.min(...all.map((p) => p.y))
  const under = all.filter((p) => p.y < low + 0.02)
  return { on, middle: under.reduce((a, p) => a.add(p), new T.Vector3()).divideScalar(under.length), under }
}
const DT = 1 / 60
type Walk = { slid: number; sunk: number; stood: number; uneven: number; long: number }
/** Walks on for a few steps, and says how badly: everything to how long the legs are. */
function walk(shape: Shape, speed: number): Walk | null {
  const a = stranger(11, { species: shape, kind: PEOPLES.find((p) => p.id === shape)!.kinds[0].id })
  const on = (many: number, each?: () => void) => { for (let i = 0; i < many; i++) { a.root.position.z -= speed * DT; a.tick(DT, speed, false); a.root.updateMatrixWorld(true); each?.() } }
  a.tick(0, 0, false)
  const all = walkers(a.root)
  if (!all.length) { a.dispose(); return null }
  const limbs = all.flatMap((w) => w.limbs)
  const long = (all[0].long * a.high) / 6
  const feet = limbs.map(soles)
  on(150)
  const out: Walk = { slid: 0, sunk: 0, stood: 0, uneven: 0, long }
  const from: (T.Vector3 | null)[] = limbs.map(() => null)
  const path: number[][] = limbs.map(() => [])
  const p = new T.Vector3()
  let stood = 0
  const many = Math.round((gait(speed, long).period * 3) / DT) + 60
  on(many, () => limbs.forEach((l, i) => {
    path[i].push(l.now.f - l.home.f)
    for (const q of feet[i].under) out.sunk = Math.max(out.sunk, -feet[i].on.localToWorld(p.copy(q)).y / long)
    if (l.swings) { from[i] = null; return }
    stood++
    if (l.foot && l.pitch !== 0) return
    feet[i].on.localToWorld(p.copy(feet[i].middle))
    const f = (from[i] ??= p.clone())
    out.slid = Math.max(out.slid, Math.hypot(p.x - f.x, p.z - f.z) / long)
  }))
  out.stood = stood / many / limbs.length
  // the reach to the front and to the back is the same for the left and the right
  if (limbs.length === 2) out.uneven = Math.max(Math.abs(Math.max(...path[0]) - Math.max(...path[1])), Math.abs(Math.min(...path[0]) - Math.min(...path[1]))) / all[0].long
  a.dispose()
  return out
}

describe('a step', () => {
  it('is longer when faster, and slower when larger', () => {
    expect(gait(6, 3).cycle).toBeGreaterThan(gait(3, 3).cycle)
    expect(gait(4, 6).period).toBeGreaterThan(gait(4, 2).period)
    for (const long of [0.4, 1, 3, 6]) for (const speed of [1, 3, 8]) { const g = gait(speed, long); expect(g.tread / g.duty / g.period).toBeCloseTo(speed, 3); expect(g.duty).toBeGreaterThan(0.5); expect(g.tread).toBeLessThan(long * 1.01) }
  })
})
describe('whoever walks', () => {
  for (const { id } of PEOPLES) it(`${id} keeps its feet where they are put`, () => {
    for (const speed of [1.5, 3.5, 6.5]) {
      const w = walk(id as Shape, speed)
      if (!w) return
      if (process.env.SAY) console.log(id, speed, JSON.stringify(w, (_, n) => (typeof n === 'number' ? +n.toFixed(3) : n)))
      expect(w.slid, `slides at ${speed}`).toBeLessThan(0.04)
      expect(w.sunk, `sinks at ${speed}`).toBeLessThan(0.05)
      expect(w.stood).toBeGreaterThan(0.48); expect(w.stood).toBeLessThan(0.7)
      expect(w.uneven, `limps at ${speed}`).toBeLessThan(0.02 + (speed * DT) / w.long)
    }
  })
  it('stops with both feet on the ground', () => {
    const a = stranger(3, { species: 'elf' })
    for (let i = 0; i < 100; i++) a.tick(DT, 4, false)
    for (let i = 0; i < 240; i++) a.tick(DT, 0, false)
    for (const w of walkers(a.root)) { expect(w.restless).toBe(false); for (const l of w.limbs) expect(l.swings).toBe(false) }
    a.dispose()
  })
})
