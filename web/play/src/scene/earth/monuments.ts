/** Puts famous things where they belong. They can be seen for miles, so they don't come and go with the tiles around them. */
import * as T from 'three'
import type { Standing, Where } from '@/rules/base/answers'
import type { Part } from '@/rules/base/glb'
import { turned } from '@/rules/home/house'
import { markOf } from '@/rules/earth/capitals'
import { landmark, type Landmark, type Mark } from '@/rules/earth/landmarks'
import { PIT as FIELD } from '@/rules/places/cave'
import { PIT as HARBOR } from '@/rules/places/pharos'
import { CELLARS } from '@/rules/places/sites'
import { HALL, type Kept } from '@/rules/places/galleria'
import type { Point } from '@/rules/home/plan'
import type { Store } from '@/rules/things/stores'
import { addGround, dropLot, moveLot } from '@/rules/play/walk'
import { drawCapitol } from './capitols'
import { call } from '@/state/live'
import { startAlive } from '@/scene/earth/famous/alive'
import { calm } from '@/scene/earth/famous/calm'
import { lit, startColosseum } from '@/scene/earth/famous/colosseum-live'
import type { Alive } from '@/scene/earth/famous/rushmore'
import { startPieces } from '@/scene/earth/grand/pieces'
import { PLACES } from '@/scene/earth/grand/places'
import { partsOf } from '@/scene/homes/outer'
import { drawBrought, drawLandmark, drawPlain } from './landmarks'
import { GROUND } from './grass'
import { footShadow, lift, litRoom, snowy, stands } from './land'
import type { Neighborhood, Pad } from './neighborhood'
import type { Clay } from '@/engine/paint/clay'
import { meshOf, pen, Solid } from '@/engine/paint/solid'

type Up = Standing & { /** Its water, if that is as still as a mirror. */ calm: ReturnType<typeof calm> | null; /** How high it stands on the land that is drawn, once that was known. */ stood?: number; group: T.Group; made: T.BufferGeometry[]; spot: Point; /** The same with less to it, for far away. */ plain: { near: T.Object3D[]; far: T.Object3D[] } | null; alive: ReturnType<typeof startAlive> | null; /** The one that has something under it. */ deep: ReturnType<typeof startColosseum> | null; /** What it is made of, if that is more than one building. */ parts: ReturnType<typeof startPieces> | null }
/** What there is to know about one, whether it is in the list or came out of a file. */
const ours = (o: Standing): Omit<Landmark, 'id'> | undefined => (o.capital ? markOf({ ...o.capital, name: '', city: '', at: [0, 0] })! : landmark(o.id as Mark))
function about(o: Standing): Omit<Landmark, 'id'> {
  const is = ours(o)
  if (!o.work) return is!
  return { name: is?.name ?? o.work.name ?? '', lat: 0, lon: 0, turn: 0, clear: o.work.clear, pad: o.work.pad, ...(is?.peak !== undefined && { peak: is.peak }) }
}
export type Monuments = {
  /** Stands a model there that only this page sees, as the server would: to try it on. Nothing takes it away again. */
  trial: (o: { at: Where; turn: number; size: [wide: number, high: number, deep: number]; parts: Part[] } | null) => void
  /** Asks again what stands around here. */
  anew: () => void
  /** Has the land level under something else that stands there for everybody. */
  also: (pads: Pad[]) => void
  /** Whether it is known what stands around here. */
  known: () => boolean
  tick: (x: number, z: number) => void
  /** What moves in them, for every picture: seconds since the last one. */
  live: (x: number, z: number, seconds: number, y?: number) => void
  /** Whether that is in one that has rooms. */
  inside: (x: number, z: number) => boolean
  /** What one could do there, and doing it. */
  hint: () => { say: string; hint: string } | null
  key: (code: string) => boolean
  /** One of the heads says something, for so many seconds. */
  talk: (id: string, who: number, seconds: number) => void
  /** The shops in them, and where each of them is in the scene. */
  shops: () => (Kept & { s: Store })[]
  /** The name of the one that someone stands at. */
  near: (x: number, z: number) => string | null
  /** And that one itself. */
  at: (x: number, z: number) => Standing | null
  /** For whoever arrives: where to stand and which way to look, if there is something to look at. */
  view: (x: number, z: number) => { x: number; z: number; yaw: number; pitch: number } | null
  /** Something that each of them wears, or nothing: from its id and the corners of what is drawn of it, on its own plan. */
  wear: (draw: ((id: string, points: ArrayLike<number>) => Clay | null) | null) => void
  /** Where one of them stands in the scene, and its turn, if it is up. */
  spot: (id: string) => { x: number; z: number; turn: number; /** How much higher it stands than the land that is laid out there: further off than that goes. */ over: number } | null
  dispose: () => void
}
/** Where there is no lawn, although nobody has dug: a field under water, the sea next to a fort, and cellars. */
const OPEN: Partial<Record<string, Point[]>> = { maros: FIELD, pharos: HARBOR, castle: CELLARS }
/** From here on the plain one will do. */
const PLAIN = 1500
/** And from here on nobody sees whether its lamps are on: there are only so many rooms that can have them on at once. */
const LAMPS = 1400
/** What it is made of, if that is in pieces. */
const placesOf = (o: Standing) => (o.capital || o.work || o.gone ? undefined : PLACES[o.id as Mark])
const LAID = 3600 // feet around the middle for which the lay of the land is known

