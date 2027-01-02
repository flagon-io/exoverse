import * as T from 'three'
import { beforeAll, describe, expect, it, vi } from 'vitest'
import { KITCHEN } from './layover/chairs'
import type { Around } from './towns'

/** A page with nothing on it: signs want a canvas to be painted on. */
function blank() {
  const pen: unknown = new Proxy({}, { get: (_, k) => (k === 'measureText' ? (t: string) => ({ width: t.length * 40 }) : k === 'createLinearGradient' || k === 'createRadialGradient' ? () => ({ addColorStop() {} }) : k === 'getImageData' ? (_x: number, _y: number, w: number, h: number) => ({ data: new Uint8ClampedArray(w * h * 4) }) : () => {}), set: () => true })
  const canvas = () => ({ width: 1, height: 1, getContext: () => pen, style: {}, addEventListener() {} })
  // nobody's home, see rules/base/early.ts
  vi.stubGlobal('exoverse_', { whose: 'nobody' })
  vi.stubGlobal('document', { createElement: canvas, createElementNS: canvas, body: {}, documentElement: { dataset: {}, style: { setProperty() {} } }, addEventListener() {} })
  vi.stubGlobal('Path2D', class {})
  vi.stubGlobal('addEventListener', () => {})
  vi.stubGlobal('getComputedStyle', () => ({ fontFamily: 'sans-serif' }))
}
const quiet = new Proxy({}, { get: () => () => {} }) as Around['sound']
type Town = NonNullable<ReturnType<typeof import('./towns').startTown>>
/** As wide as the player, see voyage.ts. */
const WIDE = 0.9
const GRID = 1.5

/** Everywhere one gets to on foot from where one arrives, without jumping, as spots with a height. */
function walked(town: Town, [x0, z0]: readonly [number, number] = [0, 15]) {
  const been = new Map<string, [number, number, number]>()
  const go = (x: number, z: number, y: number) => {
    let [u, v] = town.push(x, z, y, WIDE)
    for (const t of town.things) { const d = Math.hypot(u - t.x, v - t.z); if (t.r && d < t.r + WIDE) [u, v] = [t.x + ((u - t.x) / (d || 1)) * (t.r + WIDE), t.z + ((v - t.z) / (d || 1)) * (t.r + WIDE)] }
    // whoever was pushed away from there did not get there
    if (Math.hypot(u - x, v - z) > 0.3) return null
    const at = Math.max(0, town.floor(x, z, y))
    return at - y > 2.2 ? null : at
  }
  const todo: [number, number, number][] = [[x0, z0, Math.max(0, town.floor(x0, z0, 100))]]
  while (todo.length) {
    const [x, z, y] = todo.pop()!
    const key = `${x},${z},${Math.round(y / 3)}`
    if (been.has(key)) continue
    been.set(key, [x, z, y])
    if (Math.abs(x) > 260 || Math.abs(z) > 260) continue
    for (const [dx, dz] of [[GRID, 0], [-GRID, 0], [0, GRID], [0, -GRID]]) { const at = go(x + dx, z + dz, y); if (at !== null) todo.push([x + dx, z + dz, at]) }
  }
  return [...been.values()]
}
const names = (town: Town) => town.acts.map((a) => (typeof a.hint === 'string' ? a.hint : a.hint()))

