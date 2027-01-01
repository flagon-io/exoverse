import { describe, expect, it } from 'vitest'
import type { Point } from '../home/plan'
import { longOf, measured, drivable, go, onward, piece, rest, route, setOff, somewhere, turnBack } from './roads'
import { dice } from '../base/rough'
import type { Road } from './tile'

const road = (line: Point[], kind: Road['kind'] = 'street', width = 30): Road => ({ line, kind, width })
// a block of streets over two tiles that don't quite fit, with a dead end
const west = piece([road([[0, 0], [300, 0]]), road([[0, 0], [0, 200], [0, 400]]), road([[0, 400], [300, 400]]), road([[0, 200], [-200, 200]])], [0, 0])
const east = piece([road([[0.4, 0], [200, 0], [200, 400], [0.4, 400.3]])], [300.5, 0.6])
const pieces = [west, east]
/** How far a spot is from the middle of the closest street. */
const away = (x: number, z: number) =>
  Math.min(...pieces.flatMap((p) => p.roads.flatMap(({ line }) => line.slice(1).map((b, i) => {
    const [ax, az, bx, bz] = [line[i][0] + p.at[0], line[i][1] + p.at[1], b[0] + p.at[0], b[1] + p.at[1]]
    const k = Math.max(0, Math.min(1, ((x - ax) * (bx - ax) + (z - az) * (bz - az)) / ((bx - ax) ** 2 + (bz - az) ** 2)))
    return Math.hypot(x - ax - (bx - ax) * k, z - az - (bz - az) * k)
  }))))

describe('streets', () => {
  it('let somebody turn back halfway, and go on from there', () => {
    const line = [piece([road([[0, 0], [100, 0]], 'walk', 6)], [0, 0])]
    const g = setOff(line, [0, 0], true, () => 0)!
    for (let i = 0; i < 100; i++) go(g, line, [], 1 / 20, () => 0)
    const x = g.x
    expect(x).toBeGreaterThan(30)
    turnBack(g, line, () => 0)
    for (let i = 0; i < 60; i++) go(g, line, [], 1 / 20, () => 0)
    expect(g.x).toBeLessThan(x - 10)
    expect(Math.abs(g.z)).toBeLessThan(2)
  })
  it('go on from one tile to the next', () => {
    const on = onward(pieces, [300, 0], drivable).map((s) => s.to.map(Math.round))
    expect(on).toContainEqual([0, 0])
    expect(on).toContainEqual([501, 1])
  })
  it('carry traffic that stays on the road, on its own side, and turns around at a dead end', () => {
    for (let seed = 1; seed <= 6; seed++) {
      const roll = dice(seed)
      const g = setOff(pieces, somewhere(pieces, [0, 0], -1, 900, false, roll)!, false, roll)!
      let [gone, right, count, worst] = [0, 0, 0, 0]
      for (let i = 0; i < 60 * 180; i++) {
        const [x, z] = [g.x, g.z]
        go(g, pieces, [], 1 / 60, roll)
        gone += Math.hypot(g.x - x, g.z - z)
        worst = Math.max(worst, away(g.x, g.z))
        const [dx, dz] = [g.way.to[0] - g.from[0], g.way.to[1] - g.from[1]]
        right += +((g.z - g.from[1]) * dx - (g.x - g.from[0]) * dz > 0)
        count++
      }
      expect(gone).toBeGreaterThan(2500)
      expect(worst).toBeLessThan(16)
      expect(right / count).toBeGreaterThan(0.9)
    }
  })
  it('turn people around where the map ends, instead of losing them', () => {
    const line = [piece([road([[0, 0], [200, 0]])], [0, 0])]
    const g = setOff(line, [0, 0], true, () => 0)!
    let most = 0
    for (let i = 0; i < 60 * 90; i++) {
      // what lay further on has been put away while they were on their way
      const [x, z] = [g.x, g.z]
      go(g, i < 60 ? line : [], [], 1 / 60, () => 0)
      expect(Math.hypot(g.x - x, g.z - z)).toBeLessThan(0.5)
      most = Math.max(most, g.x)
    }
    expect(most).toBeGreaterThan(190)
    expect(most).toBeLessThan(210)
    expect(g.x).toBeLessThan(190)
    expect(Math.abs(g.z)).toBeLessThan(25)
  })
  it('make cars wait for the player as long as it takes, but not forever for each other', () => {
    const line = [piece([road([[0, 0], [600, 0]])], [0, 0])]
    const start = () => setOff(line, [0, 0], false, () => 0)!
    const g = start()
    const wait = (player: boolean) => { for (let i = 0; i < 60 * 14; i++) go(g, line, [{ x: 200, z: 7, r: 3, player }], 1 / 60, () => 0) }
    wait(true)
    expect(g.x).toBeGreaterThan(150)
    expect(g.x).toBeLessThan(192)
    wait(false)
    expect(g.x).toBeGreaterThan(200)
  })
  it('lead the shortest way from one place to another, across tiles', () => {
    const line = route(pieces, [100, 390], [495, 230])
    const far = line.slice(1).reduce((sum, p, i) => sum + Math.hypot(p[0] - line[i][0], p[1] - line[i][1]), 0)
    expect(line.length).toBeGreaterThan(3)
    expect(far).toBeLessThan(600)
    expect(route(pieces, [100, 390], [200, 390])).toHaveLength(4)
    expect(route([], [0, 0], [9, 9])).toEqual([])
  })
  it('know what is left of a way, and who has left it', () => {
    const way: Point[] = [[0, 0], [1000, 0], [1000, 500]]
    expect(rest(way, [400, 20])).toEqual([[400, 20], [400, 0], [1000, 0], [1000, 500]])
    expect(longOf(rest(way, [1000, 300])!)).toBeCloseTo(200)
    expect(rest(way, [400, 300])).toBe(null)
  })
})

describe('a sidewalk that was measured', () => {
  const true_: [number, number][] = [[0, 0], [200, 0]]
  it('lies where it was measured, and leads back to the map past its ends', () => {
    const line = measured([[-300, 5], [500, 5]], true_)
    const at = (x: number) => line.reduce((a, b) => (Math.abs(b[0] - x) < Math.abs(a[0] - x) ? b : a))
    expect(at(100)[1]).toBeCloseTo(0)
    expect(at(-20)[1]).toBeCloseTo(5)
    expect(line.slice(1).every((p, i) => Math.hypot(p[0] - line[i][0], p[1] - line[i][1]) > 100 || Math.abs(p[1] - line[i][1]) < 1)).toBe(true)
  })
  it('leaves all others alone', () => expect(measured([[0, 60], [200, 60]], true_)).toEqual([[0, 60], [200, 60]]))
})
