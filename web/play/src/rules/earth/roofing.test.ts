import { expect, it } from 'vitest'
import { CELLS, roofOver, ROOFING, topsOf, unrolled } from './roofing'

type Q = [number, number][]
const box = (x: number, y: number, w: number, h: number): Q => [[x, y], [x + w, y], [x + w, y + h], [x, y + h]]
/** What the server sends for a square whose west half has one roof and whose east half another. */
const runs = (west: number, east: number) => new Uint8Array(Array.from({ length: CELLS }, () => [255, west, 255, east]).flat())
/** A square at the end of whatever comes before it. */
const sent = (mark: number, all: Uint8Array[]) => {
  const out = [7, 7, 7, mark]
  for (const r of all) { const long = new Uint8Array(4); new DataView(long.buffer).setUint32(0, r.length, true); out.push(...long, ...r) }
  return new Uint8Array(out)
}
const paint = (no: number) => ROOFING[no - 1].paint

it('has colors of its own, each with what it looks like from the air', () => {
  expect(new Set(ROOFING.map((r) => r.paint)).size).toBe(ROOFING.length)
  for (const r of ROOFING) { expect(r.seen.length).toBeGreaterThan(0); for (const c of [r.paint, ...r.seen]) expect(c).toMatch(/^#[\da-f]{6}$/) }
})

it('unpacks which roof lies where', () => {
  const cells = unrolled(runs(3, 0))
  expect([cells[0], cells[255], cells[256], cells[CELLS * CELLS - 1]]).toEqual([3, 3, 0, 0])
  expect(cells.length).toBe(CELLS * CELLS)
})

it('takes the roof that most of a house lies on', () => {
  const cells = unrolled(runs(3, 5))
  expect(roofOver(cells, box(0.45, 0.4, 0.2, 0.1))).toBe(5)
  expect(roofOver(cells, box(0.35, 0.4, 0.2, 0.1))).toBe(3)
  // smaller than a cell, and past the edge
  expect(roofOver(cells, box(0.1002, 0.1002, 0.0001, 0.0001))).toBe(3)
  expect(roofOver(cells, box(1.2, 0.4, 0.1, 0.1))).toBe(0)
  expect(roofOver(unrolled(new Uint8Array()), box(0.4, 0.4, 0.1, 0.1))).toBe(0)
})

it('says the same of a house at every zoom', () => {
  const [near, far] = [topsOf(sent(1, [runs(2, 8)]), 3, 14), topsOf(sent(1, [new Uint8Array(), runs(1, 4), new Uint8Array(), runs(2, 8)]), 3, 13)]
  const q = box(0.7, 0.3, 0.02, 0.02)
  // the last of its four quarters is the one from before
  expect(near.over(q)).toBe(paint(8))
  expect(far.over(q.map(([u, v]) => [(u + 1) / 2, (v + 1) / 2]))).toBe(paint(8))
  expect(far.over(box(0.6, 0.1, 0.02, 0.02))).toBe(paint(1))
  expect(far.over(box(0.1, 0.1, 0.02, 0.02))).toBeNull()
  const { side, dots } = far.picture()!
  const at = (u: number, v: number) => [...dots.slice((Math.floor(v * side) * side + Math.floor(u * side)) * 4).slice(0, 4)]
  expect(side).toBe(2 * CELLS)
  expect(at(0.9, 0.9)).toEqual([...[1, 3, 5].map((i) => parseInt(paint(8).slice(i, i + 2), 16)), 255])
  expect(at(0.1, 0.1)[3]).toBe(0)
})

it('knows when to ask again', () => {
  expect(topsOf(sent(2, []), 3, 13)).toMatchObject({ later: true })
  for (const none of [topsOf(sent(0, []), 3, 14), topsOf(new Uint8Array(3), 3, 14)]) { expect(none.later).toBe(false); expect(none.over(box(0, 0, 1, 1))).toBeNull(); expect(none.picture()).toBeNull() }
})
