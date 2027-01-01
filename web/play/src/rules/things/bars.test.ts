import { describe, expect, it } from 'vitest'
import { crowdAt, doingAt, menuOf, seatsOf, sober, swayBy, terraceOf } from './bars'
import { BARS, type Bar, brandOf, tradeOf } from '../earth/brands'
import { rect } from '../home/house'
import { doorOf, rough } from '../base/rough'
import { type Fixture, furnish, type Store, storeOf } from './stores'
import type { Building, Road } from '../earth/tile'

const road: Road = { line: [[-500, 120], [500, 120]], width: 40, kind: 'main' }
const shop = (w: number, d: number, trade: Bar, id = 88): Building => ({ id, outline: rect(-w / 2, -d / 2, w, d), kind: 'hall', trade })
const SIZES = [[14, 14], [16, 24], [20, 45], [24, 60], [30, 30], [44, 60], [70, 50], [120, 90]]
/** The rooms of a kind, as large as a street has them. */
const rooms = (kind: Bar) => SIZES.flatMap(([w, d]) => [1, 2, 3, 4, 5, 6, 7, 8].map((seed) => { const s = storeOf(rough(shop(w, d, kind), [road]))!; const inner = { ...s, d: s.d - 2.45 }; return { name: `${kind} ${w}x${d} ${seed}`, s: inner, seed, all: furnish(inner, kind, seed) } }))

it('knows a bar from a restaurant', () => {
  expect(['bar', 'pub', 'nightclub', 'biergarten', 'theatre', 'cinema', 'restaurant'].map((amenity) => tradeOf({ amenity, name: 'Burger Bank' }))).toEqual(['bar', 'pub', 'club', 'garden', 'theater', 'cinema', 'burgers'])
})
it('has a name of its own for every door, and always the same one', () => {
  for (const kind of BARS) {
    const names = Array.from({ length: 80 }, (_, i) => brandOf(kind, 1 + i)!.name)
    expect(new Set(names).size).toBe(80)
    expect(brandOf(kind, 12345)).toEqual(brandOf(kind, 12345))
  }
})

describe('hours', () => {
  it.each(BARS)('mops a %s before it opens, and fills it in the evening', (kind) => {
    for (let seed = 0; seed < 20; seed++) {
      const day = Array.from({ length: 48 }, (_, i) => doingAt(kind, seed, i / 2))
      expect(day[18] === 'open' || day[12] === 'open', 'in the morning').toBe(false)
      expect(day).toContain('mopping')
      expect(doingAt(kind, seed, 21.5)).toBe('open')
      // it never opens straight out of the dark
      day.forEach((d, i) => { if (d === 'open' && day.at(i - 1) !== 'open') expect(day.at(i - 1)).toBe('mopping') })
      expect(crowdAt(kind, seed, 9)).toBe(0)
      if (kind !== 'club') expect(crowdAt(kind, seed, 19)).toBeGreaterThan(crowdAt(kind, seed, 14.5))
      for (let h = 0; h < 24; h += 0.5) expect(crowdAt(kind, seed, h)).toBeLessThanOrEqual(1)
    }
  })
  it('is still last night after midnight', () => { expect([doingAt('bar', 3, 0.5), doingAt('club', 3, 2), doingAt('pub', 3, 2)]).toEqual(['open', 'open', 'shut']) })
})

describe('drinks', () => {
  it('always has something for whoever drives', () => {
    for (const kind of BARS) for (let seed = 0; seed < 30; seed++) {
      const all = menuOf(kind, seed)
      expect(all).toHaveLength(5)
      expect(new Set(all.map((d) => d.name)).size).toBe(5)
      expect(all.filter((d) => !d.kick)).toHaveLength(2)
      for (const d of all) expect(d.price).toBeLessThan(10)
    }
  })
  it('shows after a couple too many, and wears off', () => {
    expect(swayBy(2)).toBe(0)
    expect(swayBy(3)).toBeGreaterThan(0)
    expect(swayBy(99)).toBe(1)
    expect(swayBy(sober(4, 130))).toBe(0)
    expect(sober(1, 1e5)).toBe(0)
  })
})

