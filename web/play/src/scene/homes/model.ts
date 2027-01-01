/**
 * The house and yard in three.js: the solids of house.ts, with the ground of the yard painted.
 * Each layer is a handful of merged meshes, so the whole property takes a few dozen draw calls. Feet; x and z are the plan, y is up.
 */
import * as T from 'three'
import { besideOf } from '@/rules/home/cabinets'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { type Item, mown, original, outlineOf } from '@/rules/home/layout'
import { settled } from '@/rules/home/settle'
import { bulbs as bulbsOf, css, degrees, deviceStates, FIXTURES, type State, type States } from '@/rules/home/devices'
import { openDoors } from '@/rules/home/doors'
import { running } from '@/rules/home/hub'
import { mapleDoor, mapleDrawer, type Part, parts, SIZES, type Tone } from '@/rules/home/furniture'
import { type Block, type Height, HOME, type House, inside, onShed, rect, SLAB, turned, underRoofs } from '@/rules/home/house'
import { type Lump, lump, type Spot, weld } from '@/rules/base/weld'
import { ashcan, AT_HOME } from '@/scene/things/ashcan'
import { daylight, timeHere } from '@/scene/light/daylight'
import type { Lamp } from '@/rules/home/lamplight'
import { type Lamplight, lamplight } from '@/scene/light/lamplight'
import { weldAside } from './welder'
import { made } from '@/engine/paint/finishes'
import { detailed, snowy, stands as onLand } from '@/scene/earth/land'
import { buildPc } from './pc'
import { carries, riders, rises } from '@/rules/home/desks'
import { type Device, DRAWING, type Floor, FLOORS, type Layer, LAYERS, type Plan, type Point } from '@/rules/home/plan'
import { GROUND } from '@/scene/earth/grass'
import { drawFence, drawGate, vinyl } from './fences'
import { besideHome } from './aside'
import { dressed, drawOuter } from './outer'
import { bush, spruce, tree } from './foliage'
import { goOn, rush, type Steps } from '@/engine/render/warm'
import { type Corner, finePen, hatch, mix, pen, Solid, type Theme, WORLD } from '@/engine/paint/solid'
import { sidesOf, facedAlong, framedAt } from '@/rules/home/facings'
import { skinAt } from '@/rules/home/skins'
import { coversOf, creases, framed, laidWith, skinned } from './covering'
import { cladding, fabric, FLOORS_IN, HOUSE as COLORS, LEAVES, NEEDLES, OUTSIDE, pick, SLATE, stuff, tint, YARD } from '@/engine/paint/tints'

/** The page's own font, whose name the build makes up. */
const FONT = getComputedStyle(document.body).fontFamily
/** How far each layer rises for one foot of spread. */
const RISE: Record<Layer, number> = { ground: 0, base: 1, main: 2, up: 3, roofs: 4 }

type Crop = { x: number; y: number; size: number }

/** The ground of a yard, painted sharp enough to read up close. */
function painted(grounds: Plan['site']['grounds'], crop: Crop, pave: string) {
  const pixels = matchMedia('(max-width: 760px)').matches ? 2048 : 4096
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = pixels
  const c = canvas.getContext('2d')!
  c.fillStyle = grounds ? pave : YARD.grass
  c.fillRect(0, 0, pixels, pixels)
  const k = pixels / crop.size
  for (const [kind, outline] of grounds ?? []) {
    c.fillStyle = YARD[kind]
    c.beginPath()
    for (const [x, z] of outline) c.lineTo((x - crop.x) * k, (z - crop.y) * k)
    c.fill()
  }
  const map = new T.CanvasTexture(canvas)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 8
  return map
}

/** The same shape in pieces no longer than that, so that it can follow the land. */
function finer(g: T.BufferGeometry, most: number) {
  const p = g.toNonIndexed().getAttribute('position')
  const out: number[] = []
  const cut = (t: Point[]) => {
    const long = t.map((a, i) => Math.hypot(a[0] - t[(i + 1) % 3][0], a[1] - t[(i + 1) % 3][1]))
    const k = long.indexOf(Math.max(...long))
    if (long[k] <= most) return void t.forEach(([x, z]) => out.push(x, z, 0))
    const [a, b, c] = [t[k], t[(k + 1) % 3], t[(k + 2) % 3]]
    const m: Point = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]
    cut([a, m, c])
    cut([m, b, c])
  }
  for (let i = 0; i < p.count; i += 3) cut([0, 1, 2].map((j): Point => [p.getX(i + j), p.getY(i + j)]))
  const n = out.length / 3
  return new T.BufferGeometry().setAttribute('position', new T.Float32BufferAttribute(out, 3)).setAttribute('uv', new T.Float32BufferAttribute(new Float32Array(n * 2), 2)).setIndex(Array.from({ length: n }, (_, i) => i))
}

/** A piece of a drawing cut to a shape and bent to a height. */
function sheet(outline: Point[], height: Height, crop: Crop, hole?: Point[], fine = 0) {
  const shape = new T.Shape(outline.map(([x, z]) => new T.Vector2(x, z)))
  if (hole?.length) shape.holes.push(new T.Path(hole.map(([x, z]) => new T.Vector2(x, z))))
  const g = fine ? finer(new T.ShapeGeometry(shape), fine) : new T.ShapeGeometry(shape)
  const p = g.getAttribute('position') as T.BufferAttribute
  const uv = g.getAttribute('uv') as T.BufferAttribute
  for (let i = 0; i < p.count; i++) {
    const [x, z] = [p.getX(i), p.getY(i)]
    p.setXYZ(i, x, height(x, z), z)
    uv.setXY(i, (x - crop.x) / crop.size, 1 - (z - crop.y) / crop.size)
  }
  const index = g.getIndex()!
  for (let i = 0; i < index.count; i += 3) {
    const [a, b] = [index.getX(i), index.getX(i + 1)]
    index.setX(i, b)
    index.setX(i + 1, a) // seen from above
  }
  g.computeVertexNormals()
  return g
}

/** A wall of upright boards, with nothing around it: it runs on past every opening, and the trim draws the edges. */
function siding(s: Solid, { outline, low, high }: Block, color: T.Color) {
  outline.forEach((a, i) => s.side(a, outline[(i + 1) % outline.length], [low, low], [high, high], color, false))
  s.flat(outline, () => high, color)
  s.flat(outline, () => low, color)
}
/** The wide door of a shed: upright boards, a frame around them, and two braces that cross. */
function barnDoor(s: Solid, width: number, high: number, board: T.Color, frame: T.Color, iron: T.Color) {
  const box = (x: number, y: number, z: number, w: number, h: number, d: number, c: T.Color) => s.prism(rect(x, z - d / 2, w, d), y, y + h, c)
  const [from, to, foot] = [0.04, width - 0.04, 0.03]
  box(from, foot, 0, to - from, high - foot, 0.12, board)
  const n = Math.max(3, Math.round((to - from) / 0.6))
  for (let i = 1; i < n; i++) for (const z of [-0.063, 0.063]) { const x = from + ((to - from) * i) / n; s.line([x, foot, z], [x, high, z]) }
  const wide = 0.36
  for (const side of [-1, 1]) {
    const z = side * 0.09
    for (const [y, h] of [[foot, wide], [high * 0.45, wide], [high - wide, wide]]) box(from + wide, y, z, to - from - wide * 2, h, 0.08, frame)
    for (const x of [from, to - wide]) box(x, foot, z, wide, high - foot, 0.08, frame)
    // the braces lie flat on the boards, from corner to corner, one over the other
    const [x0, x1, y0, y1] = [from + wide, to - wide, foot + wide, high - wide]
    ;[[y0, y1], [y1, y0]].forEach(([a, b], k) => {
      const flat = side * (0.1 + k * 0.012)
      const up = (wide * Math.hypot(x1 - x0, y1 - y0)) / (x1 - x0) / 2
      const way = Math.sign(b - a)
      const over = ((x1 - x0) / (y1 - y0)) * up
      // cut off square where they meet the frame
      const q: Corner[] = [[x0, a, flat], [x0 + over, a, flat], [x1, b - way * up, flat], [x1, b, flat], [x1 - over, b, flat], [x0, a + way * up, flat]]
      for (let i = 1; i < 5; i++) s.triangles([q[0], q[i], q[i + 1]], frame)
      s.line(...q, q[0])
    })
    for (const y of [0.35, high * 0.45 + 0.08, high - 0.55]) box(0, y, side * 0.15, 0.7, 0.16, 0.05, iron)
    box(to - 0.3, high * 0.45 + 0.4, side * 0.17, 0.1, 0.7, 0.1, iron)
  }
}
/** A wall of blocks along the street, with a cap. */
function masonry(s: Solid, outline: Point[], low: number, high: number) {
  const [stone, cap] = [made('ashlar', '#c9b08e', { size: 0.5, wear: 1 }), new T.Color('#e5d6bb')]
  const [cx, cz] = [0, 1].map((k) => outline.reduce((sum, p) => sum + p[k], 0) / outline.length)
  const [p, q, r, t] = outline
  const n = Math.max(1, Math.round(Math.max(Math.hypot(q[0] - p[0], q[1] - p[1]), Math.hypot(r[0] - q[0], r[1] - q[1])) / 8))
  const across = Math.hypot(q[0] - p[0], q[1] - p[1]) > Math.hypot(r[0] - q[0], r[1] - q[1])
  const on = (a: Point, b: Point, k: number): Point => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k]
  // the cap stands out on both sides, whichever way the wall runs
  const [a, b] = across ? [p, q] : [q, r]
  const long = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1
  const [u_, v_] = [-(b[1] - a[1]) / long, (b[0] - a[0]) / long]
  const wider = ([x, z]: Point): Point => { const side = Math.sign((x - cx) * u_ + (z - cz) * v_) * 0.12; return [x + u_ * side, z + v_ * side] }
  for (let i = 0; i < n; i++) {
    const [u, v] = [i / n, (i + 1) / n]
    const own = across ? [on(p, q, u), on(p, q, v), on(t, r, v), on(t, r, u)] : [on(p, t, u), on(q, r, u), on(q, r, v), on(p, t, v)]
    s.prism(own, low, high - 0.25, stone)
    s.prism(own.map(wider), high - 0.25, high, cap)
  }
}

/** Floors of boards, and how wide those are. */
const BOARDS: Record<string, number> = { plank: 1, grayplank: 1, wide: 1.5, board: 1 }
/** What stands where one gets wet. */
const WET = new Set(['tub', 'toilet', 'shower'])
/** Lets the page go on for a moment. */
const breath = () => new Promise((go) => setTimeout(go))
/** Milliseconds of work in between. */
const SLICE = 12
/** Fills a floor with strips a step deep, each in its own tone, but only where `keep` says so. */
function inlay(s: Solid, outline: Point[], y: number, step: number, color: (row: number, run: number) => T.Color, keep: (x: number, z: number) => boolean) {
  const [xs, zs] = [outline.map((p) => p[0]), outline.map((p) => p[1])]
  const [x0, z0, z1] = [Math.min(...xs), Math.min(...zs), Math.max(...zs)]
  const rows = Math.ceil((z1 - z0) / step)
  const tiled = step > 1
  for (let row = 0; row < rows; row++) {
    const [top, foot] = [z0 + row * step, Math.min(z1, z0 + (row + 1) * step)]
    // cut where the outline turns a corner, so that between two cuts it only ever runs straight across
    const cuts = [top, ...new Set(zs.filter((z) => z > top + 0.001 && z < foot - 0.001)), foot].sort((a, b) => a - b)
    for (let c = 1; c < cuts.length; c++) {
      const [a, b] = [cuts[c - 1], cuts[c]]
      const m = (a + b) / 2
      const sides = outline.flatMap(([u, v], i) => {
        const [p, q] = outline[(i + 1) % outline.length]
        const at = (z: number) => u + ((p - u) * (z - v)) / (q - v)
        return v > m === q > m ? [] : [{ a: at(a), m: at(m), b: at(b) }]
      }).sort((p, q) => p.m - q.m)
      for (let k = 0; k + 1 < sides.length; k += 2) {
        const [l, r] = [sides[k], sides[k + 1]]
        const cells = Math.max(1, Math.ceil((r.m - l.m) / 0.25))
        const wide = (r.m - l.m) / cells
        /** The left and right end of a board follow the outline, and every cut in between goes straight across it. */
        const end = (i: number) => (i === 0 ? [l.a, l.b] : i === cells ? [r.a, r.b] : [l.m + i * wide, l.m + i * wide])
        const tile = (i: number) => Math.floor((l.m + (i + 0.5) * wide - x0) / step)
        let from = -1
        for (let i = 0; i <= cells; i++) {
          const x = l.m + (i + 0.5) * wide
          const on = i < cells && keep(x, a + (b - a) * 0.25) && keep(x, a + (b - a) * 0.75)
          if (from >= 0 && (!on || (tiled && tile(from) !== tile(i)))) {
            const [[u, p], [v, q]] = [end(from), end(i)]
            s.triangles([[u, y, a], [p, y, b], [q, y, b], [u, y, a], [q, y, b], [v, y, a]], color(row, tiled ? tile(from) : 0))
            from = -1
          }
          if (on && from < 0) from = i
        }
      }
    }
  }
}
/** Where two different floors meet in a doorway: a strip of metal over the joint. */
function strips(s: Solid, { walls, diag, free = [], finishes }: Plan['floors'][Floor], color: T.Color, level: (x: number, z: number) => number | undefined) {
  const made = (x: number, z: number) => finishes.findLast(([, o]) => inside(o, x, z))?.[0]
  const all: [Point, Point][] = [
    ...walls.flatMap(([x1, z1, x2, z2, gaps]) => gaps.map(([a, b]): [Point, Point] => (z1 === z2 ? [[a, z1], [b, z1]] : [[x1, a], [x2, b]]))),
    ...free.flatMap(([x1, z1, x2, z2, gaps]) => { const l = Math.hypot(x2 - x1, z2 - z1); const on = (k: number): Point => [x1 + ((x2 - x1) * k) / l, z1 + ((z2 - z1) * k) / l]; return gaps.map(([a, b]): [Point, Point] => [on(a), on(b)]) }),
    ...diag.flatMap(([x1, z1, x2, z2, a, b]): [Point, Point][] => { const l = Math.hypot(x2 - x1, z2 - z1); const on = (k: number): Point => [x1 + ((x2 - x1) * k) / l, z1 + ((z2 - z1) * k) / l]; return b > a ? [[on(a), on(b)]] : [] }),
  ]
  for (const [[x1, z1], [x2, z2]] of all) {
    const l = Math.hypot(x2 - x1, z2 - z1)
    const [u, v] = [-(z2 - z1) / l, (x2 - x1) / l]
    const side = (k: number): Point => [(x1 + x2) / 2 + u * k, (z1 + z2) / 2 + v * k]
    const [p, q] = [side(0.7), side(-0.7)]
    const y = level(...p)
    if (!made(...p) || !made(...q) || made(...p) === made(...q) || y === undefined || level(...q) !== y) continue
    const edge = (k: number, h: number): [number, number, number][] => [[x1 + u * k, y + h, z1 + v * k], [x2 + u * k, y + h, z2 + v * k]]
    // low at both edges, so that nobody trips over it
    const lines = [edge(-0.17, 0.014), edge(-0.09, 0.045), edge(0.09, 0.045), edge(0.17, 0.014)]
    for (let i = 1; i < lines.length; i++) { const [[a, b], [c, d]] = [lines[i - 1], lines[i]]; s.triangles([a, c, d, a, d, b], color) }
    for (const i of [0, 3]) s.line(...lines[i])
  }
}

