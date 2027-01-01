import * as T from 'three'

/** A shadow is only how deep the light gets. three.js keeps a picture in full color next to it that nobody ever looks at, as large as the shadow itself: here that is as thin as they come. */
export function thinShadow(renderer: Pick<T.WebGLRenderer, 'capabilities'>, { shadow }: T.DirectionalLight) {
  const { x, y } = shadow.mapSize
  const map = new T.WebGLRenderTarget(x, y, { format: T.RedFormat, generateMipmaps: false })
  const depth = new T.DepthTexture(x, y, T.UnsignedIntType)
  depth.compareFunction = renderer.capabilities.reversedDepthBuffer ? T.GreaterEqualCompare : T.LessEqualCompare
  depth.minFilter = depth.magFilter = T.LinearFilter
  map.depthTexture = depth
  shadow.map = map
  // three.js only looks at how wide the light reaches when it makes the picture itself. Without that nothing throws a shadow
  const { updateMatrices } = shadow
  shadow.updateMatrices = (...all) => {
    shadow.updateMatrices = updateMatrices
    shadow.camera.updateProjectionMatrix()
    updateMatrices.apply(shadow, all)
  }
}
