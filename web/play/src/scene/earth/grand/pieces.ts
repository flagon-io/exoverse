/** A place that is made of several buildings, put up piece by piece: whatever is near with everything on it, and what is further off in a plainer drawing that has been there from the start. */
import * as T from 'three'
import { turned } from '@/rules/home/house'
import type { Kept } from '@/rules/places/galleria'
import type { Point } from '@/rules/home/plan'
import { addDecks, addGround, dropLot, moveLot } from '@/rules/play/walk'
import { roomy } from '@/scene/earth/famous/roomy'
import { GROUND } from '@/scene/earth/grass'
import { stands } from '@/scene/earth/land'
import { Kit } from '@/scene/earth/landmarks'
import { STONES, type Stones } from '@/scene/earth/roman/parts'
import { type Mesh, meshOf } from '@/engine/paint/solid'

export type Draw = (k: Kit, s: Stones, fine: boolean) => void
/** Its middle and how far it reaches, in the frame of the landmark. near: from how far on it is worth all of its lines. inner: rooms, of which there is nothing to see from further off than that. */
export type Piece = { at: Point; reach: number; draw: Draw[]; near?: number; inner?: boolean; /** It stands out over the whole town and shows through the haze, or belongs right in front of what does. */ tall?: boolean }
export type Level = { at: Point; turn: number; half: number; deep: number; rise: number }
/** A way that goes straight from one spot to another, whatever the land does under it: a bridge, or broad steps from one level down to the next. high: how far over the land it begins and ends. */
export type Way = { line: Point[]; half: number; high: [number, number]; rise?: number; /** It stands on the ground, with nothing under it, so whoever only follows a way of the map goes up it too. */ steps?: boolean }
/** Where lamps are on after dark: the middle of its front, on the plan of the place, and from there to the back. See litRoom() in land.ts. */
export type Lit = { at: Point; turn: number; half: number; deep: number; high: number }
export type Place = { pieces: Piece[]; lamps?: Lit[]; /** Those in it that somebody keeps: the middle of the front of each, on the plan of the place. */ shops?: (Kept & { front: Point; turn: number })[]; pads: Level[]; decks?: Way[]; /** What lies on the land like a street. */ road?: (k: Kit, s: Stones) => void }
export type Spot = { x: number; z: number; turn: number }
export type Paints = { faces: T.Material; lines: T.Material; shadow: T.Material }

/** How far from the edge of a piece it is still worth all of its lines, in feet. Back again takes a little more, or somebody on the line would see it change with each step. */
const NEAR = 850
const SLACK = 90

// ---------- indoors ----------
type Room = [from: number, to: number, sky: number, sun: number]
const rooms = new WeakMap<Kit, Room[]>()
/** Whatever is drawn by `draw` is in a room: it sees so much of the sky, from 0 to 1, and the sun gets to it or doesn't. */
export function indoors(k: Kit, sky: number, sun: 0 | 1, draw: () => void) {
  const from = k.s.size
  draw()
  rooms.set(k, [...(rooms.get(k) ?? []), [from, k.s.size, sky, sun]])
}
/** For every corner of a mesh what roomy() wants to know. */
function lightOf(k: Kit, mesh: Mesh) {
  const all = new Float32Array((mesh.points.length / 3) * 2).fill(1)
  for (const [from, to, sky, sun] of rooms.get(k) ?? []) for (let i = from * 3; i < to * 3; i++) { all[i * 2] = sky; all[i * 2 + 1] = sun }
  return new T.BufferAttribute(all, 2)
}