/** How bright each kind of light is, next to one that is enough for a room. */
const POWER: Record<string, number> = { chandelier: 1.5, loops: 1.4, cans: 1.5, tube: 1.6, vanitybar: 0.8, sconce: 0.7, light: 0.75, bowl: 0.9, dome: 0.95 }
export type Model = {
  root: T.Group
  /** The light of its lamps, if it has any. */
  lamplit: Lamplight | null
  spread: (feet: number) => void
  show: (shown: Partial<Record<Layer, boolean>>) => void
  /** From how far it is seen, in feet: its ink gets lighter, like that of the houses around it. */
  seenFrom: (feet: number) => void
  /** Nothing of its rooms, and nobody looks in: for whoever only sees it from outside. */
  shell: (on: boolean) => void
  /** Adds what only someone standing in the house would see: ceilings. */
  within: (on: boolean) => void
  /** Puts the furniture where it belongs. apart: each piece by itself, so that they can be picked and moved. */
  furnish: (items: Item[], apart: boolean) => void
  /** Brings the furniture into a house that has none yet, without anybody noticing the work it is. */
  moveIn: (items: Item[]) => Promise<void>
  /** Cuts the grass for what will stand on it, before that is there. */
  mow: (items: Item[]) => void
  /** Works out where the light of its lamps gets to, a little at a time. Until then its rooms are dark. */
  light: () => Promise<void>
  /** Raises a desk by so many feet, with everything on it. */
  raise: (key: string, feet: number) => void
  /** Moves one piece for as long as it is being dragged. */
  move: (item: Item) => void
  /** The piece of furniture under a ray, through walls. */
  pickItem: (ray: T.Raycaster) => { key: string; at: T.Vector3 } | null
  /** Draws a frame around a piece. */
  mark: (item: Item | null, wrong?: boolean) => void
  devices: (states: States) => void
  /** Moves the doors on; says whether any of them still has some way to go. */
  tick: (seconds: number) => boolean
  /** The device or door under a ray, if nothing hides it. near: how far beside a small one it may point, in radians. */
  pick: (ray: T.Raycaster, near?: number) => string | null
  dispose: () => void
}

/** For a home whose rooms nobody told us about: its windows stay blank from however close, and none of its doors is there for a hand. */
export function seal(model: Model) {
  model.shell(true)
  Object.assign(model, { shell: () => {}, within: () => {}, pick: () => null })
}
/**
 * Only the home has a yard that is painted, and devices that light up. plain: without what nobody sees from outside, for afar.ts, which takes
 * what is there and lets go of the rest.
 */
