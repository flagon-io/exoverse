/**
 * What moves in the lab, station by station: the arm that fetches drawers, the arms over the bench, somebody in the tank, screens, a kettle, a robot that sweeps.
 * What stands still of it is in rules/lab/labware.ts. Everything stands where the plan has it, so it can be anywhere in the hall.
 */
import * as T from 'three'
import { FINDS, findAt, DRAWERS, drawerAt, drawerBeside, frontOf, inFace, SCREENS, TANK } from '@/rules/lab/labware'
import type { Item } from '@/rules/home/layout'
import { turned } from '@/rules/home/house'
import { ease, lamp, noise, paint, type Rows, TAU, tube } from './labkit'
import { ROW } from './labhall'
import { still } from '@/scene/earth/land'
import type { Corner, Solid } from '@/engine/paint/solid'
import type { startSound } from '@/engine/sound/sound'
import { bar, thing } from '@/scene/space/surface'
import { lit, pick, type Stage } from '@/game/places/towns'
import { box, type Draw, Pile, say } from '@/scene/kit/kit'

const [CREAM, NAVY, DEEP, BRASS, STEEL, RED, INKY, TEAL, ROSE] = ['#f1e6cf', '#3a4478', '#262c52', '#e0a549', '#aeb9c9', '#d9503f', '#1d1a2e', '#3f9c9c', '#ef8fae'].map(paint)
const [ICE, GLOW, CARD] = ['#86ecff', '#ffd98a', '#fdf8ea'].map(paint)
type Sound = ReturnType<typeof startSound>
/** Where one is, on the plan of a thing: to its right, and in front of it. */
export const near = (i: Item, x: number, z: number) => turned(0, 0, -i.turn, [x - i.x, z - i.z])
/** Glass, which is only a tint and its edges. */
const glass = (g: T.BufferGeometry, c: string, o: number) => { const m = new T.Mesh(g, lamp(c, o)); m.renderOrder = 2; return m }

