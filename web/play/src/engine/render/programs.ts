/**
 * Everything the graphics card runs is a program, and making one ready takes it anywhere from a tenth of a second to several. It does that on the side, as long as
 * nobody asks about one before it is done: the whole page stands still then. So whatever is drawn by one that isn't ready yet is left out of the picture until it is,
 * and who opens a curtain waits for `waiting()` to be none.
 *
 * It also draws a mesh with finishes (finishes.ts) once for each family of them that is on it, each with the program that knows these and no others.
 *
 * And it is where a piece of a town gets simpler with the distance. Its corners go to the graphics card once; each family begins with what is only drawn from far
 * away (a crown in place of its leaves) and ends with what is only drawn close by (bars, frames, the leaves). So either picture is one stretch of the same list,
 * and going from one to the other costs nothing. `mesh.userData.far` says which. In the same way only those squares of the ground are drawn that are in sight
 * (`geometry.userData.squares`): a mesh for each would have to be looked after, and that takes longer than it saves.
 */
import * as T from 'three'
import { familyOf } from '@/engine/paint/finishes'
import { type Square, stretches } from '@/engine/paint/squares'

/** programs: what one place may ask for, or it takes noticeably longer to get there. kept: of all the places one has been to; past that, what nothing is made of any more goes. letters: the length of one. `?perf` shows them, and in development the console says when it is too much. */
export const MOST = { programs: 110, kept: 160, letters: 72_000 }

type Program = { name: string; cacheKey: string; isReady: () => boolean; getUniforms: () => unknown; usedTimes: number; destroy: () => void }
export type Kin = { /** The corners, one family after the other. Nothing: there is only one. */ index: T.BufferAttribute | null; runs: { family: number; start: number; count: number; /** How many of its first corners are only for far away, and of its last only for close by. */ far?: number; near?: number }[]; layered?: boolean }
/** Which corners of a run are drawn. */
const stretch = (r: Kin['runs'][number], far: boolean) => (far ? { start: r.start, count: r.count - (r.near ?? 0) } : { start: r.start + (r.far ?? 0), count: r.count - (r.far ?? 0) })
/** How long the first look at programs that have just become ready may take from a picture, in milliseconds. */
const AT_ONCE = 6
/** Feet that a square of the ground may be higher or lower than its middle. */
const HILLY = 90
const NOT_YET = new Error('not ready yet')

/** A piece of a town: one RANK (solid.ts) for each triangle, and which corners it has. */
export type Piece = { ranks: ArrayLike<number>; index: ArrayLike<number> }
/** Sorts what a mesh is made of by family. codes: one for each triangle, 0 for none. Its corners stay where they are, as others know them by their number: only what is drawn goes by this. */
export function kinOf(codes: ArrayLike<number>, piece?: Piece): Kin {
  const [ranks, corner] = [piece?.ranks, piece?.index]
  const many: number[] = []
  for (let i = 0; i < codes.length; i++) if (codes[i]) { const f = familyOf(codes[i]); many[f] = (many[f] ?? 0) + 1 }
  const all = Object.keys(many).map(Number)
  const corners = codes.length * 3
  if (all.length < 2 && !ranks) return { index: null, runs: [{ family: all[0] ?? 0, start: 0, count: corners }] }
  // what has no finish can be drawn by any of them
  if (!all.length) all.push(0)
  const most = all.reduce((a, b) => (many[b] > many[a] ? b : a))
  many[most] = codes.length - all.reduce((n, f) => (f === most ? n : n + many[f]), 0)
  const runs: Kin['runs'] = []
  const own = (i: number) => (codes[i] ? familyOf(codes[i]) : most)
  // far, both, near: see RANK in solid.ts
  const place = (i: number) => (ranks ? (ranks[i] + 1) % 3 : 0)
  const parts: Record<number, [number, number, number]> = {}
  for (const f of all) parts[f] = [0, 0, 0]
  for (let i = 0; i < codes.length; i++) parts[own(i)][place(i)] += 3
  const next: Record<number, [number, number, number]> = {}
  let from = 0
  for (const f of all) {
    const [a, b, c] = parts[f]
    runs.push({ family: f, start: from, count: many[f] * 3, ...(ranks && { far: a, near: c }) })
    next[f] = [from, from + a, from + a + b]
    from += many[f] * 3
  }
  const index = (piece ? piece.index instanceof Uint16Array : corners < 65_536) ? new Uint16Array(corners) : new Uint32Array(corners)
  for (let i = 0; i < codes.length; i++) { const n = next[own(i)]; const k = n[place(i)]; for (let j = 0; j < 3; j++) index[k + j] = corner ? corner[i * 3 + j] : i * 3 + j; n[place(i)] = k + 3 }
  return { index: new T.BufferAttribute(index, 1), runs, ...(ranks && { layered: true }) }
}
/** Says it to a geometry that is drawn with finishes. */
export function sorted(g: T.BufferGeometry, codes: ArrayLike<number>, piece?: Piece) {
  return sortedAs(g, kinOf(codes, piece))
}
/** The same where it has been sorted already. */
export function sortedAs(g: T.BufferGeometry, kin: Kin) {
  g.userData.kin = kin
  // three.js only lets go of the order it finds there
  if (kin.index) g.addEventListener('dispose', () => { g.index = kin.index; queueMicrotask(() => { g.index = null }) })
  return g
}

