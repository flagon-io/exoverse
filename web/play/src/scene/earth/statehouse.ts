/**
 * The hall of a capitol, over its counter: a rotunda with galleries, four wings, the front door and the stairs down. Its measures are in
 * rules/places/capitol.ts. What it is made of, and what is over the rotunda, comes out of the file of the building in content/capitals.
 */
import * as T from 'three'
import type { Building } from '@/rules/earth/capitals'
import { highOf } from '@/rules/earth/capitals'
import { LONG, type Piece } from '@/rules/earth/stateflags'
import { rect, turned } from '@/rules/home/house'
import type { Point } from '@/rules/home/plan'
import { at, CHAMBER, FLIGHT, HALL, OFFICES, overOf, PILLARS, ROOM, STATUES } from '@/rules/places/capitol'
import { made } from '@/engine/paint/finishes'
import { write } from '@/engine/paint/letters'
import type { Corner, Solid } from '@/engine/paint/solid'
import { box, paint } from '@/scene/kit/kit'
import { bar } from '@/scene/space/surface'

const SIDES = 32
const quad = (q: Solid, a: Corner, b: Corner, c: Corner, d: Corner, color: T.Color) => q.triangles([a, b, c, a, c, d], color)
const ringAt = (k: number, far: number, y: number): Corner => { const [x, z] = at((k / SIDES) * 360, far); return [x, y, z] }
/** Whether one of the 32 pieces of the wall is the way into a wing. */
const open = (k: number) => ((k + 2) % 8 + 8) % 8 < 4
const [BRASS, INK, WOOD, IRON, GLASS] = ['#e0ad3c', '#2c2733', '#7c4d33', '#4a4f5c', '#cfeaf6'].map((c, i) => (i === 2 ? made('wood', c, { wear: 1 }) : paint(c)))

/** A flag as cloth that hangs a little: its lower corner at the pole at from, along the way it blows, so high. It reads the same from both sides of the pole's. */
export function drawFlag(q: Solid, flag: Piece[], from: Corner, along: Corner, high: number, out: Corner, sag = 0.05) {
  const spot = (x: number, y: number, lift: number): Corner => {
    const wave = Math.sin(x * 7 + y * 1.2) * sag * high * Math.min(1, x * 2) + lift
    return [0, 1, 2].map((i) => from[i] + along[i] * x * high + (i === 1 ? y * high : 0) + out[i] * wave) as Corner
  }
  flag.forEach((s, i) => {
    const lift = (i + 1) * 0.012
    if ('t' in s) return write(q, s.t, s.h, paint(s.c), (u, v) => spot(s.x + u, s.y + v, lift + 0.01))
    // in strips, so that it can wave
    const n = Math.max(1, Math.ceil((Math.max(...s.p.map((p) => p[0])) - Math.min(...s.p.map((p) => p[0]))) / 0.15))
    const x0 = Math.min(...s.p.map((p) => p[0]))
    const w = (Math.max(...s.p.map((p) => p[0])) - x0) / n
    for (let k = 0; k < n; k++) {
      const part = cut(cut(s.p, x0 + k * w, 1), x0 + (k + 1) * w, -1)
      if (part.length < 3) continue
      for (const [a, b, c] of T.ShapeUtils.triangulateShape(part.map(([x, y]) => new T.Vector2(x, y)), [])) q.triangles([part[a], part[b], part[c]].map(([x, y]) => spot(x, y, lift)), paint(s.c))
    }
  })
}
/** What is left of an outline to one side of a line straight up. */
function cut(p: Point[], x: number, side: 1 | -1): Point[] {
  const out: Point[] = []
  p.forEach((a, i) => {
    const b = p[(i + 1) % p.length]
    const [u, v] = [(a[0] - x) * side, (b[0] - x) * side]
    if (u >= 0) out.push(a)
    if (u > 0 !== v > 0 && u !== v) { const k = u / (u - v); if (k > 0 && k < 1) out.push([x, a[1] + (b[1] - a[1]) * k]) }
  })
  return out.filter((a, i) => { const b = out[(i + 1) % out.length]; return Math.hypot(a[0] - b[0], a[1] - b[1]) > 1e-5 })
}

