/**
 * The last evening, in the hall in Antarctica: the walls that one carried oneself, pulled out to twice as far, a table for eighteen, and a lamp in the
 * window that nobody has lit yet. What happens and what is said is in rules/story/sameroom.ts. How far it has come is read off the story, so whoever
 * leaves in the middle of it finds the room the way it was.
 */
import * as T from 'three'
import type { Point } from '@/rules/home/plan'
import { gapAt, ROUND, standing } from '@/rules/places/hall'
import { DELEGATES, HARK, SPOT } from '@/rules/story/assembly'
import {
  ASKED, BOOK, BREAKFAST, CHAIRS, CLERK, CROSS, FENCE, FERREN, FETCHED, GUNS, ITEM, KEEPER, listOf, LOCK, LORRIMER, MINE, OVERLEAF, PAPER, REST, ROTA, SALT, SALTS, SHANT, type Said, SPOTS, TALK, TILDA, TUNE, US,
} from '@/rules/story/sameroom'
import { open, past, stepOf } from '@/rules/story/story'
import { chair, type Coat, dish, guest, loaf, PIM, sitting, SMALL, smallest, tasting, walking } from '@/scene/kit/coats'
import { can, orb } from '@/scene/kit/exoparts'
import { box, type Draw, paint, Pile, posed, say, troupe } from '@/scene/kit/kit'
import { still } from '@/scene/earth/land'
import { frameAt, lightThen, momentHere } from '@/scene/light/daylight'
import { TILDA as HER } from '@/scene/people/cast'
import { buildPerson, type Person } from '@/scene/people/person'
import { bar, ring } from '@/scene/space/surface'
import { note } from '@/state/game'
import { ask, did, speak, story } from '@/state/story'
import { NINE } from './assembly/nine'
import { booth, GLOW, heater, roof, sheet, stove, wall } from './assembly/parts'
import { ships } from './assembly/parked'
import type { Around, Maker, Stage } from './towns'

const { sin, cos, PI, hypot, atan2, min, max, floor } = Math
const [WOOD, DARK, CREAM, INK, STEEL, LAMP, GREEN, RED, SNOW, NIGHT] = ['#ecc78d', '#8a5f3c', '#f1e4c8', '#23202b', '#aab3bc', '#ffd27a', '#2f8f8c', '#c9542f', '#8fa3cf', '#131a3a'].map(paint)
/** How much wider it is than it was, and how much higher. */
const [WIDE, TALL] = [2, 1.35]
/** As far from the middle as one gets, and the middle of the table, how wide it is, and where the chairs around it stand. */
const IN = ROUND * WIDE - 1.9
const TABLE = { x: 0, z: 2, r: 8, high: 2.95, seats: 10.4 }
/** The other table, for whoever comes in later. */
const BENCH = { z: -18, long: 17, off: 3.7 }
const STOVE = { x: -17, z: -9 }
const PIMS = { x: STOVE.x + 2.6, z: STOVE.z, high: 2.2 }
const SMALLS = { x: -12.2, z: 16.4 }
const seat = (i: number, r = TABLE.seats) => { const a = (i * PI) / 9; return { x: TABLE.x + sin(a) * r, z: TABLE.z + cos(a) * r, a } }
const facing = (x: number, z: number, to: Point) => atan2(-(to[0] - x), -(to[1] - z))
/** The steps of the quest, in their order. */
const [SOUP, ITEMS, OURS, BOOKS, YOU, GUN, ASKS, TALKS, LINE, LIGHT, GLASS, KNOCK, SOCK, SONG, SALTY, DIM, NAME, OVER] = Array.from({ length: 18 }, (_, i) => i + 2)
/** Who sits or stands where, from one's own place on, around to the right. The nine are on every second chair, so that each of them has somebody from elsewhere next to them. */
const PEOPLE: [id: string, at: number][] = [['tilda', 1], ['london', 2], ['washington', 4], ['giza', 6], ['tokyo', 8], ['andes', 10], ['maros', 12], ['uruk', 14], ['line', 16], ['alexandria', 17]]
const SMALL_LAMPS: [x: number, y: number, z: number][] = [[0, TABLE.high, TABLE.z], [-20.4, 5, 2.6], [19.6, 3, -8.6], [5.4, TABLE.high, BENCH.z]]
/** What one sees of the others, far out: which way, as the window lies, and how far up. */
const PILLARS = [62, 48, 74, 55, 110, 69, 130, 42, 118, 79, 58, 138, 104, 51]

