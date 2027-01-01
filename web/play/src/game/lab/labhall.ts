/**
 * The hall of the lab: a round room under a ribbed dome, a landing with a gate, two stairs, a gallery, a niche for the big machine, and the round window that
 * shows the sky of the last place one has been to. Where everything is and how large, is in rules/lab/labplan.ts; what stands in it is in labware.ts and labparts.ts.
 */
import * as T from 'three'
import { CLOSET, DOOR, GALLERY, HALL, LAB, NICHE, polar, type Room, ROOMS, SEAT, STAGE, STAIR, stairAt } from '@/rules/lab/labplan'
import { made } from '@/engine/paint/finishes'
import { along, annulus, band, curb, ease, lamp, noise, paint, rad, round, run, type Rows, TAU, tube } from './labkit'
import { still } from '@/scene/earth/land'
import type { Corner, Solid } from '@/engine/paint/solid'
import { type lookOf, thing } from '@/scene/space/surface'
import type { Stage } from '@/game/places/towns'
import { box, Pile } from '@/scene/kit/kit'

const [CREAM, SAND, NAVY, DEEP, BRASS, STEEL] = ['#efe2c8', '#dccbab', '#3a4478', '#262c52', '#e0a549', '#aeb9c9'].map(paint)
const [ICE, GLOW] = ['#86ecff', '#ffd98a'].map(paint)
const TILES = made('hex', '#b9b4cf', { size: 2 })
const DARKER = made('hex', '#8f8db4', { size: 2 })
const PLATES = made('plates', '#e6d8bc', { size: 2 })
/** The rows of lamps, in the order in which they wake up. */
export const ROW = { gate: 0, bench: 1, store: 2, finds: 3, gallery: 4, low: 5, high: 6, top: 7, rest: 8 } as const
export const ROW_COUNT = 9

/** Where the dome is, so far up: 0 at its foot and 1 at the top. */
const shell = (k: number, less = 0): [r: number, y: number] => [Math.cos(k * Math.PI * 0.5) * (HALL.r - less), HALL.wall + Math.sin(k * Math.PI * 0.5) * (HALL.dome - less)]
const SKY = ['#e9dcc6', '#6a76b4', '#4c5a9c', '#3a4785', '#2d3870'].map(paint)
const TOP = 0.86
/** How far an angle is from another, to either side. */
const off = (a: number, b: number) => Math.abs((((a - b) % 360) + 540) % 360 - 180)
const HATCHWAY = (DOOR.half / HALL.r) * (180 / Math.PI)
const MOUTH = (Math.asin(NICHE.half / HALL.r) * 180) / Math.PI
const on = (deg: number, r: number, y: number): Corner => { const [x, z] = polar(deg, r); return [x, y, z] }

