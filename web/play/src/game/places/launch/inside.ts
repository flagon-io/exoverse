/** The building of the crew, from the inside: a lobby with coffee, a corridor, and a room full of suits. */
import * as T from 'three'
import { FLAT, MIRROR, RAIL, ROOMS } from '@/rules/space/launch'
import { rect } from '@/rules/home/house'
import type { Room } from '@/rules/places/sites'
import type { Bare } from '@/rules/play/walk'
import { type Mood, paint, Stage } from '@/scene/earth/famous/set'
import { write } from '@/engine/paint/letters'
import type { Corner } from '@/engine/paint/solid'

const { cos, sin, PI } = Math
const LIGHT: Mood = { lit: '#fff7e8', shade: '#b3a5b8' }
const [TEAL, APRICOT, WHITE, DARK, STEEL, WOOD] = ['#2f7f8a', '#ff8f45', '#f6f1e6', '#333846', '#b7bec4', '#b98a5c']
const F = FLAT + 0.1
const room = (id: string) => ROOMS.find((r) => r.id === id)!
const SKINS = ['#f0c9a6', '#d09f78', '#a97650', '#7c5238', '#e8bd98']
const HAIRS = ['#2f2a2b', '#8a5a3c', '#d9b25f', '#c0563a', '#c9c2b4']

/** Every crew that ever went, in a frame. In the back row of each stands the same somebody, in sunglasses. x: along the wall, which looks to the front. */
function photo(q: Stage, x: number, y: number, z: number, n: number) {
  const at = (u: number, v: number, d = 0): Corner => [x + u, y + v, z + 0.12 + d]
  const flat = (u0: number, u1: number, v0: number, v1: number, d: number, c: string, ink = false) => q.quad(at(u0, v0, d), at(u1, v0, d), at(u1, v1, d), at(u0, v1, d), c, ink)
  flat(-1.75, 1.75, -1.25, 1.25, 0, WOOD, true); flat(-1.55, 1.55, -1.05, 1.05, 0.02, ['#a9cfe0', '#c9d8c0', '#e0d0b0', '#b8c4dc'][n % 4]); flat(-1.55, 1.55, -1.05, -0.35, 0.03, ['#8fa862', '#cbb58c', '#9aa8b0'][n % 3])
  const suit = n % 3 === 0 ? '#f0ead9' : APRICOT
  const head = (u: number, v: number, r: number, skin: string, hair: string, body: string, shades = false) => {
    const disc = (r_: number, dv: number, d: number, c: string, from = 0, to = PI * 2) => { for (let i = 0; i < 10; i++) { const [a, b] = [from + ((to - from) * i) / 10, from + ((to - from) * (i + 1)) / 10]; q.s.triangles([at(u, v + dv, d), at(u + cos(a) * r_, v + dv + sin(a) * r_, d), at(u + cos(b) * r_, v + dv + sin(b) * r_, d)], paint(c)) } }
    flat(u - r * 1.5, u + r * 1.5, v - r * 4, v - r * 0.9, 0.05 + v * 0.001, body, true); disc(r * 1.12, r * 0.12, 0.06, hair); disc(r, 0, 0.07, skin)
    if (shades) flat(u - r * 0.95, u + r * 0.95, v - 0.02, v + r * 0.4, 0.09, '#17141f')
  }
  head(0.62 - (n % 3) * 0.5, 0.42, 0.17, '#cfae8a', '#3a3038', '#5a6478', true)
  for (let i = 0; i < 4; i++) head(-1.05 + i * 0.7, -0.05 - (i % 2) * 0.06, 0.21, SKINS[(i * 2 + n) % 5], HAIRS[(i + n * 3) % 5], suit)
}
/** A suit on a hanger. tall, broad: 1 is what most people are. */
export function suit(q: Stage, x: number, z: number, top: number, tall: number, broad: number, name: string) {
  const [w, h] = [1.02 * broad, 2.1 * tall]
  const y = top - 0.5
  const b = (u: number, v: number, a: number, c: number, d: number, color: string) => q.box(x + u, z, a, d, y - v - c, y - v, color)
  q.s.line([x, top + 0.4, z], [x, top - 0.1, z], [x - w * 0.5, y + 0.02, z], [x + w * 0.5, y + 0.02, z], [x, top - 0.1, z])
  b(0, 0, w * 1.25, h * 0.52, 0.72, APRICOT); b(0, h * 0.5, w * 1.15, 0.2, 0.78, DARK)
  for (const s of [-1, 1]) {
    b(s * w * 0.32, h * 0.5 + 0.2, w * 0.5, h * 0.95, 0.66, APRICOT); b(s * w * 0.32, h * 0.5 + 0.2 + h * 0.95, w * 0.54, 0.42, 0.9, WHITE)
    b(s * w * 0.82, 0.05, w * 0.36, h * 0.72, 0.5, APRICOT); b(s * w * 0.82, 0.05 + h * 0.72, w * 0.38, 0.34, 0.52, WHITE); b(s * w * 0.82, 0.35, w * 0.4, 0.14, 0.54, TEAL)
  }
  q.drum(x, z, w * 0.36, y, y + 0.22, '#dcd8cc', 14)
  // its number, its hoses, and whose it is
  b(0, 0.34, w * 0.8, 0.46, 0.76, '#dfe3e6'); for (const s of [-1, 1]) q.s.add(new T.CylinderGeometry(0.1, 0.1, 0.12, 8).rotateX(PI / 2).translate(x + s * w * 0.24, y - 0.98, z + 0.4), paint(s > 0 ? '#e0574a' : '#4a8fd0'), 40)
  q.quad([x - w * 0.62, y - 0.32, z + 0.42], [x + w * 0.62, y - 0.32, z + 0.42], [x + w * 0.62, y - 0.02, z + 0.42], [x - w * 0.62, y - 0.02, z + 0.42], WHITE, true)
  write(q.s, name, 0.2, paint(DARK), (u, v) => [x + u, y - 0.17 + v - 0.1 + 0.1, z + 0.45])
}
/** What hangs there, from left to right: how long, how wide, and the name on it. */
export const SUITS = [
  { tall: 1.42, broad: 1.02, name: 'ODD' }, { tall: 0.68, broad: 1.02, name: 'PIP' }, { tall: 1.02, broad: 1.12, name: 'SPARE' }, { tall: 0.98, broad: 1.72, name: 'BIG SAL' }, { tall: 1.1, broad: 0.66, name: 'SLIM' },
] as const

