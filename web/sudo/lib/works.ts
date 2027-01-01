/** What Exoverse stands in the world for everybody, drawn by the game's own code. What begins with @ is the game's (web/play/src), and ~ is the console. */
import * as T from 'three'
import { AFTERNOON } from '@/scene/light/daylight'
import { drawCapitol } from '@/scene/earth/capitols'
import { drawModeled } from '@/scene/earth/faced'
import { onStage, still } from '@/scene/earth/land'
import { drawBrought, drawLandmark } from '@/scene/earth/landmarks'
import { startPen } from '@/engine/render/pen'
import { thinShadow } from '@/engine/render/shade'
import { type Mesh, meshOf, pen, Solid } from '@/engine/paint/solid'
import { readGlb } from '@/rules/base/glb'
import type { Building } from '@/rules/earth/capitals'
import type { Mark } from '@/rules/earth/landmarks'
import type { Modeled } from '@/rules/earth/modeled'
import type { Point } from '@/rules/home/plan'
import type { Work as Whole } from './api'

type Work = Pick<Whole, 'id' | 'kind' | 'model' | 'draw'>

/** Where a building needs the outline that the map has of it, which nobody knows here. */
const ABOUT: Point[] = [[-60, -45], [60, -45], [60, 45], [-60, 45]]
export const readBrought = (file: Uint8Array): Mesh => drawBrought(readGlb(file)).mesh
/** All there is to see of one: the model that stands there now, or else ours. */
export async function shapeOf(w: Work, ours = false): Promise<Mesh> {
  if (w.model && !ours) {
    const r = await fetch(`/api/models/${w.model}/file`, { redirect: 'manual' })
    if (!r.ok) throw new Error('The model didn’t load. Load this page anew')
    return readBrought(new Uint8Array(await r.arrayBuffer()))
  }
  if (w.kind === 'landmark') return (await drawLandmark(w.id as Mark)).mesh
  if (w.kind === 'capitol') return drawCapitol(w.draw as Building).mesh
  const s = new Solid()
  s.stand([0, 0])
  drawModeled(s, w.draw as Modeled, ABOUT, [[1, 0], [0, 1]])
  return s.arrays()
}

const SUN = new T.Vector3(-70, 150, 95).normalize()
const FROM = new T.Vector3(0.5, 0.42, 1).normalize()

