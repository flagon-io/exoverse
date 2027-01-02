/**
 * The earth under whoever flies, from the height of a kite to that of the moon: a quilt of drawn squares, small ones close by and
 * great ones far off, each laid on the ball at its true place. What is not here yet is a sheet of drafting paper with a light going
 * over it, and as the drawing arrives it sweeps in over that. Everything is reckoned from whoever looks, in numbers fine enough for
 * an inch at the far side of the world.
 */
import { SMALL } from '@/engine/base/machine'
import * as T from 'three'
import { RADIUS } from '@/rules/base/ball'
import type { Pack } from '@/engine/render/bc7'
import { daylight } from '@/scene/light/daylight'
import { LAND, SHOWN, STAGED, still } from './land'
import { led } from '@/engine/render/lead'
import { free, slim } from '@/engine/render/slim'
import { BLANK } from '@/engine/paint/tints'
import { rooms } from './rooms'
import { squareOf } from './squares'
import { CUTS, type Picture, ROOFS, shapeOf, SOIL, type Name, type Square, type Town, type Wanted, weave } from './square'

const [TOP, DEEPEST] = [3, 14]
const MOST = 280 // squares that stay in memory
const AT_ONCE = 40
const HOUSES = 5200
const SHARP = 2.1 // widths of a square from which it is drawn in four smaller ones
export type V3 = [x: number, y: number, z: number]
/** Which square it is, in one number: thousands are looked up in every picture. */
type Key = number
type Patch = { /** When smaller squares were last drawn in its place. */ stoodFor?: number;
  z: number; x: number; y: number
  state: 'none' | 'coming' | 'here' | 'failed'
  mesh: T.Mesh<T.BufferGeometry, T.ShaderMaterial> | null
  blank: T.Mesh<T.BufferGeometry, T.ShaderMaterial> | null
  towns: Town[]
  names: Name[]
  soil: Uint8ClampedArray | null
  /** How high its houses are, piece by piece. */
  tall: Uint16Array | null
  middle: V3
  round: number
  /** Its width in feet. */
  wide: number
  seen: number
  born: number
  again: number
  /** Its roofs have no colors yet: when to ask for those, and how long to wait after that. */
  late: { again: number; wait: number; coming: boolean } | null
  /** What stood there without them, for as long as the colors come in over it. */
  pale: Patch['mesh']
}
export type Seen = {
  /** Where the eyes are, in feet from the middle of the earth, as the globe has it: the north pole up. */
  eye: V3
  /** How the globe is turned in the scene, where the eyes are in it, and how large a foot is. */
  turn: T.Quaternion
  at: T.Vector3
  scale: number
  camera: T.PerspectiveCamera
  /** How high the land is there, in feet over the sea. */
  ground: number
  /** Where to, and how fast, in feet a second as the globe has it. */
  pace?: V3
}
export type Mood = {
  haze: T.Color
  near: number
  far: number
  /** How far out it is needed, where that is further than one sees at the moment. */
  reach?: number
  /** Feet around one where the real world stands, and the quilt keeps out of the way. */
  hole: number
  /** Whether it is day, from 0 to 1, for as far as `real` doesn't say to go by the sun. */
  day: number
  real: number
  /** Where the sun is, as the globe has it. */
  sun: T.Vector3
  /** How much of it one sees, from 0 to 1. */
  share: number
  /** From how far one still sees plain houses, in feet, and from how many widths of a square it is drawn finer. For whoever looks at a whole city. */
  houses?: number
  sharp?: number
}

const VERTEX = /* glsl */ `
  attribute vec3 up; attribute float was;
  uniform vec3 eye; uniform vec3 over; uniform float scale; uniform float hole; uniform float fresh; uniform float staged; uniform vec3 risen;
  varying vec2 at; varying vec2 spot; varying vec3 side; varying float far; varying vec3 level;
  void main() {
    at = uv;
    side = up;
    vec3 from = ((modelMatrix * vec4(position, 1.0)).xyz - eye) / scale;
    float out_ = length(from - over * dot(from, over));
    level = from - over * dot(from, over);
    float low = hole > 1.0 ? (1.0 - smoothstep(hole * 0.84, hole * 0.94, out_)) * 190.0 : 0.0;
    vec4 seen = modelViewMatrix * vec4(position + up * (was * (1.0 - fresh * fresh * (3.0 - 2.0 * fresh)) - low), 1.0);
    far = length(seen.xyz) / scale;
    // where tiles stand among it, it lies in front of what is just coming up under it
    spot = (modelMatrix * vec4(position, 1.0)).xz;
    if (staged > 0.5 && distance(spot, risen.xy) < risen.z * 1.2) seen.xyz *= 1.0 - min(0.2, 9.0 / max(far, 1.0));
    gl_Position = projectionMatrix * seen;
  }`
/** How much of the map is left on a tile: whole, dot by dot, or gone. */
const LEFT = /* glsl */ `
  ${SHOWN}
  uniform vec3 risen;
  bool gone(float shown) { return shown > 0.996 || (shown > 0.0 && length(fract(gl_FragCoord.xy / 4.0) - 0.5) > (1.0 - shown) * 0.75); }`
