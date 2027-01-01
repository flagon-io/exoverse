import { describe, expect, it } from 'vitest'
import { BUILD, DELEGATES, fits } from '../story/assembly'
import { CRATES, crook, doorOf, DRIFT, EMPTY, gapAt, GIVEN, goesInto, laid, nextTo, NONE, penguinAt, placeAt, ROUND, route, slides, SPOTS, standing, TABLE, WALLS, wallSolids, wedge, whoFits, WIDE, wind } from './hall'

describe('the room in crates', () => {
  it('has a gap for every wall, whatever one begins with', () => {
    expect(WALLS).toHaveLength(BUILD.length - 2)
    for (const w of WALLS) expect(NONE.filter((_, i) => goesInto(w, i))).toHaveLength(2)
    for (let n = 0; n <= 6; n++) expect(standing(n).filter(Boolean)).toHaveLength(n)
    // the last one always finds one that is free: two walls share an edge, and there are two gaps for it
    for (const last of WALLS) {
      const gaps = [...NONE]
      for (const w of WALLS.filter((o) => o !== last).toReversed()) gaps[gaps.findLastIndex((o, i) => !o && goesInto(w, i))] = w
      expect(gaps.findIndex((o, i) => !o && goesInto(last, i))).toBeGreaterThanOrEqual(0)
    }
  })
  it('lets one in by the door, and nowhere else', () => {
    const all = wallSolids(standing(6))
    const door = standing(6).indexOf('wall1')
    const off = (a: number, b: number) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b)))
    const blocked = (a: number) => all.some(({ outline: [p, q] }) => { const [from, to] = [Math.atan2(...p), Math.atan2(...q)]; return off(from, a) + off(a, to) < off(from, to) + 1e-6 })
    expect(blocked(gapAt(door).a)).toBe(false)
    for (let i = 0; i < 6; i++) if (i !== door) expect(blocked(gapAt(i).a + 0.05)).toBe(true)
  })
  it('blows a wall to the drift, around the hall', () => {
    for (const from of [[-27, 19], [0, 24], [-5, -19], [1, 1]] as [number, number][]) {
      let at = from
      for (let i = 0; i < 1200 && at !== DRIFT; i++) { at = slides(at, 1 / 60); if (i) expect(Math.hypot(...at)).toBeGreaterThan(ROUND) }
      expect(at).toEqual(DRIFT)
    }
    for (let t = 0; t < 60; t += 0.5) expect(Math.hypot(wind(t).x, wind(t).z)).toBeLessThan(4)
  })
})
describe('the table', () => {
  it('has nine edges, and each is another one', () => {
    const lines = Array.from({ length: 9 }, (_, e) => Array.from({ length: 40 }, (_, k) => crook(e, k / 40).toFixed(2)).join())
    expect(new Set(lines).size).toBe(9)
  })
  it('closes: a piece ends where the next one begins', () => {
    const on = (i: number, [x, y]: [number, number]) => { const { a } = placeAt(i); return [x * Math.cos(a) + y * Math.sin(a), y * Math.cos(a) - x * Math.sin(a)] }
    for (let i = 0; i < 9; i++) {
      const [mine, next] = [wedge(i), wedge((i + 1) % 9)]
      const [right, left] = [mine.slice(-41).reverse(), next.slice(0, 41)]
      right.forEach((p, k) => { const [a, b] = [on(i, p), on(i + 1, left[k])]; expect(Math.hypot(a[0] - b[0], a[1] - b[1])).toBeLessThan(1e-6) })
    }
  })
  it('can be laid from any place on, with somebody for each that is left', () => {
    for (let from = 0; from < 9; from++) for (const first of DELEGATES) {
      const all = [...EMPTY]
      expect(fits(all, first.id, from)).toBe(true)
      all[from] = first.id
      while (all.includes(null)) { const at = nextTo(all)[0]; const who = whoFits(all, at); expect(who).not.toBeNull(); all[at] = who }
      expect(new Set(all).size).toBe(9)
    }
    expect(nextTo(laid(9))).toEqual([])
  })
})
describe('what stands around', () => {
  it('leaves room to walk around the hall', () => {
    for (const [x, z, w, , d] of CRATES) expect(Math.hypot(x, z) - Math.hypot(w, d) / 2).toBeGreaterThan(WIDE + 2)
    for (const [x, z] of [SPOTS.heater, SPOTS.stove, SPOTS.board, SPOTS.hark]) { expect(Math.hypot(x, z)).toBeLessThan(ROUND - 1); expect(Math.hypot(x, z)).toBeGreaterThan(TABLE.stand + 1) }
  })
  it('has a penguin that comes to the shoe, and goes again', () => {
    const [x, z] = SPOTS.screw
    const p = penguinAt(GIVEN - 0.1)
    expect(Math.hypot(p.x - x, p.z - z)).toBeLessThan(5)
    expect(Math.hypot(penguinAt(60).x - x, penguinAt(60).z - z)).toBeGreaterThan(20)
    for (let t = 0; t < 40; t += 0.1) expect(penguinAt(t).pace).toBeLessThan(8)
  })
  it('has people walk in by the door, and around the table', () => {
    const door = doorOf(standing(6))
    const from: [number, number][] = [[9, 25], [-22, -9], [20, -26], [0, 30]]
    for (const a of from) for (let i = 0; i < 9; i++) {
      const p = placeAt(i, 9.4)
      const way = [a, ...route(a, [p.x, p.z], door)]
      expect(way.at(-1)).toEqual([p.x, p.z])
      for (let n = 0; n + 1 < way.length; n++) for (let k = 0; k <= 1; k += 0.02) {
        const [x, z] = [0, 1].map((c) => way[n][c] + (way[n + 1][c] - way[n][c]) * k)
        const r = Math.hypot(x, z)
        expect(r).toBeGreaterThan(TABLE.r + 1)
        // where the wall is, there is the door
        if (Math.abs(r - ROUND) < 0.3) expect(Math.abs(Math.atan2(Math.sin(Math.atan2(x, z) - door), Math.cos(Math.atan2(x, z) - door)))).toBeLessThan(0.1)
      }
    }
  })
})