function floor(q: Solid) {
  annulus(q, 0, 8.4, 0.02, paint('#4a5590'), { n: 48 })
  annulus(q, 8.4, 9, 0.03, BRASS, { n: 60, inked: true })
  annulus(q, 9, 20.6, 0.02, TILES, { n: 60 })
  annulus(q, 20.6, 21.2, 0.03, BRASS, { n: 72, inked: true })
  annulus(q, 21.2, HALL.r, 0.02, DARKER, { n: 72 })
  // a way to every place there is, let into the floor
  for (const a of [...ROOMS.map((r) => r.at), 90, -90, 180]) {
    const [c, s] = [Math.cos(rad(a)), Math.sin(rad(a))]
    const at = (u: number, r: number): [number, number] => [s * r + c * u, c * r - s * u]
    q.flat([at(-1.5, 9.2), at(1.5, 9.2), at(1.5, 39), at(-1.5, 39)], () => 0.035, paint('#cfc8dd'))
    for (const k of [-1, 1]) q.flat([at(k * 1.5, 9.2), at(k * 1.75, 9.2), at(k * 1.75, 39), at(k * 1.5, 39)], () => 0.045, BRASS)
  }
}
/** The lines in the floor that shine: around the island, and along the ways. */
function floorLight(q: Solid) {
  annulus(q, 9.05, 9.35, 0.05, ICE, { n: 60 })
  for (const a of [...ROOMS.map((r) => r.at), 90, -90, 180]) {
    const [c, s] = [Math.cos(rad(a)), Math.sin(rad(a))]
    const at = (u: number, r: number): [number, number] => [s * r + c * u, c * r - s * u]
    for (const k of [-1, 1]) q.flat([at(k * 1.42, 9.6), at(k * 1.56, 9.6), at(k * 1.56, 38.6), at(k * 1.42, 38.6)], () => 0.06, GLOW)
  }
}
/** The steps go all the way around the landing, and end where the wall is. */
function landing(q: Solid) {
  const { x, z, r, y, steps, tread } = STAGE
  const high = y / steps
  for (let i = 1; i <= steps; i++) q.prism(round(x, z, r + (steps - i) * tread, HALL.r - 0.4), (i - 1) * high, i * high, i === steps ? made('hex', '#d8cfe0', { size: 2 }) : i % 2 ? paint('#d9cbb0') : CREAM, i === steps ? BRASS : SAND)
  q.flat([...round(x, z, 8, 39), ...round(x, z, 7.6, 39).reverse()], () => y + 0.015, BRASS)
  q.flat(round(x, z, 3.4, 39, 40), () => y + 0.015, NAVY)
  q.flat(round(x, z, 2.9, 39, 40), () => y + 0.025, paint('#5d6aa8'))
}
/** A thin light under the edge of each step. */
function landingLight(q: Solid) {
  const { x, z, r, y, steps, tread } = STAGE
  for (let i = 1; i <= steps; i++) q.prism(round(x, z, r + (steps - i) * tread + 0.05, HALL.r - 0.3), (i * y) / steps - 0.2, (i * y) / steps - 0.11, ICE, ICE, false)
}
function wall(q: Solid, fine: Solid, rooms: readonly Room[]) {
  const n = 144
  const step = 360 / n
  const [R, top] = [HALL.r, HALL.wall]
  for (let i = 0; i < n; i++) {
    const [from, to] = [i * step, (i + 1) * step]
    const mid = from + step / 2
    if (off(mid, 180) < MOUTH) continue
    const door = rooms.find((r) => off(mid, r.at) < HATCHWAY)
    const o = { n: 1, from, to, inked: false }
    if (!door) { band(q, R - 0.3, 0, 0.7, DEEP, o); band(q, R - 0.1, 0.7, 4.2, NAVY, o); band(q, R - 0.25, 4.2, 4.55, BRASS, o) }
    band(q, R, door ? DOOR.high : 4.55, 15.2, i % 6 < 3 ? PLATES : CREAM, o)
    band(q, R, 15.2, top - 1.2, i % 12 < 6 ? paint('#e2d3b4') : CREAM, o)
    if (!door && i % 3 === 0) fine.line(on(from, R - 0.12, 0.7), on(from, R - 0.12, 4.2))
    if (i % 6 === 0) fine.line(on(from, R - 0.05, door ? DOOR.high : 4.55), on(from, R - 0.05, 15.2))
    if (!door) for (const y of [0.7, 4.2, 4.55]) fine.line(on(from, R - 0.32, y), on(to, R - 0.32, y))
  }
  const rim = { n: 100, from: MOUTH - 180, to: 180 - MOUTH }
  curb(q, R - 1.1, R + 0.1, top - 1.2, top - 0.4, CREAM, rim)
  curb(q, R - 0.8, R + 0.1, top - 0.4, top, BRASS, rim)
}
/** Ribs run from the floor to the top. None where a door, a stair or the machine is in the way below. */
const RIBS = Array.from({ length: 24 }, (_, i) => i * 15)
/** Where the window is in the dome, and how wide. */
const VIEW = { k: 0.36, r: 10.4 }
const VIEWED = new T.Vector3(...on(180, ...shell(VIEW.k)))
/** Whether a rib would run across the window there. */
const glazed = (a: number, k: number) => new T.Vector3(...on(a, ...shell(k * TOP))).distanceTo(VIEWED) < VIEW.r + 1.6
function dome(q: Solid) {
  const levels = 10
  for (let j = 0; j < levels; j++) {
    const [[r0, y0], [r1, y1]] = [shell((j / levels) * TOP), shell(((j + 1) / levels) * TOP)]
    band(q, r0, y0, y1, SKY[Math.min(4, Math.floor(j / 2))], { n: 48, r1, inked: j % 2 === 1 })
  }
  for (const a of RIBS) {
    const big = a % 30 === 0
    const at = (k: number, less: number, u: number): Corner => { const [r, y] = shell(k * TOP, less); const [x, z] = polar(a, r); return [x + Math.cos(rad(a)) * u, y, z - Math.sin(rad(a)) * u] }
    const face = (p: Corner[], c: T.Color) => { q.triangles([p[0], p[1], p[2], p[0], p[2], p[3]], c); q.line(p[0], p[3]); q.line(p[1], p[2]) }
    for (let j = 0; j < 28; j++) {
      const [k0, k1] = [j / 28, (j + 1) / 28]
      if (glazed(a, (k0 + k1) / 2)) continue
      const [w0, w1] = [k0, k1].map((k) => (big ? 0.95 : 0.55) * (1 - k * 0.55))
      const deep = big ? 1.5 : 0.8
      face([at(k0, deep, -w0), at(k0, deep, w0), at(k1, deep, w1), at(k1, deep, -w1)], big ? CREAM : BRASS)
      for (const s of [-1, 1]) face([at(k0, 0, s * w0), at(k0, deep, s * w0), at(k1, deep, s * w1), at(k1, 0, s * w1)], big ? SAND : BRASS)
    }
    if (!big || off(a, 180) < MOUTH + 2 || off(a, 0) < 12 || [...ROOMS, SEAT].some((r) => off(r.at, a) < HATCHWAY + 3)) continue
    // down the wall as a flat post, with a foot
    const [x, z] = polar(a, HALL.r - 0.45)
    const [s, k] = [Math.sin(rad(a)), Math.cos(rad(a))]
    const post = (w: number, d: number, y0: number, y1: number, c: T.Color) => q.prism([[-w, -d], [w, -d], [w, d], [-w, d]].map(([u, v]): [number, number] => [x + k * u + s * v, z - s * u + k * v]), y0, y1, c)
    if (off(a, 0) < 45) { post(0.9, 0.5, GALLERY.y + 1, HALL.wall - 1.2, CREAM); continue }
    post(0.9, 0.5, 0, HALL.wall - 1.2, CREAM); post(1.15, 0.8, 0, 1.6, BRASS); post(1.1, 0.75, 14.4, 15.2, BRASS)
  }
}
/** Light runs up along the large ribs, a third of the way in each of its rows. */
function ribLight(q: Solid, from: number, to: number) {
  for (const a of RIBS) if (a % 30 === 0) for (let j = 0; j < 12; j++) {
    if (glazed(a, from + ((to - from) * (j + 0.5)) / 12)) continue
    const at = (k: number, u: number): Corner => { const [r, y] = shell((from + (to - from) * k) * TOP, 1.58); const [x, z] = polar(a, r); return [x + Math.cos(rad(a)) * u, y, z - Math.sin(rad(a)) * u] }
    const [p, u, v, w] = [at(j / 12, -0.16), at(j / 12, 0.16), at((j + 1) / 12, 0.16), at((j + 1) / 12, -0.16)]
    q.triangles([p, u, v, p, v, w], GLOW)
  }
}
const STEPS = 16
/** The steps of a stair, one after the other: between which angles, and how high. */
const steps = Array.from({ length: STEPS }, (_, i) => {
  const [a, b] = [0, 1].map((k) => STAIR.from + ((GALLERY.from - STAIR.from) * (i + k)) / STEPS)
  return { a, b, h: (stairAt(...polar((a + b) / 2, GALLERY.r + 3)) ?? 0) + 0.34 }
})
function gallery(q: Solid) {
  const { y, r, from, to } = GALLERY
  const wood = made('planks', '#b98a62', { size: 1.5 })
  for (const side of [1, -1]) {
    const span = { n: 32, from: side * from, to: side * to }
    curb(q, r, HALL.r, y - 0.6, y, SAND, { ...span, top: wood })
    curb(q, r - 0.25, r + 0.15, y - 1, y + 0.25, BRASS, span)
    // the stair: solid at first, and later only a slab with steps on it
    for (const { a, b, h } of steps) {
      const full = b < STAIR.solid
      curb(q, r, HALL.r, full ? 0 : h - 1.5, h, full ? PLATES : SAND, { n: 2, from: side * a, to: side * b, top: wood })
      for (const e of [a, b]) { const [p, u, v, w] = [on(side * e, r, h - 0.7), on(side * e, HALL.r, h - 0.7), on(side * e, HALL.r, h), on(side * e, r, h)]; q.triangles([p, u, v, p, v, w], SAND); q.line(w, v) }
    }
    // a closet under the stair, with two doors, for what one never finds again
    {
      const [mid, h] = [(CLOSET.from + CLOSET.to) / 2, stairAt(...polar(CLOSET.from, r + 3))! - 1.3]
      band(q, r - 0.1, 0.35, h + 0.18, SAND, { n: 2, from: side * (CLOSET.from - 0.35), to: side * (CLOSET.to + 0.35) })
      band(q, r - 0.2, 0.5, h, NAVY, { n: 2, from: side * CLOSET.from, to: side * CLOSET.to, posts: true })
      for (const a of [mid - 0.7, mid + 0.7]) q.add(new T.SphereGeometry(0.16, 8, 6).translate(...on(side * a, r - 0.32, 3.4)), BRASS, 90)
    }
    // the rail goes up with the stair and all along the gallery
    const line = (d: number): [number, number] => { const e = STAIR.from + 1 + (to - STAIR.from - 1) * d; return [e, stairAt(...polar(e, r + 0.3)) ?? y] }
    const path = Array.from({ length: 49 }, (_, i): Corner => { const [e, h] = line(i / 48); return on(side * e, r + 0.1, h + 3.4) })
    q.add(tube(path, 0.17, 8, 2), BRASS, 80)
    q.add(tube(path.map(([a, b, c]): Corner => [a, b - 1.6, c]), 0.07, 6, 2), STEEL, 90)
    for (let i = 0; i <= 48; i += 1.5) { const [e, h] = line(i / 48); const p = on(side * e, r + 0.1, h); q.add(new T.CylinderGeometry(0.09, 0.09, 3.4, 6).translate(p[0], h + 1.7, p[2]), i % 6 ? STEEL : CREAM, 90) }
    // it ends over the machine, with a rail across
    q.add(tube([on(side * to, r + 0.1, y + 3.4), on(side * to, HALL.r, y + 3.4)], 0.17, 8, 1), BRASS, 80)
    for (let i = 0; i < 4; i++) { const p = on(side * to, r + 0.1 + i * 1.8, y); q.add(new T.CylinderGeometry(0.09, 0.09, 3.4, 6).translate(p[0], y + 1.7, p[2]), STEEL, 90) }
    // brackets that hold it up, between the doors
    for (const e of [68, 80, 100, 112, 143]) {
      // the tubes stand there
      if (side === 1 && e === 143) continue
      const [p, v] = [on(side * e, HALL.r - 0.3, y - 5), on(side * e, r + 0.6, y - 0.6)]; q.add(tube([p, [(p[0] + v[0]) / 2, (p[1] + v[1]) / 2 - 0.5, (p[2] + v[2]) / 2], v], 0.3, 8, 4), BRASS, 80) }
  }
}
function galleryLight(q: Solid) {
  const { y, r, from, to } = GALLERY
  for (const side of [1, -1]) {
    band(q, r + 0.5, y - 0.68, y - 0.67, GLOW, { n: 32, from: side * from, to: side * to, r1: r + 0.9, inked: false })
    for (const { a, b, h } of steps) band(q, r - 0.03, h - 0.24, h - 0.14, ICE, { n: 2, from: side * a, to: side * b, inked: false })
  }
}
const FRONT = -Math.sqrt(HALL.r ** 2 - NICHE.half ** 2)
function niche(q: Solid) {
  const { half, to } = NICHE
  const high = 25
  q.flat([[-half, FRONT], [half, FRONT], [half, to], [-half, to]], () => 0.03, DARKER)
  // up to the round wall of the hall, and not through it
  q.flat([...Array.from({ length: 13 }, (_, i) => polar(180 + MOUTH - (i * MOUTH) / 6, HALL.r + 0.35)), [half, to], [-half, to]], () => high, DEEP, true)
  for (const k of [-1, 1]) {
    q.side([k * half, FRONT], [k * half, to], [0, 0], [high, high], paint('#566299'))
    for (let i = 0; i < 3; i++) box(q, k * half - 0.6, 0, FRONT - 2.6 - i * 4.6, 1.2, high, 1.2, NAVY)
  }
  q.side([-half, to], [half, to], [0, 0], [high, high], paint('#4a5590'))
  // the dome stands on a beam here
  for (let i = 0; i < 12; i++) { const e = 180 - MOUTH + (i * MOUTH) / 6; curb(q, HALL.r - 1.1, HALL.r + 0.4, HALL.wall - 1, HALL.wall, i % 2 ? CREAM : SAND, { n: 1, from: e, to: e + MOUTH / 6 }) }
}
const nicheLight = (q: Solid) => { for (const k of [-1, 1]) box(q, k * (NICHE.half - 0.62) - 0.05, 2, FRONT - 4.9, 0.1, 17, 0.5, ICE, false) }

