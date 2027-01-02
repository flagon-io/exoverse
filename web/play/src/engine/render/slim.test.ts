import * as T from 'three'
import { expect, test } from 'vitest'
import { FINISHES, finishOf, made, SIZES } from '@/engine/paint/finishes'
import { around, slim } from './slim'
import { rect } from '@/rules/home/house'
import { meshOf, prepare, Solid } from '@/engine/paint/solid'

test('a corner still knows what it is made of, and which way it faces', () => {
  const s = new Solid()
  s.prism(rect(0, 0, 20, 8), 0, 12, made('ashlar', '#94705a', { wear: 2 }))
  const m = new T.MeshBasicMaterial()
  const [mesh] = s.build(m, m as never) as T.Mesh[]
  const before = mesh.geometry.clone()
  const g = slim(mesh.geometry, ['position', 'normal'])
  for (const name of ['normal', 'color'] as const) {
    const [a, b] = [before.getAttribute(name), g.getAttribute(name)]
    for (let i = 0; i < a.count; i++) for (const k of ['getX', 'getY', 'getZ'] as const) expect(b[k](i)).toBeCloseTo(a[k](i), 2)
    if (name === 'color') for (let i = 0; i < a.count; i++) expect(b.getW(i)).toBe(a.getW(i))
  }
  const bytes = (q: T.BufferGeometry) => Object.values(q.attributes).reduce((n, a) => n + a.array.byteLength, 0)
  expect(bytes(g)).toBeLessThan(bytes(before) * 0.72)
  // and the page lets go of what the graphics card has
  for (const a of Object.values(g.attributes)) (a as T.BufferAttribute).onUploadCallback()
  expect(g.getAttribute('color').array.length).toBe(0)
  expect(g.getAttribute('color').count).toBe(before.getAttribute('color').count)
  expect(new T.Raycaster(new T.Vector3(3, 30, 3), new T.Vector3(0, -1, 0)).intersectObject(mesh).length).toBeGreaterThan(0)
})
test('every finish fits into half a number', () => {
  for (const name of Object.keys(FINISHES) as (keyof typeof FINISHES)[]) for (const size of SIZES) for (const wear of [0, 3] as const) for (const moss of [false, true]) {
    const code = finishOf(name, { size, wear, moss }).code + 2
    expect(T.DataUtils.fromHalfFloat(T.DataUtils.toHalfFloat(code))).toBe(code)
  }
})

test('puts the same ball around a shape as three.js does', () => {
  let seed = 5
  const roll = () => ((seed = (seed * 16807) % 2147483647) / 2147483647 - 0.5) * 900
  for (const many of [1, 2, 3, 400]) {
    const g = new T.BufferGeometry().setAttribute('position', new T.BufferAttribute(Float32Array.from({ length: many * 3 }, roll), 3))
    const own = around(g)
    g.computeBoundingSphere()
    expect(own).toEqual(g.boundingSphere)
  }
  const none = new T.BufferGeometry().setAttribute('position', new T.BufferAttribute(new Float32Array(0), 3))
  expect(around(none)).toEqual(none.boundingSphere)
})

test('a worker that has a shape ready leaves nothing else to do, and the same comes out', () => {
  const m = new T.MeshBasicMaterial({ vertexColors: true })
  for (const layered of [false, true]) for (const fine of [false, true]) {
    const s = new Solid(layered)
    s.prism(rect(0, 0, 20, 8), 0, 12, fine ? made('ashlar', '#94705a', { wear: 2 }) : new T.Color('#94705a'))
    s.prism(rect(30, 2, 0.2, 8), 1, 3, new T.Color('#335577'))
    s.line([0, 0, 0], [3, 4, 5])
    const mesh = s.arrays()
    const [own, other] = [prepare(mesh), mesh].map((a) => meshOf(a, m, m, 'each').map((o) => slim(o.geometry, ['position', 'normal'])))
    own.forEach((g, i) => {
      const h = other[i]
      expect(Object.keys(g.attributes).sort()).toEqual(Object.keys(h.attributes).sort())
      for (const [name, a] of Object.entries(g.attributes)) { expect(a.itemSize).toBe(h.attributes[name].itemSize); expect(a.normalized).toBe(h.attributes[name].normalized); expect(a.array).toEqual(h.attributes[name].array) }
      expect(g.boundingSphere).toEqual(h.boundingSphere)
      expect(g.userData.kin?.runs).toEqual(h.userData.kin?.runs)
      expect(g.userData.kin?.layered).toBe(h.userData.kin?.layered)
      expect(g.userData.kin?.index?.array).toEqual(h.userData.kin?.index?.array)
      h.computeBoundingBox()
      expect(g.boundingBox).toEqual(h.boundingBox)
    })
  }
})
