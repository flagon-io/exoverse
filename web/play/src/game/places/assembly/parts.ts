/** What comes out of the crates in Antarctica, piece by piece, each drawn around the spot by which it is moved. Where it goes is in rules/places/hall.ts. */
import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import type { Point } from '@/rules/home/plan'
import { DECK, keyOf, ROUND, TABLE, type Wall, WALL, wedge } from '@/rules/places/hall'
import { made } from '@/engine/paint/finishes'
import { still } from '@/scene/earth/land'
import { sorted } from '@/engine/render/programs'
import type { Corner, Solid } from '@/engine/paint/solid'
import { bar, thing } from '@/scene/space/surface'
import { lit } from '@/game/places/towns'
import { EDGE, PALE, PINE, tooth } from './site'

const { sin, cos, PI } = Math
export const paint = (c: string) => new T.Color(c)
export const box = (s: Solid, x: number, y: number, z: number, w: number, h: number, d: number, c: string | T.Color) => s.add(new T.BoxGeometry(w, h, d).translate(x, y + h / 2, z), typeof c === 'string' ? paint(c) : c, 30)
const tube = (s: Solid, x: number, y: number, z: number, r: number, h: number, c: string, top = r, n = 16) => s.add(new T.CylinderGeometry(top, r, h, n).translate(x, y + h / 2, z), paint(c), 40)
const orb = (s: Solid, x: number, y: number, z: number, w: number, h: number, d: number, c: string, n = 12) => s.add(new T.SphereGeometry(0.5, n, Math.max(5, n * 0.6)).scale(w, h, d).translate(x, y, z), paint(c), 60)
const [CANVAS, STEEL, DARK, RUST, CREAM] = ['#f6e6c6', '#aeb8c2', '#33363f', '#c9542f', '#fff3dc']
const half = PI / 6

