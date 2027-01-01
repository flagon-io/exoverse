import * as T from 'three'
import { expect, it, vi } from 'vitest'
import type { Neighborhood } from './neighborhood'

vi.mock('@/state/live', () => ({ call: async () => [{ id: 'empire', at: { e: 0, s: 0, x: 900, z: -400 }, turn: 30, high: 40 }, { id: 'bigben', at: { e: 0, s: 0, x: -700, z: 5200 }, turn: 0, high: 12 }] }))

it('has nothing famous in the scene before it stands where it belongs', async () => {
  const { startMonuments } = await import('./monuments')
  const scene = new T.Group()
  const seen: number[][] = []
  const add = scene.add.bind(scene)
  scene.add = (...all) => { for (const o of all) seen.push([o.position.x, o.position.z]); return add(...all) }
  const hood = { scene: (w: { x: number; z: number }) => [w.x, w.z], where: (x: number, z: number) => ({ e: 0, s: 0, x, z }), firm: async () => 40, level() {}, dig() {} } as unknown as Neighborhood
  const all = startMonuments(scene, hood)
  // whoever looks after them does so only now and then, and on a slow computer that is seconds later
  all.tick(12, 48)
  await vi.waitFor(() => expect(all.known()).toBe(true), 8000)
  expect(seen).toEqual([[900, -400], [-700, 5200]])
}, 10_000)