describe.each(['layover', 'laststop', 'thursday', 'offkey', 'checkout', 'onfoot', 'yours'])('%s', (id) => {
  let town: Town
  let spots: [number, number, number][]
  /** What lies behind a door that puts one somewhere else. */
  let behind: [number, number, number][] = []
  beforeAll(async () => {
    blank()
    // where those under construction are to be seen as well: see works.ts
    vi.stubGlobal('location', { hostname: 'worlds.localhost' })
    const [{ startTown }, { siteNamed }] = [await import('./towns'), await import('@/rules/space/planets')]
    const land = { height: () => 0, dark: () => 0 } as never
    town = startTown(new T.Scene(), siteNamed(id)!, land, { go() {}, home() {}, leave() {}, to() {}, sound: quiet, eyes: () => ({ x: 0, y: 5.4, z: 14, yaw: 0 }) as never, who: 1 })!
    town.tick(0, 14, 0.1, true)
    spots = walked(town)
    if (id === 'layover') behind = walked(town, KITCHEN)
  }, 120_000)

  it('lets one walk up to everything one can do there', () => {
    const far = town.acts.filter((a) => ![...spots, ...behind].some(([x, z, y]) => Math.hypot(x - a.x, z - a.z) < a.r && (a.y === undefined || Math.abs(a.y - y) < 5)))
    expect(far.map((a) => names(town)[town.acts.indexOf(a)])).toEqual([])
  })
  it('lets one get close enough to talk to everybody with a name', () => {
    // whoever is only there once a week is far away until then
    expect(town.folk.filter((f) => f.z > -1000).filter((f) => !spots.some(([x, z, y]) => Math.hypot(x - f.x, z - f.z) < 9 && Math.abs(y - f.alien.root.position.y) < 3)).map((f) => f.name)).toEqual([])
  })
  it('puts nobody inside of a wall', () => {
    const stuck = town.folk.filter((f) => f.z > -1000).filter((f) => { const [x, z] = town.push(f.x, f.z, f.alien.root.position.y, 0.5); return Math.hypot(x - f.x, z - f.z) > 0.01 })
    expect(stuck.map((f) => f.name)).toEqual([])
  })
  it('goes on for a while without anything going wrong', () => {
    for (let i = 0; i < 200; i++) town.tick(Math.sin(i) * 20, -i / 2, 0.1, true)
  })
  if (id === 'layover') {
    it('has a way to all of its floors, and none out of it', () => {
      for (const y of [0, 14, 20, 38]) expect(spots.filter((o) => Math.abs(o[2] - y) < 0.1).length, `floor ${y}`).toBeGreaterThan(300)
      expect(spots.filter(([x, z]) => Math.abs(x) > 143 || z > 44 || z < -176)).toEqual([])
    })
    it('has a kitchen in the back that one only leaves by its door', () => {
      expect(behind.length).toBeGreaterThan(60)
      expect(behind.filter(([x, z]) => Math.abs(x - KITCHEN[0]) > 12 || Math.abs(z - 100) > 9)).toEqual([])
    })
    it('keeps what the story needs: a mechanic, a gate, and the way back', () => {
      expect(names(town)).toEqual(expect.arrayContaining(['E: talk to the mechanic', 'Gate 3. Something behind it hums', 'E: back to your ship']))
    })
  } else if (id === 'laststop') {
    it('lets one in and out of the diner, and around behind it', () => {
      expect(spots.some(([x, z, y]) => Math.abs(y - 1.2) < 0.01 && Math.abs(x) < 20 && z < -76)).toBe(true)
      expect(spots.some(([x, z]) => Math.abs(x) < 20 && z < -100)).toBe(true)
    })
  } else if (id === 'thursday') {
    it('lets one up to the committee, and nowhere behind the houses', () => {
      expect(spots.some(([x, z, y]) => Math.abs(y - 5) < 0.01 && Math.abs(x) < 30 && z < -212)).toBe(true)
      expect(spots.filter(([x, z]) => Math.hypot(x, z + 130) > 108 && Math.hypot(x, z - 16) > 66)).toEqual([])
    })
    it('gets through a whole week, with somebody at the door of the bus for a minute of it', () => {
      const week = Math.floor(Date.now() / 780_000) * 780_000
      const clock = vi.spyOn(Date, 'now')
      const seen = new Set<boolean>()
      for (let t = 0; t < 780; t += 0.5) { clock.mockReturnValue(week + t * 1000); town.tick(0, -130, 0.5, true); seen.add(town.folk.some((f) => f.name === 'Harold, line 41' && f.z > -1000)) }
      clock.mockRestore()
      expect([...seen].sort()).toEqual([false, true])
    })
  } else {
    it('has nobody stand in anybody else, or in a thing', () => {
      const close = town.folk.flatMap((f, i) => [...town.folk.slice(i + 1).filter((o) => Math.hypot(o.x - f.x, o.z - f.z) < 3).map((o) => `${f.name} in ${o.name}`), ...town.things.filter((t) => t.r && Math.hypot(t.x - f.x, t.z - f.z) < t.r + 1).map(() => `${f.name} in something`)])
      expect(close).toEqual([])
    })
    it('has a door home, and a wall that one stays within', () => {
      expect(names(town).some((n) => n.includes('Home'))).toBe(true)
      expect(spots.length).toBeGreaterThan(4000)
      expect(spots.filter(([x, z]) => Math.hypot(x, z + 90) > 146)).toEqual([])
    })
  }
})