const FRAGMENT = /* glsl */ `
  uniform sampler2D drawing; uniform sampler2D lights; uniform sampler2D old; uniform vec3 oldAt; uniform vec4 cover;
  uniform float fresh; uniform float has; uniform float hadOld; uniform float time; uniform float cells;
  uniform vec3 haze; uniform float near; uniform float farthest; uniform float day; uniform float real; uniform vec3 land; uniform vec3 sun; uniform float share;
  uniform float hole; uniform float rough;
  ${LEFT}
  varying vec2 spot;
  varying vec2 at; varying vec3 side; varying float far; varying vec3 level;
  float rule(vec2 p, float wide) { vec2 w = fwidth(p); vec2 d = abs(fract(p - 0.5) - 0.5) / max(w, 1e-6); return (1.0 - smoothstep(wide, wide + 1.0, min(d.x, d.y))) * (1.0 - smoothstep(0.12, 0.4, max(w.x, w.y))); }
  void main() {
    if (staged > 0.5 && distance(spot, risen.xy) < risen.z && gone(shownOn(tileAt(spot)))) discard;
    // the corners of a great square are miles apart: it can't step down where the real world stands, and would lie over a valley like a sheet
    if (rough > 0.5 && hole > 1.0 && length(level) < hole * 0.92) discard;
    // the quarters that finer squares lie on
    int q = (at.x >= 0.5 ? 1 : 0) + (at.y >= 0.5 ? 2 : 0);
    if ((q == 0 ? cover.x : q == 1 ? cover.y : q == 2 ? cover.z : cover.w) > 0.5) discard;
    float sweep = fract((gl_FragCoord.x + gl_FragCoord.y * 0.6) / 1900.0 - time * 0.3);
    float gleam = smoothstep(0.0, 0.12, sweep) * smoothstep(0.3, 0.12, sweep);
    float grid = max(rule(at * cells, 0.35) * 0.3, rule(at * cells * 0.25, 0.9) * 0.5);
    vec3 paper = mix(vec3(0.62, 0.74, 0.60), vec3(0.70, 0.80, 0.67), gleam);
    paper = mix(paper, vec3(0.42, 0.57, 0.44), grid);
    vec3 c = paper;
    vec3 glow = vec3(0.0);
    if (has > 0.5) {
      vec4 there = texture2D(drawing, at);
      // where it is left out, something stands that is open at the top
      if (there.a < 0.5) discard;
      vec3 drawn = there.rgb;
      glow = texture2D(lights, at).rgb;
      if (fresh < 1.0) {
        // what was there only gets sharper, and nobody should see when
        vec3 before = hadOld > 0.5 ? texture2D(old, oldAt.xy + at * oldAt.z).rgb : paper;
        c = mix(before, drawn, smoothstep(0.0, 1.0, fresh));
      } else c = drawn;
    }
    float lit = dot(side, sun);
    float bright = mix(day, smoothstep(-0.1, 0.07, lit) * 0.6 + smoothstep(0.1, 0.2, lit) * 0.4, real);
    c = c * mix(land, mix(vec3(0.13, 0.17, 0.38), vec3(1.0), bright), real) + glow * (1.0 - bright) * 1.5;
    c = mix(c, haze, smoothstep(near, farthest, far));
    gl_FragColor = vec4(c, share);
  }`

/** The houses that stand on a square, up to where the real ones take over. */
const BLOCK_VERTEX = /* glsl */ `
  attribute vec4 corner; attribute vec4 base;
  uniform float fine; uniform float step_;
  uniform vec3 eye; uniform vec3 over; uniform vec3 up; uniform float scale; uniform float hole; uniform float little; uniform vec4 cover;
  ${SHOWN}
  uniform vec3 risen; varying float off;
  flat varying vec3 paint; varying float far; varying float floor_; varying vec3 spot; varying float near_by;
  void main() {
    float two = corner.w + 32768.0;
    paint = vec3(floor(two / 256.0), mod(two, 256.0), base.w) / 255.0;
    vec3 foot = base.xyz * step_;
    // from the foot of the house: from the middle of the square, miles away, the least error in the way a wall faces tears its windows apart
    spot = corner.xyz * fine;
    floor_ = max(0.0, dot(spot, up));
    // by where the house is and not each of its corners, or a long one would be torn askew halfway
    vec3 stood = (modelMatrix * vec4(foot, 1.0)).xyz;
    vec3 from = (stood - eye) / scale;
    // a house belongs to the tile its middle is on, and goes with that
    bool among = staged > 0.5 && distance(stood.xz, risen.xy) < risen.z;
    off = among ? shownOn(tileAt(stood.xz)) : 0.0;
    float out_ = length(from - over * dot(from, over));
    // a real one takes its place at once, and only when that one is up in full: if both of them moved, every house would duck and come back
    bool real_ = hole > 1.0 && out_ < hole * 0.905;
    // and where a finer square lies on this one, its houses stand there
    vec3 east = normalize(cross(vec3(0.0, 1.0, 0.0), up));
    vec2 side = step(0.0, vec2(dot(foot, east), -dot(foot, cross(up, east))));
    bool finer = (side.y < 0.5 ? (side.x < 0.5 ? cover.x : cover.y) : (side.x < 0.5 ? cover.z : cover.w)) > 0.5;
    // nothing here ever grows out of the ground: a city that gets up when somebody comes near looks like a toy. The small ones, which nobody
    // can tell apart from far off, are printed where they stand, each at a distance of its own
    float own = fract(sin(dot(floor(foot * 0.5), vec3(12.9898, 78.233, 37.719))) * 43758.5453);
    float edge = 3600.0 + 1000.0 * own;
    near_by = 1.0 - little * smoothstep(edge - 260.0, edge, length(from));
    vec4 seen = modelViewMatrix * vec4(foot + spot, 1.0);
    far = length(seen.xyz) / scale;
    // a little closer than it is, which doesn't show, but hides the real one, which stands inside it by then
    if (among || (hole > 1.0 && out_ < hole)) seen.xyz *= 1.0 - min(0.3, 14.0 / max(far, 1.0));
    gl_Position = real_ || off > 0.996 || finer || near_by <= 0.0 ? vec4(2.0, 2.0, 2.0, 1.0) : projectionMatrix * seen;
  }`
