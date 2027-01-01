/** Spots beside the streets that everybody has on their map, and so in the same place for everybody, and somewhere else tomorrow. */
import { dice } from '@/rules/base/rough'
import type { Point } from '@/rules/home/plan'
import { support } from '@/rules/play/walk'
import type { Neighborhood } from '@/scene/earth/neighborhood'

/** How far it is from a point to a line, at its closest. */
const apart = ([x, z]: Point, line: readonly (readonly [number, number])[]) => line.slice(1).reduce((least, [p, q], i) => {
  const [u, v] = line[i]
  const k = Math.min(1, Math.max(0, ((x - u) * (p - u) + (z - v) * (q - v)) / ((p - u) ** 2 + (q - v) ** 2 || 1)))
  return Math.min(least, Math.hypot(x - u - (p - u) * k, z - v - (q - v) * k))
}, Infinity)
/** each: how many in a square of the world. salt: so that two kinds of thing don't lie on top of each other. n: a number of its own for each. */
export function kerbs(hood: Neighborhood, x: number, z: number, day: number, { each, near, off, salt = 0 }: { each: number; near: number; off: number; salt?: number }, not: (id: string) => boolean) {
  const all = new Map<string, { at: Point; n: number }>()
  for (const c of hood.charts()) {
    const [e, s] = c.name.split(' ').map(Number)
    const roads = c.ways.filter((r) => !r.over && (r.kind === 'street' || r.kind === 'main') && r.line.length > 1)
    if (!roads.length) continue
    const roll = dice(Math.abs((e * 73_856_093) ^ (s * 19_349_663) ^ (day * 83_492_791) ^ salt) % 2_147_483_647)
    for (let k = 0; k < each; k++) {
      const id = `${e} ${s} ${k}`
      const [a, b, side] = [roll(), roll(), roll() < 0.5 ? 1 : -1]
      if (not(id)) continue
      const road = roads[Math.floor(a * roads.length)]
      const i = 1 + Math.floor(b * (road.line.length - 1))
      const [[u, v], [p, q]] = [road.line[i - 1], road.line[i]]
      const t = (b * 97) % 1
      const long = Math.hypot(p - u, q - v) || 1
      const far = side * (road.width / 2 + off)
      const at: Point = [c.at[0] + u + (p - u) * t - ((q - v) / long) * far, c.at[1] + v + (q - v) * t + ((p - u) / long) * far]
      const inside: Point = [at[0] - c.at[0], at[1] - c.at[1]]
      // beside one street is in the middle of another, at a corner
      if (Math.hypot(at[0] - x, at[1] - z) < near && c.ways.every((r) => r.over || r.kind === 'walk' || apart(inside, r.line) > r.width / 2 + 2) && !hood.built(...at) && !hood.wet(...at) && Math.abs(support(at[0], at[1], 2)) < 1) all.set(id, { at, n: Math.floor(a * 1000) })
    }
  }
  return all
}
