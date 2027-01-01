import * as T from 'three'
import { expect, it } from 'vitest'
import { WebGLShadowMap } from 'three/src/renderers/webgl/WebGLShadowMap.js'
import { thinShadow } from './shade'

/** Has three.js itself draw the shadow of one light, without a graphics card, and tells what that light and its map are like after. */
function drawn(reversed: boolean, thin: boolean) {
  const nothing = () => {}
  const renderer = {
    capabilities: { maxTextureSize: 8192, reversedDepthBuffer: reversed }, getRenderTarget: () => null, getActiveCubeFace: () => 0, getActiveMipmapLevel: () => 0, setRenderTarget: nothing, clear: nothing,
    state: { setBlending: nothing, setScissorTest: nothing, viewport: nothing, buffers: { depth: { getReversed: () => reversed, setTest: nothing }, color: { setClear: nothing } } },
  }
  const light = new T.DirectionalLight()
  light.castShadow = true
  light.position.set(30, 200, 40)
  light.shadow.mapSize.set(2048, 2048)
  if (thin) thinShadow(renderer as never, light)
  // after it, as most of them do
  Object.assign(light.shadow.camera, { left: -115, right: 115, top: 115, bottom: -115, near: 20, far: 460 })
  const [scene, eyes] = [new T.Scene(), new T.PerspectiveCamera()]
  const shadows = new WebGLShadowMap(renderer as never, { update: nothing } as never, renderer.capabilities as never)
  shadows.enabled = shadows.needsUpdate = true
  shadows.render([light] as never, scene, eyes)
  const { map, camera, matrix } = light.shadow
  const d = map!.depthTexture!
  return { reach: camera.projectionMatrix.toArray(), matrix: matrix.toArray(), depth: [d.format, d.type, d.compareFunction, d.minFilter, d.magFilter, map!.width, map!.height], color: map!.texture.format }
}
it.each([true, false])('is what three.js makes of it, all but the color nobody sees (reversed: %s)', (reversed) => {
  const [own, thin] = [drawn(reversed, false), drawn(reversed, true)]
  expect(own.reach[0]).toBeCloseTo(2 / 230)
  expect(thin.reach).toEqual(own.reach)
  expect(thin.matrix).toEqual(own.matrix)
  expect(thin.depth).toEqual(own.depth)
  expect([own.color, thin.color]).toEqual([T.RGBAFormat, T.RedFormat])
})