export async function buildModel(whole_: House, theme: Theme, marked: Partial<Record<Floor, boolean>>, plain = false): Promise<Model> {
  // somebody's own model may stand around it: then that is its outside, with all that goes with a roof
  const { house, outer: hull } = await dressed(whole_)
  const { plan, THINGS, DEVICES, DOORS, DOORWAYS, FLIGHTS, FLOOR_PLANS, HOUSE, LEVEL, PIT, ROOFS, SITE, TREADS, WELLS, zone, ZONES } = house
  const { BLOCKS, GABLES } = underRoofs(house)
  const home = whole_ === HOME
  const palette = WORLD[theme]
  const [paper, ink, leaf, soil, red] = [palette.paper, palette.ink, palette.leaf, palette.soil, palette.red].map((c) => new T.Color(c))
  const tone = (k: number) => mix(paper, ink, k)
  const own = HOUSE.colors
  const stucco = tint(theme, own?.wall ?? COLORS.stucco, 0.3)
  /** The same wall from outside: what it is of goes by its color. */
  const facade = cladding(own?.wall ?? COLORS.stucco)
  /** A wall in a room, which somebody has painted by hand. */
  const rolled = new Map<T.Color, T.Color>()
  const indoor = (c: T.Color) => rolled.get(c) ?? (rolled.set(c, made('plaster', c)), rolled.get(c)!)
  const covers = coversOf(HOUSE)
  const [stair, trim] = [tint(theme, home ? '#a2978a' : '#dcc6a4', 0.27), tint(theme, own?.trim ?? COLORS.trim, 0.42)]
  /** What one stands on is darker than the walls, and what is overhead lighter. */
  const ground = new T.Color('#b9a88e')
  const yard = { x: DRAWING.x, y: DRAWING.y, size: DRAWING.width }
  // the floors, and whatever adjoins them, with a little room to spare
  const [xs, ys] = [0, 1].map((k) => [...ZONES.map((q) => q.outline), ...HOUSE.outside.map(([o]) => o)].flat().map((p) => p[k]))
  const around = { x: Math.min(...xs) - 3, y: Math.min(...ys) - 3, size: Math.max(Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys)) + 6 }
  const cropOf = (k: Layer) => (k === 'ground' ? yard : around)
  /** Only the yard is painted, and only where a sheet of it is laid: it is four thousand dots wide. */
  let paintedYard: T.CanvasTexture | null = null

  const faces = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide })
  /** Out in the weather, where snow stays. */
  const open_ = detailed(snowy(faces.clone(), 1), 'wall')
  const lines = pen(0.8)
  const softLines = pen(0.42)
  const fineLines = finePen(0.6)
  let shut = false
  const glass = new T.MeshBasicMaterial({ color: palette.glass, transparent: true, opacity: 0.16, side: T.DoubleSide, depthWrite: false })
  /** The same for whoever only sees the house from outside: nothing shows through it, and at night it is as dark as the walls. */
  const blank = new T.MeshLambertMaterial({ color: palette.glass, side: T.DoubleSide })
  const windows: T.Mesh[] = []
  const art = LAYERS.map((k) => new T.MeshLambertMaterial({ side: T.DoubleSide, transparent: k !== 'ground', alphaTest: 0.02, polygonOffset: true, polygonOffsetFactor: 0, polygonOffsetUnits: 1 }))
  onLand(snowy(art[LAYERS.indexOf('ground')], 1), { lies: true })

  const layers = Object.fromEntries(LAYERS.map((k) => [k, new T.Group()])) as Record<Layer, T.Group>
  const solids = Object.fromEntries(LAYERS.map((k) => [k, new Solid()])) as Record<Layer, Solid>
  const panes: Record<Layer, T.BufferGeometry[]> = { ground: [], base: [], main: [], up: [], roofs: [] }
  const sheets = new Map<string, T.BufferGeometry[]>() // by the layer they move with and the drawing they show
  const lay = (layer: Layer, drawing: Layer, outline: Point[], height: Height, hole?: Point[]) => {
    if (!home) return
    const key = `${layer} ${drawing}`
    sheets.set(key, [...(sheets.get(key) ?? []), sheet(outline, height, cropOf(drawing), hole, layer === 'ground' ? 6 : 0)])
  }
  const above = (y: number): Height => () => y + 0.02

  // ---------- the shell: everything that is built, welded into one piece ----------
  const lumps: Lump<T.Color>[] = []
  /** Something with an upright side on any footprint, between two heights. rank: whose paint shows where two end in one plane. */
  const mass = (layer: Layer, outline: Point[], low: Height, high: Height, top: T.Color, side: T.Color | ((i: number) => T.Color) = top, rank = 0, under = top) => {
    const ring = (q: Point[], h: Height) => q.map(([x, z]): Spot => [x, h(x, z), z])
    const add = (q: Point[], first: (i: number) => number) => {
      const l = lump(ring(q, low), ring(q, high), (w) => (w === 'from' ? under : w === 'to' ? top : typeof side === 'function' ? side(first(w)) : side), layer, rank)
      if (l) lumps.push(rank > 2 ? { ...l, fine: rank > 3 ? 2 : 1 } : l)
    }
    const turn = outline.map((p, i) => {
      const [q, r] = [outline[(i + 1) % outline.length], outline[(i + 2) % outline.length]]
      return Math.sign(Math.round(((q[0] - p[0]) * (r[1] - q[1]) - (q[1] - p[1]) * (r[0] - q[0])) * 1e4))
    })
    if (!(turn.includes(1) && turn.includes(-1))) return add(outline, (i) => i)
    for (const c of T.ShapeUtils.triangulateShape(outline.map(([x, z]) => new T.Vector2(x, z)), [])) add(c.map((i) => outline[i]), (i) => c[i])
  }
  const flat = (y: number): Height => () => y
  /** The paint on a wall as seen from a spot beside it, and what runs along its foot; nothing outdoors. */
  const paints = (HOUSE.paint ?? []).map(([floor, outline, color, foot]) => {
    const [x, z] = [0, 1].map((k) => (Math.min(...outline.map((p) => p[k])) + Math.max(...outline.map((p) => p[k]))) / 2)
    return { floor, outline, y: zone(floor, x, z)?.y, color: new T.Color(color), foot: foot ? new T.Color(foot) : null }
  })
  const indoorsAt = (layer: Layer, x: number, z: number, y = Infinity) => {
    let own = layer === 'roofs' || layer === 'ground' ? undefined : zone(layer, x, z)
    // the foot of a wall upstairs may stand in the room below
    if (own && own.y > y + 0.1) {
      const lower = [zone('main', x, z), zone('base', x, z)].find((q) => q && q.y < y + 0.1)
      if (lower) own = lower
    }
    // a wall upstairs may look down into a room that is open to the roof
    const below = own || layer === 'base' ? undefined : [zone('up', x, z), zone('main', x, z)].find((q) => q && !inside(q.under, x, z))
    const room = own ?? below
    if (!room) return null
    const here = paints.filter((p) => p.floor === room.layer && inside(p.outline, x, z))
    const paint = here.find((p) => p.y === room.y) ?? here[0]
    return { room, own: !!own, color: paint?.color ?? stucco, foot: paint ? paint.foot : room.y > 0.5 || room.layer === 'base' ? trim : null }
  }

  /** What somebody put on one side of a wall: m in the middle of it, out the way that side looks. room: what it looks into, if it isn't outdoors. */
  const laidOn = new Map<string, T.Color>()
  const skinOn = (layer: Layer | null, m: Point, out: Point, room: { color: T.Color } | null) => {
    const s = HOUSE.skins && skinAt(HOUSE.skins, layer, m, out)
    if (!s) return null
    const usual = room ? `#${room.color.getHexString()}` : (own?.wall ?? COLORS.stucco)
    const key = `${s[3]} ${s[4]} ${usual} ${!!room}`
    return laidOn.get(key) ?? (laidOn.set(key, skinned(s, usual, !!room)), laidOn.get(key)!)
  }

  // ---------- floors and stairs ----------
  const ceilings = new Solid()
  for (const { layer, outline, y, ceiling, under } of ZONES) {
    mass(layer, outline, flat(y - (layer === 'base' || y < 1 ? SLAB : 1)), flat(y), ground, stucco, 0, new T.Color('#fffaf2'))
    lay(layer, layer, outline, above(y))
    ceilings.flat(under, () => ceiling - 0.06, new T.Color('#fffaf2'))
    // over a stairwell the ceiling of the floor above goes on, or one would look up into the roof
    if (layer !== 'up' && !under.length) {
      const around = outline.map((a, i): Point => { const b = outline[(i + 1) % outline.length]; const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; const m: Point = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; const n: Point = [((b[1] - a[1]) / l) * 0.6, (-(b[0] - a[0]) / l) * 0.6]; return inside(outline, m[0] + n[0], m[1] + n[1]) ? [m[0] - n[0], m[1] - n[1]] : [m[0] + n[0], m[1] + n[1]] })
      const next = around.flatMap(([x, z]) => zone(layer === 'base' ? 'main' : 'up', x, z) ?? [])
      if (next.length >= around.length / 2 && next.every((o) => o.under.length)) ceilings.flat(outline, () => Math.min(...next.map((o) => o.ceiling)) - 0.06, new T.Color('#fffaf2'))
    }
  }
  // the underside of the stairs over other stairs, closed off to the ceiling beside it
  for (const { outline, height } of WELLS) {
    const s = solids.main
    mass('main', outline, height, (x, z) => height(x, z) + 0.03, paper, paper, 1) // thin, so that nothing built over it cuts into it
    const edge = zone('base', ...outline[0])?.ceiling ?? 0
    // and never up through the steps that lie over it
    const over = ([x, z]: Point) => Math.max(height(x, z), Math.min(edge, ...FLIGHTS.filter((f) => f.layer === 'main' && x > Math.min(f.from, f.to) - 0.3 && x < Math.max(f.from, f.to) + 0.3 && inside(rect(Math.min(...f.area.map((p) => p[0])) - 0.3, Math.min(...f.area.map((p) => p[1])) - 0.3, Math.abs(f.to - f.from) + 0.6, Math.max(...f.area.map((p) => p[1])) - Math.min(...f.area.map((p) => p[1])) + 0.6), x, z)).map((f) => f.height(x, z) - 0.5)))
    // piece by piece, for one side can run past two rooms
    const edges = outline.flatMap((a, i) => {
      const b = outline[(i + 1) % outline.length]
      const n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.25)
      const at = (k: number): Point => [a[0] + ((b[0] - a[0]) * k) / n, a[1] + ((b[1] - a[1]) * k) / n]
      return Array.from({ length: n }, (_, k): [Point, Point] => [at(k), at(k + 1)])
    })
    const [ox, oz] = [0, 1].map((k) => [Math.min(...outline.map((p) => p[k])), Math.max(...outline.map((p) => p[k]))])
    edges.forEach(([a, b]) => {
      // open where one walks in from the room beside it
      const [mx, mz] = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]
      const beside = zone('main', mx + (mx < ox[0] + 0.01 ? -0.5 : mx > ox[1] - 0.01 ? 0.5 : 0), mz + (mz < oz[0] + 0.01 ? -0.5 : mz > oz[1] - 0.01 ? 0.5 : 0))
      if (Math.max(Math.abs(height(...a) - edge), Math.abs(height(...b) - edge)) > 0.05 && !(beside && beside.y < height(mx, mz) - 3)) s.side(a, b, height(...a) < edge ? [over(a), over(b)] : [edge, edge], [height(...a), height(...b)], stucco, false)
    })
  }
  for (const t of TREADS) {
    mass(t.layer, t.outline, flat(t.low), flat(t.high), stair, stair, 1)
    lay(t.layer, t.art, t.outline, above(t.high))
  }

  for (const [layer, a, b, low, high] of HOUSE.skirts ?? []) {
    const long = Math.hypot(b[0] - a[0], b[1] - a[1])
    const [ux, uz] = [(b[0] - a[0]) / long, (b[1] - a[1]) / long]
    const at = (h: [number, number]): Height => (x, z) => h[0] + ((h[1] - h[0]) * ((x - a[0]) * ux + (z - a[1]) * uz)) / long
    const off = (p: Point, v: number): Point => [p[0] + uz * v, p[1] - ux * v]
    mass(layer, [off(a, -0.03), off(b, -0.03), off(b, 0.075), off(a, 0.075)], at(low), at(high), tint(theme, COLORS.walnut), tint(theme, COLORS.walnut), 3)
  }

  // a flight that hangs over a room is plastered under its steps, along their slope
  for (const f of FLIGHTS) if (f.layer === 'up') {
    const rise = Math.abs(f.b - f.a) / f.steps
    mass('up', f.area, (x, z) => f.height(x, z) - rise - 0.35, (x, z) => f.height(x, z) - rise, stucco, stucco, 1)
  }

  // ---------- walls, furniture, fences ----------
  const tones = new Map<string, T.Color>([['trim', trim], ['door', made('wood', own?.door ?? COLORS.door)]])
  const toned = (what: string) => tones.get(what) ?? (tones.set(what, laidWith(what)), tones.get(what)!)
  const walls = BLOCKS.filter((b) => b.kind === 'wall')
  const walnut = made('wood', COLORS.walnut)
  const concrete = made('concrete', '#b7b2a8', { wear: 1 })
  const wainscot = made('brick', COLORS.wainscot, { wear: 1 })
  /** Brick along the foot of a wall, over a footing of concrete, under a slanted course. */
  function brick(layer: Layer, a: Point, b: Point, low: number, top: number, course: number, footing: number, color?: string) {
    const high = Math.min(top, course)
    if (low < footing && high > low) strip(layer, a, b, 0, Math.hypot(b[0] - a[0], b[1] - a[1]), 0.12, low, Math.min(high, footing), concrete, 2)
    low = Math.max(low, footing)
    const long = Math.hypot(b[0] - a[0], b[1] - a[1])
    if (long < 0.2 || high - low < 0.5) return
    strip(layer, a, b, 0, long, 0.18, low, high, color ? made('brick', color, { wear: 1 }) : wainscot, 2)
    if (top > course) strip(layer, a, b, 0, long, 0.24, high, high + 0.3, tint(theme, COLORS.surround), 2)
  }
  /** A bar along a side of something: from and to in feet along it, how far it stands out, and between which heights. */
  const strip = (layer: Layer, a: Point, b: Point, from: number, to: number, out: number, low: number, high: number, color: T.Color, rank = 3) => {
    const long = Math.hypot(b[0] - a[0], b[1] - a[1])
    const [ux, uz] = [(b[0] - a[0]) / long, (b[1] - a[1]) / long]
    const at = (u: number, v: number): Point => [a[0] + ux * u + uz * v, a[1] + uz * u - ux * v]
    mass(layer, [at(from, -0.03), at(to, -0.03), at(to, out), at(from, out)], flat(low), flat(high), color, color, rank)
  }
  const beside = (a: Point, b: Point, k: number, far: number): Point => {
    const long = Math.hypot(b[0] - a[0], b[1] - a[1])
    return [a[0] + (b[0] - a[0]) * k + ((b[1] - a[1]) / long) * far, a[1] + (b[1] - a[1]) * k - ((b[0] - a[0]) / long) * far]
  }
  /**
   * Right behind the face of a wall, and a little higher and lower than it goes: where two pieces meet, their corners are a hair apart, and
   * one would see through that. in_: which way is into the wall, 1 for the left of someone who looks from a to b.
   */
  function back(s: Solid, a: Point, b: Point, a0: number, b0: number, a1: number, b1: number, in_: number, color: T.Color) {
    const long = Math.hypot(b[0] - a[0], b[1] - a[1])
    if (long < 0.05) return
    const [x, z, more] = [(b[0] - a[0]) / long, (b[1] - a[1]) / long, 0.02]
    const at = (k: number): Point => [a[0] + x * k + z * in_ * 0.0008, a[1] + z * k - x * in_ * 0.0008]
    s.side(at(0), at(long), [a0 - more, b0 - more], [a1 + (a1 > a0 ? more : 0), b1 + (b1 > b0 ? more : 0)], color, false)
  }
  /** A piece of wall, painted on either side like the room there, with a board along its foot. */
  function wall(b: Block): void {
    const [p, q, r, t] = b.outline
    const long = Math.hypot(q[0] - p[0], q[1] - p[1])
    const n = Math.max(1, Math.round(long / 0.25))
    const sides = sidesOf(b.outline)
    // cut where a floor upstairs meets it, for the room below has paint of its own
    if (b.layer === 'up') for (const [a, c] of sides) for (const k of [0.1, 0.5, 0.9]) {
      const y = zone('up', ...beside(a, c, k, 0.2))?.y
      if (y !== undefined && y > b.low + 0.3 && y < b.high - 0.3) return void (wall({ ...b, high: y }), wall({ ...b, low: y }))
    }
    const middle = (b.low + b.high) / 2
    const swapped = sides[0][0] !== p
    const between = (a: Point, c: Point, k: number): Point => [a[0] + (c[0] - a[0]) * k, a[1] + (c[1] - a[1]) * k]
    const seen = (k: number) => sides.map(([a, c], i) => indoorsAt(b.layer, ...beside(a, c, (swapped ? i === 0 : i === 1) ? 1 - k : k, 0.2), b.layer === 'up' ? middle : Infinity))
    const name = (s: ReturnType<typeof seen>, k: number) => s.map((v) => (v ? `${v.color.getHex()} ${v.foot?.getHex()} ${v.room.y} ${v.own}` : '')).join() + (HOUSE.skins ? skins(k, s).map((c) => (c ? [...laidOn.values()].indexOf(c) : '')).join() : '')
    // what somebody put on it goes before what is there by itself. The first of the two sides looks away from t, and the other one from p
    const wide = Math.hypot(t[0] - p[0], t[1] - p[1]) || 1
    const out: Point = [(p[0] - t[0]) / wide, (p[1] - t[1]) / wide]
    const middleAt = (k: number): Point => { const [u, v] = [between(p, q, k), between(t, r, k)]; return [(u[0] + v[0]) / 2, (u[1] + v[1]) / 2] }
    const skins = (k: number, s: ReturnType<typeof seen>) => [skinOn(b.layer, middleAt(k), out, s[0]), skinOn(b.layer, middleAt(k), [-out[0], -out[1]], s[1])]
    /** The end of a wall at a corner is a part of the face of the one it meets there. */
    const ending = (k: 0 | 1) => (HOUSE.skins ? skinOn(b.layer, middleAt(k ? 1 - wide / 2 / long : wide / 2 / long), [((q[0] - p[0]) / long) * (k ? 1 : -1), ((q[1] - p[1]) / long) * (k ? 1 : -1)], null) : null)
    let start = 0
    let now = seen(0.5 / n)
    for (let i = 1; i <= n; i++) {
      const next = i < n ? seen((i + 0.5) / n) : now
      if (i < n && name(next, (i + 0.5) / n) === name(now, (start + 0.5) / n)) continue
      // between two rooms
      if (plain && now[0] && now[1]) { start = i; now = next; continue }
      const [k0, k1] = [start / n, i / n]
      const [a, c, d, e] = [between(p, q, k0), between(p, q, k1), between(t, r, k1), between(t, r, k0)]
      const over = skins((k0 + k1) / 2, now)
      const [one, two] = now.map((v, m) => over[m] ?? (v ? indoor(v.color) : facade))
      const rest = now.find((v) => v)?.color ?? facade
      const [head, tail] = [k0 === 0 ? ending(0) : null, k1 === 1 ? ending(1) : null]
      mass(b.layer, [a, c, d, e], flat(b.low), flat(b.high), rest, (m) => (m === 0 ? one : m === 2 ? two : m === 1 ? (tail ?? rest) : (head ?? rest)), 2)
      const left = (c[0] - a[0]) * (e[1] - a[1]) - (c[1] - a[1]) * (e[0] - a[0]) > 0 ? 1 : -1
      back(solids[b.layer], a, c, b.low, b.low, b.high, b.high, -left, one)
      back(solids[b.layer], e, d, b.low, b.low, b.high, b.high, left, two)
      sidesOf([a, c, d, e]).forEach(([u, v], m) => {
        const room = now[m]
        const wide = Math.hypot(v[0] - u[0], v[1] - u[1])
        if (room?.own && room.foot && b.low < room.room.y + 0.05 && b.high > room.room.y + 0.6) strip(b.layer, u, v, 0, wide, 0.07, room.room.y - 0.05, room.room.y + 0.42, room.foot)
      })
      if (b.layer === 'main' || b.layer === 'base') sidesOf([a, c, d, e]).forEach(([u, v], m) => {
        if (now[m]) return
        const wide = Math.hypot(v[0] - u[0], v[1] - u[1])
        const on = (k: number): Point => [u[0] + ((v[0] - u[0]) * k) / wide, u[1] + ((v[1] - u[1]) * k) / wide]
        for (const { from, to, facing } of facedAlong(HOUSE.facings, b.layer, u, v)) {
          if (facing) brick(b.layer, on(from), on(to), Math.max(0, b.low), b.high, facing[3], facing[4], facing[5])
          // and one's own house has the footing alone around the rest of it
          else if (home && b.low < 0.5 && b.high > 1.4) strip(b.layer, on(from), on(to), 0, to - from, 0.09, 0, 1.3, concrete, 2)
        }
      })
      start = i
      now = next
    }
  }
  // indoors, the walls that end below an open roof are not cut through but finished on top
  for (const w of walls) {
    const [x, z] = [(w.outline[0][0] + w.outline[2][0]) / 2, (w.outline[0][1] + w.outline[2][1]) / 2]
    if (w.layer === 'main' && !ZONES.some((q) => q.layer === 'main' && inside(q.under, x, z))) ceilings.flat(w.outline, () => w.high + 0.02, stucco)
  }
  // the garage openings may have their upper corners cut off
  const clipped = HOUSE.clipped ?? 0
  if (clipped) for (const { span } of DEVICES) {
    if (!span) continue
    const [x0, z0, x1, z1, high] = span
    const top = LEVEL.garage + high
    const [wide, mid] = [Math.hypot(x1 - x0, z1 - z0), [(x0 + x1) / 2, (z0 + z1) / 2]]
    if (wide < clipped * 2) continue
    // along it so that the outside is at the right
    const way = indoorsAt('main', mid[0] - ((z1 - z0) / wide) * 1.2, mid[1] + ((x1 - x0) / wide) * 1.2) ? -1 : 1
    const [ux, uz] = [((x1 - x0) / wide) * way, ((z1 - z0) / wide) * way]
    const spot = (u: number, y: number, out: number): Spot => [mid[0] + ux * u - uz * out, y, mid[1] + uz * u + ux * out]
    for (const m of [1, -1]) {
      const x = (-m * wide) / 2
      const ring = (out: number): Spot[] => [spot(x, top, out), spot(x + m * clipped, top, out), spot(x, top - clipped, out)]
      const l = lump(ring(-0.05), ring(0.25), () => stucco, 'main', 2)
      if (l) lumps.push(l)
      const band = (out: number): Spot[] => [spot(x, top - clipped, out), spot(x + m * clipped, top, out), spot(x + m * (clipped - 0.17), top + 0.42, out), spot(x - m * 0.42, top - clipped + 0.17, out)]
      const edge = lump(band(0.22), band(0.34), () => tint(theme, COLORS.surround), 'main', 3)
      if (edge) lumps.push({ ...edge, fine: 1 })
    }
  }
  // a frame of boards around every doorway and window, on both sides of the wall
  for (const d of [...DOORWAYS, ...BLOCKS.filter((b) => b.kind === 'glass' && !b.pane && !b.hidden && b.layer !== 'ground')]) {
    for (const [a, b] of sidesOf(d.outline)) {
      const wide = Math.hypot(b[0] - a[0], b[1] - a[1])
      if (wide < 1) continue
      // the pane is thinner than the wall it sits in
      const thick = d.kind === 'glass' ? Math.hypot(d.outline[3][0] - d.outline[0][0], d.outline[3][1] - d.outline[0][1]) : 0
      const [e, f] = thick ? [beside(a, b, 0, thick / 2), beside(a, b, 1, thick / 2)] : [a, b]
      const room = indoorsAt(d.layer, ...beside(e, f, 0.5, 0.2))
      const framed = room ? undefined : framedAt(HOUSE.framed, d.layer, e, f)
      const [board, out, shade] = framed ? [0.42, 0.09, tint(theme, framed[3] ?? COLORS.surround)] : [room ? 0.24 : 0.32, 0.07, trim]
      const low = room?.own ? Math.max(d.low, room.room.y) : d.low
      if (d.high - low < 0.5) continue
      // around a garage door it follows the corners that are cut off
      const less = clipped && !room && DEVICES.some((o) => o.span && inside(d.outline, (o.span[0] + o.span[2]) / 2, (o.span[1] + o.span[3]) / 2)) ? clipped - 0.17 : 0
      strip(d.layer, e, f, -board, 0, out, low, less ? d.high - less : d.high + board, shade)
      strip(d.layer, e, f, wide, wide + board, out, low, less ? d.high - less : d.high + board, shade)
      strip(d.layer, e, f, less, wide - less, out, d.high, d.high + board, shade)
      if (d.kind === 'glass') strip(d.layer, e, f, -board, wide + board, out + 0.05, d.low - board * 0.8, d.low, shade)
    }
  }
  const color: Record<string, T.Color> = { hedge: leaf, counter: tint(theme, COLORS.cabinet, 0.4), ledge: tone(0.2), bed: soil, furniture: tone(0.07), slab: made('concrete', '#cdc3b0'), step: made('concrete', '#d5cbb8'), post: made('wood', '#a5774f'), soffit: trim, column: trim, spout: trim, chimney: home ? facade : made('brick', COLORS.brick, { wear: 1 }), siding: made('planks', HOUSE.colors?.style ? HOUSE.colors.wall : '#eae5d9', { size: 1.5 }), batten: new T.Color(HOUSE.colors?.style ? HOUSE.colors.trim : '#b9a88e'), box: tone(0.12), fence: tint(theme, COLORS.fence) }
  function window_({ layer, outline: [a, b, c, d], low, high, pane: bare }: Block) {
    const [p, q] = [[(a[0] + d[0]) / 2, (a[1] + d[1]) / 2], [(b[0] + c[0]) / 2, (b[1] + c[1]) / 2]] as [Point, Point]
    const at = (k: number): Point => [p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k]
    const width = Math.hypot(q[0] - p[0], q[1] - p[1])
    const frame = bare ? 0.05 : 0.2
    const edge = frame / width
    const bar = (k0: number, k1: number, y0: number, y1: number) => {
      const [u, v] = [at(k0), at(k1)]
      const [nx, nz] = [((q[1] - p[1]) / width) * frame * 0.9, (-(q[0] - p[0]) / width) * frame * 0.9]
      mass(layer, [[u[0] + nx, u[1] + nz], [v[0] + nx, v[1] + nz], [v[0] - nx, v[1] - nz], [u[0] - nx, u[1] - nz]], flat(y0), flat(y1), trim, trim, 4)
    }
    bar(0, 1, low, low + frame)
    bar(0, 1, high - frame, high)
    for (const k of width > 3 && !bare ? [0, 0.5 - edge / 2, 1 - edge] : [0, 1 - edge]) bar(k, k + edge, low + frame, high - frame)
    const pane = new T.PlaneGeometry(width, high - low)
    pane.rotateY(-Math.atan2(q[1] - p[1], q[0] - p[0])).translate((p[0] + q[0]) / 2, (low + high) / 2, (p[1] + q[1]) / 2)
    return pane
  }
  /** A deck on posts: boards over joists, and under them bare soil with a strip of the concrete that goes on beside it. */
  /** A lid in the ground over valves or cables, with ribs to walk on and a slot to lift it by. */
  function lid(s: Solid, { outline, low, high }: Block) {
    const [xs, zs] = [0, 1].map((k) => outline.map((p) => p[k]))
    const [x0, x1, z0, z1] = [Math.min(...xs), Math.max(...xs), Math.min(...zs), Math.max(...zs)]
    const y = high + 0.012
    s.prism(outline, low, high - 0.05, new T.Color('#2f6b45'))
    s.prism(rect(x0 + 0.07, z0 + 0.07, x1 - x0 - 0.14, z1 - z0 - 0.14), high - 0.05, high, new T.Color('#4f9a63'))
    const n = Math.round((z1 - z0) / 0.3)
    for (let i = 1; i < n; i++) if (i !== n - 1) s.line([x0 + 0.25, y, z0 + ((z1 - z0) * i) / n], [x1 - 0.25, y, z0 + ((z1 - z0) * i) / n])
    s.prism(rect((x0 + x1) / 2 - 0.16, z1 - 0.32, 0.32, 0.11), high, y, new T.Color('#231c30'))
  }
  /** What hangs in a window or hums beside the house: the big air conditioner with its fan on top, the small one, and the cats' own box with a view, all of clear panels. */
  function cooler(s: Solid, { outline, low, high, kind }: Block) {
    const [xs, zs] = [0, 1].map((k) => outline.map((p) => p[k]))
    const [x0, x1, z0, z1] = [Math.min(...xs), Math.max(...xs), Math.min(...zs), Math.max(...zs)]
    const paint = (c: string) => new T.Color(c)
    const ring = (x: number, z: number, r: number): Point[] => Array.from({ length: 16 }, (_, i) => [x + Math.cos((i * Math.PI) / 8) * r, z + Math.sin((i * Math.PI) / 8) * r])
    if (kind === 'catbox') {
      // white all over: a floor, a lid, four posts, and clear panels between them with a rail halfway
      const white = trim
      s.prism(outline, low, low + 0.14, white)
      s.prism(outline, high - 0.12, high, white)
      for (const [x, z] of [[x0, z0], [x0, z1 - 0.12], [x1 - 0.12, z0], [x1 - 0.12, z1 - 0.12]]) s.prism(rect(x, z, 0.12, 0.12), low + 0.14, high - 0.12, white)
      s.prism(rect(x0 + 0.02, z0 + 0.12, 0.06, z1 - z0 - 0.24), (low + high) / 2 - 0.04, (low + high) / 2 + 0.04, white)
      s.prism(rect(x0 + 0.25, z0 + 0.35, 0.95, z1 - z0 - 0.7), low + 0.14, low + 0.3, paint('#c98f8a'))
      return
    }
    const big = kind === 'condenser'
    const [shell, dark, slat] = [paint(big ? '#c9c3b4' : '#e4e0d4'), paint('#4d5158'), paint(big ? '#aaa596' : '#c3beb0')]
    const foot = big ? low + 0.2 : low
    if (big) s.prism(rect(x0 - 0.2, z0 - 0.2, x1 - x0 + 0.4, z1 - z0 + 0.4), low, foot, paint('#b9b4ab'))
    // the coil, dark, behind slats that go all the way around, between corners and a lid of sheet metal
    s.prism(rect(x0 + 0.09, z0 + 0.09, x1 - x0 - 0.18, z1 - z0 - 0.18), foot, high - 0.1, dark, dark, false)
    s.prism(outline, foot, foot + 0.14, shell)
    s.prism(outline, high - (big ? 0.24 : 0.2), high, shell)
    for (const [x, z] of [[x0, z0], [x0, z1 - 0.16], [x1 - 0.16, z0], [x1 - 0.16, z1 - 0.16]]) s.prism(rect(x, z, 0.16, 0.16), foot + 0.14, high - 0.2, shell)
    for (let y = foot + 0.24; y < high - 0.32; y += 0.17) s.prism(rect(x0 + 0.03, z0 + 0.03, x1 - x0 - 0.06, z1 - z0 - 0.06), y, y + 0.08, slat, slat, false)
    if (!big) return
    const [x, z, r] = [(x0 + x1) / 2, (z0 + z1) / 2, (x1 - x0) / 2 - 0.2]
    s.prism(ring(x, z, r), high, high + 0.05, dark)
    for (let k = 0; k < 4; k++) s.prism([[0.15, -0.12], [r - 0.12, -0.24], [r - 0.12, 0.2], [0.15, 0.08]].map((p) => turned(x, z, k * 90 + 20, p as Point)), high + 0.05, high + 0.07, paint('#7d828a'), undefined, false)
    s.prism(ring(x, z, 0.24), high + 0.05, high + 0.16, paint('#8b9099'))
    for (const k of [0.4, 0.62, 0.84, 1]) s.line(...[...ring(x, z, r * k), ring(x, z, r * k)[0]].map(([u, v]) => [u, high + 0.17, v] as Corner))
    for (let k = 0; k < 8; k++) { const [c, n] = [Math.cos((k * Math.PI) / 4), Math.sin((k * Math.PI) / 4)]; s.line([x + c * 0.24, high + 0.17, z + n * 0.24], [x + c * r, high + 0.17, z + n * r]) }
    // the pipe and the cable to the wall
    s.prism(rect(x1, z1 - 0.7, 1.1, 0.14), foot + 0.35, foot + 0.49, paint('#2b2c31'))
  }
  /** The trash can of the plan, as large as there is room for it. */
  function trashcan(s: Solid, { outline, low }: Block) {
    const [xs, zs] = [0, 1].map((k) => outline.map((p) => p[k]))
    const [x0, x1, z0, z1] = [Math.min(...xs), Math.max(...xs), Math.min(...zs), Math.max(...zs)]
    ashcan(s, [(x0 + x1) / 2, low, (z0 + z1) / 2], Math.min(AT_HOME, Math.min(x1 - x0, z1 - z0) / 3.7))
  }
  function raised(s: Solid, { outline, high }: Block) {
    const [xs, zs] = [0, 1].map((k) => outline.map((p) => p[k]))
    const [x0, x1, z0, z1] = [Math.min(...xs), Math.max(...xs), Math.min(...zs), Math.max(...zs)]
    const [plank, beam] = [['#a9744a', '#9d6a42', '#b27d52'].map((c) => made('wood', c, { wear: 1 })), made('wood', '#7d5636', { wear: 1 })]
    const n = Math.round((z1 - z0) / 0.47)
    for (let i = 0; i < n; i++) s.prism(rect(x0 - 0.08, z0 + ((z1 - z0) * i) / n + 0.015, x1 - x0 + 0.16, (z1 - z0) / n - 0.03), high - 0.1, high, plank[(i * 7) % 3])
    for (const [x, z, w, d] of [[x0, z0, x1 - x0, 0.14], [x0, z1 - 0.14, x1 - x0, 0.14], [x0, z0, 0.14, z1 - z0], [x1 - 0.14, z0, 0.14, z1 - z0]]) s.prism(rect(x, z, w, d), high - 0.8, high - 0.1, beam)
    for (let x = x0 + 1.33; x < x1 - 0.5; x += 1.33) s.prism(rect(x - 0.06, z0 + 0.14, 0.12, z1 - z0 - 0.28), high - 0.75, high - 0.1, beam)
    for (const z of [z0 + 0.1, (z0 + z1) / 2]) {
      s.prism(rect(x0 + 0.14, z, x1 - x0 - 0.28, 0.25), high - 1.35, high - 0.75, beam)
      const posts = Math.max(2, Math.round((x1 - x0) / 5.5) + 1)
      for (let i = 0; i < posts; i++) {
        const x = x0 + 0.3 + ((x1 - x0 - 0.6) * i) / (posts - 1)
        s.prism(rect(x - 0.19, z - 0.06, 0.38, 0.38), 0.3, high - 1.35, beam)
        s.prism(rect(x - 0.4, z - 0.27, 0.8, 0.8), -0.4, 0.3, new T.Color('#b9b4a8'))
      }
    }
    const pad = z0 + (z1 - z0) / 4
    s.flat(rect(x0, z0, x1 - x0, pad - z0), () => 0.07, new T.Color('#c4c0b7'))
    s.flat(rect(x0, pad, x1 - x0, z1 - pad), () => 0.06, soil)
  }
  /** Wooden steps up to a deck: two boards to a tread and one behind it, between beams that follow the slope. */
  function boarded(area: Point[], up: 'N' | 'S' | 'E', count: number, from: number, to: number) {
    const s = solids.main
    const [[x0, z0], , [x1, z1]] = area
    // k: from the foot of the steps to their top; m: from one side to the other
    const at = (k: number, m: number): Point => (up === 'E' ? [x0 + (x1 - x0) * k, z0 + (z1 - z0) * m] : [x0 + (x1 - x0) * m, up === 'N' ? z1 - (z1 - z0) * k : z0 + (z1 - z0) * k])
    const [long, wide] = up === 'E' ? [x1 - x0, z1 - z0] : [z1 - z0, x1 - x0]
    const rise = (to - from) / (count + 1)
    const [red, dark] = [COLORS.deckrail, '#6b2f27'].map((c) => made('wood', c, { wear: 1 }))
    const box = (k0: number, k1: number, m0: number, m1: number, low: number, high: number, c: T.Color) => s.prism([at(k0, m0), at(k1, m0), at(k1, m1), at(k0, m1)], low, high, c)
    for (let i = 0; i < count; i++) {
      const [y, k, one] = [from + rise * (i + 1), i / count, 1 / count]
      const gap = 0.03 / long
      box(k - 0.08 / long, k + one / 2 - gap, 0, 1, y - 0.13, y, red)
      box(k + one / 2, k + one - gap, 0, 1, y - 0.13, y, red)
      box(k, k + 0.07 / long, 0.03, 0.97, y - rise + 0.01, y - 0.13, dark)
    }
    const slope: Height = (x, z) => from + rise * 0.8 + (to - from - rise * 0.8) * Math.max(0, Math.min(1, up === 'E' ? (x - x0) / long : up === 'N' ? (z1 - z) / long : (z - z0) / long))
    for (const m of [-0.12 / wide, 1]) {
      const beam = [at(0, m), at(1, m), at(1, m + 0.12 / wide), at(0, m + 0.12 / wide)]
      beam.forEach((a, i) => {
        const b = beam[(i + 1) % 4]
        s.side(a, b, [Math.max(from, slope(...a) - 1), Math.max(from, slope(...b) - 1)], [slope(...a), slope(...b)], red)
      })
      s.flat(beam, slope, red)
    }
  }
  /** A railing: indoors a rounded rail of dark wood over iron bars, each with a knuckle; outdoors boards and square pickets. */
  function banister(s: Solid, from: Point, to: Point, low: number, high: number, climb: number, fine: boolean, white = false) {
    const long = Math.hypot(to[0] - from[0], to[1] - from[1])
    const wood = white ? trim : fine ? walnut : tint(theme, COLORS.deckrail)
    const [ux, uz] = [(to[0] - from[0]) / long, (to[1] - from[1]) / long]
    /** A bar along it, from one height above the slope to another. */
    const bar = (half: number, y0: number, y1: number, narrow = half) => {
      const ring = (k: number): Corner[] => [[-half, y0], [half, y0], [half, (y0 + y1) / 2], [narrow, y1], [-narrow, y1], [-half, (y0 + y1) / 2]].map(([v, y]) => [from[0] + ux * long * k - uz * v, y + climb * k, from[1] + uz * long * k + ux * v])
      const [a, b] = [ring(0), ring(1)]
      a.forEach((c, i) => {
        const j = (i + 1) % 6
        s.triangles([c, a[j], b[j], c, b[j], b[i]], wood)
        if (white ? i === 3 : i !== 2 && i !== 5) s.line(c, b[i])
      })
      for (const e of [a, b]) for (let i = 1; i < 5; i++) s.triangles([e[0], e[i], e[i + 1]], wood)
    }
    if (white) (bar(0.075, high - 0.14, high), bar(0.05, low + 0.02, low + 0.12))
    else bar(fine ? 0.115 : 0.23, high - (fine ? 0.2 : 0.12), high, fine ? 0.07 : 0.23)
    if (!white && (!fine || !climb)) bar(fine ? 0.1 : 0.07, low + (fine ? 0 : 0.22), low + (fine ? 0.16 : 0.45))
    if (!fine && !white) bar(0.07, high - 0.42, high - 0.14)
    const n = Math.max(1, Math.round(long / (fine ? 0.38 : 0.46)))
    const [thin, iron] = white ? [0.032, trim] : fine ? [0.028, new T.Color('#26232a')] : [0.055, wood]
    for (let k = 0; k < n; k++) {
      const m = (k + 0.5) / n
      const [x, z, y] = [from[0] + ux * long * m, from[1] + uz * long * m, climb * m]
      const post = (r: number, y0: number, y1: number) => s.prism(rect(x - r, z - r, r * 2, r * 2), y + y0, y + y1, iron, iron, !white)
      post(thin, low + (white ? 0.05 : fine ? (climb ? -0.42 : 0.1) : 0.4), high - 0.1)
      // every other one has one knuckle in its middle, the others two
      if (fine) for (const h of k % 2 ? [0.5] : [0.32, 0.68]) post(0.055, low + (high - low) * h - 0.09, low + (high - low) * h + 0.09)
    }
  }
  /** The post at the end of a railing: a plinth, a panel in every side, and a broad cap. */
  function newel(s: Solid, { outline, low, high }: Block, wood: T.Color) {
    const [xs, zs] = [0, 1].map((k) => outline.map((p) => p[k]))
    const [x, z, r] = [(Math.min(...xs) + Math.max(...xs)) / 2, (Math.min(...zs) + Math.max(...zs)) / 2, (Math.max(...xs) - Math.min(...xs)) / 2]
    const block = (k: number, y0: number, y1: number) => s.prism(rect(x - k, z - k, k * 2, k * 2), y0, y1, wood)
    block(r, low, low + 0.75)
    block(r * 0.86, low + 0.75, high - 0.3)
    block(r * 1.02, high - 0.3, high - 0.18)
    block(r * 1.3, high - 0.18, high - 0.05)
    block(r * 1.12, high - 0.05, high)
    const [y0, y1, half, out] = [low + 0.95, high - 0.55, r * 0.5, r * 0.86 + 0.004]
    for (const [ax, az] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const at = (u: number, y: number): Corner => [x + ax * out + az * u, y, z + az * out + ax * u]
      s.line(at(-half, y0), at(half, y0), at(half, y1), at(-half, y1), at(-half, y0))
    }
  }
  /** Cupboards under a worktop of stone, with doors wherever one can stand in front of them, and slate on the wall above. */
  function worktop(s: Solid, b: Block, items: Item[]) {
    const fixtures = items.filter((i) => i.part === 'fixture' || i.kind === 'sink')
    const [maple, stone] = [stuff('maple')!, stuff('stone')!]
    s.prism(b.outline, b.low, b.low + 0.3, stuff('black')!)
    // a basin is a hole in the stone, and the cupboard under it is open at the top
    const basins = fixtures.filter((f) => f.kind === 'sink' && f.layer === b.layer && inside(b.outline, f.x, f.z))
    const holes = basins.map((f) => { const q = outlineOf({ ...f, w: f.w - 0.12, d: f.d - 0.12 }); return T.ShapeUtils.isClockWise(q.map(([x, z]) => new T.Vector2(x, z))) ? q : q.reverse() })
    b.outline.forEach((p, i) => s.side(p, b.outline[(i + 1) % b.outline.length], [b.low + 0.3, b.low + 0.3], [b.high, b.high], maple, false))
    {
      const all = [b.outline, ...holes].flat()
      for (const t of T.ShapeUtils.triangulateShape(b.outline.map(([x, z]) => new T.Vector2(x, z)), holes.map((q) => q.map(([x, z]) => new T.Vector2(x, z))))) s.triangles(t.map((k) => [all[k][0], b.high, all[k][1]] as Corner), stone)
    }
    const turn = Math.sign(b.outline.reduce((sum, p, i) => sum + p[0] * b.outline[(i + 1) % b.outline.length][1] - b.outline[(i + 1) % b.outline.length][0] * p[1], 0))
    const lips: { u: Point; long: number; at: (u: number, out: number) => Point; runs: [number, number][] }[] = []
    b.outline.forEach((p, i) => {
      const q = b.outline[(i + 1) % b.outline.length]
      const long = Math.hypot(q[0] - p[0], q[1] - p[1])
      const [ux, uz] = [(q[0] - p[0]) / long, (q[1] - p[1]) / long]
      const [nx, nz] = [uz * turn, -ux * turn] // away from it
      const at = (u: number, out: number): Point => [p[0] + ux * u + nx * out, p[1] + uz * u + nz * out]
      const wallAt = (u: number) => walls.some((w) => w.layer === b.layer && w.high > b.high + 0.4 && w.low < b.high + 0.2 && inside(w.outline, ...at(u, 0.2)))
      const facing = (Math.atan2(-nx, nz) * 180) / Math.PI
      const blocked = (u: number) =>
        walls.some((w) => w.layer === b.layer && w.high > b.low + 1 && inside(w.outline, ...at(u, 0.3))) ||
        BLOCKS.some((o) => o !== b && (o.kind === 'furniture' || o.kind === 'counter') && o.layer === b.layer && o.low < b.high && o.high > b.low && inside(o.outline, ...at(u, 0.12)))
      const built = (u: number) => fixtures.some((f) => f.layer === b.layer && f.y < b.high - 0.5 && inside(outlineOf(f), ...at(u, 0.02)))
      // stretches of doors, which end where something else stands; only the worktop goes on over what is built in
      const stretches: { from: number; to: number; doors: boolean }[] = []
      for (let u = 0.025; u < long; u += 0.05) {
        if (blocked(u)) continue
        const [last, doors] = [stretches.at(-1), !built(u)]
        if (last && last.doors === doors && u - last.to < 0.03) last.to = u + 0.025
        else stretches.push({ from: u - 0.025, to: u + 0.025, doors })
      }
      for (const { from, to, doors } of stretches) {
        const n = doors ? Math.max(1, Math.round((to - from) / 1.45)) : 1
        const [half, h] = [(to - from) / n / 2, b.high - b.low]
        for (let k = 0; k < n; k++) {
          const [x, z] = at(from + (2 * k + 1) * half, 0)
          // there is no drawer where the basin hangs
          const wet = basins.some((f) => Math.hypot(...[0, 1].map((c) => at(from + (2 * k + 1) * half, 0)[c] - [f.x, f.z][c])) < Math.max(f.w, f.d) * 0.5 + 0.85)
          if (doors && half > 0.25) for (const part of [...(wet ? [] : mapleDrawer([0.03 - half, half - 0.03], [h - 0.72, h - 0.18], 0)), ...mapleDoor([0.03 - half, half - 0.03], [0.35, h - (wet ? 0.18 : 0.78)], 0, [k % 2 ? -1 : 1, false])]) s.part(part, x, b.low, z, facing, fabric(theme, '', part.tone, shade))
        }
      }
      // the edge of the stone, in one piece from wall to wall
      const runs: [number, number][] = []
      for (const { from, to } of stretches) {
        const last = runs.at(-1)
        if (last && from - last[1] < 0.03) last[1] = to
        else runs.push([from, to])
      }
      lips.push({ u: [ux, uz], long, at, runs })
      const across = Math.round(long / 0.5)
      for (let k = 0; k < across; k++) {
        const u = ((k + 0.5) * long) / across
        if (!wallAt(u)) continue
        const pane = BLOCKS.find((o) => o.kind === 'glass' && o.layer === b.layer && inside(rect(Math.min(...o.outline.map((c) => c[0])) - 0.2, Math.min(...o.outline.map((c) => c[1])) - 0.4, Math.max(...o.outline.map((c) => c[0])) - Math.min(...o.outline.map((c) => c[0])) + 0.4, Math.max(...o.outline.map((c) => c[1])) - Math.min(...o.outline.map((c) => c[1])) + 0.8), ...at(u, 0.2)))
        const top = Math.min(b.high + 1.5, pane ? pane.low : Infinity)
        const [a, c] = [at(u - long / across / 2 + 0.012, -0.03), at(u + long / across / 2 - 0.012, -0.03)]
        // the grout they lie in
        if (top > b.high + 0.1) s.side(at(u - long / across / 2, -0.02), at(u + long / across / 2, -0.02), [b.high, b.high], [top, top], new T.Color('#b5aa97'), false)
        for (let row = 0; b.high + row * 0.5 + 0.1 < top; row++) s.side(a, c, [b.high + row * 0.5 + 0.012, b.high + row * 0.5 + 0.012], [Math.min(top, b.high + (row + 1) * 0.5 - 0.012), Math.min(top, b.high + (row + 1) * 0.5 - 0.012)], new T.Color(pick(SLATE, `${i} ${k} ${row}`)), false)
      }
    })
    // the lips of two sides meet in a mitre, so the edge runs on around every corner
    const [y0, y1] = [b.high - 0.14, b.high]
    const corner = ([x, z]: Point, y: number): Corner => [x, y, z]
    lips.forEach(({ u, long, at, runs }, i) => {
      const [before, after] = [lips.at(i - 1)!, lips[(i + 1) % lips.length]]
      const mitre = (a: Point, c: Point) => 0.12 * Math.tan(Math.atan2((a[0] * c[1] - a[1] * c[0]) * turn, a[0] * c[0] + a[1] * c[1]) / 2)
      for (const [from, to] of runs) {
        const [first, last] = [from < 0.05 && before.runs.some(([, e]) => e > before.long - 0.05), to > long - 0.05 && after.runs.some(([e]) => e < 0.05)]
        const [f, g] = [first ? 0 : from < 0.05 ? -0.05 : from, last ? long : to > long - 0.05 ? long + 0.05 : to]
        const [a, c, d, e] = [at(f, 0), at(g, 0), at(last ? g + mitre(u, after.u) : g, 0.12), at(first ? f - mitre(before.u, u) : f, 0.12)]
        for (const y of [y0, y1]) s.triangles([corner(a, y), corner(c, y), corner(d, y), corner(a, y), corner(d, y), corner(e, y)], stone)
        for (const [p, q] of [...(first ? [] : [[a, e]]), [e, d], ...(last ? [] : [[d, c]])]) s.side(p, q, [y0, y0], [y1, y1], stone, false)
        for (const y of [y0, y1]) s.line(...(first ? [] : [corner(a, y)]), corner(e, y), corner(d, y), ...(last ? [] : [corner(c, y)]))
        for (const p of [e, d]) s.line(corner(p, y0), corner(p, y1))
      }
    })
  }
  const screen = new T.Color(palette.screen)
  const shade = (k: Tone) => (k === 'screen' ? screen : k === 'red' ? red : k === 'leaf' ? leaf : (stuff(k) ?? tone(typeof k === 'number' ? k : 0)))
  for (const b of BLOCKS) {
    const s = solids[b.layer]
    if (b.fence) {
      drawFence(s, b.outline, b.fence)
      continue
    }
    if (b.kind === 'fence' && b.layer === 'ground') {
      // the wall along the street is as thick as a block; the fences are ours
      const thick = Math.min(Math.hypot(b.outline[1][0] - b.outline[0][0], b.outline[1][1] - b.outline[0][1]), Math.hypot(b.outline[2][0] - b.outline[1][0], b.outline[2][1] - b.outline[1][1]))
      if (thick > 0.5) masonry(s, b.outline, b.low, b.high)
      else vinyl(s, b.outline, b.low, b.high, color.fence)
      continue
    }
    if (['cover', 'door', 'thing', 'tread', 'hedge', 'step'].includes(b.kind)) continue // built elsewhere: some move, some are more than a box
    if (b.hidden) continue
    if (b.kind === 'lid') {
      lid(s, b)
      continue
    }
    if (b.tone) {
      const c = toned(b.tone)
      mass(b.layer, b.outline, flat(b.low), flat(b.high), c, c, 2)
      if (b.art) lay(b.layer, b.art, b.outline, above(b.high))
      continue
    }
    if (b.kind === 'slab' && b.low > 0.5 && b.low < 3.5) {
      raised(s, b)
      continue
    }
    if (b.kind === 'counter') {
      // a counter this thin lies on a wall: only its stone
      if (b.high - b.low < 0.5) {
        s.prism(b.outline, b.low, b.high, stuff('stone')!, stuff('stone')!, false)
        // stones that touch are one sheet: ink only where it ends
        const others = BLOCKS.filter((o) => o !== b && o.kind === 'counter' && o.layer === b.layer && Math.abs(o.high - b.high) < 0.02)
        const middle = b.outline.reduce(([x, z], p) => [x + p[0] / b.outline.length, z + p[1] / b.outline.length], [0, 0])
        b.outline.forEach((p, i) => {
          const q = b.outline[(i + 1) % b.outline.length]
          const long = Math.hypot(q[0] - p[0], q[1] - p[1])
          const n = Math.max(1, Math.ceil(long / 0.1))
          let [nx, nz] = [(q[1] - p[1]) / long, (p[0] - q[0]) / long]
          if ((p[0] - middle[0]) * nx + (p[1] - middle[1]) * nz < 0) [nx, nz] = [-nx, -nz]
          const on = (k: number, out = 0): Point => [p[0] + ((q[0] - p[0]) * k) / n + nx * out, p[1] + ((q[1] - p[1]) * k) / n + nz * out]
          const free = (k: number) => k >= 0 && k < n && !others.some((o) => inside(o.outline, ...on(k + 0.5, 0.03)))
          for (let k = 0, from = 0; k < n; k++) {
            if (!free(k)) continue
            if (!free(k - 1)) from = k
            if (free(k + 1)) continue
            const [a, c] = [on(from, 0.004), on(k + 1, 0.004)]
            for (const y of [b.low, b.high]) s.line([a[0], y, a[1]], [c[0], y, c[1]])
            for (const [x, z] of [a, c]) s.line([x, b.low, z], [x, b.high, z])
          }
        })
      }
      // one with cupboards is drawn with the furniture, as a sink that somebody moves takes its hole along
      continue
    }
    if (b.kind === 'glass') {
      panes[b.layer].push(window_(b))
      continue
    }
    if (b.kind === 'rail' && b.high - b.low < 3.5 && b.high - b.low > 2) {
      const [p, q, r, t] = b.outline
      const [from, to]: [Point, Point] = [[(p[0] + t[0]) / 2, (p[1] + t[1]) / 2], [(q[0] + r[0]) / 2, (q[1] + r[1]) / 2]]
      const iron = Math.hypot(p[0] - t[0], p[1] - t[1]) < 0.12
      if (iron) for (const [e, y] of [[from, 0], [to, b.climb ?? 0]] as const) s.prism(rect(e[0] - 0.07, e[1] - 0.07, 0.14, 0.14), b.low + y - 0.2, b.high + y + 0.12, trim, trim, false)
      banister(s, from, to, b.low, b.high, b.climb ?? 0, !iron && home && b.layer !== 'ground' && b.layer !== 'roofs' && (b.layer === 'up' || !!zone(b.layer, (from[0] + to[0]) / 2, from[1] + 0.6)), iron)
      continue
    }
    if (b.kind === 'trashcan') {
      trashcan(s, b)
      continue
    }
    if (b.kind === 'condenser' || b.kind === 'windowac' || b.kind === 'catbox') {
      cooler(s, b)
      continue
    }
    if (b.kind === 'column') {
      // round, a little thinner toward its top, between two square plates
      const [x, z, r] = [(b.outline[0][0] + b.outline[2][0]) / 2, (b.outline[0][1] + b.outline[2][1]) / 2, Math.abs(b.outline[2][0] - b.outline[0][0]) / 2]
      const ring = (k: number): Point[] => Array.from({ length: 12 }, (_, i) => [x + Math.cos((i * Math.PI) / 6) * k, z + Math.sin((i * Math.PI) / 6) * k])
      s.prism(rect(x - r - 0.08, z - r - 0.08, r * 2 + 0.16, r * 2 + 0.16), b.low, b.low + 0.2, trim)
      s.prism(ring(r + 0.04), b.low + 0.2, b.low + 0.42, trim, trim, false)
      s.prism(ring(r * 0.86), b.low + 0.42, b.high - 0.5, trim, trim, false)
      s.prism(ring(r + 0.02), b.high - 0.5, b.high - 0.32, trim, trim, false)
      for (const [k, y] of [[r + 0.04, b.low + 0.42], [r + 0.02, b.high - 0.5]]) s.line(...[...ring(k), ring(k)[0]].map(([u, v]) => [u, y, v] as Corner))
      s.prism(rect(x - r - 0.08, z - r - 0.08, r * 2 + 0.16, r * 2 + 0.16), b.high - 0.32, b.high, trim)
      continue
    }
    if (b.kind === 'newel') {
      newel(s, b, walnut)
      continue
    }
    if (b.kind === 'cage') {
      for (const y of [b.low + 0.1, (b.low + b.high) / 2, b.high]) s.line(...[...b.outline, b.outline[0]].map(([x, z]) => [x, y, z] as Corner))
      b.outline.forEach((p, i) => {
        const q = b.outline[(i + 1) % b.outline.length]
        const n = Math.ceil(Math.hypot(q[0] - p[0], q[1] - p[1]) / 0.5)
        for (let k = 0; k < n; k++) s.line([p[0] + ((q[0] - p[0]) * k) / n, b.low, p[1] + ((q[1] - p[1]) * k) / n], [p[0] + ((q[0] - p[0]) * k) / n, b.high, p[1] + ((q[1] - p[1]) * k) / n])
      })
      continue
    }
    if (b.kind === 'wall' && b.layer !== 'ground') wall(b)
    // boards run on past every opening in them: the trim draws the edges
    else if (b.kind === 'siding') siding(s, b, color.siding)
    else if (b.layer === 'ground') s.prism(b.outline, b.low, b.high, color[b.kind] ?? paper)
    else mass(b.layer, b.outline, flat(b.low), flat(b.high), color[b.kind] ?? paper, color[b.kind] ?? paper, 1)
    if (b.art) lay(b.layer, b.art, b.outline, above(b.high))
  }

  // corners, frames, shutters and beams: nothing to run into, so they are no blocks
  for (const [layer, outline, low, high, tone] of HOUSE.trims ?? []) mass(layer, outline, flat(low), flat(high), toned(tone), toned(tone), 3)

  // steps outdoors: one block with a stair for its side
  for (const [area, up, count, from, to] of HOUSE.steps) {
    if (HOUSE.outside.some(([, high, low = 0]) => high === to && low > 0.5 && low < 3.5)) {
      boarded(area, up, count, from, to)
      continue
    }
    const [xs, zs] = [area.map((p) => p[0]), area.map((p) => p[1])]
    const [x0, x1, z0, z1] = [Math.min(...xs), Math.max(...xs), Math.min(...zs), Math.max(...zs)]
    const along_ = up === 'E'
    // k: from the foot of the steps to their top; m: from one side to the other
    const at = (k: number, m: number): Point => {
      const [p, q] = [up === 'E' || up === 'S' ? k : 1 - k, m]
      return along_ ? [x0 + (x1 - x0) * p, z0 + (z1 - z0) * q] : [x0 + (x1 - x0) * q, z0 + (z1 - z0) * p]
    }
    const n = Math.max(1, count)
    const high = (i: number) => from + ((to - from) * (i + 1)) / (count + 1)
    for (let i = 0; i < n; i++) {
      const [a, b] = [i / n, (i + 1) / n]
      const y = high(i)
      mass('main', [at(a, 0), at(b, 0), at(b, 1), at(a, 1)], flat(from), flat(y), color.step, color.slab, 1)
    }
  }

  // ---------- furniture ----------
  const fill = (s: Solid, list: Part[], x: number, y: number, z: number, turn: number, kind = '') => {
    const cloth = own?.cloth?.length ? pick(own.cloth, `${kind} ${Math.round(x)} ${Math.round(z)}`) : undefined
    for (const p of list) if (p.tone !== 'none') s.part(p, x, y, z, turn, fabric(theme, kind, p.tone, shade, cloth))
  }
  const furniture = Object.fromEntries(FLOORS.map((k) => [k, new T.Group()])) as Record<Floor, T.Group>
  for (const k of FLOORS) layers[k].add(furniture[k])
  /** The pieces that stand by themselves, and what they look like, so that only what changed is built again. */
  const pieces = new Map<string, { group: T.Group; look: string }>()
  const free = (o: T.Object3D) => {
    o.traverse((m) => (m instanceof T.Mesh || m instanceof T.LineSegments) && m.geometry.dispose())
    o.removeFromParent()
  }
  const settle = (o: T.Object3D, { x, y, z, turn }: Item) => {
    o.position.set(x, y, z)
    o.rotation.y = (-turn * Math.PI) / 180
  }
  /** Screens that hang on a piece of furniture and go where it goes. */
  const hanging: { mesh: T.Mesh; key: string; at: T.Vector3 }[] = []
  const hang = (h: (typeof hanging)[number], item?: Item) => {
    h.mesh.visible = !!item
    if (!item) return
    settle(h.mesh, item)
    h.mesh.position.add(h.at.clone().applyEuler(h.mesh.rotation))
  }
  let loose = false
  /** The tops of the desks that go up and down, what stands on them, and how high they are. */
  const tops = new Map<string, { group: T.Group; devices: string[] }>()
  const heights = new Map<string, number>()
  /** Devices that a desk may carry, drawn by themselves. */
  const carried = new Map<string, T.Object3D>()
  const raise = (key: string, feet: number) => {
    heights.set(key, feet)
    const top = tops.get(key)
    if (!top) return
    top.group.position.y = feet
    for (const id of top.devices) carried.get(id)!.position.y = feet
  }
  const worktops = BLOCKS.filter((b) => b.kind === 'counter' && !b.hidden && b.high - b.low >= 0.5 && b.layer in furniture)
  /** What was drawn last, the way it stands. */
  let now: Item[] = []
  let stands = ''
  /** Counts up with every list that is put in. Whoever is still at it with an older one stops, and what they did is cleared away. */
  let round = 0
  function furnish(raw: Item[], apart: boolean) {
    if (!apart && stands === JSON.stringify(raw)) return
    round++
    rush(furnishes(raw, apart))
  }
  function* furnishes(raw: Item[], apart: boolean): Steps {
    stands = ''
    const items = (now = settled(raw, plan))
    mow(items)
    if (!apart || !loose) {
      for (const k of FLOORS) for (const o of [...furniture[k].children]) free(o)
      pieces.clear()
    }
    loose = apart
    tops.clear()
    for (const o of carried.values()) o.position.y = 0
    if (apart) {
      const here = new Set(items.map((i) => i.key))
      const inThem = items.filter((i) => i.kind === 'sink' || i.part === 'fixture')
      for (const [n, b] of worktops.entries()) {
        const [key, look] = [`worktop ${n}`, JSON.stringify(inThem.filter((i) => i.layer === b.layer).map((i) => [i.kind, i.x, i.z, i.w, i.d, i.turn]))]
        here.add(key)
        const old = pieces.get(key)
        if (old?.look !== look) {
          if (old) free(old.group)
          const s = new Solid()
          worktop(s, b, items)
          pieces.set(key, { look, group: new T.Group().add(...s.build(faces, lines)) })
        }
        furniture[b.layer as Floor].add(pieces.get(key)!.group)
      }
      for (const [key, p] of pieces) if (!here.has(key)) (free(p.group), pieces.delete(key))
      for (const i of items) {
        const next = besideOf(i, items)
        const look = JSON.stringify([i.kind, i.w, i.h, i.d, i.look, next, i.as])
        let p = pieces.get(i.key)
        if (p?.look !== look) {
          if (p) free(p.group)
          const s = new Solid()
          fill(s, parts(i.kind, i.w, i.h, i.d, i.look, next, i.as), 0, 0, 0, 0, i.kind)
          p = { look, group: new T.Group().add(...s.build(faces, softLines)) }
          p.group.userData.item = i.key
          pieces.set(i.key, p)
        }
        furniture[i.layer].add(p.group)
        settle(p.group, i)
      }
    } else {
      const all = Object.fromEntries(FLOORS.map((k) => [k, new Solid()])) as Record<Floor, Solid>
      const up = new Map<string, Solid>() // by what goes up, the drawing it goes up in
      const desks = (home ? items : []).filter((i) => rises(i.kind)).map((desk) => { const [s, on] = [new Solid(), riders(desk, items)]; for (const i of [desk, ...on]) up.set(i.key, s); return { desk, s, on } })
      for (const i of items) {
        const [list, top] = [parts(i.kind, i.w, i.h, i.d, i.look, besideOf(i, items), i.as), up.get(i.key)]
        const still_ = !top ? list : rises(i.kind) ? list.filter((p) => !p.lifts) : []
        fill(all[i.layer], still_, i.x, i.y, i.z, i.turn, i.kind)
        if (top) fill(top, list.filter((p) => !still_.includes(p)), i.x, i.y, i.z, i.turn, i.kind)
        yield
      }
      for (const b of worktops) { worktop(all[b.layer as Floor], b, items); yield }
      for (const { desk, s, on } of desks) {
        const group = new T.Group().add(...s.build(faces, softLines))
        furniture[desk.layer].add(group)
        tops.set(desk.key, { group, devices: DEVICES.filter((d) => carried.has(d.id) && d.floor === desk.layer && carries(desk, on, d)).map((d) => d.id) })
        raise(desk.key, heights.get(desk.key) ?? 0)
      }
      for (const k of FLOORS) { furniture[k].add(...all[k].build(faces, softLines)); yield }
    }
    for (const h of hanging) hang(h, items.find((i) => i.key === h.key))
    if (!apart) stands = JSON.stringify(raw)
  }
  /** The same as furnish, all in one, but a few things at a time. */
  async function moveIn(raw: Item[]) {
    if (stands === JSON.stringify(raw)) return
    const [steps, own] = [furnishes(raw, false), ++round]
    while (own === round && !goOn(steps, SLICE)) await breath()
  }
  async function light() {
    while (round >= 0 && lamplit && !lamplit.work(SLICE)) await breath()
  }
  const frames = [palette.up, palette.main].map((c) => new T.LineBasicMaterial({ color: c, depthTest: false }))
  const frame = new T.LineSegments(new T.BufferGeometry(), frames[0])
  frame.renderOrder = 20
  frame.visible = false
  frame.raycast = () => {}
  function mark(raw: Item | null, wrong = false) {
    frame.visible = !!raw
    if (!raw) return
    const item = now.find((i) => i.key === raw.key && i.as) ?? raw
    const o = outlineOf(item, -0.12)
    const [y0, y1] = [item.y + 0.04, item.y + item.h + 0.1]
    const line = o.flatMap((p, i) => {
      const q = o[(i + 1) % 4]
      return [p[0], y0, p[1], q[0], y0, q[1], p[0], y1, p[1], q[0], y1, q[1], p[0], y0, p[1], p[0], y1, p[1]]
    })
    frame.geometry.dispose()
    frame.geometry = new T.BufferGeometry().setAttribute('position', new T.Float32BufferAttribute(line, 3))
    frame.material = frames[+wrong]
    layers[item.layer].add(frame)
  }

  // ---------- roofs, and the walls up to them ----------
  /** What it is covered with: sheets with a seam on whatever stands in the yard, shingles on the house, and nothing where it is level. */
  const seams: Record<'ground' | 'roofs', Solid> = { ground: new Solid(), roofs: new Solid() }
  const roofOf = (name: string, height: Height) => {
    const o = height(0, 0)
    return name === 'gazebo' || name === 'deck' || Math.hypot(height(1, 0) - o, height(0, 1) - o) < 0.05 ? covers(name).level : covers(name).laid
  }
  const seam = (s: Solid, outline: Point[], height: Height) => {
    const o = height(0, 0)
    const [x, z] = [height(1, 0) - o, height(0, 1) - o]
    const steep = Math.hypot(x, z)
    if (steep > 0.01) hatch(s, outline, height, [-z / steep, x / steep], 1, false)
  }
  const under: Height = () => 0.35
  for (const { name, outline, height } of ROOFS) {
    const layer = name === 'shed' ? 'ground' : 'roofs'
    if (name === 'gazebo' || name === 'deck') seam(seams[layer], outline, height)
    if (layer === 'roofs') {
      mass(layer, outline, (x, z) => height(x, z) - 0.35, height, roofOf(name, height), trim, 1, trim)
      continue
    }
    solids[layer].flat(outline, height, roofOf(name, height))
    solids[layer].flat(outline, (x, z) => height(x, z) - under(x, z), trim)
    outline.forEach((a, i) => {
      const b = outline[(i + 1) % outline.length]
      solids[layer].side(a, b, [height(...a) - 0.35, height(...b) - 0.35], [height(...a), height(...b)], trim)
    })
  }
  // where two gentle slopes meet, the shell sees no edge, and there is one all the same
  for (const [a, b] of creases(ROOFS.filter((r) => r.name !== 'shed'), true)) solids.roofs.line([a[0], a[1] + 0.02, a[2]], [b[0], b[1] + 0.02, b[2]])
  for (const q of HOUSE.panes ?? []) {
    const at = framed(solids.roofs, q, trim)
    const g = new T.BufferGeometry().setAttribute('position', new T.Float32BufferAttribute(at, 3))
    g.computeVertexNormals()
    panes.roofs.push(g)
  }
  for (const [line, corners] of GABLES) line.slice(1).forEach((b, i) => {
    const a = line[i]
    if (a[3] <= a[2] && b[3] <= b[2]) return
    // flush with both faces of the wall under it
    const [mx, mz] = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]
    const half = walls.find((w) => w.high > Math.min(a[2], b[2]) - 1.5 && w.high < Math.max(a[2], b[2]) + 1.5 && inside(w.outline, mx, mz))
    const thick = half ? Math.min(...[1, 2].map((k) => Math.hypot(half.outline[k][0] - half.outline[k - 1][0], half.outline[k][1] - half.outline[k - 1][1]))) / 2 : 0.25
    // down to that wall, wherever it ends
    const foot = half?.high ?? Infinity
    const length = Math.hypot(b[0] - a[0], b[1] - a[1])
    const [x, z] = [(b[0] - a[0]) / length, (b[1] - a[1]) / length]
    // as far as the corner, which the plan only gives to a hair
    const [e, f] = [i || !corners[0] ? 0 : 1, i === line.length - 2 && corners[1] ? 1 : 0]
    const on = (k: number, v: number): Point => [a[0] + x * k - z * v, a[1] + z * k + x * v]
    const [k0, k1] = [-e * thick, length + f * thick]
    const along_ = ([px, pz]: Point) => Math.max(0, Math.min(1, ((px - a[0]) * x + (pz - a[1]) * z) / length))
    // a shed is made of the same all the way up
    const cover = HOUSE.colors && onShed(BLOCKS, mx, mz) ? color.siding : facade
    const at = (h: 2 | 3): Height => (px, pz) => Math.min(h === 2 ? foot : Infinity, a[h] + (b[h] - a[h]) * along_([px, pz]))
    // a room under the slope may only show a part of it, and what is over another roof is outdoors
    const paint = (v: number) => {
      for (const k of [0.5, 0.25, 0.75, 0.08, 0.92]) {
        const p = on(length * k, v)
        const low = at(2)(...on(length * k, 0))
        if (ROOFS.some((r) => r.name !== 'shed' && r.height(...p) < low + 0.3 && inside(r.outline, ...p))) continue
        const room = indoorsAt('roofs', ...p)
        if (room) return skinOn(null, on(length * k, 0), [-z * Math.sign(v), x * Math.sign(v)], room) ?? indoor(room.color)
      }
      return skinOn(null, on(length / 2, 0), [-z * Math.sign(v), x * Math.sign(v)], null) ?? cover
    }
    for (const v of [-1, 1]) back(solids.roofs, on(0, v * thick), on(length, v * thick), Math.min(foot, a[2]), Math.min(foot, b[2]), a[3], b[3], v, paint(v * (thick + 0.2)))
    // at a corner it would bend; the piece past it goes on level
    const bits = [k0, 0, length, k1].filter((k, m, all) => !m || k - all[m - 1] > 0.001)
    bits.slice(1).forEach((k, m) => mass('roofs', [on(bits[m], -thick), on(k, -thick), on(k, thick), on(bits[m], thick)], at(2), at(3), cover, (s) => (s === 0 ? paint(-thick - 0.2) : s === 2 ? paint(thick + 0.2) : cover), 2))
  })
  for (const k of ['roofs', 'ground'] as const) layers[k].add(seams[k].build(faces, softLines)[1])
  if (hull) drawOuter(solids.roofs, hull, trim)
  const g = solids.ground
  for (const [layer, a, b, low, tops] of HOUSE.infill) solids[layer].side(a, b, [low, low], tops, layer === 'ground' ? color.siding : trim, layer !== 'ground')
  // ---------- gutters along the eaves, and the pipes down from them ----------
  const zinc = new T.Color('#f4efe6')
  for (const [layer, a, b, high, [ox, oz]] of HOUSE.gutters ?? []) {
    const s = solids[layer]
    const out = ([x, z]: Point, by: number): Point => [x + ox * by, z + oz * by]
    // an open trough: a floor, a front that leans out at a lip, and the dark inside
    s.prism([out(a, -0.02), out(b, -0.02), out(b, 0.36), out(a, 0.36)], high - 0.42, high - 0.12, zinc)
    s.prism([out(a, 0.3), out(b, 0.3), out(b, 0.46), out(a, 0.46)], high - 0.14, high - 0.02, zinc)
    s.prism([out(a, 0.02), out(b, 0.02), out(b, 0.3), out(a, 0.3)], high - 0.12, high - 0.115, new T.Color('#4a4350'), undefined, false)
  }
  for (const [layer, bends] of HOUSE.pipes ?? []) {
    const s = solids[layer]
    const at = bends.map(([x, z, y]) => new T.Vector3(x, y, z))
    at.slice(1).forEach((q, i) => {
      const p = at[i]
      const way = q.clone().sub(p)
      s.add(new T.CylinderGeometry(0.13, 0.13, way.length(), 10).applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), way.clone().normalize())).translate((p.x + q.x) / 2, (p.y + q.y) / 2, (p.z + q.z) / 2), zinc, 60)
      // a band around it at every bend, and where it is held to the wall
      if (i) s.add(new T.CylinderGeometry(0.16, 0.16, 0.2, 10).translate(p.x, p.y, p.z), zinc, 60)
      if (way.length() > 5) for (const k of [0.33, 0.67]) s.add(new T.CylinderGeometry(0.155, 0.155, 0.1, 10).translate(p.x + way.x * k, p.y + way.y * k, p.z + way.z * k), zinc, 60)
    })
  }

  // ---------- the yard ----------
  // a home that brings none stands on whatever the map has there, or a square of lawn would lie over the neighbors' driveways
  if (SITE.lot || SITE.grounds) lay('ground', 'ground', SITE.lot ?? rect(yard.x, yard.y, yard.size, yard.size), () => 0, PIT)
  // it goes on down along its edge, or one would see through between it and the land around it. At other homes the land itself is the lawn
  if (home && SITE.lot) SITE.lot.forEach((a, i, all) => {
    const b = all[(i + 1) % all.length]
    const n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 6)
    const on = (k: number): Point => [a[0] + ((b[0] - a[0]) * k) / n, a[1] + ((b[1] - a[1]) * k) / n]
    for (let k = 0; k < n; k++) g.side(on(k), on(k + 1), [-1.5, -1.5], [-0.01, -0.01], leaf, false)
  })
  PIT.forEach((a, i) => g.side(a, PIT[(i + 1) % PIT.length], [LEVEL.basement, LEVEL.basement], [0, 0], tone(0.1)))
  const plants = new Solid()
  const aside = besideHome(house)
  /** Each stands on its own spot of the land, by the nearest of its corners, so nothing here needs a foot. */
  const green = (x: number, z: number) => new T.Color(pick(LEAVES, Math.round(x * 7 + z * 13)))
  for (const [x, z, radius] of SITE.spruces) spruce(plants, x, z, radius * 1.15, radius * 4, new T.Color(pick(NEEDLES, Math.round(x * 7 + z * 13))), aside(x, z, radius * 1.4))
  for (const [x, z, radius] of SITE.junipers) bush(plants, x, z, radius, radius * 1.7, new T.Color(NEEDLES[2]), 1, aside(x, z, radius * 1.4))
  for (const [x, z, radius] of SITE.shrubs) bush(plants, x, z, radius, Math.max(1.6, radius * 1.9), green(x, z), 2, aside(x, z, radius * 1.4))
  for (const [x, z, radius] of [...SITE.trees, ...SITE.street]) tree(plants, x, z, radius, 9 + radius * 1.7, green(x, z), 2, aside(x, z, radius * 1.6 + 3))
  for (const [kind, outline, , high] of SITE.solids) {
    if (kind !== 'hedge') continue
    // not one clipped block but the bushes it is: two rows along the wall, the front one lower
    const [xs, zs] = [0, 1].map((k) => outline.map((p) => p[k]))
    const [z0, z1] = [Math.min(...zs), Math.max(...zs)]
    const back = Math.min(...xs)
    for (let z = z0 + 2, i = 0; z < z1 - 1; z += 3.1, i++) {
      const front = Math.max(...outline.filter((p) => Math.abs(p[1] - z) < 9 && p[0] > back + 0.5).map((p) => p[0]))
      const r = Math.abs(Math.sin(i * 12.9) * 43758.5) % 1
      bush(plants, back + 1.7, z, 2.1, high * (0.88 + r * 0.24), green(i, 1), 2)
      if (r > 0.25) bush(plants, front - 0.7, z + 1.5, 1.35 + r * 0.5, high * (0.34 + r * 0.2), green(i, 5), 2)
    }
  }
  layers.ground.add(...plants.build(open_, softLines))

  // ---------- windows with arches ----------
  const arches = Object.fromEntries(LAYERS.map((k) => [k, new Solid()])) as Record<Layer, Solid>
  for (const [layer, z, half, wall_, panes_, along_] of HOUSE.shaped) {
    // drawn as if it ran from left to right
    const lie = ([x, y, d]: Corner): Corner => (along_ ? [d, y, x] : [x, y, d])
    const s = {
      triangles: (c: Corner[], color: T.Color) => solids[layer].triangles(c.map(lie), color),
      line: (...c: Corner[]) => arches[layer].line(...c.map(lie)),
    }
    // the wall around them, from triangles as thick as it is
    const holes = panes_.map((p) => p.map(([x, y]) => new T.Vector2(x, y)))
    const rim = wall_.map(([x, y]) => new T.Vector2(x, y))
    const all = [rim, ...holes].flat()
    const paint = (m: number) => { const [x, y] = [(wall_[0][0] + wall_[wall_.length - 1][0]) / 2, z + m * (half + 0.2)]; const room = indoorsAt(layer, ...((along_ ? [y, x] : [x, y]) as Point)); const at_: Point = along_ ? [z, x] : [x, z]; const out: Point = along_ ? [m, 0] : [0, m]; return skinOn(layer, at_, out, room) ?? (room ? indoor(room.color) : facade) }
    const [back, fore] = [paint(-1), paint(1)]
    for (const t of T.ShapeUtils.triangulateShape(rim, holes)) {
      const ring = (d: number) => t.map((k) => lie([all[k].x, all[k].y, z + d]))
      const l = lump(ring(-half), ring(half), (w) => (w === 'from' ? back : w === 'to' ? fore : trim), layer, 2)
      if (l) lumps.push(l)
    }
    for (const pane of panes_) {
      const n = pane.length
      const way = Math.sign(pane.reduce((sum, [x, y], i) => sum + x * pane[(i + 1) % n][1] - pane[(i + 1) % n][0] * y, 0))
      // the frame: the outline again, moved in by its width
      const normal = (i: number): Point => {
        const [[ax, ay], [bx, by]] = [pane[i % n], pane[(i + 1) % n]]
        const l = Math.hypot(bx - ax, by - ay)
        return [(-(by - ay) / l) * way, ((bx - ax) / l) * way]
      }
      // a band around the outside of it, but not over the pane next to it
      for (const m of [-1, 1]) {
        const mid = pane.reduce<Point>((sum, [x, y]) => [sum[0] + x / n, sum[1] + y / n], [0, 0])
        const outdoors = !indoorsAt(layer, ...((along_ ? [z + m * (half + 0.2), mid[0]] : [mid[0], z + m * (half + 0.2)]) as Point))
        // from left to right for whoever stands on that side
        const end = (k: number): Point => (along_ ? [z + m * half, mid[0] + m * k] : [mid[0] - m * k, z + m * half])
        const framed = outdoors ? framedAt(HOUSE.framed, layer === 'roofs' ? null : layer, end(-1), end(1)) : undefined
        const [wide, out, band] = framed ? [0.4, 0.1, tint(theme, framed[3] ?? COLORS.surround)] : [0.22, 0.07, trim]
        const rim = pane.map(([x, y], i): Point => {
          const [[p, q], [u, v]] = [normal(i + n - 1), normal(i)]
          const k = -wide / Math.max(0.3, 1 + p * u + q * v)
          return [x + (p + u) * k, y + (q + v) * k]
        })
        pane.forEach((a, i) => {
          const j = (i + 1) % n
          const [u, v] = normal(i)
          const probe: Point = [(a[0] + pane[j][0]) / 2 - u * 0.2, (a[1] + pane[j][1]) / 2 - v * 0.2]
          if (panes_.some((o) => o !== pane && inside(o, ...probe))) return
          const ring = (d: number) => [a, pane[j], rim[j], rim[i]].map(([x, y]) => lie([x, y, z + d]))
          const l = lump(ring(m * (half - 0.03)), ring(m * (half + out)), () => band, layer, 3)
          if (l) lumps.push({ ...l, fine: 1 })
        })
      }
      const inner = pane.map(([x, y], i): Point => {
        const [[p, q], [u, v]] = [normal(i + n - 1), normal(i)]
        const k = 0.2 / Math.max(0.3, 1 + p * u + q * v)
        return [x + (p + u) * k, y + (q + v) * k]
      })
      pane.forEach((a, i) => {
        const j = (i + 1) % n
        const at = ([x, y]: Point, d: number): Corner => [x, y, z + d]
        const face = (a: Corner, b: Corner, c: Corner, d: Corner, color: T.Color) => s.triangles([a, b, c, a, c, d], color)
        for (const d of [-0.14, 0.14]) {
          face(at(a, d), at(pane[j], d), at(inner[j], d), at(inner[i], d), paper)
          s.line(at(inner[i], d), at(inner[j], d))
        }
        face(at(inner[i], -0.14), at(inner[j], -0.14), at(inner[j], 0.14), at(inner[i], 0.14), paper)
      })
      const g = new T.ShapeGeometry(new T.Shape(pane.map(([x, y]) => new T.Vector2(x, y)))).translate(0, 0, z)
      if (along_) {
        const p = g.getAttribute('position')
        for (let i = 0; i < p.count; i++) p.setXYZ(i, p.getZ(i), p.getY(i), p.getX(i))
      }
      panes[layer].push(g)
    }
  }

  // ---------- one mesh for each kind of thing in a layer ----------
  type Shell = Record<Layer, T.Object3D[]>
  /** Whether a line is only where the wall of a gable stands on the wall under it: from outside those are one. */
  const joined = (a: Spot, b: Spot) => Math.abs(a[1] - b[1]) < 0.06 && GABLES.some(([line]) => [a, b, [(a[0] + b[0]) / 2, a[1], (a[2] + b[2]) / 2]].every(([x, , z]) => line.slice(1).some((q, i) => {
    const p = line[i]
    const long = Math.hypot(q[0] - p[0], q[1] - p[1])
    if (long < 0.05 || (p[3] <= p[2] && q[3] <= q[2]) || Math.abs((p[2] + q[2]) / 2 - a[1]) > 0.35) return false
    const [ux, uz] = [(q[0] - p[0]) / long, (q[1] - p[1]) / long]
    const [dx, dz] = [x - p[0], z - p[1]]
    const k = dx * ux + dz * uz
    return Math.abs(dx * uz - dz * ux) < 0.3 && k > -0.4 && k < long + 0.4
  })))
  const shell = ({ skins, edges }: ReturnType<typeof weld<T.Color>>): Shell => {
    const own = Object.fromEntries(LAYERS.map((k) => [k, new Solid()])) as Record<Layer, Solid>
    for (const { layer, ring, paint } of skins) for (let i = 1; i + 1 < ring.length; i++) own[layer as Layer].triangles([ring[0], ring[i], ring[i + 1]], paint)
    const small = Object.fromEntries(LAYERS.map((k) => [k, new Solid()])) as Record<Layer, Solid>
    for (const { layer, a, b, fine } of edges) if (!joined(a, b)) (fine ? small : own)[layer as Layer].line(a, b)
    return Object.fromEntries(LAYERS.map((k) => {
      const made = [...own[k].build(k === 'roofs' ? open_ : faces, lines), small[k].build(faces, fineLines)[1]]
      layers[k].add(...made)
      return [k, made]
    })) as unknown as Shell
  }
  const whole = shell(await weldAside(lumps))
  // the rest of it in small bites, or whoever walks up to the house would stumble
  await breath()
  /** Every floor by itself, closed where the next one was; only made when someone takes the house apart. */
  let apart: Shell | null = null
  const together = (on: boolean) => {
    apart ??= on ? null : LAYERS.map((k) => shell(weld(lumps.filter((l) => l.layer === k)))).reduce((a, b) => Object.fromEntries(LAYERS.map((k) => [k, [...a[k], ...b[k]]])) as Shell)
    for (const k of LAYERS) {
      for (const o of whole[k]) o.visible = on
      for (const o of apart?.[k] ?? []) o.visible = !on
    }
  }
  for (const k of LAYERS) layers[k].add(arches[k].build(faces, fineLines)[1])
  for (const k of LAYERS) {
    layers[k].add(...solids[k].build(k === 'ground' || k === 'roofs' ? open_ : faces, k === 'ground' ? softLines : lines))
    if (panes[k].length) windows.push(new T.Mesh(mergeGeometries(panes[k]), glass)), layers[k].add(windows.at(-1)!)
  }
  for (const [key, pieces] of sheets) {
    const [layer, drawing] = key.split(' ') as [Layer, Layer]
    if (drawing !== 'ground') continue // only the yard is painted; indoors everything is made of something
    const cover = art[LAYERS.indexOf(drawing)]
    cover.map = paintedYard ??= painted(SITE.grounds, yard, OUTSIDE[theme].pave)
    const mesh = new T.Mesh(mergeGeometries(pieces), cover)
    mesh.receiveShadow = true
    mesh.renderOrder = 1 + LAYERS.indexOf(drawing)
    layers[layer].add(mesh)
    mesh.layers.enable(GROUND)
  }
  // no grass through the floor of a shed: only the grass sees this (grass.ts)
  const slabs = BLOCKS.filter((b) => b.layer === 'ground' && b.kind === 'slab')
  const hedges = BLOCKS.filter((b) => b.fence?.kind === 'hedge')
  const cover = new T.Mesh(new T.BufferGeometry(), new T.MeshBasicMaterial({ color: '#b9b8b4', side: T.DoubleSide }))
  cover.layers.set(GROUND)
  layers.ground.add(cover)
  /** That, and whatever else lies in the grass. */
  function mow(items: Item[]) {
    const all = [...slabs, ...hedges].map((b) => b.outline).concat(mown(items))
    cover.visible = all.length > 0
    cover.geometry.dispose()
    cover.geometry = new T.ShapeGeometry(all.map((q) => new T.Shape(q.map(([x, z]) => new T.Vector2(x, z))))).rotateX(Math.PI / 2).translate(0, 0.3, 0)
  }
  mow(now)
  // ---------- what the floors are made of, for someone walking on them ----------
  const seamLines = new T.LineBasicMaterial({ color: '#5d3f2a', transparent: true, opacity: 0.3, depthWrite: false })
  for (const floor of FLOORS) {
    const finishes = new Solid()
    for (const [finish, outline] of FLOOR_PLANS[floor].finishes) {
      await breath()
      const n = outline.length
      const [cx, cz] = [outline.reduce((sum, p) => sum + p[0], 0) / n, outline.reduce((sum, p) => sum + p[1], 0) / n]
      if (plain && zone(floor, cx, cz)) continue
      const y = zone(floor, cx, cz)?.y ?? HOUSE.outside.find(([o]) => inside(o, cx, cz))?.[1]
      if (y === undefined) continue
      // this is asked some ten thousand times for a house
      const open = inside(outline, cx, cz) && !zone(floor, cx, cz)
      const stairs = plan.craft && !plan.craft.base ? [] : FLIGHTS.filter((f) => f.layer === floor)
      const keep = (x: number, z: number) => {
        const room = zone(floor, x, z)
        return (room ? room.y === y : open && HOUSE.outside.some(([o]) => inside(o, x, z))) && !stairs.some((f) => inside(f.area, x, z))
      }
      const [one, two] = (FLOORS_IN[finish] ?? FLOORS_IN.carpet).map((c) => tint(theme, c, 0.2))
      // the kitchen has slate
      const slate = finish === 'tile' && BLOCKS.some((b) => b.kind === 'counter' && b.layer === floor && inside(outline, (b.outline[0][0] + b.outline[2][0]) / 2, (b.outline[0][1] + b.outline[2][1]) / 2))
      const step = { plank: 0.55, grayplank: 0.55, wide: 0.7, board: 0.5, tile: 1.5 }[finish] ?? 1
      // small tiles where one gets wet, large ones elsewhere, and boards that run along x
      const wet = finish === 'tile' && !slate && THINGS.some((t) => WET.has(t.kind) && t.layer === floor && inside(outline, t.x, t.z))
      const laid = finish === 'tile' ? made(wet ? 'hex' : 'tile', one, { size: wet ? 0.75 : 2 }) : finish === 'slab' ? made('concrete', one) : finish in BOARDS ? made('planks', one, { size: BOARDS[finish], turn: 90 }) : null
      inlay(finishes, outline, y + 0.012, step, (row, run) => slate ? new T.Color(SLATE[Math.floor(Math.abs(Math.sin(row * 12.9 + run * 78.2) * 43758.5) % 1 * SLATE.length)]) : laid ?? ((row * 7 + (row % 3)) % 3 === 0 ? two : one), keep)
      if (slate) for (const way of [[1, 0], [0, 1]] as Point[]) hatch(finishes, outline, () => y, way, 1.5, false, keep)
    }
    strips(finishes, FLOOR_PLANS[floor], new T.Color('#5c5650'), (x, z) => zone(floor, x, z)?.y)
    for (const o of finishes.build(faces, seamLines)) {
      o.castShadow = false
      layers[floor].add(o)
    }
  }
  const indoors = new T.Group()
  indoors.visible = false
  // without the push the other faces get, or the lines on top of the walls would show through
  const [plaster] = ceilings.build(new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide }), lines)
  plaster.castShadow = false
  indoors.add(plaster)

  // ---------- doors ----------
  const named = (mesh: T.Object3D, id: string) => (mesh.userData.device = id)
  /** Everything that moves: how far it is, from 0 to 1, and how far it should be. */
  const moving = new Map<string, { at: number; to: number; move: (k: number) => void }>()
  const leaves = new Map<string, T.Mesh>()
  /** The front door: the one closest to the walk that leads there. */
  const front = DOORS.find((d) => plan.craft && d.name === 'Front door') ?? [...DOORS].sort((a, b) => Math.hypot(a.x - HOUSE.start[0], a.z - HOUSE.start[1]) - Math.hypot(b.x - HOUSE.start[0], b.z - HOUSE.start[1]))[0]
  const outer = (d: (typeof DOORS)[number]) => d === front
  /** The strips in a frame that a door shuts against, or one would see past its edge. */
  const stops = Object.fromEntries(FLOORS.map((k) => [k, new Solid()])) as Record<Floor, Solid>
  for (const d of DOORS) {
    if (plain || d.gate || d.slide || d.layer === 'ground' || d.layer === 'roofs') continue
    const away = d.open > d.closed ? -1 : 1
    const z: Part['z'] = away < 0 ? [-0.16, -0.07] : [0.07, 0.16]
    for (const [x, y] of [[[d.width - 0.12, d.width + 0.03], [0, d.high]], [[-0.03, 0.09], [0, d.high]], [[0, d.width], [d.high - 0.12, d.high + 0.03]]] as [Part['x'], Part['y']][])
      stops[d.layer].part({ form: 'box', x, y, z, tone: 0 }, d.x, d.y, d.z, d.closed, trim)
  }
  for (const k of FLOORS) if (stops[k].size) layers[k].add(...stops[k].build(faces, lines))
  for (const d of DOORS) {
    if (plain && [-0.8, 0.8].every((off) => indoorsAt(d.layer, ...turned(d.x, d.z, d.closed, [d.width / 2, off])))) continue
    const s = new Solid()
    if (d.slide) {
      const wide = d.width + 0.12
      for (const [x, y, w, h] of [[0, 0.03, 0.22, d.high - 0.03], [wide - 0.22, 0.03, 0.22, d.high - 0.03], [0.22, 0.03, wide - 0.44, 0.28], [0.22, d.high - 0.22, wide - 0.44, 0.22]]) s.prism(rect(x, 0.06, w, 0.1), y, y + h, trim)
      // on the edge that comes away from the frame: it slides off towards the other one
      const grip = d.slide < 0 ? wide - 0.14 : 0.06
      for (const z of [-0.08, 0.18]) s.prism(rect(grip, z, 0.08, 0.1), 2.6, 3.7, tone(0.7))
    }
    if (d.barn) barnDoor(s, d.width, d.high, color.siding, color.batten, tone(0.42))
    if (d.gate) drawGate(s, d.width, d.look ?? { kind: 'panel', high: d.high, color: COLORS.fence }, tone(0.42))
    const [w, h] = [d.width - 0.05, d.high - 0.04]
    const at = (x: Part['x'], y: Part['y'], z: Part['z'], k: number) => s.part({ form: 'box', x, y, z, tone: k }, 0, 0, 0, 0, k === 0.06 ? (outer(d) ? made('wood', HOUSE.colors?.door ?? COLORS.door) : trim) : tone(k))
    if (!d.gate && !d.slide && !d.barn) at([0.03, w], [0.04, h], [-0.065, 0.065], 0.06)
    if (!d.gate && !d.slide && !d.barn) for (const side of [-0.07, 0.07]) {
      for (const [y0, y1] of [[0.6, 2.9], [3.5, h - 0.6]]) s.line([0.4, y0, side], [w - 0.35, y0, side], [w - 0.35, y1, side], [0.4, y1, side], [0.4, y0, side])
      at([w - 0.24, w - 0.12], [2.9, 3.02], side < 0 ? [-0.2, side] : [side, 0.2], 0.42)
    }
    const [leaf, ink_] = s.build(d.gate ? open_ : faces, d.gate ? softLines : lines) as [T.Mesh, T.LineSegments]
    leaf.add(ink_)
    leaf.position.set(d.x, d.y, d.z)
    named(leaf, d.id)
    leaves.set(d.name, leaf)
    layers[d.layer].add(leaf)
    if (d.slide) {
      const pane = new T.Mesh(new T.PlaneGeometry(d.width - 0.3, d.high - 0.5).translate(d.width / 2 + 0.06, d.high / 2, 0.11), glass)
      windows.push(pane)
      named(pane, d.id)
      leaf.add(pane)
    }
    const move = (k: number) => {
      leaf.rotation.y = (-(d.closed + (d.open - d.closed) * k) * Math.PI) / 180
      if (d.slide) [leaf.position.x, leaf.position.z] = turned(d.x, d.z, d.closed, [d.slide * k, 0])
    }
    const k = openDoors()[d.id] ? 1 : 0
    move(k)
    moving.set(d.id, { at: k, to: k, move })
  }

  // ---------- devices ----------
  const gear = Object.fromEntries(FLOORS.map((k) => [k, { solid: new Solid(), ends: [] as [last: number, id: string][] }])) as Record<Floor, { solid: Solid; ends: [number, string][] }>
  const bulbs = new Map<string, T.MeshLambertMaterial>()
  /** The glass of a light that hangs somewhere, all of its pieces in one. */
  const glassOf = (d: Device, list: Part[]) => {
    const glass_ = list.filter((p) => p.tone === 'glow')
    if (!glass_.length) return
    const s = new Solid()
    const color = new T.Color(d.kind === 'bowl' ? '#e0a45c' : '#e9e6dc')
    for (const [x, z] of d.spots ?? [d.at]) for (const p of glass_) s.part(p, x, d.y, z, d.turn, color)
    const material = new T.MeshLambertMaterial({ vertexColors: true })
    const [mesh, ink_] = s.build(material, lines) as [T.Mesh, T.LineSegments]
    mesh.castShadow = false
    mesh.add(ink_)
    named(mesh, d.id)
    if (d.kind === 'bowl') material.userData.warm = new T.Color('#ffb25e')
    bulbs.set(d.id, material)
    layers[d.floor].add(mesh)
  }
  const bulb = (d: Device, x: number, y: number, z: number, radius: number, pane = false) => {
    const material = new T.MeshLambertMaterial({ color: tone(0.4) }) // frosted, so that it shows when it is off
    const mesh = new T.Mesh(pane ? new T.BoxGeometry(radius * 2, radius * 2, 0.26).rotateY((-d.turn * Math.PI) / 180) : new T.SphereGeometry(radius, 14, 10), material)
    mesh.position.set(x, y, z)
    named(mesh, d.id)
    bulbs.set(d.id, material)
    layers[d.floor].add(mesh)
  }
  /** A screen that is on: a small canvas over the dark glass of something. */
  const panels = new Map<string, { d: Device; c: CanvasRenderingContext2D; map: T.CanvasTexture; shown: string }>()
  const panel = (d: Device, list: Part[], x: number, y: number, z: number, turn: number) => {
    const pane = list.find((p) => p.tone === 'screen')
    if (!pane) return
    const [w, h] = [pane.x[1] - pane.x[0], pane.y[1] - pane.y[0]]
    const canvas = document.createElement('canvas')
    canvas.width = 512
    canvas.height = Math.round((512 * h) / w)
    const map = new T.CanvasTexture(canvas)
    map.colorSpace = T.SRGBColorSpace
    map.anisotropy = 8
    const mesh = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ map }))
    const [u, v] = turned(x, z, turn, [(pane.x[0] + pane.x[1]) / 2, pane.z[1] + 0.008])
    mesh.position.set(u, y + (pane.y[0] + pane.y[1]) / 2, v)
    mesh.rotation.y = (-turn * Math.PI) / 180
    named(mesh, d.id)
    layers[d.floor].add(mesh)
    panels.set(d.id, { d, c: canvas.getContext('2d')!, map, shown: '' })
    return { mesh, at: new T.Vector3((pane.x[0] + pane.x[1]) / 2, (pane.y[0] + pane.y[1]) / 2, pane.z[1] + 0.008) }
  }
  function paint(states: States) {
    const time = timeHere()
    let changed = false
    for (const p of panels.values()) {
      const s: State = states[p.d.id] ?? {}
      const now = JSON.stringify([s, p.d.kind === 'display' && time])
      if (now === p.shown) continue
      p.shown = now
      p.map.needsUpdate = changed = true
      const { c } = p
      const { width: w, height: h } = c.canvas
      const say = (text: string, y: number, size: number, color: string) => {
        c.fillStyle = color
        c.font = `600 ${size}px ${FONT}`
        c.fillText(text, w / 2, y)
      }
      c.textAlign = 'center'
      c.textBaseline = 'middle'
      c.fillStyle = p.d.kind === 'cast' && !s.on ? palette.screen : '#0a0c0e'
      c.fillRect(0, 0, w, h)
      if (p.d.kind === 'thermostat') {
        const action = running(s)
        const color = action === 'heating' ? '#ff9a4d' : action === 'cooling' ? '#6cb8ff' : '#f4f4f0'
        say(degrees(s.temperature), h * 0.45, 230, color)
        say(s.mode === 'off' ? 'Off' : `${action ? (action === 'heating' ? 'Heating to' : 'Cooling to') : 'Set to'} ${degrees(s.target)}`, h * 0.76, 52, color)
        say(`${s.humidity ?? '–'}% humidity`, h * 0.16, 42, '#a9b0b5')
      } else if (p.d.kind === 'grill') {
        say(degrees(s.temperature), h * 0.42, 200, s.on ? '#ff9a4d' : '#f4f4f0')
        say(s.on ? `Set to ${degrees(s.target)}` : 'Off', h * 0.8, 62, '#a9b0b5')
      } else if (p.d.kind === 'display') say(time, h / 2, 110, '#f4f4f0')
      else if (s.on) {
        c.fillStyle = '#16324a'
        c.fillRect(0, 0, w, h)
        say('Nothing is on', h * 0.44, 56, '#f4f4f0')
        say('Ready to cast', h * 0.64, 30, '#b9cbd8')
      }
    }
    return changed
  }
  const pcs: ReturnType<typeof buildPc>[] = []
  for (const d of DEVICES) {
    const [x, z] = d.at
    const [w, h, deep] = d.size ?? SIZES[d.kind] ?? [0.5, 0.5, 0.5]
    const cover = d.span && BLOCKS.find((b) => b.device === d.id)
    if (cover) {
      const s = new Solid()
      const [width, high] = [Math.hypot(cover.outline[1][0] - cover.outline[0][0], cover.outline[1][1] - cover.outline[0][1]), cover.high - cover.low]
      s.part({ form: 'box', x: [-width / 2, width / 2], y: [-high, 0], z: [-0.1, 0.1], tone: 0 }, 0, 0, 0, 0, trim) // hangs from its top edge
      for (const k of [0.25, 0.5, 0.75]) for (const side of [-0.11, 0.11]) s.line([-width / 2, -high * k, side], [width / 2, -high * k, side])
      const [door, ink_] = s.build(faces, lines) as [T.Mesh, T.LineSegments]
      door.add(ink_)
      door.position.set(x, cover.high, z)
      door.rotation.y = -Math.atan((cover.outline[1][1] - cover.outline[0][1]) / (cover.outline[1][0] - cover.outline[0][0] || 1e-9))
      named(door, d.id)
      layers[d.floor].add(door)
      const k = deviceStates()[d.id]?.on ? 1 : 0
      const move = (at: number) => (door.scale.y = 1 - at * 0.91) // rolled up
      move(k)
      moving.set(d.id, { at: k, to: k, move })
      continue
    }
    // what hangs on a wall may hang outside of it
    if (plain && [-0.8, 0.8].every((off) => indoorsAt(d.floor, ...turned(x, z, d.turn, [0, off])))) continue
    if (d.kind === 'bulb') {
      bulb(d, x, d.y + 0.24, z, w / 2)
      continue
    }
    const leaf = d.door && leaves.get(d.door)
    if (leaf) {
      const s = new Solid()
      fill(s, parts(d.kind, w, h, deep), 0, 0, 0, 0)
      const [mesh, ink_] = s.build(faces, lines) as [T.Mesh, T.LineSegments]
      mesh.add(ink_)
      mesh.position.set(Math.hypot(x - leaf.position.x, z - leaf.position.z), d.y - leaf.position.y, 0)
      named(mesh, d.id)
      leaf.add(mesh)
      continue
    }
    const own = parts(d.kind, w, h, deep)
    if (home && d.kind === 'computer' && w <= deep) {
      const s = new Solid()
      fill(s, own, x, d.y, z, d.turn)
      const [mesh, ink_] = s.build(faces, lines) as [T.Mesh, T.LineSegments]
      mesh.add(ink_)
      named(mesh, d.id)
      layers[d.floor].add(mesh)
      carried.set(d.id, mesh)
      continue
    }
    for (const [u, v] of d.spots ?? [d.at]) fill(gear[d.floor].solid, own.filter((p) => p.tone !== 'glow'), u, d.y, v, d.turn)
    glassOf(d, own)
    if (d.kind === 'thermostat' || d.kind === 'display' || d.kind === 'grill') panel(d, own, x, d.y, z, d.turn)
    if (d.kind === 'cast') {
      // what it plays shows on the TV it is plugged into
      const [tv] = settled(original(plan), plan).filter((t) => (t.kind === 'screen' || t.kind === 'television') && t.layer === d.floor).sort((a, b) => Math.hypot(a.x - x, a.z - z) - Math.hypot(b.x - x, b.z - z))
      const shown = tv && panel(d, parts(tv.kind, tv.w, tv.h, tv.d, 0, undefined, tv.as), tv.x, tv.y, tv.z, tv.turn)
      if (shown) hanging.push({ ...shown, key: tv.key })
    }
    if (d.kind === 'computer' && w > deep) {
      const pc = buildPc(d, [w, h, deep])
      layers[d.floor].add(pc.root)
      pcs.push(pc)
    }
    gear[d.floor].ends.push([gear[d.floor].solid.size, d.id])
    if (d.kind === 'light') {
      const [fx, fz] = turned(x, z, d.turn, [0, 0.03])
      bulb(d, fx, d.y + h / 2, fz, w / 2 - 0.13, true)
    }
  }
  for (const k of FLOORS) {
    const [mesh, ink_] = gear[k].solid.build(faces, lines) as [T.Mesh, T.LineSegments]
    mesh.userData.ends = gear[k].ends
    layers[k].add(mesh, ink_)
  }
  // ---------- what the lamps shine on ----------
  const lamps: Lamp[] = (plain ? [] : DEVICES).filter((d) => d.kind === 'fan' || d.kind === 'light' || (FIXTURES as readonly string[]).includes(d.kind)).map((d) => ({
    id: d.id, floor: d.floor, power: POWER[d.kind] ?? 1, y: d.y + (d.kind === 'chandelier' ? 1.3 : 0.2),
    // those on a wall shine from a little in front of it
    spots: (d.spots ?? [d.at]).map((at) => (d.kind === 'light' || d.kind === 'sconce' || d.kind === 'vanitybar' ? turned(at[0], at[1], d.turn, [0, 0.4]) : at)),
  }))
  const lamplit = lamps.length ? lamplight(house, lamps) : null
  /** In the evening the lamps are most of the light there is; by day one hardly sees that they are on. */
  function shine(states: States) {
    if (!lamplit) return
    const plain = new T.Color(1, 0.96, 0.9) // eyes get used to warm light
    const much = 0.3 + 0.62 * daylight().dark
    lamplit.set(new Map(lamps.map(({ id }) => {
      // the mix of its bulbs
      const own = bulbsOf(id)
      const c = new T.Color(0, 0, 0)
      for (const s of own.map((b) => states[b])) if (s?.on) c.add(new T.Color(css(s.color)).lerp(plain, 0.45).multiplyScalar(((s.level ?? 100) / 100) * much / own.length))
      return [id, c] as const
    })), (id) => openDoors()[id] ?? !!states[id]?.on)
  }
  function devices(states: States) {
    for (const [id, material] of bulbs) {
      const s = states[id]
      material.emissive.set(css(s?.color)).multiplyScalar(s?.on ? 0.45 + 0.0055 * (s.level ?? 100) : 0)
      if (material.userData.warm) material.emissive.multiply(material.userData.warm)
    }
    shine(states)
    for (const d of DEVICES) if (moving.has(d.id)) moving.get(d.id)!.to = states[d.id]?.on ? 1 : 0
    paint(states)
  }
  let dusk = daylight().dark
  function tick(seconds: number) {
    if (Math.abs(daylight().dark - dusk) > 0.03) {
      dusk = daylight().dark
      devices(deviceStates())
    }
    paint(deviceStates()) // for the clock
    for (const p of pcs) p.tick(seconds)
    const open = openDoors()
    for (const d of DOORS) moving.get(d.id)!.to = open[d.id] ? 1 : 0
    let any = false
    for (const m of moving.values()) {
      if (m.at === m.to) continue
      any = true
      // a late picture is no reason to skip most of the way
      m.at += Math.sign(m.to - m.at) * Math.min(Math.abs(m.to - m.at), Math.min(seconds, 0.034) * 1.6)
      m.move(m.at * m.at * (3 - 2 * m.at)) // starts and stops gently
    }
    if (!shut) lamplit?.work(3) // nobody sees into it from outside
    return any
  }
  devices(deviceStates())

  // ---------- cables ----------
  const cables = new T.Group()
  const cable = new T.MeshBasicMaterial({ color: palette.red })
  let lifted = 0
  const string = () => {
    cables.children.forEach((c) => (c as T.Mesh).geometry.dispose())
    cables.clear()
    if (!layers.base.visible) return
    const runs = HOUSE.cables.flatMap((turns) => {
      if (!layers[turns[0][0]].visible) return []
      const corners = turns.map(([floor, x, z, y]) => new T.Vector3(x, y + lifted * RISE[floor], z))
      return corners.slice(1).flatMap((c, k) => (c.distanceTo(corners[k]) > 0.01 ? [new T.TubeGeometry(new T.LineCurve3(corners[k], c), 1, 0.09, 6)] : []))
    })
    if (runs.length) cables.add(new T.Mesh(mergeGeometries(runs), cable))
    runs.forEach((r) => r.dispose())
  }

  const root = new T.Group()
  root.add(...LAYERS.map((k) => layers[k]), cables, indoors)
  /** The open door whose doorway one looks through: how else would one shut it, with the door itself out of the way? */
  function doorway(ray: T.Raycaster): string | null {
    const [from, way] = [root.worldToLocal(ray.ray.origin.clone()), ray.ray.direction.clone().transformDirection(root.matrixWorld.clone().invert())]
    let [found, close] = [null as string | null, Math.min(ray.far, 7.5)]
    for (const d of DOORS) {
      if (!openDoors()[d.id]) continue
      const [ux, uz] = turned(0, 0, d.closed, [1, 0])
      const across = way.x * uz - way.z * ux
      if (Math.abs(across) < 0.2) continue
      const t = ((d.x - from.x) * uz - (d.z - from.z) * ux) / across
      if (t < 0 || t > close) continue
      const [x, y, z] = [from.x + way.x * t, from.y + way.y * t, from.z + way.z * t]
      const u = (x - d.x) * ux + (z - d.z) * uz
      if (u > 0 && u < d.width && y > d.y && y < d.y + d.high) [found, close] = [d.id, t]
    }
    return found
  }
  return {
    root,
    lamplit,
    devices,
    tick,
    spread(feet) {
      lifted = feet
      for (const k of LAYERS) layers[k].position.y = feet * RISE[k]
      string()
      together(lifted === 0 && LAYERS.every((k) => layers[k].visible))
    },
    show(shown) {
      for (const k of LAYERS) layers[k].visible = !!shown[k] || !!(k !== 'ground' && k !== 'roofs' && marked[k])
      string()
      together(lifted === 0 && LAYERS.every((k) => layers[k].visible))
    },
    shell(on) {
      if (on === shut) return
      shut = on
      for (const w of windows) w.material = on ? blank : glass
      for (const k of FLOORS) furniture[k].visible = !on
    },
    seenFrom(feet) {
      lines.opacity = 0.7 - 0.3 * Math.max(0, Math.min(1, (feet - 50) / 130))
      for (const k of FLOORS) furniture[k].visible = !shut && feet < 260 // nobody sees through a window from there
    },
    within(on) {
      indoors.visible = on
    },
    furnish,
    moveIn,
    mow: (raw) => mow(settled(raw, plan)),
    light,
    raise,
    move(item) {
      const p = pieces.get(item.key)
      if (!p) return
      furniture[item.layer].add(p.group)
      settle(p.group, item)
      for (const h of hanging) if (h.key === item.key) hang(h, item)
    },
    mark,
    pickItem(ray) {
      root.updateMatrixWorld()
      const [hit] = ray.intersectObjects(FLOORS.filter((k) => layers[k].visible).map((k) => furniture[k]), true)
      let o: T.Object3D | null = hit?.object ?? null
      while (o && !o.userData.item) o = o.parent
      return o ? { key: o.userData.item as string, at: hit.point } : null
    },
    pick(ray, near = 0) {
      if (!root.visible) return null // it waits somewhere under one's feet for as long as one is far away
      root.updateMatrixWorld()
      const seen: T.Object3D[] = LAYERS.filter((k) => layers[k].visible).flatMap((k) => layers[k].children.filter((c) => c instanceof T.Mesh && c.visible && c.material !== glass && c.material !== blank))
      const at = () => {
        const [hit] = ray.intersectObjects(seen, true)
        const ends = hit?.object.userData.ends as [number, string][] | undefined // many devices in one mesh, one after another
        return ends?.find(([last]) => hit.faceIndex! < last)?.[1] ?? (hit?.object.userData.device as string | undefined) ?? null
      }
      const exact = at()
      if (exact || !near) return exact ?? doorway(ray)
      // most of them are small: take the one closest to the middle of the view, if it is in sight
      const [from, ahead] = [ray.ray.origin.clone(), ray.ray.direction.clone()]
      const close = DEVICES.map((d) => ({ d, to: root.localToWorld(new T.Vector3(d.at[0], d.y + (carried.get(d.id)?.position.y ?? 0) + (d.size ?? SIZES[d.kind] ?? [0, 0])[1] / 2, d.at[1])).sub(from) }))
        .filter(({ d, to }) => !d.span && !d.door && to.length() < ray.far)
        .map(({ d, to }) => ({ d, to, off: ahead.angleTo(to) }))
        .filter(({ d, to, off }) => off < near + (d.kind === 'fan' ? 0.8 / to.length() : 0))
        .sort((a, b) => a.off - b.off)
      let found: string | null = null
      for (const { d, to } of close.slice(0, 3)) {
        ray.set(from, to.normalize())
        const id = at()
        if (id !== d.id && DEVICES.find((o) => o.id === id)?.group !== d.id) continue
        found = d.id
        break
      }
      ray.set(from, ahead)
      return found ?? doorway(ray)
    },
    dispose() {
      round = NaN
      root.traverse((o) => {
        if (!(o instanceof T.Mesh || o instanceof T.LineSegments)) return
        o.geometry.dispose()
        for (const m of [o.material].flat() as T.Material[]) m.dispose()
      })
      frames.forEach((m) => m.dispose())
      paintedYard?.dispose()
      panels.forEach((p) => p.map.dispose())
      lamplit?.dispose()
    },
  }
}
