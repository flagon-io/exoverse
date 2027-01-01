import { finePen } from '@/engine/paint/solid'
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
it('knows how far away a line or a strip is that fades, also where the land moves it', () => {
  const made = (m: T.Material, lib: 'basic' | 'lambert') => {
    const shader = { ...T.ShaderLib[lib], uniforms: {} as Record<string, { value: unknown }> }
    m.onBeforeCompile(shader as never, null as never)
    return shader
  }
  const strip = new T.MeshLambertMaterial()
  strip.userData.fades = [10, 50]
  for (const [s, ends] of [[made(finePen(0.6), 'basic'), [8, 38]], [made(strip, 'lambert'), [10, 50]]] as const) {
    expect(s.vertexShader).toMatch(/\n\s*lineFar = gl_Position\.w;/)
    expect(s.fragmentShader).toContain('diffuseColor.a *= 1.0 - smoothstep(lineEnds.x')
    expect((s.uniforms.lineEnds.value as T.Vector2).toArray()).toEqual(ends)
  }
})
