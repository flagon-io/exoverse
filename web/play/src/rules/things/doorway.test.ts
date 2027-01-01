import { expect, test } from 'vitest'
import { doorway, entered } from './doorway'
import type { V3 } from '../space/planets'

/** Level ground, and a wall across the way at z = -20 that is turned by some angle. */
const room = (turn = 0, wall = true) => ({
  meets: (p: V3, d: V3, most: number) => {
    const n = [Math.sin(turn), Math.cos(turn)]
    const all = [d[1] < 0 ? -p[1] / d[1] : Infinity]
    const to = d[0] * n[0] + d[2] * n[1]
    if (wall && to) all.push(-((p[0] * n[0] + (p[2] + 20) * n[1]) / to))
    const f = Math.min(...all.filter((k) => k > 0))
    return f <= most ? f : null
  },
  floor: () => 0,
})
const EYE: V3 = [0, 5.4, 0]

test('on a wall it hangs flat, looks into the room and stands on the floor', () => {
  for (const turn of [0, 0.5, -0.6]) {
    const d = doorway(EYE, 0, 0, 0.1, room(turn))
    expect(d.wall).toBe(true)
    expect(d.y).toBe(0)
    expect(d.turn).toBeCloseTo(turn, 5)
    // just in front of the wall and not in it
    expect(d.x * Math.sin(turn) + (d.z + 20) * Math.cos(turn)).toBeCloseTo(0.14, 5)
  }
})
test('in the open it stands on the ground, looking at whoever shot it', () => {
  const up = doorway(EYE, 0, Math.PI / 2, 0.4, room(0, false))
  expect(up).toMatchObject({ wall: false, y: 0 })
  expect(up.x).toBeCloseTo(-17)
  expect(Math.sin(up.turn)).toBeCloseTo(1)
  // what one aims at on the ground is where it goes, but never onto one's own feet
  expect(doorway(EYE, 0, 0, -0.25, room(0, false)).z).toBeCloseTo(-5.4 / Math.tan(0.25) + 1.5)
  expect(doorway(EYE, 0, 0, -0.1, room(0, false)).z).toBeCloseTo(-26)
  expect(doorway(EYE, 0, 0, -1.5, room(0, false)).z).toBeCloseTo(-5)
})
test('it hangs in the air for whoever does too, and stops in front of what is too crooked for it', () => {
  expect(doorway([0, 105.4, 0], 100, 0, 0.2, room(0, false)).y).toBe(100)
  const steep = doorway(EYE, 0, 0, 0, room(1.35))
  expect(steep.wall).toBe(false)
  expect(steep.z).toBeGreaterThan(-18)
})
test('one walks into it from the front, and through the open one from behind as well', () => {
  const free = { x: 0, y: 0, z: -10, turn: 0, wall: false }
  expect(entered(free, [0, 0, 0], [0, 0, -5])).toBe(false)
  expect(entered(free, [0, 0, -8], [0, 0, -9.5])).toBe(true)
  // at a run, from one picture to the next
  expect(entered(free, [0, 0, -8], [0, 0, -13])).toBe(true)
  expect(entered(free, [0, 0, -13], [0, 0, -8])).toBe(true)
  expect(entered(free, [4, 0, -8], [4, 0, -10])).toBe(false)
  expect(entered(free, [0, 30, -8], [0, 30, -10])).toBe(false)
  // whoever leans on a wall with a door on it is in it
  expect(entered({ ...free, wall: true }, [0, 0, -8.5], [0, 0, -8.6])).toBe(true)
})
