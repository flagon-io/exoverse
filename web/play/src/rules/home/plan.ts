import starter from '../../../../../content/homes/starters/family.json'
import { homeOr } from '../base/early'
import { wired } from './switches'

export type Point = [x: number, y: number]
export type Floor = 'up' | 'main' | 'base'
/** What something on the outside is painted like: the trim or the door of the house, or as wood or stone are. */
/** What a board or a post is of. With a color behind it, as `brick:#8d7461`, it is of that color. */
export type Tone = 'trim' | 'door' | 'wood' | 'stone' | 'brick' | `${'wood' | 'stone' | 'brick'}:${string}`
export type Layer = Floor | 'ground' | 'roofs'

type Wall = [x1: number, y1: number, x2: number, y2: number, gaps: number[][], windows: number[][], thickness: number]
type Round = [x: number, y: number, radius: number]
export type Ground = 'grass' | 'bed' | 'road' | 'kerb' | 'joint' | 'walk'
type Site = Record<'house' | 'shed' | 'planned', Point[]> & { solids: [kind: string, outline: Point[], low: number, high: number][] } &
  Record<'trees' | 'street' | 'shrubs' | 'spruces' | 'junipers', Round[]> &
  Record<'fences' | 'gates', Point[][]> & { swing: ('back' | 'street')[] } & {
    /** The lot up to the sidewalk, the middle of the sidewalk in front of it, and the driveway from there to the street. */
    lot?: Point[]
    /** The door of the shed, from its hinge to its latch. */
    shed_door?: Point[]
    sidewalk?: Point[]
    /** Outlines of whatever else has walls on the lot: a garage by itself, a second house. */
    more?: Point[][]
    apron?: Point[]
    /** The walks to its doors. Left out, it gets some by itself: see walks.ts. */
    walks?: import('./walks').Walk[]
    /** Fences and hedges that somebody drew, with their gates: see fencing.ts. */
    fencing?: import('./fencing').Fence[]
    /** What the yard is made of, the lowest first. Without any it is all grass. */
    grounds?: [kind: Ground, outline: Point[]][]
    /** The mailbox, in the grass between the sidewalk and the street. */
    mailbox?: Point
  }
