/** Whatever is built stays in one piece on any land, also while the land is still on its way, and stands on level ground without a gap around its cellar. */
import { describe, expect, it } from 'vitest'
import { PIT, PITS } from '@/rules/places/colosseum'
import { boxesOf, covered, OVERHEAD, propped, proppedAt } from '@/rules/earth/footing'
import { CELL, type Flat, flatten, heightOn, type Lattice, margin, plotOf, terraced } from '@/rules/earth/grading'
import { type House, raise, turned } from '@/rules/home/house'
import { landmark, LANDMARKS, type Mark } from '@/rules/earth/landmarks'
import type { Point } from '@/rules/home/plan'
import { HOMES, starter } from '@/rules/home/starters'
import { LineBasicMaterial, type Mesh as Drawn, MeshBasicMaterial } from 'three'
import { drawCapitol } from '@/scene/earth/capitols'
import { forum } from '@/scene/earth/famous/forum'
import { PLACES } from '@/scene/earth/grand/places'
import { drawLandmark, drawPlain, Kit } from '@/scene/earth/landmarks'
import { STONES } from '@/scene/earth/roman/parts'
import { FOLLOWS, type Mesh, meshOf, Solid } from '@/engine/paint/solid'

/** A steep hill with bumps on it, and what a better survey makes of it, both level under whatever stands there. at: how far the one has turned into the other. */
const HILLS = [(x: number, z: number) => x * 0.45 - z * 0.3 + Math.sin(x / 37) * 6, (x: number, z: number) => x * 0.6 - z * 0.2 + Math.sin(z / 23) * 9 + 14]
function landUnder(half: number, deep: number, flats: (hill: (x: number, z: number) => number) => Flat[], at = 0): Lattice {
  const [i, j] = [half, deep].map((n) => Math.ceil((n + 60) / CELL))
  const [across, down] = [2 * i + 1, 2 * j + 1]
  // its corners don't care where a house has its own
  const from: Point = [-i * CELL + 5.3, -j * CELL - 3.1]
  const all = HILLS.map((hill) => { const f = flats(hill); return Array.from({ length: across * down }, (_, k) => { const [x, z] = [from[0] + (k % across) * CELL, from[1] + Math.floor(k / across) * CELL]; return flatten(hill(x, z), f, x, z).h }) })
  return { at: from, across, down, high: Float32Array.from(all[0], (h, k) => h + (all[1][k] - h) * at) }
}
/** The feet of a mesh, as the graphics card gets them. */
const paint = [new MeshBasicMaterial(), new LineBasicMaterial()] as const
const feetOf = (m: Mesh) => (meshOf(m, ...paint, true) as unknown as Drawn[]).flatMap((o) => { const f = o.geometry.getAttribute('foot'); return Array.from({ length: f.count }, (_, i): Point => [f.getX(i), f.getY(i)]) })
const kinds = (m: Mesh) => new Set(feetOf(m).map(String))
/** What stands in several pieces, because they are far apart, and what lies on the land like a path. */
const APART: Partial<Record<Mark, number>> = { pyramids: 10 }
/** Houses, lamps and trees around a place, each on its own spot of the slope. By place, piece and what is drawn there: how many there are. */
const SCATTERED: Record<string, number> = { 'peters 5 0': 5, 'peters 6 0': 8, 'peters 5 1': 2, 'peters 7 0': 28, 'peters 8 0': 19 }
/** How far the land stays level around what was made level, in feet. */
const LEVEL = 17