const twins = new WeakMap<T.Material, T.Material[]>()
let ids = 0
/** The same material, and whatever is done to it is done to this one: only its program knows a single family of finishes. */
function twinOf(m: T.Material, family: number): T.Material {
  let all = twins.get(m)
  if (!all) twins.set(m, (all = []))
  if (all[family]) return all[family]
  const twin = Object.create(m, {
    id: { value: --ids },
    uuid: { value: T.MathUtils.generateUUID() },
    _listeners: { value: undefined, writable: true },
    onBeforeCompile: { value: (shader: T.WebGLProgramParametersWithUniforms, renderer: T.WebGLRenderer) => m.onBeforeCompile(Object.assign(shader, { family }), renderer) },
    customProgramCacheKey: { value: () => `${m.customProgramCacheKey()} of ${family}` },
  }) as T.Material
  m.addEventListener('dispose', () => T.Material.prototype.dispose.call(twin))
  return (all[family] = twin)
}
const finished = (g: T.BufferGeometry | undefined, m: T.Material) => (m.vertexColors && g?.userData.kin as Kin | undefined) || null
/** What something is really drawn with. */
export const paintsOf = (g: T.BufferGeometry | undefined, m: T.Material) => finished(g, m)?.runs.map((r) => twinOf(m, r.family)) ?? [m]

export type Programs = ReturnType<typeof start>
const known = new WeakMap<T.WebGLRenderer, Programs>()
export const programsOf = (renderer: T.WebGLRenderer) => { let p = known.get(renderer); if (!p) known.set(renderer, (p = start(renderer))); return p }