export function insideOf(): { stage: Stage; suits: Stage; spare: Stage; solids: Bare[] } {
  const q = new Stage().light(LIGHT)
  const solids: Bare[] = []
  const block = (x: number, z: number, w: number, d: number, high: number, low = F) => void solids.push({ kind: 'wall', outline: rect(x - w / 2, z - d / 2, w, d), low, high: low + high })
  const look = { wall: '#efe7d6', foot: '#8fbcc0', trim: '#3f6f78', ceiling: '#f7f2e6', floor: '#c9c3b8', dado: 3.4 }
  for (const id of ['front door', 'staff door', 'side door', 'way out', 'suit door']) q.room(room(id), { ...look, trim: APRICOT, foot: '#e9e1d0', floor: '#9aa3a8' })

  // ---------- the lobby
  const L = room('lobby')
  q.room(L, look)
  q.tiles(L.outline, F + 0.06, 2, (i, j) => ((i + j) % 2 ? '#d9d2c4' : '#c5d3d2'))
  // the counter, with a bell, a book, and a machine that makes coffee as if it was fuel
  q.box(10, 500, 13, 2.6, F, F + 3.3, TEAL); q.box(10, 500, 13.6, 3.2, F + 3.3, F + 3.6, WOOD); q.box(10, 501.32, 13, 0.1, F + 1.4, F + 1.8, APRICOT); block(10, 500, 13.6, 3.2, 3.6)
  q.drum(7, 500.6, 0.34, F + 3.6, F + 3.7, '#8a6a3c'); q.ball(7, F + 3.74, 500.6, 0.28, '#e8c25a', [1, 0.7, 1]); q.box(12, 500.5, 1.7, 1.2, F + 3.6, F + 3.72, '#fffaf0'); q.box(12.9, 500.5, 0.1, 1.2, F + 3.6, F + 3.78, '#c9542f')
  q.box(14.8, 499.8, 1.4, 1.2, F + 3.6, F + 5, '#dfe3e6'); q.light(undefined, true); q.box(14.8, 500.44, 1, 0.06, F + 3.95, F + 4.7, '#7fe0c0'); q.light(LIGHT)
  q.box(22.4, 506, 2.4, 9, F, F + 3, '#e9e1d0'); q.box(22.2, 506, 2.8, 9.4, F + 3, F + 3.25, WOOD); block(22.4, 506, 2.8, 9.4, 3.3)
  q.box(22.6, 508, 1.6, 2.2, F + 3.25, F + 6.2, '#c5523c'); q.box(21.7, 508, 0.3, 1.4, F + 4.9, F + 5.6, '#ffe2a0'); q.drum(21.7, 508, 0.32, F + 3.25, F + 4, '#5a3a26', 12)
  for (let i = 0; i < 6; i++) q.drum(22 + (i % 2) * 0.7, 503.4 + (i >> 1) * 0.8, 0.24, F + 3.25, F + 3.8, ['#fffaf0', APRICOT, TEAL][i % 3], 10)
  q.box(22.4, 505.6, 1.4, 1, F + 3.25, F + 3.5, '#d9a45a'); for (let i = 0; i < 4; i++) q.s.add(new T.TorusGeometry(0.22, 0.1, 6, 12).rotateX(PI / 2).translate(22 + (i % 2) * 0.6, F + 3.6, 505.4 + (i >> 1) * 0.5), paint(i % 2 ? '#e08aa0' : '#a8703c'), 60)
  // chairs for whoever is early, which is everybody
  for (let i = 0; i < 4; i++) { const z = 496 + i * 3.4; q.box(-19.6, z, 2.4, 2.6, F + 1.2, F + 1.6, i % 2 ? APRICOT : TEAL); q.box(-20.8, z, 0.4, 2.6, F + 1.6, F + 4, i % 2 ? APRICOT : TEAL); for (const s of [-1, 1]) q.box(-19.6, z + s, 2, 0.2, F, F + 1.2, STEEL) }
  block(-19.8, 501, 2.8, 13.4, 3.4)
  // the rocket once more, a hundred times as small, for whoever can't see it from here
  q.drum(-8, 507, 2.6, F, F + 1.4, '#e9e1d0', 24); q.drum(-8, 507, 2.7, F + 1.4, F + 1.6, APRICOT, 24); block(-8, 507, 4.4, 4.4, 1.6)
  q.drum(-8, 507, 0.62, F + 1.9, F + 5, WHITE, 18); q.drum(-8, 507, 0.63, F + 3.6, F + 4, APRICOT, 18); q.drum(-8, 507, 0.63, F + 5, F + 5.3, TEAL, 18); q.drum(-8, 507, 0.62, F + 5.3, F + 6.4, WHITE, 18); q.drum(-8, 507, 0.62, F + 6.4, F + 6.8, WHITE, 18, 0.42); q.drum(-8, 507, 0.42, F + 6.8, F + 7.3, '#e9b84a', 18); q.drum(-8, 507, 0.42, F + 7.3, F + 7.9, WHITE, 18); q.drum(-8, 507, 0.42, F + 7.9, F + 8.8, WHITE, 18, 0.05)
  q.drum(-8, 507, 0.5, F + 1.6, F + 1.95, '#7d848f', 14, 0.3); q.box(-9.5, 507, 0.8, 0.8, F + 1.6, F + 8.6, '#c5523c')
  // the wall of those who went
  for (let i = 0; i < 10; i++) { const x = -5 + (i % 5) * 4.6; photo(q, x, F + (i < 5 ? 9.3 : 6.2), 490, i) }
  write(q.s, 'EVERYBODY WHO WENT', 0.8, paint(DARK), (u, v) => [4.2 + u, F + 11.4 + v, 490.12])
  write(q.s, 'CREW ONLY', 0.62, paint(DARK), (u, v) => [-13 + u, F + 9.6 + v, 490.3])
  q.light(undefined, true); for (const [x, z] of [[-12, 503], [0, 508], [12, 508]]) q.box(x, z, 5, 1.6, F + 12.7, F + 12.98, '#fff3cf')
  q.light(LIGHT)

  // ---------- the corridor: pipes, a board with everything that could go wrong, a fire bucket
  const C = room('corridor')
  q.room(C, { ...look, wall: '#e6dfd0', foot: '#e0a878', trim: '#a8562f', floor: '#a9b2b4' })
  for (const [z, y, c] of [[473, 9.6, APRICOT], [473.9, 10, STEEL], [474.8, 9.7, TEAL]] as const) q.s.add(new T.CylinderGeometry(0.3, 0.3, 88, 8).rotateZ(PI / 2).translate(0, F + y, z), paint(c), 60)
  q.floor(rect(-43, 477, 86, 0.5), F + 0.07, APRICOT, false); q.floor(rect(-43, 481, 86, 0.5), F + 0.07, TEAL, false)
  q.quad([4, F + 3.6, 472.14], [18, F + 3.6, 472.14], [18, F + 8.6, 472.14], [4, F + 8.6, 472.14], '#2c4a48', true)
  write(q.s, 'DAYS SINCE SOMEBODY SAID', 0.5, paint('#e8f0e0'), (u, v) => [11 + u, F + 7.7 + v, 472.2]); write(q.s, 'IT WILL BE FINE', 0.8, paint('#ffe2a0'), (u, v) => [11 + u, F + 6.4 + v, 472.2]); write(q.s, '0', 1.7, paint('#ff9a7a'), (u, v) => [11 + u, F + 4.4 + v, 472.2])
  write(q.s, 'SUITS', 0.7, paint(DARK), (u, v) => [-33 + u, F + 9.4 + v, 472.3])
  write(q.s, 'RESTROOM', 0.6, paint(DARK), (u, v) => [30 + u, F + 8.6 + v, 472.2]); q.quad([33.6, F, 472.1], [26.4, F, 472.1], [26.4, F + 8, 472.1], [33.6, F + 8, 472.1], '#6b8f98', true); q.ball(27.4, F + 3.6, 472.3, 0.2, '#e8c25a')
  for (const [x, c] of [[40, '#d9503c'], [42.4, '#d9503c']] as const) q.drum(x, 473.6, 0.7, F, F + 1.6, c, 12, 0.85)
  q.box(-26, 484.6, 8, 1.8, F, F + 1.5, WOOD); block(-26, 484.6, 8, 1.8, 1.5)
  q.light(undefined, true); for (let i = 0; i < 6; i++) q.box(-36 + i * 14.4, 479, 6, 1, F + 10.7, F + 10.98, '#fff3cf')

  // ---------- the suits, twice: here, and in the mirror
  const s = new Stage().light({ lit: '#fffdf6', shade: '#a9a4c0' })
  const S = room('suits')
  s.room({ ...S, gaps: [...S.gaps, { edge: eastOf(S), from: MIRROR.z - MIRROR.half - 442, to: MIRROR.z + MIRROR.half - 442, top: MIRROR.high }] }, { wall: '#e8ecec', foot: '#c9d6d8', trim: TEAL, ceiling: '#f4f4f0', dado: 3, floor: '#d3dcde' })
  s.tiles(S.outline, F + 0.06, 2, (i, j) => ((i + j) % 2 ? '#e6e4dc' : '#d3dcde'))
  // the rail, on two posts
  const [x0, x1] = [RAIL.x[0] - 2.4, RAIL.x.at(-1)! + 2.4]
  for (const x of [x0, x1]) s.box(x, RAIL.z, 0.3, 0.3, F, F + 7.4, STEEL)
  s.s.add(new T.CylinderGeometry(0.12, 0.12, x1 - x0, 8).rotateZ(PI / 2).translate((x0 + x1) / 2, F + 7.3, RAIL.z), paint(STEEL), 60)
  solids.push({ kind: 'wall', outline: rect(x0, RAIL.z - 0.8, x1 - x0, 1.2), low: F, high: F + 7 })
  // over it the bowls
  s.box((x0 + x1) / 2, 443, x1 - x0, 1.8, F + 8.6, F + 8.8, '#dfe3e6')
  for (let i = 0; i < 5; i++) { s.drum(RAIL.x[i], 443, 0.7, F + 8.8, F + 9, '#dcd8cc', 14); s.ball(RAIL.x[i], F + 9.7, 443, 0.78, '#dff0f4') }
  const own = SUITS.findIndex((o) => o.name === 'SPARE')
  SUITS.forEach((o, i) => i !== own && suit(s, RAIL.x[i], RAIL.z, F + 6.9, o.tall, o.broad, o.name))
  // a chair to be dressed in, a bench with gloves, and a sewing machine for the last minute
  s.box(-20, 462, 3, 3, F, F + 1.7, '#5d6f7f'); s.box(-20, 463.6, 3, 0.5, F + 1.7, F + 5, '#5d6f7f'); for (const e of [-1, 1]) s.box(-20 + e * 1.7, 462, 0.4, 2.6, F + 1.7, F + 3, DARK); block(-20, 462.4, 3.6, 3.6, 4)
  s.box(-36, 466.6, 14, 2, F, F + 3, '#c9d6d8'); s.box(-36, 466.5, 14.4, 2.4, F + 3, F + 3.2, WOOD); block(-36, 466.5, 14.4, 2.4, 3.2)
  // the suit door comes out between them
  s.box(-22, 444, 6, 3, F + 2.8, F + 3.1, WOOD); for (const e of [-1, 1]) for (const d of [-1, 1]) s.box(-22 + e * 2.6, 444 + d, 0.3, 0.3, F, F + 2.8, STEEL); s.box(-22.4, 444, 2.2, 1, F + 3.1, F + 3.5, TEAL); s.box(-21.6, 444, 0.6, 0.9, F + 3.5, F + 4.7, TEAL); s.box(-22.4, 444, 2.2, 0.8, F + 4.5, F + 4.9, TEAL); block(-22, 444, 6, 3, 3.1)
  for (let i = 0; i < 5; i++) s.box(-40 + i * 2.2, 466.5, 0.9, 1.2, F + 3.2, F + 3.44, i % 2 ? WHITE : DARK)
  write(s.s, 'TO THE PAD', 0.7, paint(DARK), (u, v) => [-10 + u, F + 10.4 + v, 442.2])
  write(s.s, 'ONE SIZE FITS FEW', 0.62, paint(DARK), (u, v) => [RAIL.x[2] + u, F + 11.2 + v, 442.2])
  s.light(undefined, true); for (const [x, z] of [[-34, 452], [-20, 455], [-6, 452]]) s.box(x, z, 5, 1.8, F + 12.7, F + 12.98, '#fffbe8')
  const spare = new Stage().light({ lit: '#fffdf6', shade: '#a9a4c0' })
  suit(spare, RAIL.x[own], RAIL.z, F + 6.9, SUITS[own].tall, SUITS[own].broad, 'SPARE')
  return { stage: q, suits: s, spare, solids }
}
/** Which side of a room looks to the left: the one that runs along its right edge. */
function eastOf(r: Room) { const x = Math.max(...r.outline.map((p) => p[0])); return r.outline.findIndex((p, i) => p[0] === x && r.outline[(i + 1) % r.outline.length][0] === x) }