/** The glass of the windows: one sees through it, until there is light behind it. */
export const GLOW = still(new T.MeshBasicMaterial({ color: '#cfe4ee', side: T.DoubleSide, transparent: true, opacity: 0.22, depthWrite: false }))
/** One wall, a sixth of the way around. Its foot is at 0, and out of the hall is +z. */
export function wall(w: Wall): T.Group {
  const at = (b: number, y: number, r = ROUND): Corner => [sin(b) * r, y, cos(b) * r - ROUND]
  const holes = { wall1: [-0.17, 0.17, 0, 7.1], wall2: [-0.33, 0.33, 2.7, 7], wall3: [-0.13, 0.13, 3.7, 6.7] } as Partial<Record<Wall, [number, number, number, number]>>
  const hole = holes[w]
  const N = 12
  const g = thing((s) => {
    const cloth = w === 'wall5' ? paint('#ecd9b0') : paint(CANVAS)
    const skin = (from: number, to: number, low: number, high: number) => {
      const n = Math.max(1, Math.round(((to - from) / (2 * half)) * N))
      for (let i = 0; i < n; i++) {
        const [a, b] = [from + ((to - from) * i) / n, from + ((to - from) * (i + 1)) / n]
        for (const [r, c] of [[ROUND + 0.09, cloth], [ROUND - 0.09, cloth]] as const) s.triangles([at(a, low, r), at(b, low, r), at(b, high, r), at(a, low, r), at(b, high, r), at(a, high, r)], c)
      }
    }
    if (!hole) skin(-half, half, 0, WALL)
    else { const [a, b, l, h] = hole; skin(-half, a, 0, WALL); skin(b, half, 0, WALL); if (l) skin(a, b, 0, l); skin(a, b, h, WALL) }
    // the frame, in bent wood
    const beam = (from: Corner, to: Corner, k = 0.36, c = PALE) => bar(s, from, to, k, paint(c))
    const bend = (y: number, k: number, from = -half, to = half, r = ROUND) => { const n = Math.max(2, Math.round(((to - from) / half) * 5)); for (let i = 0; i < n; i++) beam(at(from + ((to - from) * i) / n, y, r), at(from + ((to - from) * (i + 1)) / n, y, r), k) }
    for (const [y, k] of [[0.16, 0.42], [WALL - 0.12, 0.4]] as const) { if (hole && !hole[2] && y < 1) bend(y, k, -half, hole[0]), bend(y, k, hole[1], half); else bend(y, k) }
    for (const b of [-half + 0.012, half - 0.012]) beam(at(b, 0, ROUND), at(b, WALL, ROUND), 0.42)
    for (const b of hole ? [-half * 0.72, half * 0.72] : [-half * 0.5, 0, half * 0.5]) if (!hole || Math.abs(b) > hole[1] + 0.02) beam(at(b, 0.2, ROUND - 0.1), at(b, WALL - 0.2, ROUND - 0.1), 0.24, PINE)
    if (hole) { const [a, b, l, h] = hole; for (const y of l ? [l, h] : [h]) bend(y, 0.34, a, b); for (const x of [a, b]) beam(at(x, l), at(x, h), 0.34) }
    // what tells it from the others: which edge it has, on both sides
    const key = keyOf(w)
    const q = tooth(key, 0.95, 1.25)
    for (const z of [-0.36, 0.3]) { const x0 = hole && !hole[2] ? -4.6 : 0; const zz = cos(x0 / ROUND) * ROUND - ROUND + z; s.triangles(T.ShapeUtils.triangulateShape(q.map(([x, y]) => new T.Vector2(x, y)), []).flat().map((i): Corner => [q[i][0] + x0, q[i][1] + 0.34, zz]), paint(EDGE[key])); s.line(...[...q, q[0]].map(([x, y]): Corner => [x + x0, y + 0.34, zz + Math.sign(z) * 0.02])) }
    if (w === 'wall1') { box(s, 3.4, 4.2, -0.5, 0.2, 0.3, 0.7, RUST); orb(s, 3.4, 4.0, -0.86, 0.42, 0.36, 0.42, '#d9a441') } // a bell
    if (w === 'wall2') { bend(2.52, 0.3, -0.35, 0.35, ROUND - 0.4); for (const b of [-0.11, 0.11]) beam(at(b, 2.7), at(b, 7), 0.2) }
    if (w === 'wall3') { beam(at(0, 3.7), at(0, 6.7), 0.16); beam(at(-0.13, 5.2), at(0.13, 5.2), 0.16) }
    if (w === 'wall4') { for (const y of [3.6, 5.4]) { box(s, 0, y, -0.8, 6, 0.16, 1.1, PINE); for (let i = 0; i < 5; i++) if ((i + y) % 3 > 0.6) tube(s, -2.3 + i * 1.15, y + 0.16, -0.8, 0.3, 0.6 + (i % 2) * 0.2, ['#2f8f8c', RUST, '#e8b23a', CREAM, '#4a6fb5'][i]) } }
    if (w === 'wall5') { box(s, 0, 4.6, -0.5, 1.9, 1.7, 0.6, STEEL); s.add(new T.TorusGeometry(0.56, 0.08, 6, 18).translate(-0.2, 5.45, -0.84), paint(DARK), 60); for (let i = 0; i < 4; i++) box(s, 0.68, 4.9 + i * 0.28, -0.82, 0.22, 0.12, 0.06, DARK) } // a fan
    if (w === 'wall6') { bar(s, at(-half + 0.02, 6.6, ROUND - 0.3), at(-half + 0.13, 6.2, ROUND - 0.3), 0.5, paint('#c4ccd4')); for (let i = 0; i < 4; i++) { bar(s, at(-0.24 + i * 0.16, 6, ROUND - 0.1), at(-0.24 + i * 0.16, 5.9, ROUND - 0.6), 0.14, paint(DARK)); if (i !== 1) bar(s, at(-0.24 + i * 0.16, 5.8, ROUND - 0.6), at(-0.24 + i * 0.16, 3.8, ROUND - 0.66), 0.9, paint(['#5b6f8c', '', '#e79a5b', '#8a5fb0'][i])) } }
  })
  if (hole && hole[2]) {
    const [a, b, l, h] = hole
    const p: number[] = []
    for (let i = 0; i < 6; i++) { const [u, v] = [a + ((b - a) * i) / 6, a + ((b - a) * (i + 1)) / 6]; for (const c of [at(u, l), at(v, l), at(v, h), at(u, l), at(v, h), at(u, h)]) p.push(...c) }
    g.add(new T.Mesh(new T.BufferGeometry().setAttribute('position', new T.Float32BufferAttribute(p, 3)), GLOW))
  }
  g.name = w
  return g
}

