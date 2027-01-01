import { afterEach, beforeEach, expect, it } from 'vitest'
import { BUNDS, CAVE, DARK, daylit, HANDS, inCave, inDark, lead, MOUTH, painted, PICTURE, PLOTS, side, type Spot3, TO_SEE, WAY, caveSolids, PIT } from './cave'
import { MAROS } from '../story/cavestop'
import { landmark } from '../earth/landmarks'
import type { Point } from '../home/plan'
import { addGround, dropLot, startWalk, walk, type Walker } from '../play/walk'

/** Out at sea, where nothing else stands. */
const SPOT = { x: 9000, z: 9000, turn: 0 }
beforeEach(() => addGround('cave', caveSolids(), SPOT, { open: PIT, under: [] }))
afterEach(() => dropLot('cave'))
const from = ([x, y, z]: Spot3): Walker => ({ ...startWalk(), x: SPOT.x + x, z: SPOT.z + z, y, vx: 0, vy: 0, vz: 0 })
const here = (w: Walker): Spot3 => [w.x - SPOT.x, w.y, w.z - SPOT.z]
function go(w: Walker, points: Point[], near = 1.4) {
  for (const [u, v] of points) {
    let time = 0
    while (Math.hypot(w.x - SPOT.x - u, w.z - SPOT.z - v) > near) {
      walk(w, { forward: 1, right: 0, yaw: Math.atan2(w.x - SPOT.x - u, w.z - SPOT.z - v), run: false, jump: false }, 1 / 30)
      if ((time += 1 / 30) > 90) throw new Error(`stuck at ${here(w).map((n) => n.toFixed(1))} on the way to ${u}, ${v}`)
    }
  }
  return w
}
const prop = (id: string) => MAROS.props.find((p) => p.id === id)!

it('can be walked from the field to the last of the hands and back, without a jump', () => {
  const w = go(from([0, 0.5, 200]), [[0, 120], [-7, 40], [-7, -60], ...WAY.map(([x, , z]): Point => [x, z])])
  expect(inDark(...([here(w)[0], here(w)[2], w.y] as const))).toBe(true)
  expect(w.y).toBeCloseTo(CAVE, 0)
  for (const id of [...TO_SEE, 'picture']) {
    const p = prop(id)
    go(w, [[p.x, p.z + 5]])
    const [x, y, z] = here(w)
    expect([id, Math.hypot(x - p.x, z - p.z) < 8, Math.abs(y - p.y!) < 7]).toEqual([id, true, true])
  }
  go(w, [...WAY].reverse().map(([x, , z]): Point => [x, z]))
  expect(w.y).toBeLessThan(2)
})
it('is led there, and out again, by what it is told to go to first', () => {
  for (const [start, end] of [[[0, 0, 200], [-50, -312, CAVE]], [[-60, CAVE, -312], [40, 232]], [[120, -1.1, -40], [0, -243, CAVE]]] as [Spot3, [number, number, number?]][]) {
    const w = from(start)
    for (let i = 0; i < 40; i++) { const to = lead(here(w), end); go(w, [[to[0], to[1]]], 2.5); if (to[0] === end[0] && to[1] === end[1]) break }
    const [x, y, z] = here(w)
    expect(Math.hypot(x - end[0], z - end[1])).toBeLessThan(4)
    expect(Math.abs(y - (end[2] ?? 0))).toBeLessThan(2)
  }
})
it('lets whoever wades through the field get out of it on every side', () => {
  for (const p of PLOTS) {
    const w = from([(p.x0 + p.x1) / 2, -1, (p.z0 + p.z1) / 2])
    go(w, [[(p.x0 + p.x1) / 2, 210]])
    expect(w.y).toBeGreaterThan(-0.2)
  }
  expect(BUNDS.flat(2).every(Number.isFinite)).toBe(true)
})
it('is as dark as a room without a window where the hands are, and light where one comes in', () => {
  expect(daylit(0, MOUTH.z - 4)).toBeGreaterThan(0.9)
  for (const h of HANDS) { const [x, , z] = painted(h.s, h.y); expect(daylit(x, z)).toBe(0) }
  // and nobody looks from there into the light
  expect(daylit(-42, -313)).toBe(0)
  expect([inCave(0, -260, CAVE), inCave(0, -260, 0), inCave(0, 0, 0), inDark(0, -260, CAVE)]).toEqual([true, false, false, false])
})
it('has hands from the height of a knee to where somebody had to be lifted, and none that hides one of those to look at', () => {
  const high = HANDS.map((h) => h.y)
  expect(HANDS.length).toBeGreaterThan(48)
  expect([Math.min(...high) < 2.4, Math.max(...high) > 8]).toEqual([true, true])
  expect(HANDS.filter((h) => h.id).map((h) => h.id).sort()).toEqual([...TO_SEE].sort())
  // all of it on the wall, where it still is one
  for (const h of HANDS) { expect(Math.abs(painted(h.s, h.y)[0] - (DARK.x - h.s))).toBeLessThan(0.05); expect(h.y + h.size).toBeLessThan(DARK.high * 0.74) }
  for (const h of HANDS) if (Math.abs(h.s - PICTURE.s) < PICTURE.wide / 2) expect(Math.abs(h.y - PICTURE.y)).toBeGreaterThan(PICTURE.high / 2)
  // the wall is no higher than its roof, and stands in front of one
  expect(side(DARK, Math.PI, 0.5)[2]).toBeLessThan(DARK.z - 10)
})
it('stands where the map has a wall of rock behind it', () => {
  const l = landmark('maros')
  expect([Math.round(l.lat), Math.round(l.lon), l.turn]).toEqual([-5, 120, 90])
})
