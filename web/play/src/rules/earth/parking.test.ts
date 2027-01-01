import { expect, test } from 'vitest'
import { inside, rect } from '../home/house'
import { AISLE, cornersOf, guess, lay, outsideOf, taken } from './parking'
import type { Point } from '../home/plan'
import type { Road } from './tile'

const lane = (...line: Point[]): Road => ({ line, width: 18, kind: 'lane' }) as Road
const LOT = rect(0, 0, 400, 200)
const AISLES = [lane([20, 50], [380, 50]), lane([20, 120], [200, 120], [380, 120]), lane([20, 50], [20, 160])]
const far = (r: Road, [x, z]: Point) => Math.min(...r.line.slice(1).map((b, i) => { const a = r.line[i]; const l = (b[0] - a[0]) ** 2 + (b[1] - a[1]) ** 2; const t = Math.max(0, Math.min(1, ((x - a[0]) * (b[0] - a[0]) + (z - a[1]) * (b[1] - a[1])) / l)); return Math.hypot(x - a[0] - (b[0] - a[0]) * t, z - a[1] - (b[1] - a[1]) * t) }))

test('stalls stand on both sides of every aisle, inside the lot, and out of the way', () => {
  const shop = rect(150, 170, 100, 60)
  const { stalls, lines } = lay(LOT, AISLES, [shop], [[200, 170]])
  expect(stalls.length).toBeGreaterThan(90)
  for (const s of stalls) for (const p of cornersOf(s, 0.5)) {
    expect(inside(LOT, ...p)).toBe(true)
    expect(inside(shop, ...p)).toBe(false)
    for (const r of AISLES) expect(far(r, p)).toBeGreaterThan(AISLE / 2 - 1.5)
  }
  stalls.forEach((a, i) => stalls.forEach((b, j) => { if (i < j) expect(Math.hypot(a.x - b.x, a.z - b.z)).toBeGreaterThan(8.5) }))
  expect(lines.length).toBeGreaterThan(stalls.length * 0.8)
  // those who have it hard to walk get the ones by the door
  const care = stalls.filter((s) => s.kind === 'care')
  expect(care.length).toBeGreaterThan(2)
  expect(Math.max(...care.map((s) => Math.hypot(s.x - 200, s.z - 170)))).toBeLessThan(90)
  expect(stalls.some((s) => s.kind === 'island')).toBe(true)
})
test('one looks at the aisle from the back of a stall', () => {
  for (const s of lay(LOT, [AISLES[0]], [], []).stalls) {
    const [a, b] = [-1, 1].map((k) => far(AISLES[0], [s.x - Math.sin((s.turn * Math.PI) / 180) * k, s.z + Math.cos((s.turn * Math.PI) / 180) * k]))
    expect(b).toBeLessThan(a)
  }
})
test('a lot without aisles on the map gets rows of its own, and a narrow one a row along the street', () => {
  const wide = lay(LOT, [], [], []).stalls
  expect(wide.length).toBeGreaterThan(110)
  expect(lay([...LOT].reverse(), [], [], []).stalls.length).toBe(wide.length)
  const narrow = lay(rect(0, 0, 200, 10), [], [], []).stalls
  expect(narrow.length).toBe(9)
  expect(narrow.every((s) => s.w > s.d)).toBe(true)
  expect(lay(rect(0, 0, 8, 4), [], [], []).stalls).toEqual([])
})
test('no more cars than there may be, and the same ones every time', () => {
  const { stalls } = lay(LOT, AISLES, [], [])
  const cars = taken(stalls, [[200, 0]], 12, 5)
  expect(cars).toHaveLength(12)
  expect(taken(stalls, [[200, 0]], 12, 5)).toEqual(cars)
})
test('a way loses its curb on a lot, and nowhere else', () => {
  const parts = outsideOf([[-100, 100], [500, 100]], [LOT])
  expect(parts).toHaveLength(2)
  expect(parts[0][0]).toEqual([-100, 100])
  expect(parts[0].at(-1)![0]).toBeLessThan(15)
  expect(outsideOf([[0, 900], [100, 900]], [LOT])).toEqual([[[0, 900], [100, 900]]])
})
test('a shop without a lot on the map gets one: before its door, on its own land, with a way in from the street', () => {
  const street = { line: [[-300, 150], [300, 150]], width: 30, kind: 'street' } as unknown as Road
  const shop = rect(-50, -60, 100, 60)
  const other = rect(90, 20, 60, 60)
  const plot = rect(-80, -100, 160, 230)
  const g = guess({ x: 0, z: 0, turn: 0, w: 100 }, plot, [shop, other], [street], () => false)!
  for (const [x, z] of g.outline) {
    expect(inside(plot, x, z)).toBe(true)
    expect(z).toBeGreaterThan(9)
    expect(z).toBeLessThan(150 - 15 - 13)
  }
  expect(g.way!.at(-1)![1]).toBe(150)
  expect(lay(g.outline, [street, lane(...g.way!)], [shop, other], [[0, 0]]).stalls.length).toBeGreaterThan(14)
  // no room, no lot
  expect(guess({ x: 0, z: 0, turn: 0, w: 100 }, rect(-80, -100, 160, 120), [shop], [street], () => false)).toBeNull()
})