/** The roof: twelve pieces of canvas on ribs around one pole, folded or open. open: from 0 to 1. */
export function roof() {
  const root = new T.Group()
  const [N, HIGH] = [12, DECK + 14.2]
  const [run, fall] = [ROUND + 1.6, HIGH - (DECK + WALL) + 0.5]
  const long = Math.hypot(run, fall)
  const down = Math.atan2(fall, run)
  const gores = Array.from({ length: N }, (_, i) => {
    const w = run * Math.tan(PI / N)
    const g = thing((s) => {
      // it lies along -z from the top, and is turned from there
      const K = 5
      const on = (t: number, e: number): Corner => [e * w * t, -0.75 * sin(PI * t) * (1 - Math.abs(e) * 0.8), -long * t]
      for (let k = 0; k < K; k++) for (const [p, q] of [[-1, 0], [0, 1]] as const) s.triangles([on(k / K, p), on(k / K, q), on((k + 1) / K, q), on(k / K, p), on((k + 1) / K, q), on((k + 1) / K, p)], paint(i % 2 ? '#f6e6c6' : '#e8a15a'))
      s.line(on(1, -1), on(1, 0), on(1, 1))
      bar(s, [w * 0.03, -0.1, 0], [w, -0.1, -long], 0.2, paint(PALE))
      s.triangles([on(1, -1), on(1, 1), [0, -0.9, -long]], paint(i % 2 ? '#e8a15a' : '#f6e6c6'))
    })
    const hinge = new T.Group().add(g)
    hinge.position.y = HIGH; hinge.rotation.order = 'YXZ'; hinge.rotation.y = (i / N) * PI * 2
    root.add(hinge)
    return hinge
  })
  const pole = thing((s) => { tube(s, 0, 0, 0, 0.2, 15, PINE, 0.2, 10); orb(s, 0, 15.2, 0, 0.8, 0.8, 0.8, RUST); tube(s, 0, 13.4, 0, 0.42, 0.7, STEEL) })
  const lamp = lit((s) => { orb(s, 0, -0.5, 0, 1.5, 1.2, 1.5, '#ffe2a0') })
  const shade = thing((s) => { s.add(new T.CylinderGeometry(0.4, 1.3, 0.9, 14, 1, true).translate(0, 0.1, 0), paint(RUST), 40); bar(s, [0, 0.4, 0], [0, 4, 0], 0.08, paint(DARK)) })
  root.add(pole, lamp, shade)
  return {
    root, gores,
    open(k: number, time = 0, hard = 0) {
      const e = k * k * (3 - 2 * k)
      // it goes a little further than it should, and comes back
      const over = k < 1 ? sin(k * PI) * 0.12 * k : 0
      gores.forEach((g, i) => { g.rotation.x = -(PI / 2 - 0.05) + (PI / 2 - 0.05 - down) * e + over + (1 - e) * 0.02 * sin(time * 3 + i) * (0.4 + hard); g.scale.x = 0.13 + 0.87 * e })
      // once it holds itself up, nobody needs the pole
      pole.position.y = DECK + e * 11.6 - 0.02; pole.scale.y = 1 - 0.78 * e
      lamp.visible = shade.visible = k > 0.98
      lamp.position.y = shade.position.y = DECK + 9.4
      const sway = 0.02 * sin(time * 0.9)
      lamp.rotation.z = shade.rotation.z = sway
    },
  }
}

// ---------- the table ----------
const LEG = 3.1
/** One of the nine, with the middle of the table at 0 and its rim at +z; its leg folds. Seen from both sides, as it is carried upright. */
export function piece(i: number) {
  const q = wedge(i)
  const tones = ['#c98f55', '#b97a45', '#d3a066', '#a96c42', '#c08850', '#d9ab72', '#b3743f', '#cb965c', '#bd8248']
  const top = thing((s) => {
    const wood = made('wood', tones[i], { turn: 90 })
    s.prism(q, -0.12, 0.12, wood, paint('#8a5a3c'))
    // its edges are painted, each like the one it belongs to
    const n = 41
    const strip = (list: Point[], color: string, side: number) => { for (let k = 4; k + 1 < n - 3; k++) { const [a, b] = [list[k], list[k + 1]]; const inn = (p: Point): Point => [p[0] - side * 0.17, p[1]]; for (const y of [0.135, -0.135]) s.triangles([[a[0], y, a[1]], [b[0], y, b[1]], [inn(b)[0], y, inn(b)[1]], [a[0], y, a[1]], [inn(b)[0], y, inn(b)[1]], [inn(a)[0], y, inn(a)[1]]], paint(color)) } }
    const left = q.slice(0, n); const right = q.slice(-n).reverse()
    strip(left, EDGE[((i + 8) % 9) % 3], -1); strip(right, EDGE[i % 3], 1)
  })
  const leg = new T.Group().add(thing((s) => { bar(s, [0, 0, 0], [0, -TABLE.high + DECK + 0.1, 0.3], 0.3, paint(PALE)); box(s, 0, -TABLE.high + DECK, 0.3, 0.9, 0.12, 0.5, PINE) }))
  leg.position.set(0, -0.1, LEG)
  return { root: new T.Group().add(top, leg), leg: (k: number) => void (leg.rotation.x = 1.5 * (1 - k)) }
}

