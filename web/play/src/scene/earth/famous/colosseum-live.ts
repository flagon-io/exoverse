/** What the Colosseum does once somebody is near: what is under it gets built, the lift goes up and down, and there are things to look at. */
import * as T from 'three'
import { AROUND, CUT, DEEP, FLOOR, LIFT, light, PITS } from '@/rules/places/colosseum'
import { turned } from '@/rules/home/house'
import type { Point } from '@/rules/home/plan'
import { BLACK } from '@/rules/places/eighty'
import { STATUE } from '@/rules/places/forum'
import { BUILT } from '@/rules/story/journey'
import { statue } from '@/rules/story/trail'
import { addGround, type Bare, dropLot, moveLot } from '@/rules/play/walk'
import { Kit } from '@/scene/earth/landmarks'
import { meshOf, type Corner, type Mesh } from '@/engine/paint/solid'
import { me as myself } from '@/state/me'
import { neon } from '@/engine/paint/solid'
import { story } from '@/state/story'
import { COATS, lidded } from './colosseum'
import { deep, dim, FINDS } from './colosseum-deep'
import { startForum } from './forum-live'
import { likeness } from './likeness'
import { roomy } from './roomy'

type Spot = { x: number; z: number; turn: number }
export type Paints = { faces: T.MeshLambertMaterial; lines: T.Material; shadow: T.Material }
/** From how far on what is under it is there: nobody can look down before that, or only from the air. */
const DEPTHS = 1200
/** How fast the lift goes, in feet a second. */
const PACE = 3.6
const REST = 14 // seconds, before it comes down again by itself

