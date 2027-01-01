import * as T from 'three'
import { expect, test } from 'vitest'
import { TANK } from '@/rules/lab/labware'
import type { Item } from '@/rules/home/layout'
import type { Rows } from './labkit'
import { buildTank } from './labparts'

test('whoever lives in the tank stays inside of the glass, also when they wave', () => {
  const root = new T.Group()
  const tank = buildTank(root, {} as Item, { join: (_: number, o: T.Object3D) => o } as unknown as Rows)
  const body = root.children.find((o) => o instanceof T.Group && o.children.length > 6)!
  const at = new T.Vector3()
  let most = 0
  for (let i = 0; i < 1800; i++) {
    if (i % 400 === 200) tank.wave()
    // once around it, close by
    tank.tick(1 / 30, i / 30, [Math.sin(i / 250) * 5, Math.cos(i / 250) * 5], 1)
    if (i % 5) continue
    root.updateMatrixWorld(true)
    body.traverse((o) => { if (!(o instanceof T.Mesh)) return; const p = o.geometry.getAttribute('position'); for (let k = 0; k < p.count; k += 3) { at.fromBufferAttribute(p, k).applyMatrix4(o.matrixWorld); most = Math.max(most, Math.hypot(at.x, at.z)) } })
  }
  expect(most).toBeGreaterThan(1.5)
  expect(most).toBeLessThan(TANK.r - 0.08)
})
