import * as T from 'three'
import { describe, expect, it } from 'vitest'
import { edgesOf } from '@/engine/paint/solid'

describe('the lines of a shape', () => {
  const shapes: Record<string, T.BufferGeometry> = {
    box: new T.BoxGeometry(1, 2, 3), ball: new T.SphereGeometry(0.5, 10, 7), can: new T.CylinderGeometry(0.4, 0.5, 1, 14), lump: new T.IcosahedronGeometry(1, 2),
    open: new T.PlaneGeometry(2, 2, 3, 3), ring: new T.TorusGeometry(1, 0.3, 6, 12), loose: new T.CylinderGeometry(0.4, 0.5, 1, 8).toNonIndexed(), turned: new T.BoxGeometry(1, 1, 1).rotateY(0.7).translate(312.3, -4, 71),
  }
  for (const [name, g] of Object.entries(shapes)) it(`are the ones three.js finds: ${name}`, () => {
    for (const creases of [1, 28, 60, 180]) expect(new Float32Array(edgesOf(g, creases))).toEqual(new T.EdgesGeometry(g, creases).getAttribute('position').array)
  })
})
