import * as T from 'three'
import { describe, expect, it } from 'vitest'
import { fading, GHOSTS } from './fade'

const thing = () => {
  const paint = new T.MeshLambertMaterial()
  const ink = new T.LineBasicMaterial({ transparent: true, opacity: 0.7 })
  const [a, b] = [new T.Mesh(new T.BoxGeometry(), paint), new T.Mesh(new T.BoxGeometry(), paint)]
  return { root: new T.Group().add(a, b, new T.LineSegments(new T.BufferGeometry(), ink)), paint, ink, a }
}
describe('coming and going', () => {
  it('leaves nothing behind when it is there', () => {
    const { root, paint, ink, a } = thing()
    const f = fading(root)
    f.show(0.25)
    expect(GHOSTS.value).toBe(1)
    expect(a.children).toHaveLength(1)
    expect([paint.transparent, paint.opacity, paint.blendColor.r, a.castShadow]).toEqual([true, 0.75, 0.25, false])
    expect(ink.opacity).toBeCloseTo(0.175)
    f.show(0.9)
    expect([GHOSTS.value, a.children.length, a.castShadow]).toEqual([1, 1, true])
    f.show(1)
    expect([GHOSTS.value, a.children.length, a.renderOrder, paint.transparent, paint.opacity, ink.opacity]).toEqual([0, 0, 0, false, 1, 0.7])
  })
  it('is counted out when it goes halfway', () => {
    const f = fading(thing().root)
    f.show(0.5)
    f.dispose()
    f.dispose()
    expect(GHOSTS.value).toBe(0)
  })
})
