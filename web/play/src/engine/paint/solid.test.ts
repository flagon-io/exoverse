import { Color } from 'three'
import { expect, it } from 'vitest'
import type { Point } from '@/rules/home/plan'
import { coated, facesOf, neon, PRIMER, Solid } from './solid'

const C = new Color('#fff')
const square: Point[] = [[0, 0], [4, 0], [4, 4], [0, 4]]
for (const [name, outline] of [['one way', square], ['the other way', [...square].reverse()]] as const) {
  it(`turns a floor to the sky, drawn ${name} around`, () => {
    const s = new Solid()
    s.flat(outline, () => 1, C)
    const { normals } = s.arrays()
    for (let i = 1; i < normals.length; i += 3) expect(normals[i]).toBe(1)
  })
  it(`turns every side of a block outwards, drawn ${name} around`, () => {
    const s = new Solid()
    s.prism(outline, 0, 4, C)
    const { points, normals } = s.arrays()
    for (let i = 0; i < points.length; i += 9) {
      const mid = [0, 1, 2].map((k) => (points[i + k] + points[i + 3 + k] + points[i + 6 + k]) / 3 - 2)
      expect(mid[0] * normals[i] + mid[1] * normals[i + 1] + mid[2] * normals[i + 2]).toBeGreaterThan(0)
    }
  })
}

it('paints over a shape in primer as if it had been drawn in that color', () => {
  const [paint, lamp] = [new Color('#4f8fc4'), neon('#fff1cf', 1.5)]
  const drawn = (color: Color) => { const s = new Solid(); s.prism(square, 0, 4, color); s.prism(square, 5, 6, lamp); s.prism(square, 7, 8, C, color); return facesOf(s.arrays()) }
  const [bare, want] = [drawn(PRIMER), drawn(paint)]
  const got = coated(bare, paint)
  for (const name of ['position', 'normal', 'color']) expect([...got.getAttribute(name).array]).toEqual([...want.getAttribute(name).array])
  // what was there stays in primer, for the next color, and what has none needs no second copy
  expect(bare.getAttribute('color').array).toContain(-1)
  const plain = drawn(lamp)
  expect(coated(plain, paint)).toBe(plain)
})
