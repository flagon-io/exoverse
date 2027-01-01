import * as T from 'three'
import { expect, it } from 'vitest'
import { LAND, onStage } from './land'

it('sees whoever stands in a menu, however high the hill is that the game is on', () => {
  const heights = LAND.land.value.image.data as Float32Array
  const camera = new T.PerspectiveCamera(26, 1, 1, 60)
  camera.position.z = 14
  camera.updateMatrixWorld()
  const view = new T.Frustum().setFromProjectionMatrix(new T.Matrix4().multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse))
  const head = new T.Mesh(new T.SphereGeometry(1), new T.MeshLambertMaterial())
  head.updateMatrixWorld()
  heights.fill(90)
  try {
    // out there it is on top of the hill
    expect(view.intersectsObject(head)).toBe(false)
    onStage(() => expect(view.intersectsObject(head)).toBe(true))
    expect(view.intersectsObject(head)).toBe(false)
  } finally { heights.fill(0) }
})
