import { expect, test } from 'vitest'
import type { Point } from '../home/plan'
import { wallsOf } from './walls'

/** Upright walls along some corners, closed if the last one is the first. */
function fence(line: Point[], high: number, roof = false) {
  const corners: number[] = []
  const triangles: number[] = []
  line.slice(1).forEach((b, i) => {
    const [a, n] = [line[i], corners.length / 3]
    corners.push(a[0], 0, a[1], b[0], 0, b[1], b[0], high, b[1], a[0], high, a[1])
    triangles.push(n, n + 1, n + 2, n, n + 2, n + 3)
  })
  if (roof) { const n = corners.length / 3; for (const [x, z] of line.slice(0, 4)) corners.push(x, high, z); triangles.push(n, n + 1, n + 2, n, n + 2, n + 3) }
  return { corners: Float32Array.from(corners), triangles: Uint32Array.from(triangles) }
}
const at = (all: ReturnType<typeof wallsOf>, x: number, z: number) => all.find(({ outline: [a, , c] }) => x > a[0] && x < c[0] && z > a[1] && z < c[1])

test('a tower is solid up to its roof, and nothing around it is', () => {
  const all = wallsOf([fence([[-50, -50], [50, -50], [50, 50], [-50, 50], [-50, -50]], 400, true)])
  expect(at(all, 0, 0)?.high).toBe(400)
  expect(at(all, 48, 0)?.high).toBe(400)
  expect(at(all, 56, 0)).toBeUndefined()
  expect(all.length).toBeLessThan(10)
})
test('one goes in where there is a way in, and under what is high enough', () => {
  const gate = wallsOf([fence([[10, 50], [50, 50], [50, -50], [-50, -50], [-50, 50], [-10, 50]], 30)])
  expect(at(gate, 0, 51)).toBeUndefined()
  expect(at(gate, 0, 0)).toBeUndefined()
  expect(at(gate, 30, 51)).toBeDefined()
  const roof = { corners: Float32Array.of(-50, 20, -50, 50, 20, -50, 50, 20, 50, -50, 20, 50), triangles: Uint32Array.of(0, 1, 2, 0, 2, 3) }
  expect(wallsOf([roof])).toEqual([])
  expect(wallsOf([])).toEqual([])
})
