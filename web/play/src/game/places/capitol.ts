/**
 * Inside a capitol. Below is a round room of old stone with the glass of the rotunda's floor in its ceiling, so that one sees up into the
 * dome: the blue gate that all closets of the region lead to, Tilda's machine that goes to the other capitols, the counter above the
 * counter, and a model of what stands upstairs. Up the stairs is the hall, with the front door. Where things are is in
 * rules/places/capitol.ts, and what the hall looks like in scene/earth/statehouse.ts.
 */
import * as T from 'three'
import { setHud } from '@/state/game'
import { call } from '@/state/live'
import type { Post } from '@/rules/base/answers'
import { rect, turned } from '@/rules/home/house'
import type { Point } from '@/rules/home/plan'
import { sunHour } from '@/rules/base/hours'
import { dice } from '@/rules/base/rough'
import { at, CHAMBER, cityOf, clearTo, CLOSETS, COLUMNS, COMES, COUNTER, FLIGHT, floorsAt, FRONT, GATE, HALL, kept, kindOf, MODEL, OFFICES, ROOM, STAIRS, STATUES, SWITCH } from '@/rules/places/capitol'
import { flagOf, USA } from '@/rules/earth/stateflags'
import type { Piece } from '@/rules/earth/stateflags'
import { drawHall } from '@/scene/earth/statehouse'
import { seats } from '@/state/seats'
import { leverOf, leverTo, standsAt } from '@/state/lever'
import { knows, open, stepOf } from '@/rules/story/story'
import { PLAIN } from '@/rules/people/looks'
import { made } from '@/engine/paint/finishes'
import type { Corner, Solid } from '@/engine/paint/solid'
import { drawCapitol } from '@/scene/earth/capitols'
import { meshOf, pen } from '@/engine/paint/solid'
import { buildPerson } from '@/scene/people/person'
import { still } from '@/scene/earth/land'
import { bar, ring, thing } from '@/scene/space/surface'
import { buildSheet } from '@/scene/things/door'
import { closed, did, speak, story } from '@/state/story'
import { BLUE } from '@/rules/things/fluids'
import { byFront, clerkOf, standAt, toCapitol } from './bureaus'
import { board, lit, type Maker } from './towns'
import { box, paint, say } from '@/scene/kit/kit'

const CLERK = 'The clerk, one up'
const MOP = 'Somebody with a mop'
const [STONE, DARK, PALE, FLOOR, JOINT, WOOD, IRON, INK, BRASS, CREAM] = ['#b3a48d', '#8d8070', '#d8ccb4', '#a3947f', '#8f816d', '#8a5a3c', '#4a4f5c', '#2c2733', '#e0ad3c', '#fff3d6'].map((c, i) => (i < 2 ? made('ashlar', c, { size: 2 }) : i === 5 ? made('wood', c, { wear: 1 }) : paint(c)))
/** What the flags, the floor and the counter are in. Every region has one of these. */
const COLORS = ['#2f6f8f', '#9c3f3a', '#3f7a52', '#6a4f8f', '#b0672b', '#35617d', '#7d3f63', '#4c7a78']
const SIDES = 32
/** Somewhere on a ring: how far along it, how far out, how high. */
const on = (k: number, far: number, y: number): Corner => { const [x, z] = at((k / SIDES) * 360, far); return [x, y, z] }
const quad = (q: Solid, a: Corner, b: Corner, c: Corner, d: Corner, color: T.Color) => q.triangles([a, b, c, a, c, d], color)
/** Which of the 32 pieces of the wall are open, for the stairs. */
const gap = (k: number) => Math.abs(((k + 0.5) / SIDES) * 360 - STAIRS.way) < 8

