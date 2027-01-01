import * as T from 'three'
import { expect, it } from 'vitest'
import { piece, weld } from './parts'

it('welds without losing a face, nor what it is made of', () => {
  const root = new T.Group()
  root.position.set(5, 0, -3)
  const all = [piece(0), piece(1)].map((p) => p.root)
  all[1].position.x = 9
  root.add(...all)
  const corners = (o: T.Object3D) => { const n = { faces: 0, ink: 0, kinds: new Set<number>() }; o.traverse((m) => { if (m instanceof T.LineSegments) n.ink += m.geometry.attributes.position.count; else if (m instanceof T.Mesh) { n.faces += m.geometry.attributes.position.count; for (const r of m.geometry.userData.kin?.runs ?? []) n.kinds.add(r.family) } }); return n }
  const is = weld(all, root)
  expect(corners(is)).toEqual(corners(root))
  expect(corners(is).kinds.size).toBeGreaterThan(0)
  expect(is.children.length).toBeLessThan(4)
  const [was, now] = [new T.Box3().setFromObject(root), new T.Box3().setFromObject(root.add(is))]
  expect(now.min.distanceTo(was.min) + now.max.distanceTo(was.max)).toBeLessThan(1e-4)
})
