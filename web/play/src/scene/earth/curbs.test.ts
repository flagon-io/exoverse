import { expect, it } from 'vitest'
import { into } from '@/rules/earth/circles'
import type { Road } from '@/rules/earth/tile'
import { curbs, stopped } from './sketch'

const road = (line: Road['line']): Road => ({ line, width: 30, kind: 'street' })
const straight = [road([[0, 0], [200, 0]])]
const HIGH = 0.5

it('lets the curb down where a driveway crosses it, and nowhere else', () => {
  const all = curbs(straight, straight, (x, z) => z > 0 && x > 80 && x < 100)
  const [left, right] = [0, 1].map((k) => all.filter((c) => c.a[1] > 0 && c.a[0] > 90 === !!k).flatMap((c) => [c.a[0], c.b[0]]))
  expect(Math.abs(Math.max(...left) - 80)).toBeLessThan(1.3)
  expect(Math.abs(Math.min(...right) - 100)).toBeLessThan(1.3)
  expect(all.filter((c) => c.a[1] < 0).every((c) => c.high.every((h) => h === HIGH))).toBe(true)
})
it('comes down to the ground in a slope, and has no step or gap anywhere else', () => {
  const side = curbs(straight, straight, (x, z) => z > 0 && x > 80 && x < 100).filter((c) => c.a[1] > 0).map((c) => (c.a[0] < c.b[0] ? c : { ...c, a: c.b, b: c.a, high: [c.high[1], c.high[0]] })).sort((p, q) => p.a[0] - q.a[0])
  expect(side[0].a[0]).toBeCloseTo(0)
  expect(side[side.length - 1].b[0]).toBeCloseTo(200)
  side.slice(1).forEach((c, i) => {
    expect(c.high[0]).toBeCloseTo(side[i].high[1])
    if (c.high[0] > 0.1) expect(c.a[0]).toBeCloseTo(side[i].b[0])
  })
  expect(side.filter((c) => c.high[0] !== c.high[1])).toHaveLength(4)
})
it('goes on with the slope on the other side of a bend', () => {
  const bent = [road([[0, 0], [100, 0], [200, 0.5]])]
  const near = curbs(bent, bent, (x, z) => z > 0 && x > 100 && x < 120).filter((c) => c.a[1] > 0 && Math.min(c.a[0], c.b[0]) < 99.9 && Math.max(c.a[0], c.b[0]) > 97)
  expect(near.some((c) => Math.min(...c.high) < HIGH)).toBe(true)
})
it('goes around a bend without a gap, on both sides of the street', () => {
  const bent = [road([[0, 0], [100, 0], [190, 40], [290, 40]])]
  const all = curbs(bent, bent, () => false)
  expect(all.filter((c) => c.ends[0])).toHaveLength(2)
  expect(all.filter((c) => c.ends[1])).toHaveLength(2)
  for (const c of all) if (!c.ends[1]) expect(Math.min(...all.filter((o) => o !== c).map((o) => Math.hypot(o.a[0] - c.b[0], o.a[1] - c.b[1])))).toBeLessThan(0.01)
})
it('goes on past a wider street that ends across from it', () => {
  const side: Road = { line: [[100, 0], [100, 150]], width: 40, kind: 'street' }
  for (const through of [straight, [road([[0, 0], [100, 0]]), road([[100, 0], [200, 0]])]]) {
    const all = [...through, side]
    const cut = stopped(all)
    const far = curbs(all.map(cut), all.map(cut), () => false).filter((c) => Math.abs(c.a[1] + 16.05) < 0.1)
    expect(far.reduce((l, c) => l + Math.hypot(c.b[0] - c.a[0], c.b[1] - c.a[1]), 0)).toBeCloseTo(200)
    expect(through.map(cut)).toEqual(through)
  }
  // one that goes on behind it stays whole
  const on: Road = { ...side, line: [[100, -150], [100, 0]] }
  expect(stopped([...straight, side, on])(side)).toBe(side)
})
it('goes all the way around the circle at the end of a street, without a gap', () => {
  const { line, ring } = into({ at: [0, 0], round: 40 }, [[0, -300], [0, 0]])!
  const roads: Road[] = [{ line, width: 30, kind: 'street' }, { line: ring, width: 40, kind: 'street', one: 1, round: true }]
  const all = curbs(roads, roads, () => false).filter((c) => c.a[1] > -25)
  expect(all.length).toBeGreaterThan(12)
  // each piece ends where another one begins, but for the two at the street
  const open = all.filter((c) => !all.some((o) => Math.hypot(o.a[0] - c.b[0], o.a[1] - c.b[1]) < 0.3))
  expect(open.length).toBeLessThan(2)
  for (const c of all) for (const p of [c.a, c.b]) expect(Math.hypot(...p)).toBeGreaterThan(40)
})
