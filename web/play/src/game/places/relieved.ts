/** The gate of Umbra, on the day after: it stands open, a path goes on behind it, and those who came out of it sit among the watch. See rules/story/sameroom.ts. */
import * as T from 'three'
import type { startSound } from '@/engine/sound/sound'
import { bar, thing } from '@/scene/space/surface'
import { lit, pick, type Stage } from './towns'
import { chair, dish, guest, loaf, sitting, walking } from '@/scene/kit/coats'
import { can } from '@/scene/kit/exoparts'
import { box, type Draw, paint, Pile, poly, posed, say, troupe } from '@/scene/kit/kit'

const [WOOD, OAK, DARK, INK, CREAM, LAMP, STEEL] = ['#7a4a34', '#8c5a3e', '#57393a', '#2a1420', '#fff3d6', '#ffd27a', '#aab3bc'].map(paint)
const [NIGHT, DUSK, HILL, HILL2, WAY] = ['#1c1c44', '#4b3a6b', '#2b3157', '#232748', '#8a80a6'].map(paint)

export function relieved(s: Stage, sound: ReturnType<typeof startSound>, { H, ARCH, R, ON, HANG }: { /** How high the floor is. */ H: number; /** Where the arch begins, and how wide half of it is. */ ARCH: number; R: number; /** The face of the gate, and the wall with the window in it. */ ON: number; HANG: number }) {
  // what is behind it is far away, and painted that way: a night, hills, and one light after the other
  const z = ON - 0.34
  const inside = (y: number) => (y <= ARCH ? R - 0.05 : Math.sqrt(Math.max(0, (R - 0.05) ** 2 - (y - ARCH) ** 2)))
  s.put(lit((q) => {
    const band = (y0: number, y1: number, c: T.Color) => { for (let i = 0; i < 8; i++) { const [a, b] = [i, i + 1].map((k) => y0 + ((y1 - y0) * k) / 8); poly(q, [[-inside(a), a, z], [inside(a), a, z], [inside(b), b, z], [-inside(b), b, z]], c, false) } }
    band(H, H + 5.4, HILL); band(H + 5.4, H + 7.4, DUSK); band(H + 7.4, ARCH + R - 0.1, NIGHT)
    for (const [x, w, h, c] of [[-4.6, 2.3, 2, HILL2], [4.4, 2.5, 1.6, HILL2], [0.6, 2.4, 1.1, HILL]] as const) poly(q, Array.from({ length: 13 }, (_, i) => { const a = (i / 12) * Math.PI; return [x + Math.cos(a) * w, H + 5.3 + Math.sin(a) * h, z - 0.03] as [number, number, number] }), c, false)
    const p = new T.CatmullRomCurve3(([[0, H, 4.2], [0.6, H + 1.7, 2.5], [-0.9, H + 3, 1.4], [0.6, H + 4.1, 0.75], [-0.1, H + 5.2, 0.22]] as const).map((c) => new T.Vector3(...c))).getPoints(32).map((c) => c.toArray())
    for (let i = 1; i < p.length; i++) poly(q, [[p[i - 1][0] - p[i - 1][2], p[i - 1][1], z - 0.05], [p[i - 1][0] + p[i - 1][2], p[i - 1][1], z - 0.05], [p[i][0] + p[i][2], p[i][1], z - 0.05], [p[i][0] - p[i][2], p[i][1], z - 0.05]], WAY, false)
    for (const [x, y, k] of [[3.9, H + 1.7, 1], [-2.9, H + 3, 0.62], [1.9, H + 4.1, 0.38], [-0.5, H + 5.2, 0.2]]) { bar(q, [x, y, z - 0.08], [x, y + 3.4 * k, z - 0.08], 0.16 * k + 0.03, INK); q.add(new T.SphereGeometry(0.42 * k, 10, 7).scale(1, 1, 0.3).translate(x, y + 3.6 * k, z - 0.1), LAMP, 60) }
    for (let i = 0; i < 22; i++) { const [x, y] = [((i * 37) % 100) / 9 - 5.5, H + 8.4 + ((i * 53) % 60) / 10]; if (Math.abs(x) < inside(y) - 0.4) { const r = i % 4 ? 0.08 : 0.14; poly(q, [[x - r, y, z - 0.06], [x, y - r, z - 0.06], [x + r, y, z - 0.06], [x, y + r, z - 0.06]], CREAM, false) } }
  }), 0, 0)
  // both halves of it, back against the wall, and what was across it
  s.put(thing((q) => {
    for (const k of [-1, 1]) for (let i = 0; i < 5; i++) { const x = k * (9.4 + i * 1.36); const y = ARCH + Math.sqrt(Math.max(0, R * R - (i * 1.4 + 0.7) ** 2)) * 0.9; box(q, x - 0.64, H + 0.3, ON - 2.75, 1.28, (i < 4 ? y : ARCH + 1.6) - H - 0.3, 0.45, i % 2 ? WOOD : OAK) }
    for (const k of [-1, 1]) for (const y of [H + 2.4, H + 6.4]) box(q, k > 0 ? 8.8 : -15.6, y, ON - 2.95, 6.8, 1, 0.2, DARK)
    bar(q, [-24.6, H + 0.4, ON - 0.6], [-17.2, H + 0.4, ON - 1.4], 0.8, WOOD)
    box(q, -3, H, ON - 5.2, 6, 0.1, 2.6, paint('#7a4a3a'))
  }), 0, 0)
  // a table that was carried up all those stairs
  const at = { x: -15.6, z: HANG + 11.6 }
  const table: Draw = (q) => { for (let i = 0; i < 3; i++) box(q, -5.4, 2.65, -2 + i * 1.34, 10.8, 0.3, 1.3, i === 1 ? OAK : WOOD); for (const x of [-4.6, 4.2]) for (const v of [-1.6, 1.3]) box(q, x, 0, v, 0.4, 2.65, 0.4, DARK); can(q, 0.2, 2.95, 0, 1.1, 1.3, STEEL, 16); can(q, 0.2, 4.25, 0, 1.16, 0.12, STEEL, 16) }
  const seats = [[-3.1, 3.6, 0], [3.1, 3.6, 0], [-3.1, -3.6, Math.PI], [3.1, -3.6, Math.PI]] as const
  const set = new Pile().put(table, at.x, H, at.z).put(loaf, at.x + 1.9, H + 2.95, at.z + 0.1, 0.4).put((q) => dish(q, [0, 0, 0]), at.x + 2.9, H + 2.95, at.z - 1.5)
  seats.forEach(([x, v, turn], i) => set.put(chair(i + 1), at.x + x, H, at.z + v, turn))
  set.build(s.root, { near: [60, 200], far: [200, 700] })
  s.wall(at.x, at.z, 11.4, 9.6, H + 3.4, 0, H - 2)
  const live = troupe(s.root, 7)
  const sat = [6, 1, 10].map((n, i) => ({ i: live.add(posed(sitting(guest(n), 0), sitting(guest(n), 1))), seat: seats[i] }))
  // and some who are on their feet: at the window, where everybody stands
  const up = ([[0, -0.6, HANG + 3.2, 0], [8, 6.9, HANG + 3.3, 0.1], [11, 5.2, ON - 7, 1.9]] as const).map(([n, x, v, yaw]) => ({ i: live.add(posed(walking(guest(n), 0))), x, z: v, yaw }))
  for (const o of up) s.wall(o.x, o.z, 1.8, 1.8, H + 5, 0, H - 2)
  s.turns.push((_, time) => {
    for (const { i, seat: [x, v, turn] } of sat) live.set(i, at.x + x, H, at.z + v, turn, 1, 0.5 + 0.5 * Math.sin(time * 0.5 + i * 2))
    for (const o of up) live.set(o.i, o.x, H, o.z, o.yaw + Math.sin(time * 0.27 + o.i) * 0.09, 1)
    live.moved()
  })
  live.build()
  s.act(at.x + 2, at.z + 6, 5, 'E: have some soup', () => { sound.munch(); say(pick(['It is the one from the Layover. Somebody has put salt in it', 'Somebody moves over. A knight passes you the bread, and has to be shown how'])) })
  s.act(0, ON - 5, 4.6, 'E: look through the gate', () => say(pick(['A path, and a light at every bend. A long way off somebody is seeing to one of them', 'It is dark out there, all by itself. Two knights stand next to you and cannot get enough of it'])))
}
