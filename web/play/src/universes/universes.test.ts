import * as T from 'three'
import { expect, test, vi } from 'vitest'
import { EDGE } from '@/rules/space/beyond'
import { UNIVERSES } from '@/rules/universes/culdesac'
import { VISITED } from '@/rules/universes/works'
import { buildUniverses } from './universes'

test('every universe has a look of its own, light enough for any laptop', () => {
  vi.stubGlobal('matchMedia', () => ({ matches: false }))
  const u = buildUniverses()
  u.ready()
  // and what they float in
  expect(u.root.children.length).toBe(UNIVERSES.length + 1)
  let many = 0
  u.root.traverse((o) => {
    if (!(o instanceof T.Mesh || o instanceof T.Points)) return
    expect((o.geometry.getAttribute('position').array as Float32Array).every(Number.isFinite)).toBe(true)
    if (o instanceof T.Mesh) many += (o.geometry.index ?? o.geometry.getAttribute('position')).count / 3
  })
  // those under construction are light, and may be many
  expect(many).toBeLessThan(260_000 + VISITED.length * 13_000)
  // at home there is nothing of it, and out there one sees all of them
  const seen = () => u.root.visible ? u.root.children.filter((o) => o.visible).length : 0
  const eyes = new T.Vector3()
  expect([u.set([0, 0, 0], eyes, 0.1), seen()]).toEqual([0, 0])
  expect([u.set([EDGE * 4.6, EDGE * 1.4, 0], eyes, 0.1), seen()]).toEqual([1, UNIVERSES.length + 1])
  u.dispose()
  vi.unstubAllGlobals()
})