// ---------- the wall of drawers ----------
/** All fronts in one drawing. The one that is out isn't on the wall, or it would be pulled through itself. */
function fronts(w: number, h: number, face: number) {
  const many = DRAWERS.across * DRAWERS.up
  const root = thing((q) => {
    for (let n = 0; n < many; n++) {
      const [a, b] = [n % DRAWERS.across, Math.floor(n / DRAWERS.across)]
      const o = drawerAt(w, h, a, b)
      front(q, o, o.x, o.y, face, paint(`${frontOf(a, b)}`))
    }
  })
  // each takes the same share of the corners
  const all = root.children.flatMap((c) => (c instanceof T.Mesh || c instanceof T.LineSegments ? [c.geometry.getAttribute('position') as T.BufferAttribute] : [])).map((is) => ({ is, was: is.array.slice(), each: (is.count / many) * 3 }))
  let gone = -1
  return {
    root,
    /** n: which one is out, or -1. */
    without(n: number) {
      if (n === gone) return
      for (const { is, was, each } of all) {
        if (gone >= 0) is.array.set(was.subarray(gone * each, (gone + 1) * each), gone * each)
        if (n >= 0) is.array.fill(0, n * each, (n + 1) * each)
        is.needsUpdate = true
      }
      gone = n
    },
  }
}
/** One front with its handle and its card. x, y: the middle of it. */
const front = (q: Solid, { w, h }: { w: number; h: number }, x: number, y: number, z: number, color: T.Color) => { box(q, x - w / 2, y - h / 2, z, w, h, 0.12, color); box(q, x - 0.31, y - 0.1, z + 0.12, 0.62, 0.12, 0.14, BRASS); box(q, x - 0.4, y + 0.14, z + 0.12, 0.8, 0.24, 0.02, CARD) }
export function buildDrawers(root: T.Object3D, i: Item, sound: Sound) {
  const face = i.d / 2 - 0.5
  const [w, h] = [i.w, i.h]
  const cell = drawerAt(w, h, 0, 0)
  const wall = fronts(w, h, face)
  root.add(wall.root)
  // the post stands beside the drawer that it is at, and reaches around to the front of it
  const SIDE = cell.w / 2 + 0.3
  const arm = new T.Group()
  arm.add(thing((q) => {
    // a post between the two rails, with a carriage on it at each end
    box(q, -0.22, 0.4, 0, 0.44, h - 0.9, 0.3, STEEL)
    for (const y of [0.2, h - 0.9]) { box(q, -0.5, y, -0.12, 1, 0.62, 0.6, NAVY); for (const k of [-0.28, 0.28]) q.add(new T.CylinderGeometry(0.2, 0.2, 0.14, 12).rotateX(Math.PI / 2).translate(k, y + 0.3, 0.55), BRASS, 40) }
  }))
  arm.position.z = face + 0.62
  // a sleeve that goes up and down the post, and a boom that comes out of it
  const sleeve = thing((q) => box(q, -0.34, -0.36, -0.06, 0.68, 0.72, 0.5, NAVY))
  const boom = thing((q) => box(q, -0.13, -0.13, 0, 0.26, 0.26, 1, STEEL))
  const hand = thing((q) => {
    box(q, -0.55, -0.42, 0.2, 1.1, 0.84, 0.7, RED); box(q, -0.4, -0.12, 0.9, 0.8, 0.24, 0.16, BRASS); box(q, 0.55, -0.16, 0.4, SIDE - 0.55 + 0.16, 0.32, 0.32, STEEL)
    // two fingers that go around a handle
    for (const k of [-1, 1]) { bar(q, [k * 0.62, 0, 0.4], [k * 0.78, 0, -0.35], 0.16, STEEL); bar(q, [k * 0.78, 0, -0.35], [k * 0.4, 0, -0.62], 0.13, STEEL) }
  })
  const eye = lit((q) => q.add(new T.SphereGeometry(0.17, 10, 8).translate(0, 0.24, 0.95), ICE, 90))
  hand.add(eye)
  arm.add(sleeve, boom, hand)
  // the one that is out, with whatever is in it
  const outs = new Map<string, T.Group>()
  const drawer = (a: number, b: number) => {
    const c = `${frontOf(a, b)}`
    let o = outs.get(c)
    if (!o) {
      o = thing((q) => {
        front(q, cell, 0, 0, 0, paint(c))
        box(q, -cell.w / 2 + 0.12, -cell.h / 2 + 0.1, -1.9, cell.w - 0.24, cell.h * 0.55, 1.9, paint('#c98f5c'))
        for (let n = 0; n < 4; n++) box(q, -cell.w / 2 + 0.35 + n * 0.5, 0, -1.6 + (n % 2) * 0.8, 0.36, 0.3 + (n % 3) * 0.12, 0.36, [RED, TEAL, GLOW, CREAM][n])
      })
      outs.set(c, o)
      root.add(o)
    }
    return o
  }
  root.add(arm)
  /** To which drawer, and how far along it is with that. */
  let [at, y, want, job, wait] = [0, 4, [4, 3] as [number, number], -1, 4]
  let rush = 1
  // whoever is at one that is out puts it back first
  let next: [number, number] | null = null
  const send = (to: [number, number]) => { if (job > 0) next = to; else { want = to; job = 0 } }
  const part = (from: number, to: number) => T.MathUtils.smoothstep(job, from, to)
  return {
    /** Fetches one that is beside whoever asks, and never the one in front of them. */
    fetch(u: number) { send(drawerBeside(w, h, u)); rush = 2.4 },
    tick(dt: number, me: readonly [number, number], awake: number) {
      if (awake < 0.5) dt = 0
      let o = drawerAt(w, h, ...want)
      // whoever walks up to one that is coming out gets it out of their face: it goes back the way it came
      if (job > 0 && job < 0.5 && inFace(me, o.x, o.y)) job = 1 - job
      // on its way past somebody, and while it waits, it is above their head
      const [from, to] = [Math.min(at, o.x), Math.max(at, o.x)]
      const past = job <= 0 && inFace(me, Math.max(from, Math.min(to, me[0] - 0.5)), 0)
      const high = drawerAt(w, h, 0, DRAWERS.up - 1).y
      const goal = past ? high : o.y
      y += Math.max(-6 * dt * rush, Math.min(6 * dt * rush, goal - y))
      if (!past || y > 8.5) at += Math.max(-9 * dt * rush, Math.min(9 * dt * rush, o.x - at))
      const there = Math.abs(o.x - at) + Math.abs(o.y - y) < 0.02
      // somebody stands where it was going to work: it finds itself something else
      if (job === 0 && Math.abs(o.x - at) < 0.02 && inFace(me, o.x, o.y)) { want = drawerBeside(w, h, me[0]); o = drawerAt(w, h, ...want) }
      const close = me[1] > 0 && me[1] < 18 && Math.abs(me[0]) < w / 2 + 6
      if (job >= 0 && there) { const was = job; job += (dt * rush) / 3; if (was < 0.12 && job >= 0.12) sound.tock(close ? 0.5 : 0.1); if (was < 0.88 && job >= 0.88 && close) sound.tock(0.35) }
      if (job >= 1) { job = -1; rush = next ? rush : 1; wait = 3 + Math.random() * 6; if (next) { const to = next; next = null; send(to) } }
      if (job < 0 && (wait -= dt) < 0) { rush = 1; send([Math.floor(Math.random() * DRAWERS.across), Math.floor(Math.random() * DRAWERS.up)]) }
      // it reaches for the handle, pulls, looks, pushes and lets go. On its way it keeps clear of the handles
      const reach = job < 0 ? 0 : part(0, 0.12) - part(0.88, 1)
      const out = job < 0 ? 0 : (part(0.12, 0.4) - part(0.6, 0.88)) * 1.7
      arm.position.x = at + SIDE
      hand.position.set(-SIDE, y, out + 0.1 + (1 - reach) * 0.4)
      sleeve.position.y = boom.position.y = y
      boom.position.z = 0.1
      boom.scale.z = hand.position.z + 0.5 - 0.1
      const pulled = out > 0
      wall.without(pulled ? want[1] * DRAWERS.across + want[0] : -1)
      const shown = pulled ? drawer(...want) : null
      for (const d of outs.values()) d.visible = d === shown
      shown?.position.set(o.x, o.y, face + out)
    },
  }
}

