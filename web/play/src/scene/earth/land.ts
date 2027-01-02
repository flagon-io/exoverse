/**
 * The lay of the land. Everything in the game is worked out as if the world were level: walls, stairs, cars and people know
 * nothing about hills. Only when it is drawn does every corner go up or down by as much as the land does where it is, on the
 * graphics card, and so does whoever looks. What has a `foot` goes up as a whole, by the land at that spot, so that a house on
 * a slope stays level.
 */
import * as T from 'three'
import { FIELD } from '@/rules/home/lamplight'
import { CELL, EARTHY, ROCKY, steepsIn } from '@/rules/earth/grading'
import { EAVES, EDGE, OVERHEAD, type Propped, proppedAt } from '@/rules/earth/footing'
import { AMBER, GREEN } from '@/rules/earth/signals'
import { finish } from '@/engine/paint/finishes'
import { folded } from '@/engine/paint/soil'
import { speck } from '@/engine/render/specks'
import { flow, shiftWater } from './water'

export { CELL }
export const ACROSS = 512
const heights = new Float32Array(ACROSS * ACROSS)
const map = new T.DataTexture(heights, ACROSS, ACROSS, T.RedFormat, T.FloatType)
map.needsUpdate = true
/** How steep it is at each of them, up to two feet for one, for whatever is another color there. */
const steeps = new Uint8Array(ACROSS * ACROSS)
export const steepness = () => steeps
const steepMap = new T.DataTexture(steeps, ACROSS, ACROSS, T.RedFormat)
Object.assign(steepMap, { magFilter: T.LinearFilter, minFilter: T.LinearFilter, needsUpdate: true })
/** Goes up whenever the land, or what stands in for it under a home, is laid anew: whoever keeps a height asks for it again then. */
let layers = 0
export const layer = () => layers
type Box = [i0: number, j0: number, i1: number, j1: number]
const ALL: Box = [0, 0, ACROSS - 1, ACROSS - 1]
/** Hands the graphics card what has changed, and no more than that. */
const sent = [map, steepMap].map((t) => { const o = { t, whole: true }; t.onUpdate = () => void (o.whole = false); return o })
function send([i0, j0, i1, j1]: Box, /** Whether to look at how steep it is as well. */ steep = true) {
  layers++
  const [a, b, c, d] = around([i0, j0, i1, j1])
  if (steep) steepsIn(steeps, heights, ACROSS, ACROSS, [a, b, c, d], 2)
  for (const o of steep ? sent : sent.slice(0, 1)) {
    if ((d - b) * 2 > ACROSS) o.whole = true
    if (o.whole) o.t.clearUpdateRanges()
    else for (let j = b; j <= d; j++) o.t.addUpdateRange(j * ACROSS + a, c - a + 1)
    o.t.needsUpdate = true
  }
}
function sendSlopes() { sent[1].whole = true; steepMap.clearUpdateRanges(); steepMap.needsUpdate = true }
/** Where the slopes have to be looked at again, and from which row on. They only color the land, so they take their turn: a millisecond of a picture. */
let due: { box: Box; row: number }[] = []
const resteepIn = (box: Box) => void due.push({ box, row: box[1] })
/** With the corners around it, whose slopes go by it as well. */
const around = ([a, b, c, d]: Box): Box => [Math.max(0, a - 1), Math.max(0, b - 1), Math.min(ACROSS - 1, c + 1), Math.min(ACROSS - 1, d + 1)]
const holds = (o: Box, i: Box) => o[0] <= i[0] && o[1] <= i[1] && o[2] >= i[2] && o[3] >= i[3]
/** Where the first of the heights is in the scene. */
const start = new T.Vector2(-CELL * (ACROSS / 2), -CELL * (ACROSS / 2))
/** From where, and how far out, the world stands. Further off it is folded up into the ground, under the map that one flies over. */
const risen = new T.Vector3(0, 0, 1e9)
export const rise = (x: number, z: number, far: number, /** Whether the map lies around it, and no lawn is needed there. */ mapped = false) => { risen.set(x, z, far); cut.value = mapped ? 1 : 0 }
export const cut = { value: 0 }
/**
 * Which tiles stand there and which are still the map, for whoever looks at both at once: a table that both of them read, by the number of
 * the tile. A tile is there from one picture to the next, all of it, and the map comes off it dot by dot. (A circle that went by the
 * nearest tile that was missing took the whole city away whenever one was.)
 */
export const TILES = 32
const shownAt = new Uint8Array(TILES * TILES)
const shownMap = new T.DataTexture(shownAt, TILES, TILES, T.RedFormat)
shownMap.needsUpdate = true
export const STAGED = { shownMap: { value: shownMap }, /** How a spot of the scene becomes a tile. */ shownBy: { value: new T.Vector4() }, shownFrom: { value: new T.Vector2() }, /** The sides of a tile in feet. */ shownWide: { value: new T.Vector2(1, 1) }, /** Whether anybody goes by it. */ staged: { value: 0 } }
const slotOf = (e: number, s: number) => (((s % TILES) + TILES) % TILES) * TILES + (((e % TILES) + TILES) % TILES)
export function stage(on: boolean, over?: (x: number, z: number) => [number, number], sides?: [[number, number], [number, number]]) {
  STAGED.staged.value = +on
  if (!on) { shownAt.fill(0); shownMap.needsUpdate = true }
  if (!over || !sides) return
  const [o, a, b] = [over(0, 0), over(1000, 0), over(0, 1000)]
  STAGED.shownBy.value.set((a[0] - o[0]) / 1000, (a[1] - o[1]) / 1000, (b[0] - o[0]) / 1000, (b[1] - o[1]) / 1000)
  // near zero, where the graphics card can tell an inch
  STAGED.shownFrom.value.set(...(o.map((v) => ((v % TILES) + TILES) % TILES) as [number, number]))
  STAGED.shownWide.value.set(...(sides.map((v) => Math.hypot(...v)) as [number, number]))
}
/** share: 0 for a tile that is still the map, 1 for one that nothing of the map lies on any more. */
export function showTile(e: number, s: number, share: number) {
  const [k, v] = [slotOf(e, s), share <= 0 ? 0 : Math.max(1, Math.round(share * 255))]
  if (shownAt[k] === v) return
  shownAt[k] = v
  shownMap.needsUpdate = true
}
export const SHOWN = /* glsl */ `
  uniform sampler2D shownMap; uniform vec4 shownBy; uniform vec2 shownFrom, shownWide; uniform float staged;
  vec2 tileAt(vec2 spot) { return shownFrom + spot.x * shownBy.xy + spot.y * shownBy.zw; }
  float shownOn(vec2 tile) { return texelFetch(shownMap, ivec2(mod(floor(tile), ${TILES}.0)), 0).r; }`
