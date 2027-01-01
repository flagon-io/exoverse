import * as T from 'three'
import { expect, it } from 'vitest'
import { still } from '@/scene/earth/land'
import { rimInk, rimmed } from './rim'

it('is another shader in one’s hands than on the ground, or the hills would lift it out of them', () => {
  expect(still(rimInk()).customProgramCacheKey()).not.toBe(rimInk().customProgramCacheKey())
})
it('goes out from every corner of a box to all three sides', () => {
  const box = rimmed(new T.Group().add(new T.Mesh(new T.BoxGeometry(1, 1, 1).toNonIndexed())), rimInk())
  const rim = (box.children[0] as T.Mesh).children[0] as T.Mesh
  const [p, n] = [rim.geometry.getAttribute('position'), rim.geometry.getAttribute('normal')]
  for (let i = 0; i < p.count; i++) for (const k of ['getX', 'getY', 'getZ'] as const) expect(n[k](i)).toBeCloseTo((Math.sign(p[k](i))) / Math.sqrt(3), 5)
})
