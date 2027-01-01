/** A corner that is nowhere, with more bars on it than is good for a street: by day, at night, and from inside. */
import * as T from 'three'
import type { WorldTile } from '@/rules/base/answers'
import type { Bar } from '@/rules/earth/brands'
import { frameAt, lightAt, setClocks } from '@/scene/light/daylight'
import { snowy } from '@/scene/earth/land'
import { buildPerson } from '@/scene/people/person'
import type { buildSky } from '@/scene/earth/sky'
import { drawTile, type Paint } from '@/scene/earth/sketch'
import { meshOf, pen } from '@/engine/paint/solid'
import { startStores } from '@/game/places/stores'
import type { Neighborhood } from '@/scene/earth/neighborhood'
import { rect, turned } from '@/rules/home/house'
import { barroom, seedOf } from '@/rules/things/bars'
import { aroundOf, rough } from '@/rules/base/rough'
import { storeOf } from '@/rules/things/stores'
import type { Building } from '@/rules/earth/tile'
import { dolly, lens, mute, type Shot, type V } from './stage'

type Outside = (hour: number, ground: string, shade: number, cover?: number) => { scene: T.Scene; sky: ReturnType<typeof buildSky>; flat: T.Mesh }
const [LAT, LON] = [38, -98]
/** id, kind, middle, wide, storeys, and whether it is on the north side. */
const ROW: [id: number, kind: Bar | 'theater' | 'coffee', x: number, wide: number, levels: number][] = [
  [11, 'coffee', -186, 40, 2], [2106, 'pub', -138, 48, 2], [3307, 'bar', -92, 40, 3], [4412, 'club', -42, 52, 2], [5519, 'pub', 12, 50, 1], [6621, 'bar', 64, 46, 1], [7702, 'garden', 122, 64, 1], [8805, 'theater', 190, 60, 2],
]
const SOUTH: typeof ROW = [[1212, 'bar', -120, 44, 1], [2313, 'club', -66, 56, 1], [3414, 'pub', -10, 44, 3], [4515, 'garden', 52, 70, 1], [5616, 'bar', 116, 50, 2]]
const [DEEP, WAY] = [54, 24]
const house = ([id, trade, x, wide, levels]: (typeof ROW)[number], z: number): Building => ({ id, trade, levels, kind: 'hall', outline: rect(x - wide / 2 + 0.1, z, wide - 0.2, DEEP) })
const map: WorldTile = {
  buildings: [...ROW.map((r) => house(r, -DEEP - WAY)), ...SOUTH.map((r) => house(r, 52 + WAY - 8))],
  roads: [{ line: [[-700, 22], [700, 22]], width: 30, kind: 'street', name: 'Nowhere Street' }],
  areas: [], channels: [], trees: [], lots: [], grown: [[-114, 2, 22], [90, 42, 24]], plots: [], held: [], more: false, east: [3000, 0], south: [0, 3000],
} as unknown as WorldTile
const FLAT: Partial<Record<Paint, [string, number]>> = { parking: ['#8d8f93', -25], drive: ['#d9d2c3', -24], kerb: ['#e7e0d2', -21], road: ['#6d7078', -20], dash: ['#f0d684', -19], mark: ['#f3efe2', -18] }
/** Where a camera is in the feet of one of the bars. */
const within = (id: number, at: V): V => {
  const b = map.buildings.find((o) => o.id === id)!
  const s = storeOf(rough(b, map.roads, aroundOf(map.buildings, map.areas)))!
  const [x, z] = turned(s.x, s.z, s.turn, [at[0] * s.w, at[2] * s.d])
  return [x, at[1], z]
}
/** A few feet before something in one of them. */
const before = (id: number, what: string, far: number, high: number): [from: V, look: V] => {
  const b = map.buildings.find((o) => o.id === id)!
  const s = storeOf(rough(b, map.roads, aroundOf(map.buildings, map.areas)))!
  const f = barroom({ ...s, d: s.d - 2.45 }, b.trade as Bar, seedOf(id)).find((o) => o.kind === what)!
  const [u, v] = turned(f.x, f.z, f.face ?? 0, [1.5, far])
  return [[u / s.w, 5.6, v / s.d], [f.x / s.w, high, f.z / s.d]]
}
const corner = (outside: Outside, hour: number, from: V, to: V, look: V, onto: V = look, { id = 0, fov = 50 } = {}) => async (): Promise<Shot> => {
  const night = hour > 20 || hour < 5
  const light = () => { setClocks((LON / 15) * 3600); return lightAt(Date.UTC(2026, 5, 20, 0, 0) + (hour - LON / 15) * 3.6e6, LAT, LON, frameAt(LAT, LON, 0)) }
  const { scene, sky, flat } = outside(hour, '#8a8d92', 190, night ? 0.05 : 0.3)
  light()
  flat.renderOrder = -50
  const drawn = drawTile({ e: 0, s: 0, map, theme: 'light', yard: null, lattice: [0, 0] })
  const footed = <M extends T.Material>(m: M) => { m.defines = { ...m.defines, FOOT: '' }; return m }
  const [faces, lines] = [footed(snowy(new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide }), 0.8)), footed(pen(0.8))]
  for (const b of drawn.blocks) scene.add(...meshOf(b, faces, lines, true))
  const lay = (what: Paint, material: T.Material, order: number) => {
    const { points, index } = drawn.flat[what]
    const m = new T.Mesh(new T.BufferGeometry().setAttribute('position', new T.BufferAttribute(points, 3)).setIndex(new T.BufferAttribute(index, 1)), material)
    m.geometry.computeVertexNormals()
    m.renderOrder = order
    m.receiveShadow = true
    scene.add(m)
  }
  for (const [what, [color, order]] of Object.entries(FLAT) as [Paint, [string, number]][]) lay(what, new T.MeshLambertMaterial({ color, side: T.DoubleSide, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: order, depthWrite: false }), order)
  if (night) lay('glow', new T.MeshBasicMaterial({ color: '#2a2417', side: T.DoubleSide, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -20, blending: T.AdditiveBlending }), -17)
  const chart = { name: '0 0', at: [0, 0], buildings: map.buildings, roads: map.roads, ways: map.roads, areas: map.areas }
  const hood = { charts: () => [chart], where: (x: number, z: number) => ({ e: 0, s: 0, x, z }), scene: (w: { x: number; z: number }) => [w.x, w.z] } as unknown as Neighborhood
  const stores = startStores(scene, hood, mute, '#fffdf5', () => {})
  // two who are on their way to one of them
  const late = [0.31, 0.72].map((n, i) => { const p = buildPerson('#fffdf5', n); p.root.position.set(i * 2.6, 0, 4 - i); scene.add(p.root); return p })
  const camera = lens(fov, 0.3, 40_000)
  const [a, b, c, d] = id ? [from, to, look, onto].map((q) => within(id, q)) : [from, to, look, onto]
  camera.position.set(...a)
  const live = (s: number) => stores.tick({ x: camera.position.x, y: camera.position.y, z: camera.position.z, yaw: camera.rotation.y, pitch: 0, afoot: true }, s, true)
  // time for all of them to be built, and for everybody to come in: they do so from the street
  if (id) camera.position.set(...within(id, [0, 5.4, 0.6]))
  const took = Array.from({ length: 800 }, () => { const from = performance.now(); live(0.05); return Math.round((performance.now() - from) * 10) / 10 })
  // for trying things out in the console: how long each step took, in milliseconds, slowest first
  Object.assign(window, { bars_: { scene, stores, camera, before, within, slow: took.map((ms, i) => ({ ms, i })).sort((p, q) => q.ms - p.ms).slice(0, 14).map(({ ms, i }) => `${ms} at ${i}`) } })
  return { scene, camera, dark: night ? 1 : 0, reach: id ? 90 : 170, tick(t, s) {
    light()
    dolly(camera, t / 6, a, b, c, d)
    camera.updateMatrixWorld()
    live(s)
    late.forEach((p, i) => { p.root.position.x = 24 - t * 3 - i * 3; p.root.rotation.y = Math.PI / 2; p.stride(s, 3, true) })
    sky.tick(camera.position, s)
  } }
}
export const barShots = (outside: Outside): Record<string, { seconds: number; make: () => Promise<Shot> }> => {
  const shot = (...a: Parameters<typeof corner> extends [Outside, ...infer R] ? R : never) => ({ seconds: 6, make: corner(outside, ...a) })
  return {
    bars: shot(16.5, [62, 7, 6], [40, 6.5, 5], [-20, 8, -20], [-40, 9, -20]),
    'bars-night': shot(22, [62, 7, 6], [40, 6.5, 5], [-20, 8, -20], [-40, 9, -20]),
    'bars-club': shot(22.5, [-30, 6, 16], [-38, 6, 6], [-46, 9, -24]),
    'bars-garden': shot(21.6, [96, 6, 14], [110, 6, 4], [128, 7, -26]),
    'bars-garden-day': shot(17, [96, 6, 14], [110, 6, 4], [128, 7, -26]),
    'in-pub': shot(20.5, [-0.1, 5.6, -0.15], [-0.06, 5.6, -0.3], [0.45, 4, -0.6], undefined, { id: 5519, fov: 66 }),
    'in-pub-2': shot(20.5, [-0.34, 5.8, -0.76], [-0.28, 5.8, -0.68], [0.3, 4, -0.3], undefined, { id: 2106, fov: 66 }),
    'in-bar': shot(22, [0.3, 5.6, -0.42], [0.22, 5.6, -0.48], [-0.12, 4.2, -0.95], undefined, { id: 6621, fov: 66 }),
    'in-club': shot(24.5, [0.05, 5.8, -0.3], [0, 5.8, -0.4], [-0.02, 4.4, -0.95], undefined, { id: 4412, fov: 66 }),
    'in-garden': shot(18.5, [0.36, 5.8, -0.1], [0.28, 5.8, -0.24], [-0.4, 4, -0.8], undefined, { id: 7702, fov: 66 }),
    'in-morning': shot(9.5, [0.36, 5.8, -0.4], [0.28, 5.8, -0.36], [-0.1, 3.4, -0.1], undefined, { id: 5519, fov: 66 }),
    'in-darts': shot(20.5, before(5519, 'darts', 8, 5)[0], before(5519, 'darts', 6, 5)[0], before(5519, 'darts', 8, 5)[1], undefined, { id: 5519, fov: 60 }),
    'in-juke': shot(20.5, before(5519, 'jukebox', 7, 3)[0], before(5519, 'jukebox', 6, 3)[0], before(5519, 'jukebox', 7, 3)[1], undefined, { id: 5519, fov: 60 }),
    'bars-shut': shot(6.6, [30, 6, 10], [20, 6, 2], [6, 7, -26]),
  }
}
