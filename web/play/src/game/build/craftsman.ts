/** Building with the pointer: draws rooms and walls on the lot, sets doors, furniture and plants down, and knocks things over. */
import * as T from 'three'
import { addHole, addRoom, addWall, compile, type Craft, floorHeight, type Hit, hitAt, HOLES, type Hole, knock, LEVELS, type Placed, STAIR, wallAt } from '@/rules/home/craft'
import { known, parts } from '@/rules/home/furniture'
import { turned } from '@/rules/home/house'
import type { Item } from '@/rules/home/layout'
import type { Floor, Point } from '@/rules/home/plan'
import { dry, land } from '@/rules/home/settle'
import { middle } from '@/rules/earth/tile'
import type { Spot } from '@/rules/play/walk'
import { type Bench, floorsOf, type Site } from './workbench'

export type Tool =
  | { do: 'hand' } | { do: 'hammer' } | { do: 'room' } | { do: 'wall' } | { do: 'floor' } | { do: 'stairs' } | { do: 'fence' } | { do: 'deck' }
  | { do: 'hole'; kind: Hole }
  | { do: 'plant'; kind: 'tree' | 'spruce' | 'bush' }
  | { do: 'thing'; kind: string; w: number; d: number; h: number; up: number; name?: string }
export type Work = {
  craft: () => Craft
  tool: () => Tool
  floor: () => Floor
  finish: () => string
  /** How high the walls stand as they are shown. */
  tall: () => number
  picked: () => Hit | null
  pick: (hit: Hit | null) => void
  put: (c: Craft) => void
  say: (text: string | null) => void
  /** After something was put down that one goes on working on, as a bed that is to be planted. */
}
type Box = [x0: number, y0: number, z0: number, x1: number, y1: number, z1: number]
const REACH = 70 // feet of grid to each side
const [GOOD, BAD, PICK] = ['#00a39c', '#d8432b', '#f0a92e'].map((c) => new T.Color(c))
const feet = (n: number) => { const all = Math.round(Math.abs(n) * 12); return `${Math.floor(all / 12)}′${all % 12 ? ` ${all % 12}″` : ''}` }

