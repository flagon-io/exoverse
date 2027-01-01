/**
 * The hand of whoever builds: takes hold of walls, corners, rooms and openings, and draws new ones. While something is dragged the house is
 * made anew from where the drag began, so whatever is attached goes along in the same picture, and letting it go back is as good as undoing.
 * All that it knows to do is in building.ts.
 */
import * as T from 'three'
import { allAround, alongWall, apply, type Edge, edgesOn, facesOf, facing as doorOf, feet, fromLot, heldBack, HOLES, type Hole, length, marks, onWall, type Op, type Piece, roomFor, walksIn, whereToSplit } from '@/rules/home/building'
import { beside, holds, spotIn, whole, within } from '@/rules/base/cells'
import type { Building, Form, Level, Skin, Stairs } from '@/rules/home/form'
import { bendOf, bends, floorAt, floorOf, form, placing, type Problem, roomsOn, stairsOver } from '@/rules/home/forming'
import { type House, raise } from '@/rules/home/house'
import { type Item, nameOf } from '@/rules/home/layout'
import type { Point } from '@/rules/home/plan'
import { type Axis, blocked, clash, noCopy, noMirror, noRoomCopy, noRoomMirror, shapeAt, staysBehind } from '@/rules/base/copies'
import { aside, type Kind, KINDS, like, meantStairs, middleOf, ringsOf, standsWrong } from '@/rules/home/storeys'
import { begun, exits, far as apart, type Grip, gripOf, type Kerb, longOf, meant, outlineOf, pretended, rounded, shapeOf, type Walk } from '@/rules/home/walks'
import { mockup, type Sight } from '@/scene/homes/mockup'
import { alongWay, type Knob, knobsOf, laidOn, madeOf, onPole, pulled, roofUnder, turned } from '@/scene/homes/roofing'
import { type Bench, HEAD_HIGH, type Site } from './workbench'
import type { Fence } from '@/rules/home/fencing'
import { allOf, inYard, type Label, type Marked, type Shape, stillThere, takeAway, type YardHit, yarding, type Yards, type YardTool, yardTool, wrongIn } from './yarding'

/** Nobody wants a slit behind the wall of a room: as close to another wall it shares that one. */
const SLIT = 1.9
export type Tool = { do: 'hand' } | { /** The picture under the drawing, which tracer.ts sees to. */ do: 'trace'; how: 'move' | 'measure' } | { do: 'wall' } | { do: 'room' } | { do: 'split' } | { do: 'hammer' } | { do: 'paint' } | { do: 'walk' } | { do: 'hole'; hole: Hole } | { do: 'part' } | { do: 'on'; on: 'dormer' | 'skylight' } | { do: 'stairs'; /** Around a corner, and that way if there is room. */ bend?: 'left' | 'right' } | { do: 'building'; kind: Kind } | { /** Of a building, or of one of its rooms. */ do: 'copy'; of: string; room?: string; flip: boolean; turn: number } | YardTool
export type Picked = Yards | { of: string } & ({ wall: Piece } | { corner: string } | { opening: string } | { room: string } | { stairs: string } | { /** All of it, to be moved. */ building: true } | { roof: string } | { /** What stands on a roof. */ on: string } | { walk: string; /** One of its corners. */ point?: number })
export type Work = {
  form: () => Form
  tool: () => Tool
  sight: () => Sight
  picked: () => Picked | null
  /** alone: only the stretch that is held. single: this floor only. */
  how: () => { alone: boolean; single: boolean }
  finish: () => string
  thick: () => number
  /** What the roller puts on a wall: null takes it off again. round: on everything that looks into the same room, or on all of the outside. */
  roller: () => { to: Skin | null; round: boolean }
  /** What the next fence is like. */
  fence: () => Pick<Fence, 'kind' | 'high' | 'color'>
  /** The lot it will stand on, on the plan of the home; null if nobody knows. */
  lot: () => Point[] | null
  /** The furniture as it stands in a house. */
  items: (h: House) => Item[]
  pick: (p: Picked | null) => void
  put: (f: Form) => void
  say: (text: string | null) => void
  /** Whether one looks into the house from close by, where its roof would only be in the way. */
  near: (on: boolean) => void
  /** Another tool, or the same one held another way. */
  take: (t: Tool) => void
  /** Whether anything stands somewhere else than on the plan. */
  rearranged: () => boolean
  /** Escape, with nothing left to let go of here. hand: the tool is done. */
  rest: (hand?: 'hand') => void
}

const [GOOD, BAD, PICK, NEXT] = ['#00a39c', '#d8432b', '#f0a92e', '#ffffff'].map((c) => new T.Color(c))
const sub = (p: Point, q: Point): Point => [p[0] - q[0], p[1] - q[1]]
const dot = (p: Point, q: Point) => p[0] * q[0] + p[1] * q[1]
const far = (p: Point, q: Point) => Math.hypot(p[0] - q[0], p[1] - q[1])
const mid = (p: Point, q: Point): Point => [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2]
export const samePick = (a: Picked | null, b: Picked | null) => JSON.stringify(a) === JSON.stringify(b)

/** Where something that is told of stands: its building, its level and a spot on the plan of the building. */
export function whereIs(f: Form, at: string): { of: string; level: string; spot: Point; pick?: Picked } | null {
  for (const b of f.buildings) {
    const o = b.openings.find((e) => e.id === at)
    const w = b.walls.find((e) => e.id === (o?.wall ?? at))
    if (o && w) return { of: b.id, level: w.level, spot: onWall(b, w, o.at).at, pick: { of: b.id, opening: o.id } }
    if (w) return { of: b.id, level: w.level, spot: mid(b.corners[w.path[0]], b.corners[w.path[1]]), pick: { of: b.id, wall: { wall: w.id, i: 0 } } }
    const r = b.rooms.find((e) => e.id === at)
    if (r) return { of: b.id, level: r.level, spot: r.at, pick: { of: b.id, room: r.id } }
    const s = b.stairs.find((e) => e.id === at)
    if (s) return { of: b.id, level: s.level, spot: s.at, pick: { of: b.id, stairs: s.id } }
    const t = b.roofs.find((e) => e.id === at)
    const first = t && Object.values(b.corners)[0]
    if (t && first) return { of: b.id, level: t.level, spot: first, pick: { of: b.id, roof: t.id } }
    const u = b.roofs.flatMap((r) => (r.on ?? []).map((on) => ({ r, on }))).find((e) => e.on.id === at)
    if (u) return { of: b.id, level: u.r.level, spot: u.on.at, pick: { of: b.id, on: u.on.id } }
  }
  return null
}
const known = new WeakMap<Form, Walk[]>()
/** The walks of a home. They are asked for with every step of the pointer, and take a moment to find when nobody drew any. */
export const ways = (f: Form): Walk[] => known.get(f) ?? (known.set(f, walksIn(f)), known.get(f)!)
/** Whether what was picked is still there. */
export function still(f: Form, p: Picked | null): boolean {
  const b = f.buildings.find((o) => o.id === p?.of)
  if (!p || !b) return false
  if (inYard(p)) return stillThere(f, p)
  if ('walk' in p) { const w = ways(f).find((o) => o.id === p.walk); return !!w && (p.point ?? 0) < w.path.length }
  if ('wall' in p) return [...b.walls, ...b.lines].some((w) => w.id === p.wall.wall && p.wall.i < w.path.length - 1)
  if ('corner' in p) return p.corner in b.corners
  if ('building' in p) return true
  if ('stairs' in p) return b.stairs.some((s) => s.id === p.stairs)
  if ('roof' in p) return b.roofs.some((r) => r.id === p.roof)
  if ('on' in p) return b.roofs.some((r) => r.on?.some((o) => o.id === p.on))
  return 'opening' in p ? b.openings.some((o) => o.id === p.opening) : b.rooms.some((r) => r.id === p.room)
}
const levelIn = (b: Building, floor: Sight['floor']): Level | null => b.levels.find((l) => floorOf(b, l.id) === floor) ?? null
export function remove(f: Form, p: Picked): Form {
  if (inYard(p)) return takeAway(f, p)
  if ('walk' in p) {
    const w = ways(f).find((o) => o.id === p.walk)
    // a corner in the middle only straightens it
    if (w && p.point && p.point < w.path.length - 1) return apply(f, { of: p.of, do: 'set_walk', walk: p.walk, to: { path: w.path.toSpliced(p.point, 1) } })
    return apply(f, { of: p.of, do: 'remove_walk', walk: p.walk })
  }
  if ('roof' in p) return apply(f, { of: p.of, do: 'remove_roof', roof: p.roof })
  if ('on' in p) return apply(f, { of: p.of, do: 'remove_on', on: p.on })
  if ('building' in p) return apply(f, { of: p.of, do: 'remove_building' })
  if ('stairs' in p) return apply(f, { of: p.of, do: 'remove_stairs', stairs: p.stairs })
  if ('opening' in p) return apply(f, { of: p.of, do: 'remove_opening', opening: p.opening })
  if ('room' in p) return apply(f, { of: p.of, do: 'remove_room', room: p.room })
  if ('wall' in p) return apply(f, { of: p.of, do: 'remove_wall', at: p.wall })
  // a corner takes the walls with it that end there
  for (let next = f; ; ) {
    const b = next.buildings.find((o) => o.id === p.of)!
    const e = b.levels.flatMap((l) => edgesOn(b, l.id)).find((o) => o.a === p.corner || o.b === p.corner)
    if (!e) return next
    next = apply(next, { of: p.of, do: 'remove_wall', at: { wall: e.of, i: e.i } })
  }
}

