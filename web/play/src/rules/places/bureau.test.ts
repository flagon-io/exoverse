import { expect, it } from 'vitest'
import { BENCH, bureauOf, bureauSite, type Block, CLERK_AT, COUNTER, FOOT, FRAME, LEAF, OFFICE, STAIRS, STEPS_OUT, WALLS } from './bureau'
import { siteNamed } from '../space/planets'

const BODY = 1
/** Whether somebody can stand there. */
const free = (walls: Block[], x: number, z: number) => !walls.some((w) => !w.low && Math.abs(x - w.x) < w.w / 2 + BODY && Math.abs(z - w.z) < w.d / 2 + BODY)
/** Everywhere one gets to on foot from a spot. */
function walked(walls: Block[], from: readonly [number, number]) {
  const seen = new Set<string>()
  const todo = [from.map((n) => Math.round(n * 2) / 2)]
  while (todo.length) {
    const [x, z] = todo.pop()!
    if (seen.has(`${x} ${z}`) || !free(walls, x, z)) continue
    seen.add(`${x} ${z}`)
    for (const [a, b] of [[0.5, 0], [-0.5, 0], [0, 0.5], [0, -0.5]]) todo.push([x + a, z + b])
  }
  return [...seen].map((k) => k.split(' ').map(Number))
}
const near = (all: number[][], [x, z]: readonly [number, number], r: number) => all.some((s) => Math.hypot(s[0] - x, s[1] - z) < r)

it('has a place for every number, and for nothing else', () => {
  expect(siteNamed(bureauSite('0123456789ab').site)).toMatchObject({ on: 'bureau', id: 'bureau 0123456789ab' })
  expect(['bureau', 'bureau 12', 'bureau 0123456789AB', 'bureau 0123456789ab '].map(bureauOf)).toEqual([null, null, null, null])
  expect(siteNamed('bureau 12')).toBeNull()
})
it('lets whoever comes down get to the counter and back up, and not past the closet', () => {
  const all = walked([...WALLS, LEAF], FOOT)
  expect(near(all, [COUNTER.x, COUNTER.z + 3], 1)).toBe(true)
  expect(near(all, [LEAF.x, LEAF.z + 2], 1)).toBe(true)
  expect(near(all, [BENCH.x, BENCH.z - 3], 1)).toBe(true)
  expect(near(all, [0, STAIRS.to - 2], 1)).toBe(true)
  expect(all.every(([, z]) => z > OFFICE.part)).toBe(true)
})
it('lets them through once it is open, and out again whoever came by blue door', () => {
  expect(near(walked(WALLS, FOOT), [FRAME[0], FRAME[1] + 1], 1)).toBe(true)
  expect(near(walked(WALLS, STEPS_OUT), FOOT, 1)).toBe(true)
  expect(free(WALLS, ...CLERK_AT)).toBe(true)
})
