/**
 * New York behind the title, for whoever has no lot to look at yet: the statue in the harbor, and downtown across the water as
 * OpenStreetMap has it. Nothing in here knows where anybody lives.
 *
 * harbor.webp is the first picture of this, taken from it: the page shows that at once, and the harbor starts to move where the picture
 * stood. After changing anything in here, take it again: docs/look.md says how.
 */
import * as T from 'three'
import type { Point } from '@/rules/home/plan'
import { dice } from '@/rules/base/dice'
import { daylight } from '@/scene/light/daylight'
import { tree } from '@/scene/homes/foliage'
import { detailed, still } from '@/scene/earth/land'
import { drawLandmark, Kit, ringOf } from '@/scene/earth/landmarks'
import buildings from '../../../../../content/skylines/newyork.json'
import { made as of } from '@/engine/paint/finishes'
import { leadWithFirst } from '@/engine/render/lead'
import { startPace } from '@/engine/render/pace'
import { LADDER, lastStep, onQuality, setStep, quality } from '@/engine/render/quality'
import { startPen } from '@/engine/render/pen'
import { thinShadow } from '@/engine/render/shade'
import { buildSky } from '@/scene/earth/sky'
import { meshOf, pen, Solid } from '@/engine/paint/solid'
import { splash, tickWater } from '@/scene/earth/water'
import { wishes } from '@/engine/base/wishes'

const paint = (c: string) => new T.Color(c)
/** Feet from the statue: x to the east, z to the south. */
const FAR = 830 // from where one stands to the statue
const [LOOK, UP] = [212, 3.2] // from where one stands, in degrees clockwise from the north of it, and over it
const HIGH = 152 // what the picture is centered on
const SWAY = [5, 64] // degrees to each side, and seconds there and back
/** Half the height of the picture at that distance, as its tangent. The page scales the still picture by the same rule: .harbor img. */
const LENS = Math.tan((15 * Math.PI) / 180)
const WIDE = 1.9 // a picture less wide than this shows more above and below instead of less to the sides
const NARROW = 0.8 // the same for a phone, where the title lies under it
const ROUND = 330 // how far around the statue shadows fall

/** The land at the edge of the water, roughly: it is seen from so low that no more of it shows than a line. */
const SHORES: Point[][] = [
  [[6350, -5150], [7050, -4300], [8300, -4350], [9900, -5000], [11900, -6300], [13300, -7600], [16500, -8300], [26000, -9000], [32000, -36000], [12000, -36000], [9300, -19000], [7600, -11500], [6500, -8200]],
  // Jersey City
  [[-1200, -7600], [2500, -7500], [3250, -8300], [3300, -10200], [3800, -11600], [4100, -14500], [4100, -17000], [5000, -17600], [6500, -24000], [-9000, -24000], [-9000, -9000]],
  [[7000, 900], [8900, 500], [9900, -700], [8900, -2300], [7600, -2500], [6700, -1000]],
  [[12200, 1500], [11200, -1600], [12700, -3700], [14600, -5400], [30000, -6200], [30000, 1500]],
]

/** Lets the browser see to whoever is typing before going on. */
const breathe = () => new Promise<void>((go) => setTimeout(go))