// ---------- the window ----------
/** The sky of a place, painted by which way one looks and not by where on the glass it is: so it is far away, and stays there when one walks. */
const SKYLIGHT = /* glsl */ `
  uniform float time, stars, wake; uniform vec3 high, low, ground, ridge, sun, globe; varying vec3 at;
  float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float hill(float a, float k) { return 0.5 * sin(a * 5.0 + k) + 0.3 * sin(a * 11.0 + k * 2.7) + 0.2 * sin(a * 23.0 + k * 5.1); }
  void main() {
    vec3 d = normalize(at - cameraPosition);
    float a = atan(d.x, -d.z), e = asin(clamp(d.y, -1.0, 1.0));
    float w = fwidth(e) + 1e-4;
    float up = clamp((e - 0.12) / 0.7, 0.0, 1.0);
    vec3 c = mix(low, high, floor(up * 6.0 + 0.5) / 6.0);
    vec2 cell = vec2(a, e) * 46.0; vec2 id = floor(cell); vec2 shift = vec2(hash(id), hash(id + 7.3)) * 0.7 + 0.15;
    float s = length(fract(cell) - shift); float big = 0.03 + 0.09 * pow(hash(id + 3.1), 6.0);
    c = mix(c, vec3(1.0, 0.97, 0.9), stars * step(0.55, hash(id + 1.7)) * (1.0 - smoothstep(big, big + fwidth(cell.x) * 1.2, s)));
    // something large that goes by, with stripes and a ring around it
    vec2 p = vec2(a - 0.16 - 0.05 * sin(time * 0.03), e - 0.5) / 0.17;
    float r = length(p), lean = dot(p, normalize(vec2(0.35, 1.0))), side = dot(p, normalize(vec2(1.0, -0.35)));
    float rw = fwidth(r) + 1e-4;
    float hoop = length(vec2(side, lean * 4.2)); float hw = fwidth(hoop) + 1e-4;
    float is = smoothstep(1.25 - hw, 1.25 + hw, hoop) * (1.0 - smoothstep(1.85 - hw, 1.85 + hw, hoop));
    vec3 body = mix(globe, globe * 0.72, smoothstep(-0.02, 0.02, sin(lean * 9.0 + 0.4 * sin(side * 3.0))));
    body = mix(body, body * vec3(0.45, 0.42, 0.6), smoothstep(-0.03, 0.03, side * 0.8 - lean * 0.45 - 0.35));
    vec3 pale = mix(globe, vec3(1.0), 0.45);
    c = mix(c, pale, is * step(0.0, lean));
    c = mix(vec3(0.08, 0.06, 0.14), c, smoothstep(1.045 - rw, 1.045 + rw, r));
    c = mix(body, c, smoothstep(1.0 - rw, 1.0 + rw, r));
    c = mix(c, pale, is * step(lean, 0.0));
    float m = length(vec2(a + 0.21, e - 0.62)); c = mix(sun, c, smoothstep(0.045 - w, 0.045 + w, m));
    float far = 0.27 + 0.035 * hill(a, 1.0), near = 0.2 + 0.03 * hill(a * 1.3, 4.0);
    c = mix(ridge, c, smoothstep(far - w, far + w, e));
    c = mix(ground, c, smoothstep(near - w, near + w, e));
    gl_FragColor = vec4(c * wake, 1.0);
  }`