// ---------- chairs and everything else ----------
/** It is a flat piece of wood until it isn't. open: from 0 to 1. Whoever sits on it looks to -z. */
export function folding(color = RUST) {
  const root = new T.Group()
  const [back, legs, seat] = [
    thing((s) => { for (const e of [-1, 1]) bar(s, [e * 0.78, -1.75, 0], [e * 0.78, 1.9, 0], 0.17, paint(PALE)); box(s, 0, 1.2, 0, 1.6, 0.62, 0.12, color); bar(s, [-0.78, -1.4, 0], [0.78, -1.4, 0], 0.12, paint(PALE)) }),
    thing((s) => { for (const e of [-1, 1]) bar(s, [e * 0.64, -1.8, 0], [e * 0.64, 0.1, 0], 0.17, paint(PINE)); bar(s, [-0.64, -1.4, 0], [0.64, -1.4, 0], 0.12, paint(PINE)) }),
    thing((s) => { for (let i = 0; i < 4; i++) box(s, 0, -0.06, -1.4 + i * 0.42, 1.44, 0.13, 0.36, color) }),
  ]
  root.add(back, legs, seat)
  return { root, open(k: number) { const e = k * k * (3 - 2 * k); root.position.y = 0; back.position.y = legs.position.y = seat.position.y = 0.16 + 1.5 * e; back.rotation.x = 1.5 * (1 - e) - 0.24 * e; legs.rotation.x = 1.5 * (1 - e) + 0.42 * e; seat.rotation.x = -(1 - e) * 0.03; seat.position.z = 0.55 * e; back.position.z = 0.35 * e } }
}
export const heater = () => {
  const root = thing((s) => {
    box(s, 0, 0.5, 0, 3.2, 2.6, 1.3, '#d9633f'); box(s, 0, 0.8, 0.62, 2.7, 2, 0.1, DARK); for (const x of [-1.2, 1.2]) box(s, x, 0, 0, 0.5, 0.5, 1.5, DARK)
    for (const e of [-1, 1]) { box(s, e * 1.75, 1.1, 0, 0.32, 0.5, 0.5, DARK) } box(s, 0, 3.1, 0, 1.2, 0.18, 0.4, DARK)
  })
  const coils = lit((s) => { for (let i = 0; i < 4; i++) bar(s, [-1.2, 1.1 + i * 0.46, 0.7], [1.2, 1.1 + i * 0.46, 0.7], 0.2, paint('#ffb347')) })
  const cold = thing((s) => { for (let i = 0; i < 4; i++) bar(s, [-1.2, 1.1 + i * 0.46, 0.69], [1.2, 1.1 + i * 0.46, 0.69], 0.17, paint('#6b6f78')) })
  return { root: root.add(coils, cold), on: (k: boolean) => { coils.visible = k; cold.visible = !k } }
}
/** A cable that hangs between two hands. */
export function cable() {
  const N = 16
  const m = new T.Mesh(new T.BufferGeometry(), still(new T.MeshLambertMaterial({ color: '#2f3440' })))
  m.frustumCulled = false
  let was = ''
  return { root: m, hang(a: T.Vector3, b: T.Vector3, slack = 1.5) {
    const key = [...a.toArray(), ...b.toArray()].map((v) => v.toFixed(2)).join()
    if (key === was) return
    was = key
    const pts = Array.from({ length: N + 1 }, (_, i) => { const t = i / N; return a.clone().lerp(b, t).setY(Math.max(0.6, a.y + (b.y - a.y) * t - slack * 4 * t * (1 - t))) })
    m.geometry.dispose()
    m.geometry = new T.TubeGeometry(new T.CatmullRomCurve3(pts), N * 2, 0.075, 6)
  } }
}
export const stove = () => thing((s) => { tube(s, 0, 0.5, 0, 1.15, 2, '#4a4660', 1.15, 12); tube(s, 0, 2.5, 0, 1.35, 0.2, DARK, 1.35, 12); for (let i = 0; i < 3; i++) { const a = (i / 3) * PI * 2; bar(s, [cos(a) * 0.8, 0.6, sin(a) * 0.8], [cos(a) * 1.1, 0, sin(a) * 1.1], 0.2, paint(DARK)) } bar(s, [-0.6, 2.6, -0.6], [-0.6, 7.4, -0.6], 0.5, paint(DARK)); bar(s, [-0.6, 7.3, -0.6], [-2.6, 8, -2.6], 0.5, paint(DARK)); box(s, 0, 1, 1.08, 1, 0.8, 0.12, DARK) })
export const fire = () => lit((s) => { box(s, 0, 1.12, 1.15, 0.8, 0.56, 0.06, '#ff9a3c'); box(s, -0.1, 1.12, 1.19, 0.3, 0.34, 0.04, '#ffe08a') })
export const kettle = () => thing((s) => {
  s.add(new T.LatheGeometry([[0, 0], [0.62, 0], [0.7, 0.2], [0.62, 0.62], [0.4, 0.86], [0.3, 0.9]].map(([x, y]) => new T.Vector2(x, y)), 18), paint('#2f8f8c'), 50)
  tube(s, 0, 0.88, 0, 0.32, 0.1, '#257371'); orb(s, 0, 1.06, 0, 0.2, 0.2, 0.2, CREAM); bar(s, [0.58, 0.34, 0], [1.06, 0.86, 0], 0.2, paint('#2f8f8c'))
  s.add(new T.TorusGeometry(0.5, 0.06, 6, 14, PI).translate(0, 0.86, 0), paint(DARK), 60)
})
export const snowball = () => thing((s) => { orb(s, 0, 0, 0, 0.9, 0.5, 0.9, '#f4f9fd', 9); orb(s, 0.2, 0.14, 0.1, 0.5, 0.36, 0.5, '#f4f9fd', 7) })
export const shovel = () => thing((s) => { bar(s, [0, 0.6, 0], [0, 5, 0], 0.16, paint(PINE)); bar(s, [-0.4, 5, 0], [0.4, 5, 0], 0.18, paint(RUST)); box(s, 0, -0.6, 0, 1.1, 1.5, 0.12, STEEL) })
export const cup = (c: string) => thing((s) => { tube(s, 0, 0, 0, 0.17, 0.38, c, 0.2, 12); s.add(new T.TorusGeometry(0.12, 0.035, 5, 10).translate(0.24, 0.2, 0), paint(c), 60); s.flat(Array.from({ length: 12 }, (_, i): Point => [cos((i / 12) * PI * 2) * 0.16, sin((i / 12) * PI * 2) * 0.16]), () => 0.34, paint('#7a4a2a')) })
export const lampOnTable = () => ({ body: thing((s) => { tube(s, 0, 0, 0, 0.62, 0.3, DARK, 0.62, 18); tube(s, 0, 0.3, 0, 0.5, 0.35, '#d9a441', 0.5, 18) }), light: lit((s) => { tube(s, 0, 0.6, 0, 0.44, 0.14, '#fff2c0', 0.44, 18) }) })
export const screw = () => thing((s) => { tube(s, 0, 0.42, 0, 0.13, 0.12, '#ffd84a', 0.13, 8); tube(s, 0, 0, 0, 0.03, 0.44, '#d9a441', 0.07, 8); for (let i = 0; i < 4; i++) s.add(new T.TorusGeometry(0.065, 0.016, 4, 8).rotateX(PI / 2).translate(0, 0.08 + i * 0.09, 0), paint('#8a5a1f'), 60) })