const floorOf: Draw = (q) => {
  for (let i = -14; i < 14; i++) { const x = i * 2; const w = Math.sqrt(max(0, 27.4 ** 2 - min(x * x, (x + 2) ** 2))); q.flat([[x, -w], [x + 2, -w], [x + 2, w], [x, w]], () => 0.01, i % 2 ? WOOD : paint('#e2ba7e')) }
}
const tables: Draw = (q, f) => {
  q.prism(ring(54, TABLE.r).map(([x, z]): Point => [x + TABLE.x, z + TABLE.z]), TABLE.high - 0.3, TABLE.high, WOOD)
  can(q, TABLE.x, 0, TABLE.z, 1.2, TABLE.high - 0.3, DARK, 12); can(q, TABLE.x, 0, TABLE.z, 4, 0.3, DARK, 20)
  // it is still the one in nine pieces
  for (let i = 0; i < 9; i++) { const a = ((i + 0.5) * PI * 2) / 9; for (let k = 0; k < 9; k++) { const p = (n: number): [number, number, number] => { const r = 1.4 + n * 0.72; const b = a + (n % 2 ? 0.035 : -0.035) * (1 + (i % 3)); return [TABLE.x + sin(b) * r, TABLE.high + 0.02, TABLE.z + cos(b) * r] }; f.line(p(k), p(k + 1)) } }
  box(q, -BENCH.long / 2, TABLE.high - 0.3, BENCH.z - 2.1, BENCH.long, 0.3, 4.2, WOOD)
  for (const x of [-7.4, 0, 7.4]) for (const z of [-1.6, 1.2]) box(q, x - 0.2, 0, BENCH.z + z, 0.4, TABLE.high - 0.3, 0.4, DARK)
  // in front of the stove, for whoever is small
  box(q, PIMS.x - 1, PIMS.high - 0.2, PIMS.z - 1, 2, 0.2, 2, DARK); for (const x of [-0.9, 0.7]) for (const z of [-0.9, 0.7]) box(q, PIMS.x + x, 0, PIMS.z + z, 0.2, PIMS.high, 0.2, DARK)
  can(q, STOVE.x, 3.9, STOVE.z, 1.35, 1.2, STEEL, 18); can(q, STOVE.x, 5.1, STOVE.z, 1.42, 0.12, STEEL, 18)
}
/** Out on the ice: the others' ships, and what is left of the bridge. dark: how much of a night it is down here, from 0 to 1. In summer there is none. */
const outside = (dark: number): Draw => (q, fine) => {
  ships(1 - 0.45 * dark)(q, fine)
  q.flat(ring(60, 180), () => -0.1, paint('#eaf0f6').lerp(SNOW, dark))
  for (const [a, b] of [[0.3, 0.52], [0.72, 1.06], [1.32, 1.5]]) q.add(new T.TorusGeometry(150, 2.4, 6, 20, b - a).rotateZ(a).rotateY(-0.5).translate(70, -58, 40), paint('#7d83ad').lerp(paint('#262c56'), dark), 30)
  if (dark > 0.5) for (let i = 0; i < 130; i++) { const [u, e] = [i * 2.399, 0.05 + ((i * 37) % 97) / 88]; q.add(new T.OctahedronGeometry(i % 7 ? 0.3 : 0.6, 0).translate(cos(u) * cos(e) * 172, sin(e) * 172, sin(u) * cos(e) * 172), i % 5 ? CREAM : LAMP, 60) }
}
/** The sky there near midnight, today: dark for half of the year, and for the other half with a low sun in it. */
function sky() {
  const day = 86_400_000
  const now = momentHere()
  // the sun is lowest when it is over the other side of the earth
  const late = floor(now / day) * day + (24 - SPOT.at[1] / 15) * 3_600_000 - (-SPOT.at[1] / 15 > 12 ? day : 0)
  return lightThen(late, SPOT.at[0], SPOT.at[1], frameAt(SPOT.at[0], SPOT.at[1], 0), (d) => ({ dark: d.dark, bands: [d.hue.low, d.hue.mid, d.hue.top].map((c) => c.clone()) }))
}
const gun = (c: T.Color, apart: boolean): Draw => (q) => { box(q, -0.9, 0.1, -0.22, 1.5, 0.44, 0.44, c); q.add(new T.ConeGeometry(0.34, 0.7, 12).rotateZ(PI / 2).translate(-1.2, 0.34, 0), STEEL, 40); bar(q, [0.4, 0.2, 0], [0.9, 0.12, 0.5], 0.24, INK); orb(q, apart ? 0.9 : -0.1, apart ? 0.24 : 0.62, apart ? -0.6 : 0, 0.26, paint('#3f8cff'), 12) }

type Soul = { who: Coat; walk: number; rest: number; way: Point[]; ends: number[]; at: number; yaw: number; step: number; seat: { x: number; z: number; yaw: number }; there: boolean; /** Which of the two lots they come in with: those who knock, or those who stop humming. */ lot: 0 | 1 }
const lengths = (p: readonly Point[]) => p.reduce<number[]>((all, [x, z], i) => [...all, i ? all[i - 1] + hypot(x - p[i - 1][0], z - p[i - 1][1]) : 0], [])
function along(p: readonly Point[], ends: number[], at: number) {
  const k = min(p.length - 1, max(1, ends.findIndex((e) => e > at) < 0 ? p.length - 1 : ends.findIndex((e) => e > at)))
  const u = min(1, max(0, (at - ends[k - 1]) / (ends[k] - ends[k - 1] || 1)))
  const [dx, dz] = [p[k][0] - p[k - 1][0], p[k][1] - p[k - 1][1]]
  return { x: p[k - 1][0] + dx * u, z: p[k - 1][1] + dz * u, yaw: atan2(-dx, -dz) }
}