export type SkyLook = Pick<ReturnType<typeof lookOf>, 'ground' | 'low' | 'light' | 'sky' | 'sun'>
export const HOME_SKY: SkyLook = { ground: '#6fae5c', low: '#4f9a86', light: '#cfeaf2', sky: '#5fb4e6', sun: '#fff4c8' }
function porthole(s: Stage, look: SkyLook) {
  const [r, y] = shell(VIEW.k, 2.4)
  const root = new T.Group()
  root.position.set(0, y, -r)
  root.lookAt(0, 12, 6)
  const [high, low] = [paint(look.sky ?? '#0d0b22'), look.sky ? paint(look.light).lerp(paint(look.sky), 0.35) : paint('#2a2350')]
  const m = still(new T.ShaderMaterial({
    uniforms: { time: { value: 0 }, wake: { value: 0.1 }, stars: { value: look.sky ? 0 : 1 }, high: { value: high }, low: { value: low }, ground: { value: paint(look.ground) }, ridge: { value: paint(look.low) }, sun: { value: paint(look.sun) }, globe: { value: paint(look.sky ? '#e9b48c' : '#d98a6a') } },
    vertexShader: 'varying vec3 at; void main() { vec4 p = modelMatrix * vec4(position, 1.0); at = p.xyz; gl_Position = projectionMatrix * viewMatrix * p; }', fragmentShader: SKYLIGHT,
  }))
  root.add(new T.Mesh(new T.CircleGeometry(VIEW.r, 56), m))
  const pile = new Pile().put((q) => {
    // a frame as thick as an arm is long, bolts, and three bars that meet off the middle
    q.add(new T.LatheGeometry(([[VIEW.r - 0.5, -0.1], [VIEW.r - 0.5, 0.9], [VIEW.r + 0.2, 1.3], [VIEW.r + 1.5, 1.1], [VIEW.r + 2, 0], [VIEW.r + 2, -2.6]] as const).map(([u, v]) => new T.Vector2(u, v)), 56).rotateX(Math.PI / 2), CREAM, 30)
    q.add(new T.TorusGeometry(VIEW.r - 0.35, 0.28, 8, 64).translate(0, 0, 0.9), BRASS, 80)
    for (let i = 0; i < 16; i++) q.add(new T.CylinderGeometry(0.34, 0.34, 0.4, 6).rotateX(Math.PI / 2).translate(Math.cos((i / 16) * TAU) * (VIEW.r + 0.85), Math.sin((i / 16) * TAU) * (VIEW.r + 0.85), 1.35), BRASS, 40)
    const hub: Corner = [-2.6, -1.8, 0.5]
    for (const a of [100, 215, 330]) q.add(tube([hub, [Math.cos(rad(a)) * (VIEW.r - 0.3), Math.sin(rad(a)) * (VIEW.r - 0.3), 0.5]], 0.24, 8, 1), CREAM, 80)
    q.add(new T.CylinderGeometry(0.8, 0.8, 0.5, 20).rotateX(Math.PI / 2).translate(...hub), BRASS, 40)
  })
  pile.build(root, { shadow: false })
  s.root.add(root)
  // the lids of it, which slide away when the lab wakes up
  const lids = [0, 1].map((i) => { const o = thing((q) => q.add(new T.CircleGeometry(VIEW.r, 32, i * Math.PI, Math.PI).translate(0, 0, 0.25), NAVY, 20)); root.add(o); return o })
  return {
    /** The middle of it. */
    at: [0, y, -r] as Corner,
    /** open: 0 shut, 1 all of it. */
    tick(dt: number, open: number) {
      m.uniforms.time.value += dt
      m.uniforms.wake.value = 0.1 + 0.9 * open
      lids.forEach((o, i) => { o.visible = open < 0.98; o.position.y = (i ? -1 : 1) * open * VIEW.r * 0.98; o.scale.set(Math.sqrt(Math.max(0.05, 1 - open * open * 0.9)), 1 - open * 0.98, 1) })
    },
  }
}