/** Hark sits in there: a coat, a hat, and a glove that is flat on the glass. Its window looks to -z. */
export function booth() {
  const root = thing((s) => {
    const wood = made('planks', PINE)
    const [w, h, d] = [2.1, 7.2, 1.9]
    for (const e of [-1, 1]) { box(s, e * w, 0, 0, 0.16, h, d * 2, wood); for (const z of [-d, d]) bar(s, [e * w, 0, z], [e * w, h, z], 0.3, paint(PALE)) }
    box(s, 0, 0, d, w * 2, h, 0.16, wood); box(s, 0, h, 0, w * 2 + 0.5, 0.2, d * 2 + 0.5, wood); box(s, 0, 0, -d, w * 2, 2.9, 0.16, wood); box(s, 0, 6.3, -d, w * 2, 0.9, 0.16, wood); box(s, 0, 2.86, -d - 0.3, w * 2 + 0.4, 0.14, 0.8, paint(PALE))
    for (const y of [2.95, 6.3]) bar(s, [-w, y, -d - 0.04], [w, y, -d - 0.04], 0.2, paint(PALE))
    box(s, 0, 0.1, 0.1, w * 2 - 0.2, h - 0.3, 0.06, '#2a2438')
    // who is in there: mostly a coat
    s.add(new T.CylinderGeometry(0.5, 1.15, 2.7, 14).translate(0, 3.1, -0.5), paint('#4a5a78'), 50); s.add(new T.TorusGeometry(0.55, 0.24, 7, 16).rotateX(PI / 2).translate(0, 4.4, -0.5), paint(RUST), 60)
    orb(s, 0, 4.86, -0.5, 0.95, 0.9, 0.9, '#2a2438'); tube(s, 0, 5.1, -0.5, 1.12, 0.1, '#7a5a3c', 1.12, 20); tube(s, 0, 5.2, -0.5, 0.6, 0.66, '#7a5a3c', 0.5, 16)
    for (const e of [-1, 1]) s.add(new T.TorusGeometry(0.24, 0.05, 6, 14).translate(e * 0.27, 4.86, -0.98), paint('#c4ccd4'), 60)
    // the headphones go over the hat, and they are plugged into nothing
    s.add(new T.TorusGeometry(0.72, 0.08, 6, 18, PI).translate(0, 5.1, -0.5), paint(DARK), 60); for (const e of [-1, 1]) orb(s, e * 0.72, 4.96, -0.5, 0.36, 0.6, 0.6, DARK)
    for (let i = 0; i < 5; i++) bar(s, [0.7 + i * 0.05, 4.7 - i * 0.36, -0.6 - i * 0.2], [0.75 + i * 0.05, 4.34 - i * 0.36, -0.8 - i * 0.16], 0.05, paint(DARK))
  })
  // four fingers and a thumb that are a bit too long, from the wrist up
  const finger = (s: Solid, a: Corner, b: Corner, r: number) => { const d = new T.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]); s.add(new T.CapsuleGeometry(r, d.length(), 5, 10).applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), d.normalize())).translate((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2), paint('#e8b23a'), 70) }
  const glove = thing((s) => { orb(s, 0, 0, 0, 0.5, 0.56, 0.2, '#e8b23a', 16); for (let i = 0; i < 4; i++) finger(s, [-0.15 + i * 0.1, 0.16, 0], [-0.3 + i * 0.2, 0.68 - Math.abs(i - 1.5) * 0.08, 0], 0.075); finger(s, [0.16, -0.06, 0], [0.42, 0.14, 0], 0.075); tube(s, 0, -0.42, 0.13, 0.19, 0.2, '#e8b23a', 0.17, 12) })
  glove.position.set(0.95, 4.2, -1.74)
  const pane = new T.Mesh(new T.PlaneGeometry(4.1, 3.4), still(new T.MeshBasicMaterial({ color: '#bfe2ee', transparent: true, opacity: 0.16, depthWrite: false, side: T.DoubleSide })))
  pane.position.set(0, 4.62, -1.92)
  // the sleeve comes out of the coat and goes to the glove, wherever that is
  const [upper, lower] = [0.25, 0.21].map((r, i) => thing((s) => { s.add(new T.CylinderGeometry(0.22, r, 1, 12).translate(0, 0.5, 0), paint('#4a5a78'), 50); if (!i) orb(s, 0, 1, 0, 0.44, 0.44, 0.44, '#4a5a78') }))
  root.add(glove, pane, upper, lower)
  const [shoulder, wrist, elbow, along, up] = [new T.Vector3(0.42, 3.95, -0.6), new T.Vector3(), new T.Vector3(), new T.Vector3(), new T.Vector3(0, 1, 0)]
  const lay = (o: T.Object3D, a: T.Vector3, b: T.Vector3) => { along.subVectors(b, a); o.position.copy(a); o.scale.set(1, along.length(), 1); o.quaternion.setFromUnitVectors(up, along.normalize()) }
  const reach = () => {
    wrist.set(0, -0.36, 0.13).applyEuler(glove.rotation).add(glove.position)
    const far = wrist.distanceTo(shoulder) / 2
    // the elbow hangs down and out as far as the arm is longer than the way
    elbow.addVectors(shoulder, wrist).multiplyScalar(0.5).add(along.set(0.45, -0.89, 0).multiplyScalar(Math.sqrt(Math.max(0, 0.85 ** 2 - far ** 2))))
    lay(upper, shoulder, elbow); lay(lower, elbow, wrist)
  }
  reach()
  return { root, glove, reach }
}
/** Eleven of them are on the card. Its dial turns by one of twelve. */
export function headset() {
  const root = thing((s) => { s.add(new T.TorusGeometry(0.5, 0.06, 6, 18, PI), paint(DARK), 60); for (const e of [-1, 1]) { orb(s, e * 0.5, -0.05, 0, 0.26, 0.46, 0.46, '#c9542f'); orb(s, e * 0.42, -0.05, 0, 0.16, 0.4, 0.4, DARK) } bar(s, [-0.5, -0.24, 0], [-0.2, -0.5, -0.24], 0.05, paint(DARK)) })
  const dial = thing((s) => { tube(s, 0, 0, 0, 0.2, 0.1, '#ffd84a', 0.17, 12); box(s, 0, 0.1, -0.1, 0.05, 0.03, 0.14, DARK) })
  dial.rotation.z = -PI / 2; dial.position.set(0.63, -0.05, 0)
  return { root: root.add(dial), turn: (n: number) => void (dial.rotation.x = (n / 12) * PI * 2) }
}