/** The colors of the ground, over the same part of the world as the heights. */
export const SOILS = 128
export const soil = new Uint8Array(SOILS * SOILS * 4)
export const soilMap = new T.DataTexture(soil, SOILS, SOILS)
Object.assign(soilMap, { colorSpace: T.SRGBColorSpace, magFilter: T.LinearFilter, minFilter: T.LinearFilter, needsUpdate: true })
export const stoneTint = { value: new T.Color('#b5aba3') }
export const landFrom = () => start
/** What homes stand on where the ground next to them is lower (footing.ts). The nearest of them, as the graphics card has room for only so many. */
const PROPS = 24
let props: Propped[] = []
export const LAND = { land: { value: map }, landStart: { value: start }, risen: { value: risen }, propAt: { value: new Float32Array(PROPS * 4) }, propBy: { value: new Float32Array(PROPS * 3) }, props: { value: 0 } }
/** Has whatever is on these stand as high as they do, whatever the land does there. */
export function prop(all: Propped[]) {
  layers++
  props = all.slice(0, PROPS)
  LAND.props.value = props.length
  props.forEach((p, i) => {
    const a = (p.turn * Math.PI) / 180
    LAND.propAt.value.set([p.x, p.z, p.half, p.deep], i * 4)
    LAND.propBy.value.set([Math.cos(a), Math.sin(a), p.high], i * 3)
  })
}
/** Where the home is, by which whatever is painted on the ground stays where it is when the scene moves. */
export const landHome = { value: new T.Vector2() }
/**
 * Where the ground is too steep for anything to grow, for a fragment shader: `bareOf` is how steep it is with a ragged edge, `EARTHY`
 * where the green ends and `ROCKY` where the rock begins. Whatever lies on the ground goes by the same, and leaves it bare.
 */
const ROCKS = { steepMap: { value: steepMap }, landStart: { value: start }, landHome }
const ROCK = /* glsl */ `
  uniform sampler2D steepMap;
  uniform vec2 landStart, landHome;
  const float EARTHY = ${EARTHY.toFixed(3)}, ROCKY = ${ROCKY.toFixed(3)};
  float rockGrain(vec2 p) { p = fract(p * vec2(0.1031, 0.1030)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x); }
  float rockWash(vec2 p) {
    vec2 i = floor(p), f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(mix(rockGrain(i), rockGrain(i + vec2(1, 0)), f.x), mix(rockGrain(i + vec2(0, 1)), rockGrain(i + vec2(1, 1)), f.x), f.y);
  }
  float bareOf(vec2 spot) {
    float steep = texture2D(steepMap, ((spot - landStart) / ${CELL}.0 + 0.5) / ${ACROSS}.0).r * 2.0;
    if (steep < 0.3) return steep;
    vec2 at = ${folded('spot - landHome', 40960)};
    return steep + (rockWash(at / 13.0) * 0.6 + rockWash(at / 4.0) * 0.4 - 0.5) * 0.24;
  }`
export const rocks = () => ({ uniforms: { ...ROCKS, land: LAND.land }, glsl: `uniform highp sampler2D land;\n${ROCK}\n${LIFT}` })
/** For what lies on the ground and gives way to bare earth and rock. */
export const yields = <M extends T.Material>(m: M): M => {
  m.userData.yields = true
  return m
}
function giveWay(shader: Shader) {
  Object.assign(shader.uniforms, ROCKS)
  shader.vertexShader = shader.vertexShader
    .replace('void main() {', 'varying vec2 bareAt;\nvoid main() {')
    .replace('#include <project_vertex>', '#include <project_vertex>\nbareAt = (modelMatrix * vec4(transformed, 1.0)).xz;')
  shader.fragmentShader = shader.fragmentShader.replace('void main() {', `varying vec2 bareAt;\n${ROCK}\nvoid main() {\nif (bareOf(bareAt) > EARTHY) discard;`)
}
/** No hills at all, for whatever stands on a small stage of its own. */
const nowhere = { land: Object.assign(new T.DataTexture(new Uint8Array(ACROSS * ACROSS), ACROSS, ACROSS, T.RedFormat), { needsUpdate: true }), risen: new T.Vector3(0, 0, 1e9) }
/** Whether what is drawn just now is lifted by no hill. */
let level = false
/** Draws something that has nothing to do with the world around the player: a figure in a menu, a thing on a counter. Else it would stand as high as the land does where the game is. */
export function onStage(draw: () => void) {
  const was = level
  level = true
  const [land, far, dark, many] = [LAND.land.value, LAND.risen.value, AFTER_DARK.afterDark.value, LAND.props.value]
  LAND.props.value = 0
  Object.assign(LAND.land, { value: nowhere.land }); LAND.risen.value = nowhere.risen; AFTER_DARK.afterDark.value = new T.Vector3()
  try { draw() } finally { level = was; LAND.land.value = land; LAND.risen.value = far; AFTER_DARK.afterDark.value = dark; LAND.props.value = many }
}

/** Draws a place that isn't on the earth. What stands there keeps clear of the hills at home by itself (still), but its shadow doesn't, and would lie a few feet next to it. */
export function offEarth(draw: () => void) {
  const was = level
  level = true
  const [land, far, many] = [LAND.land.value, LAND.risen.value, LAND.props.value]
  LAND.props.value = 0
  Object.assign(LAND.land, { value: nowhere.land }); LAND.risen.value = nowhere.risen
  try { draw() } finally { level = was; LAND.land.value = land; LAND.risen.value = far; LAND.props.value = many }
}