export function craftsman(v: Bench, hood: Site, id: string, work: Work) {
  const canvas = v.renderer.domElement
  const root = new T.Group()
  v.scene.add(root)
  const grid = (step: number, opacity: number) => {
    const points: number[] = []
    for (let u = -REACH; u <= REACH; u += step) points.push(u, 0, -REACH, u, 0, REACH, -REACH, 0, u, REACH, 0, u)
    const g = new T.LineSegments(new T.BufferGeometry().setAttribute('position', new T.Float32BufferAttribute(points, 3)), new T.LineBasicMaterial({ color: '#ffffff', transparent: true, opacity, depthWrite: false }))
    g.renderOrder = 3
    return g
  }
  const lines = [grid(1, 0.12), grid(5, 0.3)]
  root.add(...lines)
  const ghost = new T.Mesh(new T.BufferGeometry(), new T.MeshBasicMaterial({ transparent: true, opacity: 0.5, depthTest: false, side: T.DoubleSide }))
  ghost.renderOrder = 30
  ghost.frustumCulled = false
  root.add(ghost)
  let sample: T.Group | null = null
  let sampleOf = ''
  let spot: Spot = { x: 0, z: 0, turn: 0 }
  let high = 0
  let settled = false
  /** Where the lot is now, and how high the land there. */
  const settle = () => {
    const lot = hood.lot(id)
    if (!lot) return false
    // when the house was moved, the view goes along
    if (settled && Math.hypot(lot.spot.x - spot.x, lot.spot.z - spot.z) > 0.01 && Math.hypot(lot.spot.x - spot.x, lot.spot.z - spot.z) < 200) {
      const by = new T.Vector3(lot.spot.x - spot.x, 0, lot.spot.z - spot.z)
      v.camera.position.add(by)
      v.controls.target.add(by)
    }
    settled = true
    ;({ spot, high } = lot)
    root.position.set(spot.x, 0, spot.z)
    root.rotation.y = (-spot.turn * Math.PI) / 180
    for (const l of lines) l.position.y = work.floor() === 'main' ? 0.1 : level() + 0.06
    return true
  }
  const show = (boxes: Box[], color = GOOD) => {
    ghost.geometry.dispose()
    const all = boxes.map(([a, b, c, d, e, f]) => new T.BoxGeometry(d - a, e - b, f - c).translate((a + d) / 2, (b + e) / 2, (c + f) / 2).toNonIndexed().getAttribute('position').array)
    ghost.geometry = new T.BufferGeometry().setAttribute('position', new T.Float32BufferAttribute(all.flatMap((a) => [...a]), 3))
    ;(ghost.material as T.MeshBasicMaterial).color = color
    ghost.visible = boxes.length > 0
  }
  const ray = new T.Raycaster()
  /** The spot on the lot under the pointer, at some height. */
  function under(e: { clientX: number; clientY: number }, y: number): Point | null {
    const r = canvas.getBoundingClientRect()
    ray.setFromCamera(new T.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, 1 - ((e.clientY - r.top) / r.height) * 2), v.camera)
    const at = ray.ray.intersectPlane(new T.Plane(new T.Vector3(0, 1, 0), -(high + y)), new T.Vector3())
    return at && turned(0, 0, -spot.turn, [at.x - spot.x, at.z - spot.z])
  }
  /** A copy of a home has its floors where that has them. */
  const level = () => { const on = work.craft().base && hood.lot(id); return on ? Math.min(...floorsOf(on.house, work.floor())) : LEVELS[work.floor()] }
  /** How far something reaches up from its floor. */
  function top(c: Craft, hit: Hit) {
    if (hit.what === 'things') return c.things[hit.index].up + c.things[hit.index].h - level()
    if (hit.what === 'plants') return (c.plants[hit.index].kind === 'bush' ? 3 : 10) - level()
    if (hit.what === 'fences') return 6 - level()
    if (hit.what === 'solids') return c.solids[hit.index].high - level()
    return hit.what === 'wall' || hit.what === 'openings' ? work.tall() : hit.what === 'stairs' ? 5 : 0
  }
  const foot = (c: Craft, hit: Hit) => (hit.what === 'things' ? c.things[hit.index].up - level() : hit.what === 'solids' ? c.solids[hit.index].low - level() : -99)
  /** What the pointer touches first on its way down to the floor, and where. */
  function touch<V>(e: PointerEvent, at: (p: Point, y: number) => V | null): V | null {
    // in a copy of the home some rooms lie lower than others
    for (let y = work.tall(); y > (work.craft().base ? -5.4 : work.floor() === 'main' ? -0.95 : -0.1); y -= 0.15) {
      const p = under(e, level() + y)
      const found = p && at(p, y)
      if (found) return found
      // the floor is in the way of whatever lies behind it
      if (p && work.craft().base && (floorHeight(work.craft(), work.floor(), ...p) ?? -99) > level() + y + 0.2) return null
    }
    return null
  }
  const touched = (e: PointerEvent) => {
    const c = work.craft()
    return touch(e, (p, y) => { const hit = hitAt(c, work.floor(), ...p); return hit && y <= top(c, hit) + 0.1 && y >= foot(c, hit) - 0.1 ? hit : null })
  }
  const floorUnder = (e: PointerEvent) => touch(e, (p, y) => ((floorHeight(work.craft(), work.floor(), ...p) ?? -99) >= level() + y ? p : null))
  const wallUnder = (e: PointerEvent) => touch(e, (p) => (wallAt(work.craft(), work.floor(), ...p, 0.4) ? p : null))
  const snap = (p: Point, step: number, free: boolean): Point => (free ? p : p.map((n) => Math.round(n / step) * step) as Point)
  let turn = 0
  let handTurned = false
  type Drag = { from: Point; tool: Tool; index?: number; start?: Point }
  let drag: Drag | null = null
  let last: PointerEvent | null = null

  const wallBox = (along: 'x' | 'z', line: number, from: number, to: number, y: number, tall = 4.3): Box => (along === 'x' ? [from, y, line - 0.25, to, y + tall, line + 0.25] : [line - 0.25, y, from, line + 0.25, y + tall, to])
  function boxesOf(c: Craft, hit: Hit): Box[] {
    // rooms of the home don't all lie on one level
    const [cx, cz] = hit.what === 'wall' ? (hit.wall.along === 'x' ? [(hit.wall.from + hit.wall.to) / 2, hit.wall.line] : [hit.wall.line, (hit.wall.from + hit.wall.to) / 2]) : hit.what === 'openings' && c.openings[hit.index] ? (c.openings[hit.index].along === 'x' ? [(c.openings[hit.index].from + c.openings[hit.index].to) / 2, c.openings[hit.index].line] : [c.openings[hit.index].line, (c.openings[hit.index].from + c.openings[hit.index].to) / 2]) : [0, 0]
    const lows = c.base ? ([[-1, 0], [1, 0], [0, -1], [0, 1]] as Point[]).map(([u, v]) => floorHeight(c, work.floor(), cx + u, cz + v)).filter((n) => n !== null) : []
    const y = (hit.what === 'wall' || hit.what === 'openings') && lows.length ? Math.min(...lows) : level()
    if (hit.what === 'wall') return [wallBox(hit.wall.along, hit.wall.line, hit.wall.from, hit.wall.to, y)]
    if (hit.what === 'openings') { const o = c.openings[hit.index]; return o ? [wallBox(o.along, o.line, o.from, o.to, y + o.sill, Math.min(o.head, 4.3) - Math.min(o.sill, 4))] : [] }
    if (hit.what === 'things') {
      const t = c.things[hit.index]
      if (!t) return []
      const q = ([[-1, -1], [1, -1], [1, 1], [-1, 1]] as Point[]).map(([a, b]) => turned(t.x, t.z, t.turn, [(a * t.w) / 2, (b * t.d) / 2]))
      return [[Math.min(...q.map((p) => p[0])), t.up, Math.min(...q.map((p) => p[1])), Math.max(...q.map((p) => p[0])), t.up + t.h, Math.max(...q.map((p) => p[1]))]]
    }
    if (hit.what === 'plants') { const p = c.plants[hit.index]; const r = p ? Math.max(1, p.r * 0.5) : 0; return p ? [[p.x - r, 0, p.z - r, p.x + r, 0.3, p.z + r]] : [] }
    if (hit.what === 'rooms') { const r = c.rooms[hit.index]; return r ? [[r.x, y, r.z, r.x + r.w, y + 0.12, r.z + r.d]] : [] }
    if (hit.what === 'decks') { const r = c.decks[hit.index]; return r ? [[r.x, 0.9, r.z, r.x + r.w, 1.05, r.z + r.d]] : [] }
    if (hit.what === 'stairs') { const s = c.stairs[0]; return s ? [[s.x, LEVELS.main, s.z, s.x + STAIR.long, LEVELS.main + 1, s.z + STAIR.wide]] : [] }
    if (hit.what === 'solids') { const s = c.solids[hit.index]; if (!s) return []; const [xs, zs] = [s.outline.map((p) => p[0]), s.outline.map((p) => p[1])]; return [[Math.min(...xs), s.low, Math.min(...zs), Math.max(...xs), s.high, Math.max(...zs)]] }
    const f = c.fences[hit.index]
    return f ? [[Math.min(f[0][0], f[1][0]) - 0.2, 0, Math.min(f[0][1], f[1][1]) - 0.2, Math.max(f[0][0], f[1][0]) + 0.2, 6, Math.max(f[0][1], f[1][1]) + 0.2]] : []
  }

  /** Furniture goes with its back to a wall that is close, unless it was turned by hand. */
  function against(c: Craft, x: number, z: number, d: number): [number, number, number] {
    const near = wallAt(c, work.floor(), x, z, d / 2 + 1.6)
    if (!near || handTurned) return [x, z, turn]
    const gap = d / 2 + near.wall.thick / 34 + 0.02
    if (near.wall.along === 'x') return z > near.wall.line ? [x, near.wall.line + gap, 0] : [x, near.wall.line - gap, 180]
    return x > near.wall.line ? [near.wall.line + gap, z, 270] : [near.wall.line - gap, z, 90]
  }
  /** Where it would go by itself, a sink into a worktop and a screen onto a table, and why that makes no sense, if it doesn't. */
  function settling(c: Craft, one: Placed, but = -1) {
    if (planned?.c !== c) planned = { c, plan: compile(c) }
    const item = (t: Placed, key: string): Item => ({ key, layer: t.floor, kind: t.kind, x: t.x, y: t.up ?? LEVELS[t.floor], z: t.z, w: t.w, d: t.d, h: t.h, turn: t.turn })
    const all = c.things.filter((_, i) => i !== but).map((t, i) => item(t, `${i}`))
    const to = land(item(one, 'this'), all, planned.plan)
    return { at: { ...one, x: to.x, z: to.z, turn: to.turn, up: to.y }, why: dry(to, all, planned.plan) }
  }
  let planned: { c: Craft; plan: ReturnType<typeof compile> } | null = null
  function model(tool: Tool & { do: 'thing' }) {
    const name = `craft ${tool.kind} ${tool.w} ${tool.d} ${tool.h}`
    if (sampleOf === name && sample) return sample
    sample?.removeFromParent()
    sampleOf = name
    sample = known(tool.kind) ? hood.thing(name, (s, tone) => parts(tool.kind, tool.w, tool.h, tool.d).forEach((p) => p.tone !== 'none' && s.part(p, 0, 0, 0, 0, hood.color(p.tone, tone)))) : null
    if (sample) root.add(sample)
    return sample
  }

  /** Shows what a click or the end of a drag would do, and does it when it is time. */
  function aim(e: PointerEvent, done = false) {
    if (!settle()) return
    const [c, tool, floor, y] = [work.craft(), work.tool(), work.floor(), level()]
    if (tool.do !== 'thing') sample?.removeFromParent(), (sample = null), (sampleOf = '')
    const outside = tool.do === 'plant' || tool.do === 'fence' || tool.do === 'deck'
    const raw = ((tool.do === 'thing' || tool.do === 'hole') && wallUnder(e)) || (!outside && work.craft().base && floorUnder(e)) || under(e, outside ? 0 : y)
    if (!raw) return
    const p = snap(raw, tool.do === 'thing' ? 0.25 : 0.5, e.altKey)
    const from = drag?.from ?? p
    let next: Craft | null = null
    let say: string | null = null
    let boxes: Box[] = []
    let color = GOOD
    if (tool.do === 'room' || tool.do === 'floor' || tool.do === 'deck') {
      const [x, z] = [Math.min(from[0], p[0]), Math.min(from[1], p[1])]
      const [w, d] = [Math.abs(p[0] - from[0]), Math.abs(p[1] - from[1])]
      if (!drag) boxes = [[p[0] - 0.3, y, p[1] - 0.3, p[0] + 0.3, y + 0.3, p[1] + 0.3]]
      else {
        const sides = [wallBox('x', z, x, x + w, y), wallBox('x', z + d, x, x + w, y), wallBox('z', x, z, z + d, y), wallBox('z', x + w, z, z + d, y)]
        boxes = tool.do === 'room' ? sides : [[x, outside ? 0 : y, z, x + w, outside ? 0.95 : y + 0.1, z + d]]
        say = `${feet(w)} × ${feet(d)}, ${Math.round(w * d)} sq ft`
        const least = tool.do === 'room' ? 3 : 1
        if (w < least || d < least) color = BAD
        else if (done) next = tool.do === 'room' ? addRoom(c, { floor, x, z, w, d, finish: work.finish() }) : tool.do === 'floor' ? { ...c, rooms: [...c.rooms, { floor, x, z, w, d, finish: work.finish() }] } : { ...c, decks: [...c.decks, { x, z, w, d }] }
      }
    } else if (tool.do === 'wall' || tool.do === 'fence') {
      if (!drag) boxes = [[p[0] - 0.3, outside ? 0 : y, p[1] - 0.3, p[0] + 0.3, (outside ? 0 : y) + 4, p[1] + 0.3]]
      else {
        const along = Math.abs(p[0] - from[0]) >= Math.abs(p[1] - from[1]) ? 'x' : 'z'
        const [k, l] = along === 'x' ? [0, 1] : [1, 0]
        const [a, b] = [Math.min(from[k], p[k]), Math.max(from[k], p[k])]
        boxes = [wallBox(along, from[l], a, b, outside ? 0 : y, outside ? 6 : undefined)]
        say = feet(b - a)
        if (b - a < 1) color = BAD
        else if (done) {
          const at = (u: number): Point => (along === 'x' ? [u, from[1]] : [from[0], u])
          next = tool.do === 'wall' ? addWall(c, { floor, along, line: from[l], from: a, to: b }) : { ...c, fences: [...c.fences, [at(a), at(b)]] }
        }
      }
    } else if (tool.do === 'hole') {
      const made = addHole(c, tool.kind, floor, ...raw)
      const o = made?.openings.at(-1)
      if (o) {
        boxes = [wallBox(o.along, o.line, o.from, o.to, y + o.sill, Math.max(0.4, Math.min(4.3, o.head) - o.sill))]
        say = `${HOLES[tool.kind].name}, ${feet(o.to - o.from)}`
      } else say = 'Point at a wall with room for it'
      if (done) next = made
    } else if (tool.do === 'thing') {
      const [x0, z0, way0] = against(c, p[0], p[1], tool.d)
      const { at, why } = settling(c, { floor, ...(tool.name && { name: tool.name }), kind: tool.kind, x: x0, z: z0, w: tool.w, d: tool.d, h: tool.h, turn: way0, up: (floorHeight(c, floor, x0, z0) ?? 0) + tool.up })
      const [x, z, way, foot_] = [at.x, at.z, at.turn, at.up ?? 0]
      const m = model(tool)
      if (m) {
        m.position.set(x, foot_, z)
        m.rotation.y = (-way * Math.PI) / 180
      }
      const q = ([[-1, -1], [1, -1], [1, 1], [-1, 1]] as Point[]).map(([a, b]) => turned(x, z, way, [(a * tool.w) / 2, (b * tool.d) / 2]))
      boxes = [[Math.min(...q.map((s) => s[0])), foot_ + 0.02, Math.min(...q.map((s) => s[1])), Math.max(...q.map((s) => s[0])), foot_ + 0.08, Math.max(...q.map((s) => s[1]))]]
      say = why ?? `${feet(tool.w)} wide, ${feet(tool.d)} deep, ${feet(tool.h)} high`
      if (why) color = BAD
      if (done) next = { ...c, things: [...c.things, at] }
    } else if (tool.do === 'stairs') {
      const way = turn % 360 === 180 ? 'W' : 'E'
      const at = { x: p[0], z: p[1], up: way } as const
      boxes = Array.from({ length: 6 }, (_, i): Box => { const k = way === 'E' ? i : 5 - i; const u = STAIR.long / 6; return [p[0] + k * u, LEVELS.main, p[1], p[0] + (k + 1) * u, LEVELS.main + 0.5 + i * 1.6, p[1] + STAIR.wide] })
      say = 'R turns them around'
      if (done) next = { ...c, stairs: [at] }
    } else if (tool.do === 'plant') {
      const r = tool.kind === 'bush' ? 1.8 : 6
      boxes = [[p[0] - r / 2, 0, p[1] - r / 2, p[0] + r / 2, 0.3, p[1] + r / 2]]
      if (done) next = { ...c, plants: [...c.plants, { kind: tool.kind, x: p[0], z: p[1], r: tool.kind === 'bush' ? 1.8 : 5 + ((Math.abs(p[0] * 7 + p[1] * 3) % 10) / 10) * 3 }] }
    } else if (tool.do === 'hammer') {
      const hit = touched(e)
      if (hit) boxes = boxesOf(c, hit)
      color = BAD
      if (done && hit) next = knock(c, hit)
    } else {
      // the hand: what is picked can be dragged about
      const picked = work.picked()
      if (drag?.index !== undefined && picked && (picked.what === 'things' || picked.what === 'plants')) {
        const it = c[picked.what][picked.index]
        if (!it || !drag.start) return
        const [x, z] = snap([drag.start[0] + raw[0] - drag.from[0], drag.start[1] + raw[1] - drag.from[1]], 0.25, e.altKey)
        const moved = move(c, picked, { x, z })
        const to = picked.what === 'things' && !e.altKey ? settling(c, moved.things[picked.index], picked.index) : null
        const then = to ? { ...moved, things: moved.things.map((t, i) => (i === picked.index ? to.at : t)) } : moved
        boxes = boxesOf(then, picked)
        color = to?.why ? BAD : PICK
        say = to?.why ?? null
        if (done && Math.hypot(x - it.x, z - it.z) > 0.05) next = then
      } else {
        const hit = picked ?? touched(e)
        if (hit) boxes = boxesOf(c, hit)
        color = picked ? PICK : GOOD
      }
    }
    show(boxes, color)
    work.say(say)
    if (next) work.put(next)
    v.draw()
  }
  /** Something that was picked, somewhere else or turned. */
  function move(c: Craft, hit: Hit, change: { x?: number; z?: number; turn?: number }): Craft {
    if (hit.what !== 'things' && hit.what !== 'plants') return c
    return { ...c, [hit.what]: (c[hit.what] as { x: number; z: number; up?: number }[]).map((o, i) => {
      if (i !== hit.index) return o
      if (hit.what === 'plants') return { ...o, ...(change.x !== undefined && { x: change.x, z: change.z! }) }
      const now = { ...o, ...change }
      const [was, is] = [floorHeight(c, work.floor(), o.x, o.z), floorHeight(c, work.floor(), now.x, now.z)]
      return { ...now, up: (o.up ?? 0) + (was !== null && is !== null ? is - was : 0) }
    }) }
  }

  const down = (e: PointerEvent) => {
    if (e.button || !e.isPrimary || !settle()) return
    const tool = work.tool()
    const y = tool.do === 'plant' || tool.do === 'fence' || tool.do === 'deck' ? 0 : level()
    const raw = under(e, y)
    if (!raw) return
    if (tool.do === 'hand') {
      const hit = touched(e)
      work.pick(hit)
      if (hit && (hit.what === 'things' || hit.what === 'plants')) {
        const it = work.craft()[hit.what][hit.index]
        drag = { from: raw, tool, index: hit.index, start: [it.x, it.z] }
      } else return aim(e) // and turns the view
    } else drag = { from: snap(raw, 0.5, e.altKey), tool }
    v.controls.enabled = false
    canvas.setPointerCapture(e.pointerId)
    aim(e)
  }
  const moved = (e: PointerEvent) => {
    last = e
    if (!drag && e.buttons) return
    aim(e)
  }
  const up = (e: PointerEvent) => {
    if (!drag) return
    if (e.type === 'pointerup') aim(e, true)
    drag = null
    v.controls.enabled = true
    show([])
    v.draw()
  }
  const held = new Set<string>()
  let frame = 0
  let before = 0
  /** Over the lot with W, A, S and D. */
  const wander = (now: number) => {
    frame = held.size ? requestAnimationFrame(wander) : 0
    const s = Math.min(0.05, (now - before) / 1000)
    before = now
    const ahead = v.controls.target.clone().sub(v.camera.position).setY(0).normalize()
    const [f, r] = [+held.has('KeyW') - +held.has('KeyS'), +held.has('KeyD') - +held.has('KeyA')]
    const by = new T.Vector3(ahead.x * f - ahead.z * r, 0, ahead.z * f + ahead.x * r).multiplyScalar(s * v.camera.position.distanceTo(v.controls.target) * 0.55)
    v.camera.position.add(by)
    v.controls.target.add(by)
    v.controls.update()
    v.draw()
  }
  const key = (e: KeyboardEvent) => {
    if (/INPUT|TEXTAREA|SELECT/.test((e.target as HTMLElement).tagName) || e.ctrlKey || e.metaKey) return
    if (['KeyW', 'KeyA', 'KeyS', 'KeyD'].includes(e.code)) {
      held.add(e.code)
      if (!frame) (before = performance.now()), (frame = requestAnimationFrame(wander))
    } else if (e.code === 'KeyR') {
      const [picked, c] = [work.picked(), work.craft()]
      const by = e.shiftKey ? 15 : 90
      if (picked?.what === 'things') work.put(move(c, picked, { turn: (c.things[picked.index].turn + by) % 360 }))
      else {
        turn = (turn + (work.tool().do === 'stairs' ? 180 : by)) % 360
        handTurned = true
      }
      if (last) aim(last)
    } else if (e.code === 'Delete' || e.code === 'Backspace') {
      const picked = work.picked()
      if (!picked) return
      work.put(knock(work.craft(), picked))
      work.pick(null)
      show([])
    } else return
    e.preventDefault()
  }
  const letgo = (e: KeyboardEvent) => void held.delete(e.code)
  const calm = () => held.clear()
  canvas.addEventListener('pointerdown', down, true)
  canvas.addEventListener('pointermove', moved)
  canvas.addEventListener('pointerup', up)
  canvas.addEventListener('pointercancel', up)
  addEventListener('keydown', key)
  addEventListener('keyup', letgo)
  addEventListener('blur', calm)
  const usual = { ...v.controls.mouseButtons }
  return {
    /** Looks at the lot from the street. */
    face() {
      if (!settle()) return false
      const y = high + level()
      const [mx, mz] = turned(spot.x, spot.z, spot.turn, middle(compile(work.craft()).site.house))
      v.controls.target.set(mx, y + 2, mz)
      const [x, z] = turned(0, 0, spot.turn, [18, 56])
      v.camera.position.set(mx + x, y + 66, mz + z)
      v.controls.update()
      v.draw()
      return true
    },
    /** After another tool was taken: with the hand, the left button turns the view. */
    changed() {
      settle()
      handTurned = false
      v.controls.mouseButtons = work.tool().do === 'hand' ? usual : { LEFT: null, MIDDLE: T.MOUSE.PAN, RIGHT: T.MOUSE.ROTATE }
      const picked = work.picked()
      show(picked ? boxesOf(work.craft(), picked) : [], PICK)
      if (last && work.tool().do !== 'hand') aim(last)
      v.draw()
    },
    raise: (c: Craft) => hood.rebuild(id, compile(c)),
    stop() {
      cancelAnimationFrame(frame)
      canvas.removeEventListener('pointerdown', down, true)
      canvas.removeEventListener('pointermove', moved)
      canvas.removeEventListener('pointerup', up)
      canvas.removeEventListener('pointercancel', up)
      removeEventListener('keydown', key)
      removeEventListener('keyup', letgo)
      removeEventListener('blur', calm)
      v.controls.mouseButtons = usual
      v.controls.enabled = true
      root.removeFromParent()
      ghost.geometry.dispose()
      ;(ghost.material as T.Material).dispose()
      for (const l of lines) l.geometry.dispose(), (l.material as T.Material).dispose()
      v.draw()
    },
  }
}
export type Craftsman = ReturnType<typeof craftsman>
