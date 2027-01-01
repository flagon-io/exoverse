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

it('puts up what was brought in the place of ours, and nothing where that was put away', async () => {
  const live = await import('@/state/live')
  const { lay } = await import('@/scene/homes/outer')
  const { writeGlb } = await import('@/rules/base/glb')
  const corners = Float32Array.of(-20, 0, 0, 20, 0, 0, 20, 90, 0, -20, 90, 0)
  lay('abc', writeGlb([{ color: '#c8472f', corners, triangles: Uint32Array.of(0, 1, 2, 0, 2, 3), lines: Uint32Array.of(0, 1) }], {}))
  const where = (x: number) => ({ at: { e: 0, s: 0, x, z: 0 }, turn: 0, high: 40 })
  const work = { model: 'abc', clear: [[0, 0, 60]], pad: [40, 40], credit: { by: 'Carla' }, since: 1 }
  vi.spyOn(live, 'call').mockResolvedValue([{ id: 'empire', ...where(1000), work }, { id: 'chrysler', ...where(3000), gone: true }, { id: 'own-1', ...where(5000), work: { ...work, name: 'The Tower' } }])
  const { startMonuments } = await import('./monuments')
  const levels: unknown[][] = []
  const hood = { scene: (w: { x: number; z: number }) => [w.x, w.z], where: (x: number, z: number) => ({ e: 0, s: 0, x, z }), firm: async () => 40, level: (p: unknown[]) => void levels.push(p), dig() {} } as unknown as Neighborhood
  const all = startMonuments(new T.Group(), hood)
  all.tick(0, 0)
  await vi.waitFor(() => expect(all.known()).toBe(true), 8000)
  expect([all.near(1000, 0), all.near(3000, 0), all.near(5000, 0)]).toEqual(['Empire State Building', null, 'The Tower'])
  // somebody of the story may stand there all the same
  expect(all.spot('chrysler')).toMatchObject({ x: 3000, z: 0 })
  expect(levels.at(-1)).toHaveLength(2)
  expect(all.at(5010, 0)?.work?.credit.by).toBe('Carla')
  all.dispose()
}, 10_000)
