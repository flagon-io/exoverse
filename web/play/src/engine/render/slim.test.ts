import * as T from 'three'
import { expect, test } from 'vitest'
import { FINISHES, finishOf, made, SIZES } from '@/engine/paint/finishes'
import { slim } from './slim'
import { rect } from '@/rules/home/house'
import { Solid } from '@/engine/paint/solid'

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