// ---------- the bench ----------
export function buildBench(root: T.Object3D, i: Item, rows: Rows) {
  const hub = new T.Group()
  hub.position.set(0, i.h - 0.4, -1.4)
  root.add(hub)
  // three arms with an elbow each: a lamp, a claw, and a needle with a spark on it
  const arms = [-0.95, 0.15, 1.15].map((a, n) => {
    const [turn, elbow] = [new T.Group(), new T.Group()]
    turn.rotation.y = a
    turn.add(thing((q) => { q.add(tube([[0, 0, 0], [0, 0.35, 1.3], [0, 0.1, 2.5]], 0.17, 8), CREAM, 80); q.add(new T.SphereGeometry(0.32, 12, 9).translate(0, 0.1, 2.5), BRASS, 80) }))
    elbow.position.set(0, 0.1, 2.5)
    elbow.add(thing((q) => {
      q.add(tube([[0, 0, 0], [0, -1.2, 0.5], [0, -2.5, 0.2]], 0.13, 8), CREAM, 80)
      if (n === 0) q.add(new T.LatheGeometry([[0.18, 0.45], [0.3, 0.2], [0.85, -0.35]].map(([u, v]) => new T.Vector2(u, v)), 18).translate(0, -2.75, 0.2), RED, 30)
      if (n === 1) { q.add(new T.CylinderGeometry(0.3, 0.24, 0.4, 12).translate(0, -2.6, 0.2), NAVY, 40); for (let k = 0; k < 3; k++) { const g = (k / 3) * TAU; const at = (r: number, y: number): Corner => [Math.cos(g) * r, y, 0.2 + Math.sin(g) * r]; bar(q, at(0.2, -2.75), at(0.46, -3.15), 0.11, STEEL); bar(q, at(0.46, -3.15), at(0.12, -3.6), 0.09, STEEL) } }
      if (n === 2) { q.add(new T.CylinderGeometry(0.24, 0.24, 0.8, 12).translate(0, -2.8, 0.2), TEAL, 40); q.add(new T.ConeGeometry(0.2, 0.6, 12).rotateX(Math.PI).translate(0, -3.45, 0.2), STEEL, 40) }
    }))
    if (n === 0) elbow.add(rows.join(ROW.bench, lit((q) => q.add(new T.SphereGeometry(0.42, 12, 8).translate(0, -3, 0.2), GLOW, 90))))
    turn.add(elbow)
    hub.add(turn)
    return { turn, elbow, a, busy: n * 2 }
  })
  const spark = lit((q) => { for (let k = 0; k < 5; k++) q.add(new T.OctahedronGeometry(0.09).scale(1, 2.6, 1).translate(0, 0.24, 0).rotateZ(k * 1.256), ICE, 180) })
  spark.position.set(0, -3.85, 0.2)
  arms[2].elbow.add(spark)
  // on the plate in the middle something turns that isn't finished
  const made = thing((q) => { q.add(new T.TorusGeometry(0.5, 0.12, 8, 24).translate(0, 0.72, 0), STEEL, 60); q.add(new T.IcosahedronGeometry(0.27).translate(0, 0.72, 0), ROSE, 20); bar(q, [0, 0, 0], [0, 0.2, 0], 0.2, BRASS) })
  made.position.set(1.9, 3.47, 1.3)
  root.add(made)
  return {
    tick(dt: number, time: number, me: readonly [number, number], awake: number) {
      const here = Math.hypot(me[0], me[1]) < 11 ? 1 : 0
      made.rotation.y += dt * 0.8 * awake
      for (const [n, o] of arms.entries()) {
        o.busy = ease(o.busy, here, 2, dt)
        const work = Math.sin(time * (0.7 + n * 0.23) + n * 2) * awake
        // whoever comes close gets to see what they are for. Asleep they hang
        o.turn.rotation.y = o.a + work * (0.12 + 0.12 * o.busy)
        o.turn.rotation.x = 0.5 * (1 - awake) + work * 0.05
        o.elbow.rotation.x = -0.35 * o.busy + 0.12 * Math.sin(time * (1.1 + n * 0.31) + n) * awake
      }
      spark.visible = awake > 0.5 && here === 1 && Math.sin(time * 1.7) > 0.2 && Math.sin(time * 41) > -0.2
      spark.rotation.z = Math.floor(time * 18) * 1.1
    },
  }
}

