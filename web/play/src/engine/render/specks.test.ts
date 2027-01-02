import * as T from 'three'
import { expect, it } from 'vitest'
import { seenBy, speck } from './specks'

it('leaves out what is smaller than a dot, and only while somebody looks', () => {
  const camera = new T.PerspectiveCamera(90)
  camera.position.set(0, 5, 0)
  camera.updateMatrixWorld()
  const lamp = (far: number) => new T.Sphere(new T.Vector3(far, 5, 0), 0.2)
  const seen = (far: number, high = 1000) => { let is = false; seenBy(camera, high, () => (is = !speck(lamp(far)))); return is }
  // at 100 feet 1000 dots are 200 feet
  expect([seen(100), seen(120)]).toEqual([true, false])
  expect(seen(120, 2000)).toBe(true)
  expect(speck(lamp(5000))).toBe(false)
  expect(speck(new T.Sphere(new T.Vector3(), 0))).toBe(true)
})
