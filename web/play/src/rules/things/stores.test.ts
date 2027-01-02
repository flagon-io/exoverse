import { describe, expect, it } from 'vitest'
import type { Trade } from '../earth/brands'
import { rect } from '../home/house'
import { aroundOf, rough } from '../base/rough'
import { staffDoor } from './station'
import { furnish, storeOf } from './stores'
import type { Area, Building, Road } from '../earth/tile'

const road: Road = { line: [[-500, 120], [500, 120]], width: 40, kind: 'main' }
const shop = (w: number, d: number, trade: Trade, id = 88): Building => ({ id, outline: rect(-w / 2, -d / 2, w, d), kind: 'hall', trade })
const TRADES: Trade[] = ['hardware', 'groceries', 'food', 'coffee', 'fuel', 'bank', 'clothes', 'stuff', 'gym']

it('has a room behind the front that looks at the street', () => {
  const s = storeOf(rough(shop(120, 90, 'hardware'), [road]))!
  expect(s).toMatchObject({ w: 120, d: 90, rest: [] })
  expect(s.z).toBeCloseTo(45)
  expect(s.high).toBeGreaterThan(9)
  expect(s.door.w).toBeGreaterThan(4)
})
it('leaves the rest of a building alone', () => {
  const s = storeOf(rough({ ...shop(1, 1, 'food'), outline: [[0, 0], [100, 0], [100, 50], [40, 50], [40, 90], [0, 90]] }, [road]))
  expect(s!.rest.length).toBeGreaterThan(0)
})
it('has no room where there is no space for one', () => { expect(storeOf(rough(shop(40, 9, 'food'), [road]))).toBeNull() })
it.each(TRADES)('puts everything of a %s inside, apart from each other, with a way to the till', (trade) => {
  for (const [w, d] of [[16, 16], [30, 24], [44, 60], [120, 90], [420, 330]]) {
    const s = storeOf(rough(shop(w, d, trade), [road]))!
    const all = furnish(s, trade, 5)
    expect(all[0].kind).toBe('till')
    expect(all.length).toBeLessThan(110)
    for (const f of all) {
      expect(Math.abs(f.x) + f.w / 2, `${trade} ${w}`).toBeLessThanOrEqual(s.w / 2)
      expect(f.z + f.d / 2).toBeLessThan(0)
      expect(f.z - f.d / 2).toBeGreaterThan(-s.d)
      expect(f.h).toBeLessThan(s.high)
      // nothing in the door, or in front of it
      if (f.z + f.d / 2 > -5) expect(Math.abs(f.x - s.door.u) - f.w / 2).toBeGreaterThan(s.door.w / 2)
      for (const o of all) if (o !== f) expect(Math.abs(o.x - f.x) >= (o.w + f.w) / 2 || Math.abs(o.z - f.z) >= (o.d + f.d) / 2, `${trade} ${w} ${JSON.stringify([f, o])}`).toBe(true)
    }
  }
})
it('keeps the door for the staff of a gas station free, and the way to it', () => {
  for (const [w, d] of [[14, 14], [30, 24], [55, 25], [44, 60], [120, 90]]) {
    const s = storeOf(rough(shop(w, d, 'fuel'), [road]))!
    const { u, w: wide } = staffDoor(s)
    expect(Math.abs(u) + wide / 2).toBeLessThan(s.w / 2)
    for (const f of furnish(s, 'fuel', 5)) if (f.z - f.d / 2 < -s.d + 7) expect(Math.abs(f.x - u) - f.w / 2, `${w} ${d} ${f.kind}`).toBeGreaterThan(wide / 2 + 0.3)
  }
})

it('has shelves in a gas station of any shape, and lets one get to the counter, every fridge and the door of the staff', () => {
  for (const [w, d] of [[30, 30], [137, 25], [39, 50], [80, 51], [73, 42], [53, 27], [74, 28], [102, 54], [50, 36], [30, 24], [49, 18]]) for (const id of [88, 89]) {
    const s = storeOf(rough(shop(w, d, 'fuel', id), [road]))!
    const all = furnish(s, 'fuel', id)
    const named = `${w} by ${d}`
    expect(all.some((f) => f.kind === 'gondola'), named).toBe(true)
    expect(all.some((f) => f.kind === 'fridge'), named).toBe(true)
    // walking, half a foot at a time, and a good foot away from everything
    const open = (x: number, z: number) => Math.abs(x) < s.w / 2 - 1.2 && z < -1 && z > -s.d + 2.2 && all.every((f) => Math.abs(x - f.x) > f.w / 2 + 1 || Math.abs(z - f.z) > f.d / 2 + 1)
    const seen = new Set<string>()
    const key = (x: number, z: number) => `${Math.round(x * 2)} ${Math.round(z * 2)}`
    const go: [number, number][] = [[Math.round(s.door.u * 2) / 2, -1.5]]
    seen.add(key(...go[0]))
    for (let p = go.pop(); p; p = go.pop()) for (const [a, b] of [[0.5, 0], [-0.5, 0], [0, 0.5], [0, -0.5]]) { const [x, z] = [p[0] + a, p[1] + b]; if (!seen.has(key(x, z)) && open(x, z)) { seen.add(key(x, z)); go.push([x, z]) } }
    const reached = (x: number, z: number, by: number) => [...seen].some((k) => { const [a, b] = k.split(' ').map((n) => +n / 2); return Math.hypot(a - x, b - z) < by })
    expect(reached(staffDoor(s).u, -s.d + 3.4, 1.2), `${named}: the staff`).toBe(true)
    for (const f of all) expect(reached(f.x, f.z + (f.kind === 'gondola' ? 0 : f.d / 2), f.kind === 'gondola' ? f.w / 2 + 2 : 3), `${named}: ${f.kind} ${f.x} ${f.z}`).toBe(true)
  }
})

describe('the side a shop looks at', () => {
  const box = shop(120, 100, 'hardware')
  const faces = (roads: Road[], areas: Area[]) => { const f = rough(box, roads, aroundOf([box], areas)).shop!; return [-Math.sin((f.turn * Math.PI) / 180), Math.cos((f.turn * Math.PI) / 180)].map((n) => Math.round(n) + 0) }
  const [near, big]: Road[] = [{ line: [[-900, 200], [900, 200]], width: 30, kind: 'street' }, { line: [[-900, -500], [900, -500]], width: 52, kind: 'main' }]
  const canal: Area = { kind: 'water', outline: [[-900, 110], [900, 110], [900, 130], [-900, 130]] }
  it('is the one with the parking lot, and not the one with the closest street', () => {
    const aisles = [-40, 0, 40].map((x): Road => ({ line: [[x, -90], [x, -300]], width: 14, kind: 'lane', aisle: true }))
    expect(faces([near, big, ...aisles], [])).toEqual([0, -1])
    expect(faces([near, big], [{ kind: 'parking', outline: [[-100, -300], [100, -300], [100, -80], [-100, -80]] }])).toEqual([0, -1])
  })
  it('is never the one with a canal between it and the street', () => {
    expect(faces([near, big], [])).toEqual([0, 1])
    expect(faces([near, big], [canal])).toEqual([0, -1])
  })
})