// ---------- what hangs in the middle ----------
const WORLDS: [color: string, r: number, far: number, speed: number, tilt: number, ring?: boolean][] = [['#cbb9a3', 0.5, 4, 0.5, 0.1], ['#e8a63e', 0.75, 5.6, 0.36, -0.12], ['#4aa3e0', 0.85, 7.4, 0.27, 0.06], ['#d0693f', 0.65, 9.2, 0.2, -0.08], ['#e2b98c', 1.7, 12.2, 0.12, 0.1], ['#ecd29a', 1.35, 15.8, 0.08, -0.07, true]]
/** The planets around a lamp: turned by clockwork, and a little wrong on purpose. */
function orrery(s: Stage, rows: Rows) {
  const root = new T.Group()
  root.position.set(0, 36, 0)
  new Pile().put((q) => {
    q.add(new T.CylinderGeometry(0.28, 0.28, 12, 8).translate(0, 6.6, 0), BRASS, 60)
    q.add(new T.CylinderGeometry(1.1, 0.7, 1.1, 16).translate(0, 2.4, 0), CREAM, 30)
    q.add(new T.TorusGeometry(2.6, 0.14, 8, 40).rotateX(Math.PI / 2), BRASS, 90)
    // the hub under the top of the dome
    q.add(new T.CylinderGeometry(7.4, 8.6, 1.6, 40, 1, true).translate(0, 12.2, 0), CREAM, 30)
    q.add(new T.TorusGeometry(8.4, 0.4, 8, 48).rotateX(Math.PI / 2).translate(0, 11.4, 0), BRASS, 90)
    q.add(new T.CylinderGeometry(8.6, 8.6, 0.2, 40).translate(0, 13, 0), DEEP, 40)
  }).build(root, { shadow: false })
  const sun = new T.Mesh(new T.SphereGeometry(1.75, 24, 16), lamp('#ffd98a'))
  const halo = new T.Mesh(new T.TorusGeometry(6.4, 0.55, 6, 48).rotateX(Math.PI / 2).translate(0, 11.7, 0), lamp('#ffe7b0'))
  rows.join(ROW.top, sun)
  rows.join(ROW.top, halo)
  root.add(sun, halo)
  const arms = WORLDS.map(([c, r, far, speed, tilt, ringed], i) => {
    const o = thing((q) => {
      q.add(new T.CylinderGeometry(0.07, 0.07, far, 6).rotateZ(Math.PI / 2).translate(far / 2, 0, 0), BRASS, 90)
      q.add(new T.SphereGeometry(r, 20, 14).translate(far, 0, 0), paint(c), 90)
      q.add(new T.TorusGeometry(r * 1.004, r * 0.09, 6, 28).rotateX(Math.PI / 2).translate(far, r * 0.12, 0), paint(c).multiplyScalar(0.72), 90)
      if (ringed) q.add(new T.RingGeometry(r * 1.35, r * 2.1, 36).rotateX(Math.PI / 2 - 0.35).translate(far, 0, 0), paint('#fff0cf'), 90)
      if (i === 2) q.add(new T.SphereGeometry(0.26, 10, 8).translate(far + 1.4, 0.3, 0.4), CREAM, 90)
    })
    o.traverse((m) => void (m.castShadow = false))
    o.rotation.set(tilt, i * 1.9 + 0.6, 0, 'YXZ')
    root.add(o)
    return { o, speed }
  })
  s.root.add(root)
  let pace = 0
  return (dt: number) => { pace = ease(pace, rows.at(ROW.top), 0.8, dt); for (const a of arms) a.o.rotation.y += dt * a.speed * pace }
}
/** One pipe to the tank: out of the wall next to the machine, along it under the gallery, straight over, and down. It swallows. */
function hoses(root: T.Object3D) {
  const [y, r] = [13.2, 37.9]
  const ways = ([[-1, 'labtank', 12, '#3f9c9c']] as const).map(([side, kind, top, c]) => {
    const [, x, z] = LAB.floors.main.things.find((t) => t[0] === kind)!
    const [deg, far] = [(Math.abs(Math.atan2(x, z)) * 180) / Math.PI, Math.hypot(x, z)]
    const n = 5
    const at: Corner[] = [on(side * 153, HALL.r + 0.3, y), ...Array.from({ length: n }, (_, i) => on(side * (153 + ((deg - 153) * i) / (n - 1)), r, y)), on(side * deg, far, y), on(side * deg, far, top - 0.2)]
    return { at, c: paint(c) }
  })
  root.add(thing((q) => { for (const { at, c } of ways) run(q, at, 0.34, c, BRASS) }))
  const gulps = ways.flatMap(({ at, c }, n) => [0, 1, 2].map((i) => { const g = thing((q) => q.add(new T.SphereGeometry(0.52, 14, 10), c.clone().lerp(paint('#ffffff'), 0.15), 90)); root.add(g); return { g, at, shift: i / 3 + n * 0.17 } }))
  return (time: number, awake: number) => { for (const { g, at, shift } of gulps) { const k = (time * 0.09 + shift) % 1; g.visible = awake > 0.5 && k > 0.04 && k < 0.97; along(at, k, g.position) } }
}