// ---------- who lives in the tank ----------
/** A soft thing, with one eye that is the wrong size and one that is right. It looks at whoever is there, and likes it when somebody waves. */
export function buildTank(root: T.Object3D, _: Item, rows: Rows) {
  const { r, foot, top } = TANK
  const water = glass(new T.CylinderGeometry(r, r, top - foot - 0.5, 32, 1, true).translate(0, (foot + top) / 2 - 0.1, 0), '#69d8d2', 0.3)
  const back = new T.Mesh(new T.CylinderGeometry(r - 0.12, r - 0.12, top - foot - 0.5, 24, 1, true, Math.PI / 2, Math.PI).translate(0, (foot + top) / 2 - 0.1, 0), lamp('#2f7f8c'))
  rows.join(ROW.rest, back)
  root.add(back, water)
  const body = new T.Group()
  const [skin, pale] = ['#f08bb0', '#ffc4d4'].map(paint)
  const bell = thing((q) => {
    q.add(new T.LatheGeometry(([[0, 1.25], [0.55, 1.18], [1, 0.8], [1.18, 0.2], [1.05, -0.35], [0.6, -0.62], [0, -0.55]] as const).map(([u, v]) => new T.Vector2(u, v)), 24), skin, 50)
    for (const [x, y, z] of [[-0.62, 0.72, -0.5], [0.2, 1, -0.55], [0.75, 0.5, -0.7], [-0.15, 0.55, -1.02]]) q.add(new T.SphereGeometry(0.17, 9, 7).scale(1, 0.7, 1).translate(x, y, z), pale, 90)
    for (const k of [-1, 1]) q.add(new T.SphereGeometry(0.16, 9, 7).scale(1, 0.6, 0.5).translate(k * 0.72, -0.12, 0.86), pale, 90)
    q.add(tube([[-0.24, -0.16, 1.06], [0.02, -0.27, 1.1], [0.3, -0.14, 1.02]], 0.045, 6), INKY, 180)
  })
  const eyes = [[-0.36, 0.3, 0.46], [0.42, 0.22, 0.31]].map(([x, y, s]) => {
    const o = new T.Group()
    o.position.set(x, y, 0.86)
    o.add(thing((q) => q.add(new T.SphereGeometry(s, 16, 12).scale(1, 1, 0.7), paint('#fffaf0'), 90)))
    const dot = thing((q) => q.add(new T.SphereGeometry(s * 0.45, 12, 9).scale(1, 1, 0.5).translate(0, 0, s * 0.62), INKY, 90))
    const lid = thing((q) => q.add(new T.SphereGeometry(s * 1.07, 14, 8, 0, TAU, 0, Math.PI / 2).scale(1, 1, 0.75), skin, 50))
    o.add(dot, lid)
    return { o, dot, lid }
  })
  // six ribbons, each of a few links that follow the one before
  const ribbons = Array.from({ length: 6 }, (_, i) => {
    const first = new T.Group()
    const a = (i / 6) * TAU
    first.position.set(Math.cos(a) * 0.66, -0.42, Math.sin(a) * 0.66)
    let on: T.Object3D = first
    const links = Array.from({ length: 4 }, (_, n) => { const g = new T.Group(); g.position.y = n ? -0.62 : 0; g.add(thing((q) => { q.add(new T.CylinderGeometry(0.2 - n * 0.035, 0.16 - n * 0.035, 0.66, 9).translate(0, -0.31, 0), n % 2 ? pale : skin, 80) })); on.add(g); on = g; return g })
    body.add(first)
    return { links, a }
  })
  body.add(bell, ...eyes.map((e) => e.o))
  body.position.y = (foot + top) / 2 + 0.6
  root.add(body)
  const air = Array.from({ length: 9 }, () => { const m = new T.Mesh(new T.SphereGeometry(0.11, 8, 6), lamp('#e6fffb')); root.add(m); return m })
  let [turn, blink, wave] = [0, 2, 0]
  return {
    /** Waves back. */
    wave: () => void (wave = 2.4),
    tick(dt: number, time: number, me: readonly [number, number], awake: number) {
      const far = Math.hypot(...me)
      // yaw to whoever is there; for nobody it looks at the bubbles
      const to = awake > 0.5 && far < 34 ? Math.atan2(me[0], me[1]) : Math.sin(time * 0.2) * 0.7
      turn += Math.atan2(Math.sin(to - turn), Math.cos(to - turn)) * (1 - Math.exp(-1.7 * dt))
      wave = Math.max(0, wave - dt)
      const close = far < 9 ? 1 : 0
      body.rotation.y = turn
      // up to the glass for whoever comes close, and back a little to have room for a wave
      const push = ease(Math.hypot(body.position.x, body.position.z), wave > 0 ? 0 : close * 0.3, wave > 0 ? 6 : 1.6, dt)
      body.position.set(Math.sin(turn) * push, (foot + top) / 2 + 0.6 + Math.sin(time * 0.9) * 0.35, Math.cos(turn) * push)
      bell.scale.set(1 + Math.sin(time * 1.8) * 0.03, 1 - Math.sin(time * 1.8) * 0.04, 1 + Math.sin(time * 1.8) * 0.03)
      if ((blink -= dt) < -0.16) blink = 1.6 + noise(Math.floor(time)) * 4
      const lids = awake < 0.5 ? 1 : blink < 0 ? 1 : 0.12
      for (const [n, e] of eyes.entries()) { e.lid.rotation.x = -1.5 + lids * 1.7; e.dot.position.set(Math.sin(time * 0.6 + n) * 0.03, awake < 0.5 ? 0 : Math.sin(time * 0.43) * 0.04, 0); e.dot.visible = lids < 0.9 }
      for (const [n, o] of ribbons.entries()) for (const [k, g] of o.links.entries()) {
        // one arm goes up and waves next to its face. It bends first and unbends last: there is glass all around
        const lift = wave > 0 && n === 1
        g.rotation.x = ease(g.rotation.x, lift ? 0 : Math.sin(time * 1.5 - k * 0.8 + n) * 0.13 + (k ? 0 : 0.12 * Math.sin(o.a)), 7, dt)
        g.rotation.z = ease(g.rotation.z, lift ? [0.8 * Math.max(0, o.links[1].rotation.z / 1.35) ** 3, 1.35, 0.85 + Math.sin(time * 9) * 0.24, Math.sin(time * 9 - 0.6) * 0.3][k] : Math.cos(time * 1.2 - k * 0.7 + n * 1.7) * 0.12 - (k ? 0 : 0.12 * Math.cos(o.a)), !lift && k ? 3 : 12, dt)
      }
      air.forEach((b, n) => { const k = (time * (0.09 + (n % 3) * 0.03) + n * 0.21) % 1; const a = n * 2.4; b.visible = awake > 0.3; b.position.set(Math.cos(a) * (1.5 + (n % 3) * 0.3), foot + 0.4 + k * (top - foot - 1), Math.sin(a) * (1.5 + (n % 3) * 0.3)); b.scale.setScalar(0.6 + k * 0.7) })
    },
  }
}