describe('what is built', () => {
  it('is in one piece unless it says otherwise', () => {
    const s = new Solid()
    s.prism([[0, 0], [9, 0], [9, 9]], 0, 5, paint[0].color)
    expect([...kinds(s.arrays())]).toEqual(['0,0'])
    s.follow()
    s.line([20, 0, 0], [30, 0, 0])
    expect([...kinds(s.arrays())].sort()).toEqual(['0,0', String(FOLLOWS)])
  })
  // two of them come with a model over the network, whose corners go through the same kit
  it.each(LANDMARKS.map((l) => l.id).filter((id) => id !== 'chrysler' && id !== 'liberty'))('keeps the %s in one piece, near and far', async (id) => {
    const less = drawPlain(id)
    for (const m of [(await drawLandmark(id)).mesh, ...(less ? [less] : [])]) {
      const feet = [...kinds(m)]
      expect(feet).not.toContain(String(FOLLOWS))
      // a place of several buildings goes up piece by piece, and each piece says where it stands
      if (!PLACES[id]) expect(feet.length).toBe(APART[id] ?? 1)
    }
    // each building of a place is in one piece as well, and stands where the land is level
    const { pieces = [], pads = [] } = PLACES[id] ?? {}
    for (const [i, p] of pieces.entries()) for (const [j, d] of p.draw.entries()) for (const fine of [true, false]) {
      const k = new Kit()
      d(k, STONES(), fine)
      if (!k.s.size) continue
      const feet = [...new Map(feetOf(k.s.arrays()).map((f) => [String(f), f])).values()]
      const own = SCATTERED[`${id} ${i} ${j}`]
      expect([i, j, feet.length]).toEqual([i, j, own ?? 1])
      if (!own) expect([i, j, pads.some((q) => Math.abs(feet[0][0] - q.at[0]) <= q.half + LEVEL && Math.abs(feet[0][1] - q.at[1]) <= q.deep + LEVEL)]).toEqual([i, j, true])
    }
  }, 30_000)
  it('keeps a capitol in one piece', () => {
    for (const style of ['dome', 'cupola', 'tower', 'drum', 'round', 'open', 'hall', 'plain'] as const) expect([...kinds(drawCapitol({ style, wide: 300, deep: 140 } as never).mesh)]).toEqual(['0,0'])
  })
  it('lets nothing around the Colosseum follow the land but its road', () => {
    const k = new Kit()
    forum(k)
    const m = k.s.arrays()
    const feet = feetOf(m).slice(0, m.points.length / 3)
    feet.forEach((f, i) => { if (String(f) === String(FOLLOWS)) expect(Math.abs(m.points[i * 3 + 1])).toBeLessThan(1.5) })
  })
})