/** Two small lamps hang where nobody has any business to be, and somebody keeps them filled. */
const LAMPS = [-4.6, 4.6].map((o): Corner => [BLACK.lift.at[0] + o, -14, BLACK.lift.at[1] - 0.7])
const lamplight = (x: number, y: number, z: number): [number, number] => {
  const own = light(x, y, z)
  if (y > -1) return own
  const far = Math.min(...LAMPS.map(([a, b, c]) => Math.hypot(x - a, (y - b) * 0.8, z - c)))
  return far < 5 ? [Math.max(own[0], 0.92), own[1]] : far < 9 ? [Math.max(own[0], 0.7), own[1]] : far < 15 ? [Math.max(own[0], 0.5), own[1]] : own
}
/** Puts the right light on what was built. */
export function lit(mesh: Mesh, paints: Paints, faces: T.Material) {
  const [body, ink] = meshOf(mesh, faces, paints.lines, true) as [T.Mesh, T.LineSegments]
  body.geometry.setAttribute('room', new T.BufferAttribute(dim(mesh, lamplight), 2))
  body.customDepthMaterial = paints.shadow
  body.frustumCulled = ink.frustumCulled = false
  return [body, ink]
}
/** Ink that gets lighter further off, where a wall of eighty arches would be nothing but lines. */
function thinner(of: T.Material) {
  const m = of.clone()
  m.defines = { ...of.defines }
  m.onBeforeCompile = (shader, renderer) => {
    T.Material.prototype.onBeforeCompile.call(m, shader, renderer)
    shader.vertexShader = shader.vertexShader.replace('void main() {', 'varying float inkFar;\nvoid main() {').replace('#include <project_vertex>', '#include <project_vertex>\ninkFar = -mvPosition.z;')
    shader.fragmentShader = shader.fragmentShader.replace('void main() {', 'varying float inkFar;\nvoid main() {').replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.a *= mix(1.0, 0.22, smoothstep(60.0, 520.0, inkFar));')
  }
  m.customProgramCacheKey = () => 'thinner ' + T.Material.prototype.customProgramCacheKey.call(m)
  return m
}
export function startColosseum(group: T.Group, given: Paints, at: Spot, say: (text: string) => void = () => {}) {
  let spot = at
  const faces = roomy(given.faces)
  const paints = { ...given, lines: thinner(given.lines) }
  const made: T.BufferGeometry[] = []
  const keep = (all: T.Object3D[]) => { for (const o of all) { made.push((o as T.Mesh).geometry); o.frustumCulled = false } group.add(...all); return all }
  const plain = (draw: (k: Kit) => void) => { const k = new Kit(); draw(k); return keep(meshOf(k.s.arrays(), paints.faces, paints.lines, true)) }
  const lid = plain(lidded)
  const forum = startForum(group, paints, spot)
  let below: T.Object3D[] | null = null
  // ---------- the lift ----------
  const cabin = new T.Group()
  let [high, to, rest] = [DEEP, DEEP, 0]
  let floor = NaN
  /** What one stands on, and the flap in the arena's floor over it. */
  function stand() {
    if (floor === high) return
    floor = high
    const box = (w: number, d: number): Point[] => [[LIFT.x - w / 2, LIFT.z - d / 2], [LIFT.x + w / 2, LIFT.z - d / 2], [LIFT.x + w / 2, LIFT.z + d / 2], [LIFT.x - w / 2, LIFT.z + d / 2]]
    const all: Bare[] = [{ kind: 'wall', outline: box(LIFT.w - 0.3, LIFT.d - 0.3), low: high - 0.5, high }]
    // the flap is shut as long as nobody comes up through it
    if (high < FLOOR - 9) all.push({ kind: 'wall', outline: box(LIFT.w, LIFT.d), low: FLOOR - 0.7, high: FLOOR })
    addGround('mark colosseum lift', all, spot)
    cabin.position.y = high
    const open = Math.max(0, Math.min(1, (high - (FLOOR - 16)) / 7))
    flaps.forEach((f, i) => (f.rotation.x = (i ? 1 : -1) * open * Math.PI))
  }
  const flaps: T.Group[] = []
  function dig() {
    const k = new Kit()
    deep(k)
    below = keep(lit(k.s.arrays(), paints, faces))
    addGround('mark colosseum below', k.blocks, spot)
    const c = COATS()
    // all of it goes up and down with the building, wherever the land under it gets to know how high it is
    const part = (draw: (k: Kit) => void, foot: Point = [0, 0]) => { const k = new Kit(); k.s.stand(foot); draw(k); const all = lit(k.s.arrays(), paints, faces); for (const o of all) made.push((o as T.Mesh).geometry); return all }
    const [w, d] = [LIFT.w - 0.4, LIFT.d - 0.4]
    cabin.add(...part((k) => {
      k.box(LIFT.x, LIFT.z, w, d, -0.5, 0, c.wood)
      for (const u of [-1, 1]) {
        for (const v of [-1, 1]) k.box(LIFT.x + (u * (w - 0.5)) / 2, LIFT.z + (v * (d - 0.5)) / 2, 0.4, 0.4, 0, 8, c.beam)
        k.box(LIFT.x + (u * (w - 0.5)) / 2, LIFT.z, 0.3, d - 0.5, 7.6, 8, c.beam); k.box(LIFT.x + (u * (w - 0.5)) / 2, LIFT.z, 0.2, d - 0.5, 3.2, 3.5, c.beam)
      }
      for (const v of [-1, 1]) k.box(LIFT.x, LIFT.z + (v * (d - 0.5)) / 2, w - 0.5, 0.3, 7.6, 8, c.beam)
    }))
    for (const s of [-1, 1]) {
      const flap = new T.Group().add(...part((k) => { const mid = LIFT.z + (s * LIFT.d) / 4; k.box(LIFT.x, mid, LIFT.w, LIFT.d / 2, FLOOR - 0.6, FLOOR, c.wood); for (const u of [-2, 2]) k.box(LIFT.x + u, mid, 0.5, LIFT.d / 2 - 0.3, FLOOR, FLOOR + 0.12, c.iron) }, [0, LIFT.z + (s * LIFT.d) / 2]))
      // it turns around its outer edge
      const pivot = new T.Group().add(flap)
      const edge: Corner = [0, FLOOR, LIFT.z + (s * LIFT.d) / 2]
      flap.position.set(0, -edge[1], -edge[2])
      pivot.position.set(...edge)
      flaps.push(pivot)
    }
    group.add(cabin, ...flaps)
    stand()
    lid.forEach((o) => (o.visible = false))
  }
  let me = { x: 1e9, y: 0, z: 1e9 }
  // ---------- two lamps, and what has come of the year 80 ----------
  const part = (draw: (k: Kit) => void) => { const k = new Kit(); draw(k); const all = lit(k.s.arrays(), paints, faces); for (const o of all) made.push((o as T.Mesh).geometry); const g = new T.Group().add(...all); group.add(g); return { g, blocks: k.blocks } }
  let [lamps, stands] = [null as T.Group | null, null as { state: number; g: T.Group } | null]
  function changes() {
    if (below && !lamps) {
      lamps = part((k) => { const [clay, iron, flame] = [new T.Color('#c4714a'), new T.Color('#4a4550'), neon('#ffc45a')]; for (const [x, y, z] of LAMPS) { k.bar([x, y + 0.5, z], [x, y + 4.6, z], 0.1, iron); k.drum(x, z, 0.62, y - 0.3, y + 0.16, clay, 8, 0.5); k.bar([x + 0.4, y - 0.05, z], [x + 1.1, y + 0.08, z], 0.32, clay); k.s.add(new T.ConeGeometry(0.2, 0.75, 6).translate(x + 1.06, y + 0.55, z), flame, 180) } }).g
    }
    if (BUILT.eighty && near(STATUE.at, 1600)) {
      const state = statue(story())
      if (stands?.state !== state && state) {
        stands?.g.removeFromParent()
        const { g, blocks } = part((k) => likeness(k, STATUE.at, STATUE.turn, state, myself()?.looks))
        stands = { state, g }
        addGround('mark colosseum statue', blocks, spot)
      }
    }
  }
  const near = ([x, z]: Point, r: number) => Math.hypot(me.x - x, me.z - z) < r
  const aboard = () => Math.abs(me.x - LIFT.x) < LIFT.w / 2 && Math.abs(me.z - LIFT.z) < LIFT.d / 2 && Math.abs(me.y - high) < 1.5
  const find = () => FINDS.find((f) => Math.abs(me.y - f.y) < 3 && near(f.at, 4.5))
  const atLift = () => high === to && below !== null && (aboard() || (near([LIFT.x, LIFT.z], 9) && Math.abs(me.y - (high === DEEP ? FLOOR : DEEP)) < 2))
  return {
    faces,
    lines: paints.lines,
    /** Ground that has to be level for what stands around it, in its frame. */
    pads: [AROUND.arch, AROUND.temple, ...forum.pads],
    /** Where the lawn has to go. */
    pit: CUT,
    pits: PITS,
    move(next: Spot) { spot = next; forum.move(next); for (const n of ['below', 'lift', 'statue']) moveLot(`mark colosseum ${n}`, spot) },
    /** x, y, z: where somebody is in the scene. whole: whether it is the near one that is shown. */
    tick(x: number, y: number, z: number, seconds: number, whole: boolean) {
      const [u, v] = turned(0, 0, -spot.turn, [x - spot.x, z - spot.z])
      me = { x: u, y, z: v }
      changes()
      forum.tick(u, v)
      if (!below && Math.hypot(u, v) < DEPTHS) dig()
      if (!below) return
      for (const o of [...below, cabin, ...flaps]) o.visible = whole
      for (const o of lid) o.visible = !whole
      if (high !== to) high = to > high ? Math.min(to, high + PACE * seconds) : Math.max(to, high - PACE * seconds)
      // up there it would be in the way, and those below want to go as well
      if (high === FLOOR && to === FLOOR) { rest = aboard() ? 0 : rest + seconds; if (rest > REST) to = DEEP } else rest = 0
      stand()
    },
    hint() {
      const f = find()
      if (f) return { say: f.hint, hint: 'E to look' }
      if (atLift()) return aboard() ? { say: 'The lift', hint: high === DEEP ? 'E to go up' : 'E to go down' } : { say: 'The lift', hint: 'E to call it' }
      return null
    },
    key(code: string) {
      if (code !== 'KeyE') return false
      const f = find()
      if (f) { say(f.says); return true }
      if (!atLift()) return false
      to = high === DEEP ? FLOOR : DEEP
      return true
    },
    dispose() {
      made.forEach((g) => g.dispose())
      for (const m of [faces, paints.lines]) m.dispose()
      forum.dispose()
      for (const n of ['below', 'lift', 'statue']) dropLot(`mark colosseum ${n}`)
    },
  }
}