// ---------- the penguin ----------
export function penguin() {
  const root = new T.Group()
  const body = thing((s) => {
    s.add(new T.LatheGeometry([[0, 0.12], [0.36, 0.2], [0.5, 0.6], [0.47, 1.05], [0.33, 1.42], [0.24, 1.55]].map(([x, y]) => new T.Vector2(x, y)), 18), paint('#26263a'), 70)
    s.add(new T.SphereGeometry(0.5, 16, 12).scale(0.8, 1.3, 0.66).translate(0, 0.76, -0.2), paint('#fbfdff'), 70)
    for (const [z, y, x] of [[0.42, 0.24, 0.2], [0.62, 0.06, 0]] as const) s.triangles([[-0.2, 0.5, z - 0.1], [0.2, 0.5, z - 0.1], [x, y, 0.72]], paint('#26263a'))
  })
  const head = thing((s) => {
    orb(s, 0, 0.18, 0, 0.6, 0.58, 0.66, '#26263a', 16); s.add(new T.ConeGeometry(0.11, 0.34, 8).rotateX(-PI / 2).translate(0, 0.12, -0.42), paint('#3a2a2c'), 50); s.add(new T.ConeGeometry(0.06, 0.2, 6).rotateX(-PI / 2).translate(0, 0.08, -0.48), paint('#c9542f'), 50)
    // the white ring, and an eye that has seen better screws
    for (const e of [-1, 1]) { s.add(new T.SphereGeometry(0.115, 12, 8).scale(0.5, 1, 1).translate(e * 0.27, 0.24, -0.14), paint('#ffffff'), 60); s.add(new T.SphereGeometry(0.06, 10, 7).scale(0.6, 1, 1).translate(e * 0.312, 0.24, -0.15), paint('#16131f'), 60) }
  })
  head.position.y = 1.5
  const wings = [-1, 1].map((e) => { const g = thing((s) => s.add(new T.SphereGeometry(0.5, 10, 7).scale(0.12, 0.92, 0.34).translate(0, -0.4, 0), paint('#26263a'), 60)); g.position.set(e * 0.44, 1.2, 0); return g })
  const feet = [-1, 1].map((e) => { const g = thing((s) => { box(s, 0, 0, -0.12, 0.26, 0.09, 0.42, '#e79a5b'); for (const x of [-0.09, 0, 0.09]) box(s, x, 0, -0.36, 0.06, 0.07, 0.12, '#e79a5b') }); g.position.set(e * 0.2, 0, 0); return g })
  const carries = screw(); carries.rotation.z = PI / 2; carries.position.set(0.26, 0.1, -0.5); head.add(carries)
  const inner = new T.Group().add(body, head, ...wings)
  root.add(inner, ...feet)
  let time = 0
  return { root, carries, tick(seconds: number, pace: number, does: string) {
    time += seconds
    const w = time * (2.6 + pace * 1.5)
    const go = Math.min(1, pace / 1.5)
    inner.rotation.z = sin(w) * 0.17 * go
    inner.position.y = Math.abs(cos(w)) * 0.05 * go
    feet.forEach((f, i) => { const k = sin(w + (i ? PI : 0)); f.position.y = Math.max(0, k) * 0.14 * go; f.position.z = cos(w + (i ? PI : 0)) * -0.16 * go })
    wings.forEach((o, i) => { o.rotation.z = (i ? 1 : -1) * (0.16 + 0.5 * go + 0.06 * sin(time * 2)) })
    const bow = does === 'bow' ? 1 : 0
    inner.rotation.x += (-0.95 * bow - inner.rotation.x) * Math.min(1, seconds * 5)
    head.rotation.set(does === 'bow' ? 0.3 : 0, does === 'look' ? 0.5 * sin(time * 1.1) : 0, does === 'look' ? 0.3 * sin(time * 0.8) : 0)
  } }
}
export const pebble = () => thing((s) => orb(s, 0, 0.1, 0, 0.36, 0.24, 0.28, '#77717c', 7))

