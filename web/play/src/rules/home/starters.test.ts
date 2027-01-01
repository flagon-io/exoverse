import { describe, expect, it } from 'vitest'
import { readBlueprint } from './blueprint.schema'
import { footprint, inside, raise, turned } from './house'
import type { Point } from './plan'
import { lacks } from './needs'
import { parts } from './furniture'
import { original, overlap } from './layout'
import { HOMES, shedless, starter } from './starters'

// fails when a home was changed and its file was not: run "make content"
describe.each(Object.keys(HOMES) as (keyof typeof HOMES)[])('the starter %s', (id) => {
  const plan = starter(id)
  const house = raise(readBlueprint(plan), 't.')
  const items = original(plan)
  const outlines = items.map((i) => parts(i.kind, i.w, i.h, i.d).filter((p) => p.stop).map((p) => ({ low: i.y + p.y[0], high: i.y + p.y[1], outline: footprint(p).map((q) => turned(i.x, i.z, i.turn, q)) })))

  it('is written down', async () => {
    await expect(`${JSON.stringify(plan)}\n`).toMatchFileSnapshot(`../../../../../content/homes/starters/${id}.json`)
    await expect(`${JSON.stringify(shedless(id))}\n`).toMatchFileSnapshot(`../../../../../content/homes/shedless/${id}.json`)
  })
  it('has all that the story needs, and the internet', () => {
    expect(lacks(plan)).toEqual([])
    expect(lacks(shedless(id))).toEqual([])
    const kinds = Object.values(plan.floors).flatMap((f) => f.devices.map((d) => d.kind))
    expect(kinds).toEqual(expect.arrayContaining(['light', 'thermostat', 'wallswitch']))
    const things = items.map((i) => i.kind)
    expect(things).toEqual(expect.arrayContaining(['router', 'computer', 'bed', 'fridge', 'range', 'sink', 'washer', 'dryer', 'toilet', 'tub', 'desk', 'garagedesk', 'television', 'sofa']))
  })
  it('has nothing standing in a wall, or in something else', () => {
    const wrong: string[] = []
    const walls = house.BLOCKS.filter((b) => ['wall', 'rail', 'tread', 'siding', 'batten'].includes(b.kind))
    const small = (q: Point[]) => { const [x, z] = [q.reduce((s, p) => s + p[0], 0) / q.length, q.reduce((s, p) => s + p[1], 0) / q.length]; return q.map((p): Point => [x + (p[0] - x) * 0.93, z + (p[1] - z) * 0.93]) }
    // a staircase is drawn around the steps
    items.forEach((i, n) => i.kind !== 'staircase' && outlines[n].forEach((o) => {
      if (walls.some((w) => (w.layer === i.layer || w.layer === 'ground') && w.low < o.high - 0.1 && w.high > o.low + 0.1 && overlap(small(o.outline), w.outline))) wrong.push(`${i.key} in a wall`)
      items.forEach((j, m) => m > n && j.layer === i.layer && !(['cabinet'].includes(i.kind) && j.kind === 'sink') && outlines[m].some((p) => p.low < o.high - 0.1 && p.high > o.low + 0.1 && overlap(small(o.outline), small(p.outline))) && wrong.push(`${i.key} in ${j.key}`))
    }))
    expect([...new Set(wrong)]).toEqual([])
  })
  it('lets one get to everything', () => {
    const [STEP, WIDE] = [0.25, 0.7]
    const reach = (layer: 'main' | 'up', from: Point) => {
      const y = layer === 'main' ? 1 : 11
      const solid = [...house.BLOCKS.filter((b) => b.layer === layer && !['door', 'thing', 'tread'].includes(b.kind) && !b.leaf && b.low < y + 5 && b.high > y + 1.1).map((b) => b.outline), ...outlines.flatMap((all, n) => (items[n].layer === layer ? all.filter((o) => o.low < y + 5 && o.high > y + 1.1).map((o) => o.outline) : []))]
      const boxes = solid.map((q) => ({ q, x0: Math.min(...q.map((p) => p[0])) - WIDE, x1: Math.max(...q.map((p) => p[0])) + WIDE, z0: Math.min(...q.map((p) => p[1])) - WIDE, z1: Math.max(...q.map((p) => p[1])) + WIDE }))
      const free = (x: number, z: number) => !boxes.some((b) => x > b.x0 && x < b.x1 && z > b.z0 && z < b.z1 && [[0, 0], [WIDE, 0], [-WIDE, 0], [0, WIDE], [0, -WIDE]].some(([a, c]) => inside(b.q, x + a, z + c)))
      const seen = new Set<string>()
      const todo: Point[] = [from]
      while (todo.length) {
        const [x, z] = todo.pop()!
        const key = `${Math.round(x / STEP)} ${Math.round(z / STEP)}`
        if (seen.has(key) || Math.abs(x) > 40 || Math.abs(z) > 40 || !free(x, z)) continue
        seen.add(key)
        todo.push([x + STEP, z], [x - STEP, z], [x, z + STEP], [x, z - STEP])
      }
      const spots = [...seen].map((k) => k.split(' ').map((v) => +v * STEP) as Point)
      // what hangs flat on a wall is looked at, and what is up on the front of the house as well
      return items.filter((i) => i.layer === layer && i.d >= 0.5 && i.y < y + 6 && !['rug', 'lino', 'bathmat', 'chair', 'bistro', 'greenchair', /* used from the chair */ 'monitor', 'keyboard', 'mouse'].includes(i.kind)).filter((i) => {
        const [fx, fz] = turned(i.x, i.z, i.turn, [0, i.d / 2 + 1])
        return !spots.some(([x, z]) => Math.hypot(x - fx, z - fz) < 2)
      }).map((i) => i.key)
    }
    expect(reach('main', [plan.house.start[0], plan.house.start[1]])).toEqual([])
    const f = plan.house.flights[0]
    if (f) expect(reach('up', [f[4] + 1.5, (f[1][0][1] + f[1][2][1]) / 2])).toEqual([])
  })
})
