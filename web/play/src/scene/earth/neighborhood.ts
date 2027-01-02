/**
 * The world: hills, streets and houses out of the map, streamed a tile at a time ahead of whoever goes there and let go of
 * behind them. It has no edge. Every tile is built in feet from its own corner, and the middle of the scene moves along with the
 * player, so that numbers stay small and a street a thousand miles away is as steady as the one at home.
 * What nobody has drawn yet is a sketch in soft ink. Houses with a blueprint are built the same way as the home.
 */
import * as T from 'three'
import { joined, PIECE, ROW } from '@/rules/earth/joined'
import { unpacked } from '@/rules/earth/hills'
import type { Held, Lot, Where, WorldTile } from '@/rules/base/answers'
import type { Made } from '@/rules/home/credit'
import { type Car, leanOf, parked } from '@/rules/play/drive'
import { moved } from '@/rules/things/bodies'
import { fits, onWheels, specOf } from '@/rules/things/cars'
import { drives, rideOf, OWN_PAINT } from '@/rules/things/vehicles'
import { leaving } from '@/rules/earth/keeping'
import { addDoors } from '@/rules/home/doors'
import type { Fun } from '@/rules/earth/fun'
import type { Stand } from '@/rules/space/flight'
import { type Part, type Tone } from '@/rules/home/furniture'
import { sides as sidesOf, step } from '@/rules/base/geo'
import { bared } from '@/rules/home/dig'
import { HOME, type House, inside, raise, rect, turned } from '@/rules/home/house'
import { isBed } from '@/rules/things/garden'
import { EMPTY, furnish, original, stood } from '@/rules/home/layout'
import { DRAWING, type Plan, type Point } from '@/rules/home/plan'
import { agreed, AROUND, type Flat, flatten, reaches, type Grade, type Lattice, margin, onFlat, plotOf, terraced, wayTo } from '@/rules/earth/grading'
import type { Square } from '@/engine/paint/squares'
import { made } from '@/engine/paint/finishes'
import { boxesOf, footingOf, propped } from '@/rules/earth/footing'
import { piece, type Piece } from '@/rules/earth/roads'
import { type Crossing, lightTime, ROUND } from '@/rules/earth/signals'
import { type Area, area, type Building, type Grid, middle, type Road } from '@/rules/earth/tile'
import { clearOf } from '@/rules/base/push'
import { addDecks, addGround, addLot, hollowOut, housesHere, landBy, dropLot, moveLot, type Spot } from '@/rules/play/walk'
import { call } from '@/state/live'
import { asking, hillsUrl, LAID, tileUrl } from '@/state/ahead'
import { type Afar, afarPaints, buildAfar } from '@/scene/homes/afar'
import { buildModel, type Model, seal } from '@/scene/homes/model'
import { frontDoor } from '@/rules/home/walks'
import { nearestRoad, rough, sortedOf } from '@/rules/base/rough'
import { under as underAny } from '@/rules/base/under'
import { topOf } from '@/rules/earth/modeled'
import { highOf, isPlain } from '@/rules/earth/styles'
import { farFrom, type Guest, guestOf, hide } from '@/scene/homes/guests'
import { startPending, type Step } from '@/scene/homes/pending'
import { LAMP, type Drawn, type Hull, type Paint, type Share } from './sketch'
import { SMALL } from '@/engine/base/machine'
import { soil as earthy, type SoilKind } from '@/engine/paint/soil'
import { slim } from '@/engine/render/slim'
import { type Box, startSkyline, type Wedge, wedgeOf, within } from '@/engine/render/skyline'
import { stoneAt } from '@/rules/earth/climate'
import { earthAt } from '@/rules/space/flight'
import { type Arrival, travelling } from '@/game/portal'
import { theQuilt } from './quilt'
import { startSketcher } from './sketcher'
import { GROUND } from './grass'
import { buildGround } from './ground'
import type { Plot } from '@/rules/home/plots'
import { me, nest } from '@/state/me'
import { keep, recall } from '@/state/seen'
import { inTurn } from '@/engine/base/turns'
import { ACROSS, CELL, showTile, stage, SOILS, detailed, footShadow, grounded, landAt, landFrom, layer, layLand, levelLand, movedOn, patchLand, lift, prop, shiftLand, snowLies, snowy, stands, yields, TRAFFIC, soil, soilMap, stoneTint, standing } from './land'
import { quality } from '@/engine/render/quality'
import { coated, type Corner, meshOf, finePen, mix, neon, pen, PRIMER, WORLD, Solid, type Theme } from '@/engine/paint/solid'
import { COVERED, SNOWED } from '@/scene/homes/pieces'
import type { Cover } from '@/rules/earth/what'
import { CAR_PAINT, fabric, LOTS, OUTSIDE, paintsOn, pick, stuff, tint } from '@/engine/paint/tints'

const NEAR = 2000 // feet, for loading a tile
/** Strips that are soon less than a dot wide, and would come and go from dot to dot. From so many feet on they get fainter, until they are gone. */
const FADES: Partial<Record<Paint, [from: number, to: number]>> = { joint: [10, 50], edge: [10, 50], rim: [12, 60], bound: [25, 110], kerb: [50, 200] }
/** What lies on the ground in strips, a third of all the ground there is, and from how many feet on it isn't drawn. At the sides of a picture that is further than what FADES goes by. */
const NARROW: Partial<Record<Paint, number>> = { joint: 85, edge: 85, dash: 700, mark: 700, tie: 700, kerb: 340 }
const FAR = 3200 // and for letting go of it
const SOON = 12 // seconds ahead, for loading what someone is on the way to
const [CALL, LEAVE, ATONCE] = [110, 300, 4] // feet: from where on a house has rooms and until when, and how many do
const LONGEST = 60_000 // milliseconds for an answer, before it is asked for once more
const PAST = 250 // feet into the next tile, before the middle of the world moves there

export type Parked = { car: Car; group: T.Group; /** To be called when it was put somewhere else. */ moved: () => void; /** Has it drawn for whoever is so many feet away. */ seen: (far: number) => void; /** Whether someone is driving it, as another thing is drawn for it then. */ away: boolean }
/** What a map shows of a tile. at: its corner in the scene. */
/** A lot, and who is there. */
export type Owned = Plot & { acres: number; whose: 'mine' | 'neighbor' | 'empty'; /** The player it belongs to, if any. mine is also the lot of whoever one lives with. */ of: string | null; /** When they claimed it, in seconds. */ since?: number; /** Whose work the home on it is. */ made?: Made; /** The home that Exoverse put there. The lot is free. */ unclaimed?: string }
export type Chart = { name: string; at: Point; buildings: Building[]; roads: Piece; /** With those of the next tiles that come close. */ ways: Road[]; areas: Area[]; fun: Fun; plots: Plot[]; tones: number[]; /** Its street lamps. */ posts: Point[]; /** Those with lights or signs. */ crossings: Crossing[] }
export type Neighborhood = {
  root: T.Group
  /** The tiles that are here now, for maps and traffic. */
  charts: () => Chart[]
  /** Another car that looks like a parked one, but with wheels that turn. */
  rig: (car: Car) => Rig
  /** The color a car has. */
  colorOf: (car: Car) => T.Color
  /** A small thing in the ink of everything else. Those of the same name share one drawing. */
  /** The raised beds of the houses that were built. */
  beds: () => { key: string; x: number; y: number; z: number; w: number; d: number; turn: number }[]
  /** The furniture in them. */
  things: () => { key: string; kind: string; x: number; y: number; z: number; w: number; d: number; h: number; turn: number }[]
  thing: (name: string, draw: (s: Solid, tone: (k: number) => T.Color) => void) => T.Group
  /** From 0 for green grass to 1 for snow on it. */
  snow: (k: number, /** That it never goes away there. */ packed?: boolean) => void
  /** How dark it is, from 0 to 1, for what shines by itself. */
  dusk: (k: number) => void
  /** Puts the hills where someone is. Costs next to nothing until they are somewhere else. */
  land: (x: number, z: number) => void
  /** Leaves out what can't be seen from there; or nothing, for nobody in particular. */
  cull: (eyes: T.PerspectiveCamera | null, /** For whoever only looks at houses, and never goes into one. */ shells?: boolean) => void
  /** How high the highest building there is, so far around a spot, or 0. */
  roof: (x: number, z: number, around: number, /** Up to where some of a house still counts, less and less of it. */ fades?: number) => number
  /** Where a spot so high above the ground ends up when it keeps `room` feet away from every wall, and how far it is from the nearest one then: less than nothing if there is no way out. */
  apart: (x: number, up: number, z: number, room: number) => { x: number; z: number; off: number }
  /** Whether a tower stands between a spot on the ground and the eyes. */
  hides: (spot: T.Vector3, eye: T.Vector3) => boolean
  /** Loads what is near a spot or will be soon at this speed, and lets go of what is far from it. */
  at: (x: number, z: number, vx?: number, vz?: number) => void
  /** How much of what is around a spot is here and drawn. */
  /** within: how many feet of it somebody will see. */
  arrival: (x: number, z: number, within?: number) => Arrival
  /** Fetches no more than what is so many feet away. The title sees next to nothing of the street, so it needn't wait for it. */
  only: (feet: number) => void
  /** Whether a spot is inside a building of the map. */
  built: (x: number, z: number) => boolean
  /** Whether there is water at a spot. */
  wet: (x: number, z: number) => boolean
  /** Moves the middle of the world along with someone when they are well into another tile. Returns what to take off every position, or null. */
  follow: (x: number, z: number) => Point | null
  /** Makes a tile the middle of the world right away. */
  jump: (e: number, s: number, /** Without anything of what was here. */ afresh?: boolean) => void
  /** Where something in the scene is in the world, and the other way around. */
  where: (x: number, z: number) => Where
  scene: (w: Where) => Point
  /** The middle of the house that stands on a lot, once it is there, and otherwise of the lot. */
  dwelling: (w: Where) => Point
  /** That house itself, and where it stands in the scene; nothing as long as it isn't there. */
  dwelt: (w: Where) => { house: House; spot: Spot } | null
  /** The way north, in radians clockwise from the back of the plan. */
  north: () => number
  /** Where the home stands in the scene now. */
  home: () => Spot
  /** Where on the earth all of this is, once that is known. */
  stand: () => Stand | null
  /** Steps east and south of the home's tile, with parts of one. */
  over: (x: number, z: number) => [e: number, s: number]
  /** The sides of the tile in the middle. */
  sides: () => [east: Point, south: Point]
  /**
   * For whoever sees the map of it as well (quilt.ts): only tiles that are done stand there, each comes and goes as a whole, and none is let
   * go of before the map lies on it again. on: whether any should. Says whether it changed. Nobody calls it who walks.
   */
  stage: (on: boolean, seconds: number) => boolean
  /** Opens the doors of a shop that has a room behind them now, or shuts them. */
  openShop: (id: number, on: boolean) => void
  /** Takes the buildings away whose middle is in one of these circles, as the server does for what stands there for everybody. Nothing: all of them are back. */
  vacate: (room: { at: Where; turn: number; clear: [x: number, z: number, r: number][] } | null) => void
  /** Has all of it stand there again. */
  unstage: () => void
  /** Whether the tile at a spot stands there, among the map. */
  stands: (x: number, z: number) => boolean
  /** How many feet around a spot everything is here and drawn, the hills as well. */
  reach: (x: number, z: number) => number
  /** Every car there is, by its key. */
  cars: Map<string, Parked>
  park: (car: Car) => Parked
  tow: (key: string) => void
  /** Leaves a car where someone drove it, wherever it came from. */
  keep: (key: string) => void
  /** Puts the drawing of a car where the car is. */
  settle: (key: string) => void
  /** Draws a tile again, with what has changed on it. */
  redo: (e: number, s: number) => void
  /** Asks again whose the lots around here are. */
  asked: () => Promise<void>
  /** The color of a part of some furniture. */
  color: (tone: Tone, shade: (k: number) => T.Color) => T.Color
  /** Whether a spot so high above the ground is in a home from the Editor. The buildings of the map leave those out. */
  housed: (x: number, up: number, z: number) => boolean
  /** The lot at a spot, with its outline in the scene. */
  plot: (x: number, z: number) => Owned | null
  /** The front door of the house on a spot, in the scene, and the way out of it. sure: no better answer is on its way. */
  front: (x: number, z: number) => Front | null
  /** Colors every lot, or leaves the ground as it is. */
  tellLots: (on: boolean) => void
  /** Waits until it is known how high the land is there, and says so; nothing where it isn't laid out that far. */
  firm: (at: Where) => Promise<number | null>
  /** Where else the land has to be level: feet to the sides and to the front of a spot. */
  level: (pads: Pad[]) => void
  /** Takes the ground away in some shapes, each as it lies around a spot that is turned so far. */
  dig: (all: { at: Where; turn: number; outline: Point[] }[]) => void
  /** The other houses with a blueprint that are near. */
  models: () => Model[]
  /** Has the houses around somebody on foot be more than their fronts. */
  visit: (x: number, z: number) => void
  /** Whether a spot is inside one of them, or of those with a blueprint. */
  within: (x: number, z: number) => boolean
  dispose: () => void
}

export type Front = { x: number; z: number; out: Point; sure: boolean }
/** high: for the top of a mountain, which the heights of the land are too coarse for. */
export type Pad = { at: Where; turn: number; half: number; deep: number; high?: number }
export type Rig = { root: T.Group; /** Puts it where its car is. */ pose: (car: Car, seconds: number, speed: number) => void }
/** on: where it stands. model: all of it, for as long as somebody is close, and otherwise afar. off: nobody waits for it any more. */
type Yard = { id: string; built?: number; house: House; spot: Spot; on: T.Group; model: Model | null; afar: Afar | null; far: number; busy?: boolean; off?: boolean; /** Nobody gets in, and there is nothing in it: see seal in homes/model.ts. */ shut?: boolean; /** For one that was a sketch, and will be again: its building, and the level it stands on. */ guest?: Guest & { b: Building; high: number } }
type Loaded = { e: number; s: number; /** What it was drawn from: see looksOf. */ of: string; root: T.Group; /** To be called when it was moved or something was added. */ moved: () => void; inks: T.Object3D[]; /** What lies on the ground, how high the land in each square of it ends, and from how far on nobody sees it. */ paint: { mesh: T.Mesh; squares: Square[]; high: Float64Array; most: number }[]; buildings: Building[]; areas: Area[]; posts: Point[]; plots: Plot[]; held: Held[]; /** The homes on free lots. */ free: WorldTile['lots']; /** Which homes stand there, and how. */ stand: string; tones: number[]; roads: Piece; fun: Fun; crossings: Crossing[]; cars: string[]; yards: Yard[]; ways: Road[]; shares: Map<number, Share>; /** The doors of its shops: see Drawn. */ shut: Map<number, Share>; /** What stands in for homes that are still being built: see Drawn. */ before: Drawn['before']; /** The meshes of each block, faces and lines. */ pairs: T.Object3D[][]; /** What its buildings hide, and how high each ends by the land as it was when somebody last looked. */ hulls: (Hull & { top: number; far: number; /** The middle of it on its tile, and how far its corners are from there. */ mid: Point; wide: number; /** Where its tile is. */ at: T.Vector3 })[]; /** The same for what is in each block. */ boxes: (Box & { tall: number })[]; /** By which land that was: see layer in land.ts. */ laid: number; sides: [Point, Point]; /** Whether every house on it is drawn. */ done: boolean; /** How much of it one sees, from 0 to 1, among the map. */ shown: number; /** To be let go of, once nobody sees it any more. */ leaves?: true; /** What its streets do to the land, and by what land that was reckoned. */ worked: Worked | null; by: string }
type Worked = Pick<Grade, 'much'> & Pick<Lattice, 'across' | 'down'> & { /** How far the streets are above the land as it was when they were worked out, or below it. When that is measured better they come along until they are redone: held at their old height they would stand there as dikes. */ rise: Float32Array; /** The land as it was then, and where it has to stay. */ high: Float32Array; held: Uint8Array; /** Its first corner, counted from that of the lattice. */ i: number; j: number }