/** rooms: those that have a door by now. */
export function* hall(s: Stage, rows: Rows, rooms: readonly Room[], look: SkyLook) {
  const [solid, over] = [new Pile(), new Pile()]
  solid.put(floor).put(landing)
  rows.pile(ROW.gate).put(landingLight)
  rows.pile(ROW.bench).put(floorLight)
  yield
  solid.put((q, fine) => wall(q, fine, rooms))
  yield
  solid.put(gallery).put(niche)
  rows.pile(ROW.gallery).put(galleryLight)
  rows.pile(ROW.rest).put(nicheLight)
  yield
  over.put(dome)
  rows.pile(ROW.low).put((q) => ribLight(q, 0, 0.32))
  // and little lamps in the dark of the dome, where there would be stars
  rows.pile(ROW.high).put((q) => {
    ribLight(q, 0.33, 0.66)
    for (let i = 0; i < 110; i++) {
      const [a, k] = [noise(i) * 360, 0.24 + noise(i + 500) * 0.58]
      if (off(a, 180) < 24 && k < 0.6) continue
      q.add(new T.OctahedronGeometry(0.1 + noise(i + 90) * 0.13).translate(...on(a, ...shell(k, 0.35))), GLOW, 180)
    }
  })
  rows.pile(ROW.top).put((q) => ribLight(q, 0.67, 1))
  solid.build(s.root)
  yield
  over.build(s.root, { shadow: false })
  const view = porthole(s, look)
  yield
  const planets = orrery(s, rows)
  const swallow = hoses(s.root)
  return { view: view.at, tick(dt: number, time: number) { planets(dt); swallow(time, rows.at(ROW.rest)); view.tick(dt, rows.at(ROW.top)) } }
}