export type Device = {
  id: string
  /** light, bulb, fan (a fan with bulbs, switched together) and cover can be switched; anything else is there to be seen. */
  kind: string
  name: string
  room: string
  floor: Floor
  at: Point
  y: number
  /** Which way its back faces: 0 is the back of the house, then clockwise, in degrees. */
  turn: number
  size?: [width: number, height: number, depth: number]
  note?: string
  span?: [x1: number, y1: number, x2: number, y2: number, height: number]
  /** For a bulb: the light it is part of. */
  group?: string
  /** The door it is fixed to. */
  door?: string
  /** Where each of its lamps is, for lights that are switched as one. */
  spots?: Point[]
  /** For a switch on a wall: the lights it turns on and off. */
  works?: string[]
}
/** Furniture: x and y are its middle, turn is as for a device, bottom counts from the ground. */
type Thing = [kind: string, x: number, y: number, width: number, depth: number, turn: number, bottom: number, height: number, part: 'fixture' | 'today']
/** Hinge, width, and its direction closed and open, in degrees clockwise from the right. jammed: it hangs there, and nobody gets it open. */
type Door = [name: string, x: number, y: number, width: number, closed: number, open: number, bottom: number, shut: boolean, jammed?: boolean]
/** A roof face: height = a + b·x + c·y */
export type Plane = [a: number, b: number, c: number]
/** Heights, and what is built from them. */
export type Frame = {
  levels: Record<string, number>
  basement: Point[]
  bay_window?: [outline: Point[], foot: number, sill: number, head: number, top: number]
  /** Basement walls that stop lower than the ceiling next to them: where, and their top. */
  lowered: [Point[], top: number][]
  /** Which half of a glass sliding door moves: the one at the start of its wall, as when left out, or at the end. */
  slider?: 'start' | 'end'
  /** Where a walk begins, and the way one faces, in degrees left of the back of the house. */
  start: [x: number, y: number, turn: number]
  /** Ends of roofs that aren't over a room: two points, the top of the wall below, and the roof over each point. */
  infill: [Layer, Point, Point, low: number, tops: [number, number]][]
  /** The last one is where the ceiling is, if it doesn't cover the whole outline. */
  zones: Record<Floor, [outline: Point[], floor: number, ceiling: number, under?: Point[]][]>
  flights: [Floor, area: Point[], from: number, start: string, to: number, end: string, steps: number, along?: 'z'][]
  /** Decks, porches and steps. made: what of, if not of concrete. */
  outside: [Point[], height: number, underside?: number, made?: 'wood' | 'stone' | 'brick'][]
  steps: [Point[], up: 'N' | 'S' | 'E', count: number, from: number, to: number][]
  sill: number
  head: number
  door: number
  roofs: Record<string, [Point[], Plane][]>
  /** Roofs that look other than the rest, by their names. */
  covers?: Record<string, { color?: string; made?: 'shingles' | 'tiles' | 'metal' | 'planks' }>
  /** Skylights, and the windows of dormers: four corners, from the lowest on the left around, as x, y and height. */
  panes?: [x: number, y: number, high: number][][]
  gables: [line: [x: number, y: number, low: number, top: number][], corners: [boolean, boolean]][]
  /** Where a flight runs under another one: open from floor to floor, up to the slope of the upper flight. */
  wells: [Point[], Plane][]
  /** Windows with arches and the like: the piece of wall around them and their panes, as x and height. */
  shaped: [Layer, y: number, thickness: number, wall: Point[], panes: Point[][], /** For a wall that runs front to back: y stands for its x then, and x for the way along it. */ along?: 'x'][]
  yard: [Point[], low: number, high: number, Layer, kind: string][]
  posts: [Point, low: number, high: number, tone?: Tone][]
  /** Boards on the outside that are only seen: corners, frames, shutters, the beams of a porch. */
  trims?: [Floor, Point[], low: number, high: number, Tone][]
  /** Along an eave: its two ends, how high the edge of the roof is, and the way out from under it. */
  gutters?: [Layer, Point, Point, high: number, out: Point][]
  /** What brings the rain down from there, bend by bend: x, y and height. */
  pipes?: [Layer, [x: number, y: number, high: number][]][]
  /** Posts at the ends of railings: their middle, foot and top. */
  newels?: [Floor, Point, low: number, high: number][]
  /** What closes the open side of a flight of stairs. */
  sides?: [Floor, Point[], low: number, high: number][]
  /** Steps that reach past the side of their flight. */
  wider?: [Floor, Point[], low: number, high: number][]
  /** Boards that climb along a wall beside a flight, from left to right for whoever faces them: their ends, and foot and top at each. */
  skirts?: [Floor, Point, Point, low: [number, number], high: [number, number]][]
  /** What the walls of a room are painted, and the board along their foot, if it has one. */
  paint?: [Floor, Point[], color: string, foot?: string | null][]
  rails: [Floor, Point, Point, low: number, high: number, climb: number, half: number][]
  cables: [Floor, x: number, y: number, height: number][][]
  /** One side of a wall that isn't like the rest: along its middle, with that side at the left. */
  skins?: [Floor, Point, Point, color: string | null, made: 'paint' | 'plaster' | 'paper' | 'boards' | 'planks' | 'shingles' | 'brick' | 'stone' | 'tile' | 'concrete' | null][]
  /** Brick along the foot of a wall outside: along its middle, with that side at the left, how high it goes, and how much of that is a footing of concrete. */
  facings?: [Floor, Point, Point, high: number, foot: number, color?: string][]
  /** Walls whose windows and doors have wide frames outside, that side at the left. */
  framed?: [Floor, Point, Point, color?: string][]
  /** How much of the upper corners of its garage doors is cut off. */
  clipped?: number
  /** A 3D model as its outside, by its fingerprint. at: where its middle and its foot are. */
  model?: { id: string; at?: [x: number, y: number, z: number]; turn?: number }
  /** What it is painted with, if not like the home. */
  colors?: Record<'wall' | 'roof' | 'trim' | 'door', string> & { cloth?: string[]; /** What its furniture is made of, by its place in STYLES (fittings.ts). */ style?: number }
}
/** A blueprint: everything known about one property. docs/homes.md describes it; blueprint.schema.ts checks one that is sent in. */
export type Plan = {
  format: 'house-blueprint'
  version: 1
  id: string
  name: string
  /** Left, top and size of its page. */
  window: number[]
  /** For a house that was built in the game: what was put down, to go on with. */
  craft?: import('./craft').Craft
  site: Site
  house: Frame
  floors: Record<Floor, { walls: Wall[]; diag: number[][]; /** Walls that run any way, or are only so high. Their openings count from their first end. */ free?: [...Wall, high?: number][]; stairs: (number | string)[][]; solids: [Point[], low: number, high: number, kind: string][]; things: Thing[]; /** What was there and was taken off with the yard: of each kind, which one it was, so that the others keep their numbers. */ gone?: [kind: string, which: number][]; doors: Door[]; devices: Omit<Device, 'floor'>[]; finishes: [finish: string, outline: Point[]][] }>
}
/** Whether a solid of a plan is a worktop on cupboards, which is furniture (layout.ts). A thinner one is the stone on a low wall, and belongs to that. */
export const isWorktop = ([, low, high, kind]: Plan['floors'][Floor]['solids'][number]) => kind === 'counter' && high - low >= 0.5
/** The home this app is about: the one with devices and layouts. Others only stand in the neighborhood. */
export const HOME_PLAN = homeOr(starter as unknown as Plan)
const plan = HOME_PLAN
export const SITE = plan.site
export const HOUSE = plan.house
export const FLOOR_PLANS = plan.floors

export const NAMES: Record<Layer, string> = { roofs: 'Roofs', up: 'Upstairs', main: 'Main floor', base: 'Basement', ground: 'Yard' }
/** Bottom to top, the order they are painted in. */
export const LAYERS: Layer[] = ['ground', 'base', 'main', 'up', 'roofs']
export const FLOORS: Floor[] = ['base', 'main', 'up']
export const DEVICES: Device[] = FLOORS.flatMap((floor) => wired(plan, floor).map((d) => ({ ...d, floor })))
const [left, top, size] = plan.window
export const DRAWING = { x: left, y: top, width: size, height: size }

export function feet(d: number) {
  const inches = Math.round(d * 12)
  return `${Math.floor(inches / 12)} ft${inches % 12 ? ` ${inches % 12} in` : ''}`
}