const most = ACROSS - 1.001
/** How high whoever is there stands: on the land, or on what holds a house above it. The graphics card reckons the same way. y: how far above the floor. */
export const lift = (x: number, z: number, y = 0) => (props.length ? proppedAt(props, x, z, y) : null) ?? landAt(x, z)
/** The land alone, without what holds a house above it. */
export function landAt(x: number, z: number) {
  const u = Math.max(0, Math.min(most, (x - start.x) / CELL)), v = Math.max(0, Math.min(most, (z - start.y) / CELL))
  const i = Math.floor(u), j = Math.floor(v), p = u - i, q = v - j
  const k = j * ACROSS + i
  // over the same two triangles as the ground is drawn with, or a road would cut into it
  return p + q <= 1 ? heights[k] * (1 - p - q) + heights[k + 1] * p + heights[k + ACROSS] * q : heights[k + ACROSS + 1] * (p + q - 1) + heights[k + 1] * (1 - q) + heights[k + ACROSS] * (1 - p)
}
/** How many feet it climbs over a foot, to the right and down the plan, without the kinks between two heights. */
export function slope(x: number, z: number): [number, number] {
  const r = 12
  return [(landAt(x + r, z) - landAt(x - r, z)) / (2 * r), (landAt(x, z + r) - landAt(x, z - r)) / (2 * r)]
}
/** By how many heights land that begins there has moved on from what lies there now, or null where the two don't meet. */
export function movedOn(x: number, z: number): [di: number, dj: number] | null {
  const [u, v] = [(x - start.x) / CELL, (z - start.y) / CELL], by: [number, number] = [Math.round(u), Math.round(v)]
  return Math.hypot(u - by[0], v - by[1]) < 0.01 ? by : null
}
/** Moves a whole table over by some columns and rows, in place: another one of that size takes longer to come by than to fill. */
function moveOver(list: Float32Array | Uint8Array, di: number, dj: number) {
  const [i0, i1] = [Math.max(0, -di), Math.min(ACROSS, ACROSS - di)], [j0, j1] = [Math.max(0, -dj), Math.min(ACROSS, ACROSS - dj)]
  if (i1 <= i0) return
  // no row is written over before it has moved
  const row = (j: number) => list.copyWithin(j * ACROSS + i0, (j + dj) * ACROSS + i0 + di, (j + dj) * ACROSS + i1 + di)
  if (dj >= 0) for (let j = j0; j < j1; j++) row(j)
  else for (let j = j1 - 1; j >= j0; j--) row(j)
}
/** Lays the land anew around a spot. */
export function layLand(x: number, z: number, /** Of a spot, or of all of them, where they have been worked out already. */ height: ((x: number, z: number) => number) | Float32Array, same = false, /** Lets it sink or rise to where it should be, for whoever is watching. */ glide = false, /** Where it is there at once all the same, as something new stands on it. */ once?: (x: number, z: number) => boolean) {
  // what was there before only moves over, as long as it is the same land
  const [u, v] = [(x - start.x) / CELL, (z - start.y) / CELL]
  const [di, dj] = [Math.round(u), Math.round(v)]
  const fits = Math.hypot(u - di, v - dj) < 0.01
  /** It only moves on: all that both have in common stays, whatever still sinks or rises goes on doing so, and only the edge is new. */
  const on = same && fits
  const seen = glide && fits && !on ? heights.slice() : null
  if (gliding && !(on && glide)) { heights.set(gliding.to); resteepIn(around(gliding.box)); gliding = null }
  // from where to where a row has any of what was there, which is the same for all of them
  const [i0, i1] = [Math.max(0, -di), Math.max(Math.max(0, -di), Math.min(ACROSS, ACROSS - di))]
  const moves = fits && Math.abs(di) < ACROSS / 4 && Math.abs(dj) < ACROSS / 4
  const lists = on ? [heights, ...(gliding ? [gliding.from, gliding.to] : [])] : [heights]
  start.set(x, z)
  if (on) for (const list of lists) moveOver(list, di, dj)
  if (!on && typeof height !== 'function') heights.set(height)
  else for (let j = 0; j < ACROSS; j++) {
    const known = on && j + dj >= 0 && j + dj < ACROSS && i1 > i0
    for (let i = 0; i < ACROSS; i++) {
      if (known && i === i0) i = i1
      if (i >= ACROSS) break
      const high = typeof height === 'function' ? height(x + i * CELL, z + j * CELL) : height[j * ACROSS + i]
      for (const list of lists) list[j * ACROSS + i] = high
    }
  }
  if (gliding) {
    const [a, b, c, d] = gliding.box
    const box: Box = [Math.max(0, a - di), Math.max(0, b - dj), Math.min(ACROSS - 1, c - di), Math.min(ACROSS - 1, d - dj)]
    gliding = box[0] > box[2] || box[1] > box[3] ? null : { ...gliding, box }
  }
  if (seen) {
    const to = heights.slice()
    let most = 0
    // only where it changes, which mostly is a street or two
    const box: Box = [ACROSS, ACROSS, 0, 0]
    for (let j = Math.max(0, -dj); j < Math.min(ACROSS, ACROSS - dj); j++)
      for (let i = i0, k = j * ACROSS + i0, n = (j + dj) * ACROSS + i0 + di; i < i1; i++, k++, n++) {
        const was = seen[n]
        if (Math.abs(was - to[k]) < 0.02 || once?.(x + i * CELL, z + j * CELL)) continue
        most = Math.max(most, Math.abs(was - to[k]))
        heights[k] = was
        box[0] = Math.min(box[0], i); box[1] = Math.min(box[1], j); box[2] = Math.max(box[2], i); box[3] = Math.max(box[3], j)
      }
    if (most > 0.02) gliding = { from: heights.slice(), to, at: 0, box }
    else heights.set(to)
  }
  if (!moves) { due = []; return send(ALL) }
  // they only color it: those that are known move over, and the edge takes what is next to it until somebody looks there
  moveOver(steeps, di, dj)
  for (let j = 0; j < ACROSS; j++) {
    const row = Math.max(Math.max(0, -dj), Math.min(Math.min(ACROSS, ACROSS - dj) - 1, j)), k = j * ACROSS
    if (row !== j) steeps.copyWithin(k, row * ACROSS, (row + 1) * ACROSS)
    if (i0) steeps.fill(steeps[k + i0], k, k + i0)
    if (i1 < ACROSS) steeps.fill(steeps[k + i1 - 1], k + i1, k + ACROSS)
  }
  due = !on ? [] : due.flatMap(({ box: [a, b, c, d], row }) => {
    const box: Box = [Math.max(0, a - di), Math.max(0, b - dj), Math.min(ACROSS - 1, c - di), Math.min(ACROSS - 1, d - dj)]
    return box[0] > box[2] || box[1] > box[3] ? [] : [{ box, row: Math.max(box[1], row - dj) }]
  })
  // what is new, and what has become the edge on the other side. Where all of it may be another land, all of it
  const side = (n: number, whole: (from: number, to: number) => Box) => { if (n) { resteepIn(n > 0 ? whole(ACROSS - n - 1, ACROSS - 1) : whole(0, -n)); resteepIn(n > 0 ? whole(0, 0) : whole(ACROSS - 1, ACROSS - 1)) } }
  side(di, (from, to) => [from, 0, to, ACROSS - 1])
  side(dj, (from, to) => [0, from, ACROSS - 1, to])
  if (!on) resteepIn(ALL)
  send(ALL, false)
  sendSlopes()
}
/** Looks at some more of them. */
function resteep() {
  if (!due.length) return
  const began = performance.now()
  while (due.length && performance.now() - began < 1) {
    const { box: [a, , c, d], row } = due[0]
    // some rows at once, as looking at the clock takes as long as a short one
    const to = Math.min(d, row + Math.ceil(2048 / (c - a + 1)))
    steepsIn(steeps, heights, ACROSS, ACROSS, [a, row, c, to], 2)
    due[0].row = to + 1
    if (to >= d) { due.shift(); sendSlopes() }
  }
}
/** Lays a piece of the land anew, and has it sink or rise to that. now: at once, while nobody looks. */
export function patchLand([x0, z0, x1, z1]: [number, number, number, number], height: (x: number, z: number) => number, now = false, once?: (x: number, z: number) => boolean) {
  const to = gliding?.to ?? heights.slice()
  const [i0, j0, i1, j1] = [(x0 - start.x) / CELL, (z0 - start.y) / CELL, (x1 - start.x) / CELL, (z1 - start.y) / CELL].map((v, k) => Math.max(0, Math.min(ACROSS - 1, k < 2 ? Math.floor(v) : Math.ceil(v)))) as Box
  if (j1 < j0 || i1 < i0) return
  let [most, some] = [0, false]
  for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
    const k = j * ACROSS + i
    to[k] = height(start.x + i * CELL, start.y + j * CELL)
    if (!now && once?.(start.x + i * CELL, start.y + j * CELL)) { heights[k] = to[k]; if (gliding) gliding.from[k] = to[k]; some = true }
    most = Math.max(most, Math.abs(to[k] - heights[k]))
    if (now) heights[k] = to[k]
  }
  if (now) {
    // whatever is still on its way arrives a little later, but not here
    if (gliding) for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) gliding.from[j * ACROSS + i] = to[j * ACROSS + i]
    return send([i0, j0, i1, j1])
  }
  if (some) send([i0, j0, i1, j1])
  if (most < 0.02) return
  const box = gliding?.box
  gliding = { from: heights.slice(), to, at: 0, box: box ? [Math.min(i0, box[0]), Math.min(j0, box[1]), Math.max(i1, box[2]), Math.max(j1, box[3])] : [i0, j0, i1, j1] }
}
let gliding: { from: Float32Array; to: Float32Array; at: number; /** Only here. */ box: Box } | null = null
/** For how long nobody has looked at the slopes of what moves. */
let unseen = 0
/** Moves the land on to where better heights have it. */
export function tickLand(seconds: number) {
  resteep()
  if (!gliding) return
  gliding.at = Math.min(1, gliding.at + seconds / 1.4)
  const k = gliding.at * gliding.at * (3 - 2 * gliding.at)
  const { from, to, box } = gliding
  for (let j = box[1]; j <= box[3]; j++) for (let i = j * ACROSS + box[0], end = j * ACROSS + box[2]; i <= end; i++) heights[i] = from[i] + (to[i] - from[i]) * k
  if (gliding.at >= 1) gliding = null
  send(box, false)
  // on the way they are looked at now and then, and once more where it ends
  const all = around(box)
  if (gliding && ((unseen += seconds) < 0.25 || due.some((o) => holds(o.box, all)))) return
  unseen = 0
  resteepIn(all)
}
export function shiftLand(x: number, z: number) {
  shiftWater(x, z)
  start.x -= x
  start.y -= z
  prop(props.map((p) => ({ ...p, x: p.x - x, z: p.z - z })))
}
export const levelLand = () => { prop([]); layLand(-CELL * (ACROSS / 2), -CELL * (ACROSS / 2), () => 0) }