// ---------- the screens ----------
const SCREEN = /* glsl */ `
  uniform float time, line, wake; varying vec2 at; varying float which;
  float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  void main() {
    vec2 p = at; float px = fwidth(p.y) + 1e-4;
    vec3 c = vec3(0.05, 0.1, 0.2), ink = vec3(0.45, 0.88, 1.0), warm = vec3(1.0, 0.78, 0.36);
    if (which < 0.5) { float n = floor(p.x * 12.0); float h = 0.15 + 0.7 * hash(vec2(n, floor(time * 1.5))); c = mix(c, n == 7.0 ? warm : ink, step(fract(p.x * 12.0), 0.7) * step(p.y, h) * step(0.08, p.y)); }
    else if (which < 1.5) { float y = 0.5 + 0.26 * sin(p.x * 14.0 - time * 2.0) * sin(p.x * 3.0 + time * 0.4); c = mix(c, vec3(0.1, 0.18, 0.32), step(0.94, fract(p.x * 10.0)) + step(0.94, fract(p.y * 7.0))); c = mix(ink, c, smoothstep(0.02, 0.02 + px * 2.0, abs(p.y - y))); }
    else if (which < 2.5) { float n = floor(p.y * 9.0 + floor(time * 1.2)); float w = 0.25 + 0.65 * hash(vec2(n, 3.0)); c = mix(c, hash(vec2(n, 9.0)) > 0.85 ? warm : ink, step(0.3, fract(p.y * 9.0)) * step(0.07, p.x) * step(p.x, w) * step(0.12, fract(p.x * 13.0 + hash(vec2(n, floor(p.x * 13.0)))))); }
    else if (which < 3.5) { vec2 q = (p - 0.5) * vec2(1.4, 1.0); float r = length(q); float a = atan(q.y, q.x) + time; c = mix(c, vec3(0.12, 0.3, 0.42), step(r, 0.42) * (0.4 + 0.6 * fract(-a / 6.2832))); c = mix(ink, c, smoothstep(0.0, px * 2.0, abs(r - 0.42) - 0.008)); c = mix(ink, c, smoothstep(0.0, px * 2.0, abs(r - 0.2) - 0.004)); vec2 b = vec2(0.17, 0.12); c = mix(warm, c, smoothstep(0.03, 0.03 + px * 2.0, length(q - b))); }
    else { vec2 q = p * vec2(9.0, 6.0); vec2 i = floor(q); c = mix(c, hash(i + floor(time * 0.7)) > 0.6 ? ink * 0.75 : vec3(0.1, 0.2, 0.34), step(0.12, fract(q.x)) * step(0.12, fract(q.y))); c = mix(c, warm, step(length(i - vec2(5.0, 3.0)), 0.1) * step(0.12, fract(q.x)) * step(0.12, fract(q.y))); }
    // without a line there is only what comes out of the wall by itself
    float snow = hash(floor(p * vec2(46.0, 32.0)) + floor(time * 9.0));
    vec3 none = mix(vec3(0.07, 0.09, 0.16), vec3(0.3, 0.36, 0.48), step(0.72, snow));
    gl_FragColor = vec4(mix(none, c, line) * wake + vec3(0.02, 0.02, 0.05), 1.0);
  }`