export const sameroom: Maker = (s: Stage, a: Around) => {
  const { sound } = a
  /** Which step it is, and how often that has been done. -1: it has not begun. */
  const now = () => { const st = story(); if (past(st, 'lamp')) return { i: OVER, n: 0 }; const q = open(st).find((o) => o.id === 'lamp'); if (!q) return { i: -1, n: 0 }; const { i, now: n } = stepOf(st, q); return { i, n } }
  let at = now()
  const began = at.i
  const on = { near: [60, 200] as [number, number], far: [260, 900] as [number, number] }
  s.own.begin = { x: 0, y: 0, z: 20.4, yaw: 0 }
  s.own.quiet = 'Not in here. Somebody is eating'
  s.talk.ours = true

  // ---------- the room ----------
  new Pile().put(floorOf).build(s.root, { ...on, lit: true, strength: 0 })
  new Pile().put(tables).build(s.root, on)
  const night = sky()
  new Pile().put(outside(night.dark)).build(s.root, { lit: true, strength: 0.3, near: [200, 400], far: [400, 900] })
  const [low, mid, top] = night.dark > 0.5 ? [NIGHT, NIGHT, NIGHT] : night.bands
  ;[[top, 0.42, PI / 2], [mid, 0.16, 0.42], [low, -0.3, 0.16]].forEach(([c, from, to]) => {
    const dome = new T.Mesh(new T.SphereGeometry(178, 48, 8, 0, PI * 2, PI / 2 - (to as number), (to as number) - (from as number)), still(new T.MeshBasicMaterial({ color: c as T.Color, side: T.BackSide, fog: false })))
    dome.raycast = () => {}
    s.root.add(dome)
  })
  // what one sees of it through a blue glass: all of that gone dark, but for what shines
  const tint = new T.Mesh(new T.SphereGeometry(42, 32, 16), still(new T.MeshBasicMaterial({ color: NIGHT, side: T.BackSide, fog: false, transparent: true, opacity: 0, depthWrite: false })))
  tint.raycast = () => {}
  tint.visible = false
  s.root.add(tint)
  GLOW.color.set('#cfe4ee'); GLOW.opacity = 0.12
  standing(6).forEach((w, i) => { const g = gapAt(i); const o = s.put(wall(w!), g.x * WIDE, g.z * WIDE, g.a); o.scale.set(WIDE, TALL, WIDE) })
  const canopy = roof()
  canopy.root.scale.set(WIDE, TALL, WIDE)
  canopy.open(1, 0, 0)
  s.root.add(canopy.root)
  s.roof(8.6 * TALL + 2)
  s.pushes.push((x, z) => { const r = hypot(x, z); return r > IN ? [(x / r) * IN, (z / r) * IN] : [x, z] })
  for (let i = 0; i < 8; i++) s.wall(TABLE.x, TABLE.z, 12.6, 9, 3.4, i * 22.5)
  s.wall(0, BENCH.z, BENCH.long, 9.4, 3.4); s.wall(STOVE.x + 0.8, STOVE.z, 5, 3.2, 6)
  const oven = s.put(stove(), STOVE.x, STOVE.z, PI / 2); oven.scale.setScalar(1.42)
  const hot = heater(); hot.on(true); s.put(hot.root, 19.4, -10.6, facing(19.4, -10.6, [0, 0]) + PI, 1.6).scale.setScalar(1.4)
  const glass = booth(); s.put(glass.root, -20, 7.6, facing(-20, 7.6, [0, 2]), 2.6)
  const all = new Pile()
  for (let i = 0; i < 18; i++) { const c = seat(i); all.put(chair(i * 3 + (i % 5)), c.x, 0, c.z, c.a) }
  const places = Array.from({ length: 10 }, (_, i) => { const back = i % 2; return { x: -7.2 + floor(i / 2) * 3.6, z: BENCH.z + (back ? -BENCH.off : BENCH.off), yaw: back ? PI : 0 } })
  places.forEach((c, i) => all.put(chair(i + 1), c.x, 0, c.z, c.yaw))
  all.put(chair(2), SMALLS.x, 0, SMALLS.z, facing(SMALLS.x, SMALLS.z, [0, 14])).build(s.root, on)
  s.wall(SMALLS.x, SMALLS.z, 2, 2, 3.4)
  // both halves of the door, and a lamp on the sill
  const leaves = [-1, 1].map((k) => { const o = s.put(new Pile().put((q) => { box(q, k > 0 ? -4.5 : 0, 0.1, -0.2, 4.5, 9.3, 0.3, GREEN); for (const y of [1.4, 5]) box(q, k > 0 ? -4 : 0.5, y, -0.3, 3.5, 3, 0.1, paint('#2a817e')); orb(q, k > 0 ? -4.1 : 4.1, 4.2, -0.4, 0.2, LAMP, 9) }).build(new T.Group(), on), k * 4.6, ROUND * WIDE - 0.5); return { o, k } })
  const [lx, lz] = [sin(PI / 3) * (ROUND * WIDE - 1.1), cos(PI / 3) * (ROUND * WIDE - 1.1)]
  s.put(new Pile().put((q) => { can(q, 0, 0, 0, 0.6, 0.3, INK, 14); for (const [x, z] of [[-0.4, 0], [0.4, 0], [0, 0.4], [0, -0.4]]) bar(q, [x, 0.3, z], [x, 1.7, z], 0.08, INK); can(q, 0, 1.7, 0, 0.6, 0.4, INK, 14, 0.12); q.add(new T.TorusGeometry(0.28, 0.05, 6, 14).translate(0, 2.3, 0), INK, 50) }).build(new T.Group(), on), lx, lz, 0, 0, 3.7)
  const shine = (x: number, y: number, z: number, r: number, reach: number, bright: number) => {
    const o = new T.Group(); new Pile().put((q) => orb(q, 0, 0, 0, r, LAMP, 12)).build(o, { lit: true, strength: 0 }); o.position.set(x, y, z)
    const light = new T.PointLight('#ffd8a0', 0, reach, 0.35); light.position.y = 1.4
    o.add(light); s.root.add(o)
    return { set: (k: number) => { o.children[0].visible = k > 0; light.intensity = PI * bright * k } }
  }
  const small = SMALL_LAMPS.map(([x, y, z]) => { s.put(new Pile().put((q) => { if (y > 4) bar(q, [0, -y, 0], [0, 0, 0], 0.16, INK); can(q, 0, 0, 0, 0.42, 0.3, INK, 12) }).build(new T.Group(), on), x, z, 0, 0, y); return shine(x, y + 0.65, z, 0.42, 26, 0.9) })
  const big = shine(lx, 4.7, lz, 0.4, 34, 1.5)

  // ---------- who is there ----------
  const people = PEOPLE.map(([id, n]) => {
    const role = id === 'tilda' ? HER : NINE[id]
    const p: Person = buildPerson('#fff6e2', role, undefined, undefined, { thrifty: true })
    const c = seat(n); const tall = role.looks.tall ?? 5.8
    p.root.position.set(c.x, 1.9 - (2.12 * tall) / 5.8, c.z); p.root.rotation.y = c.a
    s.root.add(p.root)
    return { name: id === 'tilda' ? TILDA : DELEGATES.find((d) => d.id === id)!.name, p, talks: 0 }
  })
  const over = s.own.over
  s.own.over = () => { over?.(); for (const o of people) o.p.dispose() }
  const stands = (name: string, shape: Parameters<Stage['someone']>[1], skin: string, wear: string, n: number, lines: string[]) => { const c = seat(n, TABLE.seats + 0.4); return s.someone(name, shape, skin, wear, c.x, c.z, 0, lines, c.a) }
  const ferren = stands(FERREN, 'paper', '#f4ecd8', '#4f7a8a', 5, ['I would have locked up before I left. I did. I went back twice', 'It is a very good soup. I’m not saying that because of anything'])
  stands(CLERK, 'stilt', '#8fc98a', '#c9a873', 7, ['I have left the sunglasses in the coat. They know', 'Welcome, fellow. Sorry. Force of habit'])
  const hark = stands(HARK, 'lug', '#5fb5ad', '#4a5a78', 3, ['It is louder out here. I like it', 'I keep waiting for somebody to ask me what was said'])
  stands(CROSS, 'pouch', '#c9a088', '#8a4a5c', 9, ['I’m not cross. I only said so at the time', 'Ask me about the pillows. Go on'])
  stands(KEEPER, 'hood', '#b98f78', '#4f7a5a', 11, ['It rains where I am. One gets used to drying people', 'There’s always somebody who has walked'])
  stands('Somebody from the Registry', 'coat', '#9aa7c8', '#33507f', 13, ['I was told to bring the forms. Nobody has asked for the forms', 'We took her in because it was the right thing. Then we lost the page'])
  const lorrimer = s.someone(LORRIMER, 'stilt', '#d8c8a8', '#6a3f5c', 0, 22.6, 0, ['I sold a good many doors. I would rather have sold umbrellas', 'You have snow on your shoes. I know. So have I'], 0)
  // the one with the handle, who sits with the others until somebody comes for them
  const deep = [['Lull', '#44506a', '#c9d4dc', -2.4, 20.8], ['Somebody from Nadir', '#3a3f6a', '#d9b25f', 0.9, 23], ['Somebody else from Nadir', '#2f5a55', '#a8432f', 3.8, 22.2], ['Somebody small from Nadir', '#5a3a5f', '#5ac8c0', -5, 22.8]].map(([name, skin, wear, x, z], i) => ({ x: x as number, z: z as number, f: s.someone(name as string, 'angler', skin as string, wear as string, x as number, z as number, 0, i ? ['It is very bright in here. How do you find anything?', 'We only came to fetch somebody'] : ['I had forgotten that they all snore', 'They’ve kept my plate'], facing(x as number, z as number, i ? [-2.4, 20.8] : [1, 23])) }))
  deep[3].f.alien.root.scale.setScalar(0.66)
  /** How long ago they have set off for home. */
  let leaving = 0
  const { folk } = s
  const puts = (f: (typeof folk)[number], x: number, z: number, yaw: number, y = 0) => { Object.assign(f, { x, z, home: [x, z], to: [x, z] }); f.alien.root.position.set(x, y, z); if (!f.talk) f.alien.root.rotation.y = yaw }
  const talks = (who: string, lines: string[]) => { const long = 2 + lines.join('').length / 22; const p = people.find((o) => o.name === who); if (p) p.talks = long; const f = folk.find((o) => o.name === who); if (f) f.talk = long }
  /** All of it, one after the other, and then. */
  const scene = (said: readonly Said[], then: () => void) => { const [first, ...rest] = said; if (!first) return then(); talks(...first); sound.mumble(false); speak(first[0], first[1], () => scene(rest, then)) }
  /** Questions with one answer each. */
  const asked = (who: string, all: readonly (readonly [string, string])[], then: () => void) => { const [q, ...rest] = all; if (!q) return then(); talks(who, [q[0]]); ask(who, [q[0]], [q[1]], () => asked(who, rest, then)) }

  // ---------- on the table ----------
  const bowls = Array.from({ length: 18 }, (_, i) => { const c = seat(i, 6.7); return s.put(new Pile().put((q) => dish(q, [0, 0, 0])).build(new T.Group(), on), c.x, c.z, 0, 0, TABLE.high) })
  const guns = [s.put(new Pile().put(gun(CREAM, false)).build(new T.Group(), on), -1.5, 4.4, 0.5, 0, TABLE.high), s.put(new Pile().put(gun(RED, true)).build(new T.Group(), on), 1.7, 3.6, 2.3, 0, TABLE.high)]
  const book = s.put(new Pile().put((q) => { box(q, -0.8, 0, -0.6, 1.6, 0.3, 1.2, paint('#6a3f5c')); box(q, -0.74, 0.3, -0.54, 1.48, 0.03, 1.08, CREAM) }).build(new T.Group(), on), -4.2, 3.6, 0.4, 0, TABLE.high)
  const breads = [-3, 3].map((x) => s.put(new Pile().put(loaf).build(new T.Group(), on), x, BENCH.z, 0.5, 0, TABLE.high))
  const paper = sheet(3, 2.2, 768)
  paper.mesh.rotation.x = -PI / 2
  s.put(new T.Group().add(paper.mesh), 0, TABLE.z + 6, 0, 0, TABLE.high + 0.05)
  const rota = sheet(2.6, 3.2)
  const [rx, rz] = [sin(-0.36) * (ROUND * WIDE - 0.9), cos(-0.36) * (ROUND * WIDE - 0.9)]
  s.put(new T.Group().add(rota.mesh), rx, rz, PI - 0.36, 0, 5.4)
  const lines = (p: CanvasRenderingContext2D, all: string[], w: number, size: number, y: number, gap: number, font: string) => {
    for (const l of all) {
      let row = ''
      for (const word of l.split(' ')) { p.font = `700 ${size}px ${font}`; if (p.measureText(`${row} ${word}`).width > w * 0.88) { p.fillText(row, w * 0.06, y); y += size * 1.15; row = word } else row = row ? `${row} ${word}` : word }
      p.fillText(row, w * 0.06, y); y += size + gap
    }
  }
  const papers = () => {
    const whose = at.i > NAME
    paper.mesh.visible = at.i >= LINE
    paper.draw(`${at.i > LINE}`, (p, w, h, font) => { p.fillStyle = '#fff6e2'; p.fillRect(0, 0, w, h); p.fillStyle = '#2a2438'; p.textAlign = 'left'; lines(p, [...PAPER, ...(at.i > LINE ? [MINE] : [])], w, h * 0.055, h * 0.09, h * 0.03, font) })
    rota.mesh.visible = at.i > SONG
    rota.draw(`${whose}`, (p, w, h, font) => { p.fillStyle = '#fbf3dd'; p.fillRect(0, 0, w, h); p.fillStyle = '#b8402f'; p.textAlign = 'left'; lines(p, ['WHO SITS UP'], w, h * 0.09, h * 0.14, 0, font); p.fillStyle = '#2a2438'; lines(p, [...ROTA, whose ? 'Me, four until breakfast' : 'Four until breakfast: ______'], w, h * 0.065, h * 0.3, h * 0.05, font) })
  }

  // ---------- who comes in ----------
  const crew = troupe(s.root, 34, { near: [60, 200] })
  const souls: Soul[] = []
  const FROM: Point[] = [[7, 74], [-4, 58], [2, 42], [0, 27]]
  const soul = (who: Coat, to: Soul['seat'], inner: Point[], lot: 0 | 1, behind: number, rest = -1) => {
    const way = [...FROM, ...inner, [to.x, to.z] as Point]
    const ends = lengths(way)
    souls.push({ who, walk: crew.add(posed(walking(who, -1), walking(who, 1))), rest, way, ends, at: (lot ? ends[1] : ends[3]) - behind, yaw: 0, step: behind, seat: to, there: false, lot })
  }
  const SMALL_YAW = facing(SMALLS.x, SMALLS.z, [0, 14])
  soul(SMALL, { ...SMALLS, yaw: SMALL_YAW }, [[-4, 19]], 0, 1)
  soul({ ...guest(8), stick: true }, { x: -17, z: 17, yaw: facing(-17, 17, [0, 8]) }, [[-5, 20.5], [-12, 20.2]], 0, 4)
  soul({ ...guest(11), stick: false, list: true }, { x: -7.4, z: 20.6, yaw: facing(-7.4, 20.6, [0, 8]) }, [], 0, 7.4)
  const right: Point[] = [[12, 18.5], [16, 3], [13.6, -11]]
  soul(PIM, { x: PIMS.x, z: PIMS.z, yaw: PI / 2 }, [...right, [-9, -11.4], [-12, -7]], 1, 0)
  // the far end is taken first, so that nobody has to climb over anybody
  ;[1, 0, 3, 2, 5, 4, 7, 6, 9, 8].forEach((k, i) => { const c = places[k]; const who = guest(i); soul(who, c, k % 2 ? [...right, [11.6, -19], [10, -23.2], [c.x, -23.4]] : [...right, [c.x, -12]], 1, 5 + i * 4.4, crew.add(posed(sitting(who, 0), sitting(who, 1)))) })
  const POSES = { bare: crew.add(posed(smallest(SMALL, 0, false), smallest(SMALL, 1, false))), warm: crew.add(posed(smallest(SMALL, 0, true), smallest(SMALL, 1, true))), pim: crew.add(posed(tasting(PIM, 0), tasting(PIM, 1))) }
  crew.build()
  for (const p of souls) p.there = p.lot ? began > SONG : began > KNOCK

  // ---------- far out ----------
  const pillars = PILLARS.map((deg, i) => { const o = new T.Group(); new Pile().put((q) => can(q, 0, 0, 0, 0.5 + (i % 3) * 0.16, 150, paint(['#ffe9b0', '#ffd27a', '#fff6dc'][i % 3]), 6)).build(o, { lit: true, strength: 0, near: [300, 600], far: [600, 900] }); o.traverse((m) => { if (m instanceof T.Mesh) { m.renderOrder = 3; (m.material as T.Material).transparent = true } }); const r = 140 + (i % 4) * 9; o.position.set(sin((deg * PI) / 180) * r, 1, cos((deg * PI) / 180) * r); s.root.add(o); return o })
  let rise = began > GLASS ? 99 : 0
  /** How far the door is open, and how long the hum has been gone. */
  let gap = 0
  let [hums, beat, salty, busy] = [began <= SONG, 0, 0, false]
  const dark = new Set<number>()
  const served = new Set<number>()

  // ---------- what there is to do ----------
  /** Something at one step, and nowhere else at any other. */
  const task = (i: number, [x, z]: readonly [number, number], r: number, hint: string, what: () => void, also: () => boolean = () => true) => s.due(x, z, r, () => (now().i === i && !busy && also() ? hint : ''), () => { if (now().i === i && !busy && also()) what() }, 0)
  const tell = (said: readonly Said[], what: string) => { busy = true; scene(said, () => { busy = false; did(what) }) }
  for (let k = 0; k < 6; k++) { const c = seat(k * 3 + 1.5, 13.4); task(SOUP, [c.x, c.z], 4.4, 'E: hand around some bowls', () => { served.add(k); sound.tock(0.5); did('lamp:soup') }, () => !served.has(k)) }
  task(ITEMS, SPOTS.seat, 5, 'E: sit down', () => { busy = true; scene(FETCHED, () => { leaving = 0.01; sound.door(); tell(ITEM, 'lamp:item') }) })
  task(OURS, SPOTS.seat, 5, 'E: listen', () => tell(US, 'lamp:us'))
  task(BOOKS, SPOTS.door, 7, 'E: ask whether he is coming in', () => tell(BOOK, 'lamp:book'))
  task(YOU, SPOTS.seat, 5, 'E: listen to the clerk', () => {
    busy = true
    scene([[CLERK, ['I have had one question to answer since 1951. Is that the next one?', ...listOf(story())]]], () => asked(CLERK, [[FENCE.ask, FENCE.say], [FENCE.then, FENCE.no]], () => tell(ASKED, 'lamp:you')))
  })
  task(GUN, SPOTS.seat, 5, 'E: put the portal gun on the table', () => { guns[0].visible = true; sound.thump(3); s.later(1.2, () => { guns[1].visible = true; sound.clang(1) }); tell(GUNS, 'lamp:gun') })
  task(ASKS, SPOTS.seat, 5, 'E: look at Ferren', () => { busy = true; asked(FERREN, CHAIRS, () => tell(BREAKFAST, 'lamp:chairs')) })
  task(TALKS, SPOTS.seat, 5, 'E: listen', () => tell(TALK, 'lamp:paper'))
  task(LINE, SPOTS.seat, 5, 'E: read the sheet, and write one more line', () => { busy = true; speak('The sheet', PAPER, () => { sound.scratch(); speak('You write', [`“${MINE}”`], () => asked(FERREN, LOCK, () => tell(SHANT, 'lamp:line'))) }) })
  task(LIGHT, SPOTS.window, 6, 'E: light the lamp', () => { sound.tock(0.4); sound.sing(392, 2.6, 0.4); did('lamp:light') })
  task(GLASS, SPOTS.window, 6, 'E: look through the blue glass', () => { busy = true; rise = 0.01; say('A whole world has its lamps on. Between the lights hangs what is left of the bridge, and it stays dark'); s.later(8, () => { busy = false; did('lamp:glass'); knock() }) })
  const knock = () => [0, 0.42, 0.84].forEach((t) => s.later(t, () => sound.thump(7)))
  task(KNOCK, SPOTS.door, 7, 'E: open the door', () => { sound.door(); did('lamp:knock') })
  task(SOCK, SPOTS.sock, 6, 'E: put the sock on', () => { sound.tock(0.3); did('lamp:sock') }, () => souls[0].there)
  let turned = false
  s.due(SPOTS.sock[0], SPOTS.sock[1], 7, () => (now().i === SONG && !busy ? (turned ? 'E: hum it, not very loudly' : 'E: turn the receipt over') : ''), () => {
    if (now().i !== SONG || busy) return
    if (!turned) { turned = true; sound.scratch(); return speak('The back of the receipt', [`“${OVERLEAF}”`]) }
    busy = true
    // the part that everybody knows, and then the rest of it
    TUNE.forEach((hz, i) => s.later(i * 0.5, () => { sound.sing(hz, 0.7, 0.7); if (i > 3) sound.sing(hz / 2, 0.7, 0.4) }))
    REST.forEach((hz, i) => s.later(5.2 + i * 0.62, () => { sound.sing(hz, i === REST.length - 1 ? 2.6 : 0.8, 0.7); sound.sing(hz / 2, i === REST.length - 1 ? 2.6 : 0.8, 0.5) }))
    s.later(4, () => say('Tilda comes in on the second bar'))
    s.later(10.4, () => { hums = false })
    s.later(12.5, () => { busy = false; did('lamp:song') })
  }, 0)
  task(SALTY, SPOTS.stove, 7, 'E: empty your pockets', function pockets() {
    busy = true
    ask('The small old one', ['It wants salt.'], [...SALTS], (n) => {
      busy = false
      if (n !== SALT) { sound.tock(0.3); return note('She tries it with the tip of a finger, and shakes her head', 'space') }
      salty = 6; sound.munch(); did('lamp:salt')
    })
  }, () => souls[3].there)
  SMALL_LAMPS.forEach(([x, , z], i) => { const r = hypot(x, z - TABLE.z) < 1 ? 11.4 : 0; const spot: Point = r ? [12, 6] : i === 3 ? [11, BENCH.z + 3] : [x * 0.86, z * 0.86]; task(DIM, spot, 5.4, 'E: put the lamp out', () => { dark.add(i); sound.tock(0.3); did('lamp:dark') }, () => !dark.has(i)) })
  task(NAME, SPOTS.sheet, 6, 'E: write your name', () => { sound.scratch(); did('lamp:name') })
  s.act(SPOTS.sheet[0], SPOTS.sheet[1], 6, () => (now().i === OVER ? 'E: see who sits up' : ''), () => say('Four until breakfast: you'), 0)
  s.act(0, 24.4, 3.6, () => ([KNOCK, BOOKS].includes(now().i) || busy ? '' : 'E: leave the hall'), () => { sound.door(); (a.back ?? a.home)() }, 0)

  // ---------- and how it goes on ----------
  const spoken = new Set<string>()
  const once = (key: string, text: string) => { if (spoken.has(key)) return; spoken.add(key); sound.mumble(false); say(text) }
  let drawn = NaN
  s.turns.push((dt, time) => {
    at = now()
    const { i } = at
    if (drawn !== i) { drawn = i; papers() }
    // whoever comes back in the middle of it finds as much done as they have
    if (i === SOUP) for (let k = 0; served.size < at.n; k++) served.add(k)
    if (i === DIM) for (let k = 0; dark.size < at.n; k++) dark.add(k)
    bowls.forEach((o, k) => (o.visible = i > SOUP ? i <= SOCK : i === SOUP && k < served.size * 3))
    if (i < GUN) guns[0].visible = guns[1].visible = false
    else if (i > GUN) guns.forEach((o) => (o.visible = i < LIGHT))
    book.visible = i > BOOKS && i < LIGHT
    for (const o of people) { o.talks = max(0, o.talks - dt); o.p.stride(dt, 0, true); o.p.sit(); o.p.talk(o.talks > 0) }

    // who is where
    if (leaving) leaving += dt
    for (const [k, { x, z, f }] of deep.entries()) { const gone = i > ITEMS || leaving > 4; const on_ = leaving ? leaving * 2.6 : 0; if (gone) puts(f, 0, -400, 0); else puts(f, x * max(0.3, 1 - on_ / 12), z + on_, leaving ? PI : facing(x, z, k ? [-2.4, 20.8] : [1, 23])); f.pace = leaving && !gone ? 2.6 : 0 }
    const c = seat(3, TABLE.seats + 0.4)
    if (i > ITEMS || (i === ITEMS && busy)) puts(hark, c.x, c.z, c.a); else puts(hark, 0, -400, 0)
    const l = seat(15, TABLE.seats + 0.4)
    if (i === BOOKS) puts(lorrimer, 2.6, 24.6, 0); else if (i > BOOKS) puts(lorrimer, l.x, l.z, l.a); else puts(lorrimer, 0, -400, 0)
    if (i > SONG) puts(ferren, -12.6, -3.6, facing(-12.6, -3.6, [0, 6]))

    // ---------- lamps, the door, and the lights far out
    small.forEach((o, k) => o.set(i > DIM || dark.has(k) ? 0 : 1 + sin(time * 1.9 + k * 2) * 0.03))
    big.set(i > LIGHT ? 1 + sin(time * 1.3) * 0.04 : 0)
    const wide = (leaving > 0 && leaving < 4.4) || i === BOOKS || i === SOCK || (i >= SALTY && souls.some((p) => !p.there)) || (i === SALTY && !souls[3].there)
    gap += max(-dt * 0.9, min(dt * 1.4, +wide - gap))
    for (const { o, k } of leaves) o.rotation.y = k * 1.9 * gap
    if (rise) rise += dt
    const through = rise && rise < 9.4 ? min(1, rise * 1.6, (9.4 - rise) * 1.6) : 0
    tint.visible = through > 0 && night.dark < 0.9; tint.material.opacity = 0.88 * through
    // by day one only has them with the glass in front of one's eyes
    const seen = night.dark > 0.5 || through > 0.1
    pillars.forEach((o, k) => { const up = i < GLASS || !seen ? 0 : min(1, max(0, (rise - 0.6 - k * 0.5) * 1.4)); o.visible = up > 0; o.scale.y = max(0.01, up) })

    // ---------- the sound that is in every blue door, and nobody hears it any more
    if (hums && (beat -= dt) < 0) { beat = 2.6; sound.sing(98, 5.4, 0.12); sound.sing(147, 4.6, 0.05) }

    // ---------- those who come in
    souls.forEach((p, n) => {
      const mine = p.lot ? i > SONG : i > KNOCK
      if (!p.there) {
        const where = along(p.way, p.ends, p.at)
        if (mine && gap > 0.8) { const d = 4.8 * dt; p.at += d; p.step += (d * PI) / ((1.25 * p.who.tall) / 5.4) }
        p.yaw += atan2(sin(where.yaw - p.yaw), cos(where.yaw - p.yaw)) * min(1, dt * 6)
        const high = p.who === PIM ? max(0, 1 - (p.ends.at(-1)! - p.at) / 2.4) * PIMS.high : 0
        crew.set(p.walk, where.x, high, where.z, p.yaw, mine ? 1 : 0, 0.5 + 0.5 * sin(p.step))
        if (p.at >= p.ends.at(-1)!) { p.there = true; if (n % 3 === 1) sound.thump(2) }
      }
      const { x, z, yaw } = p.seat
      if (p.there) crew.set(p.walk, x, 0, z, yaw, p.rest < 0 && p.who !== PIM && p.who !== SMALL ? 1 : 0, 0.5)
      if (p.rest >= 0) crew.set(p.rest, x, 0, z, yaw + sin(time * 0.3 + n * 1.9) * 0.04, p.there ? 1 : 0, 0.5 + 0.5 * sin(time * 0.55 + n * 1.7))
    })
    const sits = souls[0].there
    crew.set(POSES.bare, SMALLS.x, 0, SMALLS.z, SMALL_YAW, sits && i <= SOCK ? 1 : 0, 0.6 + 0.4 * sin(time * 2.1))
    crew.set(POSES.warm, SMALLS.x, 0, SMALLS.z, SMALL_YAW, sits && i > SOCK ? 1 : 0, 0.6 + 0.4 * sin(time * 2.1))
    salty = max(0, salty - dt)
    const lift = salty ? 1 : max(0, min(1, 1.6 - Math.abs((time % 13) - 2.6)))
    crew.set(POSES.pim, PIMS.x, PIMS.high, PIMS.z, PI / 2, souls[3].there ? 1 : 0, lift * lift * (3 - 2 * lift))
    crew.moved()

    // ---------- what is said
    for (const o of breads) o.visible = i > SONG && souls.filter((p) => p.lot && p.there).length > 5
    if (i === SALTY) {
      const in_ = souls.filter((p) => p.lot && p.there).length
      if (began <= SONG && souls[3].at > souls[3].ends[4]) once('got', 'The first of them: “You’ve got it, then?”  Ferren: “Until four”')
      if (began <= SONG && in_ > 2) once('day', 'The first of them: “Oh, good. Is it still Thursday?”')
      if (began <= SONG && in_ > 6) once('sit', 'One of them: “Oh. Sitting. I’d forgotten about sitting”')
    }
    if (i === OVER && began < OVER) once('over', 'Outside, somebody is trying to park')
  })
}
