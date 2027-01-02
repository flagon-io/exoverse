import { describe, expect, it } from 'vitest'
import { agreed, CELL, EARTHY, grade, heightOn, type Lattice, steepAt, steepOn, steepsIn, walls, worked } from './grading'
import type { Point } from '../home/plan'
import type { Road } from './tile'

const land = (high: (x: number, z: number) => number, at: Point = [-480, -480], across = 61, down = 61): Lattice => ({ at, across, down, high: Float32Array.from({ length: across * down }, (_, k) => high(at[0] + (k % across) * CELL, at[1] + Math.floor(k / across) * CELL)) })
const street = (line: Point[], kind: Road['kind'] = 'street', width = 30): Road => ({ line, width, kind })
const lay = (l: Lattice, roads: Road[]) => worked(l, grade(l, roads))
const free = () => true

describe('streets in the land', () => {
  it('leaves level land as it is', () => {
    const l = land(() => 7)
    expect(Math.max(...lay(l, [street([[-400, 0], [400, 30]])]).high.map((h) => Math.abs(h - 7)))).toBeLessThan(1e-4)
  })
  it('is level from side to side along a slope, whichever way it runs', () => {
    for (const a of [0, 0.4, 0.785, 1.2, 1.571, 2.5]) {
      const [c, s] = [Math.cos(a), Math.sin(a)]
      const l = lay(land((x, z) => (-s * x + c * z) * 0.4), [street([[-400 * c, -400 * s], [400 * c, 400 * s]])])
      for (let u = -250; u < 250; u += 7) for (const v of [-20, -15, -6, 6, 15, 20]) expect(Math.abs(heightOn(l, c * u - s * v, s * u + c * v) - heightOn(l, c * u, s * u))).toBeLessThan(0.05)
    }
  })
  it('goes up a hill with it, and over a step without climbing it like a wall', () => {
    const hill = lay(land((x) => x * 0.25), [street([[-400, 3], [400, 3]])])
    for (let x = -200; x < 200; x += 13) expect(heightOn(hill, x, 3)).toBeCloseTo(x * 0.25, 1)
    const step = lay(land((x) => (x < 0 ? 0 : 40)), [street([[-400, 3], [400, 3]])])
    let most = 0
    for (let x = -200; x < 200; x += 8) most = Math.max(most, (heightOn(step, x + 8, 3) - heightOn(step, x, 3)) / 8)
    expect(most).toBeLessThan(0.45)
  })
  it('keeps two streets that run one above the other on their own levels', () => {
    const l = lay(land((_, z) => Math.max(0, Math.min(40, z))), [street([[-400, -40], [400, -40]]), street([[-400, 80], [400, 80]])])
    expect(heightOn(l, 0, -25)).toBeCloseTo(heightOn(l, 0, -50), 1)
    expect(heightOn(l, 0, 65)).toBeCloseTo(heightOn(l, 0, 90), 1)
    expect(heightOn(l, 0, 80) - heightOn(l, 0, -40)).toBeGreaterThan(30)
  })
  it('comes out the same in two tiles that share an edge', () => {
    const bumps = (x: number, z: number) => 30 * Math.sin(x / 90) * Math.cos(z / 70) + x * 0.1
    const roads = [street([[-460, 10], [-60, -30], [300, 40]]), street([[10, -400], [-10, 400]], 'main', 46)]
    const [a, b] = [lay(land(bumps, [-640, -320], 49, 41), roads), lay(land(bumps, [-320, -320], 41, 41), roads)]
    for (let j = 10; j < 31; j++) for (let x = -96; x <= -80; x += CELL) expect(heightOn(a, x, -320 + j * CELL)).toBeCloseTo(heightOn(b, x, -320 + j * CELL), 2)
  })
  it('leaves alone what is held', () => {
    const l = { ...land((_, z) => z * 0.4), held: new Uint8Array(61 * 61).fill(1) }
    expect(lay(l, [street([[-400, 0], [400, 0]])]).high).toEqual(l.high)
  })
})
describe('how steep it is', () => {
  it('goes by the steepest triangle, not by the mean', () => {
    const l = land((x) => (x < 0 ? 0 : 16))
    expect(steepAt(l.high, 61, 61, 29, 30)).toBeCloseTo(1)
    expect(steepAt(l.high, 61, 61, 27, 30)).toBe(0)
    expect(steepOn(land((x, z) => x * 0.3 + z * 0.4), 5, 9)).toBeCloseTo(0.5, 4)
  })
})
describe('retaining walls', () => {
  const cliff = land((_, z) => (z < 48 ? 0 : z > 64 ? -30 : -30 * ((z - 48) / 16)))
  const road = [street([[-300, 0], [300, 0]])]
  it('stands where the land falls away beside a street, all along it', () => {
    const l = lay(cliff, road)
    const [w, ...more] = walls(l, road, free)
    expect(more).toHaveLength(0)
    expect(w.above).toBe(true)
    expect(w.foot.length).toBeGreaterThan(45)
    w.foot.forEach((p, i) => {
      expect(w.high[i] - w.low[i]).toBeGreaterThan(26)
      expect(Math.abs(w.high[i] - heightOn(l, p[0], 0))).toBeLessThan(1.5)
    })
  })
  it('holds up a hill that a street is cut into', () => {
    const l = lay(land((_, z) => (z < 48 ? 0 : 20)), road)
    const [w] = walls(l, road, free)
    expect(w.above).toBe(false)
    expect(w.foot[5][1]).toBeLessThan(w.crest[5][1])
  })
  it('needs none for a bank, and none where a house stands in it', () => {
    expect(walls(lay(land((_, z) => -Math.max(0, z - 40) * 0.45), road), road, free)).toHaveLength(0)
    expect(walls(lay(cliff, road), road, () => false)).toHaveLength(0)
  })
})