/** Builds it bit by bit: somebody may be filling in a form in front of it. */
export async function buildHarbor(gone: () => boolean) {
  const root = new T.Group()
  const made: { dispose: () => void }[] = []
  const faces = still(new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide }))
  const ink = still(pen(0.8))
  made.push(faces, ink)
  const add = (mesh: ReturnType<Solid['arrays']>, inked = true) => {
    const both = meshOf(mesh, faces, ink)
    made.push(...both.map((o) => o.geometry))
    const g = new T.Group().add(...(inked ? both : both.slice(0, 1)))
    root.add(g)
    return g
  }
  const water = new T.Mesh(new T.CircleGeometry(60_000, 72).rotateX(-Math.PI / 2), detailed(still(new T.MeshLambertMaterial({ color: '#3fa7cf' })), 'water'))
  water.position.y = -1
  water.receiveShadow = true
  made.push(water.geometry, water.material as T.Material)
  root.add(water)

  const dispose = () => { root.removeFromParent(); for (const m of made) m.dispose() }

  await breathe()
  const statue = add((await drawLandmark('liberty')).mesh)
  // the real one looks further to the east, and would show us her shoulder
  statue.rotation.y = -0.06

  await breathe()
  // her island: a wall around it, lawn, and trees that leave the view open
  const roll = dice(7)
  const [isle, green] = [new Solid(), ['#5f9a46', '#6fae4e', '#4f8a4a'].map(paint)]
  const shore = Array.from({ length: 28 }, (_, i): Point => { const a = (i / 28) * Math.PI * 2; return [Math.sin(a) * 285, Math.cos(a) * 250] })
  isle.prism(shore, -6, 5, paint('#86b94a'), of('ashlar', '#b9ab93', { size: 3, wear: 1 }))
  for (let i = 0; i < 60; i++) {
    const a = roll() * Math.PI * 2
    const r = 190 + roll() * 52
    // from the front one looks at the stone, and not at leaves
    if (Math.abs(((a * 180) / Math.PI + 32 + 180) % 360 - 180) < 40) continue
    tree(isle, Math.sin(a) * r, Math.cos(a) * r, 15 + roll() * 6, 30 + roll() * 14, green[i % 3])
  }
  add(isle.arrays())

  await breathe()
  const land = new Solid()
  for (const s of SHORES) land.prism(s, -6, 9, paint('#7fae55'), paint('#a99c88'), false)
  for (let i = 0; i < 150; i++) {
    // the park at the tip of Manhattan
    const k = roll()
    tree(land, 6500 + k * 2300 + roll() * 260, -5050 + Math.sin(k * Math.PI) * 560 - roll() * 320, 26 + roll() * 10, 44 + roll() * 22, green[i % 3])
  }
  add(land.arrays(), false)

  let town = new Solid()
  const walls = ['#d8c3a0', '#c9a685', '#e3d9c6', '#a9b9c9', '#8fa9c4', '#c4ccd3', '#b58f78', '#7f9ab8'].map(paint)
  const dark = walls.map((c) => c.clone().multiplyScalar(0.72))
  for (const [i, [high, low, ...flat]] of (buildings as number[][]).entries()) {
    if (i % 90 === 0) {
      if (i) add(town.arrays())
      town = new Solid()
      await breathe()
      if (gone()) break
    }
    const base = Array.from({ length: flat.length / 2 }, (_, i): Point => [flat[i * 2] * 4, flat[i * 2 + 1] * 4])
    const n = Math.abs(flat[0] * 7 + flat[1] * 13 + high) % walls.length
    town.prism(base, low, high, walls[n], walls[n], high > 240)
    // floors, as bands: every window would only be noise at this distance
    if (high < 330 || low > 0 || -base[0][1] > 14_000) continue
    const mid = base.reduce((s, p) => [s[0] + p[0] / base.length, s[1] + p[1] / base.length], [0, 0])
    const out = base.map(([x, z]): Point => [mid[0] + (x - mid[0]) * 1.012, mid[1] + (z - mid[1]) * 1.012])
    for (let y = 60; y < high - 40; y += 52) out.forEach((a, i) => {
      const b = out[(i + 1) % out.length]
      town.triangles([[a[0], y, a[1]], [b[0], y, b[1]], [b[0], y + 18, b[1]], [a[0], y, a[1]], [b[0], y + 18, b[1]], [a[0], y + 18, a[1]]], dark[n])
    })
  }
  add(town.arrays())

  // the tall one: a square that turns into another square on its way up
  const [one, glass, bright] = [new Kit(), paint('#7fa9cf'), paint('#a9cbe6')]
  const [low, top] = [ringOf(4, 144, 144, 186, 0, 0, 0.5), ringOf(4, 102, 102, 1368)]
  one.loft([ringOf(4, 144, 144, 0, 0, 0, 0.5), low], paint('#b8c9d6'))
  low.forEach((a, i) => {
    const [b, up, back] = [low[(i + 1) % 4], top[(i + 1) % 4], top[i]]
    one.s.triangles([a, b, up], glass)
    one.s.triangles([a, up, back], bright)
    one.s.line(a, up, b)
    one.s.line(back, up)
  })
  one.loft([top, ringOf(4, 102, 102, 1392)], glass)
  one.drum(0, 0, 62, 1392, 1408, paint('#c4ccd3'))
  one.bar([0, 1408, 0], [0, 1776, 0], 15, paint('#dfe5ea'))
  const tall = add(one.s.arrays())
  tall.position.set(8677, 0, -8740)
  tall.rotation.y = -0.5
  return { root, dispose }
}

