import * as T from 'three'
import { expect, it, vi } from 'vitest'
import { POCKET_SITES, siteNamed } from '@/rules/space/planets'
import type { Around } from '@/game/places/towns'
import { doorSpot, WAY_OUT } from './wayback'

const POCKETS = ['layover', 'weekend', 'lab', 'lostfound', 'downstairs', 'eighty', 'ward', 'sameroom', 'river', 'capitol US-UT', 'bureau 0123456789ab']

it('stands behind one, and somewhere else where there is no room for that', () => {
  const [x, z] = doorSpot(10, 20, 0, () => true)
  expect(x).toBeCloseTo(10)
  expect(z).toBeGreaterThan(29) // further than from where it has something to say
  const tight = doorSpot(0, 0, 0, (u, v) => u < -5 && v < 20)
  expect(tight[0]).toBeLessThan(-5)
  // there always is one
  expect(doorSpot(0, 0, 0, () => false).every(Number.isFinite)).toBe(true)
})
it('knows every place that no ship gets into', () => {
  expect(POCKET_SITES.map((s) => s.id).filter((id) => !POCKETS.includes(id))).toEqual([])
})
it('has a way out of each of them, which says so', async () => {
  const pen: unknown = new Proxy({}, { get: (_, k) => (k === 'measureText' ? (t: string) => ({ width: t.length * 40 }) : /create.*Gradient/.test(String(k)) ? () => ({ addColorStop() {} }) : k === 'getImageData' ? (_x: number, _y: number, w: number, h: number) => ({ data: new Uint8ClampedArray(w * h * 4) }) : () => {}), set: () => true })
  const canvas = () => ({ width: 1, height: 1, getContext: () => pen, style: {}, addEventListener() {} })
  vi.stubGlobal('document', { createElement: canvas, createElementNS: canvas, body: {}, documentElement: { dataset: {}, style: { setProperty() {} } }, addEventListener() {} })
  vi.stubGlobal('Path2D', class {})
  vi.stubGlobal('addEventListener', () => {})
  vi.stubGlobal('window', {})
  vi.stubGlobal('EventSource', class { close() {} })
  vi.stubGlobal('getComputedStyle', () => ({ fontFamily: 'sans-serif' }))
  const { startTown } = await import('@/game/places/towns')
  for (const id of POCKETS) for (const docked of [true, false]) {
    const left: string[] = []
    const around = { go: () => left.push('go'), home: () => left.push('home'), leave: () => left.push('leave'), back: () => left.push('back'), docked: () => docked, to() {}, sound: new Proxy({}, { get: () => () => {} }), eyes: () => ({ x: 0, y: 5.4, z: 14, yaw: 0 }), who: 1 } as unknown as Around
    const town = startTown(new T.Scene(), siteNamed(id)!, { height: () => 0, dark: () => 0 } as never, around)!
    const out = town.acts.find((a) => WAY_OUT.test(typeof a.hint === 'string' ? a.hint : a.hint()))
    expect(out, id).toBeTruthy()
    out!.do()
    expect(left.length, id).toBeGreaterThan(0)
  }
}, 240_000)