/** A piece of grass with one thing on it, be it a shed or a bridge of two miles. Null where nothing can be drawn. */
export function startStage(onLost = () => {}) {
  let renderer: T.WebGLRenderer
  try {
    renderer = new T.WebGLRenderer({ antialias: false, reversedDepthBuffer: true })
  } catch {
    return null
  }
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = T.PCFShadowMap
  renderer.shadowMap.autoUpdate = false
  const canvas = renderer.domElement
  const [ink, scene, camera] = [startPen(renderer, { whole: true }), new T.Scene(), new T.PerspectiveCamera(30, 1.6, 1, 3000)]
  const { hue, keyColor, keyPower } = AFTERNOON
  scene.background = hue.low.clone()
  const fog = (scene.fog = new T.Fog(hue.low.clone(), 500, 1300))
  const sun = new T.DirectionalLight(keyColor, Math.PI * keyPower)
  sun.castShadow = true
  sun.shadow.mapSize.set(2048, 2048)
  thinShadow(renderer, sun)
  sun.shadow.bias = -0.0005
  scene.add(sun, sun.target, new T.HemisphereLight(hue.dome, hue.domeFoot, Math.PI * hue.domePower), new T.AmbientLight(hue.all, Math.PI * hue.allPower))
  const [faces, lines] = [still(new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide })), still(pen(0.8))]
  const lawn = new T.Mesh(new T.CircleGeometry(1, 64).rotateX(-Math.PI / 2), still(new T.MeshLambertMaterial({ color: '#a9cf74' })))
  lawn.receiveShadow = true
  scene.add(lawn)
  const middle = new T.Vector3()
  let on: T.Object3D[] = []
  let far = 100
  let corners: T.Vector3[] = []

  const clear = () => { for (const o of on) { o.removeFromParent(); (o as T.Mesh).geometry.dispose() } on = [] }
  function put(mesh: Mesh) {
    clear()
    on = meshOf(mesh, faces, lines)
    for (const o of on) o.frustumCulled = false
    scene.add(...on)
    const box = new T.Box3().setFromArray(mesh.points)
    const round = Math.max(10, box.getSize(new T.Vector3()).length() / 2)
    box.getCenter(middle)
    corners = [0, 1, 2, 3, 4, 5, 6, 7].map((i) => new T.Vector3(i & 1 ? box.max.x : box.min.x, i & 2 ? box.max.y : Math.max(-1, box.min.y), i & 4 ? box.max.z : box.min.z))
    // and not what it has under the ground
    if (box.min.y < 0) middle.y = Math.max(0, box.max.y / 2)
    far = (round / Math.sin((camera.fov * Math.PI) / 360)) * 1.02
    lawn.scale.setScalar(far * 40)
    // the ground of some of them lies right on the grass
    lawn.position.y = -0.12 - far / 4000
    Object.assign(fog, { near: far * 2.4, far: far * 6.2 })
    sun.target.position.set(middle.x, 0, middle.z)
    sun.position.copy(sun.target.position).addScaledVector(SUN, round * 3)
    Object.assign(sun.shadow.camera, { left: -round * 1.2, right: round * 1.2, top: round * 1.2, bottom: -round * 1.2, near: round * 0.5, far: round * 6 })
    sun.shadow.normalBias = round / 700
    sun.shadow.camera.updateProjectionMatrix()
    renderer.shadowMap.needsUpdate = true
  }
  /** Where one sees all of it from. */
  function eye(above = false) {
    const to = above ? new T.Vector3(0, 1, 0.001).normalize() : FROM
    const right = new T.Vector3(0, 1, 0).cross(to).normalize(), up = to.clone().cross(right)
    const [v, h] = [Math.tan((camera.fov * Math.PI) / 360), Math.tan((camera.fov * Math.PI) / 360) * camera.aspect]
    const away = Math.max(20, ...corners.map((c) => { const p = c.clone().sub(middle); return p.dot(to) + Math.max(Math.abs(p.dot(right)) / h, Math.abs(p.dot(up)) / v) * 1.18 }))
    return new T.Vector3().copy(middle).addScaledVector(to, away)
  }
  /** Whether all of it was ready to be drawn. */
  function paint(): boolean {
    const d = camera.position.distanceTo(middle)
    Object.assign(camera, { near: Math.max(0.5, d * 0.02), far: far * 60 })
    camera.updateProjectionMatrix()
    let whole = false
    onStage(() => { whole = ink.draw(scene, camera, 0, Math.max(260, far * 1.3)) })
    return whole
  }
  const size = (w: number, h: number, sharp = 1) => { renderer.setPixelRatio(sharp); renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix() }
  const lost = (e: Event) => { e.preventDefault(); onLost() }
  canvas.addEventListener('webglcontextlost', lost)
  return {
    canvas, camera, middle, put, eye, paint, size,
    far: () => far,
    stop() {
      clear()
      canvas.removeEventListener('webglcontextlost', lost)
      lawn.geometry.dispose()
      for (const m of [faces, lines, lawn.material]) m.dispose()
      sun.dispose()
      ink.dispose()
      renderer.dispose()
      renderer.forceContextLoss()
    },
  }
}

let stage: ReturnType<typeof startStage> | undefined
const kept = new Map<string, string>()
let last: Promise<unknown> = Promise.resolve()
const breath = () => new Promise((r) => setTimeout(r, 30))
async function shot(w: Work): Promise<string | null> {
  stage ??= startStage(() => { stage = undefined })
  if (!stage) return null
  const mesh = await shapeOf(w)
  const s = stage
  s.size(600, 380)
  s.put(mesh)
  s.camera.position.copy(s.eye())
  s.camera.lookAt(s.middle)
  const until = performance.now() + 20_000
  while (!s.paint()) { if (performance.now() > until || stage !== s) return null; await breath() }
  const blob = await new Promise<Blob | null>((done) => s.canvas.toBlob(done, 'image/webp', 0.9))
  return blob && URL.createObjectURL(blob)
}
/** A small picture of it, for a list. One after the other, and each is kept for as long as the page is open. */
export function pictureOf(w: Work): Promise<string | null> {
  const key = `${w.id} ${w.model ?? ''}`
  const had = kept.get(key)
  if (had) return Promise.resolve(had)
  const next = last.then(async () => {
    const url = kept.get(key) ?? (await shot(w))
    if (url) kept.set(key, url)
    await breath() // the page is somebody's, too
    return url
  })
  last = next.catch(() => {})
  return next
}
