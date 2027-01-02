import { expect, it } from 'vitest'
import { baysOf, entryOf, LEAST, type Workshop } from './bays'

const face = (w: number, h = 15) => ({ x: 0, y: 0, z: 0, turn: 0, w, h })
it.each(['garage', 'oil', 'tires', 'wash'] as Workshop[])('has an office and doors for cars that fit on the front of a %s', (trade) => {
  for (let id = 0; id < 40; id++) for (const w of [LEAST, 38, 50, 77, 140, 300]) {
    const b = baysOf(trade, face(w), id)!
    expect(b.doors.length).toBeGreaterThan(0)
    const spans = [{ a: b.office.u - b.office.w / 2, b: b.office.u + b.office.w / 2 }, ...b.doors.map((d) => ({ a: d.u - d.w / 2, b: d.u + d.w / 2 }))].sort((p, q) => p.a - q.a)
    expect(spans[0].a).toBeGreaterThanOrEqual(-w / 2)
    expect(spans.at(-1)!.b).toBeLessThanOrEqual(w / 2)
    spans.forEach((s, i) => { if (i) expect(s.a).toBeGreaterThanOrEqual(spans[i - 1].b - 0.01) })
    for (const s of b.stacks) expect(Math.abs(s.u)).toBeLessThan(w / 2 + 1)
    const way = entryOf(face(w), b)
    expect(Math.abs(way - b.office.u)).toBeLessThan(b.office.w / 2)
  }
})
it('is a shop like any other where it is too narrow, or sells something else', () => {
  expect(baysOf('garage', face(LEAST - 1), 1)).toBeNull()
  expect(baysOf('parts', face(80), 1)).toBeNull()
  expect(entryOf(face(20), null)).toBeCloseTo(0, -1)
})
