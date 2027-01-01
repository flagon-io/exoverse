import { describe, expect, it } from 'vitest'
import type { Point } from '../home/plan'
import { go, type Halt, onward, drivable, piece, setOff } from './roads'
import { crossings, ROUND, shows, type Sign } from './signals'
import type { Road } from './tile'

const road = (line: Point[], width = 30, more: Partial<Road> = {}): Road => ({ line, kind: width > 34 ? 'main' : 'street', width, ...more })
const anywhere = () => true
const cross = [road([[-400, 0], [0, 0], [400, 0]], 52), road([[0, -400], [0, 0], [0, 400]])]
const light = (x: number, z: number): Sign => ({ at: [x, z], kind: 'lights' })
const stop = (x: number, z: number, all?: true): Sign => ({ at: [x, z], kind: 'stop', ...(all && { all }) })

describe('traffic lights', () => {
  it('stand for everybody who comes to a crossing, wherever the map has its dots', () => {
    for (const signs of [[light(0, 0)], [light(-60, 0), light(60, 0), light(0, 50), light(0, -50)]]) {
      const [c, ...more] = crossings(cross, signs, anywhere)
      expect(more).toEqual([])
      expect(c.arms).toHaveLength(4)
      for (const a of c.arms) {
        // one stops before the crossing and looks at it, and the pole is on the other side and beside every street
        expect(a.at[0] * a.way[0] + a.at[1] * a.way[1]).toBeLessThan(-20)
        expect(a.pole[0] * a.way[0] + a.pole[1] * a.way[1]).toBeGreaterThan(15)
        expect(Math.abs(a.pole[0])).toBeGreaterThan(15)
        expect(Math.abs(a.pole[1])).toBeGreaterThan(26)
      }
    }
  })
  it('never let two streets go at once, and both streets go at some time', () => {
    const [{ arms }] = crossings(cross, [light(0, 0)], anywhere)
    const [ew, ns] = [0, 1].map((k) => arms.filter((a) => Math.abs(a.way[k]) > 0.9))
    const seen = new Set<string>()
    for (let t = 0; t < ROUND; t += 0.25) {
      const [a, b] = [ew, ns].map((all) => { const s = new Set(all.map((x) => shows(x.late, t))); expect(s.size).toBe(1); return [...s][0] })
      expect(a === 'red' || b === 'red').toBe(true)
      seen.add(`${a} ${b}`)
    }
    expect(seen).toContain('green red')
    expect(seen).toContain('red green')
    expect(seen).toContain('red red')
  })
  it('make one crossing of a wide street in two halves, and nobody comes out of its middle', () => {
    const roads = [road([[-400, 20], [0, 20], [400, 20]], 30, { one: 1 }), road([[-400, -20], [0, -20], [400, -20]], 30, { one: -1 }), road([[0, -400], [0, -20], [0, 20], [0, 400]])]
    const all = crossings(roads, [light(0, 20), light(0, -20)], anywhere)
    expect(all).toHaveLength(1)
    expect(all[0].arms.map((a) => a.way.map(Math.round).join()).sort()).toEqual(['-1,0', '0,-1', '0,1', '1,0'])
    expect(all[0].arms.find((a) => a.way[0] > 0.9)!.at[1]).toBe(20)
  })
  // two streets in two halves each, as wide as they are downtown, with a dot on every way in
  const wide = (one: boolean): Road[] => {
    const at = [-36, 36]
    const line = (k: number, turn: boolean): Point[] => [-400, -36, 36, 400].map((u): Point => (turn ? [k, u] : [u, k]))
    return [...at.map((k) => road(line(k, false), 46, one ? { one: k > 0 ? 1 : -1 } : {})), ...at.map((k) => road(line(k, true), 40, one ? { one: k > 0 ? -1 : 1 } : {}))]
  }
  it('make one crossing of two wide streets in two halves each, whether or not the map says which way they go', () => {
    for (const one of [true, false]) {
      const roads = wide(one)
      const all = crossings(roads, [light(100, -36), light(-100, 36), light(36, 100), light(-36, -100)], anywhere)
      expect(all).toHaveLength(1)
      expect(all[0].floor).toHaveLength(4)
      expect(all[0].arms.map((a) => a.way.map(Math.round).join()).sort()).toEqual(['-1,0', '0,-1', '0,1', '1,0'])
      for (const { at, way, pole } of all[0].arms) {
        // one keeps to the right, stops outside, and no pole stands where anybody drives
        expect(-way[1] * at[0] + way[0] * at[1]).toBeCloseTo(36)
        expect(at[0] * way[0] + at[1] * way[1]).toBeLessThan(-56)
        for (const k of [0, 1]) expect(Math.abs(Math.abs(pole[k]) - 36)).toBeGreaterThan(20)
        expect(Math.max(...pole.map(Math.abs))).toBeGreaterThan(56)
      }
    }
  })
  it('keep their poles out of a street that gets wider past the crossing', () => {
    const roads = [road([[-400, 0], [0, 0], [400, 0]], 60), road([[0, -400], [0, -50]], 90), road([[0, -50], [0, 0], [0, 50]], 60), road([[0, 50], [0, 400]], 90)]
    const [c] = crossings(roads, [light(0, 0)], anywhere)
    expect(c.arms).toHaveLength(4)
    for (const { pole: [x, z] } of c.arms) expect(Math.abs(x) > 45 || Math.abs(z) < 50).toBe(true)
  })
  it('belong to one piece of the map only, and stand alone where people cross', () => {
    expect(crossings(cross, [light(0, 0)], (p) => p[0] > 5)).toEqual([])
    const [c] = crossings([road([[0, 0], [900, 0]])], [light(450, 0)], anywhere)
    expect(c.arms).toHaveLength(2)
    expect(crossings(cross, [], anywhere)).toEqual([])
  })
})
describe('stop signs', () => {
  it('are for whoever comes along that way, or out of the smaller street, or for all', () => {
    const ways = (s: Sign[]) => crossings(cross, s, anywhere).flatMap((c) => c.arms.map((a) => a.way.map(Math.round).join())).sort()
    expect(ways([stop(0, 40)])).toEqual(['0,-1'])
    expect(ways([stop(0, 0)])).toEqual(['0,-1', '0,1'])
    expect(ways([stop(0, 0, true)])).toHaveLength(4)
  })
})
describe('cars', () => {
  const halts = (signs: Sign[]) => crossings(cross, signs, anywhere).flatMap((c) => c.arms.map((a, i): Halt => ({ ...a, id: `${i}`, mid: c.at })))
  const pieces = [piece(cross, [0, 0])]
  const car = () => { const g = setOff(pieces, [-400, 0], false, () => 0.3)!; g.speed = 30; return g }
  it('wait at a red light as long as it is red, and then go on', () => {
    const all = halts([light(0, 0)])
    const mine = all.find((h) => h.way[0] > 0.9)!
    // it turns red just before the car gets there
    const from = (0.6 - mine.late + 1) * ROUND
    const g = car()
    let stood = 0
    for (let t = 0; t < 40; t += 1 / 60) {
      const before = g.x
      go(g, pieces, [], 1 / 60, () => 0.3, all, from + t)
      const line = mine.at[0] - 8
      if (before < line && g.x >= line) expect(shows(mine.late, from + t)).not.toBe('red')
      if (g.speed < 0.2) stood += 1 / 60
    }
    expect(stood).toBeGreaterThan(2)
    expect(Math.abs(g.x) + Math.abs(g.z)).toBeGreaterThan(60)
  })
  it('stop for a moment at a sign', () => {
    const all = halts([stop(0, 0, true)])
    const g = car()
    let [stood, passed] = [0, false]
    for (let t = 0; t < 40 && !passed; t += 1 / 60) { go(g, pieces, [], 1 / 60, () => 0.3, all, t); if (g.speed < 0.5) stood += 1 / 60; passed = g.x > 0 }
    expect(passed).toBe(true)
    expect(stood).toBeGreaterThan(0.8)
    expect(stood).toBeLessThan(3)
  })
  it('queue behind one that waits, and do not drive around it', () => {
    const g = car()
    for (let t = 0; t < 30; t += 1 / 60) go(g, pieces, [{ x: -100, z: 13, r: 3.3, patient: true }], 1 / 60, () => 0.3)
    expect(g.x).toBeLessThan(-105)
    expect(g.x).toBeGreaterThan(-130)
  })
  it('go only one way where there is only one', () => {
    const one = [piece([road([[0, 0], [100, 0], [200, 0]], 30, { one: 1 })], [0, 0])]
    expect(onward(one, [100, 0], drivable, true).map((s) => s.to)).toEqual([[200, 0]])
    expect(onward(one, [100, 0], drivable)).toHaveLength(2)
  })
})