function start(renderer: T.WebGLRenderer) {
  const gl = renderer.getContext()
  const coming = new Set<Program>()
  /** Those that nobody has seen ready yet, and since when. */
  const asked = new Map<Program, number>()
  const ready = (p: Program) => {
    const from = asked.get(p)
    if (from === undefined) return true
    if (!p.isReady()) return false
    asked.delete(p)
    slowest = Math.max(slowest, performance.now() - from)
    return true
  }
  const waiting = () => { let n = 0; if (!gl.isContextLost()) for (const p of [...asked.keys()]) if (!ready(p)) n++; return n }
  let leaving = false // whether what isn't ready is left out
  let missed = false
  let shade = false // whether a shadow was
  let spent = 0
  let letters = 0
  let slowest = 0
  let told = false
  let here = 0 // asked for since one got to this place
  const programs = renderer.info.programs as unknown as Program[]
  /**
   * three.js finds its programs again in a map that it shows to nobody. What is let go of has to leave that as well: or it is handed out again, dead,
   * and whatever is drawn with it can't be seen. Each new one is put into it right after it was pushed, and that is when it is seen here.
   */
  let found: Map<unknown, unknown> | null = null
  const lookFor = (p: Program) => {
    const { set } = Map.prototype
    Map.prototype.set = function (key, value) {
      Map.prototype.set = set
      if (value === p) found = this
      return set.call(this, key, value)
    }
  }
  /** Lets go of what nothing is made of any more, the oldest first, as three.js would have done by itself. */
  const spare = (all: Program[]) => {
    for (const p of [...all]) {
      if (all.length < MOST.kept || !found) return
      if (p.usedTimes > 1) continue
      all.splice(all.indexOf(p), 1)
      found.delete(p.cacheKey)
      coming.delete(p)
      asked.delete(p)
      p.destroy()
    }
  }
  programs.push = function (this: Program[], ...some: Program[]) {
    spare(this)
    here += some.length
    for (const p of some) {
      // it is kept as long as there is room: whoever comes back would have to wait again
      p.usedTimes++
      coming.add(p)
      asked.set(p, performance.now())
      const look = p.getUniforms
      p.getUniforms = () => {
        if (leaving && coming.has(p) && (!ready(p) || spent > AT_ONCE)) throw NOT_YET
        const now = performance.now()
        coming.delete(p)
        const all = look.call(p)
        ready(p)
        spent += performance.now() - now
        p.getUniforms = look
        return all
      }
    }
    if (process.env.NODE_ENV !== 'production' && !told && (here > MOST.programs || this.length + some.length > MOST.kept)) { told = true; console.warn(`${here} shaders for one place, ${this.length + some.length} in all: see MOST in programs.ts`) }
    if (!found) lookFor(some[0])
    return Array.prototype.push.apply(this, some)
  }
  const send = gl.shaderSource
  gl.shaderSource = (shader, text) => {
    letters += text.length
    if (process.env.NODE_ENV !== 'production' && text.length > MOST.letters) console.warn(`A shader of ${text.length} letters, and ${MOST.letters} is the most: see programs.ts`)
    send.call(gl, shader, text)
  }

  const draw = renderer.renderBufferDirect
  type Draw = Parameters<typeof draw>
  function one(camera: Draw[0], scene: Draw[1], geometry: Draw[2], material: Draw[3], object: Draw[4], group: Draw[5]) {
    try { draw.call(renderer, camera, scene, geometry, material, object, group) } catch (e) {
      if (e !== NOT_YET) throw e
      missed = true
      if (!scene) shade = true // only shadows are drawn without one
    }
  }
  const [view, sight] = [new T.Frustum(), new T.Matrix4()]
  /** Stands in for one square, for whoever knows how high the land is there (land.ts). */
  const piece = new T.Mesh()
  const pieceAt = Object.assign(piece, { boundingSphere: new T.Sphere() }).boundingSphere
  renderer.renderBufferDirect = (camera, scene, geometry, material, object, group) => {
    // something stands in front of all of it. Its shadow may still be seen, and only shadows are drawn without a scene
    if (scene && object.userData.hidden) return
    // nobody looks at the color of a shadow, and a chip is far quicker at depth alone
    if (!scene) material.colorWrite = false
    const squares = geometry?.userData.squares as Square[] | undefined
    if (squares && !group) {
      view.setFromProjectionMatrix(sight.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse), camera.coordinateSystem, camera.reversedDepth)
      piece.matrixWorld = object.matrixWorld
      piece.material = material
      const seen = ({ at, far }: Square) => { pieceAt.center.set(at[0], 0, at[1]); pieceAt.radius = far + HILLY; return view.intersectsObject(piece) }
      for (const s of stretches(squares, seen)) one(camera, scene, geometry, material, object, { ...s, materialIndex: 0 } as never)
      return
    }
    const kin = finished(geometry, material)
    if (!kin) {
      // a shadow has no finish, but it is no larger than what throws it
      const own = geometry?.userData.kin as Kin | undefined
      if (!own?.layered || !own.index || group) return one(camera, scene, geometry, material, object, group)
      geometry.index = own.index
      for (const r of own.runs) { const s = stretch(r, !!object.userData.far); if (s.count) one(camera, scene, geometry, material, object, { ...s, materialIndex: 0 } as never) }
      geometry.index = null
      return
    }
    if (!kin.index) return one(camera, scene, geometry, twinOf(material, kin.runs[0].family), object, group)
    // a part of it goes by the corners as they are, and may have any finish
    if (group || (geometry.drawRange.count && geometry.drawRange.count !== Infinity)) return one(camera, scene, geometry, material, object, group)
    geometry.index = kin.index
    for (const r of kin.runs) { const s = stretch(r, !!object.userData.far); if (s.count) one(camera, scene, geometry, twinOf(material, r.family), object, { ...s, materialIndex: 0 } as never) }
    geometry.index = null
  }

  let patient = false
  return {
    /** For whoever takes one picture and has the time: it stands still for each program, and nothing is ever left out. */
    wait() { patient = true },
    /** Another place begins, and is counted by itself. */
    anew() { here = 0; told = false },
    /** How many are asked for and not ready. */
    waiting,
    /** Whether something was left out of this picture so far. */
    lacks: () => missed,
    /** Draws a picture without whatever isn't ready. Says whether all of it was there. */
    draw(f: () => void) {
      if (patient) return f(), true
      if (leaving) return f(), !missed
      leaving = true
      missed = false
      spent = 0
      if (shade) { shade = false; renderer.shadowMap.needsUpdate = true }
      try { f() } finally { leaving = false }
      return !missed
    },
    /** For who looks after what it costs. */
    cost: () => ({ programs: programs.length, here, letters, slowest, waiting: waiting() }),
  }
}