export function buildScreens(root: T.Object3D) {
  const [at, uv, which] = [[] as number[], [] as number[], [] as number[]]
  SCREENS.forEach(([x, y, w, h, z], n) => { const [x0, x1, y0, y1] = [x - w / 2 + 0.28, x + w / 2 - 0.28, y + 0.43, y + h - 0.28]; for (const [i, j] of [[0, 0], [1, 0], [1, 1], [0, 0], [1, 1], [0, 1]]) { at.push(i ? x1 : x0, j ? y1 : y0, z + 0.05); uv.push(i, j); which.push(n) } })
  const m = still(new T.ShaderMaterial({ uniforms: { time: { value: 0 }, line: { value: 0 }, wake: { value: 0 } }, vertexShader: 'attribute float kind; varying vec2 at; varying float which; void main() { at = uv; which = kind; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', fragmentShader: SCREEN, side: T.DoubleSide }))
  root.add(new T.Mesh(new T.BufferGeometry().setAttribute('position', new T.Float32BufferAttribute(at, 3)).setAttribute('uv', new T.Float32BufferAttribute(uv, 2)).setAttribute('kind', new T.Float32BufferAttribute(which, 1)), m))
  return { tick(dt: number, line: boolean, awake: number) { m.uniforms.time.value = (m.uniforms.time.value + dt) % 1000; m.uniforms.wake.value = awake; m.uniforms.line.value = ease(m.uniforms.line.value, line ? 1 : 0, 2, dt) } }
}

// ---------- the kettle ----------
export function buildKettle(root: T.Object3D, _: Item, sound: Sound) {
  const kettle = thing((q) => {
    q.add(new T.LatheGeometry(([[0, 0], [0.55, 0], [0.62, 0.2], [0.5, 0.62], [0.28, 0.82], [0, 0.86]] as const).map(([u, v]) => new T.Vector2(u, v)), 20), RED, 40)
    q.add(new T.SphereGeometry(0.1, 9, 7).translate(0, 0.94, 0), INKY, 90)
    q.add(tube([[-0.5, 0.3, 0], [-0.78, 0.5, 0], [-0.9, 0.78, 0]], 0.09, 8), RED, 80)
    q.add(tube([[-0.34, 0.74, 0], [-0.2, 1.3, 0], [0.24, 1.3, 0], [0.4, 0.7, 0]], 0.06, 7), INKY, 80)
  })
  kettle.position.set(1.3, 3.22, 0)
  root.add(kettle)
  const puffs = Array.from({ length: 5 }, () => { const m = thing((q) => q.add(new T.SphereGeometry(0.17, 9, 7), paint('#ffffff'), 90)); m.traverse((c) => void (c.castShadow = false)); root.add(m); return m })
  let boil = 0
  return {
    /** Puts it on: it takes a moment, and whistles. */
    on: () => { if (boil) return false; boil = 0.001; sound.click(); return true },
    tick(dt: number, time: number) {
      if (boil) { const was = boil; boil += dt; if (was < 3.2 && boil >= 3.2) { sound.whistle(); say(pick(['It is ready. It says so to everybody', 'Tea. It tastes of a Tuesday, in a good way', 'You drink it at the most expensive machine there is'])) } if (boil > 6) boil = 0 }
      const hot = boil > 2 ? 1 : 0.35
      kettle.rotation.z = boil > 2 && boil < 4 ? Math.sin(time * 60) * 0.03 : 0
      puffs.forEach((p, n) => { const k = (time * (0.25 + hot * 0.4) + n * 0.2) % 1; p.visible = k < 0.85 && (hot === 1 || n < 2); p.position.set(0.4 - k * 0.5, 4.05 + k * 1.5, Math.sin(k * 5 + n) * 0.12); p.scale.setScalar((0.35 + k * 1.1) * (1 - k * 0.5)) })
    },
  }
}

