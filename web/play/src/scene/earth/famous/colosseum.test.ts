import { beforeAll, describe, expect, it } from 'vitest'
import { AROUND, at, bayFor, BAYS, CUT, DEEP, fallen, FLOOR, isGate, LIFT, PIECES, piece, PIT, PITS, RAMP, RIM, whereIn } from '@/rules/places/colosseum'
import { inside } from '@/rules/home/house'
import type { Point } from '@/rules/home/plan'
import { ARENA } from '@/rules/story/stops'
import { addGround, dropLot, startWalk, support, walk, type Walker } from '@/rules/play/walk'
import { Kit } from '@/scene/earth/landmarks'
import type { Corner } from '@/engine/paint/solid'
import { colosseum, colosseumFar } from './colosseum'
import { deep, dim, FINDS } from './colosseum-deep'
import { forum } from './forum'
import { eyesFor } from './peek'

const [over, under, far] = [new Kit(), new Kit(), new Kit()]
// out at sea, a good way from the house
const SEA = { x: 9000, z: 9000, turn: 0 }
beforeAll(() => {
  const t = performance.now()
  colosseum(over)
  const t1 = performance.now()
  deep(under)
  const t2 = performance.now()
  colosseumFar(far)
  const a = [over, under, far].map((k) => k.s.arrays())
  const t3 = performance.now()
  a.forEach((m) => dim(m))
  if (process.env.SAY) process.stderr.write(JSON.stringify({ over: t1 - t, deep: t2 - t1, arrays: t3 - t2, dim: performance.now() - t3, triangles: a.map((m) => m.points.length / 9), solids: [over.blocks.length, under.blocks.length] }) + '\n')
  addGround('mark colosseum', [...over.blocks, ...under.blocks], SEA, PITS)
})
/** Walks from one spot to the next, and says where it ends up, or where it got stuck. */
function go(from: [x: number, y: number, z: number], way: Point[]): Walker & { stuck: number } {
  const w = { ...startWalk(), x: from[0] + SEA.x, y: from[1], z: from[2] + SEA.z }
  for (const [n, [x, z]] of way.entries()) {
    let t = 0
    for (; t < 60; t += 1 / 60) {
      const [dx, dz] = [x + SEA.x - w.x, z + SEA.z - w.z]
      if (Math.hypot(dx, dz) < 0.8) break
      walk(w, { forward: 1, right: 0, yaw: Math.atan2(-dx, -dz), run: Math.hypot(dx, dz) > 6, jump: false }, 1 / 60)
    }
    if (t >= 60) return { ...w, x: w.x - SEA.x, z: w.z - SEA.z, stuck: n }
  }
  return { ...w, x: w.x - SEA.x, z: w.z - SEA.z, stuck: -1 }
}
const mid = (i: number, ...ds: number[]) => ds.map((d) => at(i + 0.5, d))
/** Along a corridor, from one bay to another. */
const around = (from: number, to: number, d: number) => Array.from({ length: Math.abs(to - from) + 1 }, (_, n) => at(from + 0.5 + n * Math.sign(to - from), d))

