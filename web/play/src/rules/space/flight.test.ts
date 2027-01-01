import { describe, expect, it } from 'vitest'
import { basis, carve, earthAt, jerk, leans, placeAt, pull, speedAt, stepsAt, turning, wheel, type Stand } from './flight'
import { sides, step, toEarth, frameOf } from '../base/geo'
import { RADIUS } from '../base/ball'

const at: Stand = { tile: [20_000, 25_000], turn: 7, high: 100 } // somewhere at sea
const dot = (a: number[], b: number[]) => a.reduce((s, v, i) => s + v * b[i], 0)
describe('flight', () => {
  it('finds the way back to where it was', () => {
    for (const [e, s] of [[0.25, 0.5], [900.5, -300.25], [-19_000.5, 2000]]) {
      const { lat, lon } = earthAt(at, e, s)
      const [p, q] = stepsAt(at, lat, lon)
      expect(p).toBeCloseTo(e, 5)
      expect(q).toBeCloseTo(s, 5)
    }
  })
  it('lays the plan on the globe the way the map has it', () => {
    const t = step(at.tile, 0, 0)!
    const [east, south] = sides(t, at.turn)
    const a = earthAt(at, 0, 0)
    const { right, down, up } = basis(a.lat, a.lon, at.turn)
    expect(dot(right, down)).toBeCloseTo(0, 9)
    expect(dot(right, up)).toBeCloseTo(0, 9)
    for (const [spot, v] of [[east, earthAt(at, 1, 0)], [south, earthAt(at, 0, 1)], [[500, 300], toEarth(frameOf(t, at.turn), [500, 300])]] as const) {
      const d = placeAt(v.lat, v.lon, 0).map((n, i) => n - up[i] * RADIUS)
      expect(Math.abs(dot(d, right) - spot[0])).toBeLessThan(12)
      expect(Math.abs(dot(d, down) - spot[1])).toBeLessThan(12)
    }
  })
  it('is slow over a garden and quick between worlds', () => {
    expect(speedAt(5, false)).toBeLessThan(50)
    expect(speedAt(1e9, true)).toBeGreaterThan(1e9)
  })
  it('goes where the nose points, and does not slide on', () => {
    let v: [number, number, number] = [100, 0, 0]
    for (let i = 0; i < 15; i++) v = carve(v, [0, 0, -100], 1 / 60)
    expect(Math.abs(v[0])).toBeLessThan(12)
    expect(v[2]).toBeLessThan(-40)
    // and just as well on a slow computer
    const slow = carve([100, 0, 0], [0, 0, -100], 0.25)
    slow.forEach((n, i) => expect(n).toBeCloseTo(v[i], 6))
    for (let i = 0; i < 240; i++) v = carve(v, [0, 0, 0], 1 / 60)
    expect(Math.hypot(...v)).toBeLessThan(0.01)
  })
})
describe('the wheel', () => {
  it('turns by just as much as the hand said, at any frame rate, and then stops', () => {
    for (const fps of [30, 60, 144]) {
      const w = wheel()
      let [a, b] = [0, 0]
      for (let i = 0; i < fps; i++) {
        if (i < fps / 10) pull(w, 0.4 / Math.ceil(fps / 10), -0.2 / Math.ceil(fps / 10))
        const [x, y] = turning(w, 1 / fps)
        // never back again
        expect(x).toBeGreaterThanOrEqual(0)
        expect(y).toBeLessThanOrEqual(0)
        a += x
        b += y
      }
      expect(a).toBeCloseTo(0.4, 2)
      expect(b).toBeCloseTo(-0.2, 2)
      expect(turning(w, 1 / fps)[0]).toBeLessThan(1e-4)
    }
  })
  it('is there within a quarter of a second', () => {
    const w = wheel()
    pull(w, 0.3, 0)
    let a = 0
    for (let i = 0; i < 15; i++) a += turning(w, 1 / 60)[0]
    expect(a).toBeGreaterThan(0.26)
  })
  it('leans into the turn, nose first', () => {
    const l = leans(1, 0)
    expect(l.yaw).toBeGreaterThan(0)
    expect(l.bank).toBeGreaterThan(0)
    expect(leans(-1, 0).bank).toBe(-l.bank)
  })
  it('tells a hiccup of the mouse from a fast hand', () => {
    expect(jerk(700, 12)).toBe(true)
    expect(jerk(160, 5)).toBe(false)
    expect(jerk(260, 90)).toBe(false)
  })
})
