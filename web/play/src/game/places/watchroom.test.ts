import * as T from 'three'
import { expect, it, vi } from 'vitest'
import { siteNamed } from '@/rules/space/planets'
import type { Around } from './towns'

it('can be walked up to, and nobody falls off or gets up there from below', async () => {
  const pen: unknown = new Proxy({}, { get: (_, k) => (k === 'measureText' ? (t: string) => ({ width: t.length * 40 }) : /create.*Gradient/.test(String(k)) ? () => ({ addColorStop() {} }) : k === 'getImageData' || k === 'createImageData' ? (...a: number[]) => ({ data: new Uint8ClampedArray(a.at(-1)! * a.at(-2)! * 4) }) : () => {}), set: () => true })
  const canvas = () => ({ width: 1, height: 1, getContext: () => pen, style: {}, addEventListener() {} })
  vi.stubGlobal('document', { createElement: canvas, createElementNS: canvas, body: {}, documentElement: { dataset: {}, style: { setProperty() {} } }, addEventListener() {} })
  vi.stubGlobal('Path2D', class {})
  vi.stubGlobal('addEventListener', () => {})
  vi.stubGlobal('window', {})
  vi.stubGlobal('matchMedia', () => ({ matches: false }))
  vi.stubGlobal('getComputedStyle', () => ({ fontFamily: 'sans-serif' }))
  const { startTown } = await import('./towns')
  const me = { x: 71, y: 0, z: -160 }
  const eyes = () => ({ x: me.x, y: me.y + 5.4, z: me.z, yaw: 0 })
  const around = { go() {}, home() {}, leave() {}, to() {}, sound: new Proxy({}, { get: () => () => {} }), eyes, who: 1 } as unknown as Around
  const town = startTown(new T.Scene(), siteNamed('umbra')!, { height: () => 0, dark: () => 0 } as never, around)!
  /** Walks there in a straight line, half a foot at a time, as far as one gets. */
  const walk = (x: number, z: number) => {
    for (let i = 0; i < 400 && Math.hypot(x - me.x, z - me.z) > 0.6; i++) {
      const l = Math.hypot(x - me.x, z - me.z)
      const [u, v] = town.push(me.x + ((x - me.x) / l) * 0.5, me.z + ((z - me.z) / l) * 0.5, me.y, 0.9)
      Object.assign(me, { x: u, z: v })
      me.y = Math.max(0, town.floor(me.x, me.z))
      town.tick(me.x, me.z, 0.05, true, 0, me.y + 5.4)
    }
    return Math.hypot(x - me.x, z - me.z) < 1
  }
  const hint = () => town.hint() ?? ''
  expect(walk(71, -236)).toBe(true)
  expect(me.y).toBeCloseTo(42, 1)
  expect(walk(71, -250)).toBe(true)
  expect(walk(20, -250)).toBe(true)
  expect(walk(15.5, -258.5)).toBe(true)
  expect(me.y).toBeCloseTo(42, 1)
  expect(hint()).toMatch(/the log/)
  expect(walk(-1, -264.5)).toBe(true)
  expect(hint()).toMatch(/look out/)
  // the window is only for looking, and the gate is shut
  expect(walk(-1, -280)).toBe(false)
  expect(me.z).toBeGreaterThan(-269)
  expect(me.y).toBeCloseTo(42, 1)
  expect(walk(0, -254)).toBe(true)
  expect(hint()).toMatch(/gate/)
  expect(walk(0, -246)).toBe(false)
  // off the stair there is only the way that one came
  Object.assign(me, { x: 71, y: town.floor(71, -205, 23), z: -205 })
  expect(me.y).toBeGreaterThan(20)
  expect(walk(55, -205)).toBe(false)
  expect(me.y).toBeGreaterThan(20)
  Object.assign(me, { x: 55, y: 0, z: -205 })
  expect(walk(71, -205)).toBe(false)
  expect(me.y).toBe(0)
  // whoever stands under it stays there
  Object.assign(me, { x: 0, y: 0, z: -262 })
  expect(town.floor(0, -262)).toBeLessThan(1)
  town.dispose()
}, 120_000)