const room = (color: T.Color) => (q: Solid) => {
  const { wall, high, glass, top, spring, columns } = ROOM
  // the floor: rings of slabs, and a star in the color of the place where the light falls
  const rings = [0, 9, 10, 17, 24, 25.2, 33, wall]
  for (let i = 1; i < rings.length; i++) for (let k = 0; k < SIDES; k++) {
    const c = i === 2 || i === 5 ? color : (k >> 1) % 2 === i % 2 ? FLOOR : JOINT
    quad(q, on(k, rings[i - 1], 0), on(k + 1, rings[i - 1], 0), on(k + 1, rings[i], 0), on(k, rings[i], 0), i === 1 ? PALE : c)
  }
  for (const r of rings.slice(1, -1)) q.line(...Array.from({ length: SIDES + 1 }, (_, k): Corner => on(k, r, 0.02)))
  for (let k = 0; k < SIDES; k += 2) q.line(on(k, 10, 0.02), on(k, wall, 0.02))
  for (let i = 0; i < 16; i++) {
    const [p, a, b] = [on(i * 2, i % 2 ? 5.4 : 8.6, 0.03), on(i * 2 - 1, 2.6, 0.03), on(i * 2 + 1, 2.6, 0.03)]
    q.triangles([[0, 0.03, 0], a, p], i % 2 ? BRASS : color)
    q.triangles([[0, 0.03, 0], p, b], (i % 2 ? BRASS : color).clone().multiplyScalar(0.8))
  }
  // the wall, with a plinth, and a rib up to each column
  for (let k = 0; k < SIDES; k++) {
    if (gap(k)) { quad(q, on(k, wall, 9), on(k + 1, wall, 9), on(k + 1, wall, high), on(k, wall, high), STONE); continue }
    quad(q, on(k, wall, 0), on(k + 1, wall, 0), on(k + 1, wall, 3), on(k, wall, 3), DARK)
    quad(q, on(k, wall, 3), on(k + 1, wall, 3), on(k + 1, wall, high), on(k, wall, high), STONE)
    q.line(on(k, wall, 3), on(k + 1, wall, 3))
    q.line(on(k, wall, 0), on(k + 1, wall, 0))
  }
  for (const [x, z] of COLUMNS) {
    q.add(new T.CylinderGeometry(ROOM.thick + 0.8, ROOM.thick + 0.8, 0.8, 16).translate(x, 0.4, z), DARK, 40)
    q.add(new T.CylinderGeometry(ROOM.thick * 0.92, ROOM.thick, 11, 16).translate(x, 6.3, z), PALE, 40)
    q.add(new T.CylinderGeometry(ROOM.thick + 0.9, ROOM.thick * 0.92, 1.8, 16).translate(x, 12.7, z), DARK, 40)
    q.add(new T.CylinderGeometry(ROOM.thick + 1, ROOM.thick + 1, 0.7, 16).translate(x, 13.95, z), PALE, 40)
  }
  // pilasters, where the ribs come down
  for (let i = 0; i < 8; i++) { const way = 22.5 + i * 45; q.prism(rect(-1.5, -0.9, 3, 1.8).map((p) => turned(...at(way, wall - 0.6), way, p)), 0, high, PALE) }
  // the ribs under the ceiling, and the iron around the glass
  for (let i = 0; i < 8; i++) {
    const k = ((22.5 + i * 45) / 360) * SIDES
    bar(q, on(k, wall - 0.6, high - 0.2), on(k, columns, spring - 1.5), 1.1, PALE)
    bar(q, on(k, columns, spring - 1.5), on(k, glass, top - 0.4), 0.9, PALE)
  }
  for (let k = 0; k < SIDES; k++) bar(q, on(k, glass, top), on(k + 1, glass, top), 0.8, IRON)
}
/** It has its own mesh, as it must not keep the light out. */
const ceiling = (q: Solid) => {
  const { wall, high, glass, top, spring, columns } = ROOM
  for (let k = 0; k < SIDES; k++) {
    const c = (k >> 2) % 2 ? STONE : DARK
    quad(q, on(k, wall, high), on(k + 1, wall, high), on(k + 1, columns, spring), on(k, columns, spring), c)
    quad(q, on(k, columns, spring), on(k + 1, columns, spring), on(k + 1, glass, top), on(k, glass, top), c)
  }
  for (const [r, y] of [[wall, high], [columns, spring]] as const) q.line(...Array.from({ length: SIDES + 1 }, (_, k): Corner => on(k, r, y - 0.02)))
}
/** What one wears who has stood in bronze for a hundred years. */
const BRONZE = '#8a6a3e'
const pickOne = <V>(all: readonly V[]) => all[Math.floor(Math.random() * all.length)]
/** What comes through the door of the chamber. */
const CHAMBERS = ['They vote on whether to vote. It is close', 'Somebody yields the floor. Somebody else says that it is their floor', 'A long silence. Then a cough, and eleven people second it', 'They are on page four. Of the table of contents']
/** What they stand there for. */
const FAMOUS = [['THE FOUNDER', 'He found it. It had been there all along, and so had the people'], ['THE SURVEYOR', 'She drew the border with a ruler. There was a river, and the river did not agree'], ['THE FIRST CLERK', 'Nobody knows when this one was put up. The mustache has been polished'], ['THE UNKNOWN VOTER', 'Turned out every time. Never once said for whom']] as const

