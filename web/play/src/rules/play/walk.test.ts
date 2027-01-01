import { describe,expect,it } from 'vitest'
import { HIGH,lifted } from '../things/pack'
import { startWalk,walk,type Walker } from './walk'

const still = { forward: 0, right: 0, yaw: 0, run: false, jump: false }

/** Every door of the house open, the garage closed. */
const doors = (id: string) => id.startsWith('door.')

/** Walks in straight lines through some points, as a player would, and fails if anything is in the way. */
function route(w: Walker, points: [x: number, z: number][]) {
  for (const [x, z] of points) {
    let time = 0
    while (Math.hypot(w.x - x, w.z - z) > 0.35) {
      walk(w, { ...still, forward: 1, yaw: Math.atan2(w.x - x, w.z - z) }, 1 / 60, doors)
      if ((time += 1 / 60) > 15) throw new Error(`stuck at ${w.x.toFixed(1)}, ${w.y.toFixed(1)}, ${w.z.toFixed(1)} on the way to ${x}, ${z}`)
    }
  }
  for (let i = 0; i < 60; i++) walk(w, still, 1 / 60, doors)
  return w
}

describe('walking', () => {
  it('goes from the driveway through the side gate, which stands open', () => {
    expect(route(startWalk(), [[46, 60], [55, 48], [55, 36], [55, 18]]).z).toBeLessThan(19)
  })
  it('jumps and lands', () => {
    const w = startWalk()
    let top = 0
    for (let i = 0; i < 90; i++) {
      walk(w, { ...still, jump: i === 0 }, 1 / 60)
      top = Math.max(top, w.y)
    }
    expect(top).toBeGreaterThan(2.5)
    expect(w.y).toBe(0)
  })
})

it.each(HIGH)('a jetpack lifts anybody as high as it reaches, %i feet, and lets them down from higher up', (high) => {
  let [up, over] = [-20, high * 0.4]
  for (let i = 0; i < 60 * 120; i++) { over += (up = lifted(up, over, 1 / 60, high)) / 60; expect(over).toBeLessThan(high + 1) }
  expect(over).toBeGreaterThan(high - 1)
  // off a roof, with nothing below for a long way
  ;[up, over] = [0, high + 200]
  for (let i = 0; i < 60 * 5; i++) over += (up = lifted(up, over, 1 / 60, high)) / 60
  expect(up).toBeLessThan(-9)
  expect(up).toBeGreaterThan(-11)
})

describe('waking up in a home of several', () => {
  it('has a place for each of them, and none inside another', () => {
    const all = Array.from({ length: 8 }, (_, n) => startWalk(n))
    for (const [i, a] of all.entries()) for (const b of all.slice(i + 1)) expect(Math.hypot(a.x - b.x, a.z - b.z)).toBeGreaterThan(2.9)
  })
})