/** Shows it until it is stopped; null where nothing can be drawn. ready: the first picture is there. */
export function startVista(el: HTMLElement, ready: () => void): (() => void) | null {
  let renderer: T.WebGLRenderer
  try {
    renderer = new T.WebGLRenderer({ antialias: false, reversedDepthBuffer: true, alpha: true, powerPreference: 'high-performance' })
    leadWithFirst(renderer)
  } catch {
    return null
  }
  const quiet = matchMedia('(prefers-reduced-motion: reduce)')
  const sharp = () => renderer.setPixelRatio((wishes().sharp ? Math.min(devicePixelRatio, 2) : Math.min(devicePixelRatio, 1) * 0.75) * quality.ratio)
  // it is kept as quick as the game is, but there is far less in it: what it finds out about this machine is no use to the game
  const rhythm = startPace({ worth: LADDER.map((l) => l.worth), at: lastStep(false), go: (n) => setStep(n, false) })
  const unquality = onQuality(sharp)
  sharp()
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = T.PCFShadowMap
  renderer.shadowMap.autoUpdate = false
  const [canvas, ink, scene, camera] = [renderer.domElement, startPen(renderer, { whole: true }), new T.Scene(), new T.PerspectiveCamera(30, 1, FAR * 0.1, 80_000)]
  const { hue, key, keyColor, keyPower } = daylight()
  const sky = buildSky()
  sky.light(daylight())
  sky.cover(0.2)
  scene.background = hue.low.clone()
  scene.fog = new T.Fog(hue.low.clone(), 5000, 42_000)
  const sun = new T.DirectionalLight(keyColor, Math.PI * keyPower)
  sun.castShadow = true
  sun.shadow.mapSize.set(4096, 4096)
  thinShadow(renderer, sun)
  sun.shadow.bias = -0.0005
  sun.shadow.normalBias = ROUND / 2048
  Object.assign(sun.shadow.camera, { left: -ROUND, right: ROUND, top: ROUND, bottom: -ROUND, near: ROUND * 0.1, far: ROUND * 6 })
  sun.position.copy(key).multiplyScalar(ROUND * 3)
  // a tone of its own for each way a wall can face, as in the game
  const sides = ([[1, 0.15, 0, 0.12], [0, 0.15, 1, 0.07], [-1, 0.15, 0, 0.03]] as const).map(([x, y, z, k]) => {
    const l = new T.DirectionalLight(hue.side, Math.PI * k)
    l.position.set(x, y, z)
    return l
  })
  scene.add(sky.root, sun, sun.target, ...sides, new T.HemisphereLight(hue.dome, hue.domeFoot, Math.PI * hue.domePower), new T.AmbientLight(hue.all, Math.PI * hue.allPower))

  let [gone, frame, before, spent] = [false, 0, 0, 0]
  let fish = 2
  // the pointer draws in the water, wherever nothing else is under it
  const [ray, spot, flat] = [new T.Raycaster(), new T.Vector3(), new T.Plane(new T.Vector3(0, 1, 0), 1)]
  let drew: [x: number, z: number] = [0, 0]
  const touch = (e: PointerEvent) => {
    if (quiet.matches || !city || (e.target as Element | null)?.closest?.('.panel, a, button')) return
    const r = canvas.getBoundingClientRect()
    ray.setFromCamera(new T.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, 1 - ((e.clientY - r.top) / r.height) * 2), camera)
    if (!ray.ray.intersectPlane(flat, spot) || spot.length() > 4000) return
    const pressed = e.type === 'pointerdown'
    if (!pressed && Math.hypot(spot.x - drew[0], spot.z - drew[1]) < 26) return
    drew = [spot.x, spot.z]
    splash(spot.x, spot.z, pressed ? 2 : 1.35)
  }
  addEventListener('pointermove', touch)
  addEventListener('pointerdown', touch)
  let city: Awaited<ReturnType<typeof buildHarbor>> | null = null
  /** Whether all of it was there in the last picture, and whether that was said. */
  let [whole, told] = [false, false]
  function look(seconds: number) {
    const [a, up] = [((LOOK + SWAY[0] * Math.sin((spent / SWAY[1]) * Math.PI * 2)) * Math.PI) / 180, (UP * Math.PI) / 180]
    const wide = el.clientWidth > 700
    // for the still picture tools/harbor.ts asks for one that shows more to every side than a window ever does
    const lens = LENS * (Number(el.dataset.lens) || Math.max(1, (wide ? WIDE : NARROW) / camera.aspect))
    camera.fov = (Math.atan(lens) * 360) / Math.PI
    camera.position.set(Math.sin(a) * Math.cos(up) * FAR, HIGH + Math.sin(up) * FAR, -Math.cos(a) * Math.cos(up) * FAR)
    camera.lookAt(0, HIGH, 0)
    camera.updateProjectionMatrix()
    camera.updateMatrixWorld()
    sky.tick(camera.position, seconds)
    whole = ink.draw(scene, camera, 0, FAR * 1.6)
  }
  const step = (at: number) => {
    if (gone) return
    frame = requestAnimationFrame(step)
    const seconds = Math.min(0.05, (at - before) / 1000)
    if (told && at - before < 400 && !document.hidden) rhythm(at - before)
    before = at
    if (whole && !told) told = true, ready()
    if (quiet.matches) return void (whole || look(0))
    spent += seconds
    tickWater(seconds)
    if ((fish -= seconds) < 0) { fish = 2 + Math.random() * 5; const a = Math.random() * 7; splash(Math.sin(a) * (330 + Math.random() * 300), Math.cos(a) * (330 + Math.random() * 300), 1.4) }
    look(seconds)
  }
  const resize = new ResizeObserver(([{ contentRect: r }]) => {
    if (!r.width || !r.height || gone) return
    renderer.setSize(r.width, r.height)
    camera.aspect = r.width / r.height
    look(0)
  })
  el.append(canvas)
  void buildHarbor(() => gone).then(async (made) => {
    if (gone) return made.dispose()
    city = made
    scene.add(made.root)
    renderer.shadowMap.needsUpdate = true
    // off the page's own time, where the browser can
    await ink.ready(scene, camera)
    if (gone) return
    resize.observe(el)
    frame = requestAnimationFrame((at) => ((before = at), step(at)))
  }).catch((e: Error) => console.warn('No New York, only its picture:', e.message))
  return () => {
    gone = true
    unquality()
    cancelAnimationFrame(frame)
    removeEventListener('pointermove', touch)
    removeEventListener('pointerdown', touch)
    resize.disconnect()
    city?.dispose()
    sky.dispose()
    sun.shadow.map?.dispose()
    ink.dispose()
    renderer.dispose()
    canvas.remove()
  }
}