// ---------- the robot ----------
/** Goes around the island, sweeps what isn't there, and stops for everybody who looks. Its floor is a circle, so that it always knows where it is. */
export function buildRobot(s: Stage, blocked: (x: number, z: number) => boolean) {
  const [root, head, brush] = [new T.Group(), new T.Group(), new T.Group()]
  root.add(thing((q) => {
    q.add(new T.CylinderGeometry(1.05, 1.2, 0.5, 22).translate(0, 0.5, 0), DEEP, 40); q.add(new T.LatheGeometry(([[1.1, 0.75], [1.12, 1.4], [0.85, 2], [0.4, 2.25], [0, 2.25]] as const).map(([u, v]) => new T.Vector2(u, v)), 22), CREAM, 40)
    q.add(new T.TorusGeometry(1.13, 0.08, 6, 26).rotateX(Math.PI / 2).translate(0, 1.4, 0), BRASS, 90)
    for (const k of [-1, 1]) q.add(new T.CylinderGeometry(0.38, 0.38, 0.24, 14).rotateZ(Math.PI / 2).translate(k * 0.95, 0.38, 0.1), INKY, 40)
    // a medal, which it has made itself
    q.add(new T.CylinderGeometry(0.2, 0.2, 0.06, 12).rotateX(Math.PI / 2 - 0.2).translate(0.42, 1.62, 1.04), BRASS, 40); box(q, 0.32, 1.76, 0.96, 0.2, 0.26, 0.05, RED)
  }))
  head.position.y = 2.25
  head.add(thing((q) => { bar(q, [0, 0, 0], [0, 0.6, 0], 0.22, STEEL); q.add(new T.SphereGeometry(0.62, 18, 12).scale(1.15, 0.72, 0.9).translate(0, 0.95, 0), CREAM, 50); bar(q, [0.3, 1.3, 0], [0.42, 1.85, -0.05], 0.05, STEEL) }))
  const face = lit((q) => { for (const k of [-1, 1]) q.add(new T.SphereGeometry(0.15, 10, 8).scale(1, 1.3, 0.5).translate(k * 0.25, 1, 0.53), ICE, 90); q.add(new T.SphereGeometry(0.1, 8, 6).translate(0.42, 1.9, -0.05), GLOW, 90) })
  head.add(face)
  brush.position.set(0, 0.12, 1.35)
  brush.add(thing((q) => { q.add(new T.CylinderGeometry(0.2, 0.75, 0.22, 16).translate(0, 0.1, 0), RED, 40); for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU; bar(q, [Math.cos(a) * 0.55, 0.06, Math.sin(a) * 0.55], [Math.cos(a) * 0.95, -0.08, Math.sin(a) * 0.95], 0.07, BRASS) } }))
  root.add(head, brush)
  root.traverse((c) => { if (c instanceof T.Mesh) c.castShadow = c.receiveShadow = true })
  face.traverse((c) => void (c.castShadow = false))
  s.root.add(root)
  const R = 13.4
  let [a, way, pace, stands, proud, spin] = [2.2, 1, 0, 0, 0, 0]
  const at = { x: 0, z: 0, r: 0 }
  return {
    at,
    /** Somebody has said something nice. */
    praise: () => { spin = 1; proud = 3 },
    tick(dt: number, time: number, awake: number) {
      const [mx, mz] = [s.me.x - root.position.x, s.me.z - root.position.z]
      const far = Math.hypot(mx, mz)
      const seen = far < 8
      const next = a + (way * 2.2) / R
      // it never argues with furniture
      if (blocked(Math.sin(next) * R, Math.cos(next) * R)) { way = -way; stands = 0.6 }
      stands = Math.max(0, stands - dt)
      proud = Math.max(0, proud - dt)
      pace = ease(pace, awake > 0.5 && !seen && !stands ? 2.6 : 0, 3, dt)
      a += (way * pace * dt) / R
      root.position.set(Math.sin(a) * R, 0.03, Math.cos(a) * R)
      const to = seen ? Math.atan2(mx, mz) : a + (way * Math.PI) / 2
      root.rotation.y += Math.atan2(Math.sin(to - root.rotation.y), Math.cos(to - root.rotation.y)) * (1 - Math.exp(-4 * dt))
      if (spin) { spin = Math.max(0, spin - dt * 0.9); root.rotation.y += dt * 9 * spin }
      // whoever looks gets to see how clean it is
      const up = seen || proud ? 0.32 : 0
      head.position.y = ease(head.position.y, 2.25 + up, 5, dt)
      head.rotation.x = ease(head.rotation.x, seen ? -0.3 : 0.28, 4, dt)
      head.rotation.z = Math.sin(time * 1.6) * 0.05 + (proud ? Math.sin(time * 9) * 0.12 : 0)
      brush.rotation.y += dt * (seen ? 1 : 7) * awake
      brush.position.x = Math.sin(time * 2.4) * 0.35 * (seen ? 0 : 1)
      face.visible = awake > 0.4 && Math.sin(time * 0.9) > -0.985
      Object.assign(at, { x: root.position.x, z: root.position.z, r: awake > 0.5 ? 5.5 : 0 })
    },
  }
}