const BLOCK_FRAGMENT = /* glsl */ `
  uniform vec3 haze; uniform float near; uniform float farthest; uniform float day; uniform vec3 land; uniform float share;
  uniform vec3 up; uniform float there; uniform float dry; uniform vec3 blank; varying float off;
  flat varying vec3 paint; varying float far; varying float floor_; varying vec3 spot; varying float near_by;
  float lit(vec2 p) { p = fract(p * vec2(0.1031, 0.1030)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x); }
  void main() {
    // where nothing stood before it comes in dot by dot, like a print
    float printed = min(min(there, near_by), 1.0 - off);
    if (printed < 1.0 && length(fract(gl_FragCoord.xy / 5.0) - 0.5) > printed * 0.75) discard;
    vec3 c = pow(paint, vec3(2.2)) * land;
    vec3 n = normalize(cross(dFdx(spot), dFdy(spot)));
    // the color of a roof that was paper until now
    if (dry < 1.0 && abs(dot(n, up)) >= 0.3) c = mix(blank * land, c, dry);
    if (abs(dot(n, up)) < 0.3 && floor_ > 0.1) {
      // windows, for as long as one could count them, and their mean from there on
      vec2 at = vec2(dot(spot, normalize(cross(up, n))) / 9.0, floor_ / 11.0);
      vec2 w = fwidth(at);
      vec2 d = abs(fract(at) - vec2(0.5, 0.52)) - vec2(0.27, 0.25);
      vec2 in_ = 1.0 - smoothstep(-w, w, d);
      float fine = max(w.x, w.y);
      float pane = mix(in_.x * in_.y, 0.27, smoothstep(0.25, 0.6, fine));
      // which of them are lit: each by itself, then as many together as one can still tell apart. Else every dot of the picture would be one or the other
      float warm = mix(0.38, step(0.62, lit(floor(at / 12.0) + 5.0)), 0.3 * (1.0 - smoothstep(3.0, 7.2, fine)));
      warm = mix(warm, step(0.62, lit(floor(at / 3.0) + 9.0)), 0.4 * (1.0 - smoothstep(0.75, 1.8, fine)));
      warm = mix(warm, step(0.62, lit(floor(at))), 1.0 - smoothstep(0.25, 0.6, fine)) * (1.0 - day);
      c = mix(c, mix(vec3(0.07, 0.2, 0.33) * mix(0.3, 1.0, day), vec3(1.0, 0.62, 0.22), warm), pane * 0.85);
    }
    gl_FragColor = vec4(mix(c, haze, smoothstep(near, farthest, far)), share);
  }`

