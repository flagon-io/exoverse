/** One place from many spots, to judge it by. In the page of the film studio: `const v = await import('/views.ts'); v.from('layover', [[[0, 19, 14], [0, 30, -170]]])`. Nothing of it is ever saved. */
import * as T from 'three'
import { type Draw, Pile } from '@/scene/kit/kit'
import { hull, KINDS } from '@/scene/kit/hulls'
import { lens, place, type Shot, studio, type V } from './stage'

const sheet = () => document.getElementById('sheet')!
let cam: ReturnType<typeof studio> | null = null
const places = new Map<string, ReturnType<typeof place>>()
const show = (name: string, wide: number) => { const c = Object.assign(document.createElement('canvas'), { width: wide, height: Math.round((wide * 9) / 16), title: name }); c.getContext('2d')!.drawImage(cam!.canvas, 0, 0, c.width, c.height); sheet().append(c) }
type Look = { columns?: number; /** Of the shadows. */ shade?: number; reach?: number; /** Seconds that go by before each picture. */ wait?: number }
/** Each spot: where one stands, where one looks, and how wide. Says what each took to draw. */
export function from(id: string, spots: [at: V, to: V, fov?: number][], { columns = 2, shade = 110, reach = 200, wait = 0.6 }: Look = {}) {
  cam ??= studio(1920, 1080)
  if (!places.has(id)) places.set(id, place(id, { shade }))
  const at = places.get(id)!
  sheet().replaceChildren()
  sheet().style.gridTemplateColumns = `repeat(${columns}, 1fr)`
  const { info } = cam.renderer
  return spots.map(([p, to, fov = 70]) => {
    const camera = lens(fov)
    camera.position.set(...p)
    camera.lookAt(...to)
    camera.updateMatrixWorld()
    for (let t = 0; t < wait; t += 0.06) at.tick(camera, 0.06, [p[0], p[2]])
    info.autoReset = false
    info.reset()
    cam!.draw({ scene: at.scene, camera, dark: 0.5, reach, tick() {} } satisfies Shot, 0, 0)
    show(p.join(), 1920)
    return `${info.render.calls} calls, ${Math.round(info.render.triangles / 1000)}k faces`
  })
}
/** How long a picture takes from some spot, in milliseconds: the middle one of many, with the graphics card waited for. */
export function cost(id: string, [p, to, fov = 70]: [at: V, to: V, fov?: number], many = 60) {
  const at = places.get(id)!
  const camera = lens(fov)
  camera.position.set(...p)
  camera.lookAt(...to)
  const gl = cam!.renderer.getContext()
  const all = Array.from({ length: many }, () => {
    const t = performance.now()
    at.tick(camera, 0.016, [p[0], p[2]])
    const mid = performance.now()
    cam!.draw({ scene: at.scene, camera, dark: 0.5, reach: 200, tick() {} }, 0, 0)
    gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4))
    return [mid - t, performance.now() - mid]
  })
  const middle = (n: number) => +all.map((a) => a[n]).sort((a, b) => a - b)[many >> 1].toFixed(2)
  return { thinking: middle(0), drawing: middle(1) }
}
/** Some drawings on a table, each by itself. */
export function table(all: Record<string, Draw | [Draw, Draw]>, high = 30, columns = 4, turn = 0.6) {
  cam ??= studio(1920, 1080)
  sheet().replaceChildren()
  sheet().style.gridTemplateColumns = `repeat(${columns}, 1fr)`
  for (const [name, what] of Object.entries(all)) {
    const scene = new T.Scene()
    scene.background = new T.Color('#8a86b8')
    const sun = new T.DirectionalLight('#fff3dc', Math.PI)
    sun.position.set(-40, 62, 70)
    sun.castShadow = true
    sun.shadow.mapSize.set(2048, 2048)
    Object.assign(sun.shadow.camera, { left: -50, right: 50, top: 50, bottom: -50, near: 1, far: 300 })
    const floor = new T.Mesh(new T.CircleGeometry(200, 40).rotateX(-Math.PI / 2), new T.MeshLambertMaterial({ color: '#9f9acb' }))
    floor.receiveShadow = true
    scene.add(sun, new T.HemisphereLight('#dfe2ff', '#a08fb0', Math.PI * 0.55), floor)
    const [body, lamps] = Array.isArray(what) ? what : [what]
    new Pile().put(body, 0, 0, 0, turn).build(scene)
    if (lamps) new Pile().put(lamps, 0, 0, 0, turn).build(scene, { lit: true })
    const camera = lens(30)
    camera.position.set(0, high * 0.9, high * 2.6)
    camera.lookAt(0, high * 0.42, 0)
    camera.updateMatrixWorld()
    cam.draw({ scene, camera, dark: 0.5, reach: 200, tick() {} }, 0, 0)
    show(name, 960)
  }
}
const COLORS = ['#d5402f', '#2f8f8c', '#e0a23c', '#7a6ac0', '#c0432f', '#5aa0c8', '#e58a5a', '#4f9a7a']
export const hulls = () => table(Object.fromEntries(KINDS.map((k, i) => { const h = hull(k, COLORS[i % 8], COLORS[(i + 3) % 8]); return [k, [h.body, h.lamps]] })), 34)
/** The place itself, to take something out of it and see what that was worth. */
export const placed = (id: string) => places.get(id)!