/** Everywhere somebody gets to from the door, on a grid of a third of a foot. */
function reached(s: Store, all: Fixture[]) {
  const [STEP, R] = [1 / 3, 0.64]
  const [w, d] = [Math.ceil(s.w / STEP), Math.ceil(s.d / STEP)]
  const [xOf, zOf] = [(i: number) => i * STEP - s.w / 2, (j: number) => -j * STEP]
  const map = new Uint8Array((w + 1) * (d + 1))
  for (let j = 0; j <= d; j++) for (let i = 0; i <= w; i++) if (Math.abs(xOf(i)) < s.w / 2 - 0.35 - R && zOf(j) > -s.d + R && (zOf(j) < -0.6 - R || Math.abs(xOf(i) - s.door.u) < s.door.w / 2 - R)) map[j * (w + 1) + i] = 1
  for (const f of all) if (f.kind !== 'floor') for (let j = Math.max(0, Math.floor((-f.z - f.d / 2 - R) / STEP)); j <= Math.min(d, Math.ceil((-f.z + f.d / 2 + R) / STEP)); j++) for (let i = Math.max(0, Math.floor((f.x - f.w / 2 - R + s.w / 2) / STEP)); i <= Math.min(w, Math.ceil((f.x + f.w / 2 + R + s.w / 2) / STEP)); i++) {
    if (Math.hypot(Math.max(0, Math.abs(xOf(i) - f.x) - f.w / 2), Math.max(0, Math.abs(zOf(j) - f.z) - f.d / 2)) < R) map[j * (w + 1) + i] = 0
  }
  const line = [Math.round((s.door.u + s.w / 2) / STEP)]
  while (line.length) {
    const k = line.pop()!
    if (map[k] !== 1) continue
    map[k] = 2
    for (const n of [k + 1, k - 1, k + w + 1, k - w - 1]) if (map[n] === 1) line.push(n)
  }
  return (x: number, z: number, by: number) => {
    for (let j = Math.max(0, Math.floor((-z - by) / STEP)); j <= Math.min(d, Math.ceil((-z + by) / STEP)); j++) for (let i = Math.max(0, Math.floor((x - by + s.w / 2) / STEP)); i <= Math.min(w, Math.ceil((x + by + s.w / 2) / STEP)); i++) if (map[j * (w + 1) + i] === 2 && Math.hypot(xOf(i) - x, zOf(j) - z) < by) return true
    return false
  }
}
describe.each(BARS)('the room of a %s', (kind) => {
  const all = rooms(kind)
  it('has everything inside, apart from each other, and nothing in the door', () => {
    for (const { name, s, all: list } of all) {
      expect(['counter', 'island'], name).toContain(list[0].kind)
      expect(list.length, name).toBeLessThan(110)
      for (const f of list) {
        const said = `${name} ${JSON.stringify(f)}`
        expect(Math.abs(f.x) + f.w / 2, said).toBeLessThanOrEqual(s.w / 2)
        expect(f.z + f.d / 2, said).toBeLessThan(0)
        expect(f.z - f.d / 2, said).toBeGreaterThan(-s.d)
        expect(f.h, said).toBeLessThan(s.high)
        if (f.z + f.d / 2 > -5) expect(Math.abs(f.x - s.door.u) - f.w / 2, said).toBeGreaterThan(s.door.w / 2)
        expect(list.filter((o) => o !== f && Math.abs(o.x - f.x) < (o.w + f.w) / 2 - 1e-6 && Math.abs(o.z - f.z) < (o.d + f.d) / 2 - 1e-6), said).toEqual([])
      }
    }
  })
  it('has a way from the door to all of it', () => {
    for (const { name, s, all: list } of all) {
      const near = reached(s, list)
      for (const f of list) {
        const reach = Math.min(f.w, f.d) / 2 + 2.4
        if (['stool', 'jukebox', 'pool', 'low', 'high', 'bench', 'booth', 'stage'].includes(f.kind)) expect(near(f.x, f.z, reach + (f.kind === 'booth' ? 0.6 : 0)), `${name} ${JSON.stringify(f)}`).toBe(true)
        // the line one throws from
        if (f.kind === 'darts') { const a = (f.face! * Math.PI) / 180; expect(near(f.x - Math.sin(a) * 7.6, f.z + Math.cos(a) * 7.6, 0.6), `${name} line`).toBe(true) }
      }
    }
  })
  it('has seats, and looks like no other', () => {
    for (const { name, all: list } of all) expect(seatsOf(list).length, name).toBeGreaterThan(0)
    const big = all.filter((r) => /44x60/.test(r.name)).map((r) => JSON.stringify(r.all.map((f) => [f.kind, Math.round(f.x), Math.round(f.z)])))
    expect(new Set(big).size).toBeGreaterThan(5)
  })
  it('keeps the way in free outside', () => {
    for (const { s, seed } of all) {
      const out = terraceOf(kind, s.w, s.door, seed, (_, v) => v < 9)
      for (const o of out) expect(Math.abs(o.u - s.door.u) - o.w / 2).toBeGreaterThan(s.door.w / 2)
      for (const o of out) expect(o.v + o.d / 2).toBeLessThan(9)
      expect(terraceOf(kind, s.w, s.door, seed, () => false)).toEqual([])
    }
  })
})
it('has larger things in larger rooms', () => {
  const kinds = new Set([...rooms('bar'), ...rooms('pub'), ...rooms('club')].flatMap((r) => r.all.map((f) => f.kind)))
  for (const k of ['island', 'counter', 'backbar', 'stool', 'booth', 'pool', 'darts', 'jukebox', 'stage', 'floor', 'low', 'high']) expect(kinds).toContain(k)
  expect(doorOf({ x: 0, y: 0, z: 0, turn: 0, w: 30, h: 16 }).w).toBeGreaterThan(4)
})
