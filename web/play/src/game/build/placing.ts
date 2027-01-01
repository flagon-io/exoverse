/** One's house on its lot, before one moves in: the map tips over into a small model of the street, and the house drops into it. */
import * as T from 'three'
import { raise } from '@/rules/home/house'
import { original } from '@/rules/home/layout'
import type { Plan, Point } from '@/rules/home/plan'
import { daylight } from '@/scene/light/daylight'
import { onStage, still } from '@/scene/earth/land'
import { buildModel, type Model } from '@/scene/homes/model'
import { leadWithFirst } from '@/engine/render/lead'
import { startPen } from '@/engine/render/pen'
import { pen, Solid } from '@/engine/paint/solid'
import { wishes } from '@/engine/base/wishes'

/** In feet with north up, from the spot that was asked about. */
export type Street = { houses: { outline: Point[]; home?: boolean }[]; roads: { line: Point[]; width: number; kind: string; name?: string }[]; lots: { outline: Point[]; who?: string; why?: string }[]; water: Point[][] }
/** How a plan lies, from the spot that was picked. */
export type Placed = { /** What its lot costs, for whoever moves there. */ terms?: import('@/rules/base/answers').Terms; outline: Point[]; front: Point; share: number; /** Why it can’t stand there. */ why?: string; /** The house fits, and what stands around it doesn’t. */ yard?: boolean; /** A starter home that comes without its shed. */ shedless?: boolean; /** Some of it stands on a street. */ road?: boolean; /** What of its fences and plants has no room there and is left out. */ left?: string[]; /** All of it without that. */ plan?: Plan }
export type Labels = { door: HTMLElement; street: HTMLElement }

const within = (q: Point[], [x, z]: Point) => q.reduce((is, [a, b], i) => { const [c, d] = q[(i + q.length - 1) % q.length]; return b > z !== d > z && x < ((c - a) * (z - b)) / (d - b) + a ? !is : is }, false)
const area = (q: Point[]) => Math.abs(q.reduce((s, [x, z], i) => { const [u, v] = q[(i + 1) % q.length]; return s + x * v - u * z }, 0)) / 2
const mid = (q: Point[]): Point => [q.reduce((n, p) => n + p[0], 0) / q.length, q.reduce((n, p) => n + p[1], 0) / q.length]
/** The closest spot of a street with a name, which is the one a letter would go to. */
function closest(street: Street, [x, z]: Point) {
  let best: { at: Point; far: number; name: string } | null = null
  for (const r of street.roads) if (r.name && r.kind !== 'walk') r.line.slice(1).forEach((b, i) => {
    const a = r.line[i]
    const [u, v] = [b[0] - a[0], b[1] - a[1]]
    const k = Math.max(0, Math.min(1, ((x - a[0]) * u + (z - a[1]) * v) / (u * u + v * v || 1)))
    const at: Point = [a[0] + u * k, a[1] + v * k]
    const far = Math.hypot(at[0] - x, at[1] - z)
    if (!best || far < best.far) best = { at, far, name: r.name! }
  })
  return best as { at: Point; far: number; name: string } | null
}

const [TIP, DROP] = [1.5, 0.75] // seconds
const ease = (k: number) => (k >= 1 ? 1 : 1 - (1 - k) ** 3)
/** Falls, and bounces once. */
const fall = (k: number) => (k >= 1 ? 0 : k < 0.7 ? 1 - (k / 0.7) ** 2 : 0.09 * Math.sin(((k - 0.7) / 0.3) * Math.PI))

