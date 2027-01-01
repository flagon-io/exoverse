import { describe, expect, it } from 'vitest'
import { AROUND } from '@/rules/places/colosseum'
import { FORUM, GROUNDS, HOLY_ROAD, STATUE } from '@/rules/places/forum'
import type { Point } from '@/rules/home/plan'
import { Kit } from '@/scene/earth/landmarks'
import { STONES } from '@/scene/earth/roman/parts'
import { forum, PIECES, road } from './forum'

const triangles = (k: Kit) => k.s.size
const build = (fine: boolean, only = PIECES) => {
  const k = new Kit()
  const s = STONES()
  for (const p of only) for (const d of p.draw) d(k, s, fine)
  return k
}
const inside = (q: Point[], [x, z]: Point) => {
  let is = false
  q.forEach(([a, b], i) => { const [c, d] = q[(i + 1) % q.length]; if (b > z !== d > z && x < ((c - a) * (z - b)) / (d - b) + a) is = !is })
  return is
}
/** What somebody would walk into there. */
const inTheWay = (k: Kit, p: Point) => k.blocks.filter((b) => b.low! < 5 && b.high! > 1.4 && inside(b.outline, p))

describe('today\'s Forum', () => {
  const k = new Kit()
  forum(k)
  it('stays within what it may cost', () => {
    if (process.env.SAY) process.stderr.write(`forum: ${triangles(k)}, far: ${triangles(build(false))}, each: ${PIECES.map((p) => `${triangles(build(true, [p]))}/${triangles(build(false, [p]))}`).join(' ')}\n`)
    expect(triangles(k)).toBeLessThan(150_000)
    expect(triangles(build(false))).toBeLessThan(45_000)
    for (const p of PIECES) expect(triangles(build(false, [p]))).toBeLessThanOrEqual(triangles(build(true, [p])))
  })
  it('can be walked through along the holy road, arches and all', () => {
    for (const [line] of HOLY_ROAD) line.slice(1).forEach((b, i) => {
      const a = line[i]
      const n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 4)
      const [u, v] = [(a[1] - b[1]) / Math.hypot(b[0] - a[0], b[1] - a[1]), (b[0] - a[0]) / Math.hypot(b[0] - a[0], b[1] - a[1])]
      // its middle, and a little to both sides: a car's width of it
      for (let j = 0; j <= n; j++) for (const w of [-5, 0, 5]) { const p: Point = [a[0] + ((b[0] - a[0]) * j) / n + u * w, a[1] + ((b[1] - a[1]) * j) / n + v * w]; expect(inTheWay(k, p), `${p.map(Math.round)}`).toEqual([]) }
    })
  })
  it('keeps a spot free for a statue', () => {
    for (let i = 0; i < 12; i++) for (const r of [0, 6, 12]) expect(inTheWay(k, [STATUE.at[0] + Math.cos(i) * r, STATUE.at[1] + Math.sin(i) * r])).toEqual([])
  })
  it('has level ground that never overlaps, and what is on it stays on it', () => {
    const all = [...GROUNDS, AROUND.temple]
    all.forEach((a, i) => all.slice(i + 1).forEach((b) => expect(Math.abs(a.at[0] - b.at[0]) >= a.half + b.half || Math.abs(a.at[1] - b.at[1]) >= a.deep + b.deep).toBe(true)))
    const on = (id: keyof typeof FORUM, n: number) => { const [g, p] = [GROUNDS[n], FORUM[id].at]; return Math.abs(p[0] - g.at[0]) < g.half && Math.abs(p[1] - g.at[1]) < g.deep }
    for (const id of ['aemilia', 'curia', 'severus', 'rostra', 'phocas', 'julia', 'castor', 'caesar', 'vesta'] as const) expect(on(id, 0) || on(id, 1), id).toBe(true)
    expect(on('vestals', 1) && on('maxentius', 2) && on('titus', 3)).toBe(true)
  })
  it('has a road that is no more than paving', () => {
    const r = new Kit()
    road(r, STONES())
    expect(triangles(r)).toBeLessThan(12_000)
    expect(r.blocks).toEqual([])
  })
})