/** How much of the haze gets to it. All of it fades as the town around it does, or it would hang in the air from afar. What is tall shows through it, but past the end of the town only its upper part. */
const HAZE = 'mix(0.95, mix(0.13, 0.95, smoothstep(2500.0, 4200.0, -mvPosition.z) * (1.0 - smoothstep(60.0, 230.0, position.y))), hazeTall)'
export function hazier<M extends T.Material>(m: M, tall: boolean): M {
  const own = m.clone()
  own.defines = { ...m.defines, CLEAR: HAZE }
  stands(own, { clear: 1 }) // it says so itself
  // what the haze has swallowed whole isn't drawn at all, as the haze doesn't have quite the color of the sky behind it. And ink thins out in it
  if (m.userData.ink) Object.assign(own, { fog: true })
  own.onBeforeCompile = (shader, renderer) => {
    T.Material.prototype.onBeforeCompile.call(own, shader, renderer)
    shader.uniforms.hazeTall = { value: +tall }
    shader.vertexShader = shader.vertexShader.replace('void main() {', 'uniform float hazeTall;\nvoid main() {')
    shader.fragmentShader = shader.fragmentShader.replace('#include <fog_fragment>', `#include <fog_fragment>\n#ifdef USE_FOG\n\t${m.userData.ink ? 'gl_FragColor.a *= 1.0 - fogFactor' : 'if ( fogFactor > 0.98 ) discard'};\n#endif`)
  }
  return own
}
export function startPieces(group: T.Group, { shadow, ...theirs }: Paints, at: Spot, id: string, { pieces: all, pads, decks, road }: Place) {
  const [own, high] = [false, true].map((tall) => ({ faces: hazier(theirs.faces, tall), lines: hazier(theirs.lines, tall) }))
  let lit: T.Material | null = null
  let spot = at
  const s = STONES()
  const name = (i: number) => `mark ${id} around ${i}`
  const pieces = all.map((p, i) => {
    const put = (fine: boolean) => {
      const k = new Kit()
      for (const d of p.draw) d(k, s, fine)
      const mesh = k.s.arrays()
      const inside = rooms.has(k)
      if (inside) lit ??= roomy(own.faces as T.MeshLambertMaterial)
      const [body, ink] = meshOf(mesh, inside ? lit! : (p.tall ? high : own).faces, (p.tall ? high : own).lines, true) as [T.Mesh, T.LineSegments]
      if (inside) body.geometry.setAttribute('room', lightOf(k, mesh))
      body.customDepthMaterial = shadow
      body.layers.enable(GROUND)
      // a corner's `foot` says nothing about how far it reaches; the land's own height is added by whoever looks what is in view
      for (const o of [body, ink]) o.geometry.boundingSphere = new T.Sphere(new T.Vector3(p.at[0], 40, p.at[1]), p.reach + 160)
      group.add(body, ink)
      if (fine) addGround(name(i), k.blocks, spot)
      return [body, ink]
    }
    return { ...p, put, far: p.inner ? [] : put(false), fine: null as T.Object3D[] | null, close: false }
  })
  const over = `mark ${id} over`
  if (decks) {
    addGround(over, [], spot)
    addDecks(over, decks.map(({ line, half, high, rise = 0, steps }) => {
      const far = line.map((_, i) => line.slice(1, i + 1).reduce((sum, p, j) => sum + Math.hypot(p[0] - line[j][0], p[1] - line[j][1]), 0))
      const long = far.at(-1)!
      return { line, half, rails: [], stairs: steps ? 'flight' : undefined, over: { ends: [line[0], line.at(-1)!], high, part: far.map((f) => f / long), rise, long } }
    }))
  }
  const paving: T.Mesh[] = []
  if (road) {
    const k = new Kit()
    road(k, s)
    paving.push(...(meshOf(k.s.arrays(), own.faces, own.lines, true) as T.Mesh[]))
    for (const o of paving) o.frustumCulled = false
    paving[0].castShadow = false
    paving[0].layers.enable(GROUND)
    group.add(...paving)
  }
  return {
    /** Where the land is level for it, in the frame of the landmark. */
    pads,
    move(next: Spot) { spot = next; moveLot(over, spot); pieces.forEach((_, i) => moveLot(name(i), spot)) },
    /** u, v: where somebody is, in the same frame. */
    tick(u: number, v: number) {
      let built = false
      for (const p of pieces) {
        const near = p.near ?? NEAR
        const d = Math.hypot(u - p.at[0], v - p.at[1]) - p.reach
        // one at a time: each takes a moment
        if (!p.fine && !built && d < near + 500) { p.fine = p.put(true); built = true }
        p.close = !!p.fine && d < near + (p.close ? SLACK : 0)
        for (const o of p.fine ?? []) o.visible = p.close
        for (const o of p.far) o.visible = !p.close
      }
    },
    /** The same for a spot in the scene. */
    seen(x: number, z: number) { this.tick(...turned(0, 0, -spot.turn, [x - spot.x, z - spot.z])) },
    dispose() {
      for (const o of [...pieces.flatMap((p) => [...p.far, ...(p.fine ?? [])]), ...paving]) (o as T.Mesh).geometry.dispose()
      pieces.forEach((_, i) => dropLot(name(i)))
      dropLot(over)
      lit?.dispose()
      for (const m of [own, high]) { m.faces.dispose(); m.lines.dispose() }
    },
  }
}