describe('the Colosseum', () => {
  it('is made of numbers, and of no more triangles than it may have', () => {
    for (const k of [over, under, far]) {
      expect(k.s.arrays().points.every(Number.isFinite)).toBe(true)
      expect(k.blocks.filter((s) => !(s.high > s.low && s.outline.flat().every(Number.isFinite)))).toEqual([])
    }
    expect(over.s.size + under.s.size).toBeLessThan(200_000)
    expect(far.s.size).toBeLessThan(9000)
  })
  it('can be built as it was when it opened, for whoever needs it whole', () => {
    const k = new Kit()
    colosseum(k, { whole: true })
    if (process.env.SAY) process.stderr.write(`whole: ${k.s.size}\n`)
    expect(k.s.arrays().points.every(Number.isFinite)).toBe(true)
    expect(k.s.size).toBeLessThan(200_000)
  })
  it('has no gap that one could look into, and no two faces in one place', () => {
    const k = new Kit()
    colosseum(k)
    const over = k.s.size
    deep(k)
    const { points } = k.s.arrays()
    const look = eyesFor(points)
    let eyes: Corner[] = []
    const stand = (u: number, d: number, y: number) => { const [x, z] = at(u + 0.5, d); eyes.push([x, y, z]) }
    for (let i = 0; i < BAYS; i += 2) for (const [d, y] of [[38, 5.6], [112, 5.6], [38, 40.6], [98, 40.6], [162, 17.6], [60, 130 + i]]) stand(i, d, y)
    for (let i = 45; i < 76; i += 3) stand(i, 38, 79.6)
    for (let i = 1; i < BAYS; i += 8) { stand(i, 125, 31); if (!fallen(i)) stand(i, 70, 40.6) }
    for (const [x, z] of [[0, 0], [100, 20], [-60, 30], [60, -40], [0, -60]]) eyes.push([x, 6, z], [x, 300, z], [x * 3, 900, z * 8])
    for (let i = 0; i < PIECES; i += 2) for (const d of [176.5, 189]) for (const y of [-5, -16.5]) { const [x, z] = piece(i, d); eyes.push([x, y, z]) }
    for (const x of [-100, -70, -45, -20, 5, 30, 50, 75, 100, 118]) for (const z of [0, 11.7, 22, 34, -11.7, -22, -34]) eyes.push([x, -16.5, z])
    // whoever stands in a wall sees what nobody should
    eyes = eyes.filter(([x, y, z]) => !k.blocks.some((b) => b.low < y && b.high > y && inside(b.outline, x, z)))
    /** Open on purpose: wooden steps can be seen from below. What is on the outer wall is as thin as paper at the back. */
    const meant = (x: number, y: number, z: number, d: number) => d < 0.5 || (y < 0.2 && ((x > RAMP.x0 - 0.5 && x < RAMP.x1 + 0.5 && z > RAMP.z0 - 0.5 && z < RAMP.z1 + 0.5) || (Math.abs(z) > 29 && Math.abs(z) < 35.5 && ((x > 21 && x < 38) || (x > -56 && x < -39)))))
    const bad = new Map<string, number>()
    const N = 600
    for (const at of eyes) for (let j = 0; j < N; j++) {
      const y = 1 - (2 * (j + 0.5)) / N
      const [r, g] = [Math.sqrt(1 - y * y), j * 2.39996 + at[0]]
      const way: Corner = [r * Math.cos(g) + 1e-7, y, r * Math.sin(g) + 1e-7]
      const seen = look(at, way)
      const lawn = y < 0 && at[1] > 0 ? -at[1] / y : Infinity
      const on = (f: number): Corner => [at[0] + way[0] * f, at[1] + way[1] * f, at[2] + way[2] * f]
      if (lawn < (seen?.far ?? Infinity) && !inside(CUT, on(lawn)[0], on(lawn)[2])) continue
      const what = !seen ? (y < 0 ? 'nothing' : '') : !seen.front ? 'the back of something' : seen.twin >= 0 ? 'two in one place' : ''
      if (!what) continue
      const [x, h, z] = seen ? on(seen.far) : on(lawn)
      const [u, d] = whereIn(x, z)
      if (seen && meant(x, h, z, d)) continue
      const key = `${what}, ${seen && seen.triangle >= over ? 'below' : 'above'}: bay ${Math.floor(u)}, ${Math.round(d / 4) * 4} in, ${Math.round(h / 4) * 4} high`
      bad.set(key, (bad.get(key) ?? 0) + 1)
    }
    if (process.env.SAY) process.stderr.write(`${eyes.length * N} looks, ${[...bad.values()].reduce((s, n) => s + n, 0)} into something: ${JSON.stringify([...bad].sort((a, b) => b[1] - a[1]).slice(0, 12))}\n`)
    // one ray in a crack between two stones is no gap; a few of them in one spot are
    expect([...bad].filter(([, n]) => n > 2)).toEqual([])
  }, 60_000)
  it('stops the lawn inside its outer wall, all the way around', () => {
    expect(CUT.length).toBeLessThan(44)
    for (let u = 0.25; u < BAYS; u += 0.5) { const out = u > 44 && u < 77; expect({ u, in: inside(CUT, ...at(u, out ? 0.6 : 24.6)) }).toEqual({ u, in: false }); expect({ u, in: inside(CUT, ...at(u, out ? 7.6 : 30.6)) }).toEqual({ u, in: true }) }
    for (let u = 0; u < BAYS; u++) expect(inside(CUT, ...at(u + 0.5, RIM))).toBe(true)
  })
  it('knows its own bays', () => {
    for (const [u, d] of [[3.4, 20], [44.6, 100], [79.2, 150]]) { const [a, b] = whereIn(...at(u, d)); expect(a).toBeCloseTo(u, 0); expect(b).toBeCloseTo(d, 0) }
    // the hole goes around once, without crossing itself
    expect(inside(PIT, 0, 0)).toBe(true)
    for (const i of [20, 60]) { expect(inside(PIT, ...at(i + 0.5, 140))).toBe(true); expect(inside(PIT, ...at(i + 1.5, 140))).toBe(false); expect(inside(PIT, ...at(i - 0.5, 140))).toBe(false) }
  })
  it('lets one in under LII, up the stairs, and out to the view', () => {
    const [x, z] = at(bayFor(52) + 0.5, -20)
    const w = go([x, 0, z], mid(74, 4, 16, 38, 50, 70, 98))
    expect(w).toMatchObject({ stuck: -1 })
    expect(w.y).toBeCloseTo(35.02, 1)
  })
  it('goes all the way around on every floor', () => {
    for (const [d, y, from, to] of [[38, FLOOR, 0, 79], [112, FLOOR, 0, 79], [98, 35.02, 0, 79], [16, FLOOR, 45, 75], [16, 35.02, 45, 75], [38, 35.02, 0, 79], [38, 74.02, 36, 79]]) {
      const [x, z] = at(from + 0.5, d)
      expect({ d, ...go([x, y, z], around(from, to, d)) }).toMatchObject({ d, stuck: -1 })
    }
  })
  it('has stairs that go somewhere, in every bay that has any', () => {
    for (let i = 2; i < 80; i += 4) if (i % 16 !== 6) expect({ i, ...go([at(i + 0.5, 38)[0], FLOOR, at(i + 0.5, 38)[1]], mid(i, 50, 70, 98)) }).toMatchObject({ i, stuck: -1 })
    for (let i = 6; i < 80; i += 16) { const w = go([at(i + 0.5, 98)[0], 35.02, at(i + 0.5, 98)[1]], mid(i, 92, 70, 40)); expect({ i, ...w }).toMatchObject({ i, stuck: -1 }); expect(w.y).toBeCloseTo(74.02, 1) }
  })
  it('leads to the arena through its gates, and down the steps to what is under it', () => {
    const [x, z] = at(4.5, 38)
    const w = go([x, FLOOR, z], [...mid(4, 50, 70, 104, 112), ...around(4, 0, 112), ...mid(0, 124, 150), [120, 0], [92, 26], [60, 16], [0, 16], [-112, 16], [-124, 10]])
    expect(w).toMatchObject({ stuck: -1 })
    expect(w.y).toBeCloseTo(FLOOR, 1)
    for (const [bay, side, x0, way] of [[20, 1, 19, 1], [60, -1, -37, -1]]) {
      const [a, b] = at(bay + 0.5, 112)
      const ring: Point[] = Array.from({ length: 6 }, (_, n) => { const p = at(bay + 0.5, 177)[0] + ((x0 - at(bay + 0.5, 177)[0]) * (n + 1)) / 6; return [p, side * (256 - 177 * (177 / 172)) * Math.sqrt(1 - (p / 131) ** 2)] })
      const down = go([a, FLOOR, b], [...mid(bay, 124, 140, 165, 177), ...ring, [x0, side * 50], [x0, side * 32], [x0 + way * 8, side * 32], [x0 + way * 22, side * 32]])
      expect({ bay, ...down }).toMatchObject({ bay, stuck: -1 })
      expect(down.y).toBeCloseTo(DEEP, 1)
    }
  })
  it('has a ramp up to the light', () => {
    const w = go([RAMP.x0 - 3, DEEP, -11.75], [[RAMP.x0 + 5, -11.75], [RAMP.x1 + 4, -11.75]])
    expect(w).toMatchObject({ stuck: -1 })
    expect(w.y).toBeCloseTo(FLOOR, 1)
  })
  it('can be walked to each thing that lies about down there, and to the lift', () => {
    expect(reachable([19 + 22, 32], [...FINDS.map((f) => f.at), [LIFT.x, LIFT.z], [RAMP.x0 - 2, -11.75]])).toEqual([])
  })
  it('has a floor under everything that the story asks for', () => {
    const { seats, sand, lift, trunk } = ARENA
    for (const o of [...seats, sand, lift, trunk]) expect(support(o.x + SEA.x, o.z + SEA.z, o.y + 0.5)).toBeCloseTo(o.y, 1)
    expect(reachable([41, 32], [[lift.x, lift.z], [trunk.x, trunk.z]])).toEqual([])
    // from where one comes out, down the steps between the rows, to the block on the ticket
    const [x, z] = at(74.5, 98)
    const seven = seats.find((s) => s.number === 7)!
    const w = go([x, 35.02, z], [at(73.5, 99), at(73.5, 108), at(73.5, 150), at(73.5, 160), [seven.x, seven.z]])
    expect(w).toMatchObject({ stuck: -1 })
    expect(w.y).toBeCloseTo(12.02, 1)
    // and back up again, on foot
    const back = go([seven.x, 12.02, seven.z], [at(73.5, 160), at(73.5, 150), at(73.5, 108), at(73.5, 99), [x, z]])
    expect(back).toMatchObject({ stuck: -1 })
    expect(back.y).toBeCloseTo(35.02, 1)
  })
  it('stands next to an arch that one can go through, and a temple one can go up to', () => {
    const next = new Kit()
    forum(next)
    // what it may cost is in forum.test.ts
    expect(next.s.arrays().points.every(Number.isFinite)).toBe(true)
    addGround('mark colosseum around', next.blocks, SEA)
    const [ax, az] = AROUND.arch.at
    const [s, c] = [Math.sin((-8 * Math.PI) / 180), Math.cos((-8 * Math.PI) / 180)]
    expect(go([ax - s * 40, 0, az + c * 40], [[ax, az], [ax + s * 40, az - c * 40]])).toMatchObject({ stuck: -1 })
    const w = go([-440, 0, 11], [[-480, 11], [-560, 11]])
    expect(w).toMatchObject({ stuck: -1 })
    expect(w.y).toBeCloseTo(9, 0)
    dropLot('mark colosseum around')
  })
  it('has gates where it says', () => expect([0, 1, 40, 79].every(isGate)).toBe(true))
})
/** Fills the lowest floor from a spot on, foot by foot, and says what it never came to. */
function reachable(from: Point, to: Point[]) {
  const seen = new Set<string>()
  const queue: Point[] = [from]
  const key = ([x, z]: Point) => `${Math.round(x / 1.5)} ${Math.round(z / 1.5)}`
  while (queue.length) {
    const p = queue.pop()!
    if (seen.has(key(p))) continue
    seen.add(key(p))
    for (const [dx, dz] of [[1.5, 0], [-1.5, 0], [0, 1.5], [0, -1.5]]) {
      const w = { ...startWalk(), x: p[0] + SEA.x, y: DEEP, z: p[1] + SEA.z }
      walk(w, { forward: 1, right: 0, yaw: Math.atan2(-dx, -dz), run: true, jump: false }, 0.09)
      walk(w, { forward: 1, right: 0, yaw: Math.atan2(-dx, -dz), run: true, jump: false }, 0.09)
      const q: Point = [w.x - SEA.x, w.z - SEA.z]
      if (Math.abs(w.y - DEEP) < 1.2 && !seen.has(key(q))) queue.push(q)
    }
  }
  return to.filter(([x, z]) => ![...seen].some((s) => { const [a, b] = s.split(' ').map((n) => +n * 1.5); return Math.hypot(a - x, b - z) < 2.4 }))
}