export function startMonuments(root: T.Object3D, hood: Neighborhood, say?: (text: string) => void): Monuments {
  const faces = snowy(new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide }), 0.8)
  const lines = pen(0.8)
  for (const m of [faces, lines]) stands(m, { on: 'foot', stays: true, clear: 0.13 })
  const shadow = footShadow()
  const up = new Map<string, Up>()
  let asked = ''
  let gone = false
  let told = false
  /** Where somebody was last. */
  let last: Point = [0, 0]
  function place(m: Up, x: number, z: number) {
    const spot = hood.scene(m.at)
    if (spot[0] !== m.spot[0] || spot[1] !== m.spot[1]) {
      m.spot = spot
      moveLot(`mark ${m.id}`, { x: spot[0], z: spot[1], turn: m.turn })
      m.deep?.move({ x: spot[0], z: spot[1], turn: m.turn })
      m.parts?.move({ x: spot[0], z: spot[1], turn: m.turn })
    }
    // further off than the land is laid out, it goes by the height that the server knows
    // and by the one it stood at, once it was close enough to stand on the land itself
    const near = Math.max(Math.abs(spot[0] - x), Math.abs(spot[1] - z)) < LAID
    if (near && m.stood !== undefined) m.stood = lift(...spot)
    m.group.position.set(spot[0], near ? 0 : (m.stood ?? m.high) - lift(...spot), spot[1])
  }
  function fetchThem(name: string, e: number, s: number) {
    asked = name
    call<Standing[]>('GET', `/api/world/landmarks?v=1&e=${e}&s=${s}`).then(async (all) => {
      if (gone || asked !== name) return
      for (const [id, m] of up) if (!all.some((o) => o.id === id && o.gone === m.gone && o.work?.model === m.work?.model)) drop(id, m)
      for (const o of all) {
        if (up.has(o.id)) continue
        const pieces = placesOf(o)
        const late = o.work && (await partsOf(o.work.model))
        const drawn = pieces || o.gone || late === null ? { mesh: new Solid().arrays(), solids: [] } : late ? drawBrought(late) : o.capital ? drawCapitol(o.capital.building) : await drawLandmark(o.id as Mark).catch((e: Error) => {
          console.warn(`No ${o.id}:`, e.message)
          setTimeout(() => asked === name && (asked = ''), 20_000)
          return null
        })
        const ground = await hood.firm(o.at)
        // its model may have taken a while to get here
        if (gone || asked !== name) return
        if (!drawn || up.has(o.id)) continue
        const { mesh, solids } = drawn
        const less = o.capital || pieces || o.work || o.gone ? null : drawPlain(o.id as Mark)
        const group = new T.Group()
        const [sx, sz] = hood.scene(o.at)
        const at = { x: sx, z: sz, turn: o.turn }
        const paints = { faces, lines, shadow }
        const deep = o.id === 'colosseum' ? startColosseum(group, paints, at, say) : null
        const parts = pieces ? startPieces(group, paints, at, o.id, pieces) : null
        const made = (deep ? lit(mesh, { ...paints, lines: deep.lines }, deep.faces) : meshOf(mesh, faces, lines, true)) as T.Mesh[]
        group.add(...made)
        made[0].customDepthMaterial = shadow
        // no blade of grass comes through what is paved
        made[0].layers.enable(GROUND)
        const far = less ? (meshOf(less, faces, deep?.lines ?? lines, true) as T.Mesh[]) : []
        if (less) far[0].customDepthMaterial = shadow, group.add(...far)
        for (const m of [...made, ...far]) m.frustumCulled = false
        for (const m of far) m.visible = false
        const { alive: heads } = drawn as { alive?: Alive[] }
        const alive = heads?.length ? startAlive(heads, made) : null
        group.rotation.y = (-o.turn * Math.PI) / 180
        // where it belongs from the start: until it was moved for the first time, the capitol stood on top of the house
        addGround(`mark ${o.id}`, solids, at, deep?.pits ?? (OPEN[o.id] && { open: OPEN[o.id]!, under: [] }))
        const one: Up = { ...o, ...(ground !== null && { stood: ground }), group, made: [...made, ...far].map((m) => m.geometry), spot: [NaN, NaN], plain: less && { near: made, far }, alive, deep, parts, calm: o.id === 'pool' && !o.gone && !o.work ? calm(group) : null }
        // and it is seen only once it has its place: until then it would stand on the house, for seconds on a slow computer
        place(one, ...last)
        up.set(o.id, one)
        root.add(group)
        dressed(o.id, one)
        // before anybody sees it, and not after the last of them has come
        pave()
        dig()
      }
      told = true
      pave()
      dig()
    }).catch((e: Error) => {
      console.warn('No landmarks:', e.message)
      told = true
      setTimeout(() => asked === name && (asked = ''), 20_000)
    })
  }
  let others: Pad[] = []
  let tried: Pad[] = []
  let model: { at: Where; group: T.Group; made: T.BufferGeometry[] } | null = null
  let later: ReturnType<typeof setTimeout> | undefined
  let hats: Parameters<Monuments['wear']>[0] = null
  const worn = new Map<string, T.Group>()
  function bare(id: string) { const o = worn.get(id); o?.removeFromParent(); o?.traverse((m) => { if (m instanceof T.Mesh || m instanceof T.LineSegments) m.geometry.dispose() }); worn.delete(id) }
  function dressed(id: string, m: Up) {
    bare(id)
    // the parts of a place that is built in pieces have no top of their own
    const own = m.made.map((g) => g.getAttribute('position')).filter((a) => a?.count > 30).sort((a, b) => b.count - a.count)[0]
    const clay = hats && own && hats(id, own.array)
    if (!clay) return
    const o = clay.into(new T.Group(), faces, lines)
    o.traverse((p) => (p.frustumCulled = false))
    if (o.children[0] instanceof T.Mesh) o.children[0].customDepthMaterial = shadow
    m.group.add(o)
    worn.set(id, o)
  }
  const pave = () => hood.level([...[...up.values()].flatMap((m) => {
        if (m.gone) return []
        const { pad, peak, also = [] } = about(m)
        const [x, z] = hood.scene(m.at)
        const more = (m.deep ?? m.parts)?.pads.map((p): Pad => ({ at: hood.where(...turned(x, z, m.turn, p.at)), turn: m.turn + p.turn, half: p.half, deep: p.deep, high: m.high + p.rise })) ?? []
        for (const p of also) more.push({ at: hood.where(...turned(x, z, m.turn, p.at)), turn: m.turn, half: p.half, deep: p.deep, high: m.high })
        return pad ? [{ at: m.at, turn: m.turn, half: pad[0], deep: pad[1], ...((peak || also.length) && { high: m.high }) }, ...more] : more
      // what stands beside it gives way: a bureau at its foot had cut a corner of fifty feet out of the ground under the Colosseum
      }), ...others, ...tried])
  const dig = () => hood.dig([...up.values()].flatMap((m) => { const outline = m.deep?.pit ?? OPEN[m.id]; return outline ? [{ at: m.at, turn: m.turn, outline }] : [] }))
  /** The lamps in one of them light whoever walks there as well. */
  function lamps(m: Up, on: boolean) {
    for (const [i, l] of (placesOf(m)?.lamps ?? []).entries()) {
      const [x, z] = turned(...m.spot, m.turn, l.at)
      litRoom(`mark ${m.id} ${i}`, on ? { x, z, y: lift(x, z) - 0.2, turn: m.turn + l.turn, half: l.half, deep: l.deep, high: l.high } : null)
    }
  }
  function drop(id: string, m: Up) {
    lamps(m, false)
    bare(id)
    m.deep?.dispose()
    m.parts?.dispose()
    m.calm?.dispose()
    m.group.removeFromParent()
    m.made.forEach((g) => g.dispose())
    dropLot(`mark ${id}`)
    up.delete(id)
  }
  const at = (x: number, z: number) => {
    for (const m of up.values()) {
      if (m.gone) continue
      const { clear, span } = about(m)
      const [dx, dz] = [x - m.spot[0], z - m.spot[1]]
      const reach = Math.max(span ? span[2] : 0, ...clear.map(([a, b, r]) => Math.hypot(a, b) + r))
      if (Math.hypot(dx, dz) < reach + 40) return m
    }
    return null
  }
  function trial(o: Parameters<Monuments['trial']>[0]) {
    if (model) { model.group.removeFromParent(); model.made.forEach((g) => g.dispose()); model = null }
    clearTimeout(later)
    if (o) {
      const group = new T.Group()
      const made = meshOf(drawBrought(o.parts).mesh, faces, lines, true) as T.Mesh[]
      made[0].customDepthMaterial = shadow
      made[0].layers.enable(GROUND)
      for (const m of made) m.frustumCulled = false
      group.add(...made)
      group.rotation.y = (-o.turn * Math.PI) / 180
      group.position.set(hood.scene(o.at)[0], 0, hood.scene(o.at)[1])
      root.add(group)
      model = { at: o.at, group, made: made.map((m) => m.geometry) }
    }
    // the land takes a while to be laid anew, so that waits until nobody pulls at it
    const next: Pad[] = o ? [{ at: o.at, turn: o.turn, half: o.size[0] / 2 + 20, deep: o.size[2] / 2 + 20 }] : []
    later = setTimeout(() => { tried = next; if (!gone) pave() }, o ? 500 : 0)
  }
  return {
    at,
    trial,
    anew: () => void (asked = ''),
    known: () => told,
    also(pads) {
      others = pads
      pave()
    },
    tick(x, z) {
      last = [x, z]
      const w = hood.where(x, z)
      const [e, s] = [w.e, w.s].map((n) => Math.round(n / 6) * 6)
      if (asked !== `${e} ${s}`) fetchThem(`${e} ${s}`, e, s)
      for (const m of up.values()) place(m, x, z)
      if (model) { const [u, w] = hood.scene(model.at); model.group.position.set(u, 0, w) }
    },
    live(x, z, seconds, y = 0) {
      for (const m of up.values()) {
        const d = Math.hypot(x - m.spot[0], z - m.spot[1])
        const near = !(d > PLAIN)
        if (m.plain && m.plain.near[0].visible !== near) { for (const o of m.plain.near) o.visible = near; for (const o of m.plain.far) o.visible = !near }
        if (near) m.alive?.tick(seconds)
        m.deep?.tick(x, y, z, seconds, near)
        m.parts?.seen(x, z)
        m.calm?.tick(lift(...m.spot))
        lamps(m, d < LAMPS)
      }
    },
    inside: (x, z) => [...up.values()].some((m) => m.deep && Math.hypot(x - m.spot[0], z - m.spot[1]) < 320),
    hint() {
      for (const m of up.values()) { const h = m.deep?.hint(); if (h) return h }
      return null
    },
    key: (code) => [...up.values()].some((m) => m.deep?.key(code)),
    talk: (id, who, seconds) => up.get(id)?.alive?.talk(who, seconds),
    shops: () => [...up.values()].flatMap((m) => (placesOf(m)?.shops ?? []).map(({ front, turn, ...kept }) => { const [x, z] = turned(...m.spot, m.turn, front); return { ...kept, s: { ...HALL, x, z, turn: m.turn + turn } } })),
    near: (x, z) => { const m = at(x, z); return m && about(m).name },
    view(x, z) {
      let best: [number, Up] | null = null
      for (const m of up.values()) {
        const d = m.gone ? Infinity : Math.hypot(x - m.spot[0], z - m.spot[1])
        if (d < 3200 && d < (best?.[0] ?? Infinity)) best = [d, m]
      }
      if (!best) return null
      const [d, m] = best
      const reach = Math.max(120, ...about(m).clear.map(([a, b, r]) => Math.hypot(a, b) + r)) + 60
      // whoever asks for the thing itself is put in front of it, a little to the side
      const [dx, dz] = d > reach * 0.8 ? [(x - m.spot[0]) / d, (z - m.spot[1]) / d] : turned(0, 0, m.turn, [0.5, 0.866])
      const far = Math.max(d, reach)
      return { x: m.spot[0] + dx * far, z: m.spot[1] + dz * far, yaw: Math.atan2(dx, dz), pitch: far < 700 ? 0.2 : 0.1 }
    },
    wear(draw) {
      hats = draw
      for (const [id, m] of up) dressed(id, m)
    },
    spot(id) {
      const m = up.get(id)
      return m && !Number.isNaN(m.spot[0]) ? { x: m.spot[0], z: m.spot[1], turn: m.turn, over: m.group.position.y } : null
    },
    dispose() {
      gone = true
      trial(null)
      clearTimeout(later)
      for (const [id, m] of up) drop(id, m)
      hood.level([])
      hood.dig([])
      for (const m of [faces, lines, shadow]) m.dispose()
    },
  }
}
