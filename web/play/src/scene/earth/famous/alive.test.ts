import { beforeAll, describe, expect, it } from 'vitest'
import { drawLandmark, drawPlain } from '@/scene/earth/landmarks'
import { BLINK, homeOf, lidsAt, put } from './alive'
import type { Alive, Loosened } from './rushmore'

type Drawn = { mesh: { points: Float32Array }; alive: Alive[] }
let shut: Float32Array
let heads: Alive[]
beforeAll(async () => {
  const d = (await drawLandmark('rushmore')) as unknown as Drawn
  shut = d.mesh.points
  heads = d.alive
}, 60_000)
const side = (at: ArrayLike<number>, a: number, b: number) => [0, 1, 2].map((c) => at[b * 3 + c] - at[a * 3 + c])
const cross = ([a, b, c]: number[], [x, y, z]: number[]) => [b * z - c * y, c * x - a * z, a * y - b * x]
const long = (v: number[]) => Math.hypot(...v)

describe('the heads', () => {
  it('are four, and each has a jaw, two lids and some crumbs', () => {
    expect(heads.map((h) => [h.jaw.index.length > 300, h.lids.length, h.crumbs.length])).toEqual(Array(4).fill([true, 2, 5]))
  })
  it('move whole pieces: no triangle is half in one of them', () => {
    const all = heads.flatMap((h) => [h.jaw, ...h.lids, ...h.crumbs])
    const whose = new Map<number, number>()
    all.forEach((m, i) => m.index.forEach((n) => { expect(whose.has(n)).toBe(false); whose.set(n, i) }))
    for (const n of whose.keys()) { const t = n - (n % 3); expect([whose.get(t), whose.get(t + 1)]).toEqual([whose.get(t + 2), whose.get(t + 2)]) }
  })
  it('keep the size and the shape of every triangle, however far a mouth and a lid are', () => {
    const at = shut.slice()
    const pieces = heads.flatMap((h) => [h.jaw, ...h.lids]).map((m): [Loosened, Float32Array] => [m, homeOf(shut, m)])
    for (const open of [0, 0.25, 0.5, 0.75, 1]) for (const lid of [0, 0.33, 0.66, 1]) {
      for (const [m, home] of pieces) put(at, m, home, m.axis ? lid : open)
      let worst = 0
      for (const [m] of pieces) for (let i = 0; i < m.index.length; i += 3) {
        const [a, b, c] = m.index.slice(i, i + 3)
        for (const [p, q] of [[a, b], [b, c], [c, a]]) worst = Math.max(worst, Math.abs(long(side(at, p, q)) - long(side(shut, p, q))))
        // a lid turns by less than a right angle, a jaw not at all: nothing looks the other way afterwards
        const [n, was] = [cross(side(at, a, b), side(at, a, c)), cross(side(shut, a, b), side(shut, a, c))]
        const area = long(was)
        if (area > 0.02) expect(n[0] * was[0] + n[1] * was[1] + n[2] * was[2]).toBeGreaterThan(0)
      }
      expect(worst).toBeLessThan(0.01)
    }
    for (const [m, home] of pieces) put(at, m, home, 0)
    expect(at).toEqual(shut)
  })
  it('leave no gap in a face that is shut: what is cut fits', () => {
    // every corner along the cut is there on both sides
    for (const h of heads) {
      const mine = new Set(h.jaw.index)
      const key = (n: number) => [0, 1, 2].map((c) => shut[n * 3 + c].toFixed(2)).join()
      const others = new Set<string>()
      for (let n = 0; n < shut.length / 3; n++) if (!mine.has(n)) others.add(key(n))
      expect(h.jaw.index.filter((n) => others.has(key(n))).length).toBeGreaterThan(60)
    }
  })
  it('take their time', () => {
    expect([lidsAt(-1), lidsAt(BLINK.down + 0.1), +lidsAt(9).toFixed(6)]).toEqual([0, 1, 0])
    let most = 0
    for (let t = 0; t < 4.2; t += 1 / 60) most = Math.max(most, Math.abs(lidsAt(t + 1 / 60) - lidsAt(t)))
    expect(most).toBeLessThan(0.025)
  })
  it('fit into what a landmark may weigh', () => {
    expect(shut.length / 9).toBeLessThan(40_000)
    expect(drawPlain('rushmore')!.points.length / 9).toBeLessThan(14_000)
  })
})
