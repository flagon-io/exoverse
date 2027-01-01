/**
 * How high whatever stands in a place reaches: measured once from right above, so that a camera going around there can keep out of all of
 * it, whatever it was built of.
 */
import * as T from 'three'

const [HALF, SIDE, TOP, LOW] = [960, 640, 1200, -300] // feet to each side, dots across, and from where to where it is looked at

const paint = () => new T.ShaderMaterial({
  side: T.DoubleSide,
  vertexShader: `
    #include <common>
    #include <skinning_pars_vertex>
    varying float high;
    void main() {
      #include <beginnormal_vertex>
      #include <skinbase_vertex>
      #include <begin_vertex>
      #include <skinning_vertex>
      #include <project_vertex>
      vec4 at = vec4(transformed, 1.0);
      #ifdef USE_INSTANCING
        at = instanceMatrix * at;
      #endif
      high = (modelMatrix * at).y;
    }`,
  fragmentShader: `
    varying float high;
    void main() {
      float k = clamp((high - ${LOW}.0) / ${TOP - LOW}.0, 0.0, 1.0) * 255.0;
      gl_FragColor = vec4(floor(k) / 255.0, fract(k), 0.0, 1.0);
    }`,
})

/** Measures it. What comes back says how high the highest thing within so many feet of a spot reaches, or -Infinity. */
export function measure(renderer: T.WebGLRenderer, scene: T.Scene): (x: number, z: number, wide: number) => number {
  const target = new T.WebGLRenderTarget(SIDE, SIDE, { minFilter: T.NearestFilter, magFilter: T.NearestFilter, generateMipmaps: false })
  // looks straight down, with the picture's top at the smallest z
  const eye = new T.OrthographicCamera(-HALF, HALF, HALF, -HALF, 0, TOP - LOW)
  eye.position.set(0, TOP, 0)
  eye.rotation.x = -Math.PI / 2
  eye.updateMatrixWorld()
  const material = paint()
  const hidden: T.Object3D[] = []
  scene.traverseVisible((o) => {
    const m = o as T.Mesh
    // skies, sparks, words in the air, and whatever is only light
    if ((o as T.Points).isPoints || (o as T.Line).isLine || (o as T.Sprite).isSprite || (m.isMesh && (o.renderOrder < 0 || [m.material].flat().some((q) => q.transparent && !q.depthWrite)))) hidden.push(o)
  })
  for (const o of hidden) o.visible = false
  const was = { target: renderer.getRenderTarget(), override: scene.overrideMaterial, background: scene.background, color: renderer.getClearColor(new T.Color()), alpha: renderer.getClearAlpha(), shadows: renderer.shadowMap.enabled }
  const dots = new Uint8Array(SIDE * SIDE * 4)
  try {
    scene.overrideMaterial = material
    scene.background = null
    renderer.shadowMap.enabled = false
    renderer.setRenderTarget(target)
    renderer.setClearColor(0, 0)
    renderer.clear()
    renderer.render(scene, eye)
    renderer.readRenderTargetPixels(target, 0, 0, SIDE, SIDE, dots)
  } finally {
    scene.overrideMaterial = was.override
    scene.background = was.background
    renderer.shadowMap.enabled = was.shadows
    renderer.setClearColor(was.color, was.alpha)
    renderer.setRenderTarget(was.target)
    for (const o of hidden) o.visible = true
    target.dispose()
    material.dispose()
  }
  const by = SIDE / (HALF * 2)
  return (x, z, wide) => {
    let best = -Infinity
    const [a, b, r] = [(x + HALF) * by, (HALF - z) * by, wide * by]
    for (let j = Math.max(0, Math.floor(b - r)); j <= Math.min(SIDE - 1, b + r); j++) for (let i = Math.max(0, Math.floor(a - r)); i <= Math.min(SIDE - 1, a + r); i++) {
      const k = (j * SIDE + i) * 4
      if (dots[k + 3]) best = Math.max(best, LOW + ((dots[k] + dots[k + 1] / 255) / 255) * (TOP - LOW))
    }
    return best
  }
}