/** A roof that nobody knows, in the light that raise() gives it. */
const PALE = new T.Color(BLANK.roof).multiply(new T.Color(1.12 ** 2.2, 1.03 ** 2.2, 0.94 ** 2.2))
let upload: ((t: T.Texture) => void) | null = null
let pack: Pack | undefined
/** Who hands pictures to the graphics card, and how that one reads them packed (bc7.ts), at a quarter of the room, if it does. */
export const uploadBy = (f: typeof upload, packs?: Pack) => { upload = f; pack = packs }
const letGo = (b: Picture) => { if (!Array.isArray(b)) b.close() }
export function startQuilt() {
  const root = new T.Group()
  const web = new T.BufferAttribute(new Uint16Array(weave()), 1)
  const patches = new Map<Key, Patch>()
  const common = { ...STAGED, risen: LAND.risen, eye: { value: new T.Vector3() }, over: { value: new T.Vector3(0, 1, 0) }, scale: { value: 1 }, hole: { value: 0 }, land: { value: new T.Color(1, 1, 1) }, time: { value: 0 }, haze: { value: new T.Color() }, near: { value: 1e9 }, farthest: { value: 2e9 }, day: { value: 1 }, real: { value: 0 }, sun: { value: new T.Vector3(1, 0, 0) }, share: { value: 1 } }
  let gone = false
  /** How many draw at once. */
  const HANDS = SMALL ? 1 : Math.max(2, Math.min(6, Math.floor((navigator.hardwareConcurrency ?? 4) / 2) - 1))
  /** Those who draw, how many squares each still has to, and since when there were none. Whoever waits for long is sent home: each of them holds on to 200 MB. */
  let workers: { w: Worker; busy: number; idle: number }[] = []
  const PATIENCE = 3000
  const waiting = new Map<number, { with: (typeof workers)[number]; done: (s: Square | null) => void }>()
  const finish = (id: number, s: Square | null) => { const o = waiting.get(id); if (!o) return; waiting.delete(id); o.with.busy--; o.with.idle = performance.now(); o.done(s); share() }
  const sendHome = () => { for (const { w } of workers) w.terminate(); workers = [] }
  let count = 0
  function hire() {
    const one = { w: new Worker(new URL('./square.worker.ts', import.meta.url), { type: 'module' }), busy: 0, idle: 0 }
    // whoever waits for one that broke gets nothing, and asks again later
    one.w.onerror = (e) => {
      console.warn('A square could not be drawn:', e.message)
      for (const [id, o] of [...waiting]) if (o.with === one) finish(id, null)
    }
    one.w.onmessage = ({ data }: MessageEvent<Square | { id: number; failed: string }>) => {
      if ('failed' in data) console.warn('A square could not be drawn:', data.failed)
      finish(data.id, 'failed' in data ? null : data)
    }
    workers.push(one)
    return one
  }
  /** Squares that nobody draws yet. The great ones first: they are what one sees while the others are missing. */
  const line: { order: Omit<Wanted, 'id'>; wanted: () => boolean; done: (s: Square | null) => void }[] = []
  const draw = (order: Omit<Wanted, 'id'>, wanted: () => boolean) => new Promise<Square | null>((done) => { line.push({ order, wanted, done }); share() })
  function share() {
    for (let i = line.length - 1; i >= 0; i--) if (!line[i].wanted()) line.splice(i, 1)[0].done(null)
    line.sort((a, b) => a.order.z - b.order.z)
    while (line.length && (workers.length < HANDS || workers.some((w) => w.busy < 2))) { const o = line.shift()!; hand(o.order, o.done) }
  }
  function hand(order: Omit<Wanted, 'id'>, done: (s: Square | null) => void) {
    const id = ++count
    // to whoever has the least to do: one in a city takes ten times as long as one at sea
    let one = workers.reduce<(typeof workers)[number] | null>((a, b) => (a && a.busy <= b.busy ? a : b), null)
    // for one square more nobody new is worth it: they take longer to come than it takes
    if (!one || (one.busy > 1 && workers.length < HANDS)) one = hire()
    one.busy++
    waiting.set(id, { with: one, done })
    one.w.postMessage({ ...order, id }, [order.bytes])
  }
  const keyOf = (z: number, x: number, y: number): Key => (x * 2 ** 22 + y) * 32 + z
  const patch = (z: number, x: number, y: number): Patch => {
    const key = keyOf(z, x, y)
    let p = patches.get(key)
    if (!p) {
      const s = middleOf(z, x, y)
      patches.set(key, (p = { z, x, y, state: 'none', mesh: null, blank: null, towns: [], names: [], soil: null, tall: null, middle: s.middle, round: s.round, wide: s.wide, seen: 0, born: 0, again: 0, late: null, pale: null }))
    }
    return p
  }
  function middleOf(z: number, x: number, y: number) {
    const n = 2 ** z
    const lat = Math.atan(Math.sinh(Math.PI * (1 - (2 * (y + 0.5)) / n)))
    const lon = ((x + 0.5) / n) * Math.PI * 2 - Math.PI
    const wide = (Math.PI * 2 * RADIUS * Math.cos(lat)) / n
    return { middle: [Math.cos(lat) * Math.cos(lon) * RADIUS, Math.sin(lat) * RADIUS, -Math.cos(lat) * Math.sin(lon) * RADIUS] as V3, round: wide * 0.8, wide }
  }
  const nothing = new T.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1)
  nothing.needsUpdate = true
  const dress = (z: number) => still(new T.ShaderMaterial({
    vertexShader: VERTEX, fragmentShader: FRAGMENT, side: T.DoubleSide,
    uniforms: { ...common, drawing: { value: nothing }, lights: { value: nothing }, old: { value: nothing }, oldAt: { value: new T.Vector3() }, cover: { value: new T.Vector4() }, fresh: { value: 1 }, has: { value: 0 }, hadOld: { value: 0 }, cells: { value: z > 11 ? 16 : 8 }, rough: { value: 0 } },
  }))
  const meshOf = (z: number, s: Pick<Square, 'points' | 'ups' | 'sheet' | 'middle' | 'round'>) => {
    const g = new T.BufferGeometry()
    g.setIndex(web)
    g.setAttribute('position', new T.BufferAttribute(s.points, 3))
    g.setAttribute('up', new T.BufferAttribute(s.ups, 3))
    g.setAttribute('uv', new T.BufferAttribute(s.sheet, 2))
    g.setAttribute('was', new T.BufferAttribute(new Float32Array(s.points.length / 3), 1))
    g.boundingSphere = new T.Sphere(new T.Vector3(), s.round)
    // how high the land is there is still looked up, and how it bends in from the one before is said later
    slim(g, ['position', 'was'])
    const m = new T.Mesh(g, dress(z))
    m.position.set(...s.middle)
    m.visible = false
    root.add(m)
    return m
  }
  /** A picture goes to the graphics card when its square is ready: left until they are first seen, dozens would go at once. */
  const picture = (b: Picture) => {
    const small = Array.isArray(b)
    const t = small ? new T.CompressedTexture(b, b[0].width, b[0].height, pack === 'astc' ? T.RGBA_ASTC_4x4_Format : T.RGBA_BPTC_Format) : new T.Texture(b as unknown as HTMLImageElement)
    if (small) Object.assign(t, { magFilter: T.LinearFilter, minFilter: T.LinearMipmapLinearFilter })
    Object.assign(t, { colorSpace: T.SRGBColorSpace, flipY: false, anisotropy: 8, needsUpdate: true })
    // once the card has it nobody looks at it again, and a few hundred of them are more than a gigabyte
    t.onUpdate = () => {
      if (small) { t.mipmaps = []; free(b[0].data) }
      else b.close()
      t.onUpdate = null // it would hold on to the picture for as long as the square is there
    }
    upload?.(t)
    return t
  }
  /** Houses that are only just coming in. */
  const rising: T.ShaderMaterial[] = []
  /** Houses whose roofs were paper until now, and get their colors. */
  const drying: T.Mesh<T.BufferGeometry, T.ShaderMaterial>[] = []
  const block = (m: NonNullable<Patch['mesh']>, s: Square, b: NonNullable<Square['blocks']>, small: boolean, stoodThere: boolean, anew = false) => {
    const g = new T.BufferGeometry()
    g.setAttribute('corner', new T.BufferAttribute(b.corner, 4))
    g.setAttribute('base', new T.BufferAttribute(b.foot, 4))
    g.setIndex(new T.BufferAttribute(led(b.index), 1))
    g.boundingSphere = new T.Sphere(new T.Vector3(), s.round + 900)
    // nobody asks them anything any more, and all of them together are a third of a gigabyte
    slim(g)
    for (const a of [g.getAttribute('corner'), g.getAttribute('base'), g.index!] as T.BufferAttribute[]) { const all = a.array; const done = a.onUploadCallback; a.onUpload(function (this: T.BufferAttribute) { done.call(this); free(all) }) }
    const o = new T.Mesh(g, still(new T.ShaderMaterial({ vertexShader: BLOCK_VERTEX, fragmentShader: BLOCK_FRAGMENT, side: T.DoubleSide, uniforms: { ...common, fine: { value: b.fine }, step_: { value: b.step }, up: { value: new T.Vector3(...s.middle).normalize() }, there: { value: stoodThere ? 1 : 0 }, dry: { value: anew ? 0 : 1 }, blank: { value: PALE }, cover: m.material.uniforms.cover, little: { value: small ? 1 : 0 } } })))
    if (!stoodThere) rising.push(o.material as T.ShaderMaterial)
    if (anew) drying.push(o)
    o.name = small ? 'small' : 'great'
    m.add(o)
  }
  const drop = (m: Patch['mesh']) => {
    if (!m) return
    for (const o of [...m.children] as T.Mesh[]) { o.removeFromParent(); o.geometry.dispose(); (o.material as T.Material).dispose() }
    m.removeFromParent()
    m.geometry.index = null // which they all share
    m.geometry.dispose()
    for (const k of ['drawing', 'lights'] as const) {
      const t = m.material.uniforms[k].value as T.Texture
      if (t === nothing) continue
      // a finer square that went out of sight halfway through may still want to fade in over it, and the card would be handed an empty picture
      for (const o of patches.values()) { const u = o.mesh?.material.uniforms; if (u?.old.value === t) { u.old.value = nothing; u.hadOld.value = 0 } }
      ;(t.image as ImageBitmap).close?.()
      t.dispose()
    }
    m.material.dispose()
  }
  let active = 0
  let soils = 0
  /** anew: it was there already, without the colors of its roofs. */
  const ready: { p: Patch; s: Square; anew?: boolean }[] = []
  /** Houses that still have to be put on a square that is there already. on: the square, where that isn't what one sees yet. */
  const stood: { p: Patch; s: Square; small: boolean; on: NonNullable<Patch['mesh']>; anew?: boolean }[] = []
  /** The coarsest squares are the whole ball. They stay, and come even before anybody sees them: whoever flies up has something to look at. */
  const lasting = (p: Patch) => p.z === TOP
  async function load(p: Patch) {
    p.state = 'coming'
    const wanted = () => !gone && (lasting(p) || p.seen >= turnCount - 20)
    active++
    let s: Square | null = null
    try {
      const bytes = await squareOf(p.z, p.x, p.y, wanted)
      if (!wanted()) return void (p.state = 'none')
      if (!bytes) throw new Error('not to be had')
      if (gone) return
      s = await draw({ z: p.z, x: p.x, y: p.y, bytes, rooms: await rooms(), pack }, wanted)
      if (!s && !wanted()) return void (p.state = 'none')
    } catch (e) {
      console.warn('No square of the map:', (e as Error).message)
    } finally {
      active--
    }
    if (gone) return void (s && letGo(s.drawing))
    if (!s) return void Object.assign(p, { state: 'failed', again: performance.now() + 20_000 })
    ready.push({ p, s })
  }
  /** Asks whether there are colors for its roofs by now, and has it drawn once more if there are. */
  async function color(p: Patch, late: NonNullable<Patch['late']>) {
    late.coming = true
    const wanted = () => !gone && p.late === late && patches.get(keyOf(p.z, p.x, p.y)) === p && p.seen >= turnCount - 20
    const bytes = await squareOf(p.z, p.x, p.y, wanted, true)
    const s = bytes && wanted() ? await draw({ z: p.z, x: p.x, y: p.y, bytes, rooms: await rooms(), pack }, wanted) : null
    late.coming = false
    if (s && !s.later && wanted()) return void ready.push({ p, s, anew: true })
    if (s) for (const b of [s.drawing, s.lights]) letGo(b)
    late.again = performance.now() + late.wait
    late.wait = Math.min(30_000, late.wait * 1.5)
  }
  /** Whether a coarser or a finer square has shown houses there already. */
  function builtBefore(p: Patch, small: boolean) {
    const has = (o?: Patch) => o?.state === 'here' && !!o.mesh?.visible && o.mesh.children.some((c) => c.visible && c.name === (small ? 'small' : 'great'))
    for (let z = p.z - 1, x = p.x >> 1, y = p.y >> 1; z >= TOP; z--, x >>= 1, y >>= 1) if (has(patches.get(keyOf(z, x, y)))) return true
    return [0, 1, 2, 3].some((q) => has(patches.get(keyOf(p.z + 1, p.x * 2 + (q & 1), p.y * 2 + (q >> 1)))))
  }
  /** Hands one finished square, or the houses of one, to the graphics card. Tells how much that was: 1 is about five megabytes, which is what the largest of them has. */
  function settle(): number {
    const next = ready.shift()
    if (!next) {
      const one = stood.shift()
      if (!one) return 0
      if (!one.p.mesh) { if (one.anew) drop(one.on); return 0.01 }
      const b = (one.small ? one.s.small : one.s.blocks)!
      const much = (b.corner.byteLength + b.foot.byteLength + b.index.byteLength) / 5_200_000
      block(one.on, one.s, b, one.small, one.anew || builtBefore(one.p, one.small), one.anew)
      if (!stood.some((o) => o.on === one.on)) (one.anew ? recolor : arrive)(one.p, one.s, one.on)
      return much
    }
    const { p, s, anew } = next
    if (anew && !p.mesh) { letGo(s.drawing); letGo(s.lights); return 0.01 }
    const wide = Array.isArray(s.drawing) ? s.drawing[0].width : s.drawing.width
    const on = meshOf(p.z, s)
    if (!anew) p.mesh = on
    Object.assign(on.material.uniforms, { drawing: { value: picture(s.drawing) }, lights: { value: picture(s.lights) }, has: { value: 1 } })
    if (s.blocks) stood.push({ p, s, small: false, on, anew })
    if (s.small) stood.push({ p, s, small: true, on, anew })
    if (!s.blocks && !s.small) (anew ? recolor : arrive)(p, s, on)
    return (wide / 1024) ** 2
  }
  /** Only with all of its houses on it does it take the place of what was there. */
  function arrive(p: Patch, s: Square) {
    Object.assign(p, { state: 'here', towns: s.towns, names: s.names, soil: s.soil, tall: s.tall, round: s.round, born: 0, late: s.later ? { again: performance.now() + 2500, wait: 4000, coming: false } : null })
    if (s.soil) soils++
    drop(p.blank)
    p.blank = null
  }

  /** The same square with colors on its roofs, in place of the one without. */
  function recolor(p: Patch, _: Square, on: NonNullable<Patch['mesh']>) {
    drop(p.pale)
    p.pale = p.mesh
    p.pale!.visible = false
    p.mesh = on
    p.late = null
    p.born = 1e-4
    const u = on.material.uniforms
    u.old.value = p.pale!.material.uniforms.drawing.value; (u.oldAt.value as T.Vector3).set(0, 0, 1); u.hadOld.value = 1; u.fresh.value = 0
  }

  const v = new T.Vector3()
  const [view, sight] = [new T.Frustum(), new T.Matrix4()]
  const ball = new T.Sphere()
  let time = 0
  let turnCount = 0
  let shown: { p: Patch; blank: boolean; cover: [number, number, number, number] }[] = []
  let known = 1
  let reach = 0
  let [houses, sharp] = [HOUSES, SHARP]
  /** How high each corner of a square is over the sea. It is asked for a hundred times over, and never changes. */
  const highs = new WeakMap<T.BufferGeometry, Float64Array>()
  function highsOf(p: Patch) {
    const { geometry } = p.mesh!
    let own = highs.get(geometry)
    if (!own) {
      const all = geometry.getAttribute('position').array, [mx, my, mz] = p.middle
      own = new Float64Array(all.length / 3)
      for (let n = 0, k = 0; n < own.length; n++, k += 3) { const x = all[k] + mx, y = all[k + 1] + my, z = all[k + 2] + mz; own[n] = Math.sqrt(x * x + y * y + z * z) - RADIUS }
      highs.set(geometry, own)
    }
    return own
  }
  /** How high the land is on a square, at a part of its width and height. */
  function highOn(p: Patch, u: number, w: number) {
    const all = highsOf(p)
    const at = (i: number, j: number) => all[(j + 1) * (CUTS + 3) + i + 1]
    const [a, b] = [u * CUTS, w * CUTS]
    const [i, j] = [Math.min(CUTS - 1, Math.floor(a)), Math.min(CUTS - 1, Math.floor(b))]
    const [f, g] = [a - i, b - j]
    return (at(i, j) * (1 - f) + at(i + 1, j) * f) * (1 - g) + (at(i, j + 1) * (1 - f) + at(i + 1, j + 1) * f) * g
  }
  /** Has a square start out in the shape of the coarser one it lies on, so that no hill jumps. */
  function bend(p: Patch, q: Patch) {
    const n = 2 ** (p.z - q.z)
    const was = p.mesh!.geometry.getAttribute('was') as T.BufferAttribute
    const row = CUTS + 3, own = highsOf(p)
    for (let j = 0; j < row; j++)
      for (let i = 0; i < row; i++) {
        const a = Math.max(0, Math.min(CUTS, i - 1)), b = Math.max(0, Math.min(CUTS, j - 1))
        was.setX(j * row + i, highOn(q, ((p.x % n) + a / CUTS) / n, ((p.y % n) + b / CUTS) / n) - own[(b + 1) * row + a + 1])
      }
    was.needsUpdate = true
  }
  const api = {
    root,
    /** How high the land is there, in feet over the sea, or null where nothing is known yet. */
    ground(lat: number, lon: number, /** No finer than this. */ most = DEEPEST): number | null {
      for (let z = most; z >= TOP; z--) {
        const n = 2 ** z
        const [u, w] = [((lon + 180) / 360) * n, ((1 - Math.asinh(Math.tan((lat * Math.PI) / 180)) / Math.PI) / 2) * n]
        const p = patches.get(keyOf(z, Math.floor(u), Math.floor(w)))
        if (!p?.mesh) continue
        return highOn(p, u - p.x, w - p.y)
      }
      return null
    },
    /** How high the houses of the map are around a spot, in feet over the ground: all of it as close as `near`, and less and less of it up to `far`. */
    roof(lat: number, lon: number, near: number, far: number): number {
      const n = 2 ** DEEPEST
      const [u, w] = [((lon + 180) / 360) * n, ((1 - Math.asinh(Math.tan((lat * Math.PI) / 180)) / Math.PI) / 2) * n]
      const foot = (Math.PI * 2 * RADIUS * Math.cos((lat * Math.PI) / 180)) / n / ROOFS
      const [a, b, k] = [u * ROOFS, w * ROOFS, Math.ceil(far / foot)]
      let high = 0
      for (let j = Math.floor(b) - k; j <= b + k; j++) for (let i = Math.floor(a) - k; i <= a + k; i++) {
        const off = Math.hypot(Math.max(i - a, 0, a - i - 1), Math.max(j - b, 0, b - j - 1)) * foot
        if (off >= far) continue
        const all = patches.get(keyOf(DEEPEST, Math.floor(i / ROOFS), Math.floor(j / ROOFS)))?.tall
        if (all) high = Math.max(high, all[(j % ROOFS) * ROOFS + (i % ROOFS)] * Math.min(1, (far - off) / (far - near)))
      }
      return high
    },
    /** How fine the land is known there: the zoom of the smallest square that is, or 0. */
    depth(lat: number, lon: number): number {
      for (let z = DEEPEST; z >= TOP; z--) {
        const n = 2 ** z
        if (patches.get(keyOf(z, Math.floor(((lon + 180) / 360) * n), Math.floor(((1 - Math.asinh(Math.tan((lat * Math.PI) / 180)) / Math.PI) / 2) * n)))?.mesh) return z
      }
      return 0
    },
    /** How many squares with colors for the ground there have been: something new to ask for whenever it changes. */
    soils: () => soils,
    /** What color the bare ground has there. Says whether it is known. */
    soil(lat: number, lon: number, out: Uint8Array, k: number): boolean {
      const east = (lon + 180) / 360, south = (1 - Math.asinh(Math.tan((lat * Math.PI) / 180)) / Math.PI) / 2
      for (let z = 14; z > 12; z--) {
        const n = 2 ** z, u = east * n, w = south * n
        const soil = patches.get(keyOf(z, Math.floor(u), Math.floor(w)))?.soil
        if (!soil) continue
        const i = (Math.floor((w % 1) * SOIL) * SOIL + Math.floor((u % 1) * SOIL)) * 4
        out[k] = soil[i]; out[k + 1] = soil[i + 1]; out[k + 2] = soil[i + 2]; out[k + 3] = 255
        return true
      }
      return false
    },
    /** For whoever arrives somewhere else: nothing of the last place counts any more. */
    forget() {
      for (const { p } of shown) for (const m of [p.mesh, p.blank]) if (m) m.visible = false
      shown = []
      known = 0
    },
    /** How much of what one should see is drawn, from 0 to 1. */
    share: () => known,
    /** What can be written on what one sees. */
    names: () => shown.filter((s) => !s.blank).flatMap((s) => s.p.names),
    /** Where something is in the scene that is on the earth there, a few feet over the ground, and so far along its way. */
    spot: (n: Name, along: number, out: T.Vector3) => {
      const r = RADIUS + n.high + 12
      return out.set(n.at[0] * r + n.way[0] * along, n.at[1] * r + n.way[1] * along, n.at[2] * r + n.way[2] * along).applyMatrix4(root.matrixWorld)
    },
    towns: (): Town[] => shown.filter((s) => !s.blank).flatMap((s) => s.p.towns),
    mood(m: Mood) {
      common.haze.value.copy(m.haze)
      common.near.value = m.near
      common.farthest.value = m.far
      reach = m.reach ?? m.far
      ;[houses, sharp] = [m.houses ?? HOUSES, m.sharp ?? SHARP]
      common.hole.value = m.hole
      common.day.value = m.day
      common.land.value.copy(daylight().land)
      common.real.value = m.real
      common.sun.value.copy(m.sun)
      common.share.value = m.share
    },
    tick(s: Seen, seconds: number) {
      time += seconds
      turnCount++
      common.time.value = time
      // more than that in one picture would make it stumble. Whoever has fewer pictures gets more in each: else the horizon would wait for them
      const most = Math.max(1, Math.min(4, seconds * 60))
      for (let much = 0; much < most;) { const more = settle(); if (!more) break; much += more }
      for (let i = rising.length - 1; i >= 0; i--) {
        const g = rising[i].uniforms.there
        g.value = Math.min(1, g.value + seconds / 0.9)
        if (g.value >= 1) rising.splice(i, 1)
      }
      for (let i = drying.length - 1; i >= 0; i--) {
        const { parent, material } = drying[i]
        // not before one sees it
        if (parent && !parent.visible) continue
        const g = material.uniforms.dry
        g.value = Math.min(1, g.value + seconds / 0.9)
        if (!parent || g.value >= 1) drying.splice(i, 1)
      }
      const { eye, turn, at, scale, camera } = s
      const r = Math.hypot(...eye)
      const up: V3 = [eye[0] / r, eye[1] / r, eye[2] / r]
      const high = r - RADIUS
      root.quaternion.copy(turn)
      root.scale.setScalar(scale)
      root.position.copy(at).sub(v.set(...eye).multiplyScalar(scale).applyQuaternion(turn))
      common.eye.value.copy(at)
      common.over.value.set(...up).applyQuaternion(turn)
      common.scale.value = scale
      camera.updateMatrixWorld()
      view.setFromProjectionMatrix(sight.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse.copy(camera.matrixWorld).invert()), camera.coordinateSystem, camera.reversedDepth)
      // how far one sees over the bend, with mountains standing up behind it
      const horizon = Math.sqrt(Math.max(200, high) * (2 * RADIUS + Math.max(200, high))) + 9e5
      const limit = Math.min(horizon, reach * 1.05)
      const pace = s.pace ?? [0, 0, 0]
      const rush = Math.hypot(...pace)
      // what is passed in a blink needs no fine lines
      const blur = Math.max(high * 0.5, rush * 1.25)
      const wanted: { p: Patch; first: number }[] = []
      const next: typeof shown = []
      const all = 2 ** TOP
      // from here, or from where one is in a moment, whichever is closer
      const from = (p: Patch, t: number) => { const x = p.middle[0] - eye[0] - pace[0] * t, y = p.middle[1] - eye[1] - pace[1] * t, z = p.middle[2] - eye[2] - pace[2] * t; return Math.sqrt(x * x + y * y + z * z) }
      const far = rush > 300 ? (p: Patch) => Math.min(from(p, 0), from(p, 0.8), from(p, 1.8)) : (p: Patch) => from(p, 0)
      const inView = (p: Patch) => {
        ball.center.set(p.middle[0] - eye[0], p.middle[1] - eye[1], p.middle[2] - eye[2]).multiplyScalar(scale).applyQuaternion(turn).add(at)
        ball.radius = (p.round + 30_000) * scale
        return view.intersectsSphere(ball)
      }
      let [asked, had] = [0, 0]
      const ask = (p: Patch, first: number) => {
        if (p.state === 'none' || (p.state === 'failed' && performance.now() > p.again)) wanted.push({ p, first })
      }
      /**
       * Whoever flies up needs greater squares, and has the small ones of a moment ago: those stay until the great one is there. Without them
       * what one sees would be a square that is greater still, and nothing but a blur. deep: how much finer they may be. Says whether they do.
       */
      const finer = (p: Patch, deep: number): boolean => {
        if (p.z >= DEEPEST || !deep) return false
        for (let q = 0; q < 4; q++) {
          const o = patches.get(keyOf(p.z + 1, p.x * 2 + (q & 1), p.y * 2 + (q >> 1)))
          if (o?.state === 'here') {
            o.seen = turnCount
            next.push({ p: o, blank: false, cover: [0, 0, 0, 0] })
          } else if (inView(o ?? { ...p, ...middleOf(p.z + 1, p.x * 2 + (q & 1), p.y * 2 + (q >> 1)) }) && !(o && finer(o, deep - 1))) return false
        }
        return true
      }
      /** Puts a square and all that lies on it among what is drawn. Says whether nothing is missing there. */
      const lay = (p: Patch, covered: boolean): boolean => {
        const d = far(p)
        const gap = Math.max(d - p.round, high * 0.6, 1)
        // by its size on the map, which stays the same once it is here: or it would be let go of as soon as it came, and asked for again
        if (d - p.wide * 0.8 > limit) return true
        const facing = inView(p)
        p.seen = turnCount
        const here = p.state === 'here'
        if (p.z < DEEPEST && Math.max(d - p.wide * 0.72, blur) < p.wide * (facing || rush < 200 ? sharp : sharp * 0.45)) {
          const mask: [number, number, number, number] = [1, 1, 1, 1]
          let whole = true
          for (let q = 0; q < 4; q++) {
            const before = next.length
            if (lay(patch(p.z + 1, p.x * 2 + (q & 1), p.y * 2 + (q >> 1)), covered || here)) continue
            next.length = before
            mask[q] = 0
            whole = false
          }
          // some of the greater ones as well, for something to look at in the meantime
          if (!here && (p.z % 3 === 1 || !covered) && p.z > 3) ask(p, (d / p.wide) * 0.2 + (facing ? 0 : 40))
          if (whole) return true
          if (here) next.push({ p, blank: false, cover: mask })
          return here
        }
        if (facing) { asked++; if (here) had++ }
        if (here) {
          next.push({ p, blank: false, cover: [0, 0, 0, 0] })
          return true
        }
        ask(p, gap / p.wide + (facing ? 0 : 50) - (covered ? 0 : 5))
        const before = next.length
        if (finer(p, 5)) { p.stoodFor = turnCount; return true }
        next.length = before
        if (covered) return false
        next.push({ p, blank: true, cover: [0, 0, 0, 0] })
        return true
      }
      for (let i = 0; i < all * all; i++) lay(patch(TOP, i % all, Math.floor(i / all)), false)
      known = asked ? had / asked : 1
      for (const { p } of shown) for (const m of [p.mesh, p.blank]) if (m) m.visible = false
      shown = next
      for (const { p, blank, cover } of shown) {
        if (blank) p.blank ??= meshOf(p.z, shapeOf(p.z, p.x, p.y, () => s.ground))
        const m = (blank ? p.blank : p.mesh)!
        m.visible = true
        if (m.children.length) {
          const d = far(p)
          const within = d + p.wide * 0.75 < common.hole.value * 0.8 // where the real ones stand
          for (const o of m.children) o.visible = !within && (o.name === 'great' || Math.max(d - p.wide * 0.6, high) < houses)
        }
        const u = m.material.uniforms
        ;(u.cover.value as T.Vector4).set(...cover)
        u.rough.value = p.wide / CUTS > common.hole.value / 8 || (!blank && p.born < 1) ? 1 : 0
        // it shows what the small ones showed that were there in its place until now, so there is nothing to fade in over
        if (!blank && !p.born && p.stoodFor && p.stoodFor > turnCount - 3) p.born = u.fresh.value = 1
        if (!blank && p.born < 1) {
          if (!p.born) {
            // over what was there until now
            let [q, x, y, k] = [undefined as Patch | undefined, 0, 0, 1]
            for (let z = p.z - 1; z >= TOP && !q; z--) {
              const n = 2 ** (p.z - z)
              const o = patches.get(keyOf(z, Math.floor(p.x / n), Math.floor(p.y / n)))
              if (o?.mesh) [q, x, y, k] = [o, (p.x % n) / n, (p.y % n) / n, 1 / n]
            }
            if (q) {
              bend(p, q)
              u.old.value = q.mesh!.material.uniforms.drawing.value; (u.oldAt.value as T.Vector3).set(x, y, k); u.hadOld.value = 1
            }
          }
          p.born = Math.min(1, p.born + seconds / 0.9 + 1e-4)
          u.fresh.value = p.born
          if (p.born >= 1) { Object.assign(u.old, { value: nothing }); drop(p.pale); p.pale = null }
        }
        if (!blank && p.late && !p.late.coming && performance.now() > p.late.again) void color(p, p.late)
        const sheer = common.share.value < 1
        if (m.material.transparent !== sheer) Object.assign(m.material, { transparent: sheer, blending: sheer ? T.CustomBlending : T.NormalBlending, blendSrc: T.SrcAlphaFactor, blendDst: T.OneMinusSrcAlphaFactor, blendSrcAlpha: T.OneFactor, blendDstAlpha: T.OneMinusSrcAlphaFactor, needsUpdate: true })
      }
      wanted.sort((a, b) => a.first - b.first)
      for (const { p } of wanted) {
        if (active + ready.length + stood.length / 2 >= (p.z <= TOP + 2 ? AT_ONCE * 2 : AT_ONCE)) continue
        void load(p)
      }
      // with nothing else to do the rest of the ball is fetched
      if (!wanted.length && active < 3 && turnCount % 8 === 0) for (let i = 0; i < all * all; i++) { const p = patch(TOP, i % all, Math.floor(i / all)); if (p.state === 'none') { void load(p); break } }
      for (const one of workers) if (!one.busy && performance.now() - one.idle > PATIENCE) { one.w.terminate(); workers = workers.filter((o) => o !== one) }
      if (patches.size > MOST * 2 || turnCount % 40 === 0) {
        const old = [...patches].filter(([, p]) => p.state !== 'coming' && !lasting(p) && p.seen < turnCount - 90 && !ready.some((q) => q.p === p)).sort((a, b) => a[1].seen - b[1].seen)
        const here = [...patches.values()].filter((p) => p.mesh || p.blank).length
        let over = here - MOST
        for (const [key, p] of old) {
          if (p.mesh || p.blank) { if (over-- <= 0) continue }
          // someone may still be showing a piece of it
          for (const m of [p.mesh, p.blank, p.pale]) drop(m)
          p.mesh = p.pale = null
          patches.delete(key)
        }
      }
    },
    dispose() {
      gone = true
      sendHome()
      for (const p of patches.values()) for (const m of [p.mesh, p.blank, p.pale]) drop(m)
      for (const { s } of ready) letGo(s.drawing)
      patches.clear()
      nothing.dispose()
      root.removeFromParent()
    },
  }
  return api
}
export type Quilt = ReturnType<typeof startQuilt>
let one: Quilt | null = null
/** The one quilt there is, which whoever flies takes along. */
export const theQuilt = () => (one ??= startQuilt())