/** Stairs the next way around that there is room for, or why there is none. */
export function spun(f: Form, b: Building, id: string): Form | string {
  const s = b.stairs.find((o) => o.id === id)!
  for (const by of [90, 180, 270]) {
    const at = meantStairs(b, s.level, middleOf(s), (s.turn + by) % 360, like(s), id)
    if (at && !at.wrong) return apply(f, { of: b.id, do: 'set_stairs', stairs: id, to: { at: middleOf(at.stairs), turn: at.stairs.turn } })
  }
  return 'There is no room to turn them here'
}
export function builder(v: Bench, site: Pick<Site, 'thing' | 'color'>, work: Work) {
  const canvas = v.renderer.domElement
  const mock = mockup(site)
  const over = new T.Group()
  v.scene.add(mock.root, over)
  const flat = (opacity: number) => new T.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity, depthTest: false, depthWrite: false, side: T.DoubleSide, fog: false })
  const ghost = new T.Mesh(new T.BufferGeometry(), flat(0.42))
  const solid = new T.Mesh(new T.BufferGeometry(), flat(1))
  const guide = new T.LineSegments(new T.BufferGeometry(), new T.LineBasicMaterial({ color: '#e0447c', transparent: true, depthTest: false, fog: false }))
  // on a roof only what one sees of it
  const skin = new T.Mesh(new T.BufferGeometry(), new T.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.42, depthWrite: false, side: T.DoubleSide, fog: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }))
  for (const [i, o] of [ghost, solid, guide, skin].entries()) { o.renderOrder = 40 + i; o.frustumCulled = false; over.add(o) }
  const grid = (() => {
    const points: number[] = []
    for (let u = -60; u <= 60; u += 2) points.push(u, 0, -60, u, 0, 60, -60, 0, u, 60, 0, u)
    const g = new T.LineSegments(new T.BufferGeometry().setAttribute('position', new T.Float32BufferAttribute(points, 3)), new T.LineBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.16, depthWrite: false }))
    g.renderOrder = 3
    over.add(g)
    return g
  })()
  const plate = document.createElement('div')
  plate.className = 'measures'
  plate.setAttribute('aria-hidden', 'true')
  canvas.parentElement!.append(plate)

  // ---------- what is shown ----------
  let shown: Form | null = null
  let house: House | null = null
  let problems: Problem[] = []
  let labels: Label[] = []
  let note: string | null = null // what became of the last arrow key, until the pointer moves on
  let seenAs = ''
  let veil: HTMLCanvasElement | null = null
  /** The picture as it was goes out over the new one, so that a roof doesn't just jump away. */
  function fade() {
    veil?.remove()
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const old = (veil = document.createElement('canvas'))
    ;[old.width, old.height, old.className] = [canvas.width, canvas.height, 'veil']
    v.renderer.render(v.scene, v.camera)
    old.getContext('2d')!.drawImage(canvas, 0, 0)
    old.addEventListener('animationend', () => { old.remove(); old.width = 0; if (veil === old) veil = null })
    canvas.after(old)
  }
  const levelOf = (b: Building) => levelIn(b, work.sight().floor)
  function show(f: Form) {
    const how = JSON.stringify(work.sight())
    if (f === shown && how === seenAs) return
    if (seenAs && seenAs.includes('"roof"') !== how.includes('"roof"')) fade()
    seenAs = how
    if (f !== shown) {
      const made = form(f)
      problems = made.problems
      house = raise(made.plan, 'draft.')
      shown = f
    }
    mock.draw(house!, work.items(house!), work.sight())
    v.renderer.shadowMap.needsUpdate = true
  }

  const mesh = (shapes: Shape[]) => {
    const [points, colors]: [number[], number[]] = [[], []]
    const tri = (color: T.Color, ...c: [number, number, number][]) => { for (const p of c) { points.push(...p); colors.push(color.r, color.g, color.b) } }
    for (const { base, low, high, color, tops } of shapes) {
      for (const t of T.ShapeUtils.triangulateShape(base.map(([x, z]) => new T.Vector2(x, z)), [])) tri(color, ...t.map((i): [number, number, number] => [base[i][0], tops?.[i] ?? high, base[i][1]]))
      if (!tops && high - low > 0.05) base.forEach((p, i) => { const q = base[(i + 1) % base.length]; tri(color, [p[0], low, p[1]], [q[0], low, q[1]], [q[0], high, q[1]], [p[0], low, p[1]], [q[0], high, q[1]], [p[0], high, p[1]]) })
    }
    return new T.BufferGeometry().setAttribute('position', new T.Float32BufferAttribute(points, 3)).setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  }
  function highlight(ghosts: Shape[], solids: Shape[] = [], lines: [Point, Point][] = [], y = 0) {
    // with the roof on, a porch is in front of the wall behind it
    const shows = (s: Shape) => s.through || (!s.tops && work.sight().walls !== 'roof')
    for (const [o, all] of [[ghost, ghosts.filter(shows)], [skin, ghosts.filter((s) => !shows(s))], [solid, solids]] as const) { o.geometry.dispose(); o.geometry = mesh(all); o.visible = all.length > 0 }
    guide.geometry.dispose()
    guide.geometry = new T.BufferGeometry().setAttribute('position', new T.Float32BufferAttribute(lines.flatMap(([p, q]) => [p[0], y, p[1], q[0], y, q[1]]), 3))
    guide.visible = lines.length > 0
  }
  /** Writes lengths where they are, over the picture. */
  const spans: HTMLElement[] = []
  function write() {
    const { clientWidth: w, clientHeight: h } = canvas
    const p = new T.Vector3()
    const taken: Point[] = [] // one length over another could not be read
    labels.forEach((l, i) => {
      const el = (spans[i] ??= plate.appendChild(document.createElement('span')))
      p.set(...l.at).project(v.camera)
      const [x, y] = [((p.x + 1) / 2) * w, ((1 - p.y) / 2) * h]
      el.hidden = Math.abs(p.z) > 1 || Math.abs(p.x) > 1.05 || Math.abs(p.y) > 1.05 || ((!l.kind || l.kind === 'knob') && taken.some(([u, v]) => Math.abs(u - x) < 64 && Math.abs(v - y) < 27))
      if (!el.hidden) taken.push([x, y])
      el.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) translate(${l.kind === 'knob' ? '-10px' : '-50%'}, -50%)`
      if (el.textContent !== l.text) el.textContent = l.text
      if (el.dataset.kind !== (l.kind ?? '')) el.dataset.kind = l.kind ?? ''
    })
    for (const el of spans.splice(labels.length)) el.remove()
  }

  // ---------- where the pointer is ----------
  const ray = new T.Raycaster()
  let pointer: Point = [0, 0]
  function aim(e: { clientX: number; clientY: number }) {
    const r = canvas.getBoundingClientRect()
    pointer = [e.clientX - r.left, e.clientY - r.top]
    ray.setFromCamera(new T.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, 1 - ((e.clientY - r.top) / r.height) * 2), v.camera)
  }
  function under(y: number): Point | null {
    const { origin: o, direction: d } = ray.ray
    const k = (y - o.y) / d.y
    return k > 0 && k < 2000 ? [o.x + d.x * k, o.z + d.z * k] : null
  }
  /** How many feet a dot of the screen is at some spot. */
  const perDot = (p: Point, y: number) => (2 * Math.tan((v.camera.fov * Math.PI) / 360) * v.camera.position.distanceTo(new T.Vector3(p[0], y, p[1]))) / canvas.clientHeight
  const tall = (l: Level) => (work.sight().walls === 'cut' ? Math.min(HEAD_HIGH, l.height) : l.height)
  /** y: how high it was taken hold of, so that it stays under the hand. */
  type Hit = { b: Building; level: Level; at: Point; y: number; edge?: Edge; corner?: string; opening?: string; room?: string; stairs?: string; grip?: Grip; roof?: string; on?: string; knob?: Knob; yard?: YardHit; /** What stands in front of the opening, and which side of it is held; shift is the middle. */ porch?: 'depth' | 'left' | 'right' | 'shift' }
  const seat = () => house?.SEAT ?? 0
  /** What the roof, or the thing on it, that is picked can be pulled by. */
  const knobs = (f: Form): { b: Building; id: string; all: Knob[] } | null => {
    const p = work.picked()
    const b = f.buildings.find((o) => o.id === p?.of)
    if (!p || !b || work.sight().walls !== 'roof' || !('roof' in p || 'on' in p)) return null
    const id = 'roof' in p ? p.roof : p.on
    return { b, id, all: knobsOf(b, id, seat(), [v.camera.position.x, v.camera.position.z]) }
  }
  const levelNamed = (b: Building, id: string) => b.levels.find((l) => l.id === b.roofs.find((r) => r.id === id)?.level) ?? b.levels[0]
  /** What the pointer touches first: a knob, the roof if it is on, or what is under it. */
  function touch(f: Form, coarse = false): Hit | null {
    if (work.sight().walls !== 'roof') return below(f, coarse)
    const k = knobs(f)
    const p = new T.Vector3()
    const near = k?.all.map((knob) => { p.set(...knob.at).project(v.camera); return { knob, off: Math.hypot(((p.x + 1) / 2) * canvas.clientWidth - pointer[0], ((1 - p.y) / 2) * canvas.clientHeight - pointer[1]) } }).sort((x, y) => x.off - y.off)[0]
    if (k && near && near.off < (coarse ? 30 : 17)) {
      const { roof, on } = 'on' in work.picked()! ? { roof: madeOf(k.b, k.id)!.roof.id, on: k.id } : { roof: k.id, on: undefined }
      return { b: k.b, level: levelNamed(k.b, roof), at: [0, 0], y: near.knob.at[1], roof, on, knob: near.knob }
    }
    const top = roofUnder(f, ray.ray, seat())
    const hit = below(f, coarse)
    const { origin: o, direction: d } = ray.ray
    if (!top || (hit && (hit.y - o.y) / d.y < top.far)) return hit
    return { b: top.b, level: levelNamed(top.b, top.roof), at: top.at, y: top.y, roof: top.roof, on: top.on }
  }
  const yard = yarding({ under, perDot, lot: () => work.lot() })
  const yardPick = () => { const p = work.picked(); return inYard(p) ? p : null }
  /** The house or what is around it, whichever is before the other. One sees a house through the crown of a tree. */
  function below(f: Form, coarse = false): Hit | null {
    const hit = housed(f, coarse)
    if (work.sight().floor === 'base') return hit
    const out = yard.touch(f, coarse, yardPick(), !hit || !!hit.grip)
    if (!out || (hit && hit.y > out.y)) return hit
    const b = f.buildings[0]
    const level = hit?.level ?? levelOf(b) ?? b.levels[0]
    return { b, level, at: out.at, y: out.y, yard: out }
  }
  /** What it touches on its way down to the floor. coarse: a finger. */
  function housed(f: Form, coarse = false): Hit | null {
    const all = f.buildings.flatMap((b) => { const level = levelOf(b); return level ? [{ b, level, edges: edgesOn(b, level.id), rooms: roomsOn(b, level).rooms, flights: b.stairs.filter((s) => s.level === level.id || s.to === level.id).map((s) => ({ s, q: stairsOver(s) })) }] : [] })
    if (!all.length) return null
    const high = Math.max(...all.map(({ level }) => level.floor + tall(level)))
    const low = Math.min(...all.map(({ level }) => level.floor))
    for (let y = high; y >= low - 0.01; y -= 0.15) {
      const lot = under(y)
      if (!lot) continue
      const more = perDot(lot, y) * (coarse ? 14 : 5)
      for (const { b, level, edges, rooms, flights } of all) {
        const p = fromLot(b, lot)
        const up = y - level.floor
        const near = edges.map((e) => ({ e, off: beside(b.corners[e.a], b.corners[e.b], p)[1] - (e.open ? 0 : b.walls.find((w) => w.id === e.of)!.thick / 2) })).sort((x, z) => x.off - z.off)[0]
        if (near && near.off < more && up <= tall(level) + 0.01) {
          const w = b.walls.find((o) => o.id === near.e.of)
          if (!(near.e.open && up > 0.2) && !(w?.high && up > w.high)) {
            const end = far(b.corners[near.e.a], p) < far(b.corners[near.e.b], p) ? near.e.a : near.e.b
            if (w && far(b.corners[end], p) < Math.max(0.45, more * 1.4) && up > tall(level) - 0.8) return { b, level, at: p, y, edge: near.e, corner: end }
            const from = w ? alongWall(b, w, p).from : 0
            const o = w && b.openings.find((q) => q.wall === w.id && Math.abs(q.at - from) < q.width / 2 && up >= (q.kind === 'window' ? (q.sill ?? b.usual.sill) : 0) - 0.3 && up <= (q.head ?? b.usual.head))
            return { b, level, at: p, y, edge: near.e, ...(o && { opening: o.id }) }
          }
        }
        const climbs = flights.find(({ s, q }) => within(q, p) && y <= Math.max(level.floor, climbed(b, s, p)) + 0.1)
        if (climbs) return { b, level, at: p, y, stairs: climbs.s.id }
        const r = rooms.find((q) => holds(q.cell, p))
        if (r && up <= (r.room.floor ?? 0) + 0.16) return { b, level, at: p, y, room: r.room.id }
      }
    }
    // what stands in front of a door
    for (const { b, level } of all) for (const o of b.openings) {
      const s = o.porch && b.walls.some((w) => w.id === o.wall && w.level === level.id) ? doorOf(b, o) : null
      const y = level.floor - 0.05
      const lot = s && under(y)
      if (!s || !lot) continue
      const p = fromLot(b, lot)
      const [u, d] = [dot(sub(p, s.mid), s.right), dot(sub(p, s.mid), s.out) - s.half]
      const more = perDot(lot, y) * (coarse ? 18 : 12)
      if (u < s.u0 - more || u > s.u1 + more || d < 0 || d > s.deep + more) continue
      const porch = d > s.deep - more ? 'depth' : u < s.u0 + more ? 'left' : u > s.u1 - more ? 'right' : 'shift'
      return { b, level, at: p, y, opening: o.id, porch }
    }
    // and then whatever lies on the grass
    const lot = work.sight().floor === 'base' ? null : under(0)
    const grip = lot && gripOf(ways(f), lot, perDot(lot, 0) * (coarse ? 14 : 5))
    return lot && grip ? { ...all[0], at: lot, y: 0, grip } : null
  }
  /** How high stairs are at a spot on them. */
  function climbed(b: Building, s: Stairs, p: Point) {
    const [from, to] = [b.levels.find((l) => l.id === s.level)!, b.levels.find((l) => l.id === s.to)!]
    const [low, high] = [from.floor + (s.low ?? 0), s.high === undefined ? to.floor : from.floor + s.high]
    const on = (q: Pick<Stairs, 'at' | 'turn' | 'length'>) => { const turn = (q.turn * Math.PI) / 180; return Math.max(0, Math.min(1, dot(sub(p, q.at), [Math.sin(turn), -Math.cos(turn)]) / q.length)) }
    if (!bends(s)) return low + (high - low) * on(s)
    const { after, first, second } = bendOf(s)
    const last = on(second)
    return low + ((high - low) * (last > 0 ? after + last * (s.steps - after) : after * on(first))) / s.steps
  }
  const main = (f: Form) => { const p = work.picked(); return f.buildings.find((b) => b.id === p?.of) ?? f.buildings[0] }
  /** Where a wall is to go. Whoever points at the top of another one means that one, and not the floor behind it. */
  const aimed = (f: Form, b: Building, level: Level, coarse = false) => { const hit = housed(f, coarse); return hit?.edge && hit.b.id === b.id && hit.level.id === level.id ? hit.at : onFloor(b, level.floor) }
  const onFloor = (b: Building, y: number): Point | null => { const p = under(y); return p && fromLot(b, p) }

  // ---------- falling into place ----------
  type Snapped = { p: Point; guides: [Point, Point][]; on?: 'corner' | 'wall' }
  /** The spot that is meant: a corner, a wall, in line with one of either, or on the grid. from: where a wall comes from, which likes to be square. */
  function snap(b: Building, level: Level, p: Point, free: boolean, from: Point | null, except: Set<string> = new Set(), least = 0.4): Snapped {
    if (free) return { p, guides: [] }
    const every = edgesOn(b, level.id)
    const edges = every.filter((e) => !except.has(e.a) && !except.has(e.b))
    const reach = Math.max(least, perDot(placing(b).put(p), level.floor) * 9)
    const corners = [...new Set(every.flatMap((e) => [e.a, e.b]))].filter((c) => !except.has(c)).map((c) => b.corners[c])
    const close = corners.filter((c) => far(c, p) < Math.max(reach, least * 1.4)).sort((x, y) => far(x, p) - far(y, p))[0]
    if (close) return { p: close, guides: [], on: 'corner' }
    if (from && far(from, p) > 0.3) {
      const turn = Math.round(Math.atan2(p[1] - from[1], p[0] - from[0]) / (Math.PI / 12)) * (Math.PI / 12)
      const dir: Point = [Math.cos(turn), Math.sin(turn)]
      const long = dot(sub(p, from), dir)
      // up to a wall in its way, or in line with a corner
      const stops: { k: number; on?: 'wall'; c?: Point }[] = [
        ...edges.flatMap((e) => {
          const c = b.corners[e.a]
          const [u, w] = [sub(b.corners[e.b], c), sub(c, from)]
          const x = dir[0] * u[1] - dir[1] * u[0]
          const t = (w[0] * dir[1] - w[1] * dir[0]) / x
          return Math.abs(x) > 1e-6 && t > -0.001 && t < 1.001 ? [{ k: (w[0] * u[1] - w[1] * u[0]) / x, on: 'wall' as const }] : []
        }),
        ...corners.flatMap((c) => [0, 1].flatMap((k) => (Math.abs(dir[k]) > 0.02 ? [{ k: (c[k] - from[k]) / dir[k], c }] : []))),
      ]
      const [stop] = stops.filter((s) => s.k > 0.5 && Math.abs(s.k - long) < reach).sort((x, y) => Math.abs(x.k - long) + (x.on ? 0 : 0.1) - Math.abs(y.k - long) - (y.on ? 0 : 0.1))
      const k = stop ? stop.k : Math.round(long * 2) / 2
      const q = [0, 1].map((i) => Math.round((from[i] + dir[i] * k) * 1e4) / 1e4) as Point
      return { p: q, guides: [[from, q], ...(stop?.c && far(stop.c, q) > 0.1 ? [[stop.c, q] as [Point, Point]] : [])], on: stop?.on }
    }
    const wall = edges.map((e) => { const [c, d] = [b.corners[e.a], b.corners[e.b]]; const [k, off] = beside(c, d, p); return { off, k: k * far(c, d), c, d } }).filter((o) => o.off < reach).sort((x, y) => x.off - y.off)[0]
    if (wall) {
      // along it by half feet from its corner
      const long = far(wall.c, wall.d)
      const k = Math.min(long, Math.round(wall.k * 2) / 2) / long
      return { p: [wall.c[0] + (wall.d[0] - wall.c[0]) * k, wall.c[1] + (wall.d[1] - wall.c[1]) * k], guides: [], on: 'wall' }
    }
    const lined: Point[] = []
    const q = [0, 1].map((k) => {
      const [c] = corners.filter((o) => Math.abs(o[k] - p[k]) < reach * 0.8).sort((x, y) => Math.abs(x[k] - p[k]) - Math.abs(y[k] - p[k]) || far(x, p) - far(y, p))
      if (c) lined.push(c)
      return c ? c[k] : Math.round(p[k] * 2) / 2
    }) as Point
    return { p: q, guides: lined.map((c) => [c, q]) }
  }

  // ---------- telling lengths ----------
  const lotted = (b: Building, p: Point, y: number): [number, number, number] => { const [x, z] = placing(b).put(p); return [x, y, z] }
  const topOf = (level: Level) => level.floor + tall(level) + 0.1
  const lengthsOf = (b: Building, level: Level, some: (e: Edge) => boolean): Label[] => edgesOn(b, level.id).filter(some).map((e) => ({ long: far(b.corners[e.a], b.corners[e.b]), e })).sort((x, y) => y.long - x.long).slice(0, 8)
    .map(({ long, e }) => ({ at: lotted(b, mid(b.corners[e.a], b.corners[e.b]), topOf(level)), text: feet(long) }))
  /** A box along a line of the plan of a building. */
  const bar = (b: Building, p: Point, q: Point, half: number): Point[] => {
    const long = far(p, q) || 1
    const n: Point = [(-(q[1] - p[1]) / long) * half, ((q[0] - p[0]) / long) * half]
    return ([[p[0] + n[0], p[1] + n[1]], [q[0] + n[0], q[1] + n[1]], [q[0] - n[0], q[1] - n[1]], [p[0] - n[0], p[1] - n[1]]] as Point[]).map(placing(b).put)
  }
  function wallShape(b: Building, level: Level, e: Edge, color: T.Color): Shape {
    const w = b.walls.find((o) => o.id === e.of)
    return { base: bar(b, b.corners[e.a], b.corners[e.b], (w?.thick ?? 0.4) / 2 + 0.07), low: level.floor + 0.02, high: w ? level.floor + Math.min(w.high ?? 99, tall(level)) + (work.sight().walls === 'roof' ? -0.4 : 0.05) : level.floor + 0.1, color }
  }
  const knob = (b: Building, level: Level, c: Point, color: T.Color): Shape => {
    const [x, z] = placing(b).put(c)
    const r = Math.max(0.32, perDot([x, z], topOf(level)) * 6)
    return { base: Array.from({ length: 14 }, (_, i): Point => [x + Math.cos((i / 7) * Math.PI) * r, z + Math.sin((i / 7) * Math.PI) * r]), low: topOf(level), high: topOf(level) + 0.04, color }
  }
  function openingMark(b: Building, level: Level, id: string, color: T.Color): Marked {
    const o = b.openings.find((e) => e.id === id)
    const w = o && b.walls.find((e) => e.id === o.wall)
    if (!o || !w || w.level !== level.id) return { shapes: [], knobs: [], labels: [] }
    const { at, dir } = onWall(b, w, o.at)
    const half = o.width / 2
    const low = o.sill ?? (o.kind === 'window' ? b.usual.sill : 0)
    const shape = { base: bar(b, [at[0] - dir[0] * half, at[1] - dir[1] * half], [at[0] + dir[0] * half, at[1] + dir[1] * half], w.thick / 2 + 0.12), low: level.floor + low, high: level.floor + Math.max(low + 0.1, Math.min(o.head ?? b.usual.head, tall(level))), color }
    // and how much wall there is on either side
    const all = [...marks(b, w.path), ...b.openings.filter((e) => e.wall === w.id && e !== o).flatMap((e) => [e.at - e.width / 2, e.at + e.width / 2])].sort((x, y) => x - y)
    const [p, q] = [o.at - half, o.at + half]
    const [before, after] = [all.filter((n) => n <= p + 0.01).at(-1) ?? 0, all.find((n) => n >= q - 0.01) ?? q]
    const tell = (from: number, to: number): Label[] => (to - from > 0.3 ? [{ at: lotted(b, onWall(b, w, (from + to) / 2).at, topOf(level)), text: feet(to - from) }] : [])
    const s = o.porch && doorOf(b, o)
    if (!s) return { shapes: [shape], knobs: [], labels: [...tell(p, q), ...tell(before, p), ...tell(q, after)] }
    // and what is before it, with a dot on every side that can be pulled
    const y = level.floor
    const on = (u: number, d: number): Point => [s.mid[0] + s.right[0] * u + s.out[0] * (s.half + d), s.mid[1] + s.right[1] * u + s.out[1] * (s.half + d)]
    const [m, e] = [(s.u0 + s.u1) / 2, s.deep / 2]
    const dots = [on(m, s.deep), on(s.u0, e), on(s.u1, e)].map((c): Shape => { const [x, z] = placing(b).put(c); const r = Math.max(0.3, perDot([x, z], y) * 6); return { base: Array.from({ length: 14 }, (_, i): Point => [x + Math.cos((i / 7) * Math.PI) * r, z + Math.sin((i / 7) * Math.PI) * r]), low: y + 0.03, high: y + 0.05, color } })
    const mine = samePick(work.picked(), { of: b.id, opening: id })
    return {
      shapes: [shape, { base: [on(s.u0, 0), on(s.u1, 0), on(s.u1, s.deep), on(s.u0, s.deep)].map(placing(b).put), low: y, high: y + 0.02, color }], knobs: mine ? dots : [],
      labels: [...tell(p, q), { at: lotted(b, on(m, s.deep + 0.6), y), text: feet(s.u1 - s.u0) }, { at: lotted(b, on(s.u1 + 0.6, e), y), text: feet(s.deep) }],
    }
  }
  const sloped = (b: Building, faces: [Point[], [number, number, number]][], color: T.Color): Shape[] => faces.filter(([, [a, x, z]]) => { const [u, w] = fromLot(b, [v.camera.position.x, v.camera.position.z]); return v.camera.position.y > a + x * u + z * w }).map(([q, [a, x, z]]) => ({ base: q.map(placing(b).put), low: 0, high: 0, color, tops: q.map((p) => a + x * p[0] + z * p[1] + seat() + 0.08) }))
  /** Marks something and says how large it is. */
  function mark(f: Form, p: Picked | null, color: T.Color): Marked {
    const b = p && f.buildings.find((o) => o.id === p.of)
    const none: Marked = { shapes: [], knobs: [], labels: [] }
    if (!p || !b) return none
    if (inYard(p)) return yard.mark(f, p, color, samePick(p, work.picked()) || !!drag?.moved)
    if ('roof' in p || 'on' in p) {
      if (work.sight().walls !== 'roof') return none
      const tell: Label[] = samePick(p, work.picked()) ? knobsOf(b, 'roof' in p ? p.roof : p.on, seat(), [v.camera.position.x, v.camera.position.z]).map((k) => ({ at: k.at, text: k.text, kind: 'knob' })) : []
      if ('roof' in p) { const r = b.roofs.find((o) => o.id === p.roof); return { shapes: sloped(b, r?.kind === 'faces' ? r.faces! : (laidOn(b).get(p.roof)?.faces ?? []), color), knobs: [], labels: tell } }
      const own = madeOf(b, p.on)
      return { shapes: own?.made ? sloped(b, [...own.made.faces, ...(own.made.faces.length ? [] : [[own.made.covers, own.plane] as [Point[], [number, number, number]]])], color) : [], knobs: [], labels: tell }
    }
    if ('building' in p) {
      const base = b.levels.find((l) => !l.basement) ?? b.levels[0]
      return { shapes: ringsOf(b).map((q) => ({ base: q, low: base.floor + 0.05, high: base.floor + 0.35, color })), knobs: [], labels: [{ at: lotted(b, [0, 0], base.floor + 1), text: b.name ?? 'Building' }] }
    }
    const level = levelOf(b)
    if (!level) return none
    if ('stairs' in p) {
      const s = b.stairs.find((o) => o.id === p.stairs)
      if (!s || (s.level !== level.id && s.to !== level.id)) return none
      const both = bends(s) ? bendOf(s) : null
      const at = (q: Pick<Stairs, 'at' | 'turn' | 'length'>) => {
        const [u, v] = [Math.sin((q.turn * Math.PI) / 180), -Math.cos((q.turn * Math.PI) / 180)]
        return (k: number, side: number): Point => [q.at[0] + u * k * q.length - v * side * s.width, q.at[1] + v * k * q.length + u * side * s.width]
      }
      const parts = both ? [both.first, both.second] : [s]
      const on = at(parts[0])
      const lies = (q: Point[], up: number): Shape => ({ base: q.map(placing(b).put), low: 0, high: 0, color, through: true, tops: q.map((c) => (s.level === level.id ? climbed(b, s, c) : level.floor) + up) })
      // and an arrow the way they go up
      const arrow = (on: ReturnType<typeof at>) => lies([on(0.3, -0.08), on(0.62, -0.08), on(0.62, -0.26), on(0.85, 0), on(0.62, 0.26), on(0.62, 0.08), on(0.3, 0.08)], 0.7)
      return { shapes: [...(both ? [both.first, both.second].map((q) => lies(stairsOver(q), 0.5)).concat(lies(both.landing, 0.5)) : [lies(stairsOver(s), 0.5)]), ...parts.map((q) => arrow(at(q)))], knobs: [], labels: [{ at: lotted(b, on(0.5, 0.5), level.floor + 1), text: feet(parts[0].length) }, ...(both ? [{ at: lotted(b, at(both.second)(0.5, 0.5), level.floor + 1), text: feet(both.second.length) }] : []), { at: lotted(b, on(0, 0), level.floor + 1), text: feet(s.width) }] }
    }
    if ('opening' in p) return openingMark(b, level, p.opening, color)
    if ('walk' in p) {
      const w = ways(f).find((o) => o.id === p.walk)
      if (!w) return none
      const dot_ = (q: Point, i: number): Shape => { const r = Math.max(0.3, perDot(q, 0) * (i === p.point ? 7 : 5)); return { base: Array.from({ length: 14 }, (_, k): Point => [q[0] + Math.cos((k / 7) * Math.PI) * r, q[1] + Math.sin((k / 7) * Math.PI) * r]), low: 0.1, high: 0.12, color } }
      const long = longOf(rounded(w.path, w.round ?? 0).line)
      return { shapes: [{ base: outlineOf(shapeOf(w, null)), low: 0.05, high: 0.06, color }], knobs: w.path.map(dot_), labels: w.path.slice(1).map((q, i) => ({ at: [(q[0] + w.path[i][0]) / 2, 0.3, (q[1] + w.path[i][1]) / 2], text: feet(w.path.length > 2 ? apart(w.path[i], q) : long) })) }
    }
    if ('room' in p) {
      const r = roomsOn(b, level).rooms.find((o) => o.room.id === p.room)
      if (!r) return none
      const [y, ring] = [floorAt(level, [r], r.room.at), r.cell.outline]
      const side = (e: Edge) => ring.some((a, i) => { const c = ring[(i + 1) % ring.length]; return beside(a, c, b.corners[e.a])[1] < 0.02 && beside(a, c, b.corners[e.b])[1] < 0.02 })
      return { shapes: [{ base: whole(r.cell).map(placing(b).put), low: y + 0.05, high: y + 0.06, color }], knobs: [], labels: [{ at: lotted(b, spotIn(r.cell), y + 0.2), text: r.room.name ?? 'Room' }, ...lengthsOf(b, level, side)] }
    }
    const some = (e: Edge) => ('wall' in p ? e.of === p.wall.wall && e.i === p.wall.i : e.a === p.corner || e.b === p.corner)
    const edges = edgesOn(b, level.id).filter(some)
    const ends = 'wall' in p ? edges.flatMap((e) => [e.a, e.b]) : edges.length ? [p.corner] : []
    return { shapes: edges.map((e) => wallShape(b, level, e, color)), knobs: ends.map((c) => knob(b, level, b.corners[c], color)), labels: lengthsOf(b, level, some) }
  }

  // ---------- doing ----------
  type Drag = { start: Form; hit: Hit; tool: Tool; from: Point; x: number; y: number; moved: boolean; grabbed: Picked | null; coarse: boolean }
  let drag: Drag | null = null
  let chain: Point[] = [] // the corners of a wall or a fence that is being drawn
  let chained: 'wall' | 'fence' = 'wall'
  let typed = ''
  let last: PointerEvent | null = null
  let pressed: PointerEvent | null = null
  let queued = 0
  let facing: number | null = null // the way that new stairs climb, or a new building stands; null: whatever fits
  const picks = (h: Hit): Picked | null => (h.yard ? h.yard.pick : h.on ? { of: h.b.id, on: h.on } : h.roof ? { of: h.b.id, roof: h.roof } : h.grip ? { of: h.b.id, walk: h.grip.walk, ...(h.grip.point !== undefined && { point: h.grip.point }) } : h.stairs ? { of: h.b.id, stairs: h.stairs } : h.opening ? { of: h.b.id, opening: h.opening } : h.corner ? { of: h.b.id, corner: h.corner } : h.edge ? { of: h.b.id, wall: { wall: h.edge.of, i: h.edge.i } } : h.room ? { of: h.b.id, room: h.room } : null)

  const streets = (): Kerb[] => (house ? pretended(house.plan) : [])
  /** Pulls a walk by a corner, by its edge, or bends it where it is held. */
  function walked(f: Form, { b, grip }: Hit, from: Point, e: PointerEvent): { f: Form; pick: Picked; guides: [Point, Point][] } | null {
    const lot = under(0)
    const w = ways(f).find((o) => o.id === grip?.walk)
    if (!lot || !w || !grip || !house) return null
    if (grip.side) {
      const line = rounded(w.path, w.round ?? 0).line
      const off = Math.min(...line.slice(1).map((q, i) => { const [k, d] = beside(line[i], q, lot); return k >= 0 && k <= 1 ? d : Math.min(far(q, lot), far(line[i], lot)) }))
      const width = Math.max(1, Math.min(16, e.altKey ? off * 2 : Math.round(off * 4) / 2))
      return { f: apply(f, { of: b.id, do: 'set_walk', walk: w.id, to: { width } }), pick: { of: b.id, walk: w.id }, guides: [] }
    }
    const path = [...w.path]
    let i = grip.point ?? 0
    if (grip.bend !== undefined) { i = grip.bend; path.splice(i, 0, from) }
    const to: Point = [path[i][0] + lot[0] - from[0], path[i][1] + lot[1] - from[1]]
    const s = e.altKey ? { p: to, guides: [], hung: undefined } : meant(path, i, to, exits(house.plan), streets(), Math.max(0.8, perDot(to, 0) * 9))
    path[i] = s.p
    const hangs = i === 0 ? { from: s.hung } : i === path.length - 1 ? { to: s.hung } : {}
    return { f: apply(f, { of: b.id, do: 'set_walk', walk: w.id, to: { path, ...hangs } }), pick: { of: b.id, walk: w.id, point: i }, guides: s.guides }
  }
  /** Pulls a roof by one of its knobs, or what stands on it over the slopes. */
  function roofed(f: Form, hit: Hit, pick: Picked & ({ roof: string } | { on: string }), e: PointerEvent): { f: Form; pick: Picked; guides: [Point, Point][] } | null {
    const { b, knob: k } = hit
    if (k) return { f: k.grip === 'turn' ? f : pulled(f, b, 'on' in pick ? pick.on : pick.roof, k, k.way ? alongWay(b, ray.ray, k) : onPole(ray.ray, k.at) - k.at[1], e.altKey), pick, guides: [] }
    if (!('on' in pick)) return null
    // over the slopes as if nothing stood there
    const top = roofUnder({ ...f, buildings: f.buildings.map((o) => ({ ...o, roofs: o.roofs.map(({ on: _, ...r }) => r) })) }, ray.ray, seat())
    if (!top || top.b.id !== b.id) return { f, pick, guides: [] }
    return { f: apply(f, { of: b.id, do: 'set_on', on: pick.on, to: { at: lined(b, top.roof, top.at, e.altKey, pick.on) }, roof: top.roof }), pick, guides: [] }
  }
  /** In a row with what is on that roof already, or by half feet. */
  function lined(b: Building, roof: string, at: Point, free: boolean, but?: string): Point {
    if (free) return at
    const others = (b.roofs.find((r) => r.id === roof)?.on ?? []).filter((o) => o.id !== but)
    return [0, 1].map((k) => others.map((o) => o.at[k]).filter((n) => Math.abs(n - at[k]) < 1).sort((x, y) => Math.abs(x - at[k]) - Math.abs(y - at[k]))[0] ?? Math.round(at[k] * 2) / 2) as Point
  }
  /** What dragging has done by now, from where it began. */
  function dragged({ start: f, hit, grabbed, from, coarse }: Drag, e: PointerEvent): { f: Form; pick: Picked; guides: [Point, Point][]; by?: Point; wrong?: string | null } | null {
    const { b, level } = hit
    if (hit.yard) return yard.pulled(f, hit.yard, from, e)
    if (!grabbed || inYard(grabbed)) return null
    if ('walk' in grabbed) return walked(f, hit, from, e)
    if ('roof' in grabbed || 'on' in grabbed) return roofed(f, hit, grabbed, e)
    if ('building' in grabbed) {
      const [lot, was] = [under(hit.y), placing(b).put(from)]
      if (!lot) return null
      const at = [0, 1].map((k) => { const n = b.at[k] + lot[k] - was[k]; return e.altKey ? n : Math.round(n * 2) / 2 }) as Point
      return { f: apply(f, { of: b.id, do: 'set_building', to: { at } }), pick: grabbed, guides: [] }
    }
    const p = onFloor(b, hit.y)
    if (!p) return null
    const by = sub(p, from)
    if ('stairs' in grabbed) {
      const s = b.stairs.find((o) => o.id === grabbed.stairs)!
      const m = middleOf(s)
      const meant_ = meantStairs(b, s.level, [m[0] + by[0], m[1] + by[1]], s.turn, like(s), s.id, e.altKey)
      return meant_ && { f: apply(f, { of: b.id, do: 'set_stairs', stairs: s.id, to: { at: middleOf(meant_.stairs) } }), pick: grabbed, guides: [], wrong: meant_.wrong }
    }
    const { alone, single } = work.how()
    const of = b.id
    if ('wall' in grabbed) {
      const e0 = hit.edge!
      const [q, r] = [b.corners[e0.a], b.corners[e0.b]]
      const long = far(q, r)
      const n: Point = [-(r[1] - q[1]) / long, (r[0] - q[0]) / long]
      let k = dot(by, n)
      const guides: [Point, Point][] = []
      if (!e.altKey) {
        const reach = Math.max(0.35, perDot(placing(b).put(p), level.floor) * 8)
        const [line] = [...new Set(edgesOn(b, level.id).flatMap((o) => [o.a, o.b]))].map((c) => ({ c, h: dot(sub(b.corners[c], q), n) })).filter((o) => Math.abs(o.h) > 0.05 && Math.abs(o.h - k) < reach).sort((x, y) => Math.abs(x.h - k) - Math.abs(y.h - k))
        const square = Math.abs(n[0]) > 0.999 || Math.abs(n[1]) > 0.999
        const at = square ? dot(q, n) : 0
        k = line ? line.h : Math.round((at + k) * 2) / 2 - at
        const m = mid(q, r)
        if (line) guides.push([b.corners[line.c], [m[0] + n[0] * k, m[1] + n[1] * k]])
      }
      return { f: apply(f, { of, do: 'move_wall', at: grabbed.wall, by: [n[0] * k, n[1] * k], alone: alone || e.shiftKey, single }), pick: grabbed, guides }
    }
    if ('corner' in grabbed) {
      const s = snap(b, level, [b.corners[grabbed.corner][0] + by[0], b.corners[grabbed.corner][1] + by[1]], e.altKey, null, new Set([grabbed.corner]))
      return { f: apply(f, { of, do: 'move_corner', corner: grabbed.corner, to: s.p, free: alone || e.shiftKey, single }), pick: grabbed, guides: s.guides }
    }
    if ('opening' in grabbed && hit.porch) {
      const o = b.openings.find((q) => q.id === grabbed.opening)!
      const s = doorOf(b, o)
      if (!s) return null
      const step = (n: number) => (e.altKey ? n : Math.round(n * 2) / 2)
      const [u, d] = [dot(by, s.right), dot(by, s.out)]
      const [left, right] = [hit.porch === 'left' ? Math.min(step(s.u0 + u), -o.width / 2) : s.u0, hit.porch === 'right' ? Math.max(step(s.u1 + u), o.width / 2) : s.u1]
      const to = hit.porch === 'depth' ? { depth: step(s.deep + d) } : hit.porch === 'shift' ? { shift: step((s.u0 + s.u1) / 2 + u) } : { width: right - left, shift: (left + right) / 2 }
      return { f: apply(f, { of, do: 'set_porch', opening: o.id, to }), pick: grabbed, guides: [], wrong: null }
    }
    if ('opening' in grabbed) {
      const o = b.openings.find((q) => q.id === grabbed.opening)!
      const was = b.walls.find((w) => w.id === o.wall)!
      // along its own wall, or into another one that the pointer is over
      const on = touch(f, coarse)
      const other = on?.b === b && on.edge && !on.edge.open && on.edge.of !== was.id ? b.walls.find((w) => w.id === on.edge!.of) : undefined
      const w = other ?? was
      const spot = onWall(b, was, o.at).at
      let at = alongWall(b, w, other ? on!.at : [spot[0] + by[0], spot[1] + by[1]]).from
      if (!e.altKey) at = settle(b, w.path, at, o.width)
      return { f: apply(f, { of, do: 'move_opening', opening: o.id, wall: w.id, from: at }), pick: grabbed, guides: [] }
    }
    const step = (n: number) => (e.altKey ? n : Math.round(n * 2) / 2)
    const goes: Point = [step(by[0]), step(by[1])]
    return { f: apply(f, { of, do: 'move_room', room: grabbed.room, by: goes }), pick: grabbed, guides: [], by: goes }
  }
  /** The middle of a room that is copied, so that its walls fall in line with those that are there, or lie on half a foot. */
  function fitted(b: Building, level: Level, room: string, p: Point, spin: { flip: boolean; turn: number }): Point {
    const ring = shapeAt(b, room, p, spin)
    if (!ring) return p
    const corners = [...new Set(edgesOn(b, level.id).flatMap((e) => [e.a, e.b]))].map((c) => b.corners[c])
    const reach = Math.max(0.6, perDot(placing(b).put(p), level.floor) * 14)
    return [0, 1].map((k) => {
      const [by] = corners.flatMap((c) => ring.map((q) => c[k] - q[k])).filter((n) => Math.abs(n) < reach).sort((x, y) => Math.abs(x) - Math.abs(y))
      const low = Math.min(...ring.map((q) => q[k]))
      return p[k] + (by ?? Math.round(low * 2) / 2 - low)
    }) as Point
  }
  /** Changes the sides of a room or a building, and says what that led to. */
  function mirror(k: Axis, p: Picked | null = work.picked()) {
    const f = work.form()
    const b = p && f.buildings.find((o) => o.id === p.of)
    if (!p || !b || !('room' in p || 'building' in p)) return
    const wrong = 'room' in p ? noRoomMirror(b, p.room, k) : noMirror(f, b)
    if (wrong) { note = wrong; return ask() }
    const now = apply(f, 'room' in p ? { of: b.id, do: 'mirror_room', room: p.room, across: k } : { of: b.id, do: 'mirror_building', across: k })
    const all = 'room' in p ? blocked(f, now, b.id, p.room).map((kind) => nameOf(kind).toLowerCase()) : []
    const hits = 'room' in p ? (all.length ? `Now a door is behind the ${all.length > 1 ? `${all.slice(0, -1).join(', ')} and the ${all.at(-1)}` : all[0]}` : null) : clash(f, now, b.id)
    work.put(now)
    note = [hits, work.rearranged() && 'What you moved in Furnish stays where you put it'].filter(Boolean).join('. ') || null
    ask()
  }
  /** Openings like the middle of a stretch, and otherwise a quarter of a foot from its corner. */
  function settle(b: Building, path: string[], from: number, width: number) {
    const m = marks(b, path)
    const { i } = onWall(b, { path }, from)
    const middle = (m[i] + m[i + 1]) / 2
    return Math.abs(middle - from) < 0.4 ? middle : m[i] + width / 2 + Math.round((from - m[i] - width / 2) * 4) / 4
  }
  const box = ([a, b]: Point, [c, d]: Point): Point[] => [[Math.min(a, c), Math.min(b, d)], [Math.max(a, c), Math.min(b, d)], [Math.max(a, c), Math.max(b, d)], [Math.min(a, c), Math.max(b, d)]]
  const drawn = (b: Building, level: Level, path: Point[]): Op => ({ of: b.id, do: 'add_wall', level: level.id, path, like: { thick: work.thick() }, finish: work.finish() })

  /** Shows what a click or letting go would do, and does it when it is time. */
  function update(done = false) {
    cancelAnimationFrame(queued)
    queued = 0
    const [f, e, tool, picked] = [work.form(), last, work.tool(), work.picked()]
    let [now, say]: [Form, string | null] = [f, null]
    let [ghosts, solids, guides, tell]: [Shape[], Shape[], [Point, Point][], Label[]] = [[], [], [], []]
    const add = (m: Marked) => { ghosts.push(...m.shapes); solids.push(...m.knobs); tell.push(...m.labels) }
    if (e) aim(e)
    const coarse_ = e ? e.pointerType === 'touch' : matchMedia('(pointer: coarse)').matches
    const b = main(f)
    const level = levelOf(b)
    canvas.style.cursor = ''
    if (drag?.moved && drag.grabbed && e) {
      const to = dragged(drag, e)
      if (to) {
        now = to.f
        add(mark(now, to.pick, PICK))
        guides = to.guides
        const [nb, was, l] = [now.buildings.find((o) => o.id === drag!.hit.b.id)!, drag.hit.b, drag.hit.level]
        // every length that is another by now
        const other = (o: Edge) => { const old = edgesOn(was, l.id).find((q) => q.of === o.of && q.i === o.i); return !old || Math.abs(far(was.corners[old.a], was.corners[old.b]) - far(nb.corners[o.a], nb.corners[o.b])) > 0.01 }
        const out = inYard(to.pick)
        if (!out && !('opening' in to.pick) && !('walk' in to.pick) && !('roof' in to.pick) && !('on' in to.pick)) tell = lengthsOf(nb, l, other)
        say = drag.coarse ? null : out ? ('fence' in to.pick && !('gate' in to.pick) ? 'Alt moves it freely, Shift bends it there' : 'Alt moves it freely') : 'opening' in to.pick || 'walk' in to.pick || 'roof' in to.pick || 'on' in to.pick ? 'Alt moves it freely' : 'Alt moves it freely, Shift only this piece'
        if (out && to.wrong) {
          say = to.wrong
          for (const s of ghosts) s.color = BAD
          if (done) { note = `${to.wrong}. It went back to where it was`; now = f }
        }
        if (drag.hit.porch) {
          say = { depth: 'Pull it out from the house', left: 'Pull it wider', right: 'Pull it wider', shift: 'Slide it along the wall' }[drag.hit.porch]
          const id = 'opening' in to.pick ? to.pick.opening : ''
          const wrong = form(now).problems.find((p) => p.at === id)
          if (wrong) { say = wrong.say; for (const s of ghosts) s.color = BAD; if (done) { note = `${wrong.say}. It went back to where it was`; now = f } }
        }
        if ('room' in to.pick && to.by) say = heldBack(f, now, to.pick.of, to.pick.room, to.by) ?? say
        if ('stairs' in to.pick || 'building' in to.pick) {
          tell = mark(now, to.pick, PICK).labels
          const wrong = 'stairs' in to.pick ? to.wrong : standsWrong(now, to.pick.of)
          say = wrong ?? (drag.coarse ? null : 'Alt moves it freely, R turns it')
          if (wrong) { for (const s of ghosts) s.color = BAD; if (done) { note = `${wrong}. It went back to where it was`; now = f } }
        }
        if ('roof' in to.pick || 'on' in to.pick) {
          const id = 'on' in to.pick ? to.pick.on : to.pick.roof
          const wrong = form(now).problems.find((p) => p.at === id)
          const asked = nb.roofs.find((r) => r.id === id)
          const least = laidOn(nb).get(id)?.least
          // where it can't stand it isn't put, and goes back to where it was
          if (wrong) {
            say = wrong.say
            for (const s of ghosts) s.color = BAD
            if (done && !form(f).problems.some((p) => p.at === id)) { note = `${say}. It went back to where it was`; now = f }
          }
          // nor is a roof kept steeper than it can be
          if (done && least && asked && drag.hit.knob?.grip === 'pitch') now = apply(now, { of: nb.id, do: 'set_roof', roof: id, to: { pitch: Math.floor(least * 10) / 10 } })
          if (!wrong && drag.hit.knob?.grip === 'pitch' && least && asked) say = `No steeper than ${+least.toFixed(1)} here, or it would run into the storey above`
        }
        canvas.style.cursor = 'grabbing'
        if (done) { const kept = !out || now !== f; if (now !== f) work.put(now); work.pick(kept ? to.pick : drag.grabbed) }
      }
    } else if (tool.do === 'hand') {
      const hit = e && !drag ? touch(f, e.pointerType === 'touch') : null
      const next = hit && picks(hit)
      if (next && !samePick(next, picked) && e?.pointerType !== 'touch') { const m = mark(f, next, NEXT); ghosts.push(...m.shapes); solids.push(...m.knobs) }
      add(mark(f, picked, PICK))
      canvas.style.cursor = !next ? '' : ('roof' in next && !hit?.knob) || hit?.knob?.grip === 'turn' ? 'pointer' : 'room' in next && !samePick(next, picked) ? 'pointer' : 'move'
    } else if (tool.do === 'fence') {
      canvas.style.cursor = 'crosshair'
      guides = yard.edge(f)
      const p = e && under(0)
      say = coarse_ ? 'Tap where it begins' : 'Click where it begins'
      if (p) {
        const from = chain.at(-1)
        const s = yard.corner(f, p, chain, e)
        const exact = from && typed ? length(typed) : null
        if (from && exact) { const l = far(from, s.p) || 1; s.p = [from[0] + ((s.p[0] - from[0]) / l) * exact, from[1] + ((s.p[1] - from[1]) / l) * exact]; s.ends = false }
        guides.push(...s.guides)
        const r = Math.max(0.3, perDot(s.p, 0) * 6)
        solids.push({ base: Array.from({ length: 14 }, (_, k): Point => [s.p[0] + Math.cos((k / 7) * Math.PI) * r, s.p[1] + Math.sin((k / 7) * Math.PI) * r]), low: 0.1, high: 0.12, color: s.ends ? PICK : GOOD })
        if (from) {
          const long = far(from, s.p)
          const path = long > 0.2 ? [...chain, s.p] : chain
          let wrong: string | null = null
          if (path.length > 1) {
            now = apply(f, { of: f.buildings[0].id, do: 'add_fence', fence: { ...work.fence(), path } })
            const made: Yards = { of: f.buildings[0].id, fence: now.site.fencing!.at(-1)!.id }
            wrong = wrongIn(f, now, made, work.lot())
            ghosts.push(...yard.mark(now, made, wrong ? BAD : GOOD, false).shapes)
          }
          if (typed || long > 0.2) tell.push({ at: [(from[0] + s.p[0]) / 2, 0.4, (from[1] + s.p[1]) / 2], text: typed ? `${typed}▏` : feet(long), kind: typed ? 'typed' : undefined })
          say = wrong ?? (typed ? 'Enter draws it that long' : coarse_ ? 'Tap the next corner. Tap the last one again to end it' : 'Click for the next corner. Type a length, or Escape to end it')
          if (done && !wrong) {
            if (long > 0.2) { chain.push(s.p); typed = ''; if (s.ends) finishChain() } else if (coarse_ && chain.length > 1) finishChain()
          }
        } else if (done) { chain = [s.p]; chained = 'fence' }
      }
    } else if (yardTool(tool)) {
      canvas.style.cursor = 'copy'
      if (tool.do !== 'gate') guides = yard.edge(f)
      const p = e && under(0)
      say = tool.do === 'gate' ? (f.site.fencing?.length ? 'Point at a fence' : 'Draw a fence first') : `Point at where it should be`
      if (p) {
        const m = yard.placed(f, tool, p, drag ? drag.from : null, tool.do === 'gate' ? yard.touch(f, coarse_, null, false) : null, e)
        say = m.wrong ?? m.say
        if (m.pick) {
          now = m.f
          const marked = yard.mark(now, m.pick, m.wrong ? BAD : GOOD, false)
          ghosts.push(...marked.shapes)
          tell.push(...marked.labels)
        }
        if (m.wrong || !m.pick) { now = f; canvas.style.cursor = 'not-allowed' }
        else if (done) { work.put(now); if (tool.do !== 'plant') { work.rest('hand'); work.pick(m.pick) } }
      }
    } else if (tool.do === 'stairs' || tool.do === 'building') {
      canvas.style.cursor = 'copy'
      const p = e && (tool.do === 'stairs' ? level && onFloor(b, level.floor) : under(0))
      let [made, wrong]: [Picked | null, string | null] = [null, null]
      if (tool.do === 'stairs') {
        const meant_ = (bend?: 'left' | 'right') => p && level && meantStairs(b, level.id, p, facing, { bend }, undefined, e!.altKey)
        let at = meant_(tool.bend)
        const other = tool.bend === 'left' ? 'right' : 'left'
        if (at?.wrong && tool.bend) { const there = meant_(other); if (there && !there.wrong) at = there }
        if (level && !b.levels[b.levels.indexOf(level) + 1]) say = 'There is no floor above this one. Add one first, or go down a floor'
        else if (!at) say = coarse_ ? 'Tap where they should be' : 'Point at where they should be'
        else {
          now = apply(f, { of: b.id, do: 'add_stairs', level: level!.id, at: middleOf(at.stairs), turn: at.stairs.turn, bend: at.stairs.bend?.to })
          made = { of: b.id, stairs: now.buildings.find((o) => o.id === b.id)!.stairs.at(-1)!.id }
          wrong = at.wrong
          say = wrong ?? (coarse_ ? 'Tap where they should be' : tool.bend ? 'Click to put them there, R turns them, M lets them go around the other way' : 'Click to put them there, R turns them')
        }
      } else if (p) {
        const put = (at: Point) => apply(f, { of: f.buildings[0].id, do: 'add_building', kind: tool.kind, at, turn: facing ?? 0 })
        const at = p.map((n) => (e!.altKey ? n : Math.round(n * 2) / 2)) as Point
        now = put(at)
        const by = e!.altKey ? null : aside(now, now.buildings.at(-1)!.id)
        if (by?.some(Boolean)) now = put([at[0] + by[0], at[1] + by[1]])
        made = { of: now.buildings.at(-1)!.id, building: true }
        wrong = standsWrong(now, made.of)
        say = wrong ?? (coarse_ ? 'Tap where it should be' : 'Click to put it there, R turns it')
      } else say = `${coarse_ ? 'Tap' : 'Point at'} where the ${KINDS[tool.kind].name.toLowerCase()} should be`
      if (made) {
        add(mark(now, made, wrong ? BAD : GOOD))
        if (wrong) { now = f; canvas.style.cursor = 'not-allowed' } else if (done) { work.put(now); work.pick(made); facing = null; work.rest('hand') }
      }
    } else if (tool.do === 'copy') {
      canvas.style.cursor = 'copy'
      const from = f.buildings.find((o) => o.id === tool.of)
      const to = from && (tool.room ? levelOf(from) : from.levels[0])
      const p = e && from && to && (tool.room ? onFloor(from, to.floor) : under(0))
      const ways_ = coarse_ ? 'Tap where it should be' : 'Click to put it there, R turns it, M flips it'
      let [made, wrong]: [Picked | null, string | null] = [null, null]
      if (!from || (!tool.room && noCopy(f, from))) say = from ? noCopy(f, from) : null
      else if (!p || !to) say = coarse_ ? ways_ : tool.room ? 'Point at where the room should be' : 'Point at where it should be'
      else if (tool.room) {
        const at = e!.altKey ? p : fitted(from, to, tool.room, p, tool)
        wrong = noRoomCopy(f, from, tool.room, to.id, at, tool)
        const ring = shapeAt(from, tool.room, at, tool)
        if (wrong) { if (ring) ghosts.push({ base: ring.map(placing(from).put), low: to.floor + 0.05, high: to.floor + 0.35, color: BAD, through: true }) } else {
          now = apply(f, { of: from.id, do: 'copy_room', room: tool.room, level: to.id, at, flip: tool.flip, turn: tool.turn })
          made = { of: from.id, room: now.buildings.find((o) => o.id === from.id)!.rooms.at(-1)!.id }
        }
      } else {
        now = apply(f, { of: from.id, do: 'copy_building', at: p.map((n) => (e!.altKey ? n : Math.round(n * 2) / 2)) as Point, flip: tool.flip, turn: tool.turn })
        made = { of: now.buildings.at(-1)!.id, building: true }
        wrong = standsWrong(now, made.of)
      }
      if (p && !say) say = wrong ?? [ways_, !tool.room && staysBehind(f, from!)].filter(Boolean).join('. ')
      if (made) {
        add(mark(now, made, wrong ? BAD : GOOD))
        if (wrong) made = null
      }
      if (wrong) { now = f; canvas.style.cursor = 'not-allowed' } else if (made && done) { work.put(now); work.rest('hand'); work.pick(made) }
    } else if (tool.do === 'part' || tool.do === 'on') {
      const top = e && roofUnder(f, ray.ray, seat())
      canvas.style.cursor = 'copy'
      if (!top) say = tool.do === 'part' ? 'Point at the part that is to have its own' : 'Point at a roof'
      else {
        const { b: rb, roof, at } = top
        const on = rb.roofs.find((r) => r.id === roof)!
        let made: Picked | null = null
        if (on.kind === 'faces') say = 'This roof was drawn by hand. Give it one that follows first'
        else if (tool.do === 'part') {
          if (on.corners) say = 'This part has its own already. Click to pick it'
          else {
            const next = apply(f, { of: rb.id, do: 'part_roof', level: on.level, at })
            if (next === f) say = 'This is all one part. Put a wall across it first, and each side can have its own'
            else { now = next; made = { of: rb.id, roof: next.buildings.find((o) => o.id === rb.id)!.roofs.at(-1)!.id }; say = 'Click to give this part its own roof' }
          }
          if (done && on.corners) { work.pick({ of: rb.id, roof }); work.rest('hand') }
        } else {
          const like = f.buildings.flatMap((o) => o.roofs.flatMap((r) => r.on ?? [])).findLast((o) => o.kind === tool.on)
          now = apply(f, { of: rb.id, do: 'add_on', roof, on: { kind: tool.on, at: lined(rb, roof, at, e!.altKey), width: like?.width ?? (tool.on === 'dormer' ? 5 : 3), high: like?.high ?? 4, ...(like?.top && { top: like.top }) } })
          made = { of: rb.id, on: now.buildings.find((o) => o.id === rb.id)!.roofs.find((r) => r.id === roof)!.on!.at(-1)!.id }
          const wrong = form(now).problems.find((p) => made && 'on' in made && p.at === made.on)
          say = wrong?.say ?? 'Click to put it there'
          if (wrong) { const m = mark(now, made, BAD); ghosts.push(...m.shapes); now = f; made = null; canvas.style.cursor = 'not-allowed' }
        }
        if (made) { ghosts.push(...mark(now, made, GOOD).shapes); if (done) { work.put(now); work.pick(made); work.rest('hand') } }
      }
    } else if (tool.do === 'walk') {
      const p = e && under(0)
      canvas.style.cursor = 'crosshair'
      say = 'Drag from a door to where the walk should go'
      const doors = house ? exits(house.plan) : []
      if (p && level) {
        const reach = Math.max(1.5, perDot(p, 0) * 14)
        const start = drag?.from ?? p
        const door = doors.filter((d) => Math.min(far(d.at, start), far(d.mid, start)) < reach + 1).sort((q, r) => far(q.at, start) - far(r.at, start))[0]
        const at = door?.at ?? start
        const spot = (q: Point, color: T.Color): Shape => { const r = Math.max(0.3, perDot(q, 0) * 6); return { base: Array.from({ length: 14 }, (_, k): Point => [q[0] + Math.cos((k / 7) * Math.PI) * r, q[1] + Math.sin((k / 7) * Math.PI) * r]), low: 0.1, high: 0.12, color } }
        if (!drag?.moved) { for (const d of doors) solids.push(spot(d.at, d === door ? PICK : NEXT)); solids.push(spot(at, GOOD)) } else if (far(at, p) > 1.5) {
          const s = e.altKey ? { p, guides: [], hung: undefined } : meant([at, p], 1, p, [], streets(), Math.max(0.8, perDot(p, 0) * 9))
          const like = ways(f).find((w) => w.from !== undefined) ?? ways(f)[0]
          const path = begun(at, door?.out ?? null, s.p)
          now = apply(f, { of: b.id, do: 'add_walk', walk: { path, width: like?.width ?? 4, made: like?.made ?? 'concrete', ...(like?.edge && { edge: like.edge }), ...(like?.color && { color: like.color }), round: like?.round ?? 5, ...(door && { from: { door: door.name } }), ...(s.hung && { to: s.hung }) } })
          const made: Picked = { of: b.id, walk: ways(now).at(-1)!.id }
          add(mark(now, made, GOOD))
          guides = s.guides
          say = 'Let go, and bend it wherever you take hold of it'
          if (done) { work.put(now); work.pick(made); work.rest('hand') }
        }
      }
    } else if (level && e && (tool.do === 'wall' || tool.do === 'room')) {
      canvas.style.cursor = 'crosshair'
      const p = aimed(f, b, level, e.pointerType === 'touch')
      const from = tool.do === 'wall' ? (chain.at(-1) ?? null) : null
      if (p) {
        const s = snap(b, level, p, e.altKey, from, undefined, tool.do === 'room' ? SLIT : undefined)
        const exact = from && typed ? length(typed) : null
        if (from && exact) { const l = far(from, s.p) || 1; s.p = [from[0] + ((s.p[0] - from[0]) / l) * exact, from[1] + ((s.p[1] - from[1]) / l) * exact]; s.on = undefined }
        guides = s.guides
        solids.push(knob(b, level, s.p, s.on ? PICK : GOOD))
        if (from) {
          const long = far(from, s.p)
          now = long > 0.2 ? apply(f, drawn(b, level, [...chain, s.p])) : chain.length > 1 ? apply(f, drawn(b, level, chain)) : f
          if (typed || long > 0.2) tell.push({ at: lotted(b, mid(from, s.p), topOf(level)), text: typed ? `${typed}▏` : feet(long), kind: typed ? 'typed' : undefined })
          say = typed ? 'Enter draws it that long' : coarse_ ? 'Tap the next corner. Tap the last one again to end it' : 'Click for the next corner. Type a length, or Escape to end it'
          if (done && long > 0.2) {
            const begin = chain[0]
            chain.push(s.p)
            typed = ''
            // around and back again, or into another wall: that is all of it
            if (far(begin, s.p) < 0.05 || s.on) finishChain()
          } else if (done && coarse_ && chain.length > 1) finishChain()
        } else if (tool.do === 'wall') {
          say = coarse_ ? 'Tap where it begins' : 'Click where it begins'
          if (done) chain = [s.p]
        } else if (drag) {
          const q = box(snap(b, level, drag.from, e.altKey, null, undefined, SLIT).p, s.p)
          const [w, h] = [q[1][0] - q[0][0], q[2][1] - q[1][1]]
          const large = Math.min(w, h) >= 2
          if (large) now = apply(f, { of: b.id, do: 'add_room', level: level.id, corners: q, like: { thick: work.thick() }, finish: work.finish() })
          else ghosts.push({ base: q.map(placing(b).put), low: level.floor + 0.05, high: level.floor + 0.1, color: BAD })
          for (const [i, n] of [w, h].entries()) tell.push({ at: lotted(b, mid(q[i], q[i + 1]), topOf(level)), text: feet(n) })
          say = large ? `${Math.round(w * h)} square feet` : 'Drag it larger'
          if (done && large && now !== f) work.put(now)
        } else say = 'Drag from one corner to the other'
      }
    } else if (e && (tool.do === 'hole' || tool.do === 'split')) {
      const hit = touch(f, e.pointerType === 'touch')
      const w = hit?.edge && !hit.edge.open ? hit.b.walls.find((o) => o.id === hit.edge!.of) : undefined
      canvas.style.cursor = w ? 'copy' : 'not-allowed'
      if (!hit || !w) say = 'Point at a wall'
      else {
        const { b: hb, level: hl } = hit
        const { from, i } = alongWall(hb, w, hit.at)
        if (tool.do === 'split') {
          const m = marks(hb, w.path)
          const at = whereToSplit(hb, w, e.altKey ? from : settle(hb, w.path, from, 0))
          solids.push(knob(hb, hl, onWall(hb, w, at).at, GOOD))
          for (const [p, q] of [[m[i], at], [at, m[i + 1]]]) if (q - p > 0.3) tell.push({ at: lotted(hb, onWall(hb, w, (p + q) / 2).at, topOf(hl)), text: feet(q - p) })
          say = 'Click to divide it. Then each part goes its own way'
          if (done) { now = apply(f, { of: hb.id, do: 'split_wall', at: { wall: w.id, i }, from: at }); work.put(now) }
        } else {
          const like = HOLES[tool.hole]
          const at = roomFor(hb, w, e.altKey ? from : settle(hb, w.path, from, like.width), like.width)
          const there = hb.openings.find((o) => o.wall === w.id && Math.abs(from - o.at) < o.width / 2)
          // over one that was just put there nothing is wrong
          if (there) say = `There is a ${{ arch: 'doorway', slider: 'sliding door', garage: 'garage door', door: 'door', window: 'window' }[there.kind]} here. Click where the next one goes`
          else if (at === null) { ghosts.push(wallShape(hb, hl, hit.edge!, BAD)); say = `There is no room for ${feet(like.width)} here` }
          else {
            now = apply(f, { of: hb.id, do: 'add_opening', wall: w.id, from: at, hole: tool.hole })
            const id = now.buildings.find((o) => o.id === hb.id)!.openings.at(-1)!.id
            add(mark(now, { of: hb.id, opening: id }, GOOD))
            if (done) { work.put(now); work.pick({ of: hb.id, opening: id }) }
          }
        }
      }
    } else if (tool.do === 'paint' && e) {
      const hit = touch(f, e.pointerType === 'touch')
      const w = hit?.edge && !hit.edge.open ? hit.b.walls.find((o) => o.id === hit.edge!.of) : undefined
      canvas.style.cursor = w ? 'pointer' : ''
      if (!hit?.edge || !w) say = 'Point at the side of a wall'
      else {
        // the side that one sees
        const [p, q] = [hit.b.corners[hit.edge.a], hit.b.corners[hit.edge.b]]
        const eye = fromLot(hit.b, [v.camera.position.x, v.camera.position.z])
        const side = (eye[0] - p[0]) * (q[1] - p[1]) - (eye[1] - p[1]) * (q[0] - p[0]) > 0 ? 'left' : 'right'
        const face = { at: { wall: w.id, i: hit.edge.i }, side } as const
        const { to, round } = work.roller()
        const room = facesOf(hit.b, hit.level).find((s) => s.side === side && s.at.wall === w.id && s.at.i === hit.edge!.i)?.room
        const name = room ? (hit.b.rooms.find((r) => r.id === room)?.name ?? 'Room') : 'Outside'
        now = apply(f, { of: hit.b.id, do: 'paint_wall', sides: round !== e.shiftKey ? allAround(hit.b, face) : [face], to })
        say = `${name}. Click to ${to ? 'paint it' : 'take the paint off'}`
        if (done) work.put(now)
      }
    } else if (tool.do === 'hammer' && e) {
      const hit = touch(f, e.pointerType === 'touch')
      const what = hit?.porch || hit?.yard ? picks(hit) : hit?.stairs ? { of: hit.b.id, stairs: hit.stairs } : hit?.on ? { of: hit.b.id, on: hit.on } : hit?.roof ? { of: hit.b.id, roof: hit.roof } : hit?.grip ? { of: hit.b.id, walk: hit.grip.walk } : hit?.edge && (hit.opening ? picks(hit) : { of: hit.b.id, wall: { wall: hit.edge.of, i: hit.edge.i } })
      canvas.style.cursor = what ? 'pointer' : ''
      if (!what) say = 'Point at what is to go'
      else if (hit?.porch && hit.opening) {
        // the door stays
        if (done) { now = apply(f, { of: hit.b.id, do: 'set_porch', opening: hit.opening, to: null }); work.pick(null); work.put(now) } else ghosts.push(...mark(f, picks(hit), BAD).shapes.slice(1))
      }
      else if (done) { now = remove(f, what); work.pick(null); work.put(now) } else ghosts.push(...mark(f, what, BAD).shapes)
    }
    show(now)
    for (const p of problems) {
      const w = whereIs(now, p.at)
      const o = w && now.buildings.find((q) => q.id === w.of)
      const l = o && levelOf(o)
      const above = w && work.sight().walls === 'roof' && now.buildings.flatMap((q) => q.roofs).some((r) => r.id === p.at || r.on?.some((u) => u.id === p.at))
      if (w && o && above) {
        const r = o.roofs.find((q) => q.id === p.at || q.on?.some((u) => u.id === p.at))!
        const [q, face] = laidOn(o).get(r.id)?.faces.find(([q]) => within(q, w.spot)) ?? []
        const at = o.levels.find((q) => q.id === w.level)!
        tell.push({ at: lotted(o, w.spot, q && face ? face[0] + face[1] * w.spot[0] + face[2] * w.spot[1] + 1.5 : at.floor + at.height + 2), text: '!', kind: 'wrong' })
      } else if (w && o && l?.id === w.level) tell.push({ at: lotted(o, w.spot, l.floor + tall(l) + 1.2), text: '!', kind: 'wrong' })
    }
    const { put } = placing(b)
    const grass = tool.do === 'walk' || yardTool(tool) || !!drag?.hit.grip || !!drag?.hit.yard
    highlight(ghosts, solids, guides.map(([p, q]): [Point, Point] => (grass ? [p, q] : [put(p), put(q)])), grass ? 0.15 : level ? topOf(level) : 0)
    labels = tell
    grid.visible = tool.do === 'wall' || tool.do === 'room' || tool.do === 'walk' || tool.do === 'fence'
    grid.position.set(Math.round(v.controls.target.x / 2) * 2, (tool.do === 'walk' || tool.do === 'fence' ? 0 : (level?.floor ?? 0)) + 0.04, Math.round(v.controls.target.z / 2) * 2)
    work.say(say ?? note)
    write()
    v.draw()
  }
  /** Ends a wall that is being drawn, and keeps what there is of it. */
  function finishChain() {
    const path = chain
    chain = []
    typed = ''
    const f = work.form()
    if (chained === 'fence') {
      chained = 'wall'
      if (path.length < 2) return
      const now = apply(f, { of: f.buildings[0].id, do: 'add_fence', fence: { ...work.fence(), path } })
      work.put(now)
      if (work.tool().do !== 'fence') return // somebody took another tool
      work.rest('hand')
      return work.pick({ of: f.buildings[0].id, fence: now.site.fencing!.at(-1)!.id })
    }
    const b = main(f)
    const level = levelOf(b)
    if (level && path.length > 1) work.put(apply(f, drawn(b, level, path)))
  }
  const ask = () => { queued ||= requestAnimationFrame(() => update()) }
  const drop = () => { drag = null; v.controls.enabled = true }

  const down = (e: PointerEvent) => {
    if (e.button || !e.isPrimary) return
    canvas.focus({ preventScroll: true, focusVisible: false } as FocusOptions)
    last = pressed = e
    aim(e)
    const [tool, f, coarse] = [work.tool(), work.form(), e.pointerType === 'touch']
    const b = main(f)
    const level = levelOf(b)
    const held = { start: f, tool, x: e.clientX, y: e.clientY, moved: false, coarse }
    if (tool.do === 'hand') {
      const hit = touch(f, coarse)
      const chosen = work.picked()
      // a building that is picked is taken along by any part of it, and a click picks that part
      const what = hit && chosen && 'building' in chosen && hit.b.id === chosen.of && f.buildings[0] !== hit.b ? chosen : hit && picks(hit)
      const from = hit && (hit.roof || hit.yard ? hit.at : hit.grip ? under(0) : onFloor(hit.b, hit.y))
      // the floor of a room only moves once it is picked, or nobody could turn the view
      if (hit && what && from && (!('room' in what) || samePick(what, work.picked())) && (!('roof' in what) || hit.knob)) drag = { ...held, hit, from, grabbed: what }
    } else if (tool.do === 'room' && level) {
      const from = aimed(f, b, level, coarse)
      if (from) drag = { ...held, hit: { b, level, at: from, y: level.floor }, from, grabbed: null }
    } else if ((tool.do === 'walk' || tool.do === 'bed') && level) {
      const from = under(0)
      if (from) drag = { ...held, hit: { b, level, at: from, y: 0 }, from, grabbed: null }
    } else if (coarse) ask()
    if (!drag) return
    pressed = null
    v.controls.enabled = false
    canvas.setPointerCapture(e.pointerId)
  }
  const move = (e: PointerEvent) => {
    if (!e.isPrimary) return
    last = e
    note = null
    if (!drag) return void (!e.buttons && ask())
    drag.moved ||= Math.hypot(e.clientX - drag.x, e.clientY - drag.y) > (drag.coarse ? 8 : 4)
    if (drag.moved) ask()
  }
  const up = (e: PointerEvent) => {
    if (!e.isPrimary) return
    last = e
    const [d, p] = [drag, pressed]
    pressed = null
    if (d) {
      if (e.type === 'pointerup') { if (d.moved) update(true)
        else if (d.tool.do === 'bed') update(true)
        else if (d.grabbed && 'building' in d.grabbed) work.pick(picks(d.hit))
        else if (d.hit.knob?.grip === 'turn') { const op = turned(d.hit.b, d.hit.roof!); if (op) work.put(apply(work.form(), op)) } else if (d.grabbed) work.pick(d.grabbed)
      }
      drop()
      return ask()
    }
    // a click, and not the end of turning the view
    if (!p || e.type === 'pointercancel' || Math.hypot(e.clientX - p.clientX, e.clientY - p.clientY) > 6) return
    if (work.tool().do === 'hand') {
      aim(e)
      const hit = touch(work.form(), e.pointerType === 'touch')
      work.pick(hit && picks(hit))
    } else update(true)
    ask()
  }
  const twice = () => { if (chain.length) { finishChain(); ask() } }
  // whoever lifts their finger, or goes for a button, has not given up: what is drawn so far stays in sight
  const out = () => { if (!drag && !chain.length) { last = null; ask() } }

  let close = false
  /** Whoever comes this close to something in the house wants to see that, and not the roof over it. */
  function looked() {
    const t = v.controls.target
    const far_ = v.camera.position.distanceTo(t)
    const now = far_ < (close ? 34 : 27) && !!house?.ZONES.some((z) => within(z.outline, [t.x, t.z]))
    if (now !== close) work.near((close = now))
    const p = work.picked()
    if (p && ('roof' in p || 'on' in p) && !drag) ask() // its knobs are on the side of whoever looks
  }
  /** Everything that can be picked on this floor, one after the other. */
  const around = (f: Form) => work.sight().walls === 'roof' ? f.buildings.flatMap((b): Picked[] => b.roofs.flatMap((r): Picked[] => [{ of: b.id, roof: r.id }, ...(r.on ?? []).map((o) => ({ of: b.id, on: o.id }))])) : f.buildings.flatMap((b): Picked[] => {
    const level = levelOf(b)
    if (!level) return []
    return [...b.rooms.filter((r) => r.level === level.id).map((r) => ({ of: b.id, room: r.id })), ...edgesOn(b, level.id).map((e) => ({ of: b.id, wall: { wall: e.of, i: e.i } })), ...b.openings.filter((o) => b.walls.some((w) => w.id === o.wall && w.level === level.id)).map((o) => ({ of: b.id, opening: o.id })), ...b.stairs.filter((s) => s.level === level.id).map((s) => ({ of: b.id, stairs: s.id })), ...(b === f.buildings[0] ? [] : [{ of: b.id, building: true as const }]), ...(b === f.buildings[0] && work.sight().floor !== 'base' ? [...ways(f).map((w) => ({ of: b.id, walk: w.id })), ...allOf(f)] : [])]
  })
  /** Whether somebody pushes a wall towards one of its own ends. */
  const along = (b: Building, p: Picked, by: Point) => {
    const e = 'wall' in p ? b.levels.flatMap((l) => edgesOn(b, l.id)).find((o) => o.of === p.wall.wall && o.i === p.wall.i) : undefined
    if (!e) return false
    const d = sub(b.corners[e.b], b.corners[e.a])
    return Math.abs(d[0] * by[1] - d[1] * by[0]) < 0.05 * Math.hypot(...d) * Math.hypot(...by)
  }
  /** What is picked goes by so much to the right and towards whoever looks. */
  function nudge(right: number, near: number) {
    const [f, p] = [work.form(), work.picked()]
    const b = p && f.buildings.find((o) => o.id === p.of)
    if (!p || !b) return
    if ('roof' in p) {
      const r = b.roofs.find((o) => o.id === p.roof)
      if (!r || r.kind === 'faces') return
      const over = Math.max(0, ...[r.eave ?? 0].flat())
      const next = apply(f, { of: b.id, do: 'set_roof', roof: r.id, to: near ? { pitch: Math.max(1, Math.min(24, (r.pitch ?? 5) - near)) } : { eave: Math.max(0, Math.min(6, over + right / 2)) } })
      note = near ? 'Up and down for how steep it is' : 'Left and right for how far it hangs over'
      work.put(next)
      return ask()
    }
    const ahead = v.controls.target.clone().sub(v.camera.position)
    // along the axis of the house that is closest to where one looks
    const way = Math.round((Math.atan2(ahead.x, -ahead.z) - ('walk' in p || inYard(p) ? 0 : (b.turn * Math.PI) / 180)) / (Math.PI / 2)) * (Math.PI / 2)
    const by = [Math.cos(way) * right - Math.sin(way) * near, Math.sin(way) * right + Math.cos(way) * near].map((n) => Math.round(n * 1e4) / 1e4) as Point
    const [{ alone, single }, of] = [work.how(), b.id]
    if (inYard(p)) {
      const next = yard.nudged(f, p, by)
      note = typeof next === 'string' ? next : null
      if (typeof next !== 'string') work.put(next)
      return ask()
    }
    if ('building' in p) {
      const [c, s] = [Math.cos((b.turn * Math.PI) / 180), Math.sin((b.turn * Math.PI) / 180)]
      const next = apply(f, { of, do: 'set_building', to: { at: [b.at[0] + by[0] * c - by[1] * s, b.at[1] + by[0] * s + by[1] * c] } })
      note = f.buildings[0] === b ? 'The lot is laid out around the house, so it stays' : standsWrong(next, of)
      if (!note) work.put(next)
      return ask()
    }
    if ('stairs' in p) {
      const s = b.stairs.find((o) => o.id === p.stairs)!
      const m = middleOf(s)
      const at = meantStairs(b, s.level, [m[0] + by[0], m[1] + by[1]], s.turn, like(s), s.id, true)
      note = at?.wrong ?? null
      if (at && !at.wrong) work.put(apply(f, { of, do: 'set_stairs', stairs: s.id, to: { at: middleOf(at.stairs) } }))
      return ask()
    }
    let op: Op
    if ('walk' in p) {
      const w = ways(f).find((o) => o.id === p.walk)!
      const goes = (q: Point, i: number): Point => (p.point === undefined || p.point === i ? [q[0] + by[0], q[1] + by[1]] : q)
      const [first, last] = [p.point === undefined || p.point === 0, p.point === undefined || p.point === w.path.length - 1]
      op = { of, do: 'set_walk', walk: w.id, to: { path: w.path.map(goes), ...(first && typeof w.from === 'object' && { from: undefined }), ...(last && typeof w.to === 'object' && { to: undefined }) } }
    } else if ('on' in p) {
      const o = madeOf(b, p.on)?.on ?? b.roofs.flatMap((r) => r.on ?? []).find((q) => q.id === p.on)!
      const at: Point = [o.at[0] + by[0], o.at[1] + by[1]]
      op = { of, do: 'set_on', on: p.on, to: { at }, roof: b.roofs.find((r) => laidOn(b).get(r.id)?.rings.some((q) => within(q, at)))?.id }
    } else if ('wall' in p) op = { of, do: 'move_wall', at: p.wall, by, alone, single }
    else if ('corner' in p) op = { of, do: 'move_corner', corner: p.corner, to: [b.corners[p.corner][0] + by[0], b.corners[p.corner][1] + by[1]], free: alone, single }
    else if ('room' in p) op = { of, do: 'move_room', room: p.room, by }
    else {
      const o = b.openings.find((q) => q.id === p.opening)!
      op = { of, do: 'move_opening', opening: o.id, wall: o.wall, from: o.at + dot(by, onWall(b, b.walls.find((w) => w.id === o.wall)!, o.at).dir) }
    }
    const next = apply(f, op)
    note = 'room' in p ? heldBack(f, next, p.of, p.room, by) : next !== f ? null : along(b, p, by) ? 'That is along the wall. The other two arrows push it' : 'It goes no further that way'
    if (next !== f) work.put(next)
    ask()
  }

  /** R: another way around, for what is picked or about to be put somewhere. */
  function spin() {
    const [f, p, tool] = [work.form(), work.picked(), work.tool()]
    if (tool.do === 'copy') return work.take({ ...tool, turn: (tool.turn + 90) % 360 })
    if (tool.do === 'stairs' || tool.do === 'building') { facing = ((facing ?? 0) + 90) % 360; return ask() }
    const b = p && f.buildings.find((o) => o.id === p.of)
    if (!p || !b) return
    if (inYard(p)) {
      const next = yard.spun(f, p)
      note = typeof next === 'string' ? next : null
      if (next && typeof next !== 'string') work.put(next)
      return ask()
    }
    const op = 'roof' in p ? turned(b, p.roof) : null
    if (op) return work.put(apply(f, op))
    if ('building' in p && b !== f.buildings[0]) {
      const next = apply(f, { of: b.id, do: 'set_building', to: { turn: b.turn + 90 } })
      note = standsWrong(next, b.id)
      if (!note) work.put(next)
    } else if ('stairs' in p) {
      const next = spun(f, b, p.stairs)
      note = typeof next === 'string' ? next : null
      if (typeof next !== 'string') work.put(next)
    }
    ask()
  }
  const held = new Set<string>()
  let [frame, before] = [0, 0]
  /** Over the lot with W, A, S and D. */
  const wander = (now: number) => {
    frame = held.size ? requestAnimationFrame(wander) : 0
    const s = Math.min(0.05, (now - before) / 1000)
    before = now
    const ahead = new T.Vector3(0, 1, 0).applyQuaternion(v.camera.quaternion).setY(0).normalize() // what is up on the screen, also from straight above
    const [f, r] = [+held.has('KeyW') - +held.has('KeyS'), +held.has('KeyD') - +held.has('KeyA')]
    const by = new T.Vector3(ahead.x * f - ahead.z * r, 0, ahead.z * f + ahead.x * r).multiplyScalar(s * v.camera.position.distanceTo(v.controls.target) * 0.55)
    v.camera.position.add(by)
    v.controls.target.add(by)
    v.controls.update()
    write()
    v.draw()
  }
  const key = (e: KeyboardEvent) => {
    const on = e.target as HTMLElement
    if (/INPUT|TEXTAREA|SELECT/.test(on.tagName) || e.ctrlKey || e.metaKey) return
    const drawing = chain.length > 0
    if (drawing && (/^[\d.,'"′″]$/.test(e.key) || (typed && /^[ mc]$/.test(e.key)))) typed += e.key, update()
    else if (drawing && e.key === 'Backspace') { if (typed) typed = typed.slice(0, -1); else chain.pop(); update() }
    else if (drawing && e.key === 'Enter') { if (typed && last) update(true); else finishChain(); ask() }
    else if (e.key === 'Escape') {
      if (drag) { drop(); ask() } else if (typed) { typed = ''; ask() } else if (drawing) { finishChain(); ask() } else work.rest()
    } else if (['KeyW', 'KeyA', 'KeyS', 'KeyD'].includes(e.code)) {
      held.add(e.code)
      if (!frame) { before = performance.now(); frame = requestAnimationFrame(wander) }
    } else if (e.key === 'Delete' || e.key === 'Backspace') {
      const p = work.picked()
      if (!p) return
      work.pick(null)
      work.put(remove(work.form(), p))
    } else if (e.key === '[' || e.key === ']') {
      const all = around(work.form())
      const i = all.findIndex((p) => samePick(p, work.picked()))
      if (all.length) work.pick(all[(Math.max(i, e.key === ']' ? -1 : 0) + (e.key === ']' ? 1 : -1) + all.length) % all.length])
    } else if (e.key.startsWith('Arrow') && work.picked()) {
      const n = e.shiftKey ? 1 / 12 : 0.5
      nudge(e.key === 'ArrowRight' ? n : e.key === 'ArrowLeft' ? -n : 0, e.key === 'ArrowDown' ? n : e.key === 'ArrowUp' ? -n : 0)
    } else if (e.key.toLowerCase() === 'r') spin()
    else if (e.key.toLowerCase() === 'm') {
      const tool = work.tool()
      if (tool.do === 'copy') work.take({ ...tool, flip: !tool.flip })
      else if (tool.do === 'stairs' && tool.bend) work.take({ do: 'stairs', bend: tool.bend === 'left' ? 'right' : 'left' })
      else mirror(e.shiftKey ? 1 : 0)
    } else if (e.key.toLowerCase() === 'c' && work.picked()) {
      const p = work.picked()!
      if ('room' in p || 'building' in p) work.take({ do: 'copy', of: p.of, ...('room' in p && { room: p.room }), flip: false, turn: 0 })
    }
    else return
    e.preventDefault()
  }
  const letgo = (e: KeyboardEvent) => { held.delete(e.code); if (e.key === 'Alt' && drag) e.preventDefault() }
  const calm = () => held.clear()

  canvas.addEventListener('pointerdown', down, true)
  canvas.addEventListener('pointermove', move)
  canvas.addEventListener('pointerup', up)
  canvas.addEventListener('pointercancel', up)
  canvas.addEventListener('pointerleave', out)
  canvas.addEventListener('dblclick', twice)
  v.controls.addEventListener('change', write)
  v.controls.addEventListener('change', looked)
  looked()
  addEventListener('keydown', key)
  addEventListener('keyup', letgo)
  addEventListener('blur', calm)
  return {
    /** After anything about the work is another one. */
    changed() {
      if (work.tool().do !== chained && chain.length) finishChain()
      update()
    },
    /** A step was undone: what was said about it goes too. */
    forget: () => void (note = null),
    problems: () => problems,
    mirror,
    spin,
    stop() {
      cancelAnimationFrame(frame)
      cancelAnimationFrame(queued)
      canvas.removeEventListener('pointerdown', down, true)
      canvas.removeEventListener('pointermove', move)
      canvas.removeEventListener('pointerup', up)
      canvas.removeEventListener('pointercancel', up)
      canvas.removeEventListener('pointerleave', out)
      canvas.removeEventListener('dblclick', twice)
      v.controls.removeEventListener('change', write)
      v.controls.removeEventListener('change', looked)
      veil?.remove()
      removeEventListener('keydown', key)
      removeEventListener('keyup', letgo)
      removeEventListener('blur', calm)
      canvas.style.cursor = ''
      v.controls.enabled = true
      mock.dispose()
      over.removeFromParent()
      for (const o of [ghost, skin, solid, guide, grid]) { o.geometry.dispose(); (o.material as T.Material).dispose() }
      plate.remove()
      v.draw()
    },
  }
}
export type Builder = ReturnType<typeof builder>