/** Gus came with it, since the crate with the cups was in the mail. */
export const sled = () => thing((s) => {
  for (const e of [-1, 1]) { bar(s, [e * 1.3, 0.12, 3], [e * 1.3, 0.12, -2.6], 0.2, paint(PALE)); bar(s, [e * 1.3, 0.12, -2.6], [e * 1.3, 1.1, -3.6], 0.2, paint(PALE)); for (const z of [-1.8, 0.2, 2.2]) bar(s, [e * 1.3, 0.1, z], [e * 1.2, 0.9, z], 0.16, paint(PINE)) }
  for (let i = 0; i < 6; i++) box(s, 0, 0.9, -2.3 + i * 0.95, 2.8, 0.14, 0.8, PINE)
  box(s, 0.2, 1.04, 1.4, 2.2, 1.6, 1.7, '#c99a63'); box(s, 0.2, 1.6, 1.4, 2.24, 0.34, 1.74, '#33507f'); box(s, -0.3, 1.04, -0.6, 1.5, 1.1, 1.4, '#8a5a3c'); orb(s, 0.5, 2.9, 1.4, 1.3, 0.8, 1.1, '#8a5a3c')
  bar(s, [-1.3, 1.1, -3.6], [1.3, 1.1, -3.6], 0.16, paint(PALE)); bar(s, [0, 1.1, -3.6], [0.7, 0.2, -5.6], 0.08, paint('#d9b98a'))
})