const LIFT = /* glsl */ `
  float landLift(vec2 at) {
    vec2 q = clamp((at - landStart) / ${CELL}.0, 0.0, ${most.toFixed(3)});
    ivec2 i = ivec2(floor(q));
    vec2 f = fract(q);
    float b = texelFetch(land, i + ivec2(1, 0), 0).r, c = texelFetch(land, i + ivec2(0, 1), 0).r;
    // the corner of the triangle that isn't on the slant, on this side of it or on the other
    float over = step(1.0, f.x + f.y);
    float a = texelFetch(land, i + ivec2(int(over)), 0).r;
    f = mix(f, 1.0 - f.yx, over);
    return a * (1.0 - f.x - f.y) + b * f.x + c * f.y;
  }`
export const HEAD = /* glsl */ `
  uniform highp sampler2D land;
  uniform vec2 landStart;
  uniform vec4 landHow; // see stands()
  attribute vec2 foot;
  attribute vec4 span;
  attribute float part;
${LIFT}
  uniform vec3 risen;
  uniform vec4 propAt[${PROPS}];
  uniform vec3 propBy[${PROPS}];
  uniform int props;
  /** How high something stands that is so far above the floor there: see proppedAt. */
  float stoodLift(vec3 at) {
    float best = at.y > ${OVERHEAD.toFixed(1)} ? ${EAVES.toFixed(1)} : ${EDGE.toFixed(1)}, high = 0.0;
    bool on = false;
    for (int i = 0; i < props; i++) {
      vec2 d = at.xz - propAt[i].xy, by = propBy[i].xy;
      vec2 q = abs(vec2(d.x * by.x + d.y * by.y, d.y * by.x - d.x * by.y)) - propAt[i].zw;
      float far = max(q.x, q.y);
      if (far < best) { best = far; high = propBy[i].z; on = true; }
    }
    return on ? high : landLift(at.xz);
  }
  /** Puts a spot of the level world where it is drawn. */
  float landed_y(vec3 at, vec2 spot, float ground, float whole) {
    // what stands on it is gone before the map takes over; the land itself stays where it is until the map lies there, or there would be a fold between them.
    // whole: a house knows where it stands, and is there from one picture to the next, behind that of the map (quilt.ts), which leaves a little closer by.
    // It never grows: whatever is taller than the one in front of it would be seen getting up
    float far = distance(spot, risen.xy) / risen.z;
    float up = 1.0 - mix(smoothstep(0.91, 0.97, far), step(0.925, far), whole);
    return at.y * up + ground - 110.0 * smoothstep(0.95, 1.03, far) - 1200.0 * smoothstep(1.0, 1.5, far);
  }
  float landUnder(vec4 world) {
    vec2 spot = world.xz, end = spot;
    float whole = 0.0;
    if (landHow.x > 1.5) {
      // straight from one end of the bridge to the other, whatever the land does under it
      spot = (modelMatrix * vec4(span.x, 0.0, span.y, 1.0)).xz;
      end = (modelMatrix * vec4(span.z, 0.0, span.w, 1.0)).xz;
    } else if (landHow.x > 0.5) {
      whole = step(foot.x, 1.0e8);
      spot = mix(spot, (modelMatrix * vec4(foot.x, 0.0, foot.y, 1.0)).xz, whole);
    }
    // what lies on the ground lies under all that stands there
    float ground = landHow.x > 1.5 || landHow.w > 0.5 ? landLift(spot) : stoodLift(vec3(spot.x, whole > 0.5 ? 0.0 : world.y, spot.y));
    if (landHow.x > 1.5) { ground = mix(ground, landLift(end), part); spot = world.xz; }
    // a famous thing is there from as far as one can see it: the map makes room for it
    return landHow.y > 0.5 ? world.y + ground : landed_y(world.xyz, spot, ground, whole);
  }
`
const lifted = (name: 'project_vertex' | 'worldpos_vertex', from: string, to: string) => {
  const chunk = T.ShaderChunk[name]
  if (!chunk.includes(from)) throw new Error(`three.js draws in another way now: ${name}`)
  return chunk.replace(from, to)
}
const PROJECT = lifted('project_vertex', 'mvPosition = modelViewMatrix * mvPosition;', 'vec4 landed = modelMatrix * mvPosition;\nlanded.y = landUnder(landed);\nmvPosition = viewMatrix * landed;')
const WORLD = lifted('worldpos_vertex', 'worldPosition = modelMatrix * worldPosition;', 'worldPosition = landed; // it was worked out for the picture already')
type Shader = { vertexShader: string; fragmentShader: string; uniforms: Record<string, { value: unknown }> }
const SPRITE = 'vec4 mvPosition = modelViewMatrix[ 3 ];'
if (!T.ShaderLib.sprite.vertexShader.includes(SPRITE)) throw new Error('three.js draws sprites in another way now')
/** What something stands on the land with, and how much of the haze gets to it: for all of what is drawn by the same shader these are numbers, as every other shader takes its time to be made ready. */
type Stand = { /** By a `foot` for each corner, or between the two ends of a `span`. Else every corner goes by the land under it. */ on?: 'foot' | 'span'; /** It is there from as far as one can see it, also where the land isn't. */ stays?: boolean; clear?: number; /** It is the ground, or painted on it, and never on what a house stands on. */ lies?: boolean }
export const stands = <M extends T.Material>(m: M, how: Stand): M => {
  m.userData.stands = { ...m.userData.stands, ...how }
  return m
}
export function lay(shader: Shader, { on, stays, clear = 1, lies }: Stand = {}) {
  shader.uniforms.landHow = { value: new T.Vector4(on === 'span' ? 2 : on ? 1 : 0, +!!stays, clear, +!!lies) }
  // a sprite, which always faces whoever looks, has only the spot it is at
  if (shader.vertexShader.includes(SPRITE)) {
    Object.assign(shader.uniforms, LAND)
    shader.vertexShader = HEAD + shader.vertexShader.replace(SPRITE, 'vec4 landed = modelMatrix[3];\nlanded.y = landUnder(landed);\nvec4 mvPosition = viewMatrix * landed;')
    return
  }
  if (!shader.vertexShader.includes('#include <project_vertex>')) return
  Object.assign(shader.uniforms, LAND)
  shader.vertexShader = HEAD + shader.vertexShader.replace('#include <project_vertex>', PROJECT).replace('#include <worldpos_vertex>', WORLD)
    .replace('#include <fog_vertex>', '#include <fog_vertex>\n#ifdef USE_FOG\n  vFogDepth *= landHow.z;\n#endif')
}
/** What goes along with whoever looks, like the sky, has nothing to do with the land. */
export const still = <M extends T.Material>(m: M): M => {
  m.userData.still = true
  return m
}
/** How much snow lies on everything that is out in it. */
const SNOW = { snowLies: { value: 0 }, snowTint: { value: new T.Color('#f7fafc') } }
export function snowLies(k: number, color: T.Color) {
  SNOW.snowLies.value = k
  SNOW.snowTint.value.copy(color)
}
/** Snow stays on this where it faces up. much: what of it stays, as on a road it hardly does. */
export const snowy = <M extends T.Material>(m: M, much: number): M => {
  m.userData.snowy = much
  return m
}
function cover(shader: Shader, much: number) {
  Object.assign(shader.uniforms, SNOW, { snowMuch: { value: much } })
  shader.vertexShader = shader.vertexShader
    .replace('void main() {', 'varying float snowUp;\nvarying vec2 snowAt;\nvoid main() {')
    .replace('#include <project_vertex>', '#include <project_vertex>\nsnowUp = normalize(mat3(modelMatrix) * objectNormal).y;\nsnowAt = (modelMatrix * vec4(transformed, 1.0)).xz;')
  shader.fragmentShader = shader.fragmentShader
    .replace('void main() {', `uniform float snowLies, snowMuch;
      uniform vec3 snowTint;
      varying float snowUp;
      varying vec2 snowAt;
      float snowGrain(vec2 p) { p = fract(p * vec2(0.1031, 0.1030)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x); }
      float snowDrift(vec2 p) {
        vec2 i = floor(p), f = fract(p);
        f = f * f * (3.0 - 2.0 * f);
        return mix(mix(snowGrain(i), snowGrain(i + vec2(1, 0)), f.x), mix(snowGrain(i + vec2(0, 1)), snowGrain(i + vec2(1, 1)), f.x), f.y);
      }
      void main() {`)
    .replace('#include <color_fragment>', `#include <color_fragment>
      if (snowLies * snowMuch > 0.0) {
        float up = gl_FrontFacing ? snowUp : -snowUp;
        // it comes down in patches, and what little there is on a slope lies thin
        float drift = snowDrift(snowAt * 0.45) * 0.6 + snowDrift(snowAt * 0.11) * 0.4;
        float lies = smoothstep(0.0, 0.25, snowLies * snowMuch * 1.25 - drift) * smoothstep(0.3, 0.62, up);
        diffuseColor.rgb = mix(diffuseColor.rgb, snowTint, lies * 0.92);
      }`)
}
const GRAIN = /* glsl */ `
  float brushGrain(vec2 p) { p = fract(p * vec2(0.1031, 0.1030)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x); }
  float brushStroke(vec2 p) {
    vec2 i = floor(p), f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(mix(brushGrain(i), brushGrain(i + vec2(1, 0)), f.x), mix(brushGrain(i + vec2(0, 1)), brushGrain(i + vec2(1, 1)), f.x), f.y);
  }`