// ---------- the shelves of finds ----------
export type Find = { id: string; name: string; ground: string; low: string; light: string; kind: number }
/** A thing from somewhere, as small as its glass wants it. */
const relic = ({ ground, low, light, kind }: Find): Draw => (q) => {
  const [a, b, c] = [ground, low, light].map(paint)
  const rock = (x: number, y: number, z: number, r: number, k: T.Color, n: number) => q.add(new T.DodecahedronGeometry(r, 0).scale(1, 0.8 + noise(n) * 0.4, 0.9).rotateY(n).translate(x, y, z), k, 20)
  if (kind === 0) { rock(0, 0.42, 0, 0.46, a, 1); rock(0.4, 0.2, 0.28, 0.2, b, 2); rock(-0.38, 0.16, 0.24, 0.16, c, 3) }
  else if (kind === 1) { for (const [n, [y, h, k]] of ([[0, 0.3, b], [0.3, 0.28, a], [0.58, 0.24, c]] as const).entries()) q.add(new T.CylinderGeometry(0.4 - n * 0.01, 0.4 - n * 0.01, h, 16).translate(0, y + h / 2 + 0.06, 0), k, 40); q.add(new T.CylinderGeometry(0.3, 0.3, 0.2, 14).translate(0, 1, 0), paint('#c98f5c'), 40) }
  else if (kind === 2) { q.add(new T.SphereGeometry(0.48, 18, 13).translate(0, 0.72, 0), a, 90); q.add(new T.TorusGeometry(0.485, 0.05, 6, 24).rotateX(1.2).translate(0, 0.72, 0), b, 90); bar(q, [0, 0, 0], [0, 0.3, 0], 0.1, BRASS); q.add(new T.CylinderGeometry(0.2, 0.32, 0.08, 14).translate(0, 0.05, 0), BRASS, 40) }
  else if (kind === 3) { for (let n = 0; n < 5; n++) { const g = n * 1.3; q.add(new T.ConeGeometry(0.16, 0.7 + noise(n) * 0.5, 5).translate(0, 0.4, 0).rotateZ((noise(n + 5) - 0.5) * 0.9).translate(Math.cos(g) * 0.22, 0.05, Math.sin(g) * 0.22), [a, c, b][n % 3], 20) } }
  else if (kind === 4) { box(q, -0.42, 0.05, -0.3, 0.84, 0.12, 0.6, paint('#c98f5c')); bar(q, [0, 0.17, 0], [0, 1.15, 0], 0.07, STEEL); q.triangles([[0.03, 1.12, 0], [0.62, 0.94, 0], [0.03, 0.72, 0]], a); q.line([0.03, 1.12, 0], [0.62, 0.94, 0], [0.03, 0.72, 0]) }
  else { q.add(new T.CylinderGeometry(0.34, 0.26, 0.4, 14).translate(0, 0.24, 0), b, 40); for (let n = 0; n < 6; n++) { const g = (n / 6) * TAU; q.add(new T.SphereGeometry(0.2, 8, 6).scale(0.55, 1.7, 0.3).translate(0, 0.32, 0).rotateZ(0.5).rotateY(g).translate(0, 0.42, 0), n % 2 ? a : c, 90) } }
}
export function buildFinds(root: T.Object3D, i: Item, finds: readonly Find[]) {
  const pile = new Pile()
  const domes = [] as T.BufferGeometry[]
  const own = finds.slice(-FINDS.across * FINDS.up)
  // the glasses are all there from the start, and wait
  for (let n = 0; n < FINDS.across * FINDS.up; n++) {
    const o = findAt(i.w, i.h, n)
    if (own[n]) pile.put(relic(own[n]), o.x, o.y + 0.22, 0.15, noise(n) - 0.5, 1.25)
    // what glass there is one sees by its edge
    pile.put((q) => { q.add(new T.TorusGeometry(0.88, 0.05, 6, 24).rotateX(Math.PI / 2), BRASS, 90); q.add(new T.SphereGeometry(0.1, 8, 6).translate(0, 2.22, 0), BRASS, 90) }, o.x, o.y + 0.26, 0.15)
    domes.push(new T.LatheGeometry(([[0.86, 0], [0.86, 1.3], [0.7, 1.8], [0.4, 2.1], [0, 2.18]] as const).map(([u, v]) => new T.Vector2(u, v)), 20).translate(o.x, o.y + 0.24, 0.15))
  }
  pile.build(root)
  const all = new Float32Array(domes.reduce((n, g) => n + g.toNonIndexed().getAttribute('position').array.length, 0))
  let k = 0
  for (const g of domes) { const a = g.toNonIndexed().getAttribute('position').array; all.set(a, k); k += a.length; g.dispose() }
  root.add(glass(new T.BufferGeometry().setAttribute('position', new T.BufferAttribute(all, 3)), '#dff6ff', 0.11))
}

// ---------- what is asked for ----------
/** A light from above on whatever a quest wants, and an arrow that comes down with it. */
export function buildBeam(s: Stage) {
  const root = new T.Group()
  const cone = new T.Mesh(new T.CylinderGeometry(0.7, 3.4, 13, 32, 1, true).translate(0, 6.5, 0), lamp('#fff0bd', 0.16))
  cone.renderOrder = 3
  const spot = new T.Mesh(new T.RingGeometry(3.05, 3.4, 48).rotateX(-Math.PI / 2).translate(0, 0.09, 0), lamp('#ffe08a'))
  const arrow = lit((q: Solid) => { q.add(new T.ConeGeometry(0.62, 1, 4).rotateX(Math.PI), paint('#ffd45c'), 20); box(q, -0.2, 0.5, -0.2, 0.4, 0.9, 0.4, paint('#ffd45c')) })
  root.add(cone, spot, arrow)
  root.visible = false
  s.root.add(root)
  return {
    tick(dt: number, time: number, at: { x: number; y: number; z: number; high: number } | null) {
      root.visible = !!at
      if (!at) return
      root.position.set(at.x, at.y, at.z)
      // whoever stands in it needs no more telling, and would see nothing else
      cone.visible = arrow.visible = Math.hypot(s.me.x - at.x, s.me.z - at.z) > 6.5
      arrow.position.y = at.high + 1 + Math.sin(time * 2.6) * 0.3
      arrow.rotation.y += dt * 1.4
      spot.scale.setScalar(1 + Math.sin(time * 2.6) * 0.05)
    },
  }
}