// ---------- light in the sky ----------
/** Curtains of light, in a few flat colors, for the months without a sun. */
export function aurora() {
  const m = still(new T.ShaderMaterial({
    transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending, fog: false, uniforms: { time: { value: 0 }, much: { value: 0 } },
    vertexShader: 'uniform float time; varying vec2 at; void main() { at = uv; vec3 p = position; float a = uv.x * 21.0; vec2 n = normalize(p.xz); p.xz += n * (520.0 * sin(a + time * 0.05 + p.y * 0.0001) + 260.0 * sin(a * 2.3 - time * 0.08)); p.y += 380.0 * sin(a * 0.7 + 1.0 + time * 0.03); gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0); }',
    fragmentShader: `uniform float time, much; varying vec2 at;
      float wave(float x) { return 0.5 + 0.5 * sin(x); }
      void main() {
        // folds that wander, each with a hem at the foot and running out to the top in steps
        float fold = wave(at.x * 90.0 + 3.0 * sin(at.x * 13.0 + time * 0.11) + time * 0.21) * 0.6 + wave(at.x * 41.0 - time * 0.13) * 0.4;
        float high = 0.34 + 0.6 * fold * wave(at.x * 9.0 + time * 0.04);
        float t = at.y / high;
        float w = fwidth(t) + 0.002;
        float a = smoothstep(0.0, 0.05, at.y) * (0.34 * (1.0 - smoothstep(1.0 - w, 1.0 + w, t)) + 0.3 * (1.0 - smoothstep(0.55 - w, 0.55 + w, t)) + 0.36 * (1.0 - smoothstep(0.22 - w, 0.22 + w, t)));
        vec3 c = mix(vec3(0.25, 0.95, 0.62), vec3(0.45, 0.4, 0.95), smoothstep(0.3, 0.9, at.y * 1.4));
        a *= smoothstep(0.0, 0.08, at.x) * smoothstep(1.0, 0.92, at.x);
        gl_FragColor = vec4(c * a * much, 1.0);
      }`,
  }))
  const root = new T.Group()
  for (const [r, y, h, from, to] of [[9000, 2300, 3300, -2.5, 0.9], [12500, 3300, 4300, -1.0, 2.1]]) {
    const N = 160
    const [p, uv, index]: [number[], number[], number[]] = [[], [], []]
    for (let i = 0; i <= N; i++) for (const k of [0, 1]) { const a = from + ((to - from) * i) / N; p.push(cos(a - PI / 2) * r, y + k * h, sin(a - PI / 2) * r); uv.push(i / N, k); if (i < N && !k) index.push(i * 2, i * 2 + 2, i * 2 + 1, i * 2 + 1, i * 2 + 2, i * 2 + 3) }
    const g = new T.BufferGeometry().setAttribute('position', new T.Float32BufferAttribute(p, 3)).setAttribute('uv', new T.Float32BufferAttribute(uv, 2)).setIndex(index)
    const mesh = new T.Mesh(g, m); mesh.frustumCulled = false; mesh.renderOrder = -90
    root.add(mesh)
  }
  return { root, tick(seconds: number, much: number) { m.uniforms.time.value += seconds; m.uniforms.much.value = much; root.visible = much > 0.01 } }
}

// ---------- paper ----------
/** A sheet that is written on, and drawn again when what is on it has changed. */
export function sheet(w: number, h: number, px = 512) {
  const c = document.createElement('canvas')
  ;[c.width, c.height] = [px, Math.round((px * h) / w)]
  const p = c.getContext('2d')!
  const map = new T.CanvasTexture(c)
  map.colorSpace = T.SRGBColorSpace; map.anisotropy = 8
  const mesh = new T.Mesh(new T.PlaneGeometry(w, h), still(new T.MeshBasicMaterial({ map, side: T.DoubleSide })))
  let was = ''
  return { mesh, map, draw(key: string, how: (p: CanvasRenderingContext2D, w: number, h: number, font: string) => void) { if (key === was) return; was = key; how(p, c.width, c.height, getComputedStyle(document.body).fontFamily); map.needsUpdate = true }, dispose: () => map.dispose() }
}
/** One thing out of many that won't move against each other any more, as they are right now: two to draw instead of dozens. They stay as they are. */
export function weld(all: T.Object3D[], root: T.Object3D): T.Group {
  root.updateWorldMatrix(true, false)
  const into = root.matrixWorld.clone().invert()
  const sorts = new Map<string, { of: T.Mesh | T.LineSegments; shapes: T.BufferGeometry[] }>()
  for (const one of all) {
    one.updateWorldMatrix(true, true)
    one.traverse((o) => {
      if (!(o instanceof T.LineSegments) && !(o instanceof T.Mesh && o.material instanceof T.MeshLambertMaterial)) return
      const g = (o.geometry as T.BufferGeometry).clone()
      const flat = g.index ? g.toNonIndexed() : g
      flat.applyMatrix4(new T.Matrix4().multiplyMatrices(into, o.matrixWorld))
      const sort = `${o.type} ${Object.keys(flat.attributes).sort()}`
      const had = sorts.get(sort)
      if (had) had.shapes.push(flat); else sorts.set(sort, { of: o, shapes: [flat] })
    })
  }
  const out = new T.Group()
  for (const { of, shapes } of sorts.values()) {
    const g = mergeGeometries(shapes)
    for (const o of shapes) o.dispose()
    if (of instanceof T.LineSegments) out.add(new T.LineSegments(g, of.material))
    else {
      // what each face is made of is in the alpha of its color (solid.ts), and it is drawn by that
      const color = g.getAttribute('color')
      if (g.getAttribute('grain')) sorted(g, Array.from({ length: color.count / 3 }, (_, i) => { const code = Math.round(color.getW(i * 3)); return code > 1 ? code - 2 : 0 }))
      const m = new T.Mesh(g, of.material)
      m.castShadow = m.receiveShadow = true
      out.add(m)
    }
  }
  return out
}