/** A wing by its own measures: u to the right of whoever walks away from the middle, d how far off. */
type Wing = { way: number; end: number }
const WINGS: Record<'north' | 'east' | 'south' | 'west', Wing> = { north: { way: 0, end: HALL.north }, east: { way: 90, end: HALL.east }, south: { way: 180, end: HALL.south }, west: { way: 270, end: HALL.west } }
const inWing = ({ way }: Wing, u: number, d: number): Point => { const a = (way * Math.PI) / 180; return [Math.round((Math.sin(a) * d + Math.cos(a) * u) * 1e4) / 1e4, Math.round((-Math.cos(a) * d + Math.sin(a) * u) * 1e4) / 1e4] }

export type Hall = { building: Pick<Building, 'style' | 'stone' | 'dome' | 'high' | 'wide' | 'deep'>; color: T.Color; name: string; city: string; flag: Piece[]; second: Piece[]; /** The one over the stairs. */ large: Piece[]; /** Whether it is night outside. */ night: boolean }
export function drawHall(h: Hall) {
  const b = h.building
  const over = overOf(b.style, highOf(b as Building))
  const stone = made('ashlar', b.stone ?? '#e6e1d5', { size: 3 })
  const [pale, dark, mid] = [paint(b.stone ?? '#e6e1d5').lerp(paint('#ffffff'), 0.5), paint(b.stone ?? '#e6e1d5').multiplyScalar(0.62), paint(b.stone ?? '#e6e1d5').multiplyScalar(0.8)]
  const [light, veined] = [paint('#efe6d2'), paint('#cdbfa4')]
  const deep = h.color.clone().multiplyScalar(0.72)
  const Y = HALL.y
  const top = Y + HALL.high

  const pane = h.night ? paint('#3a4a86') : GLASS
  const house = (q: Solid) => {
    // ---------- the floor of the rotunda, around the glass ----------
    const rings = [ROOM.glass, 9.6, 16, 17.2, 25, 33, HALL.wall]
    for (let i = 1; i < rings.length; i++) for (let k = 0; k < SIDES; k++) quad(q, ringAt(k, rings[i - 1], Y), ringAt(k + 1, rings[i - 1], Y), ringAt(k + 1, rings[i], Y), ringAt(k, rings[i], Y), i === 1 ? BRASS : i === 3 ? h.color : (k >> 1) % 2 === i % 2 ? light : veined)
    for (const r of rings.slice(0, -1)) q.line(...Array.from({ length: SIDES + 1 }, (_, k): Corner => ringAt(k, r, Y + 0.02)))
    for (let k = 0; k < SIDES; k++) quad(q, ringAt(k, ROOM.glass, ROOM.top), ringAt(k + 1, ROOM.glass, ROOM.top), ringAt(k + 1, ROOM.glass, Y), ringAt(k, ROOM.glass, Y), IRON)

    // ---------- its wall, with a gallery, windows and a frieze ----------
    const R: number = HALL.wall
    for (let k = 0; k < SIDES; k++) {
      const gate = open(k)
      const face = (y0: number, y1: number, c: T.Color, r = R) => quad(q, ringAt(k, r, Y + y0), ringAt(k + 1, r, Y + y0), ringAt(k + 1, r, Y + y1), ringAt(k, r, Y + y1), c)
      if (!gate) { face(0, 3.6, dark, R - 0.3); quad(q, ringAt(k, R - 0.3, Y + 3.6), ringAt(k + 1, R - 0.3, Y + 3.6), ringAt(k + 1, R, Y + 3.6), ringAt(k, R, Y + 3.6), pale); face(3.6, HALL.high, stone) }
      face(HALL.high, over.wall, stone)
      // the frieze, with a cornice under it and one over it
      face(HALL.high, HALL.high + 3.6, h.color, R - 0.4)
      for (const y of [HALL.high - 0.5, HALL.high + 3.6]) { face(y, y + 0.7, pale, R - 1.1); for (const e of [0, 0.7]) quad(q, ringAt(k, R - 1.1, Y + y + e), ringAt(k + 1, R - 1.1, Y + y + e), ringAt(k + 1, R, Y + y + e), ringAt(k, R, Y + y + e), pale) }
      // up there, a window with a round top in every second piece, for as many floors as there are
      for (let y = HALL.high + 7; y + 10 < over.wall; y += 15) {
        if (k % 2 === 0) { bar(q, ringAt(k + 0.06, R - 0.3, Y + y - 1), ringAt(k + 0.06, R - 0.3, Y + y + 9.5), 0.5, pale); continue }
        const [m, w] = [k + 0.5, 0.33]
        const arch: Corner[] = Array.from({ length: 9 }, (_, i) => { const a = (i / 8) * Math.PI; return ringAt(m + Math.cos(a) * w, R - 0.2, Y + y + 6 + Math.sin(a) * 2.2) })
        const c = ringAt(m, R - 0.2, Y + y + 6)
        for (let i = 0; i < 8; i++) q.triangles([c, arch[i], arch[i + 1]], pane)
        quad(q, ringAt(m - w, R - 0.2, Y + y), ringAt(m + w, R - 0.2, Y + y), ringAt(m + w, R - 0.2, Y + y + 6), ringAt(m - w, R - 0.2, Y + y + 6), pane)
        q.line(ringAt(m + w, R - 0.3, Y + y), ...arch.map((p): Corner => p), ringAt(m - w, R - 0.3, Y + y), ringAt(m + w, R - 0.3, Y + y))
        q.line(ringAt(m, R - 0.3, Y + y), ringAt(m, R - 0.3, Y + y + 8.2))
        bar(q, ringAt(m - w - 0.08, R - 0.5, Y + y - 0.3), ringAt(m + w + 0.08, R - 0.5, Y + y - 0.3), 0.6, pale)
      }
      face(over.wall - 1.6, over.wall, pale, R - 0.9)
      // a rail on the cornice, which makes a gallery of it
      bar(q, ringAt(k, R - 1, Y + HALL.high + 7), ringAt(k + 1, R - 1, Y + HALL.high + 7), 0.34, BRASS)
      for (const e of [0, 0.25, 0.5, 0.75]) bar(q, ringAt(k + e, R - 1, Y + HALL.high + 4.3), ringAt(k + e, R - 1, Y + HALL.high + 7), 0.16, IRON)
    }
    for (const y of [3.6, over.wall - 1.6, over.wall]) q.line(...Array.from({ length: SIDES + 1 }, (_, k): Corner => ringAt(k, R - 1, Y + y)).filter((_, k) => y > 4 || !open(k)))
    const around = (way: number, y: number) => (u: number, v: number): Corner => { const a = way + (u / (R - 0.8)) * (180 / Math.PI); const [x, z] = at(a, R - 0.8); return [x, Y + y + v, z] }
    const long = (t: string, most: number) => Math.min(2, most / t.length)
    write(q, h.name.toUpperCase(), long(h.name, 34), pale, around(0, HALL.high + 1.85))
    write(q, h.city.toUpperCase(), long(h.city, 30), pale, around(90, HALL.high + 1.85))
    write(q, 'MIND THE ECHO', 1.8, pale, around(180, HALL.high + 1.85))
    write(q, 'MIND THE ROPE', 1.8, pale, around(270, HALL.high + 1.85))

    // ---------- columns around it, and what somebody in bronze stands on ----------
    for (const [x, z] of PILLARS) {
      q.add(new T.CylinderGeometry(2.1, 2.1, 1, 16).translate(x, Y + 0.5, z), dark, 40)
      q.add(new T.CylinderGeometry(1.25, 1.5, HALL.high - 3, 16).translate(x, Y + 1 + (HALL.high - 3) / 2, z), pale, 40)
      q.add(new T.CylinderGeometry(2.1, 1.3, 1.4, 16).translate(x, Y + HALL.high - 1.3, z), BRASS, 40)
      box(q, x - 2, Y + HALL.high - 0.6, z - 2, 4, 0.8, 4, pale)
    }
    for (const [i, [x, z]] of STATUES.entries()) { q.prism(rect(-2, -2, 4, 4).map((p) => turned(x, z, 45 + i * 90, p)), Y, Y + 0.7, dark); q.prism(rect(-1.5, -1.5, 3, 3).map((p) => turned(x, z, 45 + i * 90, p)), Y + 0.7, Y + 4, mid) }

    // ---------- the wings ----------
    for (const [id, wing] of Object.entries(WINGS) as [keyof typeof WINGS, Wing][]) {
      const p = (u: number, d: number, y: number): Corner => { const [x, z] = inWing(wing, u, d); return [x, Y + y, z] }
      const part = (u: number, d: number, w: number, l: number, y0: number, y1: number, c: T.Color, side = c, inked = true) => q.prism([[u, d], [u + w, d], [u + w, d + l], [u, d + l]].map(([a, e]) => inWing(wing, a, e)), Y + y0, Y + y1, c, side, inked)
      const H = HALL.half
      // floor and ceiling, from the arc on, in slabs of two kinds
      const arc = (u: number) => Math.sqrt(R * R - u * u)
      const us = [-H, -FLIGHT.half, 0, FLIGHT.half, H]
      const holed = (u0: number, d0: number, d1: number) => id === 'east' && Math.abs(u0 + 0.01) < FLIGHT.half && u0 < FLIGHT.half && d0 >= FLIGHT.hole - 0.01 && d1 <= FLIGHT.to + 0.01
      const ds = [36, ...Array.from({ length: 20 }, (_, i) => 36 + (i + 1) * 4.25).filter((d) => d < wing.end - 1), wing.end]
      if (id === 'east') { ds.push(FLIGHT.hole, FLIGHT.to); ds.sort((a, c) => a - c) }
      for (let i = 1; i < us.length; i++) {
        const [u0, u1] = [us[i - 1], us[i]]
        quad(q, p(u0, arc(u0), 0), p(u1, arc(u1), 0), p(u1, 36, 0), p(u0, 36, 0), light)
        quad(q, p(u0, arc(u0), HALL.high), p(u1, arc(u1), HALL.high), p(u1, wing.end, HALL.high), p(u0, wing.end, HALL.high), pale)
        for (let j = 1; j < ds.length; j++) if (!holed(u0, ds[j - 1], ds[j])) quad(q, p(u0, ds[j - 1], 0), p(u1, ds[j - 1], 0), p(u1, ds[j], 0), p(u0, ds[j], 0), (i + j) % 2 ? light : veined)
      }
      for (const u of [-FLIGHT.half - 1.4, FLIGHT.half + 1.4]) quad(q, p(u - 0.4, 34, 0.02), p(u + 0.4, 34, 0.02), p(u + 0.4, wing.end, 0.02), p(u - 0.4, wing.end, 0.02), h.color)
      for (const s of [-1, 1]) {
        quad(q, p(s * H, arc(H), 3.6), p(s * H, wing.end, 3.6), p(s * H, wing.end, HALL.high), p(s * H, arc(H), HALL.high), stone)
        quad(q, p(s * (H - 0.3), arc(H), 0), p(s * (H - 0.3), wing.end, 0), p(s * (H - 0.3), wing.end, 3.6), p(s * (H - 0.3), arc(H), 3.6), dark)
        q.line(p(s * (H - 0.32), arc(H), 3.6), p(s * (H - 0.32), wing.end, 3.6))
        q.line(p(s * (H - 0.32), arc(H), 0.03), p(s * (H - 0.32), wing.end, 0.03))
        part(s * H - 0.9, arc(H) - 0.9, 1.8, 1.8, 0, HALL.high - 0.5, pale)
        for (let d = 37; d < wing.end; d += 14) { part(s * H - (s > 0 ? 1 : 0), d - 1, 1, 2, 0, HALL.high - 1.5, pale); part(s * H - (s > 0 ? 1.5 : 0), d - 1.3, 1.5, 2.6, HALL.high - 1.5, HALL.high - 0.4, BRASS) }
      }
      for (let d = 37; d < wing.end; d += 14) part(-H, d - 0.7, H * 2, 1.4, HALL.high - 1, HALL.high, mid, mid)
      quad(q, p(-H, wing.end, 0), p(H, wing.end, 0), p(H, wing.end, HALL.high), p(-H, wing.end, HALL.high), stone)
      // the doors, all of them shut
      for (const o of OFFICES) if (o.wing === id) {
        const s = o.side
        const flat = (d0: number, d1: number, y0: number, y1: number, out: number, c: T.Color) => part(s > 0 ? H - out : -H, d0, out, d1 - d0, y0, y1, c)
        flat(o.far - 3.1, o.far + 3.1, 0, 9.6, 0.6, pale); flat(o.far - 2.4, o.far + 2.4, 0.1, 8.6, 0.8, WOOD); flat(o.far - 3.6, o.far + 3.6, 9.6, 10.4, 1.1, pale)
        for (const [a, e] of [[-1.9, -0.2], [0.2, 1.9]]) for (const [y0, y1] of [[1, 3.6], [4.4, 7.8]]) flat(o.far + a, o.far + e, y0, y1, 0.9, WOOD.clone().multiplyScalar(0.84))
        const [x, , z] = p(s * (H - 1.1), o.far + 1.9, 0); q.add(new T.SphereGeometry(0.2, 10, 8).translate(x, Y + 4, z), BRASS, 60)
      }
      if (id === 'south') {
        // three front doors of glass, in one frame as wide as the wing
        part(-H, wing.end - 1, 2.5, 1, 0, HALL.high, pale); part(H - 2.5, wing.end - 1, 2.5, 1, 0, HALL.high, pale); part(-H, wing.end - 1, H * 2, 1, 13.4, HALL.high, pale)
        for (const u of [-10.5, -3.8, 3.2, 9.9]) part(u, wing.end - 1, 0.6, 0.8, 0, 13.4, BRASS)
        part(-10.5, wing.end - 1, 21, 0.8, 9, 9.6, BRASS)
        for (const u of [-7, -0.3, 6.5]) { part(u, wing.end - 1, 0.5, 0.8, 0, 9, BRASS); for (const e of [-0.7, 0.9]) part(u + e, wing.end - 1.3, 0.24, 0.3, 3, 5.6, INK) }
        part(-8, wing.end - 9, 16, 7, 0, 0.1, deep)
      }
      if (id === 'north') {
        // the way into where they vote
        part(-7, wing.end - 1.4, 14, 1.4, 0, 12.6, pale); part(-5.4, wing.end - 1.7, 10.8, 1.7, 0.1, 11, WOOD)
        for (const u of [-5, -2.5, 0.3, 2.8]) for (const [y0, y1] of [[1, 4.4], [5.2, 10]]) part(u, wing.end - 1.9, 2.2, 0.3, y0, y1, WOOD.clone().multiplyScalar(0.84))
        part(-0.1, wing.end - 1.95, 0.2, 0.3, 0.1, 11, INK)
        for (const s of [-1, 1]) part(s * 0.7 - 0.15, wing.end - 2.3, 0.3, 0.5, 4, 6.4, BRASS)
        q.triangles([p(-7.6, wing.end - 1.6, 12.6), p(7.6, wing.end - 1.6, 12.6), p(0, wing.end - 1.6, 15.4)], pale)
        q.line(p(-7.6, wing.end - 1.65, 12.6), p(7.6, wing.end - 1.65, 12.6), p(0, wing.end - 1.65, 15.4), p(-7.6, wing.end - 1.65, 12.6))
        write(q, 'THE CHAMBER', 0.9, INK, (u, v) => p(u, wing.end - 1.7, 13.4 + v))
      }
      if (id === 'west') {
        // stairs up, with a runner, and a rope in front of them
        for (let i = 0; i < 10; i++) { part(-H + 2, 46 + i * 1.3, H * 2 - 4, 1.35, 0, (i + 1) * 0.75, i % 2 ? pale : light, mid); part(-4, 46 + i * 1.3 - 0.06, 8, 1.3, (i + 1) * 0.75 - 0.72, (i + 1) * 0.75 + 0.05, h.color, deep, false) }
        part(-H + 2, 59, H * 2 - 4, wing.end - 59, 0, 7.5, light, mid)
        for (const s of [-1, 1]) { part(s > 0 ? H - 2 : -H, 45, 2, wing.end - 45, 0, 3.4, mid); bar(q, p(s * (H - 1.6), 46, 3.6), p(s * (H - 1.6), 59, 11), 0.4, BRASS); part(s * (H - 1.5) - 0.9, 44.4, 1.8, 1.8, 0, 5, pale); const [x, , z] = p(s * (H - 1.5), 45.3, 0); q.add(new T.SphereGeometry(0.9, 14, 10).translate(x, Y + 5.8, z), BRASS, 60) }
        part(-3, wing.end - 0.6, 6, 0.6, 7.5, 14.6, pale); part(-2.3, wing.end - 0.8, 4.6, 0.8, 7.5, 14, WOOD)
        const posts = [-9, -3, 3, 9]
        posts.forEach((u) => { const [x, , z] = p(u, HALL.rope + 0.4, 0); q.add(new T.CylinderGeometry(0.16, 0.6, 3.4, 12).translate(x, Y + 1.7, z), BRASS, 40); q.add(new T.SphereGeometry(0.3, 10, 8).translate(x, Y + 3.5, z), BRASS, 60) })
        posts.slice(1).forEach((u, i) => { const a = posts[i]; for (let k = 0; k < 6; k++) { const y = (e: number) => 3 - Math.sin(e * Math.PI) * 0.9; bar(q, p(a + (u - a) * (k / 6), HALL.rope + 0.4, y(k / 6)), p(a + (u - a) * ((k + 1) / 6), HALL.rope + 0.4, y((k + 1) / 6)), 0.34, h.color) } })
      }
      if (id === 'east') {
        // a rail around the hole, and a large flag at the end of it
        for (const s of [-1, 1]) {
          const u = s * (FLIGHT.half + 0.3)
          bar(q, p(u, FLIGHT.hole - 0.3, 3.3), p(u, FLIGHT.to, 3.3), 0.4, BRASS)
          for (let d = FLIGHT.hole; d <= FLIGHT.to; d += 1.35) bar(q, p(u, d, 0), p(u, d, 3.2), 0.2, IRON)
          part(u - 0.6, FLIGHT.to - 0.6, 1.2, 1.2, 0, 3.9, pale)
        }
        bar(q, p(-FLIGHT.half - 0.3, FLIGHT.hole - 0.3, 3.3), p(FLIGHT.half + 0.3, FLIGHT.hole - 0.3, 3.3), 0.4, BRASS)
        for (let u = -FLIGHT.half; u <= FLIGHT.half; u += 1.25) bar(q, p(u, FLIGHT.hole - 0.3, 0), p(u, FLIGHT.hole - 0.3, 3.2), 0.2, IRON)
        quad(q, p(-FLIGHT.half, FLIGHT.hole, -1.6), p(FLIGHT.half, FLIGHT.hole, -1.6), p(FLIGHT.half, FLIGHT.hole, 0), p(-FLIGHT.half, FLIGHT.hole, 0), mid)
        part(-9.3, wing.end - 0.5, 18.6, 0.5, 2.4, 14.4, WOOD)
      }
    }
    // ---------- the stairs down, and the walls on both sides of them ----------
    const { from, to, half, steps } = FLIGHT
    const [run, rise] = [(to - from) / steps, Y / steps]
    for (let i = 0; i < steps; i++) q.prism(rect(from + i * run, -half, run + 0.02, half * 2), Math.max(0, (i - 1) * rise), (i + 1) * rise, i % 2 ? light : veined, mid)
    for (const s of [-1, 1]) {
      quad(q, [from, 0, s * half], [to, 0, s * half], [to, Y, s * half], [from, Y, s * half], stone)
      bar(q, [from, 3.2, s * (half - 0.4)], [to, 3.2 + Y, s * (half - 0.4)], 0.26, BRASS)
    }
    // ---------- flags: two on poles at the chamber, and the large one over the stairs ----------
    for (const [s, flag] of [[-1, h.second], [1, h.flag]] as const) {
      const [x, z] = [s * 10, CHAMBER[1] + 4]
      q.add(new T.CylinderGeometry(0.9, 1.1, 0.5, 14).translate(x, Y + 0.25, z), BRASS, 40)
      bar(q, [x, Y + 0.4, z], [x, Y + 13, z], 0.24, BRASS)
      q.add(new T.SphereGeometry(0.34, 10, 8).translate(x, Y + 13.2, z), BRASS, 60)
      drawFlag(q, flag, [s > 0 ? x - 5.9 : x, Y + 8.6, z + 0.2], [1, 0, 0], 3.9, [0, 0, 1], 0.05)
    }
    drawFlag(q, h.large, [HALL.east - 0.9, Y + 3, -(LONG * 10.8) / 2], [0, 0, 1], 10.8, [-1, 0, 0], 0)
  }

  // ---------- what closes the rotunda. By itself, as it has lights of its own ----------
  const shine = (q: Solid) => {
    const R: number = HALL.wall
    const [low, high] = [Y + over.wall, Y + over.top]
    const cap = paint('#f4e6c2')
    const tint = h.color.clone().lerp(cap, 0.25)
    const sky = (k: number) => (h.night ? paint('#141b45').lerp(paint('#2c3a78'), k) : paint('#8fd0f5').lerp(paint('#dff3ff'), k))
    if (over.of === 'dome' || over.of === 'vault') {
      const pointed = over.of === 'vault'
      const rows = 7
      const spot = (k: number, j: number): Corner => { const t = (j / rows) * (Math.PI / 2); const r = pointed ? R * (1 - (j / rows) ** 1.7) : R * Math.cos(t); return ringAt(k, r, pointed ? low + (high - low) * Math.pow(j / rows, 0.75) : low + (high - low) * Math.sin(t)) }
      for (let k = 0; k < SIDES; k++) for (let j = 0; j < rows; j++) {
        const rib = k % 4 === 0
        const side = 0.84 + 0.12 * Math.cos((k / SIDES) * Math.PI * 2)
        const c = (rib ? cap.clone() : (k + j) % 2 ? tint.clone() : cap.clone().lerp(h.color, 0.12)).multiplyScalar(side - j * 0.015)
        const [a, e, f, g] = [spot(k, j), spot(k + 1, j), spot(k + 1, j + 1), spot(k, j + 1)]
        quad(q, a, e, f, g, c)
        if (rib) q.line(a, g)
      }
      // the eye at the top, with the day in it
      const eye = ringAt(0, 5, high - 1)[1]
      if (!pointed) for (let k = 0; k < SIDES; k++) { q.triangles([[0, eye - 1.4, 0], ringAt(k, 6, eye - 1.4), ringAt(k + 1, 6, eye - 1.4)], sky(0.7)); bar(q, ringAt(k, 6, eye - 1.4), ringAt(k + 1, 6, eye - 1.4), 0.7, BRASS) }
    } else if (over.of === 'cone') {
      for (let k = 0; k < SIDES; k++) { quad(q, ringAt(k, R, low), ringAt(k + 1, R, low), ringAt(k + 1, 9, high), ringAt(k, 9, high), k % 2 ? cap : tint); q.triangles([[0, high, 0], ringAt(k, 9, high), ringAt(k + 1, 9, high)], sky(0.5)) }
    } else {
      const wide = over.of === 'flat' ? 14 : R
      for (let k = 0; k < SIDES; k++) {
        if (over.of === 'flat') quad(q, ringAt(k, R, low), ringAt(k + 1, R, low), ringAt(k + 1, wide, low), ringAt(k, wide, low), k % 2 ? cap : cap.clone().multiplyScalar(0.94))
        // open to the sky, which is far off, or glass with the sky right over it
        const y = over.of === 'sky' ? low + 160 : high
        const far = over.of === 'sky' ? 220 : wide
        if (over.of === 'sky') quad(q, ringAt(k, far, low), ringAt(k + 1, far, low), ringAt(k + 1, far, y), ringAt(k, far, y), sky(0.9))
        q.triangles([[0, y, 0], ringAt(k, far, y), ringAt(k + 1, far, y)], sky(0.25))
        if (over.of !== 'sky' && k % 2 === 0) bar(q, [0, y - 0.3, 0], ringAt(k, far, y - 0.3), 0.5, IRON)
      }
      if (over.of === 'sky') for (const [x, z, r] of [[-20, -60, 16], [4, -72, 22], [60, 20, 20], [-70, 40, 18]] as const) for (const [a, k] of [[0, 1], [r * 0.9, 0.7], [-r * 0.8, 0.6]] as const) q.add(new T.SphereGeometry(r * k, 12, 8).scale(1, 0.4, 1).translate(x + a, low + 110, z), paint(h.night ? '#3a467f' : '#ffffff'), 90)
    }
    // the day outside of the front doors, and lamps along the walls
    const z = HALL.south - 0.1
    for (const [a, b2] of [[-10, -3.8], [-3.2, 3.2], [3.8, 9.9]]) { quad(q, [a, Y, z], [b2, Y, z], [b2, Y + 5, z], [a, Y + 5, z], paint(h.night ? '#1f3040' : '#cfe6c2')); quad(q, [a, Y + 5, z], [b2, Y + 5, z], [b2, Y + 13.4, z], [a, Y + 13.4, z], paint(h.night ? '#27326a' : '#d4effc')) }
    for (const [x, z2] of PILLARS) { const [a, b2] = [x * 0.93, z2 * 0.93]; q.add(new T.SphereGeometry(0.6, 12, 8).translate(a, Y + 9.4, b2), paint('#ffe9b8'), 60) }
    for (const wing of Object.values(WINGS)) for (let d = 44; d < wing.end - 4; d += 14) { const [x, z3] = inWing(wing, 0, d); q.add(new T.SphereGeometry(1, 14, 10).scale(1, 0.6, 1).translate(x, Y + HALL.high - 2.2, z3), paint('#fff0cc'), 60) }
  }
  return { house, shine, over, top }
}
