import * as T from 'three'
import { expect, it } from 'vitest'
import { dice } from '@/rules/base/rough'
import { plain } from './chunks'

/** Many small things in one mesh, one after the other. */
function heap(indexed: boolean) {
  const roll = dice(5)
  const [points, index]: [number[], number[]] = [[], []]
  for (let n = 0; n < 400; n++) {
    const [x, y, z] = [roll() * 40, roll() * 9, roll() * 40]
    for (let k = 0; k < 8; k++) {
      const first = points.length / 3
      for (let c = 0; c < 3; c++) points.push(x + roll() * 2, y + roll() * 2, z + roll() * 2), index.push(first + c)
    }
  }
  const g = new T.BufferGeometry().setAttribute('position', new T.Float32BufferAttribute(points, 3))
  if (indexed) g.setIndex(index)
  const m = new T.Mesh(g, new T.MeshBasicMaterial({ side: T.DoubleSide }))
  m.position.set(3, 1, -2)
  m.rotation.y = 0.7
  m.updateMatrixWorld()
  return m
}

it.each([false, true])('hits what three.js hits, and leaves the mesh as it was (index: %s)', (indexed) => {
  const m = heap(indexed)
  const roll = dice(9)
  let some = 0
  for (let n = 0; n < 300; n++) {
    if (n === 150) m.geometry.setDrawRange(300, 6000)
    if (n === 225) { m.geometry.getAttribute('position').setXYZ(310, 20, 4, 20); m.geometry.getAttribute('position').needsUpdate = true; m.geometry.boundingBox = m.geometry.boundingSphere = null }
    const caster = new T.Raycaster(new T.Vector3(roll() * 40, roll() * 9, roll() * 40), new T.Vector3(roll() - 0.5, (roll() - 0.5) * 0.4, roll() - 0.5).normalize(), 0, 30)
    const [now, before]: [T.Intersection[], T.Intersection[]] = [[], []]
    m.raycast(caster, now)
    plain.call(m, caster, before)
    const told = (all: T.Intersection[]) => all.map((h) => [h.faceIndex, h.distance])
    expect(told(now)).toEqual(told(before))
    some += now.length
  }
  expect(some).toBeGreaterThan(50)
  expect(m.geometry.drawRange).toMatchObject({ start: 300, count: 6000 })
})