const LEVEL_PART = plotOf(HOME)
const CONCRETE = made('concrete', '#b7b2a8', { wear: 1 })
/** What there is to see of the ground up close: see paint/soil.ts. */
const MADE_OF: { [K in Paint]?: SoilKind } = { lawn: 'turf', verge: 'turf', sand: 'sand' }
/** How many homes are built at the same time. */
const ABREAST = 2
/** From how many feet on a home is there with its rooms, doors and furniture, and from how many on it is only what one sees from afar: some way apart, or whoever walks up and down there would have it built over and over. */
const [WHOLE, AFAR] = SMALL ? [200, 320] : [300, 440]
/** From how many feet on a car is drawn with a tenth of its triangles. */
const PLAIN = 170
/** From how many feet on a building hides too little to ask about it. */
const HIDES_TO = 900
/** What is tall enough to hide a street from whoever looks down on a town, by tile, and from how many feet on it is. */
const towers = new WeakMap<object, Building[]>()
const TALL = 45
const boxes = new WeakMap<Building, [x0: number, z0: number, x1: number, z1: number]>()
function boxOf(b: Building) {
  let box = boxes.get(b)
  if (!box) { const [xs, zs] = [0, 1].map((k) => b.outline.map((p) => p[k])); boxes.set(b, (box = [Math.min(...xs), Math.min(...zs), Math.max(...xs), Math.max(...zs)])) }
  return box
}
/** How high it goes up. A real one as far as whoever drew it says, whatever the map thinks. */
const tallOf = (b: Building) => Math.max(highOf(b), b.made ? topOf(b.made) : 0)
export function buildNeighborhood(theme: Theme, grid: Grid | null, changed: () => void): Neighborhood {
  const palette = WORLD[theme]
  const [paper, ink] = [palette.paper, palette.ink].map((c) => new T.Color(c))
  const tone = (k: number) => mix(paper, ink, k)
  const root = new T.Group()
  let gone = false
  /** The tile in the middle, and its sides. Tiles get narrower towards the poles, so they are always laid out from the one that matters. */
  let [oe, os] = [0, 0]
  const { corner } = grid ?? { corner: [-800, -800] as Point }
  let { east, south } = grid ?? { east: [1600, 0] as Point, south: [0, 1600] as Point }
  const place = (e: number, s: number): Point => [corner[0] + (e - oe) * east[0] + (s - os) * south[0], corner[1] + (e - oe) * east[1] + (s - os) * south[1]]
  /** Which tile a spot of the scene is on, in steps from the home's, with the part of it that lies behind. */
  const over = (x: number, z: number): [e: number, s: number] => {
    const [dx, dz] = [x - corner[0], z - corner[1]]
    const k = 1 / (east[0] * south[1] - east[1] * south[0])
    return [oe + (dx * south[1] - dz * south[0]) * k, os + (dz * east[0] - dx * east[1]) * k]
  }
  let earth: Stand | null = null
  const spotted = grid && call<Stand>('GET', '/api/world/spot').then((s) => {
    earth = s
    if (spaced) return
    // it began far from the home, before anybody knew how wide a tile is there
    ;[east, south] = exact(oe, os) ?? [east, south]
    spaced = stale = sudden = true
  }, (e: Error) => console.warn(e.message))
  /** How wide a tile is, which is less the further it is from the equator. */
  const exact = (e: number, s: number) => {
    const t = earth && step(earth.tile, e, s)
    return t ? sidesOf(t, earth!.turn) : null
  }
  const home = (): Spot => {
    const [x, z] = place(0, 0)
    return { x: x - corner[0], z: z - corner[1], turn: 0 }
  }
  const tiles = new Map<string, Loaded | 'coming'>()
  const loaded = () => [...tiles.values()].filter((t): t is Loaded => t !== 'coming')
  const spotOf = (t: Loaded, y: Yard): Spot => {
    const [x, z] = place(t.e, t.s)
    return { x: x + y.spot.x, z: z + y.spot.z, turn: y.spot.turn }
  }

  // ---------- what lies on the ground: painted in passes, one over the other, right after the grass ----------
  const paint = (color: T.Color, order: number) => ({ order, material: new T.MeshLambertMaterial({ color, side: T.DoubleSide, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -20 }) })
  const hue = (k: keyof (typeof OUTSIDE)['light']) => new T.Color(OUTSIDE[theme][k])
  const hidden = <P extends { material: T.Material }>(p: P) => { p.material.visible = false; return p }
  const lotPaint = (i: number) => {
    const p = paint(new T.Color(LOTS[i]), -18.5)
    return Object.assign(p, { material: Object.assign(p.material, { transparent: true, opacity: 0.5, visible: false }) })
  }
  const PAINT = { lawn: paint(new T.Color('#7cb043'), -28), rim: paint(new T.Color('#3a4a2c'), -27.5), bound: paint(new T.Color('#e2d3ac'), -27.4), line: hidden(paint(new T.Color('#fff3c4'), -18.4)), lot0: lotPaint(0), lot1: lotPaint(1), lot2: lotPaint(2), lot3: lotPaint(3), lot4: lotPaint(4), sand: paint(new T.Color('#dcc592'), -26), parking: paint(new T.Color('#8d8f93'), -25), bank: paint(new T.Color('#b79a6b'), -26.4), brink: paint(new T.Color('#6b5a45'), -26.2), water: paint(hue('water'), -26), court: paint(hue('court'), -26), verge: paint(new T.Color('#7cb043'), -24.6), drive: paint(hue('drive'), -24), edge: paint(new T.Color(palette.soft), -23), trail: paint(new T.Color('#c9b48c'), -22.5), tie: paint(new T.Color('#5f5148'), -22.5), walk: paint(hue('walk'), -22), kerb: paint(hue('kerb'), -21), road: paint(hue('road'), -20), joint: paint(new T.Color('#9c9698'), -21.5), dash: paint(new T.Color('#f0d684'), -19), mark: paint(new T.Color('#f3efe2'), -18.9), care: paint(new T.Color('#4d86bd'), -19.4), steel: paint(new T.Color('#b4bac4'), -19.6),
    // what grows there or lies there, under every street and path
    ...(Object.fromEntries(Object.entries(COVERED).map(([k, [color, order]]) => [k, paint(new T.Color(color), order)])) as Record<Exclude<Cover, 'lawn'>, ReturnType<typeof paint>>),
    // light that falls on the ground: added to what is there, so nothing is hidden by it
    glow: { order: -18, material: new T.MeshBasicMaterial({ color: '#2a2417', side: T.DoubleSide, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -20, blending: T.AdditiveBlending }) },
  }
  for (const [k, far] of Object.entries(FADES) as [keyof typeof PAINT, [number, number]][]) {
    // one over the other still goes by their order, and how dark the ink is there stays as it is
    Object.assign(PAINT[k].material, { blending: T.CustomBlending, blendSrc: T.SrcAlphaFactor, blendDst: T.OneMinusSrcAlphaFactor, blendSrcAlpha: T.ZeroFactor, blendDstAlpha: T.OneFactor })
    PAINT[k].material.userData.fades = far
  }
  // cars and boots keep a road clearer than a lawn
  for (const [k, much] of Object.entries({ lawn: 1.02, line: 0.9, sand: 0.9, bank: 0.95, brink: 0.6, trail: 0.85, parking: 0.55, water: 0.5, court: 0.9, drive: 0.8, walk: 0.75, kerb: 0.8, road: 0.48, verge: 1.02, ...SNOWED }) as [keyof typeof PAINT, number][]) snowy(PAINT[k].material, much)
  // nobody mows a cliff, or paves one
  for (const k of ['lawn', 'verge', 'sand', 'court', 'parking', 'drive'] as const) yields(PAINT[k].material)
  // and no meadow grows on one. Where the map says rock, the ground is drawn as rock where it is steep
  for (const k of Object.keys(COVERED) as Exclude<Cover, 'lawn'>[]) if (k !== 'pier') yields(PAINT[k].material)
  for (const k of ['road', 'parking', 'drive', 'walk'] as const) detailed(PAINT[k].material, 'road')
  detailed(PAINT.water.material, 'water')
  // light is added to what is there, and so is its haze: far off a pool of it would be a white disc
  PAINT.glow.material.userData.shines = true
  for (const k of Object.keys(PAINT) as (keyof typeof PAINT)[]) grounded(PAINT[k].material)
  const faces = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide })
  const lines = pen(0.8)
  const afars = afarPaints()
  const parkedFaces = snowy(faces.clone(), 0.8)
  for (const [k, kind] of Object.entries(MADE_OF)) earthy(PAINT[k as keyof typeof PAINT].material, kind)
  // houses, trees and lamps stand on one spot of the land each
  const [houseFaces, houseLines, houseShadow] = [faces.clone(), lines.clone(), footShadow()]
  detailed(snowy(houseFaces, 1), 'wall')
  for (const m of [houseFaces, houseLines]) stands(m, { on: 'foot' })
  // bridges hang between their banks
  const [spanFaces, spanLines, spanShadow] = [snowy(faces.clone(), 0.6), lines.clone(), footShadow('span')]
  for (const m of [spanFaces, spanLines]) stands(m, { on: 'span' })
  const painted = (what: Exclude<Paint, 'grass'>, { points, index, squares }: Drawn['flat'][Paint]) => {
    const g = new T.BufferGeometry().setAttribute('position', new T.BufferAttribute(points, 3))
    g.setAttribute('normal', new T.BufferAttribute(new Float32Array(points.length).map((_, i) => +(i % 3 === 1)), 3))
    g.setIndex(new T.BufferAttribute(index, 1))
    // programs.ts draws those one sees
    g.userData.squares = squares
    const mesh = new T.Mesh(slim(g), PAINT[what].material)
    mesh.renderOrder = PAINT[what].order
    if (!what.startsWith('lot')) mesh.layers.enable(GROUND)
    mesh.receiveShadow = true
    return mesh
  }
  const white = new T.Color('#f1f6fb')
  const ground = buildGround(hue('grass'), hue('meadow'), white)
  ground.mesh.layers.enable(GROUND)
  root.add(ground.mesh)
  const { x: yx, y: yz, width } = DRAWING
  /** Where the drawing of the home's own yard has its corner on a tile, if it is anywhere near. */
  const yardOn = (e: number, s: number): Point | null => (grid && Math.max(Math.abs(e), Math.abs(s)) < 2 ? [yx - grid.corner[0] - e * grid.east[0] - s * grid.south[0], yz - grid.corner[1] - e * grid.east[1] - s * grid.south[1]] : null)
  /** Moved in all around: the land reaches a little way under a lot, so that there is never a slit between them. */
  const smaller = (q: Point[], by: number) => {
    const turn = Math.sign(q.reduce((sum, [a, b], i) => sum + a * q[(i + 1) % q.length][1] - q[(i + 1) % q.length][0] * b, 0))
    const normal = (i: number): Point => { const [a, b] = [q[i % q.length], q[(i + 1) % q.length]]; const l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [(-(b[1] - a[1]) / l) * turn, ((b[0] - a[0]) / l) * turn] }
    return q.map(([x, z], i): Point => { const [[a, b], [c, d]] = [normal(i + q.length - 1), normal(i)]; const k = by / Math.max(0.4, 1 + a * c + b * d); return [x + (a + c) * k, z + (b + d) * k] })
  }
  let dug: Parameters<Neighborhood['dig']>[0] = []
  function cover() {
    const { x, z } = home()
    const pits = loaded().flatMap((t) => t.yards.filter((y) => y.house.PIT.length).map((y) => { const o = spotOf(t, y); return { far: Math.hypot(o.x - ground.mesh.position.x, o.z - ground.mesh.position.z), q: y.house.PIT.map((p) => turned(o.x, o.z, o.turn, p)) } })).sort((a, b) => a.far - b.far).map((o) => o.q)
    ground.open([...(Math.hypot(x, z) < 9000 ? [(HOME.plan.site.lot ? smaller(HOME.plan.site.lot, 1) : HOME.plan.site.grounds ? rect(yx, yz, width, width) : HOME.PIT).map(([u, v]): Point => [x + u, z + v])] : []), ...dug.map(({ at, turn, outline }) => { const o = scene(at); return outline.map((p) => turned(o[0], o[1], turn, p)) }), ...pits])
  }

  // ---------- hills ----------
  landBy(lift)
  type Piece_ = Float32Array | 'coming'
  const pieces = new Map<string, Piece_>()
  /** Those that are there, by number: a hill asks for them some hundred thousand times. */
  const quick = new Map<number, Float32Array>()
  const quickly = (i: number, j: number) => (i + 32768) * 65536 + j + 32768
  /** The one that was asked for last, as it mostly is the next one as well. */
  const latest = { i: NaN, j: NaN, all: null as Float32Array | null }
  const pieceAt = (i: number, j: number) => {
    if (i !== latest.i || j !== latest.j) { latest.all = quick.get(quickly(i, j)) ?? null; latest.i = i; latest.j = j }
    return latest.all
  }
  /** What the map of the world has, by piece, and how far in it is looked at: as deep as there is something all around, or a square that came sooner would stand out as a block. */
  const [COARSE, coarse_] = [32, new Map<number, Float32Array>()]
  let deep = 0
  /** Whether some of the land that is laid out goes by that. */
  let guessed = false
  let waited = 0
  /** One of them. A piece has a thousand, and whoever asks for the height of one house needs four. */
  function coarseAt(all: Float32Array, i: number, j: number, k: number) {
    if (!Number.isNaN(all[k])) return all[k]
    if (!earth) return 0
    // it is known to a yard every couple of hundred feet, so between those it is smoothed
    let sum = 0
    for (const [a, b] of [[-0.09, -0.04], [0.04, -0.09], [0.09, 0.04], [-0.04, 0.09]]) {
      const { lat, lon } = earthAt(earth, (i + (k % (COARSE + 1)) / COARSE + a) * PIECE, (j + Math.floor(k / (COARSE + 1)) / COARSE + b) * PIECE)
      sum += theQuilt().ground(lat, lon, deep) ?? earth.high
    }
    return (all[k] = sum / 4 - earth.high)
  }
  /** How deep the map is known all around there. */
  function depth(u: number, v: number) {
    if (!earth) return 0
    let least = Infinity
    for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) { const { lat, lon } = earthAt(earth, u + i * 1.5 * PIECE, v + j * 1.5 * PIECE); least = Math.min(least, theQuilt().depth(lat, lon)) }
    return least
  }
  function coarse(u: number, v: number) {
    guessed = true
    const i = Math.floor(u / PIECE), j = Math.floor(v / PIECE)
    const piece = quickly(i, j)
    let all = coarse_.get(piece)
    if (!all) coarse_.set(piece, (all = new Float32Array((COARSE + 1) ** 2).fill(NaN)))
    const a = (u / PIECE - i) * COARSE, b = (v / PIECE - j) * COARSE
    const m = Math.min(COARSE - 1, Math.floor(a)), n = Math.min(COARSE - 1, Math.floor(b))
    const p = a - m, q = b - n
    const k = n * (COARSE + 1) + m
    return (coarseAt(all, i, j, k) * (1 - p) + coarseAt(all, i, j, k + 1) * p) * (1 - q) + (coarseAt(all, i, j, k + COARSE + 1) * (1 - p) + coarseAt(all, i, j, k + COARSE + 2) * p) * q
  }
  /** The land as it was measured, by tiles and parts of tiles from the home's; as the map has it where nobody knows yet (joined.ts). */
  const bare = (u: number, v: number) => joined(u, v, pieceAt, coarse)
  /** A point of the lattice the land is laid out on. It only moves along with everything else, so what was cut to fit it goes on fitting. */
  const lattice = home()
  const laid = { x: NaN, z: NaN, home: '' }
  let stale = true
  /** Whether that is because all of it has moved, or something new stands there and wants its own ground at once, and not only because somebody measured it better. */
  let sudden: boolean | 'new' = true
  /** Land that is being worked out a few rows at a time, while the old one still lies there: all of it at once takes as long as ten pictures. */
  let coming: { x: number; z: number; x0: number; z0: number; flat: Flat[]; houses: Flat[]; height: (x: number, z: number) => number; high: Float32Array; row: number; /** By how many heights it has only moved on. What both of them have is known. */ on: [di: number, dj: number] | null; /** What has to be asked once more, as somebody's streets came in the meantime: from corner to corner, a row at a time. */ again: [i0: number, j0: number, i1: number, j1: number][] } | null = null
  let turns = 0
  let since_: number | null = null // when the first land was asked for
  let fresh_ = true // nobody has seen the land here yet, so it may be put anywhere at once
  let pads: Pad[] = []
  let colored = ''
  /** Colors that are being worked out, a few rows at a time, for the land that lies there or for the one that comes. */
  let coloring: { name: string; where: string; x: number; z: number; row: number; soils: Uint8Array; stone: readonly number[]; lived: Map<string, number> } | null = null
  const whereOf = (x: number, z: number) => `${x} ${z} ${corner[0] + oe} ${os}`
  /** Gives the ground its colors: lawns where people live, and further out what the map of the world has there. Whether they are ready. */
  function color(x: number, z: number, until: number, begin = true) {
    if (!earth) return true
    const wide = (CELL * ACROSS) / SOILS, where = whereOf(x, z)
    if (coloring?.where !== where) coloring = null
    if (!coloring) {
      if (!begin) return false
      const name = `${where} ${theQuilt().soils()} ${loaded().length}`
      if (name === colored) return true
      const { lat, lon } = earthAt(earth, ...over(x + wide * 64, z + wide * 64))
      coloring = { name, where, x, z, row: 0, soils: new Uint8Array(soil.length), stone: stoneAt(lat, lon), lived: new Map(loaded().map((t) => [nameOf(t.e, t.s), Math.min(1, t.buildings.length / 14)])) }
    }
    const { soils, lived } = coloring
    const k_ = 1 / (east[0] * south[1] - east[1] * south[0])
    // how lived in the tile is that the last one was on, as the next one mostly is as well
    let te = NaN, ts = NaN, much = 0
    for (; coloring.row < SOILS && performance.now() < until; coloring.row++)
      for (let i = 0, k = coloring.row * SOILS * 4; i < SOILS; i++, k += 4) {
        const dx = x + (i + 0.5) * wide - corner[0], dz = z + (coloring.row + 0.5) * wide - corner[1]
        const u = oe + (dx * south[1] - dz * south[0]) * k_, v = os + (dz * east[0] - dx * east[1]) * k_
        const { lat, lon } = earthAt(earth, u, v)
        if (!theQuilt().soil(lat, lon, soils, k)) { soils[k + 3] = 0; continue }
        // around houses someone waters it
        const e = Math.floor(u), s = Math.floor(v)
        if (e !== te || s !== ts) { much = lived.get(nameOf(e, s)) ?? 0; te = e; ts = s }
        soils[k + 3] = 255 * (1 - much)
      }
    return coloring.row === SOILS
  }
  /** Puts them on, if they are ready and for the land that lies there. */
  function wash() {
    const { x, y } = landFrom()
    if (coloring?.row !== SOILS || coloring.where !== whereOf(x, y)) return
    const [r, g, b] = coloring.stone
    stoneTint.value.setRGB(r / 255, g / 255, b / 255, T.SRGBColorSpace)
    soil.set(coloring.soils)
    soilMap.needsUpdate = true
    colored = coloring.name
    coloring = null
  }
  /** Only as much as it takes, or its neighbors would have to move. */
  const guestFlat = (o: Spot, g: NonNullable<Yard['guest']>): Flat => ({ key: `in ${g.b.id}`, x: o.x, z: o.z, half: g.half + margin(o.turn), deep: g.deep + margin(o.turn), turn: o.turn, soft: 22, high: g.high })
  const keyOf = (p: Pad) => `${p.at.e} ${p.at.s} ${Math.round(p.at.x)} ${Math.round(p.at.z)} ${Math.round(p.turn)} ${Math.round(p.half)} ${Math.round(p.deep)}`
  /** What the land is level under by now. */
  let settled = new Set<string>()
  /**
   * Whatever is new stands on level ground from the first picture on: the hill around it may take its time, but never comes through a floor.
   * What was there already only ever moves up or down, all of it at once.
   */
  function newly(all: Flat[], whole = false) {
    const some = all.filter((f) => f.key && !settled.has(f.key))
    if (whole) settled = new Set()
    for (const f of all) if (f.key) settled.add(f.key)
    return some.length ? (x: number, z: number) => some.some((f) => onFlat(f, x, z)) : undefined
  }
  /** Where the land is level for good: at home, and under what is famous. The streets go by it. */
  const grounds = (): Flat[] => {
    const from = home()
    return agreed([
      // the home stands level on its lot, and the yard falls away from it the way it really does
      { x: from.x + LEVEL_PART.x, z: from.z + LEVEL_PART.z, half: LEVEL_PART.half, deep: LEVEL_PART.deep, soft: 44, high: 0, gives: true },
      ...pads.map((p) => {
        const { at, turn, half, deep, high } = p
        const [cx, cz] = scene(at)
        // the top of a mountain needs a long way down, but whoever digs into the foot of a hill leaves a steep edge
        return { key: keyOf(p), x: cx, z: cz, half: half + margin(turn), deep: deep + margin(turn), turn, soft: 70, ...(high === undefined ? { easy: 240 } : { up: 520 }), high: high ?? bare(...over(cx, cz)) }
      }),
    ])
  }
  /** And under every house that is more than a sketch, which come and go. Those leave the street in front of them alone. */
  const lots = (): Flat[] => {
    const all = loaded().flatMap((t) => t.yards.map((y) => ({ y, o: spotOf(t, y) })))
    // in the same order whichever came first, or a street would settle anew each time it loads
    const homes = all.filter(({ y }) => !y.guest).sort((a, b) => (a.y.id < b.y.id ? -1 : 1)).map(({ y, o }) => lotFlat(y, o))
    return [...terraced(homes, grounds()), ...all.flatMap(({ y, o }) => (y.guest ? [guestFlat(o, y.guest)] : []))]
  }
  const lotFlat = (y: Yard, o: Spot): Flat => {
    const part = plotOf(y.house, o.turn)
    const [cx, cz] = turned(o.x, o.z, o.turn, [part.x, part.z])
    return { key: y.id, ...part, x: cx, z: cz, turn: o.turn, soft: 60, easy: 150, high: bare(...over(cx, cz)), gives: true }
  }
  /** What shows of a house below its floor, where the ground next to it is lower. */
  const footings = new Map<string, { root: T.Group; by: number }>()
  function unpin(stays = (_id: string, _by: number) => false) {
    for (const [id, f] of footings) {
      if (stays(id, f.by)) continue
      f.root.removeFromParent()
      for (const o of f.root.children) (o as T.Mesh).geometry.dispose()
      footings.delete(id)
    }
  }
  function underpin(x: number, z: number) {
    const homes = [grounds()[0], ...lots().filter((f) => f.gives)]
    const yards = new Map(loaded().flatMap((t) => t.yards.map((y) => [y.id, { house: y.house, at: spotOf(t, y) }] as const)))
    const all = [...propped(homes)].flatMap(([f, by]) => {
      const one = f === homes[0] ? { house: HOME, at: home() } : yards.get(f.key!)
      return one ? [{ ...one, id: f.key ?? 'home', by, high: f.high, far: Math.hypot(f.x - x, f.z - z) }] : []
    }).sort((a, b) => a.far - b.far)
    prop(all.flatMap(({ house, at, high }) => boxesOf(house, at, high)))
    unpin((id, by) => all.some((o) => o.id === id && Math.abs(o.by - by) < 0.05))
    for (const { id, house, at, by } of all) {
      let f = footings.get(id)
      if (!f) {
        const s = new Solid()
        // a foot further down than the land, which has to close around it
        for (const [a, b] of footingOf(house).sides) s.side(a, b, [-by - 1, -by - 1], [0.02, 0.02], CONCRETE)
        f = { root: new T.Group().add(...meshOf(s.arrays(), faces, lines)), by }
        footings.set(id, f)
        root.add(f.root)
      }
      f.root.position.set(at.x, 0, at.z)
      f.root.rotation.y = (-at.turn * Math.PI) / 180
      f.root.updateMatrixWorld(true)
    }
  }
  /** The height of the land at any spot before there were streets. */
  const plainOver = (flat: Flat[]) => {
    const per = 1 / (east[0] * south[1] - east[1] * south[0])
    // the same one each time, so it has to be read before the next is asked for
    const said = { h: 0, sure: false }
    return (a: number, b: number) => {
      const dx = a - corner[0], dz = b - corner[1]
      const h = bare(oe + (dx * south[1] - dz * south[0]) * per, os + (dz * east[0] - dx * east[1]) * per)
      if (reaches(flat, a, b)) return flatten(h, flat, a, b)
      said.h = h
      return said
    }
  }
  /** And with all that people did to it. */
  const landOver = (flat: Flat[], houses: Flat[], /** A tile whose land is known already, where nothing has changed since. */ by?: Loaded) => {
    const own_ = plainOver(flat)
    const w = by?.worked && by.by === groundOf(by.e, by.s) ? by.worked : null
    const known = { h: 0, sure: false }, per = 1 / (east[0] * south[1] - east[1] * south[0])
    const plain = (a: number, b: number) => {
      if (!w) return own_(a, b)
      const i = Math.round((a - lattice.x) / CELL) - w.i, j = Math.round((b - lattice.z) / CELL) - w.j
      if (i < 0 || j < 0 || i >= w.across || j >= w.down) return own_(a, b)
      const k = j * w.across + i
      known.h = w.high[k]; known.sure = !!w.held[k]
      return known
    }
    let last: Worked | null = null
    let [le, ls] = [NaN, NaN]
    return (a: number, b: number) => {
      const own = plain(a, b)
      let h = own.h, much = 0
      if (!own.sure) {
        const dx = a - corner[0], dz = b - corner[1]
        const e = Math.floor(oe + (dx * south[1] - dz * south[0]) * per), s = Math.floor(os + (dz * east[0] - dx * east[1]) * per)
        if (e !== le || s !== ls) { const t = tiles.get(nameOf(e, s)); last = t && t !== 'coming' ? t.worked : null; le = e; ls = s }
        if (last) {
          const i = Math.round((a - lattice.x) / CELL) - last.i, j = Math.round((b - lattice.z) / CELL) - last.j
          if (i >= 0 && j >= 0 && i < last.across && j < last.down) {
            const k = j * last.across + i
            much = last.much[k]
            h += last.rise[k] * much
          }
        }
      }
      return reaches(houses, a, b) ? flatten(h, houses, a, b, 1 - much, flat).h : h
    }
  }
  /** The corners of the land that a tile lies on, with some around it. */
  async function under(e: number, s: number, off = () => false): Promise<(Lattice & { held: Uint8Array; i: number; j: number }) | null> {
    const [x, z] = place(e, s)
    const all = [[0, 0], east, south, [east[0] + south[0], east[1] + south[1]]]
    const [x0, x1, z0, z1] = [Math.min(...all.map((p) => p[0])), Math.max(...all.map((p) => p[0])), Math.min(...all.map((p) => p[1])), Math.max(...all.map((p) => p[1]))]
    const [i, j] = [Math.floor((x + x0 - AROUND - lattice.x) / CELL), Math.floor((z + z0 - AROUND - lattice.z) / CELL)]
    const [across, down] = [Math.ceil((x + x1 + AROUND - lattice.x) / CELL) - i + 1, Math.ceil((z + z1 + AROUND - lattice.z) / CELL) - j + 1]
    const [ox, oz] = [lattice.x + i * CELL, lattice.z + j * CELL]
    const high = new Float32Array(across * down)
    const held = new Uint8Array(across * down)
    // a few rows at a time. All of it may have moved in between, and the lattice along with it, so where it lies is asked anew
    for (let row = 0; row < down;) {
      if (row) await pause()
      if (off()) return null
      const [x0, z0] = [lattice.x + i * CELL, lattice.z + j * CELL]
      const plain = plainOver(grounds().filter((f) => Math.hypot(f.x - x0 - (across * CELL) / 2, f.z - z0 - (down * CELL) / 2) < f.half + f.deep + wayTo(f) + (across + down) * CELL * 0.5))
      for (const began = performance.now(); row < down && performance.now() - began < 1.5; row++) for (let k = 0, n = row * across; k < across; k++, n++) {
        const { h, sure } = plain(x0 + k * CELL, z0 + row * CELL)
        high[n] = h
        held[n] = +sure
      }
    }
    const p = pieces.get(`${Math.floor((e + 0.5) / PIECE)} ${Math.floor((s + 0.5) / PIECE)}`)
    return { at: [ox - x, oz - z], across, down, high, held, i, j, ...((!p || p === 'coming' || fromSpace.has(p)) && { guess: true as const }), ...((!p || p === 'coming' || rough_.has(p)) && { early: true as const }) }
  }
  /** What the land of a tile was reckoned by. It is drawn again when that is not so any more: trees don't grow on a cliff that a better survey has found. */
  const numbers = new WeakMap<object, number>()
  let numbered = 0
  function groundOf(e: number, s: number) {
    const all = new Set<string>()
    for (const [a, b] of [[-0.15, -0.15], [1.15, -0.15], [-0.15, 1.15], [1.15, 1.15]]) {
      const [i, j] = [Math.floor((e + a) / PIECE), Math.floor((s + b) / PIECE)]
      const p = pieces.get(`${i} ${j}`)
      if (p && p !== 'coming' && !numbers.has(p)) numbers.set(p, ++numbered)
      all.add(`${i} ${j} ${p && p !== 'coming' ? numbers.get(p) : `- ${deep}`}`)
    }
    const [x, z] = place(e + 0.5, s + 0.5)
    const reach = Math.hypot(east[0] + south[0], east[1] + south[1]) / 2 + AROUND
    const flat = pads.filter((p) => { const [u, v] = scene(p.at); return Math.hypot(u - x, v - z) < reach + Math.hypot(p.half, p.deep) + (p.high === undefined ? 240 : 520) })
    // to the foot: the same spot is a hair off every time the scene has moved
    return `${[...all].join()} ${flat.map((p) => [p.at.e, p.at.s, p.at.x, p.at.z, p.turn, p.half, p.deep, p.high ?? '-'].map((v) => (typeof v === 'number' ? Math.round(v) : v)).join(' ')).join()}`
  }
  /** Waits for the hills of a tile, but not forever: without them it is drawn as if it were level, and once more later. */
  async function hilly(e: number, s: number, stop: AbortSignal) {
    for (let n = 0; n < 60 && !gone && !stop.aborted; n++) {
      const all = [[0, 0], [1, 0], [0, 1], [1, 1]].map(([a, b]) => [Math.floor((e + a) / PIECE), Math.floor((s + b) / PIECE)])
      for (const [i, j] of all) if (!pieces.has(`${i} ${j}`)) void fetchPiece(i, j)
      if (all.every(([i, j]) => pieces.get(`${i} ${j}`) !== 'coming')) break
      await new Promise((r) => setTimeout(r, 100))
    }
  }
  /** Works the streets of a tile that has just come into the land. */
  function pave(t: Loaded) {
    if (!t.worked || !Number.isFinite(laid.x)) return
    const { i, j, across, down } = t.worked
    const [x, z] = [lattice.x + i * CELL, lattice.z + j * CELL]
    const close = (f: Flat) => { const r = f.half + f.deep + wayTo(f); return f.x + r > x && f.z + r > z && f.x - r < x + across * CELL && f.z - r < z + down * CELL }
    patchLand([x, z, x + (across - 1) * CELL, z + (down - 1) * CELL], landOver(grounds().filter(close), lots().filter(close), t), fresh_ || travelling())
    if (coming) {
      // the land that is on its way has to know of them as well
      coming.height = landOver(coming.flat, coming.houses)
      const at = [x - coming.x0, z - coming.z0, x + (across - 1) * CELL - coming.x0, z + (down - 1) * CELL - coming.z0].map((v) => Math.max(0, Math.min(ACROSS - 1, Math.round(v / CELL))))
      coming.again.push(at as [number, number, number, number])
    }
    underpin(laid.x, laid.z)
  }
  /** Lays out the land around a spot, level under every house that is more than a sketch. */
  function settleLand(x: number, z: number) {
    if (!grid) return
    const base = lattice
    // always the same spots of the world, or the hills would tremble whenever this happens
    const [mx, mz] = [x - base.x, z - base.z].map((n) => Math.round(n / CELL) * CELL)
    ground.at(x, z, [base.x, base.z])
    if (coming && sudden) coming = null
    if (coming) {
      const { x0, z0, high, flat, houses, again } = coming
      const began = performance.now(), { height } = coming
      // what only moves on is known, all but a strip along its edge
      const [di, dj] = coming.on ?? [ACROSS, ACROSS]
      const row = (j: number, from: number, to: number) => {
        const all = j + dj < 0 || j + dj >= ACROSS
        for (let i = from; i <= to; i++) if (all || i + di < 0 || i + di >= ACROSS) high[j * ACROSS + i] = height(x0 + i * CELL, z0 + j * CELL)
      }
      for (; coming.row < ACROSS && performance.now() - began < 1.5; coming.row++) row(coming.row, 0, ACROSS - 1)
      for (; again.length && performance.now() - began < 1.5; ) {
        const [i0, j0, i1, j1] = again[0]
        if (j0 > j1) again.shift()
        else { row(j0, i0, i1); again[0][1]++ }
      }
      if (coming.row < ACROSS || again.length) return
      // its colors come along with it, or they would lie next to where they belong
      if (!color(x0, z0, began + 1.5)) return
      const at = coming
      coming = null
      putDown(at.x, at.z, x0, z0, high, !!at.on, flat, houses)
      return
    }
    const [u, v] = over(x, z)
    const reach = LAID
    // what was a guess gets better when the map does
    if (guessed && ++waited % 60 === 0) {
      let all = true
      for (let i = Math.floor((u - reach) / PIECE); i <= Math.floor((u + reach) / PIECE); i++) for (let j = Math.floor((v - reach) / PIECE); j <= Math.floor((v + reach) / PIECE); j++) all &&= !!pieceAt(i, j)
      if (!all && depth(u, v) > deep) stale = true
    }
    // a little at a time: each new strip of it takes a while, and nobody gets to the end of it in between
    if (!stale && Math.hypot(x - laid.x, z - laid.z) < 128) return
    let whole = true
    for (let i = Math.floor((u - reach) / PIECE); i <= Math.floor((u + reach) / PIECE); i++) for (let j = Math.floor((v - reach) / PIECE); j <= Math.floor((v + reach) / PIECE); j++) {
      const name = `${i} ${j}`
      if (!pieces.has(name)) void fetchPiece(i, j)
      if (pieces.get(name) === 'coming') whole = false
    }
    if (!pieces.size || (!whole && !stale)) return
    // the first ones mostly come all at once, and the whole land would be laid out for each of them
    if (!whole && fresh_ && performance.now() - (since_ ??= performance.now()) < 500) return
    const now = depth(u, v)
    if (guessed && now !== deep) stale = true
    if (stale || now !== deep) coarse_.clear()
    if (stale) guessed = false
    deep = now
    const same = !stale
    const some = sudden === 'new'
    const slowly = (!sudden || some) && !fresh_ && !travelling() && Number.isFinite(laid.x)
    stale = sudden = false
    const close = (f: Flat) => Math.hypot(f.x - x, f.z - z) < (CELL * ACROSS) / 1.2
    const [flat, houses] = [grounds().filter(close), lots().filter(close)]
    const [x0, z0, height] = [base.x + mx - (CELL * ACROSS) / 2, base.z + mz - (CELL * ACROSS) / 2, landOver(flat, houses)]
    const on = same ? movedOn(x0, z0) : null
    if (slowly && some) {
      // what is new has its own ground at once. The rest waits for all of it, or half of a lawn next door would go first
      const all = [...flat, ...houses], added = all.filter((f) => f.key && !settled.has(f.key)), once = newly(all, true)
      for (const f of added) { const r = f.half + f.deep; patchLand([f.x - r, f.z - r, f.x + r, f.z + r], (a, b) => (once!(a, b) ? height(a, b) : landAt(a, b)), false, once) }
      if (added.length) underpin(x, z)
    }
    if (slowly) { coming = { x, z, x0, z0, flat, houses, height, high: new Float32Array(ACROSS * ACROSS), row: 0, on, again: [] }; return }
    putDown(x, z, x0, z0, height, same, flat, houses)
  }
  function putDown(x: number, z: number, x0: number, z0: number, height: Parameters<typeof layLand>[2], same: boolean, flat: Flat[], houses: Flat[]) {
    Object.assign(laid, { x, z })
    layLand(x0, z0, height, same, !fresh_ && !travelling(), newly([...flat, ...houses], true))
    wash()
    underpin(x, z)
    const [u, v] = over(x, z)
    if ([...pieces.values()].some((p) => p !== 'coming')) fresh_ = false
    for (const name of [...pieces.keys()]) {
      const [i, j] = name.split(' ').map(Number)
      if (Math.abs(i * PIECE - u) > 14 || Math.abs(j * PIECE - v) > 14) { pieces.delete(name); quick.delete(quickly(i, j)); latest.i = NaN }
    }
    changed()
  }
  /** Until it is known how high the land is there: whatever is built comes after that, or a hill would go up through it. Not for ever, though. */
  async function firm(at: Where) {
    for (let n = 0; n < 2000 && !gone; n++) {
      const [x, z] = scene(at)
      // further off than the land is laid out, nothing goes by it
      if (Number.isFinite(laid.x) && Math.hypot(x - laid.x, z - laid.z) > (CELL * ACROSS) / 2) return null
      const [u, v] = over(x, z)
      const p = pieces.get(`${Math.floor(u / PIECE)} ${Math.floor(v / PIECE)}`)
      if (Number.isFinite(laid.x) && p && p !== 'coming') return bare(u, v)
      if (!p && n > 330) return null
      await new Promise((r) => setTimeout(r, 30))
    }
    return null
  }
  /** Pieces that are known to a hundred feet only: a steep spot in one of them is a guess, and nobody builds a wall for that. */
  const fromSpace = new WeakSet<object>()
  /** And those that a survey is still being asked for. */
  const rough_ = new WeakSet<object>()
  /** Hills that are being asked for. Whoever has gone on doesn't wait for them, and they don't stand in the way of those that are needed now. */
  const climbing = new Map<string, AbortController>()
  function leaveHills(u: number, v: number) {
    for (const [name, stop] of climbing) {
      const [i, j] = name.split(' ').map(Number)
      if (Math.hypot(Math.max(i * PIECE - u, 0, u - (i + 1) * PIECE), Math.max(j * PIECE - v, 0, v - (j + 1) * PIECE)) < 6) continue
      stop.abort()
      climbing.delete(name)
      if (pieces.get(name) === 'coming') pieces.delete(name)
    }
  }
  async function fetchPiece(i: number, j: number, rough?: Float32Array) {
    const name = `${i} ${j}`
    if (!rough) pieces.set(name, 'coming')
    const stop = new AbortController()
    climbing.set(name, stop)
    try {
      const { r } = await asking(hillsUrl(i, j), { signal: AbortSignal.any([stop.signal, AbortSignal.timeout(LONGEST)]) })
      if (!r.ok) throw new Error(((await r.json()) as { error?: string }).error ?? `${r.status}`)
      const got = unpacked(new Uint8Array(await r.arrayBuffer()), ROW)
      if (gone || stop.signal.aborted) return
      // as long as the survey isn't there one hears the same again. Taken for new land, every tile on it would be drawn once more, for nothing
      const same = !!rough && rough.length === got.length && got.every((h, k) => h === rough[k])
      const all = same ? rough : got
      if (rough && pieces.get(name) !== rough) return
      if (same && !r.headers.get('X-Rough')) rough_.delete(all)
      pieces.set(name, all)
      quick.set(quickly(i, j), all)
      latest.i = NaN
      if (r.headers.get('X-From') === 'space') fromSpace.add(all)
      if (r.headers.get('X-Rough')) rough_.add(all)
      // the survey takes its time; until it is here the land is a little coarse
      if (r.headers.get('X-Rough')) setTimeout(() => !gone && pieces.get(name) === all && void fetchPiece(i, j, all), 40_000)
      if (!same) stale = true
    } catch (e) {
      if (gone || stop.signal.aborted) return
      console.warn('No hills:', (e as Error).message)
      setTimeout(() => pieces.get(name) === 'coming' && !climbing.has(name) && pieces.delete(name), 8000)
    } finally {
      if (climbing.get(name) === stop) climbing.delete(name)
    }
  }
  cover()

  // ---------- cars ----------
  const sketcher = startSketcher()
  /** What is drawn on a car is gone before it is drawn plainly, so that nothing changes when it is. */
  const carLines = finePen(0.8, [35, 105])
  const cars = new Map<string, Parked>()
  const shapes = new Map<string, [T.BufferGeometry, T.BufferGeometry]>()
  const settle = (key: string) => {
    const p = cars.get(key)
    if (!p) return
    p.group.position.set(p.car.x, p.car.y, p.car.z)
    p.group.rotation.y = p.car.yaw
    p.moved()
  }
  /** Every car keeps its paint, parked or on the move. */
  const paintOf = (car: Car) => (car.kind && car.kind !== 'car' ? OWN_PAINT[car.kind] : null) ?? pick(CAR_PAINT, car.key.replace(/^(taken|own) /, ''))
  const colorOf = (car: Car) => (rideOf(car.kind).paint ? new T.Color(rideOf(car.kind).paint) : tint(theme, paintOf(car), 0.42))
  /** Drawn in primer, as there are eight colors of every car, and drawing one takes longer than a picture has. */
  const bodyColor = (t: Tone) => stuff(t) ?? (t === 0.03 ? PRIMER : typeof t === 'number' ? tone(t) : ink)
  const bodies = new Map<string, unknown>()
  const bodyOf = <B>(name: string, draw: () => B) => { if (!bodies.has(name)) bodies.set(name, draw()); return bodies.get(name) as B }
  const coat = (shape: T.BufferGeometry[], color: string) => shape.map((g, i) => (i ? g : coated(g, tint(theme, color, 0.42))))
  const tints = (k: Tone, shade: (k: number) => T.Color) => fabric(theme, '', k, (t) => (t === 'screen' ? new T.Color(palette.screen) : t === 'red' ? new T.Color(palette.red) : t === 'leaf' ? new T.Color(palette.leaf) : typeof t === 'number' ? shade(t) : ink))
  function park(car: Car, out = false): Parked {
    const color = paintOf(car)
    const body = [car.kind, car.w, car.h, car.d].join(), look = `${body},${color}`
    // two drawings of the same thing: whichever is wanted is there once somebody looks at it
    const drawing = (far: boolean) => {
      const name = `${look},${far}`
      if (!shapes.has(name)) {
        const shape = bodyOf(`${body},${far}`, () => {
          const s = new Solid()
          // the furniture has its back to the front of the plan, so it is turned to face forward
          for (const p of onWheels(car.kind ?? 'car', car.w, car.h, car.d, far)) s.part(p, 0, 0, 0, 180, bodyColor(p.tone))
          return (s.build(faces, lines) as T.Mesh[]).map((m) => m.geometry)
        })
        shapes.set(name, coat(shape, color) as [T.BufferGeometry, T.BufferGeometry])
      }
      const [solid, edges] = shapes.get(name)!
      const mesh = new T.Mesh(solid, out ? parkedFaces : faces)
      mesh.castShadow = mesh.receiveShadow = true
      return new T.Group().add(mesh, new T.LineSegments(edges, carLines))
    }
    const group = new T.Group()
    const moved = standing(group)
    const p: Parked = { car, group, moved, away: false, seen: twofold(group, drawing, out, moved) }
    cars.set(car.key, p)
    settle(car.key)
    root.add(group)
    return p
  }
  /**
   * Has a car drawn one way from close by and another from afar, and never both. It changes where neither can be told from the other, and not
   * back and forth for whoever stands right there. Out in the street it begins as the far one, so that a parking lot is there at once.
   */
  function twofold(group: T.Group, make: (far: boolean) => T.Object3D, begin: boolean, changed: () => void) {
    const own: Partial<Record<'near' | 'far', T.Object3D>> = {}
    let now: 'near' | 'far' | null = null
    const show = (what: 'near' | 'far') => {
      if (now === what) return
      if (!own[what]) group.add((own[what] = make(what === 'far')))
      if (now) own[now]!.visible = false
      own[what]!.visible = true
      now = what
      changed()
    }
    show(begin ? 'far' : 'near')
    return (far: number) => show(far > (now === 'far' ? PLAIN - 20 : PLAIN) ? 'far' : 'near')
  }
  const drawings = new Map<string, T.BufferGeometry[]>()
  function thing(name: string, draw: (s: Solid, tone: (k: number) => T.Color) => void) {
    if (!drawings.has(name)) {
      const s = new Solid()
      draw(s, tone)
      drawings.set(name, (s.build(faces, lines) as T.Mesh[]).map((m) => m.geometry))
    }
    const [solid, edges] = drawings.get(name)!
    const mesh = new T.Mesh(solid, faces)
    mesh.castShadow = mesh.receiveShadow = true
    return new T.Group().add(mesh, new T.LineSegments(edges, lines))
  }
  // the light on the road ahead of a car
  const shine = new T.ShapeGeometry([[46, 11], [24, 6]].map(([far, half]) => new T.Shape([new T.Vector2(-2.4, 0), new T.Vector2(-half, far * 0.75), new T.Vector2(-half * 0.6, far), new T.Vector2(half * 0.6, far), new T.Vector2(half, far * 0.75), new T.Vector2(2.4, 0)]))).rotateX(-Math.PI / 2)
  type Shapes = { body: T.BufferGeometry[]; far: T.BufferGeometry[]; brakes: T.BufferGeometry[]; wheels: { at: Corner; geometry: T.BufferGeometry[] }[] }
  const rigs = new Map<string, Shapes>()
  /** The same in primer. */
  const framed = (car: Car) => bodyOf(`rig,${car.kind},${car.w},${car.h},${car.d}`, (): Shapes => {
    const [body, distant, brakes, wheels] = [new Solid(), new Solid(), new Solid(), new Map<string, { s: Solid; at: Corner }>()]
    /** Whoever is at the wheel has the lights on after dark. */
    const lit = (p: Part) => (p.lamp ? neon(p.lamp === 'head' ? '#fff1cf' : '#c4392f', p.lamp === 'head' ? 1.5 : 1.1) : bodyColor(p.tone))
    for (const p of onWheels(car.kind ?? 'car', car.w, car.h, car.d, true)) distant.part(p, 0, 0, 0, 180, lit(p))
    for (const p of onWheels(car.kind ?? 'car', car.w, car.h, car.d)) {
      const color = lit(p)
      if (!p.wheel) {
        body.part(p, 0, 0, 0, 180, color)
        // the same lamps again, brighter and a hair in front of them, for when it brakes
        if (p.lamp === 'tail') brakes.part(moved({ ...p, bare: true, lines: [] }, [0, -0.02, -0.02], 1.008), 0, 0, 0, 180, neon('#ff6a4c', 1.6))
        continue
      }
      // a wheel turns about its middle, so it is drawn around that; the whole car is turned to face forward
      const [mx, my, mz] = [p.x, p.y, p.z].map(([a, b]) => (a + b) / 2)
      const name = `${Math.sign(mx)} ${Math.sign(mz)}`
      const w = wheels.get(name) ?? { s: new Solid(), at: [-mx, my, -mz] as Corner }
      wheels.set(name, w)
      w.s.part(moved(p, [w.at[0], -w.at[1], w.at[2]]), 0, 0, 0, 180, color)
    }
    const shape = (s: Solid) => (s.build(faces, lines) as T.Mesh[]).map((m) => m.geometry)
    return { body: shape(body), far: shape(distant), brakes: shape(brakes), wheels: [...wheels.values()].map((w) => ({ at: w.at, geometry: shape(w.s) })) }
  })
  /** Whatever drives about, to be drawn by how far off it is. */
  const about = new Set<{ group: T.Group; seen: (far: number) => void }>()
  function rig(car: Car): Rig {
    const paintwork = paintOf(car)
    const look = [car.kind, car.w, car.h, car.d, paintwork].join()
    const size = specOf(car)
    let own = rigs.get(look)
    if (!own) {
      const bare = framed(car), paint = (g: T.BufferGeometry[]) => coat(g, paintwork)
      own = { body: paint(bare.body), far: paint(bare.far), brakes: bare.brakes, wheels: bare.wheels.map((w) => ({ at: w.at, geometry: paint(w.geometry) })) }
      rigs.set(look, own)
    }
    const drawn = ([solid, edges]: T.BufferGeometry[]) => {
      const mesh = new T.Mesh(solid, faces)
      mesh.castShadow = mesh.receiveShadow = true
      return new T.Group().add(mesh, new T.LineSegments(edges, carLines))
    }
    const top = drawn(own.body)
    const wheels = own.wheels.map(({ at, geometry }) => {
      const g = drawn(geometry)
      g.position.set(...at)
      g.rotation.order = 'YXZ'
      return g
    })
    const whole = new T.Group().add(top, ...wheels)
    const brakes = new T.Mesh(own.brakes[0], faces)
    brakes.visible = false
    top.add(brakes)
    const group = new T.Group()
    group.rotation.order = 'YXZ'
    const beam = new T.Mesh(shine, PAINT.glow.material)
    beam.position.z = -car.d / 2 - 0.05
    beam.renderOrder = PAINT.glow.order
    group.add(beam)
    const { far: distant } = own
    about.add({ group, seen: twofold(group, (far) => (far ? drawn(distant) : whole), false, () => {}) })
    root.add(group)
    let braked = 0
    let [spin, pitch, roll, before] = [0, 0, 0, 0]
    return {
      root: group,
      pose(c, seconds, speed) {
        group.position.set(c.x, c.y, c.z)
        group.rotation.set(c.pitch, c.yaw, leanOf(c, speed))
        spin -= (speed * seconds) / size.wheel
        for (const w of wheels) w.rotation.set(spin, w.position.z < 0 ? -c.steer : 0, 0)
        // it dips when it brakes, and leans out of a bend
        const pull = seconds ? Math.max(-40, Math.min(40, (speed - before) / seconds)) : 0
        before = speed
        // lit while it slows down, and while it is held
        braked = Math.sign(speed || 1) * pull < -5 || Math.abs(speed) < 0.4 ? 0.18 : braked - seconds
        brakes.visible = braked > 0
        const k = 1 - Math.exp(-6 * seconds)
        pitch += (pull * 0.0014 - pitch) * k
        roll += (Math.max(-0.06, Math.min(0.06, speed * Math.tan(c.steer) * 0.004)) - roll) * k
        top.rotation.set(pitch, 0, roll)
      },
    }
  }
  const tow = (key: string) => {
    cars.get(key)?.group.removeFromParent()
    cars.delete(key)
  }

  // ---------- tiles ----------
  const pending = startPending()
  let ticked = 0
  const pause = inTurn(() => (fresh_ || travelling() ? 12 : 3))
  const nameOf = (e: number, s: number) => `${e} ${s}`
  /** Whether the tiles are as wide as they are here, and not where one was before. */
  let spaced = true
  /** Whoever flies past doesn't wait for what they left behind, and neither does what lies ahead. */
  const fetching = new Map<string, AbortController>()
  /** Those that are being drawn, or are in line for it. */
  const asked = new Set<string>()
  /** How often in a row a tile couldn't be had. */
  const failed = new Map<string, number>()
  async function load(e: number, s: number) {
    const name = nameOf(e, s)
    tiles.set(name, 'coming')
    const stop = new AbortController()
    fetching.set(name, stop)
    /** Whether nobody waits for it any more. Somebody may have turned back meanwhile, and then it is another one that is on its way: with both of them there would be two of every house. */
    const over_ = () => gone || fetching.get(name) !== stop
    // asked for again when someone is still near: soon at first, then less and less often
    const later = () => {
      const n = failed.get(name) ?? 0
      failed.set(name, n + 1)
      setTimeout(() => !over_() && (fetching.delete(name), tiles.delete(name)), Math.min(30_000, 2500 * 2 ** n))
    }
    let map: WorldTile
    try {
      map = await call<WorldTile>('GET', tileUrl(e, s), undefined, { signal: AbortSignal.any([stop.signal, AbortSignal.timeout(LONGEST)]) })
    } catch (error) {
      if (over_()) return
      console.warn(`No map for tile ${name}:`, (error as Error).message)
      later()
      if (e === oe && s === os) spaced = true
      return
    }
    if (over_()) return
    if (e === oe && s === os && !spaced) {
      // a tile is narrower the further it is from the equator, and everything is laid out by that
      ;[east, south] = [map.east, map.south]
      spaced = stale = sudden = true
    }
    const homes = map.lots.map((l) => begin(e, s, l))
    stop.signal.addEventListener('abort', () => { for (const r of homes) if (!r.wanted) forget(r) })
    await hilly(e, s, stop.signal)
    if (over_()) return
    // the street one is going to is drawn first, also when its map is the last to come
    for (let n = 0; n < 16 && !over_(); n++) {
      const [u, v] = over(...seen)
      const first = nameOf(Math.floor(u), Math.floor(v))
      if (first === name || tiles.get(first) !== 'coming' || asked.has(first)) break
      await new Promise((go) => setTimeout(go, 50))
    }
    // the land under it is worked out first
    await pause()
    if (over_()) return
    asked.add(name)
    stop.signal.addEventListener('abort', () => asked.delete(name))
    const drawn = await draw(e, s, map, stop.signal).catch((error: Error) => { if (!over_() && !stop.signal.aborted) console.warn(`Tile ${name} could not be drawn:`, error.message); return null })
    if (over_()) return
    if (!drawn) return asked.delete(name), later()
    failed.delete(name)
    if (map.more) setTimeout(() => void again(name, e, s), 8000)
    await put(name, e, s, map, drawn, undefined, over_)
  }
  let near_ = NEAR
  /** Whether the tiles stand among the map: see stage. */
  let staged = false
  const standsAt = (x: number, z: number) => { const [e, s] = over(x, z); const t = tiles.get(nameOf(Math.floor(e), Math.floor(s))); return !!t && t !== 'coming' && (!staged || t.shown > 0) }
  /** Where somebody was last, so that the tiles around them are drawn before the others. */
  let seen: Point = [0, 0]
  const draw = async (e: number, s: number, map: WorldTile, stop?: AbortSignal) => {
    const far = () => { const [u, v] = over(...seen); return Math.hypot(Math.max(e - u, 0, u - e - 1), Math.max(s - v, 0, v - s - 1)) }
    const by = groundOf(e, s)
    const land = grid ? await under(e, s, () => gone || !!stop?.aborted) : null
    if (gone || stop?.aborted) return
    return sketcher.draw({ e, s, map, theme, yard: yardOn(e, s), mine: me()?.id, lattice: latticeOn(e, s), land }, far, stop).then((drawn) => ({ ...drawn, by, worked: drawn.grade && land && { much: drawn.grade.much, rise: drawn.grade.level.map((h, k) => h - land.high[k]), high: land.high, held: land.held, i: land.i, j: land.j, across: land.across, down: land.down } })).catch((error: Error) => void (!stop?.aborted && console.error(`Tile ${nameOf(e, s)} could not be drawn:`, error.message)))
  }
  const latticeOn = (e: number, s: number): Point => { const [x, z] = place(e, s); return [lattice.x - x, lattice.z - z] }
  /** Where the trees and lots of a tile took their time, it is drawn once more. */
  /** Tiles whose land is not what they were drawn on, one after the other. */
  let redoing = false
  function regrade() {
    if (redoing || !spaced || stale || travelling()) return
    const old = loaded().filter((t) => t.done && t.by !== groundOf(t.e, t.s))
    if (!old.length) return
    const [u, v] = over(...seen)
    const t = old.sort((p, q) => Math.hypot(p.e + 0.5 - u, p.s + 0.5 - v) - Math.hypot(q.e + 0.5 - u, q.s + 0.5 - v))[0]
    redoing = true
    void again(nameOf(t.e, t.s), t.e, t.s, true).finally(() => (redoing = false))
  }
  /** What a tile is drawn from, in short. Whether more is on its way and whose the lots are says nothing about how it looks. */
  const standsOf = (map: WorldTile) => JSON.stringify(map.lots.map((l) => [l.id, l.spot, l.built ?? 0]))
  const looksOf = ({ more: _, held: __, ...map }: WorldTile) => { let h = 5381; const text = JSON.stringify(map, (k, v) => (k === 'mark' ? undefined : v)); for (let i = 0; i < text.length; i++) h = (Math.imul(h, 33) ^ text.charCodeAt(i)) | 0; return `${h} ${text.length}` }
  async function again(name: string, e: number, s: number, always = false, tries = 2) {
    const before = tiles.get(name)
    if (gone || !before || before === 'coming') return
    const map = await call<WorldTile>('GET', `/api/world/${e}/${s}`).catch(() => null)
    if (!map) return
    const next = () => { if (map.more && tries && !always) setTimeout(() => void again(name, e, s, false, tries - 1), 40_000) }
    // one block after the other was drawn anew under whoever just stood there, and looked the same afterwards
    if (!always && looksOf(map) === before.of) { before.held = map.held; return next() }
    const drawn = await draw(e, s, map).catch(() => null)
    if (gone || !drawn || tiles.get(name) !== before) return
    await put(name, e, s, map, drawn, before)
    next()
  }
  /** over: what stands there already, and goes only when all of the new one is there. off: whether nobody waits for it any more. */
  async function put(name: string, e: number, s: number, map: WorldTile, drawn: Drawn & Pick<Loaded, 'by' | 'worked'>, over_?: Loaded, off = () => false) {
    const tile = new T.Group()
    const t: Loaded = { e, s, shown: 0, of: looksOf(map), root: tile, moved: standing(tile, () => t.yards.some((y) => y.model)), inks: [], paint: [], boxes: [], laid: -1, hulls: drawn.hulls.map((h) => ({ ...h, ...roundOf(h.outline), top: -Infinity, far: 0, at: tile.position })), buildings: map.buildings, areas: map.areas, plots: map.plots, posts: drawn.solids.flatMap((o) => (o.kind === 'post' && o.high === LAMP ? [[(o.outline[0][0] + o.outline[2][0]) / 2, (o.outline[0][1] + o.outline[2][1]) / 2] as Point] : [])), held: map.held, free: map.lots.filter((l) => l.made), stand: standsOf(map), tones: drawn.tones, roads: piece(map.roads, [0, 0]), fun: drawn.fun, crossings: drawn.crossings, cars: [], yards: [], ways: [...map.roads, ...(map.beside ?? [])], shares: drawn.shares, shut: drawn.shut, before: drawn.before, pairs: [], sides: [map.east, map.south], done: false, worked: drawn.worked, by: drawn.by }
    if (e === oe && s === os) [east, south] = [map.east, map.south]
    for (const [what, own] of Object.entries(drawn.flat) as [Exclude<Paint, 'grass'>, Drawn['flat'][Paint]][]) if (own.points.length) {
      if (!over_) await pause()
      if (off()) return drop(t)
      const mesh = painted(what, own)
      t.paint.push({ mesh, squares: own.squares, high: new Float64Array(own.squares.length).fill(Infinity), most: NARROW[what] ?? Infinity })
      t.root.add(mesh)
    }
    for (const b of drawn.bridges) {
      const made = meshOf(b, spanFaces, spanLines)
      ;[b.spans, b.edgeSpans].forEach((all, i) => {
        const each = new T.InterleavedBuffer(all, 5)
        made[i].geometry.setAttribute('span', new T.InterleavedBufferAttribute(each, 4, 0)).setAttribute('part', new T.InterleavedBufferAttribute(each, 1, 4))
      })
      made[0].customDepthMaterial = spanShadow
      t.inks.push(made[1])
      t.root.add(...made)
    }
    /** Has the graphics card take something without showing it. */
    const hold = (o: T.Object3D, on: boolean) => { const { geometry } = o as T.Mesh; o.frustumCulled = !on; geometry.setDrawRange(0, on ? 0 : Infinity) }
    if (over_) {
      const flat = [...t.root.children]
      const early: T.Object3D[] = []
      t.root.position.set(...at3(e, s))
      root.add(t.root)
      flat.forEach((o) => hold(o, true))
      for (const b of drawn.blocks) {
        await pause()
        if (gone || tiles.get(name) !== over_) return drop(t)
        const made = blockOf(t, b)
        made.forEach((o) => hold(o, true))
        early.push(...made)
        t.root.position.set(...at3(e, s))
        t.moved()
      }
      await pause()
      if (gone || tiles.get(name) !== over_) return drop(t)
      for (const o of [...flat, ...early]) hold(o, false)
      // a house that is more than a sketch just stays
      const stay = over_.yards.filter((y) => (y.guest ? map.buildings.some((b) => b.id === y.guest!.b.id) : false) || map.lots.some((l) => l.id === y.id && l.built === y.built && !!l.shut === !!y.shut && JSON.stringify(l.spot) === JSON.stringify(y.spot)))
      over_.yards = over_.yards.filter((y) => !stay.includes(y))
      for (const y of stay) t.root.add(y.on)
      t.yards.push(...stay)
      relieve(t)
      for (const y of stay) { const share = y.guest && t.shares.get(y.guest.b.id); if (share) hide(share, t.pairs[share.block], true) }
      make(t) // that may have changed while this was drawn
      t.shown = over_.shown
      unload(name)
      if (staged) showTile(e, s, t.shown)
      t.done = true
    }
    if (!over_) await pause()
    if (off()) return drop(t)
    fetching.delete(name)
    asked.delete(name)
    const [px, pz] = place(e, s)
    t.root.position.set(px, 0, pz)
    t.moved()
    addGround(name, drawn.solids, { x: px, z: pz, turn: 0 })
    addDecks(name, drawn.decks)
    tiles.set(name, t)
    root.add(t.root)
    pave(t)
    for (const car of drawn.cars) {
      if (cars.has(car.key)) continue // someone drove it off
      park({ ...car, x: car.x + px, z: car.z + pz }, true)
      t.cars.push(car.key)
    }
    for (const l of map.lots) if (!t.yards.some((y) => y.id === l.id)) void expect(t, name, l)
    changed()
    if (over_) return cover()
    // one block a frame, since each has to go to the graphics card
    for (const b of drawn.blocks) {
      await pause()
      if (gone || tiles.get(name) !== t) return
      blockOf(t, b)
      t.moved()
    }
    t.done = true
    changed()
  }
  const at3 = (e: number, s: number): [number, number, number] => { const [x, z] = place(e, s); return [x, 0, z] }
  /** Takes away what stood in for homes that are there by now. */
  function relieve(t: Loaded) {
    for (const { id, block } of t.before) {
      const pair = t.pairs[block] as [T.Mesh, T.LineSegments] | undefined
      if (!pair || !t.yards.some((y) => y.id === id)) continue
      const [faces, lines] = pair.map((o): [number, number] => [0, o.geometry.getAttribute('position').array.length])
      hide({ block, faces, lines }, pair, true)
    }
  }
  /** Nobody could build it, so what the map has there is all there is. */
  function undress(t: Loaded, id: string) {
    const own = t.before.find((h) => h.id === id)
    const mesh = own && (t.pairs[own.block]?.[0] as T.Mesh | undefined)
    if (mesh) mesh.material = houseFaces
  }
  function blockOf(t: Loaded, b: Drawn['blocks'][number]) {
    const made = meshOf(b, houseFaces, houseLines, 'each') as [T.Mesh, T.LineSegments]
    slim(made[0].geometry, ['position', 'normal'])
    slim(made[1].geometry, ['position'])
    made[0].customDepthMaterial = houseShadow
    made[0].geometry.computeBoundingBox()
    const { min, max } = made[0].geometry.boundingBox!
    t.boxes.push({ x0: min.x - 1, z0: min.z - 1, x1: max.x + 1, z1: max.z + 1, tall: max.y + 1, high: Infinity })
    // what is a house by now is no sketch any more
    for (const y of t.yards) if (y.guest) { const share = t.shares.get(y.guest.b.id); if (share?.block === t.pairs.length) hide(share, made, true) }
    for (const id of ajar) { const share = t.shut.get(id); if (share?.block === t.pairs.length) hide(share, made, true) }
    for (const id of leftBy(t)) { const share = t.shares.get(id); if (share?.block === t.pairs.length) hide(share, made, true) }
    const own = t.before.find((h) => h.block === t.pairs.length)
    if (own) pending.dress(own.id, made[0])
    t.pairs.push(made)
    relieve(t)
    t.inks.push(made[1])
    t.root.add(...made)
    return made as T.Object3D[]
  }
  const skyline = startSkyline()
  function roundOf(q: number[]) {
    let [x, z, wide] = [0, 0, 0]
    for (let k = 0; k < q.length; k += 2) { x += (q[k] * 2) / q.length; z += (q[k + 1] * 2) / q.length }
    for (let k = 0; k < q.length; k += 2) wide = Math.max(wide, Math.hypot(q[k] - x, q[k + 1] - z))
    return { mid: [x, z] as Point, wide }
  }
  /** Something that may be hidden: a block, or a square of the ground. */
  type Asked = { t: Loaded; i: number; near: number; square: Square | null; high: number }
  /** What was asked about in the last picture, to be used again: there are hundreds in each. */
  const spare: Asked[] = []
  const queue: Asked[] = []
  const walls: Loaded['hulls'][number][] = []
  const byFar = (a: { far: number }, b: { far: number }) => a.far - b.far
  const byNear = (a: Asked, b: Asked) => a.near - b.near
  /** What is asked about just now. Neither this nor any pair of numbers is made anew for each of those thousands. */
  const box = { x0: 0, z0: 0, x1: 0, z1: 0, high: 0 }
  const root_ = Math.sqrt // a hypot takes many times as long, and there are thousands of them in a picture
  /** Finds out how high everything on a tile ends. The land under it is laid anew now and then, so each tile is asked again after that, one in a picture. */
  function measure(t: Loaded) {
    t.laid = layer()
    const { x, z } = t.root.position
    for (const h of t.hulls) h.top = lift(x + h.foot[0], z + h.foot[1]) + h.high
    for (const b of t.boxes) {
      let most = -Infinity
      for (let i = 0; i <= 4; i++) for (let j = 0; j <= 4; j++) most = Math.max(most, lift(x + b.x0 + ((b.x1 - b.x0) * i) / 4, z + b.z0 + ((b.z1 - b.z0) * j) / 4))
      b.high = most + b.tall + 6 // and between those spots
    }
    for (const { squares, high } of t.paint) squares.forEach(({ at, half }, k) => {
      let most = -Infinity
      for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) most = Math.max(most, lift(x + at[0] + (half[0] * i) / 2, z + at[1] + (half[1] * j) / 2))
      high[k] = most + 7
    })
  }
  /** Leaves out the blocks that nobody sees from there, as other buildings stand in front of them, and the ground between them. Whatever isn't in view is left alone, as it isn't drawn anyway. */
  function hideBehind({ x, y, z }: T.Vector3, view: Wedge | null, shells: boolean) {
    const all = loaded().filter((t) => t.root.visible)
    if (shells || staged || above > 300) { for (const t of all) for (const o of t.pairs.flat()) o.userData.hidden = false; return }
    const old = all.find((t) => t.laid !== layer())
    for (const t of all) if (t === old || t.hulls[0]?.top === -Infinity || t.boxes.at(-1)?.high === Infinity) measure(t)
    walls.length = queue.length = 0
    const ask = (t: Loaded, i: number, near: number, square: Square | null, high: number) => {
      const a = (spare[queue.length] ??= { t, i, near, square, high })
      a.t = t; a.i = i; a.near = near; a.square = square; a.high = high
      queue.push(a)
    }
    // a home that somebody brought stands there instead
    const homes = new Set<number>()
    for (const t of all) for (const o of t.yards) if (o.guest) homes.add(o.guest.b.id)
    for (const t of all) {
      const [dx, dz] = [t.root.position.x - x, t.root.position.z - z]
      const gone = left.get(t)
      for (const h of t.hulls) {
        const u = h.mid[0] + dx, v = h.mid[1] + dz
        if (u * u + v * v > HIDES_TO * HIDES_TO || !within(view, u, v, h.wide)) continue
        const q = h.outline
        let far = 0
        // beyond the same side of the view with every corner
        let l = true, r = true
        for (let k = 0; k < q.length; k += 2) {
          const a = q[k] + dx, b = q[k + 1] + dz
          far = Math.max(far, a * a + b * b)
          if (view) { l &&= a * view.lx + b * view.lz < 0; r &&= a * view.rx + b * view.rz < 0 }
        }
        if (view && (l || r)) continue
        // the blocks come one by one, and what isn't drawn yet hides nothing
        if (ajar.has(h.id) || gone?.has(h.id) || homes.has(h.id) || !t.pairs[t.shares.get(h.id)!.block]) continue
        h.far = root_(far)
        walls.push(h)
      }
      for (let i = 0; i < t.boxes.length; i++) {
        const b = t.boxes[i]
        const hx = (b.x1 - b.x0) / 2, hz = (b.z1 - b.z0) / 2
        if (!within(view, b.x0 + hx + dx, b.z0 + hz + dz, hx + hz)) { for (const o of t.pairs[i]) o.userData.hidden = false; continue }
        const u = Math.max(b.x0 + dx, 0, -b.x1 - dx), v = Math.max(b.z0 + dz, 0, -b.z1 - dz)
        ask(t, i, root_(u * u + v * v), null, 0)
      }
      for (const { squares, high } of t.paint) for (let i = 0; i < squares.length; i++) {
        const s = squares[i]
        if (s.off) continue
        const u = s.at[0] + dx, v = s.at[1] + dz
        if (!within(view, u, v, s.far)) continue
        const p = Math.max(0, Math.abs(u) - s.half[0]), q = Math.max(0, Math.abs(v) - s.half[1])
        if (p > 0 || q > 0) ask(t, i, root_(p * p + q * q), s, high[i])
      }
    }
    walls.sort(byFar)
    queue.sort(byNear)
    skyline.from(x, y, z)
    let n = 0
    for (const { t, i, near, square, high } of queue) {
      for (; n < walls.length && walls[n].far < near; n++) {
        const { outline, top, at } = walls[n]
        skyline.wall(outline, top, at.x, at.z)
      }
      if (square) {
        const { at, half } = square
        box.x0 = at[0] - half[0]; box.z0 = at[1] - half[1]; box.x1 = at[0] + half[0]; box.z1 = at[1] + half[1]; box.high = high
        square.behind = skyline.hides(box, t.root.position.x, t.root.position.z)
        continue
      }
      const hidden = near > 0 && skyline.hides(t.boxes[i], t.root.position.x, t.root.position.z)
      for (const o of t.pairs[i]) o.userData.hidden = hidden
    }
  }
  /** The shops that have a room behind their doors just now, and so have them open. */
  const ajar = new Set<number>()
  function openShop(id: number, on: boolean) {
    if (on) ajar.add(id)
    else ajar.delete(id)
    for (const t of loaded()) { const share = t.shut.get(id); if (share && t.pairs[share.block]) hide(share, t.pairs[share.block], on) }
  }
  /** What makes room for a model that somebody tries on, and the buildings of each tile that do. */
  let vacant: Parameters<Neighborhood['vacate']>[0] = null
  const left = new WeakMap<Loaded, Set<number>>()
  function leftBy(t: Loaded): Set<number> {
    const known = left.get(t)
    if (known) return known
    const all = new Set<number>()
    if (vacant) {
      const [[x, z], [px, pz]] = [scene(vacant.at), place(t.e, t.s)]
      for (const b of t.buildings) {
        const [u, v] = middle(b.outline)
        const [a, c] = turned(0, 0, -vacant.turn, [u + px - x, v + pz - z])
        if (vacant.clear.some(([cx, cz, r]) => Math.hypot(a - cx, c - cz) < r) && !t.yards.some((y) => y.guest?.b.id === b.id)) all.add(b.id)
      }
    }
    left.set(t, all)
    return all
  }
  function vacate(room: typeof vacant) {
    vacant = room
    for (const t of loaded()) make(t)
  }
  /** Goes by what makes room now. */
  function make(t: Loaded) {
    const old = left.get(t) ?? new Set()
    left.delete(t)
    const now = leftBy(t)
    for (const id of old.symmetricDifference(now)) { const share = t.shares.get(id); if (share && t.pairs[share.block]) hide(share, t.pairs[share.block], now.has(id)) }
  }
  /** One that was never finished. */
  function drop(t: Loaded) {
    t.root.removeFromParent()
    t.root.traverse((o) => (o instanceof T.Mesh || o instanceof T.LineSegments) && o.geometry.dispose())
  }
  function unload(name: string) {
    const t = tiles.get(name)
    tiles.delete(name)
    if (t === 'coming') fetching.get(name)?.abort()
    fetching.delete(name)
    if (t && t !== 'coming') showTile(t.e, t.s, 0)
    if (!t || t === 'coming') return
    dropLot(name)
    for (const key of t.cars) tow(key)
    for (const y of t.yards) {
      dropLot(y.id)
      if (y.guest) hollowOut(y.guest.b.id, false)
      clear(y)
    }
    if (t.yards.length) cover()
    t.root.removeFromParent()
    t.root.traverse((o) => (o instanceof T.Mesh || o instanceof T.LineSegments) && o.geometry.dispose())
  }
  /** The tiles by how far their nearest edge is from a spot. */
  function around(x: number, z: number) {
    const [u, v] = over(x, z)
    const [w, d] = [Math.hypot(...east), Math.hypot(...south)]
    const [m, n] = [Math.ceil(FAR / w), Math.ceil(FAR / d)]
    const out: { e: number; s: number; far: number }[] = []
    for (let e = Math.floor(u) - m; e <= u + m; e++) for (let s = Math.floor(v) - n; s <= v + n; s++) out.push({ e, s, far: Math.hypot(Math.max(e - u, 0, u - e - 1) * w, Math.max(s - v, 0, v - s - 1) * d) })
    return out.sort((p, q) => p.far - q.far)
  }

  // ---------- houses with a blueprint ----------
  type Made_ = { house: House } & Pick<Yard, 'model' | 'afar'>
  /** A home that is being built. It begins as soon as the map says that there is one, while its street is still being drawn, and is done about when that is. */
  type Rising = { lot: Lot; far: () => number; step: Step; /** How many tiles it is to stand on: while one is drawn anew there are two of it. */ wanted: number; off: boolean; plan: Promise<Plan | null>; done: Promise<Made_ | null>; tell: (made: Made_ | null) => void }
  const rising = new Map<string, Rising>()
  /** Homes that are to be built, or come closer or go away, and those that stand but are still empty. The closest first, and only a few at a time: all at once, each would be done as late as the last. */
  const [line, empty]: [{ far: () => number; work: () => Promise<unknown> }[], { y: Yard; model: Model }[]] = [[], []]
  let building = 0
  /** How high over the ground one looks from. */
  let above = 0
  /** The plan of a home: the one that this browser still has, or else the server's. */
  async function planOf(e: number, s: number, lot: Lot) {
    const who = me()?.id
    const known = who && (await recall(who, lot))
    if (known) return known
    const plan = await call<Plan>('GET', `/api/blueprints/${lot.id}`)
    if (who) void Promise.resolve(spotted).then(() => {
      const on = (e: number, s: number) => earth && step(earth.tile, e, s)
      const [tile, here, lives] = [on(e, s), on(oe, os), nest()?.at]
      const homes = [on(0, 0), lives && on(lives.e, lives.s)].filter((t) => !!t)
      if (tile && here && me()?.id === who) void keep(who, lot, plan, tile, (all, most) => leaving(all, most, homes, here))
    })
    return plan
  }
  /** Has a home built, unless it is already. */
  function begin(e: number, s: number, lot: Lot): Rising {
    const was = rising.get(lot.id)
    if (was && was.lot.built === lot.built && !!was.lot.shut === !!lot.shut) return was
    if (was) forget(was)
    const { promise, resolve } = Promise.withResolvers<Made_ | null>()
    const plan = planOf(e, s, lot).then((p) => (goes(r, 'comes'), p), (error) => (console.error(error), null))
    const r: Rising = { lot, step: 'waits', wanted: 0, off: false, plan, done: promise, tell: resolve, far: () => { const [u, v] = place(e, s); return Math.hypot(u + lot.spot.x - seen[0], above, v + lot.spot.z - seen[1]) - 40 } }
    rising.set(lot.id, r)
    line.push({ far: r.far, work: () => raised(r) })
    void build()
    return r
  }
  const goes = (r: Rising, step: Step) => { r.step = step; if (rising.get(r.lot.id) === r) pending.step(r.lot.id, step) }
  /** Nobody waits for it any more. */
  function forget(r: Rising) {
    r.off = true
    if (rising.get(r.lot.id) === r) rising.delete(r.lot.id)
    void r.done.then((made) => { made?.model?.dispose(); made?.afar?.dispose() })
  }
  async function build() {
    if (building >= ABREAST) return
    building++
    while (!gone && (line.length || empty.length)) {
      const best = line.reduce((b, o, i) => (o.far() < line[b].far() ? i : b), 0)
      if (line.length) await line.splice(best, 1)[0].work()
      // furniture comes in when all of them stand
      else if (building > 1) break
      else {
        const { y, model } = empty.shift()!
        if (y.model === model) await model.moveIn(bared(original(y.house.plan))).then(() => (y.model === model ? model.light() : undefined)).catch(console.error)
      }
    }
    building--
  }
  async function raised(r: Rising) {
    try {
      const known = !r.off && await r.plan
      if (!known || r.off || gone) return r.tell(null)
      goes(r, 'builds')
      const house = raise(known, `${r.lot.id}.`)
      const near = r.far() < WHOLE
      r.tell({ house, model: near ? await buildModel(house, theme, {}) : null, afar: near ? null : await buildAfar(house, theme, afars) })
    } catch (error) {
      console.error(error)
      r.tell(null)
    }
  }
  /** All of it is there, and its furniture follows. */
  function open(y: Yard, model: Model) {
    if (y.shut) seal(model)
    else {
      model.within(true)
      empty.push({ y, model })
    }
    model.spread(0)
    y.on.add(model.root)
    y.model = model
  }
  function clear(y: Yard) {
    y.off = true
    y.on.removeFromParent()
    y.model?.dispose()
    y.afar?.dispose()
    y.model = y.afar = null
  }
  /** Somebody comes close to a home, or goes away from it. What is there stays until the other one is. */
  function change(y: Yard) {
    y.busy = true
    line.push({ far: () => y.far, async work() {
      try {
        // whoever drives by is gone before it is their turn
        if (y.off || gone || (y.model ? y.far <= AFAR : y.far >= AFAR)) return void (y.busy = false)
        const was = y.model ?? y.afar
        if (y.model) {
          const afar = await buildAfar(y.house, theme, afars)
          if (y.off || gone) return afar.dispose()
          y.on.add(afar.root)
          Object.assign(y, { afar, model: null })
        } else {
          const model = await buildModel(y.house, theme, {})
          if (y.off || gone) return model.dispose()
          open(y, model)
          y.afar = null
        }
        was?.root.removeFromParent()
        was?.dispose()
        for (const t of loaded()) if (t.yards.includes(y)) t.moved()
        changed()
        y.busy = false
      } catch (e) {
        // it stays as it is, and stays busy: another try would end the same way
        console.error(e)
      }
    } })
    void build()
  }
  /** Has a home stand on its lot as soon as it is built. */
  async function expect(t: Loaded, name: string, lot: Lot) {
    const { id, spot, shut, built } = lot
    const r = begin(t.e, t.s, lot)
    r.wanted++
    pending.begin(id, r.step)
    const own = t.before.find((h) => h.id === id)
    if (own && t.pairs[own.block]) pending.dress(id, t.pairs[own.block][0] as T.Mesh)
    const made = await r.done
    r.wanted--
    const stale_ = () => gone || tiles.get(name) !== t
    if (r.off) return
    if (stale_()) {
      // another tile may have taken its place, and waits for the same home
      if (!r.wanted) pending.end(id), forget(r)
      return
    }
    rising.delete(id)
    if (made) {
      const { house, model, afar } = made
      if (!shut) addDoors(house)
      const on = new T.Group()
      on.position.set(spot.x, 0, spot.z)
      on.rotation.y = (-spot.turn * Math.PI) / 180
      t.root.add(on)
      const y: Yard = { id, built, house, spot, on, model: null, afar, far: r.far(), shut: !!shut }
      if (model) open(y, model)
      if (afar) on.add(afar.root)
      t.moved()
      t.yards.push(y)
      relieve(t)
      addLot(id, house, spotOf(t, y))
      stale = true
      sudden ||= 'new'
      cover()
      changed()
      void build()
    } else undress(t, id)
    pending.end(id)
  }

  // ---------- houses one can walk into ----------
  /** Those that have nothing in them, and those that are on their way. */
  const [bare_, raising] = [new Set<number>(), new Set<number>()]
  const patch = (o: Spot, g: NonNullable<Yard['guest']>) => {
    const r = Math.hypot(g.half, g.deep) + CELL * 2 + 22
    const close = (f: Flat) => Math.hypot(f.x - o.x, f.z - o.z) < r + f.half + f.deep + wayTo(f)
    const houses = lots().filter(close)
    patchLand([o.x - r, o.z - r, o.x + r, o.z + r], landOver(grounds().filter(close), houses), false, newly(houses))
    underpin(laid.x, laid.z)
  }
  function sendOff(t: Loaded, y: Yard) {
    const g = y.guest!
    const o = spotOf(t, y)
    t.yards = t.yards.filter((q) => q !== y)
    const share = t.shares.get(g.b.id)
    if (share && t.pairs[share.block]) hide(share, t.pairs[share.block], false)
    hollowOut(g.b.id, false)
    dropLot(y.id)
    settled.delete(`in ${g.b.id}`)
    clear(y)
    patch(o, g)
    changed()
  }
  async function callOn(t: Loaded, b: Building) {
    raising.add(b.id)
    try {
      const g = await guestOf(b, t.ways, theme, paintsOn(t.sides, b.outline, b.look))
      if (!g) return void bare_.add(b.id)
      const share = t.shares.get(b.id)
      if (gone || tiles.get(nameOf(t.e, t.s)) !== t || !share || !t.pairs[share.block]) return g.model.dispose()
      const lot = new T.Group().add(g.model.root)
      lot.position.set(g.spot.x, 0, g.spot.z)
      lot.rotation.y = (-g.spot.turn * Math.PI) / 180
      const [px, pz] = place(t.e, t.s)
      const y: Yard = { id: `in ${b.id}`, house: g.house, spot: g.spot, on: lot, model: g.model, afar: null, far: 0, guest: { ...g, b, high: lift(px + g.foot[0], pz + g.foot[1]) } }
      t.root.add(lot)
      t.yards.push(y)
      hide(share, t.pairs[share.block], true)
      hollowOut(b.id, true)
      addLot(y.id, g.house, spotOf(t, y))
      patch(spotOf(t, y), y.guest!)
      t.moved()
      changed()
    } catch (e) {
      console.error(e)
      bare_.add(b.id)
    } finally {
      raising.delete(b.id)
    }
  }
  function visit(x: number, z: number) {
    if (raising.size || travelling()) return
    const here = loaded().flatMap((t) => { const [a, b] = place(t.e, t.s); return t.yards.filter((y) => y.guest).map((y) => ({ t, y, far: farFrom(y.guest!, x - a, z - b) })) })
    for (const { t, y, far } of here) if (far > LEAVE) sendOff(t, y)
    let best: { t: Loaded; b: Building; far: number } | null = null
    for (const t of loaded()) {
      if (!t.done) continue
      const [u, v] = place(t.e, t.s)
      for (const b of t.buildings) {
        if (b.kind !== 'house' || isPlain(b) || bare_.has(b.id) || Math.abs(b.outline[0][0] + u - x) > 260 || Math.abs(b.outline[0][1] + v - z) > 260 || t.yards.some((y) => y.guest?.b.id === b.id)) continue
        const far = Math.min(...b.outline.map(([p, q], i, o) => { const [r, s] = o[(i + 1) % o.length]; const [ex, ez] = [r - p, s - q]; const k = Math.max(0, Math.min(1, ((x - u - p) * ex + (z - v - q) * ez) / (ex * ex + ez * ez || 1))); return Math.hypot(x - u - p - ex * k, z - v - q - ez * k) }))
        if (far < CALL && (!best || far < best.far)) best = { t, b, far }
      }
    }
    if (!best) return
    // the one furthest off makes room, if it is further than this one by a good bit
    const last = here.filter((h) => h.far <= LEAVE).sort((p, q) => q.far - p.far)
    if (last.length >= ATONCE) {
      if (last[0].far < best.far + 40) return
      sendOff(last[0].t, last[0].y)
    }
    void callOn(best.t, best.b)
  }

  /** Lays everything out again around another tile. Returns how far it all moved. */
  function centre(e: number, s: number): Point {
    const [x, z] = place(e, s)
    const t = tiles.get(nameOf(e, s))
    ;[oe, os] = [e, s]
    // the sides of the tiles hardly differ from one to the next, but do over a thousand of them
    const known = exact(e, s)
    if (grid && !e && !s) ({ east, south } = grid)
    else if (known) [east, south] = known
    else if (t && t !== 'coming') [east, south] = t.sides
    const by: Point = [x - corner[0], z - corner[1]]
    for (const t of loaded()) {
      const [u, v] = place(t.e, t.s)
      t.root.position.set(u, 0, v)
      t.moved()
      moveLot(nameOf(t.e, t.s), { x: u, z: v, turn: 0 })
      for (const y of t.yards) moveLot(y.id, spotOf(t, y))
    }
    for (const [key, { car }] of cars) {
      car.x -= by[0]
      car.z -= by[1]
      settle(key)
    }
    moveLot('home', home())
    cover()
    shiftLand(...by)
    for (const f of footings.values()) { f.root.position.x -= by[0]; f.root.position.z -= by[1]; f.root.updateMatrixWorld(true) }
    // it was for spots that are somewhere else now
    if (coming) { stale ||= !coming.on; coming = null }
    laid.x -= by[0]
    laid.z -= by[1]
    lattice.x -= by[0]
    lattice.z -= by[1]
    return by
  }

  const [view, sight, bulk] = [new T.Frustum(), new T.Matrix4(), new T.Sphere()]
  const where = (x: number, z: number): Where => {
    const [e, s] = over(x, z).map(Math.floor)
    const [u, v] = place(e, s)
    // on the far side of the world a tile has another size, and a spot is a part of it
    const real = Math.max(Math.abs(e - oe), Math.abs(s - os)) > 60 ? exact(e, s) : null
    if (real) {
      const [p, q] = over(x, z)
      return { e, s, x: (p - e) * real[0][0] + (q - s) * real[1][0], z: (p - e) * real[0][1] + (q - s) * real[1][1] }
    }
    return { e, s, x: x - u, z: z - v }
  }
  const scene = (w: Where): Point => {
    const [u, v] = place(w.e, w.s)
    return [u + w.x, v + w.z]
  }
  const buildingAt = (w: Where) => {
    const t = tiles.get(nameOf(w.e, w.s))
    // a house can reach over the edge of its tile, so its neighbors are looked at too
    for (const o of [...(t && t !== 'coming' ? [t] : []), ...loaded()]) {
      const [[a, b], [x, z]] = [place(o.e, o.s), scene(w)]
      const found = underAny(o.buildings, x - a, z - b)
      if (found) return { found, t: o, at: { e: o.e, s: o.s, x: x - a, z: z - b } }
    }
    return null
  }
  return {
    root,
    dwelling(w) {
      const [x, z] = scene(w)
      const all = loaded().flatMap((t) => t.yards.map((y) => { const o = spotOf(t, y); const [u, v] = turned(o.x, o.z, o.turn, middle(y.house.plan.site.house)); return { at: [u, v] as Point, far: Math.hypot(u - x, v - z) } }))
      const own = all.sort((a, b) => a.far - b.far)[0]
      return own && own.far < 150 ? own.at : [x, z]
    },
    dwelt(w) {
      const [x, z] = scene(w)
      const all = loaded().flatMap((t) => t.yards.map((y) => { const spot = spotOf(t, y); const [u, v] = turned(spot.x, spot.z, spot.turn, middle(y.house.plan.site.house)); return { house: y.house, spot, far: Math.hypot(u - x, v - z) } }))
      const own = all.sort((a, b) => a.far - b.far)[0]
      return own && own.far < 150 ? own : null
    },
    things: () => loaded().flatMap((t) => t.yards.flatMap((y) => {
      const o = spotOf(t, y)
      return stood(y.house.plan).filter((i) => i.kind !== 'hatch').map((i) => { const [x, z] = turned(o.x, o.z, o.turn, [i.x, i.z]); return { key: `${y.id} ${i.key}`, kind: i.kind, x, y: i.y, z, w: i.w, d: i.d, h: i.h, turn: i.turn + o.turn, look: i.look, as: i.as } })
    })),
    beds: () => loaded().flatMap((t) => t.yards.flatMap((y) => {
      const o = spotOf(t, y)
      return original(y.house.plan).filter((i) => isBed(i.kind)).map((i) => { const [x, z] = turned(o.x, o.z, o.turn, [i.x, i.z]); return { key: `${y.id} ${i.key}`, x, y: i.y + i.h - 0.12, z, w: i.w, d: i.d, turn: i.turn + o.turn } })
    })),
    charts: () => loaded().map((t) => ({ name: nameOf(t.e, t.s), at: (t.roads.at = place(t.e, t.s)), buildings: t.buildings, roads: t.roads, ways: t.ways, areas: t.areas, fun: t.fun, plots: t.plots, tones: t.tones, posts: t.posts, crossings: t.crossings })),
    rig,
    colorOf,
    thing,
    dusk(k) {
      PAINT.glow.material.color.set('#2a2417').multiplyScalar(k)
      PAINT.glow.material.visible = k > 0.02
    },
    snow(k, packed) {
      ground.snow(k, packed)
      snowLies(k, white)
    },
    cars,
    park,
    tow,
    settle,
    where,
    scene,
    north: () => Math.atan2(east[0], -east[1]) - Math.PI / 2,
    home,
    stand: () => earth,
    over,
    sides: () => [east, south],
    stage(on, seconds) {
      if (!staged) for (const t of loaded()) t.shown = 0
      staged = true
      stage(true, over, [east, south])
      let changed_ = false
      const laid_ = Number.isFinite(laid.x)
      for (const t of loaded()) {
        // the first time only once it lies on the hills as they are known by now
        const should = on && t.done && !t.leaves && laid_
        const to = Math.max(0, Math.min(1, t.shown + (should ? seconds : -seconds) / 0.35))
        if (to !== t.shown) {
          // its shadows, and those on it
          if (!t.shown || !to) changed_ = true
          t.shown = to
          showTile(t.e, t.s, to)
        }
        if (!to && t.leaves) unload(nameOf(t.e, t.s))
      }
      return changed_
    },
    openShop,
    vacate,
    unstage() { staged = false; for (const t of loaded()) t.leaves = undefined; stage(false) },
    stands: standsAt,
    reach(x, z) {
      // (not by whether better hills have come in: that happens all the time, and the streets stand meanwhile)
      if (!grid || !Number.isFinite(laid.x) || Math.hypot(laid.x - x, laid.z - z) > (CELL * ACROSS) / 2) return 0
      const [u, v] = over(x, z)
      const land = pieces.get(`${Math.floor(u / PIECE)} ${Math.floor(v / PIECE)}`)
      if (!land || land === 'coming') return 0
      let far = FAR
      for (const t of around(x, z)) {
        const q = tiles.get(nameOf(t.e, t.s))
        if (!q || q === 'coming' || !q.done) { far = t.far; break }
      }
      return far
    },
    keep(key) {
      for (const t of loaded()) t.cars = t.cars.filter((k) => k !== key)
    },
    visit,
    within: (x, z) => loaded().some((t) => t.yards.some((y) => { const o = spotOf(t, y); const p = turned(0, 0, -o.turn, [x - o.x, z - o.z]); return y.house.ZONES.some((q) => inside(q.outline, ...p)) || inside(y.house.SITE.shed, ...p) })),
    models: () => loaded().flatMap((t) => t.yards.flatMap((y) => y.model ?? [])),
    land(x, z) {
      TRAFFIC.trafficTime.value = lightTime() / ROUND
      settleLand(x, z)
      const from = landFrom()
      if (!coming && color(from.x, from.y, performance.now() + 1, ++turns % 20 === 0)) wash()
      if (turns % 30 === 7) regrade()
    },
    cull(eyes, shells = false) {
      if (!eyes) {
        for (const t of loaded()) {
          for (const o of [t.root, ...t.inks]) o.visible = true
          for (const o of t.pairs.flat()) o.userData.hidden = false
          for (const { mesh, squares } of t.paint) { mesh.visible = true; for (const s of squares) s.off = s.behind = false }
        }
        for (const t of loaded()) for (const y of t.yards) y.model?.seenFrom(0)
        for (const p of cars.values()) (p.group.visible = !p.away) && p.seen(0)
        return
      }
      eyes.updateMatrixWorld()
      const now_ = performance.now()
      pending.tick(Math.min(0.1, (now_ - ticked) / 1000))
      ticked = now_
      view.setFromProjectionMatrix(sight.multiplyMatrices(eyes.projectionMatrix, eyes.matrixWorldInverse.copy(eyes.matrixWorld).invert()), eyes.coordinateSystem, eyes.reversedDepth)
      const { x, z } = eyes.position
      above = Math.max(0, eyes.position.y - lift(x, z))
      const [hx, hz] = [(east[0] + south[0]) / 2, (east[1] + south[1]) / 2]
      const half = Math.hypot(hx, hz)
      for (const t of loaded()) {
        const { root, inks } = t
        const [cx, cz] = [root.position.x + hx, root.position.z + hz]
        const far = Math.hypot(cx - x, cz - z) - half
        bulk.center.set(cx, lift(cx, cz), cz)
        bulk.radius = half + 90
        // close by, also what is out of sight throws its shadow into it
        root.visible = (!staged || t.shown > 0) && (far < 170 || view.intersectsSphere(bulk))
        // and far away, a wash of color says enough
        if (root.visible && inks.length && inks[0].visible !== far < quality.inked) for (const o of inks) o.visible = far < quality.inked
        for (const { mesh, squares, most } of t.paint) {
          mesh.visible = false
          for (const s of squares) {
            s.behind = false
            const u = root.position.x + s.at[0] - x, v = root.position.z + s.at[1] - z, until = most + s.far
            s.off = u * u + v * v >= until * until
            if (!s.off) mesh.visible = true
          }
        }
        for (const y of t.yards) {
          const [u, v] = [root.position.x + y.spot.x, root.position.z + y.spot.z]
          y.far = Math.hypot(u - x, eyes.position.y - lift(u, v), v - z) - 40
          y.model?.shell(shells)
          y.model?.seenFrom(y.far)
          if (!y.guest && !y.busy && (y.model ? y.far > AFAR : y.far < WHOLE)) change(y)
        }
        for (const [m] of t.pairs) {
          const { center, radius } = (m as T.Mesh).geometry.boundingSphere!
          const u = cx - hx + center.x - x, w = bulk.center.y + center.y - eyes.position.y, v = cz - hz + center.z - z
          const off = Math.sqrt(u * u + w * w + v * v) - radius
          m.userData.far = off > quality.sparse - (m.userData.far ? 20 : 0)
        }
      }
      const p = eyes.projectionMatrix.elements
      hideBehind(eyes.position, wedgeOf([(p[8] - 1) / p[0], (p[8] + 1) / p[0]], [(p[9] - 1) / p[5], (p[9] + 1) / p[5]], eyes.matrixWorld.elements), shells)
      for (const p of cars.values()) {
        if (p.away) continue
        const { x: cx, z: cz } = p.group.position
        const far = Math.sqrt((cx - x) * (cx - x) + (cz - z) * (cz - z))
        if (far >= 1300) { p.group.visible = false; continue }
        bulk.center.set(cx, lift(cx, cz) + 3, cz)
        bulk.radius = 14
        p.group.visible = (!staged || standsAt(cx, cz)) && (far < 130 || (far < 1300 && view.intersectsSphere(bulk)))
        if (p.group.visible) p.seen(Math.hypot(far, eyes.position.y - bulk.center.y))
      }
      for (const r of about) {
        if (r.group.parent !== root) about.delete(r) // it was taken off the road
        else r.seen(Math.hypot(r.group.position.x - x, eyes.position.y - r.group.position.y, r.group.position.z - z))
      }
    },
    at(x, z, vx = 0, vz = 0) {
      if (!grid) return
      seen = [x, z]
      const now = around(x, z)
      const soon = around(x + vx * SOON, z + vz * SOON)
      for (const { e, s, far } of [...now, ...soon]) if ((spaced || (e === oe && s === os)) && far < near_ && !tiles.has(nameOf(e, s))) void load(e, s)
      const near = new Set([...now, ...soon].filter((t) => t.far < FAR).map((t) => nameOf(t.e, t.s)))
      for (const [name, t] of [...tiles]) {
        if (t === 'coming' || !staged || !t.shown) { if (!near.has(name)) unload(name) }
        else if (near.has(name)) delete t.leaves
        else t.leaves = true
      }
      leaveHills(...over(x, z))
    },
    only(feet) { near_ = Math.min(NEAR, feet) },
    arrival(x, z, within = 1300) {
      if (!grid) return { share: 1, say: '', safe: true }
      const near = around(x, z).filter((t) => t.far < within)
      const state = near.map(({ e, s }) => tiles.get(nameOf(e, s)))
      const [here, drawn] = [state.filter((t) => t && t !== 'coming').length, state.filter((t) => t && t !== 'coming' && t.done).length]
      const [u, v] = over(x, z)
      const land = pieces.get(`${Math.floor(u / PIECE)} ${Math.floor(v / PIECE)}`)
      const hills = !!land && land !== 'coming' && Number.isFinite(laid.x)
      const n = near.length || 1
      return {
        share: Math.min(1, (here / n) * 0.6 + (drawn / n) * 0.25 + (hills ? 0.15 : 0)),
        say: here < n ? 'Reading the map' : !hills ? 'Shaping the hills' : 'Raising the houses',
        safe: !!state[0] && state[0] !== 'coming' && !stale,
      }
    },
    redo: (e, s) => void again(nameOf(e, s), e, s, true),
    async asked() {
      let moved = false
      const all = loaded().filter((t) => t.plots.length)
      for (const t of all) {
        const map = await call<WorldTile>('GET', `/api/world/${t.e}/${t.s}`).catch(() => null)
        if (gone) return
        if (!map) continue
        t.held = map.held
        // one that was put there, turned, changed or taken away
        const now = standsOf(map)
        if (now !== t.stand) moved = true
        ;[t.stand, t.free] = [now, map.lots.filter((l) => l.made)]
      }
      // what it takes the place of may be just over the edge, so all of them are looked at, and drawn anew where something changed
      if (moved) for (const t of all) void again(nameOf(t.e, t.s), t.e, t.s, false, 0)
    },
    color: (k, shade) => tints(k, shade),
    built: (x, z) => !!buildingAt(where(x, z)),
    roof(x, z, around, fades = around) {
      let high = 0
      for (const t of loaded()) {
        const [u, v] = place(t.e, t.s)
        for (const b of t.buildings) {
          const box = boxOf(b)
          const off = Math.hypot(Math.max(box[0] + u - x, 0, x - box[2] - u), Math.max(box[1] + v - z, 0, z - box[3] - v))
          if (off < fades || off < around) high = Math.max(high, (tallOf(b) + 8) * (off <= around ? 1 : (fades - off) / (fades - around)))
        }
      }
      return high
    },
    apart(x, up, z, room) {
      let off = Infinity
      // out of one house can be into the next
      for (let n = 0; n < 5; n++) {
        off = Infinity
        let out: Point | null = null
        for (const t of loaded()) {
          const [u, v] = place(t.e, t.s)
          for (const b of t.buildings) {
            const box = boxOf(b)
            if (Math.max(box[0] + u - x, x - box[2] - u, box[1] + v - z, z - box[3] - v) > room * 4) continue
            const over = up - tallOf(b)
            const { off: o, to } = clearOf(b.outline, x - u, z - v, room)
            const far = over > 0 ? Math.hypot(Math.max(0, o), over) : o
            if (far >= off) continue
            off = far
            out = over < room && o < room - 0.01 ? [to[0] + u, to[1] + v] : null
          }
        }
        if (!out) break
        ;[x, z] = out
      }
      return { x, z, off }
    },
    hides(p, eye) {
      const [x, y, z] = [eye.x - p.x, eye.y - p.y, eye.z - p.z]
      for (const t of loaded()) {
        let tall = towers.get(t)
        if (!tall) towers.set(t, (tall = t.buildings.filter((b) => highOf(b) > TALL)))
        const [u, v] = place(t.e, t.s)
        for (const b of tall) {
          const high = highOf(b) - TALL / 2
          for (let i = 0, j = b.outline.length - 1; i < b.outline.length; j = i++) {
            const [a, c] = [b.outline[j], b.outline[i]]
            const [ex, ez, qx, qz] = [c[0] - a[0], c[1] - a[1], a[0] + u - p.x, a[1] + v - p.z]
            const cross = x * ez - z * ex
            if (!cross) continue
            // how far along the way to the eyes it goes through this wall, and where along the wall
            const [k, w] = [(qx * ez - qz * ex) / cross, (qx * z - qz * x) / cross]
            if (k > 0 && k < 1 && w >= 0 && w <= 1 && y * k < high) return true
          }
        }
      }
      return false
    },
    wet: (x, z) => loaded().some((t) => { const [a, b] = place(t.e, t.s); return t.areas.some((q) => (q.kind === 'water' || q.kind === 'pool') && inside(q.outline, x - a, z - b)) }),
    follow(x, z) {
      const [e, s] = over(x, z)
      const [u, v] = [Math.max(oe - e, 0, e - oe - 1) * Math.hypot(...east), Math.max(os - s, 0, s - os - 1) * Math.hypot(...south)]
      return Math.max(u, v) < PAST ? null : centre(Math.floor(e), Math.floor(s))
    },
    jump(e, s, afresh = false) {
      if (e === oe && s === os && !afresh) return
      const far = afresh || Math.max(Math.abs(e - oe), Math.abs(s - os)) > 30
      centre(e, s)
      stale = sudden = true
      if (!far) return
      // nothing of where one came from belongs here, neither the streets nor the hills
      for (const name of [...tiles.keys()]) unload(name)
      failed.clear()
      for (const stop of climbing.values()) stop.abort()
      climbing.clear()
      laid.x = laid.z = NaN
      pieces.clear()
      quick.clear()
      latest.i = NaN
      coarse_.clear()
      levelLand()
      unpin()
      fresh_ = true
      spaced = (!e && !s) || !!earth
    },
    housed: (x, up, z) => [{ house: HOME as House, o: home() }, ...loaded().flatMap((t) => t.yards.map((y) => ({ house: y.house, o: spotOf(t, y) })))].some(({ house, o }) => {
      const [u, v] = turned(0, 0, -o.turn, [x - o.x, z - o.z])
      return Math.hypot(u, v) < 400 && house.ROOFS.some((r) => up < r.height(u, v) && inside(r.outline, u, v))
    }),
    plot(x, z) {
      for (const t of loaded()) {
        const [a, b] = place(t.e, t.s)
        const found = underAny(t.plots, x - a, z - b)
        if (!found) continue
        const outline = found.outline.map(([u, v]): Point => [u + a, v + b])
        const held = t.held.find((h) => h.plot === found.id)
        // it may stand on the next tile, if the lot is on both
        const free = held ? undefined : loaded().flatMap((n) => { const [u, v] = place(n.e, n.s); return n.free.filter((l) => { const [p, q] = middle(l.outline); return inside(outline, p + u, q + v) }) })[0]
        return { id: found.id, outline, why: found.why, acres: Math.abs(area(found.outline)) / 43_560, of: held?.name ?? null, since: held?.since, made: held?.made ?? free?.made, unclaimed: free?.id, whose: held && (held.home || held.who === me()?.id) ? 'mine' : held ? 'neighbor' : free || t.buildings.some((q) => inside(found.outline, ...middle(q.outline))) ? 'neighbor' : 'empty' }
      }
      return null
    },
    front(x, z) {
      // whose spot it is: the lot around it, or else whatever is closest
      const lot = loaded().flatMap((t) => { const [a, b] = place(t.e, t.s); return t.plots.filter((p) => inside(p.outline, x - a, z - b)).map((p) => p.outline.map(([u, v]): Point => [u + a, v + b])) })[0]
      const here = ([u, v]: Point) => (lot ? inside(lot, u, v) : Math.hypot(u - x, v - z) < 90)
      const nearest = <A extends { mid: Point }>(all: A[]) => all.filter((o) => here(o.mid)).sort((p, q) => Math.hypot(p.mid[0] - x, p.mid[1] - z) - Math.hypot(q.mid[0] - x, q.mid[1] - z))[0]
      const built = nearest(housesHere().filter(({ id }) => !id.startsWith('in ')).map((h) => ({ ...h, mid: turned(h.spot.x, h.spot.z, h.spot.turn, middle(h.house.plan.site.house)) })))
      if (built) {
        const { house: { plan }, spot } = built
        const door = frontDoor(plan)
        if (door) { const [u, v] = turned(spot.x, spot.z, spot.turn, door.mid); return { x: u, z: v, out: turned(0, 0, spot.turn, door.out), sure: true } }
      }
      for (const t of loaded()) {
        const [a, b] = place(t.e, t.s)
        const coming = nearest(t.free.map((l) => ({ l, mid: [l.spot.x + a, l.spot.z + b] as Point })))
        if (coming) { const out = turned(0, 0, coming.l.spot.turn, [0, 1]); return { x: coming.mid[0] + out[0] * 24, z: coming.mid[1] + out[1] * 24, out, sure: false } } // about where the front of a house is
      }
      const drawn = loaded().flatMap((t) => { const [a, b] = place(t.e, t.s); return t.buildings.filter((q) => q.kind !== 'shed' && q.kind !== 'roof').map((q) => { const [u, v] = middle(q.outline); return { t, q, a, b, mid: [u + a, v + b] as Point } }) })
      // who lives in a small house next to a large shed
      const found = drawn.find(({ q, a, b }) => inside(q.outline, x - a, z - b)) ?? nearest(drawn.filter(({ q }) => q.kind === 'house')) ?? nearest(drawn)
      if (!found) return null
      const { t, q, a, b, mid } = found
      const r = rough(q, t.ways, sortedOf(t.buildings, t.areas, t.ways))
      const face = r.shop ?? r.door ?? r.garage
      if (face) return { x: face.x + a, z: face.z + b, out: turned(0, 0, face.turn, [0, 1]), sure: true }
      const road = nearestRoad(t.ways, mid[0] - a, mid[1] - b)
      const far = road && Math.hypot(road.x + a - mid[0], road.z + b - mid[1])
      return far ? { x: mid[0], z: mid[1], out: [(road.x + a - mid[0]) / far, (road.z + b - mid[1]) / far], sure: true } : null
    },
    dig(all) {
      dug = all
      cover()
    },
    firm,
    level(all) {
      if (JSON.stringify(all) === JSON.stringify(pads)) return
      pads = all
      stale = true
      sudden ||= 'new'
    },
    tellLots(on) {
      for (const k of ['line', 'lot0', 'lot1', 'lot2', 'lot3', 'lot4'] as const) PAINT[k].material.visible = on
    },
    dispose() {
      gone = true
      for (const stop of climbing.values()) stop.abort()
      sketcher.stop()
      for (const r of [...rising.values()]) forget(r)
      pending.dispose()
      for (const name of [...tiles.keys()]) unload(name)
      moveLot('home', { x: 0, z: 0, turn: 0 })
      afars.dispose()
      ground.dispose()
      levelLand()
      unpin()
      drawings.forEach((pair) => pair.forEach((g) => g.dispose()))
      shine.dispose()
      shapes.forEach((pair) => pair.forEach((g) => g.dispose()))
      rigs.forEach((r) => [r.body, r.far, r.brakes, ...r.wheels.map((w) => w.geometry)].flat().forEach((g) => g.dispose()))
      for (const { material } of Object.values(PAINT)) material.dispose()
      for (const m of [faces, parkedFaces, lines, carLines, houseFaces, houseLines, houseShadow, spanFaces, spanLines, spanShadow]) m.dispose()
    },
  }
}
/** As large as they really are, whatever room the plan leaves them. */
export const homeCars = (items = furnish(EMPTY)) => items.filter((i) => drives(i.kind)).map((i) => ({ ...parked(i.key, i.x, i.y, i.z, i.turn, fits(i.kind, [i.w, i.d, i.h]).size), ...(i.kind !== 'car' && { kind: i.kind }) }))
