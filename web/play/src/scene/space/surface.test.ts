import { expect, it } from 'vitest'
import { BODIES, SITES } from '@/rules/space/planets'
import { cellOf, holeOf, landOf, lookOf, LOOKS, onCoarser, reachOf, RING_COUNT, seatOf } from './surface'

it('has a ground for everything one can land on', () => {
  for (const b of BODIES) if (b.gravity && b.id !== 'earth') expect(LOOKS[b.id], b.id).toBeDefined()
  for (const s of SITES) expect(lookOf(s.on), s.id).toBeDefined()
})
it('keeps the ground of a town nearly level', () => {
  for (const s of SITES.filter((s) => s.town)) {
    const { height } = landOf(s.on, 77, 240)
    for (let x = -120; x <= 120; x += 30) for (let z = -200; z <= 20; z += 30) expect(Math.abs(height(x, z)), `${s.id} ${x} ${z}`).toBeLessThan(6)
  }
})
it('never has a gap between one ring of ground and the next, wherever somebody walks', () => {
  const at = Array.from({ length: RING_COUNT }, (): [number, number] => [Infinity, Infinity])
  let [x, z] = [3, -7]
  for (let i = 0; i < 20_000; i++) {
    x += Math.sin(i / 300) * 9 + Math.sin(i / 7)
    z += Math.cos(i / 410) * 11
    for (let r = 0; r < RING_COUNT; r++) at[r] = seatOf(r, x, z, at[r])
    for (let r = 1; r < RING_COUNT; r++) for (const k of [0, 1]) if (Math.abs(at[r][k] - at[r - 1][k]) + holeOf(r) * cellOf(r) > reachOf(r - 1)) expect.fail(`a gap at ${x}, ${z} in ring ${r}`)
  }
})
it('lays a finer ring flat on the triangles of the coarser one', () => {
  const corner = (a: number, b: number) => [Math.sin(a * 3 + b * 7) * 10]
  const at = (u: number, v: number) => onCoarser(u, v, corner)[0]
  for (let a = -2; a <= 2; a++) for (let b = -2; b <= 2; b++) {
    expect(at(a, b)).toBe(corner(a, b)[0])
    // the fold runs from corner to corner, one way or the other, and is straight
    const odd = (a + b) % 2
    const [from, to] = odd ? [corner(a + 1, b)[0], corner(a, b + 1)[0]] : [corner(a, b)[0], corner(a + 1, b + 1)[0]]
    for (const k of [0.2, 0.25, 0.5, 0.8]) expect(at(a + (odd ? 1 - k : k), b + k)).toBeCloseTo(from + (to - from) * k, 6)
    // and nothing jumps from one square to the next
    for (const k of [0.25, 0.6]) expect(at(a + 1 - 1e-5, b + k)).toBeCloseTo(at(a + 1 + 1e-5, b + k), 2)
  }
})
