/**
 * Grass one can see the blades of, around whoever walks. A picture of the ground straight from above says where there is lawn and what
 * color and light it has there, so the blades never grow on a street and always belong to what they stand on.
 */
import * as T from 'three'
import { HEAD, LAND, lift, still } from './land'
import { programsOf } from '@/engine/render/programs'

/** What shows in the picture from above: the ground, whatever is painted on it, and the lights. */
export const GROUND = 1
const TUFTS = 17_000
const REACH = 52 // feet
const [WIDE, SIZE] = [128, 512] // of the picture, in feet and in pixels
const [BLADES, LAWN] = [5, 0.36]
/** How far from the edge of the lawn the blades stay, in feet: as far as one of them leans. */
const EDGE = 0.6
const CLEAR = new T.Fog('#ffffff', 1e8, 1e9)

export function startGrass(scene: T.Object3D) {
  const n = TUFTS * BLADES * 3
  const [spot, blade] = [new Float32Array(n * 2), new Float32Array(n * 4)]
  for (let i = 0, k = 0; i < TUFTS; i++) {
    const [x, z] = [Math.random(), Math.random()]
    for (let j = 0; j < BLADES; j++) {
      const [a, far, high] = [Math.random() * Math.PI * 2, Math.random() * 0.28, LAWN * (0.55 + Math.random() * 0.75)]
      for (let c = 0; c < 3; c++, k++) {
        spot.set([x, z], k * 2)
        const side = [-1, 1, 0][c] * (0.05 + (j % 3) * 0.01)
        const out = far + (c === 2 ? high * 0.42 : 0)
        blade.set([Math.cos(a) * out - Math.sin(a) * side, c === 2 ? high : 0, Math.sin(a) * out + Math.cos(a) * side, i / TUFTS], k * 4)
      }
    }
  }
  const geometry = new T.BufferGeometry()
  geometry.setAttribute('position', new T.BufferAttribute(new Float32Array(n * 3), 3))
  geometry.setAttribute('spot', new T.BufferAttribute(spot, 2)).setAttribute('blade', new T.BufferAttribute(blade, 4))
  const target = new T.WebGLRenderTarget(SIZE, SIZE, { type: T.HalfFloatType })
  const uniforms = { ...LAND, mask: { value: target.texture }, maskAt: { value: new T.Vector2() }, me: { value: new T.Vector2() }, time: { value: 0 }, wind: { value: 0.3 } }
  const material = still(
    new T.ShaderMaterial({
      uniforms,
      side: T.DoubleSide,
      transparent: true, // drawn last, and without a depth of its own: the pen would draw around every blade
      depthWrite: false,
      vertexShader: /* glsl */ `
        ${HEAD}
        uniform sampler2D mask;
        uniform vec2 maskAt, me;
        uniform float time, wind;
        attribute vec2 spot;
        attribute vec4 blade;
        varying vec3 tone;
        float isLawn(vec3 c) { return step(c.b * 1.2, c.g) * step(c.r * 1.1, c.g) * step(0.004, c.g); }
        void main() {
          // every tuft stays where it is in the world while one walks through
          vec2 at = me + mod(spot * ${(REACH * 2).toFixed(1)} - me + ${REACH.toFixed(1)}, ${(REACH * 2).toFixed(1)}) - ${REACH.toFixed(1)};
          vec4 under = texture2D(mask, vec2(0.5) + (at - maskAt) * vec2(1.0, -1.0) / ${WIDE.toFixed(1)});
          // no blade leans over the edge of a path: there is lawn all around it as well
          float lawn = isLawn(under.rgb);
          for (int i = 0; i < 4; i++) lawn *= isLawn(texture2D(mask, vec2(0.5) + (at + (i < 2 ? vec2(float(i) * 2.0 - 1.0, 0.0) : vec2(0.0, float(i) * 2.0 - 5.0)) * ${EDGE.toFixed(2)} - maskAt) * vec2(1.0, -1.0) / ${WIDE.toFixed(1)}).rgb);
          // fewer and shorter towards the edge, so that nobody sees where they end
          float far = distance(at, me) / ${REACH.toFixed(1)};
          float tall = lawn * (1.0 - smoothstep(0.4, 0.95, far)) * smoothstep(0.0, 0.3, 1.3 - far - blade.w);
          // gusts run over the lawn in uneven rows, and every blade trembles a little by itself
          float row = at.x * 0.075 + at.y * 0.05 + 0.9 * sin(at.y * 0.045 - at.x * 0.02) - time * 1.5;
          float gust = 0.25 + 1.1 * smoothstep(0.35, 1.0, sin(row)) + 0.3 * sin(at.x * 1.9 + at.y * 2.3 + time * 4.0);
          vec3 p = vec3(at.x + blade.x, blade.y * tall, at.y + blade.z);
          p.xz += blade.y * tall * gust * wind * vec2(0.8, 0.5);
          // and it parts around whoever stands in it
          vec2 away = at - me;
          float near = tall * (1.0 - smoothstep(0.4, 2.2, length(away)));
          p.xz += normalize(away + 0.001) * near * blade.y * 1.3;
          p.y -= near * blade.y * 0.6;
          p.y += landLift(at) - 0.02;
          float up = blade.y / ${(LAWN * 1.3).toFixed(2)};
          tone = under.rgb * mix(vec3(0.96, 0.98, 1.0), vec3(1.2, 1.14, 1.0), up * (0.55 + 0.45 * fract(blade.w * 977.0)));
          // now and then a tuft is only a few ticks of the pen
          if (fract(blade.w * 613.0) < 0.1) tone = under.rgb * vec3(0.24, 0.34, 0.34);
          gl_Position = tall < 0.02 ? vec4(2.0, 2.0, 2.0, 1.0) : projectionMatrix * viewMatrix * vec4(p, 1.0);
        }`,
      fragmentShader: /* glsl */ `
        varying vec3 tone;
        void main() {
          gl_FragColor = vec4(tone, 1.0);
          #include <colorspace_fragment>
        }`,
    }),
  )
  const mesh = new T.Mesh(geometry, material)
  mesh.frustumCulled = false
  mesh.renderOrder = 4
  scene.add(mesh)
  const above = new T.OrthographicCamera(-WIDE / 2, WIDE / 2, WIDE / 2, -WIDE / 2, 1, 4000)
  above.up.set(0, 0, -1)
  above.layers.set(GROUND)
  let last = 0
  const taken = new T.Vector2(NaN, NaN)
  return {
    /** Before the picture itself is drawn. */
    tick(renderer: T.WebGLRenderer, world: T.Scene, x: number, z: number, high: number, now: number, wind: number, calm: boolean) {
      mesh.visible = high < 30
      if (!mesh.visible) return
      uniforms.me.value.set(x, z)
      uniforms.time.value = calm ? 0 : now
      uniforms.wind.value = Math.min(0.75, 0.16 + wind * 0.03)
      if (Math.hypot(x - taken.x, z - taken.y) < 7 && now - last < 1.5) return
      last = now
      // always on whole pixels, or every blade would find another color each time
      const pixel = WIDE / SIZE
      taken.set(Math.round(x / pixel) * pixel, Math.round(z / pixel) * pixel)
      uniforms.maskAt.value.copy(taken)
      const high_ = lift(taken.x, taken.y)
      above.position.set(taken.x, high_ + 2000, taken.y)
      above.lookAt(taken.x, high_, taken.y)
      above.updateMatrixWorld()
      // the shadows are left for the picture that is about to come
      const { needsUpdate } = renderer.shadowMap
      const { background, fog } = world
      renderer.shadowMap.needsUpdate = false
      world.background = null
      // no haze from up there, and no flashlight. But both are there, or all shaders would be made once more
      world.fog = CLEAR
      const lamps = world.children.filter((o): o is T.SpotLight => o instanceof T.SpotLight).map((l) => { const { intensity } = l; l.intensity = 0; return () => (l.intensity = intensity) })
      mesh.visible = false
      renderer.setRenderTarget(target)
      renderer.clear()
      // as soon as all of it can be drawn
      if (!programsOf(renderer).draw(() => renderer.render(world, above))) last = -Infinity
      renderer.setRenderTarget(null)
      mesh.visible = true
      Object.assign(world, { background, fog })
      for (const f of lamps) f()
      renderer.shadowMap.needsUpdate = needsUpdate
    },
    dispose() {
      mesh.removeFromParent()
      geometry.dispose()
      material.dispose()
      target.dispose()
    },
  }
}