export const capitol = (region: string): Maker => function* (s, { sound, back, home, out, watched, eyes }) {
  // nobody here looks or talks like they are from elsewhere, before one knows better
  s.talk.ours = true
  const kind = kindOf(region)
  const roll = dice([...region].reduce((a, c) => a * 31 + c.charCodeAt(0), 7))
  const color = paint(COLORS[Math.floor(roll() * COLORS.length)])
  const deep = color.clone().multiplyScalar(0.72)
  let post: Post | null = null
  const step = () => { const q = open(story()).find((o) => o.id === 'capital'); return q ? stepOf(story(), q).i : -1 }
  const metal = still(new T.MeshLambertMaterial({ color: BRONZE }))
  const calm = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches

  s.put(thing(room(color)), 0, 0)
  const roof = thing(ceiling)
  s.root.add(roof)
  yield
  s.decks.push(floorsAt)
  /** Whether one is in the hall or on the way there, rather than down here. */
  const upstairs = () => (eyes().y ?? 0) > HALL.y
  // the floor of the hall is the ceiling down here. Up there it is higher under the dome than in the wings
  s.turns.push(() => s.roof(HALL.y + (Math.hypot(s.me.x, s.me.z) < HALL.wall - 2 ? 29 : HALL.high)))
  s.pushes.push((x, z, y, wide) => kept(x, z, y, wide))
  s.own.clear = clearTo
  s.own.begin = !watched && byFront() ? { x: FRONT.comes[0], y: HALL.y, z: FRONT.comes[1], yaw: 0 } : { x: COMES[0], y: 0, z: COMES[1], yaw: 0 }
  s.own.keep = 'Not in here. They would want a form for it'
  s.own.quiet = 'Not down here. Sound carries, and upstairs they vote'

  // ---------- the glass, and who walks over it ----------
  const { glass } = ROOM
  const pane = new T.Mesh(new T.CircleGeometry(glass, SIDES).rotateX(Math.PI / 2), still(new T.MeshBasicMaterial({ color: '#cfeaf2', transparent: true, opacity: 0.16, depthWrite: false })))
  pane.position.y = HALL.y - 0.1
  s.root.add(pane, thing((q) => {
    for (let i = -3; i <= 3; i++) { const l = Math.sqrt(glass ** 2 - (i * 2.3) ** 2); bar(q, [i * 2.3, HALL.y - 0.3, -l], [i * 2.3, HALL.y - 0.3, l], 0.22, IRON); bar(q, [-l, HALL.y - 0.3, i * 2.3], [l, HALL.y - 0.3, i * 2.3], 0.22, IRON) }
  }))
  // ---------- light: two rows of lamps, and the day from upstairs ----------
  s.lamp(0, 15.5, 0, '#fff0cf', 52, 1.15)
  s.lamp(0, 10.5, -33, '#ffd79a', 34, 0.8)
  s.lamp(0, 10.5, 33, '#9fd0ff', 30, 0.6)
  s.lamp(STAIRS.at[0] + 8, 14, STAIRS.at[1], '#eaf6ff', 34, 1)
  s.root.add(lit((q) => {
    for (const [x, z] of COLUMNS) { const [a, b] = [x * 0.875, z * 0.875]; q.add(new T.SphereGeometry(0.62, 12, 8).translate(a, 9.2, b), paint('#ffe9b8'), 60) }
  }))
  s.put(thing((q) => { for (const [x, z] of COLUMNS) bar(q, [x * 0.92, 8.4, z * 0.92], [x * 0.875, 8.5, z * 0.875], 0.28, BRASS) }), 0, 0)

  // ---------- the gate ----------
  const [gx, gz] = GATE.at
  s.put(thing((q) => {
    const blue = paint('#33507f')
    for (const k of [-1, 1]) { q.prism(rect(k * 3.4 - 0.5, -0.65, 1, 1.3), 0, 8.5, blue); for (const y of [2, 5, 7.6]) q.prism(rect(k * 3.4 - 0.25, -0.75, 0.5, 0.12), y - 0.25, y + 0.25, paint('#7fd0ff')) }
    q.prism(rect(-3.9, -0.65, 7.8, 1.3), 8.5, 9.5, blue); q.prism(rect(-3.9, -0.9, 7.8, 1.8), 0, 0.3, blue)
    bar(q, [3.9, 1, 0], [8, 0.3, 0.6], 0.34, INK); bar(q, [-3.9, 1, 0], [-8, 0.3, 0.6], 0.34, INK)
  }), gx, gz)
  s.wall(gx - 3.4, gz, 1, 1.3, 9); s.wall(gx + 3.4, gz, 1, 1.3, 9)
  const sheet = buildSheet(5.8, 8.2, BLUE.color)
  sheet.root.position.set(gx, 0.3, gz)
  s.root.add(sheet.root)
  const leaves = (text: string, high: number, [x, z]: Point, y: number, way: number, ink = '#3a4152', under: string | null = '#fff6e2') => { const b = board(text, high, ink, under); b.position.set(x, y, z); b.rotation.y = (-way * Math.PI) / 180 ; s.root.add(b); return b }
  leaves('DEPARTURES', 0.9, [gx, gz - 0.72], 9, 180, '#7fd0ff', null)
  const depart = () => { if (!post) return say('The door only hums. Try it again in a minute'); standAt(post); document.exitPointerLock?.(); setHud({ over: 'departures' }) }
  s.act(gx, gz - 1, 7, 'E: see where the blue door goes', depart)
  let ready = false
  s.turns.push((dt) => {
    const [along, away] = [s.me.x - gx, Math.abs(s.me.z - gz)]
    sheet.feels(-along, Math.hypot(along, away))
    sheet.tick(dt)
    if (Math.hypot(along, away) > 5) ready = true
    else if (ready && !upstairs() && Math.abs(along) < 2.7 && away < 1.9) { ready = false; depart() }
  })

  // ---------- the way up, and out ----------
  leaves('UPSTAIRS. MIND THE VOTERS', 0.8, [STAIRS.at[0] - 2, STAIRS.at[1]], 10, 90, '#fff6e2', '#3a4152')
  const leaveBy = () => {
    sound.door()
    if (!post || !out) return back ? back({ kind: 'hatch' }) : home({ kind: 'hatch' })
    // at the bottom of the front steps, with the whole of it before one
    const [x, z] = turned(post.at.x, post.at.z, post.turn!, [0, 21])
    out({ ...post.at, x, z }, (-post.turn! * Math.PI) / 180, post.capital!.city, { kind: 'hatch' })
  }
  s.act(...FRONT.at, 8, 'E: leave by the front door', leaveBy, HALL.y)

  // ---------- Tilda's machine ----------
  const SW = SWITCH
  const turn = (-SW.way * Math.PI) / 180
  /** A spot of the machine, by its own measures: to the right, and out to whoever looks at it. */
  const by = (u: number, v: number): Point => turned(...SW.at, SW.way, [u, v])
  s.put(thing((q) => {
    const [iron, rust, copper, tank] = ['#3d4250', '#8b4a33', '#c9773f', '#2b5ea8'].map(paint)
    // eight thick beams, bolted together by somebody who had a few bolts more than they needed
    const ring8 = (r: number): Point[] => Array.from({ length: 8 }, (_, i): Point => { const a = ((i + 0.5) / 8) * Math.PI * 2; return [Math.cos(a) * r, 5.9 + Math.sin(a) * r] })
    const [a, b] = [ring8(5), ring8(6.5)]
    for (let i = 0; i < 8; i++) {
      const j = (i + 1) % 8
      const c = i % 3 ? iron : rust
      for (const z of [-1, 1]) quad(q, [...a[i], z], [...a[j], z], [...b[j], z], [...b[i], z], c)
      quad(q, [...b[i], -1], [...b[j], -1], [...b[j], 1], [...b[i], 1], c); quad(q, [...a[i], -1], [...a[j], -1], [...a[j], 1], [...a[i], 1], c)
      for (const z of [-1.01, 1.01]) { q.line([...a[i], z], [...a[j], z]); q.line([...b[i], z], [...b[j], z]); q.line([...a[i], z], [...b[i], z]) }
      for (const k of [0.25, 0.5, 0.75]) q.add(new T.SphereGeometry(0.2, 8, 6).translate((a[i][0] + b[i][0]) / 2 * (1 - k) + (a[j][0] + b[j][0]) / 2 * k, (a[i][1] + b[i][1]) / 2 * (1 - k) + (a[j][1] + b[j][1]) / 2 * k, 1.05), BRASS, 50)
    }
    for (const k of [-1, 1]) { box(q, k * 4.4 - 1.5, 0, -1.6, 3, 1.2, 3.2, rust); bar(q, [k * 5.6, 1, -0.6], [k * 6.6, 6.5, -1.6], 0.5, iron) }
    // the jar on top: blue that was glass once, with a pipe to either side
    q.add(new T.CylinderGeometry(1.5, 1.7, 0.6, 14).translate(0, 12.5, 0), copper, 40)
    q.add(new T.CylinderGeometry(1.5, 1.5, 0.4, 14).translate(0, 15.3, 0), copper, 40)
    for (const k of [-1, 1]) { bar(q, [k * 1.4, 12.6, 0.3], [k * 5, 11.9, 0.3], 0.44, copper); bar(q, [k * 5, 11.9, 0.3], [k * 6.9, 9, 0.3], 0.44, copper); bar(q, [k * 6.9, 9, 0.3], [k * 6.9, 1, 0.3], 0.44, copper) }
    bar(q, [6.9, 1, 0.3], [9, 0.5, 2.4], 0.44, copper)
    // what it is not supposed to lean on
    box(q, -8.6, 0, -0.9, 1.5, 5.4, 1.5, tank); for (const y of [1.2, 2.6, 4]) box(q, -8.7, y, -1, 1.7, 0.24, 1.7, INK)
  }), ...SW.at, turn)
  const jar = lit((q) => q.add(new T.CylinderGeometry(1.25, 1.25, 2.3, 14).translate(0, 13.95, 0), paint(BLUE.color), 60))
  jar.position.set(SW.at[0], 0, SW.at[1])
  s.root.add(jar)
  const fold = buildSheet(8.6, 9, BLUE.color)
  fold.root.position.set(SW.at[0], 1.4, SW.at[1])
  fold.root.rotation.y = turn
  fold.open(false)
  s.root.add(fold.root)
  for (const k of [-5.6, 5.6]) { const [x, z] = by(k, 0); s.wall(x, z, 2.4, 3, 12, SW.way) }
  // the lever, in a frame with a tooth for every capital there was when it was made
  const [lx, lz] = SW.lever
  const face = (-238 * Math.PI) / 180
  s.put(thing((q) => {
    box(q, -1.1, 0, -1.6, 2.2, 2.4, 3.2, IRON); box(q, -1.3, 2.4, -1.8, 2.6, 0.3, 3.6, BRASS)
    for (const k of [-0.8, 0.8]) { const arc = Array.from({ length: 11 }, (_, i): Corner => { const a = -0.95 + (i / 10) * 1.9; return [k, 2.4 + Math.cos(a) * 3, Math.sin(a) * 3] }); arc.slice(1).forEach((c, i) => { bar(q, arc[i], c, 0.26, BRASS); bar(q, c, [k, c[1] + 0.22, c[2] * 1.08], 0.16, INK) }) }
  }), lx, lz, face)
  s.wall(lx, lz, 2.6, 3.6, 5, 238)
  const arm = s.put(thing((q) => { bar(q, [0, 0, 0], [0, 5.2, 0], 0.42, IRON); q.add(new T.CylinderGeometry(0.34, 0.34, 1.9, 12).rotateZ(Math.PI / 2).translate(0, 5.3, 0), paint('#c8102e'), 50); q.add(new T.SphereGeometry(0.5, 12, 8), BRASS, 60) }), lx, lz, face, 0, 2.4)
  arm.rotation.order = 'YXZ'
  const tape = (text: string, high: number, [x, z]: Point, y: number, way: number, lean = 0) => { const o = board(text, high, '#2c2733', '#f3e2a9', true); o.position.set(x, y, z); o.rotation.set(0, (-way * Math.PI) / 180, lean, 'YXZ'); s.root.add(o) }
  tape('pull. no, HARDER', 0.5, turned(lx, lz, 238, [0, 1.66]), 1.5, 238, 0.06)
  tape('NOT a coat rack', 0.46, by(-5.6, 1.14), 6.2, SW.way, -0.08)
  tape('this way in', 0.46, by(5.5, 1.14), 7.4, SW.way, 0.05)
  let sign: T.Object3D | null = null
  const tells = (text: string, ink: string) => {
    if (sign) { s.root.remove(sign); sign.traverse((o) => { if (o instanceof T.Mesh) { o.geometry.dispose(); (o.material as T.MeshBasicMaterial).map?.dispose(); (o.material as T.Material).dispose() } }) }
    sign = leaves(text, 1, by(0, 1.3), 11.4, SW.way, ink, '#1b1530')
  }
  tells('PULL THE LEVER', '#ffd84a')
  let set: string | null = null
  let [swing, notch, armed] = [-0.75, 0, false]
  s.turns.push((dt, t) => {
    // one that was laid out ahead of time and never used must not take the lever along when it goes
    if (!watched && leverOf() !== region) standsAt(region)
    const to = leverTo()
    if ((to?.region ?? null) !== set) { set = to?.region ?? null; swing = -0.75; notch = 0; armed = false; fold.open(false); tells(set ? '. . .' : 'PULL THE LEVER', '#ffd84a') }
    if (set && swing < 0.75) {
      // it gives way in three jerks, and never before one leans on it
      swing = Math.min(0.75, swing + dt * (0.35 + 1.5 * Math.max(0, Math.sin(t * 9))))
      const n = Math.floor(((swing + 0.75) / 1.5) * 3)
      if (n > notch) { notch = n; sound.clang(0.3 + n * 0.25) }
      if (swing >= 0.75) { tells(cityOf(to!.region, to!.city).normalize('NFD').replace(/\p{M}/gu, '').toUpperCase(), '#7fd0ff'); fold.open(true); sound.pass('out', 'goo') }
    }
    arm.rotation.x = set ? swing : -0.75
    jar.position.y = set && !calm ? Math.sin(t * 31) * 0.05 : 0
    const [u, v] = turned(0, 0, -SW.way, [s.me.x - SW.at[0], s.me.z - SW.at[1]])
    fold.feels(u, Math.hypot(u, v))
    fold.tick(dt)
    if (Math.hypot(u, v) > 5) armed = true
    else if (set && swing >= 0.75 && armed && !upstairs() && Math.abs(u) < 3.6 && Math.abs(v) < 2) { armed = false; toCapitol(to!.region, `The capitol, ${cityOf(to!.region, to!.city)}`) }
  })
  s.act(...turned(lx, lz, 238, [0, 2.6]), 6, () => (leverTo() ? 'E: pull the lever somewhere else' : 'E: pull the lever'), () => { sound.tock(0.6); document.exitPointerLock?.(); setHud({ over: 'lever' }) }, 0)
  s.act(...by(-7.6, 2), 5, 'E: read the label on the tank', () => say(story().kit.includes('portalgun') ? 'PROTOTYPE 3. GOES WHERE THE LEVER SAYS. DO NOT SIGN FOR IT. You know that handwriting. It is on every jar in your lab' : 'PROTOTYPE 3. GOES WHERE THE LEVER SAYS. DO NOT SIGN FOR IT. Somebody writes like they are late for something'), 0)
  // ---------- closets, and every one of them leads here ----------
  for (const { way, plate, say: said } of CLOSETS) {
    const [x, z] = at(way, ROOM.wall - 0.5)
    s.put(thing((q) => {
      q.prism(rect(-2.6, -0.3, 5.2, 0.6), 0, 8.4, PALE)
      q.prism(rect(-2, 0.3, 4, 0.16), 0.1, 7.6, WOOD)
      for (const [a, b] of [[-1.55, 0.2], [0.2, 1.35]]) for (const y of [0.9, 4.3]) q.prism(rect(a, 0.46, 1.35, 0.06), y, y + 2.5, WOOD.clone().multiplyScalar(0.85), undefined, b > 0)
      q.add(new T.SphereGeometry(0.19, 10, 8).translate(1.6, 3.8, 0.66), BRASS, 60)
    }), x, z, (-way * Math.PI) / 180)
    leaves(plate, 0.56, at(way, ROOM.wall - 1.1), 6.1, way, '#2c2733', '#e9d9a8')
    s.act(...at(way, ROOM.wall - 3), 6, 'E: look into the closet', () => { sound.door(); say(said) })
  }

  // ---------- the counter ----------
  const { z: Z, half } = COUNTER
  s.put(thing((q) => {
    q.prism(rect(-half, -1.1, half * 2, 2.2), 0, 3.4, color, deep)
    q.prism(rect(-half - 0.4, -1.4, half * 2 + 0.8, 2.8), 3.4, 3.8, WOOD)
    for (let i = 0; i < 8; i++) q.prism(rect(-half + 0.6 + i * 2.9, 1.1, 2.3, 0.1), 0.6, 2.9, PALE)
    // a bell, a stamp, and a small flag
    q.add(new T.SphereGeometry(0.42, 14, 8, 0, 6.3, 0, 1.57).translate(-4, 3.85, 0.4), BRASS, 50)
    box(q, 4, 3.8, 0.1, 0.9, 0.16, 0.9, INK); q.add(new T.CylinderGeometry(0.14, 0.24, 0.8, 8).translate(4.45, 4.35, 0.55), WOOD, 40)
    bar(q, [7.5, 3.8, 0], [7.5, 6.4, 0], 0.1, BRASS); q.triangles([[7.5, 6.4, 0], [9.3, 5.9, 0.1], [7.5, 5.4, 0]], color)
    // the shelves behind, with a hole for every town
    q.prism(rect(-half, -8.9, half * 2, 1), 0, 11, WOOD)
    for (let r = 0; r < 7; r++) for (let i = 0; i < 18; i++) {
      const [u, y] = [-half + 0.6 + i * 1.27, 1.1 + r * 1.3]
      if (y > 3 && y < 9 && i > 5 && i < 12) continue
      q.prism(rect(u, -7.9, 1.05, 0.04), y, y + 1.05, INK)
      if (roll() < 0.55) q.prism(rect(u + 0.15, -7.86, 0.7, 0.05), y + 0.08, y + 0.3 + roll() * 0.5, [CREAM, paint('#a9c7d8'), paint('#e3b7a0')][Math.floor(roll() * 3)])
    }
  }), 0, Z)
  s.wall(0, Z, half * 2 + 0.8, 2.8, 4.2)
  s.wall(0, Z - 8.4, half * 2, 1, 11)
  for (const k of [-1, 1]) s.wall(k * (half + 4), Z - 3, 7.5, 0.5, 4.2)
  s.put(thing((q) => { for (const k of [-1, 1]) { bar(q, [k * (half + 0.4), 2.6, 0], [k * (half + 7), 2.6, -3.4], 0.34, color); q.add(new T.CylinderGeometry(0.16, 0.5, 3, 10).translate(k * (half + 7), 1.5, -3.4), BRASS, 40) } }), 0, Z)
  const clerk = clerkOf(!knows(story()), true)
  clerk.root.position.set(COUNTER.clerk[0], 0, COUNTER.clerk[1])
  clerk.root.rotation.y = Math.PI
  s.root.add(clerk.root)
  let talking = 0
  s.turns.push((dt) => {
    talking = Math.max(0, talking - dt)
    const to = s.me.z > Z ? Math.max(-0.8, Math.min(0.8, Math.atan2(s.me.x - COUNTER.clerk[0], s.me.z - COUNTER.clerk[1]))) : 0
    clerk.root.rotation.y += (Math.PI + to - clerk.root.rotation.y) * (1 - Math.exp(-4 * dt))
    clerk.tick(dt, 0, talking > 0)
  })
  leaves('PLEASE TAKE A NUMBER', 0.62, [-8.2, Z + 1.24], 1.75, 0, '#3a4152', '#fff6e2')
  let asked = 0
  const CHAT = [
    ['The thing with the lever? It came without a form. We have asked it to sign for itself, and it hummed.'],
    ['You are thinking of my cousin, downstairs in your town. We have one mustache in the family, and it gets around.'],
    [`What is one level up from a ${kind}? I may not say. I may point. I would have to fill in something first.`],
    ['The dome? It is mostly for the echo. If you stand under the glass, you can see who needs new soles.'],
    ['All forms from the towns come in here. We stamp them, and send them on. Nobody has ever sent one back, so we must be doing it right.'],
  ]
  const KNOWN = [['You have been to the Layover. It is written all over you, in a language that I now no longer have to pretend not to read.'], ['My cousin says that you are trouble. It was on the good form, the yellow one.']]
  s.act(0, Z + 3.4, 8, () => (step() === 1 ? 'E: ask about the signs on the blue glass' : closed() ? 'E: ask something' : 'E: ask something, or see what they have on the back of the counter'), () => {
    talking = 6
    sound.mumble(false)
    const lines = post?.capital?.lines ?? []
    if (step() === 1) return speak(CLERK, [
      `Welcome to the ${kind} level, fellow person. You came by closet. Very good. Most people take the stairs, and then there is a tour.`, ...lines.slice(0, 2),
      'Signs, on blue glass? We had a form about that. We sent it up. It came back as a larger form.',
      `Every closet of the ${kind} leads here, and from here back to every closet you have been in. Back is free. We are not monsters. I mean: we are not monsters.`,
    ], () => did('capital:ask'))
    const all = [...lines.map((l) => [l]), ...(knows(story()) ? KNOWN : []), ...CHAT]
    speak(CLERK, all[asked++ % all.length])
  })
  yield

  // ---------- the model of what stands upstairs ----------
  const [mx, mz] = MODEL.at
  s.put(thing((q) => {
    q.prism(rect(-4.6, -7, 9.2, 14), 2.6, 3, WOOD); q.prism(rect(-4.4, -6.8, 8.8, 13.6), 3, 3.15, paint('#8fae78'))
    for (const [x, z] of [[-4, -6.4], [4, -6.4], [-4, 6.4], [4, 6.4]]) q.prism(rect(x - 0.3, z - 0.3, 0.6, 0.6), 0, 2.6, WOOD)
  }), mx, mz)
  s.wall(mx, mz, 9.2, 14, 7)
  let parts: T.Object3D[] = []
  const model = (b: NonNullable<NonNullable<Post['capital']>['building']>) => {
    const faces = still(new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide }))
    const g = new T.Group().add(...(parts = meshOf(drawCapitol(b).mesh, faces, pen(0.6), false)))
    const k = Math.min(12 / b.wide, 7.4 / b.deep)
    g.scale.setScalar(k)
    // its front to whoever stands before the table
    g.rotation.y = Math.PI / 2
    g.position.set(mx, 3.15, mz)
    s.root.add(g)
    leaves(`1 : ${Math.round(1 / k)}. THE ORIGINAL IS UPSTAIRS`, 0.6, [mx + 4.68, mz], 2, 270, '#3a4152', '#fff6e2')
  }
  s.act(mx + 6.4, mz, 7, 'E: look at the model', () => { sound.tock(0.3); say('Every window is there. In one of them in the basement is a light, and somebody very small looks at a model') })

  // ---------- on the wall: whoever stood at the counter before, and why there is a gate ----------
  const portrait = (way: number, year: string, tone: string) => {
    const [x, z] = at(way, ROOM.wall - 0.5)
    s.put(thing((q) => {
      q.prism(rect(-1.6, 0, 3.2, 0.3), 4, 8, BRASS); q.prism(rect(-1.3, 0.3, 2.6, 0.04), 4.3, 7.7, paint(tone))
      const flat = (p: Point[], y: number, c: T.Color) => q.triangles(p.slice(2).flatMap((_, i): Corner[] => [p[0], p[i + 1], p[i + 2]].map(([u, v]): Corner => [u, v, y])), c)
      flat([[-1, 4.3], [1, 4.3], [0.75, 5.3], [-0.75, 5.3]], 0.37, paint('#33507f'))
      flat(ring(16, 0.72).map(([a, b]): Point => [a, 6.1 + b * 1.1]), 0.39, paint('#e3b08c'))
      for (const k of [-1, 1]) { flat(ring(10, 0.25).map(([a, b]): Point => [k * 0.3 + a, 6.3 + b]), 0.42, INK); flat([[0, 5.95], [k * 0.55, 5.75], [k * 0.3, 5.62]], 0.43, paint('#5a3a26')) }
    }), x, z, (-way * Math.PI) / 180)
    leaves(year, 0.5, at(way, ROOM.wall - 0.85), 3.5, way, '#2c2733', '#e9d9a8')
  }
  portrait(41, '1951 – 1974', '#8fa08c'); portrait(52, '1974 – 1999', '#9c8f7c'); portrait(63, '1999 –', '#7f93a3')
  s.act(...at(52, ROOM.wall - 3), 7, 'E: look at the clerks', () => say('Three clerks since 1951, each with the same mustache. In the last frame it is a little crooked, as if it had only just been handed over'))
  leaves('PERMIT No. 9', 0.7, at(292.5, ROOM.wall - 1.75), 6, 292.5, '#4a3b2c', '#f2e6c6')
  s.act(...at(292.5, ROOM.wall - 4), 6, 'E: read the permit', () => say('WALKED. ASKED. STILL THERE. Below that L. F., and a small wheel, drawn with one line. It has been renewed every year, and by the same hand'))

  // ---------- somebody who has to clean all this ----------
  const person = buildPerson('#fff6e2', { ...PLAIN, hair: '#c9c4bb', cut: 'bun', top: 'shirt', topColor: '#6f8f86', bottomColor: '#4a5a74', shoes: '#231c30', build: 'usual', tall: 5.5 }, 'neutral')
  const [px, pz] = at(150, 29)
  person.root.position.set(px, 0, pz)
  person.root.rotation.y = 0.8
  s.root.add(person.root)
  const mop = s.put(thing((q) => { bar(q, [0, 0.4, 0], [0, 5, 0], 0.16, WOOD); q.add(new T.ConeGeometry(0.55, 0.8, 9).translate(0, 0.4, 0), CREAM, 40) }), px + 0.8, pz - 1.6)
  s.put(thing((q) => { q.add(new T.CylinderGeometry(0.85, 0.65, 1.3, 14).translate(0, 0.65, 0), paint('#d9a13a'), 40) }), px + 3, pz + 1, 0, 1)
  s.things.push({ o: mop, kind: 'fixture', x: px, z: pz, r: 1.2 })
  let told = 0
  let busy = 0
  s.turns.push((dt, t) => {
    busy = Math.max(0, busy - dt)
    const sway = busy || calm ? 0 : Math.sin(t * 2.4)
    mop.position.x = px + 0.8 + sway * 0.9
    mop.rotation.z = -sway * 0.14
    const to = Math.hypot(s.me.x - px, s.me.z - pz) < 12 ? Math.atan2(-(s.me.x - px), -(s.me.z - pz)) : 0.8 + sway * 0.12
    person.root.rotation.y += Math.atan2(Math.sin(to - person.root.rotation.y), Math.cos(to - person.root.rotation.y)) * (1 - Math.exp(-4 * dt))
    person.stride(dt, 0, busy > 0)
  })
  const MOPS = ['Five closets, and I have the key to four', 'They come out of that one all day, and every one of them says that they were only looking for a broom', 'The floor up there is the ceiling down here. I do both sides', 'You want to know who is in charge? Look who has the keys']
  s.act(px, pz, 6.5, 'E: talk to whoever has the mop', () => { busy = 3; sound.mumble(false); say(`${MOP}: “${MOPS[told++ % MOPS.length]}”`) })

  // ---------- the hall, with whoever walks about in it ----------
  let built = false
  const upstairsOnce = (building: Parameters<typeof drawHall>[0]['building'], name: string, city: string, lon: number) => {
    if (built) return
    built = true
    // what comes in from outside is what there is out there right now
    const hour = sunHour(Date.now(), lon)
    const dark = hour < 6.5 || hour > 17.6
    const plain = (t: string) => t.normalize('NFD').replace(/\p{M}/gu, '').replace(/^the /i, '').replaceAll("'", '’')
    const own: Piece[] = flagOf(region) ?? [{ c: `#${color.getHexString()}`, p: [[0, 0], [1.5, 0], [1.5, 1], [0, 1]] }, { c: '#fff6e2', p: [[0, 0.42], [1.5, 0.42], [1.5, 0.58], [0, 0.58]] }]
    const hall = drawHall({ building, color, ...(kind === 'district' ? { name: plain(cityOf(region, city)), city: plain(name) } : { name: plain(name), city: plain(city) }), flag: own, large: kind === 'district' ? USA : own, night: dark, second: region.startsWith('US-') ? USA : own })
    const o = thing(hall.house)
    o.traverse((c) => { if (c instanceof T.Mesh) c.castShadow = c.receiveShadow = false })
    s.root.add(o, lit(hall.shine))
    s.lamp(0, HALL.y + 27, 0, '#fff3da', 90, 1.5)
    s.lamp(0, HALL.y + 11, 52, '#e8f4ff', 50, 1)
    s.lamp(58, HALL.y + 12, 0, '#ffe2b0', 56, 1)
    s.lamp(-46, HALL.y + 12, 0, '#ffe2b0', 46, 0.9)
    s.lamp(0, HALL.y + 12, -40, '#ffe2b0', 40, 0.9)
    const Y = HALL.y
    const sayAt = ([x, z]: Point, r: number, hint: string, what: () => void) => s.act(x, z, r, hint, what, Y)
    // doors
    for (const d of OFFICES) { const a = ({ east: 90, south: 180, west: 270 }[d.wing] * Math.PI) / 180; const u = d.side * (HALL.half - 2.4); sayAt([Math.sin(a) * d.far + Math.cos(a) * u, -Math.cos(a) * d.far + Math.sin(a) * u], 5.5, `E: try the door. ${d.plate}`, () => { sound.rattle(); say(d.say) })
      const e = d.side * (HALL.half - 1.3); const b = leaves(d.plate, 0.6, [Math.sin(a) * d.far + Math.cos(a) * e, -Math.cos(a) * d.far + Math.sin(a) * e], Y + 7.9, 0, '#2c2733', '#e9d9a8'); b.rotation.y = -a + (d.side > 0 ? -Math.PI / 2 : Math.PI / 2) }
    sayAt([CHAMBER[0], CHAMBER[1] + 4], 7, 'E: listen at the chamber', () => { sound.rattle(); sound.mumble(true); say(pickOne(CHAMBERS)) })
    sayAt([-HALL.rope + 2, 0], 6, 'E: look up the stairs', () => say('Up there they decide things. The rope is there so that nobody comes down before they have'))
    leaves('STAIRS TO THE COUNTER, FAR SIDE', 0.66, [FLIGHT.hole - 1.1, 0], Y + 2.1, 90, '#fff6e2', `#${deep.getHexString()}`)
    // four of them in bronze
    STATUES.forEach(([x, z], i) => {
      const bronze = { ...PLAIN, hair: BRONZE, cut: (['short', 'bun', 'short', 'short'] as const)[i], topColor: BRONZE, bottomColor: BRONZE, shoes: BRONZE, tall: 6.3 }
      const who = buildPerson(BRONZE, bronze, 'neutral', undefined, { thrifty: true })
      const way = 45 + i * 90
      who.root.traverse((c) => { if (c instanceof T.Mesh && !Array.isArray(c.material)) { c.castShadow = false; c.material = metal } })
      who.root.position.set(x, Y + 4, z)
      who.root.scale.setScalar(1.25)
      who.root.rotation.y = (-way * Math.PI) / 180 + Math.PI
      s.root.add(who.root)
      const [px, pz] = at(way, 26.4)
      leaves(FAMOUS[i][0], 0.44, at(way, 26.85), Y + 2.4, way, '#2c2733', '#e0ad3c')
      sayAt([px, pz], 5.5, 'E: read the plate', () => say(`${FAMOUS[i][0]}. ${FAMOUS[i][1]}`))
    })
    // a desk at the front door, and somebody at it
    const [dx, dz] = [7.6, 51]
    s.put(thing((q) => { q.prism(rect(-1.5, -3, 3, 6), 0, 3.3, color, deep); q.prism(rect(-1.8, -3.3, 3.6, 6.6), 3.3, 3.6, WOOD); q.add(new T.SphereGeometry(0.35, 12, 8, 0, 6.3, 0, 1.57).translate(-0.6, 3.62, 1.6), BRASS, 50); q.prism(rect(-0.9, -2, 1.5, 1), 3.6, 3.75, CREAM) }), dx, dz, 0, 0, Y)
    s.wall(dx, dz, 3.6, 6.6, Y + 4, 0, Y - 1)
    const guard = buildPerson('#fff6e2', { ...PLAIN, hair: '#5a4632', cut: 'short', top: 'shirt', topColor: '#33507f', bottomColor: '#2c3344', shoes: '#231c30', tall: 5.9 }, 'happy')
    guard.root.position.set(dx + 3, Y, dz)
    guard.root.rotation.y = Math.PI / 2
    s.root.add(guard.root)
    const GUARDS = [`Welcome to the ${building && 'name' in building ? (building as { name: string }).name : `capitol of ${name}`}. Everything you can see is open. Everything you can open is not`, 'The counter is downstairs. Around the hole, and then into it. There are steps', 'You can walk on the glass. People ask. Then they walk around it anyway', 'Tours are at ten. It has been nearly ten all week']
    let heard = 0
    let chat = 0
    sayAt([dx - 2.6, dz], 6, 'E: ask at the desk', () => { chat = 3; sound.mumble(false); say(`Whoever is at the desk: “${GUARDS[heard++ % GUARDS.length]}”`) })
    // visitors, from one thing to look at to the next
    const LOOKS: Point[] = [[0, 56], [-5, 46], [0, 24], [-3, 3], [0, -4], [0, -22], [-6, -40], [5, -41], [24, 2], [37, 9.5], [60, 9.3], [78, 4], [-24, 3], [-36, -4], [16, -18], [-17, 17], [18, 17]]
    const crowd = [0, 1, 2, 3].map((i) => {
      const p = buildPerson('#fff6e2', 11 + Math.floor(roll() * 900) + i, 'neutral', undefined, { thrifty: true })
      const [x, z] = LOOKS[(i * 5 + 3) % LOOKS.length]
      p.root.position.set(x, Y, z)
      s.root.add(p.root)
      return { p, x, z, to: LOOKS[(i * 5 + 4) % LOOKS.length], wait: i * 3, still: 0 }
    })
    s.turns.push((dt) => {
      chat = Math.max(0, chat - dt)
      // down there one sees them through the glass only
      const seen = upstairs() || Math.hypot(s.me.x, s.me.z) < 26
      if (!seen) return
      guard.stride(dt, 0, chat > 0)
      for (const c of crowd) {
        const [ax, az] = [c.to[0] - c.x, c.to[1] - c.z]
        const far = Math.hypot(ax, az)
        const shy = Math.hypot(s.me.x - c.x, s.me.z - c.z) < 4 && upstairs()
        if (c.wait > 0 || shy) { c.wait -= dt; c.p.stride(dt, 0, true); continue }
        if (far < 1.2 || c.still > 1.5) { c.still = 0; c.wait = 2 + s.roll() * 7; c.to = LOOKS[Math.floor(s.roll() * LOOKS.length)]; continue }
        const way = Math.atan2(-ax, -az)
        c.p.root.rotation.y += Math.atan2(Math.sin(way - c.p.root.rotation.y), Math.cos(way - c.p.root.rotation.y)) * (1 - Math.exp(-5 * dt))
        const [x, z] = kept(c.x + (ax / far) * 3.6 * dt, c.z + (az / far) * 3.6 * dt, Y, 1)
        c.still = Math.hypot(x - c.x, z - c.z) < 1.2 * dt ? c.still + dt : 0
        ;[c.x, c.z] = [x, z]
        c.p.root.position.set(x, Y, z)
        c.p.stride(dt, 3.6, true)
      }
    })
  }
  const seat = seats().find((c) => c.region === region)
  if (seat) { upstairsOnce(seat, seat.of, seat.city, seat.lon); yield }

  // ---------- which one it is ----------
  let gone = false
  const ask = () => void call<Post>('GET', `/api/world/bureaus/capital?region=${region}`).then((p) => {
    if (gone) return
    post = p
    const { name, building } = p.capital!
    upstairsOnce(building ?? { style: 'plain', wide: 300, deep: 180 }, name, p.capital!.city, seats().find((c) => c.region === region)?.lon ?? -new Date().getTimezoneOffset() / 4)
    leaves(name.toUpperCase(), 1.9, [0, Z - 7.7], 9.3, 0, '#fff6e2', `#${deep.getHexString()}`)
    leaves(`THE COUNTER FOR ALL OF IT`, 0.66, [0, Z - 7.7], 7.4, 0, '#fff6e2', null)
    if (building) model(building)
    if (watched) return
    if (!story().stamps.includes(p.id)) { sound.tock(0.4); did(`stamp:${p.id}`); say('A second stamp, next to the first. This one has a dome on it') }
    if (!story().been.includes(`capital:${region}`)) did(`capital:${region}`)
  }, () => { if (!gone) s.later(8, ask) })
  ask()
  let arrived = false
  s.turns.push(() => { if (!arrived && !watched && step() === 0 && !upstairs()) { arrived = true; did('capital') } })
  // what is down here is not to be reached through the floor
  for (const a of s.acts) a.y ??= 0
  s.own.over = () => {
    gone = true
    standAt(null)
    if (leverOf() === region) standsAt(null)
    metal.dispose()
    clerk.dispose?.()
    for (const o of parts) if (o instanceof T.Mesh || o instanceof T.LineSegments) { o.geometry.dispose(); (o.material as T.Material).dispose() }
  }
}
