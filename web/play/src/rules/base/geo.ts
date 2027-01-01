/**
 * From the map to feet and back. The world is cut into the tiles that web maps use, and each has its own level frame of feet,
 * measured from its northwest corner and turned like the home's plan. So nothing gets less exact, or the wrong size, far from home.
 */
import { turned } from '../home/house'
import type { Point } from '../home/plan'

/** Where the plan's own 0, 0 is on earth, and how far the plan is turned from north-up, in degrees clockwise. Private: it stays on the server. */
export type Anchor = { lat: number; lon: number; turn: number }
export const ZOOM = 16
const NORTH = 364_000 // feet in a degree of latitude, near enough
const RAD = Math.PI / 180
/** Feet per degree there, on the WGS84 ellipsoid. */
const scale = (lat: number): [lon: number, lat: number] => {
  const [e2, a] = [0.00669438, 20_925_646.3]
  const w = 1 - e2 * Math.sin(lat * RAD) ** 2
  return [((a * Math.cos(lat * RAD)) / Math.sqrt(w)) * RAD, ((a * (1 - e2)) / w ** 1.5) * RAD || NORTH]
}
export function toPlan({ lat, lon, turn }: Anchor, at: { lat: number; lon: number }): Point {
  const [kx, ky] = scale(lat)
  return turned(0, 0, turn, [(((at.lon - lon + 540) % 360) - 180) * kx, (lat - at.lat) * ky])
}
export function toEarth({ lat, lon, turn }: Anchor, [x, z]: Point) {
  const [kx, ky] = scale(lat)
  const [e, s] = turned(0, 0, -turn, [x, z])
  return { lat: lat - s / ky, lon: lon + e / kx }
}
export type Tile = [x: number, y: number]
const N = 2 ** ZOOM
export const tileOf = ({ lat, lon }: { lat: number; lon: number }): Tile => [Math.floor(((lon + 180) / 360) * N), Math.floor(((1 - Math.asinh(Math.tan(lat * RAD)) / Math.PI) / 2) * N)]
/** The northwest corner of a tile. */
export const corner = ([x, y]: Tile): { lat: number; lon: number } => ({ lat: Math.atan(Math.sinh(Math.PI * (1 - (2 * y) / N))) / RAD, lon: (x / N) * 360 - 180 })
/** The tile some steps from another. East goes on around the earth; north and south end where web maps do. */
export function step([x, y]: Tile, east: number, south: number): Tile | null {
  const down = y + south
  return down < 0 || down >= N ? null : [(((x + east) % N) + N) % N, down]
}
/** How many steps it is from one tile to another, the short way around. */
export function steps([x, y]: Tile, [u, v]: Tile): Tile {
  const e = (((u - x) % N) + N) % N
  return [e > N / 2 ? e - N : e, v - y]
}
export const frameOf = (tile: Tile, turn: number): Anchor => ({ ...corner(tile), turn })
/** The sides of a tile in feet, as far as they go to the east and to the south. */
export function sides(tile: Tile, turn: number): [east: Point, south: Point] {
  const f = frameOf(tile, turn)
  const { lat, lon } = corner([tile[0] + 1, tile[1] + 1])
  return [toPlan(f, { lat: f.lat, lon }), toPlan(f, { lat, lon: f.lon })]
}
