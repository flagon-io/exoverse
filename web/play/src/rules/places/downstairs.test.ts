import { describe, expect, it } from 'vitest'
import { ashore, bottom, DOWN, FALLS, keep, LAVA, line, polar, REACH, RINGS, spot, STAIRS, WELL, WIDE } from './downstairs'
import { siteNamed } from '../space/planets'

const [STEP, GRID, BODY] = [2.2, 3, 0.9]
/** Everywhere one gets to on foot from where one comes in, without jumping. */
function walked() {
  const seen = new Map<number, [number, number, number]>()
  const todo: [number, number, number][] = [[0, 15, 0]]
  while (todo.length) {
    const [x, z, y] = todo.pop()!
    for (const [a, b] of [[GRID, 0], [-GRID, 0], [0, GRID], [0, -GRID]]) {
      const [u, v] = [x + a, z + b]
      const k = Math.round(u / GRID) * 100_000 + Math.round(v / GRID)
      if (seen.has(k)) continue
      // halfway counts as well, or else one would step over what is thin
      if ([0.5, 1].some((m) => { const [p, q] = [x + a * m, z + b * m]; const [r, s] = keep(p, q, y, BODY); return Math.hypot(r - p, s - q) > 0.01 })) continue
      const f = bottom(u, v)
      if (f - y > STEP || y - f > STEP) continue
      const o: [number, number, number] = [u, v, f]
      seen.set(k, o)
      todo.push(o)
    }
  }
  return [...seen.values()]
}
const all = walked()
const near = ([x, z]: readonly number[], y: number, r = 4) => all.some((s) => Math.hypot(s[0] - x, s[1] - z) < r && Math.abs(s[2] - y) < 2.5)

it('is a place with a name', () => expect(siteNamed(DOWN.site)?.on).toBe(DOWN.space))
describe('whoever only walks', () => {
  it('gets to everybody a story needs, and back out', () => {
    for (const [name, o] of Object.entries(DOWN)) if (typeof o === 'object') expect(near(o.from, bottom(...o.from)), name).toBe(true)
  })
  it('gets to every ring, from one fall to the other', () => {
    for (const o of RINGS) for (let a = -REACH + 0.02; a < REACH - 0.02; a += 0.03) expect(near(spot(a, o.from + 26), o.y, 6), `${o.id} ${a}`).toBe(true)
  })
  it('gets down every stair, and to the ice', () => {
    for (const s of STAIRS) for (const u of [0.1, 0.5, 0.9]) { const p = spot(s.a + s.way * s.long * u, s.r - WIDE / 2); expect(near(p, bottom(...p)), `${s.top}`).toBe(true) }
    expect(near(spot(1, 60), WELL.ice)).toBe(true)
  })
  it('never falls into anything', () => expect(all.filter(([, , y]) => y < LAVA && y !== WELL.ice && y > WELL.ice).filter(([x, z]) => polar(x, z)[1] > WELL.r)).toEqual([]))
})
it('keeps everybody on their side of a rail, from wherever they come', () => {
  for (const [x, z, y] of all.filter((_, i) => i % 23 === 0)) for (let a = 0; a < 6.28; a += 0.785) {
    const [u, v] = keep(x + Math.cos(a) * 1.4, z + Math.sin(a) * 1.4, y, BODY)
    expect(Math.abs(bottom(u, v) - y), `${x} ${z} ${y}`).toBeLessThan(3.7)
  }
})
it('lets whoever jumps over a rail fall one ring, and no further', () => {
  const [x, z] = spot(0.4, RINGS[0].from - 1)
  expect(keep(x, z, RINGS[0].y + 4, BODY)).toEqual([x, z])
  expect(bottom(x, z)).toBe(RINGS[1].y)
})
// a ground is measured from its middle, so if this were anything else everybody would hover
it('is 0 in the middle', () => expect(bottom(0, 0)).toBeCloseTo(0))
it('has one stand in front of what is down on the ice, and not in the wall behind it', () => {
  for (const o of [DOWN.complaints, DOWN.shelf, DOWN.ember, DOWN.lift]) expect(polar(...o.from)[1]).toBeLessThan(polar(...o.at)[1])
})
it('puts whoever was in the lava on dry rock', () => {
  for (const [a, r] of [[0, 500], [0.3, 260], [2, 900], [FALLS.from + 0.02, 1200], [-0.3, 1100], [3, 300]]) { const [x, z] = ashore(...spot(a, r)); expect(bottom(x, z)).toBeGreaterThan(LAVA); expect(near([x, z], bottom(x, z))).toBe(true) }
})
it('has a line that stands on the floor, and is longer than one likes', () => {
  const l = line(7)
  expect(l.length).toBeGreaterThan(40)
  for (const p of l) expect(near([p.x, p.z], p.y, 5), `${p.x} ${p.z}`).toBe(true)
})