describe('the land under it', () => {
  it.each(LANDMARKS.filter((l) => l.pad).map((l) => l.id))('is level under the %s, also halfway to a better survey', (id) => {
    const { pad: [half, deep] = [0, 0], turn } = landmark(id)
    const [w, d] = [half, deep].map((n) => n + margin(turn))
    for (const at of [0, 0.4, 1]) {
      const land = landUnder(Math.hypot(w, d), Math.hypot(w, d), (hill) => [{ x: 0, z: 0, half: w, deep: d, turn, soft: 70, high: hill(0, 0) }], at)
      const high = heightOn(land, 0, 0)
      for (let u = -1; u <= 1; u += 0.1) for (let v = -1; v <= 1; v += 0.1) expect(heightOn(land, ...turned(0, 0, turn, [u * half, v * deep]))).toBeCloseTo(high, 3)
    }
  })
  it('is level around the rim of the arena, so that nothing opens between the two', () => {
    const { pad: [half, deep] = [0, 0] } = landmark('colosseum')
    for (const [x, z] of [...PIT, ...PITS.open]) expect(Math.abs(x) < half && Math.abs(z) < deep).toBe(true)
  })
  it.each(Object.keys(HOMES) as (keyof typeof HOMES)[])('is level under all of the starter %s, and around its cellar', (id) => {
    const house: House = raise(starter(id), 't.')
    for (const turn of [0, 31, 45, 200]) for (const at of [0, 0.4, 1]) {
      const plot = plotOf(house, turn)
      const [x, z] = turned(0, 0, turn, [plot.x, plot.z])
      const land = landUnder(220, 220, (hill) => [{ ...plot, x, z, turn, soft: 60, high: hill(x, z) }], at)
      const high = heightOn(land, x, z)
      for (const [a, b] of [...house.ZONES.flatMap((q) => q.outline), ...house.PIT, ...house.HOUSE.steps.flatMap(([o]) => o), ...house.BLOCKS.flatMap((o) => o.outline)]) expect(heightOn(land, ...turned(0, 0, turn, [a, b]))).toBeCloseTo(high, 3)
    }
  })
  // three in a row on a hill, a few feet from wall to wall: one's own, and somebody else on either side
  it.each([0.02, 0.1, 0.2, 0.45])('is level under every house of a row that goes up %f feet for each foot', (climb) => {
    const hill = (x: number, z: number) => x * climb + z * 0.01
    const house: House = raise(starter('family'), 't.')
    const plot = plotOf(house)
    const at = (x: number, z: number): Flat => ({ ...plot, x: x + plot.x, z: z + plot.z, soft: 60, easy: 150, high: hill(x + plot.x, z + plot.z), gives: true })
    const firm: Flat[] = [{ ...at(0, 0), easy: undefined, soft: 44, high: 0 }]
    const houses = terraced([at(52, 4), at(-52, -3)], firm)
    const [across, down] = [26, 26]
    const from: Point = [-200 + 5.3, -200 - 3.1]
    const high = Float32Array.from({ length: across * down }, (_, k) => {
      const [x, z] = [from[0] + (k % across) * CELL, from[1] + Math.floor(k / across) * CELL]
      const own = flatten(hill(x, z), firm, x, z)
      return flatten(own.h, houses, x, z, 1, firm).h
    })
    const land = { at: from, across, down, high }
    const corners = [...house.ZONES.flatMap((q) => q.outline), ...house.HOUSE.outside.flatMap(([o]) => o)]
    // where it is too steep for one terrace, the ground is that of the lower one, and the higher one stands on a foundation
    const homes = [...firm, ...houses]
    const up = propped(homes)
    expect(up.size).toBe(climb > 0.15 ? 2 : 0)
    homes.forEach((f) => {
      const [x, z] = [f.x - plot.x, f.z - plot.z]
      const boxes = up.has(f) ? boxesOf(house, { x, z, turn: 0 }, f.high) : []
      for (const [a, b] of corners) {
        const under = heightOn(land, x + a, z + b)
        expect(proppedAt(boxes, x + a, z + b) ?? under).toBeCloseTo(f.high, 3)
        // no hill comes through a floor, and the foundation reaches down to the ground everywhere
        expect(under).toBeLessThan(f.high + 0.001)
        expect(under).toBeGreaterThan(f.high - (up.get(f) ?? 0) - 0.001)
      }
    })
  })
})

describe('what a house stands on', () => {
  it('is all that its outlines cover, in a few boxes, and no lawn', () => {
    const { boxes, sides } = covered([[[0, 0], [20, 0], [20, 10], [0, 10]], [[0, 10], [8, 10], [8, 30], [0, 30]], [[4, 4], [6, 4], [6, 6], [4, 6]]])
    expect(boxes).toHaveLength(2)
    expect(sides).toHaveLength(6)
    const at = boxes.map((b) => ({ ...b, turn: 0, high: 5 }))
    expect([[1, 1], [19, 9], [4, 29]].map(([x, z]) => proppedAt(at, x, z))).toEqual([5, 5, 5])
    expect([[15, 20], [-1, 5], [9, 12]].map(([x, z]) => proppedAt(at, x, z))).toEqual([null, null, null])
    // eaves go along, and the bushes below them don't
    expect([proppedAt(at, -3, 5, 9), proppedAt(at, -3, 5, 3)]).toEqual([5, null])
  })
  it.each(Object.keys(HOMES) as (keyof typeof HOMES)[])('takes few boxes for the starter %s, and holds its whole roof', (id) => {
    const house: House = raise(starter(id), 't.')
    const boxes = boxesOf(house, { x: 0, z: 0, turn: 0 }, 1)
    expect(boxes.length).toBeLessThan(13)
    for (const r of house.ROOFS) for (const [x, z] of r.outline) expect(proppedAt(boxes, x, z, OVERHEAD + 0.1)).toBe(1)
  })
})
