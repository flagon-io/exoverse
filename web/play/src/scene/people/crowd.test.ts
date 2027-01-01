import '@/scene/things/articles' // before anything else that loads what people carry, or the two wait for each other
import * as T from 'three'
import { describe, expect, it } from 'vitest'
import { someone } from '@/rules/people/looks'
import { shipyard } from '@/scene/vehicles/distant'
import { buildShip, HULLS } from '@/scene/vehicles/ship'
import { buildPerson } from './person'

const drawn = (o: T.Object3D) => { const all: (T.Mesh | T.LineSegments)[] = []; o.traverseVisible((c) => { if (c instanceof T.Mesh || c instanceof T.LineSegments) all.push(c) }); return all }

describe('somebody far away', () => {
  it('is one piece, and walks', () => {
    for (let n = 0; n < 12; n++) {
      const p = buildPerson('#fff6e2', someone(n * 77 + 3), undefined, undefined, { light: true })
      const all = drawn(p.root)
      expect(all).toHaveLength(1)
      const one = all[0] as T.SkinnedMesh
      const size = () => { p.root.updateMatrixWorld(true); one.skeleton.update(); const b = new T.Box3(); const v = new T.Vector3(); for (let i = 0; i < one.geometry.getAttribute('position').count; i++) b.expandByPoint(one.getVertexPosition(i, v).applyMatrix4(one.matrixWorld)); return b }
      p.root.position.set(400, 3, -250)
      const [full, still] = [buildPerson('#fff6e2', someone(n * 77 + 3)), size()]
      full.root.position.copy(p.root.position)
      const same = new T.Box3().setFromObject(full.root, true)
      // as tall as in full, and standing in the same spot
      expect(Math.abs(still.max.y - same.max.y)).toBeLessThan(0.2)
      expect(Math.abs(still.min.y - same.min.y)).toBeLessThan(0.2)
      expect(still.getCenter(new T.Vector3()).distanceTo(same.getCenter(new T.Vector3()))).toBeLessThan(0.35)
      let stretched = 0
      for (let i = 0; i < 20; i++) {
        p.stride(0.04, 6, true)
        const now = size()
        stretched = Math.max(stretched, now.max.z - now.min.z)
        for (const corner of [now.min, now.max]) expect(one.boundingSphere!.clone().applyMatrix4(one.matrixWorld).containsPoint(corner)).toBe(true)
      }
      expect(stretched).toBeGreaterThan(still.max.z - still.min.z + 0.3)
      p.dispose(); full.dispose()
    }
  })
  it('goes on with the step of the figure it takes the place of', () => {
    const [a, b] = [{}, { light: true }].map((o) => buildPerson('#fff6e2', someone(5), undefined, undefined, o))
    for (let i = 0; i < 31; i++) a.stride(0.02, 6, true)
    b.follow(a.beat())
    expect(b.beat()).toEqual(a.beat())
  })
})
describe('a ship far away', () => {
  it('looks the same in a few pieces', () => {
    const yard = shipyard()
    for (const [up, fuel] of [[false, 0], [true, 2]] as const) {
      const ship = buildShip(HULLS[2])
      for (let i = 0; i < 2; i++) ship.tick(30, { power: +up, legs: !up, on: up, fuel })
      const [all, few] = [drawn(ship.root), drawn(yard.build(HULLS[2], up, fuel))]
      expect(all.length).toBeGreaterThan(40)
      expect(few.length).toBeLessThan(10)
      const corners = (list: typeof all) => list.reduce((n, o) => n + (o.geometry.index ?? o.geometry.getAttribute('position')).count, 0)
      expect(corners(few)).toBe(corners(all))
    }
    yard.dispose()
  })
})
