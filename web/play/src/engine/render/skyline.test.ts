import { expect, it } from 'vitest'
import { PerspectiveCamera, Vector3 } from 'three'
import { startSkyline, wedgeOf, within } from './skyline'

const box = (x0: number, z0: number, x1: number, z1: number, high: number) => ({ x0, z0, x1, z1, high })
const ring = (x0: number, z0: number, x1: number, z1: number) => [x0, z0, x1, z0, x1, z1, x0, z1]
const from = (...walls: [number[], number][]) => { const s = startSkyline(); s.from(0, 5, 0); for (const [q, high] of walls) s.wall(q, high, 0, 0); return s }

it('hides what is low enough right behind a house, whichever way one looks', () => {
  for (const turn of [0, 1, 2, 3]) {
    const put = ([x0, z0, x1, z1]: number[]) => { let c = [x0, z0, x1, z1]; for (let i = 0; i < turn; i++) { const [a, b, d, e] = c; c = [-e, a, -b, d] } return c as [number, number, number, number] }
    const s = from([ring(...put([30, -30, 60, 30])), 25])
    expect(s.hides(box(...put([200, -40, 260, 40]), 30), 0, 0)).toBe(true)
    expect(s.hides(box(...put([200, -40, 260, 40]), 200), 0, 0)).toBe(false) // a tower
    expect(s.hides(box(...put([200, -40, 260, 400]), 30), 0, 0)).toBe(false) // it comes out at the side
  }
})
it('sees through a gap between two houses, but not between two that share a wall', () => {
  const far = box(300, -20, 340, 20, 20)
  expect(from([ring(40, -50, 60, -1), 30], [ring(40, 1, 60, 50), 30]).hides(far, 0, 0)).toBe(false)
  for (const at of [-7.3, 0, 0.013, 3.9]) expect(from([ring(40, -50, 60, at), 30], [ring(40, at, 60, 50), 30]).hides(far, 0, 0)).toBe(true)
})
it('hides nothing from somebody who stands over it or inside', () => {
  const s = startSkyline()
  s.from(0, 200, 0)
  s.wall(ring(30, -300, 60, 300), 25, 0, 0)
  expect(s.hides(box(2000, -40, 2060, 40, 20), 0, 0)).toBe(false)
  s.from(0, 5, 0)
  s.wall(ring(-10, -10, 10, 10), 25, 0, 0)
  expect(s.hides(box(200, -4, 206, 4, 20), 0, 0)).toBe(false)
  expect(s.hides(box(-5, -5, 5, 5, 0), 0, 0)).toBe(false)
})
it('never hides what a look from corner to corner can see', () => {
  let seed = 7
  const roll = (a: number, b: number) => { seed = (seed * 16807) % 2147483647; return a + (seed / 2147483647) * (b - a) }
  let hidden = 0
  for (let n = 0; n < 400; n++) {
    const houses = Array.from({ length: 14 }, () => { const [x, z] = [roll(-250, 250), roll(-250, 250)]; return { q: ring(x, z, x + roll(20, 120), z + roll(20, 120)), high: roll(10, 60) } }).filter(({ q }) => !(q[0] < 2 && q[2] > -2 && q[1] < 2 && q[5] > -2))
    const s = startSkyline()
    s.from(0, 5, 0)
    for (const h of houses) s.wall(h.q, h.high, 0, 0)
    const [x, z] = [roll(300, 500) * (roll(0, 1) < 0.5 ? -1 : 1), roll(-500, 500)]
    const b = box(x, z, x + 60, z + 60, roll(5, 60))
    if (Math.min(Math.abs(b.x0), Math.abs(b.x1)) < 380 || !s.hides(b, 0, 0)) continue
    hidden++
    // rays to many spots on the box: each has to run into a house
    for (let i = 0; i <= 12; i++) for (let j = 0; j <= 12; j++) for (const y of [0, b.high]) {
      const [u, w] = [b.x0 + 5 * i, b.z0 + 5 * j]
      const blocked = houses.some(({ q, high }) => { for (let k = 1; k < 4000; k++) { const t = k / 4000; const [a, c] = [u * t, w * t]; if (a > q[0] && a < q[2] && c > q[1] && c < q[5]) if (5 + (y - 5) * t <= high + 0.01) return true } return false })
      expect(blocked).toBe(true)
    }
  }
  expect(hidden).toBeGreaterThan(20)
}, 60_000)
it('knows from above what a camera may see, wherever it looks', () => {
  let seed = 5
  const roll = (a: number, b: number) => { seed = (seed * 16807) % 2147483647; return a + (seed / 2147483647) * (b - a) }
  let [seen, out, all] = [0, 0, 0]
  for (let n = 0; n < 300; n++) {
    const camera = new PerspectiveCamera(roll(30, 90), roll(0.5, 2.6), 0.2, 4000)
    camera.rotation.set(roll(-1.5, 1.5), roll(-4, 4), roll(-0.3, 0.3), 'YXZ')
    camera.updateMatrixWorld()
    const p = camera.projectionMatrix.elements
    const view = wedgeOf([-1 / p[0], 1 / p[0]], [-1 / p[5], 1 / p[5]], camera.matrixWorld.elements)
    if (!view) { all++; continue }
    for (let i = 0; i < 200; i++) {
      const at = new Vector3(roll(-500, 500), roll(-200, 200), roll(-500, 500))
      const there = at.clone().project(camera)
      const visible = Math.abs(there.x) <= 1 && Math.abs(there.y) <= 1 && at.clone().applyMatrix4(camera.matrixWorldInverse).z < 0
      if (visible) { seen++; expect(within(view, at.x, at.z, 0)).toBe(true) } else if (!within(view, at.x, at.z, 0)) out++
    }
  }
  expect(seen).toBeGreaterThan(1000)
  expect(out).toBeGreaterThan(10_000)
  expect(all).toBeGreaterThan(20) // it looks far up or down
})