/** spot: that of the house, on the street. Null where nothing can be drawn. */
export function startPlacing(el: HTMLElement, street: Street, spot: Point, labels: Labels) {
  let renderer: T.WebGLRenderer
  try {
    renderer = new T.WebGLRenderer({ antialias: false, reversedDepthBuffer: true, powerPreference: 'high-performance' })
    leadWithFirst(renderer)
  } catch {
    return null
  }
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches
  renderer.setPixelRatio(wishes().sharp ? Math.min(devicePixelRatio, 2) : 1)
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = T.PCFShadowMap
  const [canvas, ink, scene, camera] = [renderer.domElement, startPen(renderer, { whole: true }), new T.Scene(), new T.PerspectiveCamera(32, 1, 4, 4000)]
  const { hue, key, keyColor, keyPower } = daylight()
  scene.background = hue.low.clone()
  scene.fog = new T.Fog(hue.low.clone(), 700, 1500)
  const sun = new T.DirectionalLight(keyColor, Math.PI * keyPower)
  sun.castShadow = true
  sun.shadow.mapSize.set(2048, 2048)
  sun.shadow.bias = -0.0005
  sun.shadow.normalBias = 0.1
  Object.assign(sun.shadow.camera, { left: -190, right: 190, top: 190, bottom: -190, near: 10, far: 1200 })
  sun.target.position.set(spot[0], 0, spot[1])
  sun.position.copy(sun.target.position).addScaledVector(key, 500)
  scene.add(sun, sun.target, new T.HemisphereLight(hue.dome, hue.domeFoot, Math.PI * hue.domePower), new T.AmbientLight(hue.all, Math.PI * hue.allPower))

  // ---------- the street ----------
  const made: { dispose: () => void }[] = []
  const flat = (shapes: Point[][], color: string, high: number) => {
    if (!shapes.length) return
    const g = new T.ShapeGeometry(shapes.map((q) => new T.Shape(q.map(([x, z]) => new T.Vector2(x, -z))))).rotateX(-Math.PI / 2)
    const m = still(new T.MeshLambertMaterial({ color, side: T.DoubleSide }))
    const o = new T.Mesh(g, m)
    o.position.y = high
    o.receiveShadow = true
    made.push(g, m)
    scene.add(o)
  }
  const strip = (r: Street['roads'][number]): Point[][] => r.line.flatMap((a, i) => {
    const round = Array.from({ length: 14 }, (_, k): Point => [a[0] + (Math.cos((k / 14) * 2 * Math.PI) * r.width) / 2, a[1] + (Math.sin((k / 14) * 2 * Math.PI) * r.width) / 2])
    const b = r.line[i + 1]
    if (!b) return [round]
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1
    const [u, v] = [((b[1] - a[1]) / l) * (r.width / 2), (-(b[0] - a[0]) / l) * (r.width / 2)]
    return [round, [[a[0] + u, a[1] + v], [b[0] + u, b[1] + v], [b[0] - u, b[1] - v], [a[0] - u, a[1] - v]]]
  })
  const big = 2500
  flat([[[-big, -big], [big, -big], [big, big], [-big, big]]], '#a9cf74', -0.3)
  const mine = street.lots.find((l) => within(l.outline, spot))
  flat(street.lots.filter((l) => l !== mine).map((l) => l.outline), '#9cc766', -0.2)
  if (mine) flat([mine.outline], '#c8ee86', -0.1)
  flat(street.water, '#6cc3e0', -0.05)
  flat(street.roads.filter((r) => r.kind === 'walk').flatMap(strip), '#efe6cf', 0)
  flat(street.roads.filter((r) => r.kind !== 'walk').flatMap(strip), '#8b8fa8', 0.1)
  const [paint, line] = [still(new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide })), still(pen(0.8))]
  made.push(paint, line)
  const solid = (s: Solid) => {
    const both = s.build(paint, line)
    made.push(...both.map((o) => o.geometry))
    return both
  }
  const around = new Solid()
  const [wall, roof, edge] = ['#fbf1dc', '#e6d8bd', '#5f8a3c'].map((c) => new T.Color(c))
  const old = street.houses.find((h) => within(h.outline, spot))
  for (const h of street.houses) if (h !== old && !(mine && within(mine.outline, mid(h.outline)))) around.prism(h.outline, 0, h.home && area(h.outline) > 600 ? 15 : area(h.outline) > 5000 ? 26 : 10, roof, wall)
  for (const l of street.lots) l.outline.forEach(([x, z], i) => { const [u, v] = l.outline[(i + 1) % l.outline.length]; around.line([x, 0.05, z], [u, 0.05, v]) })
  if (mine) for (const [i, a] of mine.outline.entries()) {
    // a low hedge, so that nobody has to guess which lot it is
    const b = mine.outline[(i + 1) % mine.outline.length]
    const l = Math.hypot(b[0] - a[0], b[1] - a[1])
    if (l < 0.5) continue
    const [u, v] = [((b[1] - a[1]) / l) * 0.35, (-(b[0] - a[0]) / l) * 0.35]
    around.prism([[a[0] + u, a[1] + v], [b[0] + u, b[1] + v], [b[0] - u, b[1] - v], [a[0] - u, a[1] - v]], 0, 1, edge)
  }
  scene.add(...solid(around))
  const arrow = new T.Group()
  const point = new Solid()
  point.prism([[-3, 0], [3, 0], [3, 9], [7, 9], [0, 18], [-7, 9], [-3, 9]], 0.4, 1.2, new T.Color('#ff7a3d'))
  arrow.add(...solid(point))
  arrow.visible = false
  scene.add(arrow)

  // ---------- the house ----------
  let house: { id: string; plan: Plan; model: Model; full: boolean } | null = null
  let [asked, gone, frame, before, tipped, dropped, open] = [0, false, 0, 0, calm ? TIP : 0, DROP, false]
  let where = { x: 0, z: 0, turn: 0, reach: 20 }
  const stand = { turn: 0, from: 0, spent: 1 }
  const view = { turn: 0, up: 30, far: 250, goal: 250, own: false }
  /** Without its roof one sees the floor right under it. */
  const seen = () => house?.model.show({ ground: true, base: true, main: true, up: true, roofs: !open })
  /** Puts a house there, or turns the one that is there already, also if another stretch of its fence is left out then. */
  async function put(id: string, plan: Plan, placed: Placed) {
    const turn = (Math.atan2(-placed.front[0], placed.front[1]) * 180) / Math.PI
    const [cos, sin] = [Math.cos((turn * Math.PI) / 180), Math.sin((turn * Math.PI) / 180)]
    const [a, b] = plan.site.house[0]
    const next = { x: spot[0] + placed.outline[0][0] - (a * cos - b * sin), z: spot[1] + placed.outline[0][1] - (a * sin + b * cos), turn, reach: 0 }
    const c = mid(placed.outline)
    const l = Math.hypot(...placed.front) || 1
    next.reach = Math.max(...placed.outline.map((p) => ((p[0] - c[0]) * placed.front[0] + (p[1] - c[1]) * placed.front[1]) / l))
    const mark = ++asked
    const same = house?.id === id
    if (house?.plan !== plan) {
      const made = raise(plan, 'preview.')
      const model = await buildModel(made, 'light', {})
      await model.light()
      if (gone || mark !== asked) return model.dispose()
      if (house) house.model.root.removeFromParent(), house.model.dispose()
      model.furnish(original(plan), false)
      model.spread(0)
      model.seenFrom(140)
      house = { id, plan, model, full: true }
      scene.add(model.root)
      seen()
      if (!same) {
        dropped = calm ? DROP : 0
        stand.spent = 1
      }
    }
    if (same && !calm) {
      stand.from = ((where.turn - turn + 540) % 360) - 180
      stand.spent = 0
    }
    arrow.position.set(spot[0] + c[0] + (placed.front[0] / l) * (next.reach + 5), 0, spot[1] + c[1] + (placed.front[1] / l) * (next.reach + 5))
    arrow.rotation.y = (-turn * Math.PI) / 180
    arrow.visible = true
    // it is looked at from the street, a little from the side
    if (!view.own) view.turn = turn + 28
    where = next
  }

  // ---------- looking at it ----------
  const [toward, at] = [new T.Vector3(), new T.Vector3()]
  const label = (o: HTMLElement, x: number, y: number, z: number, on: boolean, down = 0) => {
    at.set(x, y, z).project(camera)
    const show = on && !!o.textContent && at.z > -1 && at.z < 1 && tipped >= TIP * 0.6 && Math.abs(at.x) < 0.98 && Math.abs(at.y) < 0.96
    o.style.opacity = show ? '1' : '0'
    if (!show) return null
    const [left, top] = [((at.x + 1) / 2) * el.clientWidth, ((1 - at.y) / 2) * el.clientHeight + down]
    o.style.transform = `translate(-50%, -50%) translate(${left}px, ${top}px)`
    return { x: left, y: top }
  }
  const letter = closest(street, spot)
  labels.street.textContent = letter?.name ?? ''
  let shown = 0
  function look(seconds: number) {
    const k = ease(tipped / TIP)
    view.far += (view.goal - view.far) * (calm ? 1 : 1 - Math.exp(-seconds * 8))
    // from right above with north up, the way the map lay, to where one stands on the street
    const goal = ((view.turn + 540) % 360) - 180
    shown = tipped < TIP ? goal * k : shown + (((goal - shown + 540) % 360) - 180) * (view.own ? 1 : 1 - Math.exp(-seconds * 6))
    const [a, up, far] = [(-shown * Math.PI) / 180, ((89.9 + (view.up - 89.9) * k) * Math.PI) / 180, 800 + (view.far * Math.max(1, 1.25 / camera.aspect) - 800) * k]
    // a little on the side of the street, so that it is in the picture
    const lean = letter ? Math.min(28, letter.far * 0.3) / (letter.far || 1) * k : 0
    toward.set(spot[0] + ((letter?.at[0] ?? 0) - spot[0]) * lean, 6 * k, spot[1] + ((letter?.at[1] ?? 0) - spot[1]) * lean)
    camera.position.set(toward.x + Math.sin(a) * Math.cos(up) * far, toward.y + Math.sin(up) * far, toward.z + Math.cos(a) * Math.cos(up) * far)
    camera.lookAt(toward)
    camera.updateMatrixWorld()
    if (house) {
      const spin = where.turn + stand.from * (1 - ease(stand.spent / 0.5))
      const c = mid(house.plan.site.house)
      // turns around its own middle
      const [p, q] = [(where.turn * Math.PI) / 180, (spin * Math.PI) / 180]
      const [mx, mz] = [where.x + c[0] * Math.cos(p) - c[1] * Math.sin(p), where.z + c[0] * Math.sin(p) + c[1] * Math.cos(p)]
      house.model.root.position.set(mx - (c[0] * Math.cos(q) - c[1] * Math.sin(q)), 60 * fall(dropped / DROP), mz - (c[0] * Math.sin(q) + c[1] * Math.cos(q)))
      house.model.root.rotation.y = -q
    }
    const [door, road] = [label(labels.door, arrow.position.x, 5, arrow.position.z, arrow.visible), label(labels.street, letter?.at[0] ?? 0, 1, letter?.at[1] ?? 0, !!letter)]
    // the name of the street makes room for the door, on whichever side of it is closer
    if (door && road) {
      const [wide, high] = [(labels.door.offsetWidth + labels.street.offsetWidth) / 2 + 6, (labels.door.offsetHeight + labels.street.offsetHeight) / 2 + 4]
      const off = road.y - door.y
      if (Math.abs(road.x - door.x) < wide && Math.abs(off) < high) label(labels.street, letter!.at[0], 1, letter!.at[1], true, off < 0 && door.y > high * 1.5 ? -high - off : high - off)
    }
    onStage(() => { ink.draw(scene, camera, 0, 900) })
  }
  const step = (now: number) => {
    frame = requestAnimationFrame(step)
    const seconds = Math.min(0.05, (now - before) / 1000)
    before = now
    tipped = Math.min(TIP, tipped + seconds)
    if (tipped > TIP * 0.7) dropped = Math.min(DROP, dropped + seconds)
    stand.spent = Math.min(1, stand.spent + seconds)
    look(seconds)
  }
  const resize = new ResizeObserver(([{ contentRect: r }]) => {
    if (!r.width || !r.height || gone) return
    renderer.setSize(r.width, r.height)
    camera.aspect = r.width / r.height
    // the panel covers the left of it, so that the middle of the picture is further to the right
    const covered = parseFloat(getComputedStyle(el).getPropertyValue('--covered')) || 0
    if (covered) camera.setViewOffset(r.width, r.height, (-covered / 100) * r.width / 2, 0, r.width, r.height)
    else camera.clearViewOffset()
    camera.updateProjectionMatrix()
  })
  el.prepend(canvas)
  resize.observe(el)
  frame = requestAnimationFrame((now) => ((before = now), step(now)))

  let hold: { x: number; y: number } | null = null
  const down = (e: PointerEvent) => (canvas.setPointerCapture(e.pointerId), (hold = { x: e.clientX, y: e.clientY }))
  const move = (e: PointerEvent) => {
    if (!hold) return
    view.own = true
    view.turn += (e.clientX - hold.x) * 0.35
    view.up = Math.max(8, Math.min(88, view.up + (e.clientY - hold.y) * 0.25))
    hold = { x: e.clientX, y: e.clientY }
  }
  const zoom = (by: number) => void (view.goal = Math.max(70, Math.min(600, view.goal * by)))
  const wheel = (e: WheelEvent) => (e.preventDefault(), zoom(e.deltaY > 0 ? 1.12 : 1 / 1.12))
  const up = () => void (hold = null)
  canvas.addEventListener('pointerdown', down)
  canvas.addEventListener('pointermove', move)
  canvas.addEventListener('pointerup', up)
  canvas.addEventListener('pointercancel', up)
  canvas.addEventListener('wheel', wheel, { passive: false })
  return {
    put, zoom,
    /** Takes the roof off, to look inside. */
    lift(on: boolean) { if (on !== open) view.goal = on ? 130 : 250; open = on; seen() },
    stop() {
      gone = true
      cancelAnimationFrame(frame)
      resize.disconnect()
      house?.model.dispose()
      for (const m of made) m.dispose()
      sun.shadow.map?.dispose()
      ink.dispose()
      renderer.dispose()
      canvas.remove()
    },
  }
}
export type Placing = NonNullable<ReturnType<typeof startPlacing>>
