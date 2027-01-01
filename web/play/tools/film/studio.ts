/** The camera itself, by itself: whoever only wants to look at somebody needs none of the places in stage.ts. */
import * as T from 'three'
import { startPen } from '@/engine/render/pen'
import { programsOf } from '@/engine/render/programs'

export type V = [number, number, number]
export type Shot = { scene: T.Scene; camera: T.PerspectiveCamera; /** at: seconds into it. */ tick: (at: number, seconds: number) => void; dark?: number; reach?: number; air?: number; rush?: number }
/** wide, high: in pixels. */
export function studio(wide: number, high: number) {
  // the page is as large as the picture, for whatever asks
  Object.defineProperty(window, 'devicePixelRatio', { value: 1, configurable: true })
  Object.defineProperty(window, 'innerWidth', { value: wide, configurable: true })
  Object.defineProperty(window, 'innerHeight', { value: high, configurable: true })
  const renderer = new T.WebGLRenderer({ antialias: false, reversedDepthBuffer: true, alpha: true, preserveDrawingBuffer: true, powerPreference: 'high-performance' })
  renderer.setPixelRatio(1)
  renderer.setSize(wide, high)
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = T.PCFShadowMap
  // each picture counts here, so that it waits for its shaders, and leaves nothing out
  programsOf(renderer).wait()
  const pen = startPen(renderer)
  return {
    canvas: renderer.domElement, renderer, wide, high,
    draw(s: Shot, at: number, seconds: number) {
      s.camera.aspect = wide / high
      s.tick(at, seconds)
      s.camera.updateProjectionMatrix()
      s.camera.updateMatrixWorld()
      // what is followed through a cloud is drawn on a sheet of its own first
      ;(s.scene.userData.before as ((r: T.WebGLRenderer, seconds: number) => void) | undefined)?.(renderer, seconds)
      renderer.shadowMap.needsUpdate = true
      pen.draw(s.scene, s.camera, s.dark ?? 0.5, s.reach ?? 90, s.rush ?? 0, 0, s.air ?? 0)
    },
  }
}
export type Studio = ReturnType<typeof studio>