describe('streets as people build them', () => {
  /** A town as the server hands it out where the heights come from space: hills, and nothing steeper than it lets through. */
  const town = (x: number, z: number) => 30 * Math.sin(x / 260) + 22 * Math.cos(z / 230) + 0.05 * x
  const streets = [street([[-460, -20], [460, 60]], 'main', 40), street([[30, -460], [-40, 460]]), street([[-460, 260], [460, 230]], 'street', 30)]
  const got = lay({ ...land(town), guess: true }, streets)
  it('are level from side to side, and climb no more than a street does', () => {
    let [lean, climb] = [0, 0]
    for (const { line: [[a, b], [c, d]], width } of streets) {
      const long = Math.hypot(c - a, d - b)
      const [dx, dz] = [(c - a) / long, (d - b) / long]
      for (let u = 60; u < long - 60; u += 4) {
        const [x, z] = [a + dx * u, b + dz * u]
        // where two of them cross, one of them has to lean the way the other climbs
        const crossing = streets.filter(({ line: [[p, q], [r, s]], width: w }) => Math.abs((x - p) * (s - q) - (z - q) * (r - p)) / Math.hypot(r - p, s - q) < w / 2 + 30).length > 1
        const h = (v: number) => heightOn(got, x - dz * v, z + dx * v)
        if (!crossing) lean = Math.max(lean, Math.abs(h(width / 2) - h(-width / 2)) / width)
        climb = Math.max(climb, Math.abs(heightOn(got, x + dx * 8, z + dz * 8) - heightOn(got, x - dx * 8, z - dz * 8)) / 16)
      }
    }
    expect(lean).toBeLessThan(0.03)
    expect(climb).toBeLessThan(0.25)
  })
  it('meet at one height, without a step', () => {
    const [x, z] = [-4, 20]
    for (let r = 0; r < 60; r += 4) for (let a = 0; a < 6.28; a += 0.4) {
      const at = (q: number) => heightOn(got, x + Math.cos(a) * q, z + Math.sin(a) * q)
      expect(Math.abs(at(r + 4) - at(r)) / 4).toBeLessThan(0.3)
    }
  })
  it('have a bank beside them, and neither rock nor a wall', () => {
    for (let j = 4; j < got.down - 4; j++) for (let i = 4; i < got.across - 4; i++) expect(steepAt(got.high, got.across, got.down, i, j)).toBeLessThan(EARTHY)
    expect(walls(got, streets, () => true)).toEqual([])
  })
  it('start out as high as the ground of a landmark, and climb evenly from there', () => {
    const pad = (x: number, z: number) => Math.abs(x) < 150 && Math.abs(z) < 150
    const l = land((x, z) => (pad(x, z) ? 0 : Math.min(45, Math.max(0, Math.hypot(Math.max(0, Math.abs(x) - 150), Math.max(0, Math.abs(z) - 150)) * 0.29))))
    l.held = Uint8Array.from(l.high, (_, k) => +pad(-480 + (k % 61) * CELL, -480 + Math.floor(k / 61) * CELL))
    const up = lay(l, [street([[-100, 0], [460, 0]], 'main', 40)])
    for (let x = 0; x < 400; x += 8) expect(Math.abs(heightOn(up, x + 16, 0) - heightOn(up, x, 0)) / 16).toBeLessThan(0.33)
  })
  it('have no short piece of wall beside them', () => {
    // a drop of 20 feet that is only 50 feet long
    const l = land((x, z) => (Math.abs(x) < 25 && z > 40 ? -20 : 0))
    expect(walls(lay(l, [street([[-460, 0], [460, 0]])]), [street([[-460, 0], [460, 0]])], () => true)).toEqual([])
  })
})

describe('level ground', () => {
  it('is one level where something small reaches into something large', () => {
    const [big, small, off] = agreed([{ x: 0, z: 0, half: 330, deep: 280, soft: 70, high: -3 }, { x: 290, z: -250, half: 30, deep: 25, turn: 5, soft: 70, high: 50 }, { x: 900, z: 0, half: 30, deep: 30, soft: 70, high: 50 }])
    expect([big.high, small.high, off.high]).toEqual([-3, -3, 50])
    const row = [0, 30, 60].map((x) => ({ x, z: 0, half: 32, deep: 40, soft: 70, high: x / 5 }))
    expect(agreed(row)).toEqual(row)
  })
})

it('says how steep many corners are, the same as for each by itself', () => {
  const [n, m] = [23, 17]
  const high = Float32Array.from({ length: n * m }, (_, k) => Math.sin(k * 12.9898) * 9 + Math.cos(k * 0.3) * 20)
  const out = new Uint8Array(n * m)
  steepsIn(out, high, n, m, [0, 0, n - 1, m - 1], 2)
  for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) expect(out[j * n + i]).toBe(Math.floor(Math.min(255, steepAt(high, n, m, i, j) * 127.5)))
})