/** What someone with a fine brush adds to flat paint: what it is depends on what it is painted on. All of it is gone before it could flicker. */
const DETAIL = {
  // darker towards the foot, and flecks in the plaster of what is light enough to be a wall
  wall: `if (brushHow > 0.5 && abs(brushUp.y) < 0.6) {
      diffuseColor.rgb *= mix(vec3(0.84, 0.82, 0.9), vec3(1.0), smoothstep(-0.5, 5.0, brushAt.y));
      vec2 at = (abs(brushUp.x) > abs(brushUp.z) ? brushAt.zy : brushAt.xy) * vec2(0.62, 0.85);
      float wide = max(fwidth(at.x), fwidth(at.y));
      vec2 cell = floor(at);
      float one = brushGrain(cell);
      vec2 off = fract(at) - vec2(0.25 + 0.5 * brushGrain(cell + 7.0), 0.25 + 0.5 * brushGrain(cell + 19.0));
      float tilt = brushGrain(cell + 31.0) * 1.6 - 0.8;
      vec2 r = vec2(off.x * cos(tilt) - off.y * sin(tilt), off.x * sin(tilt) + off.y * cos(tilt));
      float fleck = (1.0 - smoothstep(0.024, 0.024 + wide * 1.4, abs(r.y))) * (1.0 - smoothstep(0.1, 0.1 + wide, abs(r.x))) * step(one, 0.42);
      float light_ = dot(diffuseColor.rgb, vec3(0.2126, 0.7152, 0.0722));
      #ifdef HAS_FINISH
        if (finishCode > 0) fleck = 0.0;
      #endif
      diffuseColor.rgb *= 1.0 - 0.34 * fleck * smoothstep(0.38, 0.44, light_) * (1.0 - smoothstep(0.03, 0.09, wide));
    }`,
  // patches where it was mended, and a crack here and there
  road: `if (brushHow > 0.5) {
      vec2 at = brushAt.xz;
      float wide = max(fwidth(at.x), fwidth(at.y));
      float patch_ = brushStroke(at / 23.0) * 0.7 + brushStroke(at / 6.0) * 0.3;
      float soft = 0.012 + wide / 23.0;
      diffuseColor.rgb *= 1.0 + 0.07 * smoothstep(0.58 - soft, 0.58 + soft, patch_) - 0.05 * smoothstep(0.4 + soft, 0.4 - soft, patch_);
      float way = brushStroke(at / 7.0) * 0.75 + brushStroke(at / 1.3) * 0.25;
      float crack = 1.0 - smoothstep(0.004, 0.004 + fwidth(way) * 1.3, abs(way - 0.5));
      diffuseColor.rgb *= 1.0 - 0.5 * crack * smoothstep(0.6, 0.64, brushStroke(at / 31.0 + 9.0)) * (1.0 - smoothstep(0.08, 0.3, wide));
    }`,
  none: '',
}
/** on: whether it is this material that has it, or only another one that is drawn by the same shader. */
function brush(shader: Shader, what: keyof typeof DETAIL, on = true) {
  if (!DETAIL[what]) return
  shader.uniforms.brushHow = { value: +on }
  shader.vertexShader = shader.vertexShader
    .replace('void main() {', 'varying vec3 brushAt;\nvarying vec3 brushUp;\nvoid main() {')
    .replace('#include <project_vertex>', '#include <project_vertex>\nbrushAt = transformed;\nbrushUp = objectNormal;')
  shader.fragmentShader = shader.fragmentShader
    .replace('void main() {', `uniform float brushHow;\nvarying vec3 brushAt;\nvarying vec3 brushUp;\n${GRAIN}\nvoid main() {`)
    .replace('#include <color_fragment>', `#include <color_fragment>\n${DETAIL[what]}`)
}
/** Has a material painted with more than one flat color. */
export const detailed = <M extends T.Material>(m: M, what: keyof typeof DETAIL | 'water'): M => {
  m.userData.detail = what
  return m
}
// light the way a cartoon has it: a side is lit, half lit or in the shade, and a shadow has a clean edge
{
  const chunk = T.ShaderChunk as Record<string, string>
  const swap = (name: string, from: string, to: string) => {
    if (chunk[name].includes(to)) return // the module was loaded anew
    if (!chunk[name].includes(from)) throw new Error(`three.js has another ${name} now`)
    chunk[name] = chunk[name].replaceAll(from, to)
  }
  swap('lights_lambert_pars_fragment', 'vec3 irradiance = dotNL * directLight.color;', 'float cel = 0.5 * smoothstep(0.03, 0.06, dotNL) + 0.42 * smoothstep(0.42, 0.45, dotNL);\n\tvec3 irradiance = cel * directLight.color;\n\tcelLit = max( celLit, max( irradiance.r, irradiance.b ) );')
  swap('lights_lambert_pars_fragment', 'varying vec3 vViewPosition;', 'varying vec3 vViewPosition;\nfloat celLit = 0.0; // how much of a light with a direction gets here')
  // what towers over a city is seen through miles of haze
  swap('fog_vertex', 'vFogDepth = - mvPosition.z;', 'vFogDepth = - mvPosition.z;\n#ifdef CLEAR\n\tvFogDepth *= CLEAR;\n#endif')
  swap('shadowmap_pars_fragment', 'return mix( 1.0, shadow, shadowIntensity );', 'return mix( 1.0, smoothstep( 0.35, 0.65, shadow ), shadowIntensity );')
  // the sun's picture ends somewhere: shadows thin out towards its rim, where one would see them being cut off
  const [flat, ...round] = chunk.shadowmap_pars_fragment.split('float getPointShadow')
  chunk.shadowmap_pars_fragment = [flat.replaceAll('smoothstep( 0.35, 0.65, shadow ), shadowIntensity )', 'smoothstep( 0.35, 0.65, shadow ), shadowIntensity * ( 1.0 - smoothstep( 0.4, 0.49, max( abs( shadowCoord.x - 0.5 ), abs( shadowCoord.y - 0.5 ) ) ) ) )'), ...round].join('float getPointShadow')
}
/** Lights that come on by themselves after dark: how many windows, from 0 to 1, and whether the street lamps are on. They are painted with windowPaint and LAMP_PAINT; neon and roomPaint come on with the lamps. */
/** Which windows are lit, whether the lamps on the street are on, and how much the lamps in a room do: they are on while the sun is low as well. */
export const AFTER_DARK = { afterDark: { value: new T.Vector3() } }
/** Where all traffic lights are in their round, from 0 to 1: see signals.ts. */
export const TRAFFIC = { trafficTime: { value: 0 } }
/** The lamps in the house one is in or next to: see lamplight.ts. lampFrom goes from the world to the house. */
export const LAMPLIGHT = { lampOn: { value: 0 }, lampMap: { value: null as T.DataArrayTexture | null }, lampFrom: { value: new T.Matrix4() }, /** What is left of it outdoors, next to the sun. */ lampOut: { value: 1 } }
function lamps(shader: Shader) {
  if (!shader.fragmentShader.includes('#include <lights_fragment_end>')) return
  Object.assign(shader.uniforms, LAMPLIGHT)
  shader.vertexShader = shader.vertexShader.replace('void main() {', 'uniform mat4 lampFrom;\nvarying vec3 lampSpot;\nvoid main() {').replace('#include <project_vertex>', `#include <project_vertex>
    {
      vec4 at = vec4(transformed, 1.0);
      #ifdef USE_INSTANCING
        at = instanceMatrix * at;
      #endif
      lampSpot = (lampFrom * (modelMatrix * at)).xyz;
    }`)
  shader.fragmentShader = shader.fragmentShader
    .replace('void main() {', 'uniform float lampOn, lampOut;\nuniform highp sampler2DArray lampMap;\nuniform mat4 lampFrom;\nvarying vec3 lampSpot;\nvoid main() {')
    .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
    if (lampOn > 0.0) {
      // a wall is lit from the side it faces
      vec3 lampFacing = mat3(lampFrom) * inverseTransformDirection(normal, viewMatrix);
      vec2 lampUv = (lampSpot.xz + lampFacing.xz * 0.55 - vec2(${FIELD.x.toFixed(1)}, ${FIELD.z.toFixed(1)})) / ${FIELD.wide.toFixed(1)};
      if (lampUv.x > 0.0 && lampUv.y > 0.0 && lampUv.x < 1.0 && lampUv.y < 1.0 && lampSpot.y < 34.0) {
        vec4 levels = texelFetch(lampMap, ivec3(ivec2(lampUv * ${FIELD.cells.toFixed(1)}), 6), 0);
        // the roof is no ceiling
        if (lampSpot.y < levels.b || lampFacing.y < 0.1) {
          float high = lampSpot.y + lampFacing.y * 0.3;
          float page = high >= levels.r ? 2.0 : high < levels.g ? 0.0 : 1.0;
          vec3 bright = texture(lampMap, vec3(lampUv, page)).rgb;
          vec4 from = texture(lampMap, vec3(lampUv, page + 3.0));
          float over = from.z - lampSpot.y;
          float facing = dot(lampFacing, normalize(vec3(from.x, over, from.y) + 0.001));
          // three tones like everything else
          float cel = 0.52 + 0.26 * smoothstep(-0.02, 0.02, facing) + 0.24 * smoothstep(0.5, 0.54, facing);
          // what shines out of a window doesn't light the wall around it
          if (levels.a < 0.5) cel *= smoothstep(-0.05, 0.1, facing) * lampOut;
          // more lamps make a room brighter, but never white
          bright /= 1.0 + 0.75 * max(bright.r, max(bright.g, bright.b));
          reflectedLight.indirectDiffuse += bright * cel * diffuseColor.rgb / (1.0 + pow(max(0.0, abs(over) - 7.0) / 9.0, 2.0));
        }
      }
    }`)
}
/** Rooms with their own lamps on after dark, shops and bars: whatever is in one is lit like its walls (see roomPaint in solid.ts), whoever made it and whatever of. As many at once as there are places here. */
export type LitRoom = { /** The middle of its front, in the scene, and how high its floor is there. */ x: number; y: number; z: number; /** Degrees. It goes from its front to -z. */ turn: number; half: number; deep: number; high: number }
const MANY = 5
const ROOMS = { roomAt: { value: new Float32Array(MANY * 4) }, roomSize: { value: new Float32Array(MANY * 4) } }
const litRooms = new Map<string, LitRoom>()
export function litRoom(id: string, room: LitRoom | null) {
  if (room) litRooms.set(id, room)
  else if (!litRooms.delete(id)) return
  const all = [...litRooms.values()]
  for (let i = 0; i < MANY; i++) {
    const r = all[i]
    if (!r) { ROOMS.roomSize.value.fill(0, i * 4, i * 4 + 4); continue }
    const a = (r.turn * Math.PI) / 180
    ROOMS.roomAt.value.set([r.x, r.z, Math.cos(a), Math.sin(a)], i * 4)
    ROOMS.roomSize.value.set([r.half, r.deep, r.y, r.y + r.high], i * 4)
  }
}
/** What lies flat on the ground: it stays under the floor of a lit room, also where the land rises a little in there. */
export const grounded = <M extends T.Material>(m: M): M => {
  m.userData.grounded = true
  return m
}
/** landed: whether the shader puts it on the land, and knows where that is. low: whether it is the ground itself. */
function rooms(shader: Shader, landed: boolean, low: boolean) {
  if (!shader.fragmentShader.includes('#include <lights_fragment_end>') || !shader.vertexShader.includes('#include <project_vertex>')) return
  Object.assign(shader.uniforms, ROOMS, AFTER_DARK, { roomLow: { value: +low } })
  const dark = shader.fragmentShader.includes('uniform vec3 afterDark;') ? '' : 'uniform vec3 afterDark;\n'
  shader.vertexShader = shader.vertexShader.replace('void main() {', `uniform vec4 roomAt[${MANY}], roomSize[${MANY}];\nuniform float roomLow;\nvarying float roomIn;\nvoid main() {`).replace('#include <project_vertex>', `#include <project_vertex>
    {
      ${landed ? 'vec3 at = landed.xyz;' : `vec4 at = vec4(transformed, 1.0);
      #ifdef USE_INSTANCING
        at = instanceMatrix * at;
      #endif
      at = modelMatrix * at;`}
      roomIn = 0.0;
      for (int i = 0; i < ${MANY}; i++) {
        vec4 size = roomSize[i], from = roomAt[i];
        vec2 d = at.xz - from.xy;
        vec2 q = vec2(d.x * from.z + d.y * from.w, d.y * from.z - d.x * from.w);
        if (abs(q.x) < size.x && q.y < -0.3 && q.y > -size.y && at.y > size.z - 0.1 && at.y < size.w) roomIn = 1.0;
      }${landed ? `
      if (roomLow * roomIn > 0.5) gl_Position = projectionMatrix * viewMatrix * vec4(at - vec3(0.0, 1.5, 0.0), 1.0);` : ''}
    }`)
  shader.fragmentShader = shader.fragmentShader.replace('void main() {', `${dark}varying float roomIn;\nvoid main() {`).replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
    {
      float roomLit = roomIn * afterDark.z;
      #ifdef USE_COLOR
        roomLit *= step(vColor.r, 2.0); // what is painted for a room is lit already
      #endif
      // from above, in three tones like everything else
      float roomUp = roomLit > 0.0 ? inverseTransformDirection(normal, viewMatrix).y : 0.0;
      reflectedLight.indirectDiffuse += diffuseColor.rgb * vec3(0.72, 0.62, 0.46) * roomLit * (0.8 + 0.14 * smoothstep(-0.34, -0.3, roomUp) + 0.14 * smoothstep(0.4, 0.44, roomUp));
    }`)
}
function lights(shader: Shader) {
  if (!shader.fragmentShader.includes('totalEmissiveRadiance')) return
  Object.assign(shader.uniforms, AFTER_DARK, TRAFFIC)
  shader.fragmentShader = shader.fragmentShader.replace('void main() {', 'uniform vec3 afterDark;\nuniform float trafficTime;\nvoid main() {').replace('#include <color_fragment>', `#include <color_fragment>
    #ifdef USE_COLOR
      if (vColor.r > 19.0) {
        diffuseColor.rgb = vec3(vColor.r - 20.0, vColor.gb) * (1.0 - afterDark.y);
        totalEmissiveRadiance += mix(vec3(1.25, 0.72, 0.22), vec3(1.2, 0.86, 0.42), fract(vColor.g * 37.0)) * 0.9 * afterDark.y;
      } else if (vColor.r > 14.5) {
        float round_ = fract(trafficTime + vColor.b);
        float lit = round_ < ${GREEN} ? 2.0 : round_ < ${AMBER} ? 1.0 : 0.0;
        vec3 own = vColor.g > 1.5 ? vec3(0.03, 0.85, 0.32) : vColor.g > 0.5 ? vec3(1.0, 0.5, 0.02) : vec3(0.95, 0.045, 0.03);
        float on = 1.0 - step(0.5, abs(vColor.g - lit));
        diffuseColor.rgb = own * mix(0.1, 0.35, on);
        totalEmissiveRadiance += own * on * 0.85;
      } else if (vColor.r > 10.0) {
        vec3 own = vec3(vColor.r - 12.0, vColor.gb);
        diffuseColor.rgb = own;
        totalEmissiveRadiance += own * vec3(0.72, 0.62, 0.46) * afterDark.z;
      } else if (vColor.r > 7.0) {
        vec3 own = vec3(vColor.r - 8.0, vColor.gb);
        diffuseColor.rgb = own * (1.0 - afterDark.y);
        totalEmissiveRadiance += own * mix(0.25, 1.15, afterDark.y);
      } else if (vColor.r > 2.0) {
        bool lamp = vColor.r > 4.0;
        float on = lamp ? afterDark.y : step(vColor.g, afterDark.x);
        diffuseColor.rgb = (lamp ? vec3(0.76, 0.74, 0.66) : vec3(0.159, 0.451, 0.624)) * (1.0 - on);
        totalEmissiveRadiance += (lamp ? vec3(1.6, 1.35, 0.85) : mix(vec3(1.25, 0.72, 0.22), vec3(1.2, 0.86, 0.42), fract(vColor.g * 37.0))) * on;
      }
    #endif`)
}
/** For lines that fade with the distance: from so many feet on, until they are gone. */
function thin(shader: Shader, [from, to]: readonly [number, number]) {
  shader.uniforms.lineEnds = { value: new T.Vector2(from, to) }
  shader.vertexShader = shader.vertexShader.replace('void main() {', 'varying float lineFar;\nvoid main() {').replace('#include <fog_vertex>', '#include <fog_vertex>\nlineFar = gl_Position.w;') // lay() has taken the place of project_vertex
  shader.fragmentShader = shader.fragmentShader.replace('void main() {', 'uniform vec2 lineEnds;\nvarying float lineFar;\nvoid main() {').replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.a *= 1.0 - smoothstep(lineEnds.x, lineEnds.y, lineFar);')
}
/**
 * Ink runs along the very planes it is on, so it is drawn a hair closer than it is. Pushing the planes back instead would push each
 * triangle by its own reckoning, and leave a dotted line wherever two of them meet. But a hair is never as much as a wall is thick, or
 * from across the street one would see the furniture through it. still: things out in space, which are miles apart.
 */
function drawn(shader: Shader, still: boolean) {
  shader.vertexShader = shader.vertexShader.replace('#include <fog_vertex>', `#include <fog_vertex>
    float hair = ${still ? '1.004' : 'gl_Position.w / max(0.01, gl_Position.w - min(0.004 * gl_Position.w, 0.08 + 0.0006 * gl_Position.w))'};
    #ifdef USE_REVERSED_DEPTH_BUFFER
      gl_Position.z *= hair;
    #else
      gl_Position.z = gl_Position.w - (gl_Position.w - gl_Position.z) * hair;
    #endif`)
}
/**
 * What a material could have, whether it has it or not. Walls, cars, bridges and furniture are drawn by one shader, and so is all that lies flat on the
 * ground: a number says what of it there is, and it is made ready once instead of twenty times.
 */
const common = (m: T.Material) => !m.userData.still && (m as T.MeshLambertMaterial).isMeshLambertMaterial && !m.userData.yields && m.userData.detail !== 'water' ? ((m as T.MeshLambertMaterial).vertexColors ? 'wall' : 'road') : null
T.Material.prototype.onBeforeCompile = function (this: T.Material, shader) {
  const { detail, snowy, yields, still, near, fades, ink } = this.userData
  const all = common(this)
  if (detail === 'water') flow(shader as unknown as Shader, GRAIN)
  else if (all) brush(shader as unknown as Shader, all, detail === all)
  else if (detail) brush(shader as unknown as Shader, detail)
  if (snowy || all) cover(shader as unknown as Shader, snowy ?? 0)
  if (yields) giveWay(shader as unknown as Shader)
  // which finishes there are is said by programs.ts. A shape with a fourth number to its colors and no family only fades, and knowing all of them takes seconds
  const { vertexAlphas, family } = shader as { vertexAlphas?: boolean; family?: number }
  if (vertexAlphas && family !== undefined) finish(shader as unknown as Shader, family)
  if (!still) lights(shader as unknown as Shader)
  if (!still) lamps(shader as unknown as Shader)
  // before lay(), which knows where it is in the end: what goes in after the same line comes out behind it
  rooms(shader as unknown as Shader, !still, !!this.userData.grounded)
  if (!still) lay(shader as unknown as Shader, this.userData.grounded ? { ...this.userData.stands, lies: true } : this.userData.stands)
  // all that is flat has it, as one shader draws it, and most of it ends nowhere
  if (near || all === 'road') thin(shader as unknown as Shader, near ?? fades ?? [1e8, 2e8])
  if (ink) drawn(shader as unknown as Shader, !!still)
  if (this.userData.shines) shader.fragmentShader = shader.fragmentShader.replace('#include <fog_fragment>', '#ifdef USE_FOG\n  gl_FragColor.rgb *= 1.0 - smoothstep(fogNear, fogFar, vFogDepth);\n#endif')
}
T.Material.prototype.customProgramCacheKey = function (this: T.Material) {
  const { detail = '', snowy, yields, still, near, ink } = this.userData
  if (this.userData.shines) return 'land shines'
  if (near) return `near ${still ? 'still ' : ''}`
  if (ink) return still ? 'still ink' : 'ink'
  return common(this) ?? `${still ? 'still' : 'land'} ${snowy ? 'snowy ' : ''}${yields ? 'yields ' : ''}${detail}`
}
// whether something is in view has to go by where it is drawn
const ball = new T.Sphere()
T.Frustum.prototype.intersectsObject = function (object) {
  const o = object as T.Mesh & { boundingSphere?: T.Sphere | null; computeBoundingSphere?: () => void }
  if (o.boundingSphere !== undefined) {
    if (o.boundingSphere === null) o.computeBoundingSphere!()
    ball.copy(o.boundingSphere!)
  } else {
    if (o.geometry.boundingSphere === null) o.geometry.computeBoundingSphere()
    ball.copy(o.geometry.boundingSphere!)
  }
  ball.applyMatrix4(o.matrixWorld)
  if (speck(ball)) return false
  if (!level && !(o.material as T.Material)?.userData?.still) {
    ball.center.y += lift(ball.center.x, ball.center.z, ball.center.y)
    ball.radius *= 1.25
  }
  return this.intersectsSphere(ball)
}
/** For the shadows of what has a foot, or hangs between two. */
export const footShadow = (on: 'foot' | 'span' = 'foot') => stands(new T.MeshDepthMaterial({ side: T.DoubleSide }), { on })
// what is hidden has no need of its place, and there is a lot of it: whole streets behind one's back
const place = T.Object3D.prototype.updateMatrixWorld
T.Object3D.prototype.updateMatrixWorld = function (force) {
  if (this.visible) place.call(this, force)
}
/** For something with many parts that stay where they are. Tells what to call when it did move after all. */
export function standing(o: T.Object3D, stirs = () => false) {
  let moved = true
  o.updateMatrixWorld = function (force) {
    if (!this.visible || !(moved || force || stirs())) return
    moved = false
    place.call(this, true)
  }
  return () => void (moved = true)
}
