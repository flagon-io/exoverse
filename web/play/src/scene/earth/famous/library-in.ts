/** The reading room of the Library of Congress: eight sides, eight people of plaster, and one lamp per opinion. */
import * as T from 'three'
import { FIGURES, figureSpot } from '@/rules/space/figures'
import { rect } from '@/rules/home/house'
import type { Point } from '@/rules/home/plan'
import { DESK, LIBRARY, READING } from '@/rules/places/sites'
import type { Bare } from '@/rules/play/walk'
import { write } from '@/engine/paint/letters'
import type { Corner } from '@/engine/paint/solid'
import { adder, corinthian, type Mood, paint, Stage } from './set'
import { statue } from './statues'

const { cos, sin, PI } = Math
const DAY: Mood = { lit: '#fff0d0', shade: '#b48a7c', from: 62, above: '#e6d3c8' }
/** A spot in the round: which eighth, how far to its right, how high, how far from the middle. */
const inRound = (i: number, u: number, y: number, r: number): Corner => { const a = PI / 2 + (i / 8) * PI * 2; return [cos(a) * r - sin(a) * u, y, sin(a) * r + cos(a) * u] }

export function libraryIn(): { stage: Stage; solids: Bare[] } {
  const q = new Stage()
  const { s } = q
  const solids: Bare[] = []
  const add = adder(q)
  const r = READING.r
  const y0 = LIBRARY[0].y
  const wide = r * Math.tan(PI / 8)
  q.light(DAY)
  q.room(LIBRARY[1], { wall: '#d9c7a4', foot: '#8f4f3c', trim: '#efe2c4', floor: '#c9b58f', ceiling: '#c9a878', dado: 4, bare: [0, 2] })
  for (let i = 0; i < 6; i++) { const z = 60 + i * 16; q.box(0, z, 13.4, 1.6, 14, 15.4, '#e8b84c'); for (const e of [-1, 1]) q.box(e * 6.3, z, 0.9, 1.8, y0, 14, '#efe2c4') }
  q.floor(rect(-3.4, 50, 6.8, 100), y0 + 0.08, '#8f2f35')
  s.flat(LIBRARY[0].outline, () => y0 + 0.04, paint('#b98a5f'))
  for (let k = 0; k < 4; k++) q.floor(LIBRARY[0].outline.map(([x, z]): Point => [x * (0.96 - k * 0.22), z * (0.96 - k * 0.22)]), y0 + 0.05 + k * 0.015, ['#d9c39a', '#a8663f', '#cfb386', '#8f5238'][k])
  // ---------- the walls: two floors of arches, dark red stone, books behind all of it
  const pier = ['#8f4a38', '#efe2c4', '#e8b84c']
  for (let i = 0; i < 8; i++) {
    const p = (u: number, y: number, d = 0): Corner => inRound(i, u, y0 + y, r - d)
    const quad = (u0: number, u1: number, a: number, b: number, d: number, c: string, ink = false) => q.quad(p(u0, a, d), p(u1, a, d), p(u1, b, d), p(u0, b, d), c, ink)
    const doorway = i === 0
    for (const [low, high, n] of [[0, 17, 3], [19, 35, 3]] as const) {
      const w = (2 * wide - 8) / n
      if (doorway && !low) { quad(-wide, -6.7, 0, 18, 0, '#d9c7a4'); quad(6.7, wide, 0, 18, 0, '#d9c7a4'); quad(-6.7, 6.7, 15, 18, 0, '#d9c7a4'); for (const e of [-1, 1]) quad(e * 7.4 - 0.7, e * 7.4 + 0.7, 0, 15.6, 0.3, '#efe2c4', true); quad(-8.1, 8.1, 15, 16.4, 0.35, '#efe2c4', true); continue }
      quad(-wide, wide, low, high + 2, 0, '#d9c7a4')
      for (let j = 0; j < n; j++) {
        const u = -wide + 4 + w * (j + 0.5)
        const h = w / 2 - 0.9
        const top = high - h - 1.2
        // deep, and full
        quad(u - h, u + h, low, top, 0.05, '#4a332a')
        const arc = (k: number, rr: number, d: number) => p(u + cos((1 - k / 10) * PI) * rr, top + sin((k / 10) * PI) * rr, d)
        for (let k = 0; k < 10; k++) { s.triangles([p(u, top, 0.05), arc(k, h, 0.05), arc(k + 1, h, 0.05)], paint('#5a3f32')); q.quad(arc(k, h, 0.35), arc(k + 1, h, 0.35), arc(k + 1, h + 0.8, 0.35), arc(k, h + 0.8, 0.35), pier[1]); s.line(arc(k, h, 0.35), arc(k + 1, h, 0.35)) }
        for (let b = 0; b < 6; b++) { const y = low + 0.5 + b * ((top - low) / 6.4); let x = u - h + 0.3; let m = i * 7 + j * 3 + b * 5 + low; while (x < u + h - 0.5) { const bw = 0.32 + ((m * 37) % 10) * 0.045; const bh = 1 + ((m * 53) % 10) * 0.04; quad(x, x + bw, y, y + bh, 0.15, ['#8f3f34', '#3f5a86', '#6f7f4c', '#b98a3e', '#5a3f5c', '#d9c08f', '#4f6f6a'][m % 7]); x += bw + 0.03; m++ } quad(u - h, u + h, y - 0.22, y, 0.3, '#8a5a3a', true) }
        for (const e of [-1, 1]) quad(u + e * (h + 0.45) - 0.4, u + e * (h + 0.45) + 0.4, low, top + 0.2, 0.4, pier[0], true)
      }
      quad(-wide, wide, high, high + 0.9, 0.8, pier[1], true)
      if (low) { quad(-wide, wide, high + 0.9, high + 2.6, 0.5, pier[2], true); continue }
      // a rail along the upper floor
      for (let u = -wide + 4; u < wide - 4; u += 1.3) quad(u - 0.2, u + 0.2, high + 1.8, high + 4.2, 0.9, pier[1]); quad(-wide + 3, wide - 3, high + 4.2, high + 4.8, 1, pier[1], true)
    }
    // over it: a great half window of colored glass
    quad(-wide, wide, 37.6, 42, 0.2, '#c9ab7c', true)
    write(s, ['ENTER', 'READ', 'THINK', 'DOUBT', 'ASK', 'LOOK IT UP', 'READ ON', 'RETURN IT'][i], 2.2, paint('#8a5a2c'), (u, v) => p(u, 39.8 + v, 0.35))
    const R = wide - 1.6
    const arch = (k: number, rr: number, d = 0) => p(cos((1 - k / 16) * PI) * rr, 42 + sin((k / 16) * PI) * rr, d)
    for (let k = 0; k < 16; k++) q.quad(arch(k, R), arch(k + 1, R), p(cos((1 - (k + 1) / 16) * PI) * wide, 62, 0), p(cos((1 - k / 16) * PI) * wide, 62, 0), '#e2cda0')
    for (const e of [-1, 1]) s.triangles([p(e * R, 42), p(e * wide, 62), p(e * wide, 41)], paint('#e2cda0'))
    q.light(undefined, true)
    for (const [ra, rb, c] of [[0, 5, ['#f6e8b0']], [5, 10, ['#8fc4d6', '#a9d4dc']], [10, 15, ['#f3dc9a', '#cfe3d0']], [15, R, ['#c9705a', '#e0a850', '#6fa3c0']]] as [number, number, string[]][]) for (let k = 0; k < 16; k++) q.quad(arch(k, ra, -0.1), arch(k + 1, ra, -0.1), arch(k + 1, rb, -0.1), arch(k, rb, -0.1), c[Math.floor(k / 2) % c.length], true)
    q.light(DAY)
    for (let k = 0; k < 16; k++) { q.quad(arch(k, R - 0.5, 0.4), arch(k + 1, R - 0.5, 0.4), arch(k + 1, R + 1.2, 0.4), arch(k, R + 1.2, 0.4), pier[2]); s.line(arch(k, R + 1.2, 0.4), arch(k + 1, R + 1.2, 0.4)); s.line(arch(k, R - 0.5, 0.4), arch(k + 1, R - 0.5, 0.4)) }
    // a round pier in each corner that goes all the way up, and who stands in front of it
    const [cx, , cz] = inRound(i + 0.5, 0, 0, 52)
    corinthian(add, cx, cz, 2, y0 + 4, 40, paint(pier[0]), paint(pier[2]), 14)
    q.drum(cx, cz, 3, y0, y0 + 4, '#d9c39a', 8)
    const [fx, fz] = figureSpot(FIGURES[i])
    q.drum(fx, fz, 1.9, y0, y0 + 0.6, '#8f5238', 8); q.drum(fx, fz, 1.6, y0 + 0.6, y0 + 3.6, '#efe2c4', 8); q.drum(fx, fz, 1.8, y0 + 3.6, y0 + 4, '#efe2c4', 8)
    solids.push({ kind: 'wall', outline: rect(fx - 1.5, fz - 1.5, 3, 3), low: y0, high: y0 + 12 })
    const a = PI / 2 + ((i + 0.5) / 8) * PI * 2
    statue(add, fx, y0 + 4, fz, 1.35, Math.atan2(-cos(a), -sin(a)), FIGURES[i], paint('#f3ead6'), paint('#e0ac44'))
  }
  // ---------- the dome: eight fields that narrow, with a rose in each panel, and a light at the top
  const dome = (i: number, u: number, j: number): Corner => { const b = (j / 8) * PI * 0.43; return inRound(i, u * (r * cos(b)) * Math.tan(PI / 8), 62 + sin(b) * 48, r * cos(b)) }
  for (let i = 0; i < 8; i++) {
    for (let j = 0; j < 8; j++) for (let k = 0; k < 4; k++) {
      const [a, b, c, d] = [dome(i, -1 + k / 2, j), dome(i, -0.5 + k / 2, j), dome(i, -0.5 + k / 2, j + 1), dome(i, -1 + k / 2, j + 1)]
      const mid = [0, 1, 2].map((n) => (a[n] + b[n] + c[n] + d[n]) / 4)
      q.quad(a, b, c, d, '#e8cf9a', true)
      const inner = [a, b, c, d].map((p) => p.map((v, n) => (v + (mid[n] - v) * 0.32) * (n === 1 ? 0.997 : 0.985)) as Corner) as [Corner, Corner, Corner, Corner]
      q.quad(...inner, '#5f8fa6', true); s.add(new T.OctahedronGeometry(0.6 - j * 0.03).translate(mid[0] * 0.98, mid[1] * 0.995, mid[2] * 0.98), paint('#f3cf6a'), 60)
    }
    for (let j = 0; j < 8; j++) { const [a, b] = [inRound(i + 0.5, 0, dome(i, 1, j)[1], Math.hypot(dome(i, 1, j)[0], dome(i, 1, j)[2]) * 0.985), inRound(i + 0.5, 0, dome(i, 1, j + 1)[1], Math.hypot(dome(i, 1, j + 1)[0], dome(i, 1, j + 1)[2]) * 0.985)]; const v = new T.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]); s.add(new T.CylinderGeometry(0.7, 0.7, v.length(), 5).applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), v.clone().normalize())).translate((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2), paint('#e0ac44'), 40) }
  }
  q.light(undefined, true)
  const eye = dome(0, 1, 8)
  const er = Math.hypot(eye[0], eye[2])
  const cap = Array.from({ length: 16 }, (_, i): Corner => [cos((i / 16) * PI * 2) * er, eye[1] + 0.2, sin((i / 16) * PI * 2) * er])
  cap.forEach((a, i) => { s.triangles([a, cap[(i + 1) % 16], [0, eye[1] + 2, 0]], paint(i % 2 ? '#fff6d0' : '#ffeeb0')); s.line(a, cap[(i + 1) % 16]) })
  q.light(DAY)
  // ---------- the desk in the middle, where they know, and desks around it in rings
  const wood = ['#6b3f2a', '#8a5636', '#a86f45']
  const counter = (rr: number, low: number, high: number, c: string, d = 2, open: number[] = [], n = 24) => { for (let i = 0; i < n; i++) { if (open.includes(i)) continue; const [a, b] = [i, i + 1].map((k) => PI / 2 + ((k - 0.5) / n) * PI * 2); const at = (t: number, o: number, y: number): Corner => [cos(t) * (rr + o), y0 + y, sin(t) * (rr + o)]; q.quad(at(a, d / 2, low), at(b, d / 2, low), at(b, d / 2, high), at(a, d / 2, high), c, true); q.quad(at(a, -d / 2, low), at(b, -d / 2, low), at(b, -d / 2, high), at(a, -d / 2, high), c); q.quad(at(a, d / 2, high), at(b, d / 2, high), at(b, -d / 2, high), at(a, -d / 2, high), c); s.line(at(a, -d / 2, high), at(b, -d / 2, high)); for (const t of [a, b]) q.quad(at(t, -d / 2, low), at(t, d / 2, low), at(t, d / 2, high), at(t, -d / 2, high), c); solids.push({ kind: 'wall', outline: [[at(a, -d / 2, 0)[0], at(a, -d / 2, 0)[2]], [at(b, -d / 2, 0)[0], at(b, -d / 2, 0)[2]], [at(b, d / 2, 0)[0], at(b, d / 2, 0)[2]], [at(a, d / 2, 0)[0], at(a, d / 2, 0)[2]]], low: y0 + low, high: y0 + high }) } }
  counter(DESK, 0, 3.3, wood[0], 1.6); counter(DESK, 3.3, 3.6, wood[2], 2.2)
  q.drum(0, 0, 2.6, y0, y0 + 8, wood[0], 8); q.drum(0, 0, 3.2, y0 + 8, y0 + 8.6, wood[2], 8); q.drum(0, 0, 1.7, y0 + 8.6, y0 + 12, wood[1], 4); q.drum(0, 0, 0.3, y0 + 12, y0 + 13.4, '#e0ac44', 6)
  for (let i = 0; i < 4; i++) { const a = (i / 4) * PI * 2; const [x, z] = [sin(a) * 1.36, cos(a) * 1.36]; s.add(new T.CylinderGeometry(0.86, 0.86, 0.12, 16).rotateX(PI / 2).rotateY(a).translate(x, y0 + 10.4, z), paint('#fbf6e6'), 40); s.line([x * 1.08, y0 + 10.4, z * 1.08], [x * 1.08, y0 + 11.1, z * 1.08]); s.line([x * 1.08, y0 + 10.4, z * 1.08], [x * 1.08 + cos(a) * 0.4, y0 + 10.6, z * 1.08 - sin(a) * 0.4]) }
  for (const [rr, open] of [[22, [0, 6, 12, 18]], [31, [0, 6, 12, 18]]] as [number, number[]][]) {
    counter(rr, 2.4, 2.7, wood[2], 3.4, open); counter(rr, 2.7, 3.9, wood[1], 0.3, open); counter(rr, 0, 2.4, wood[0], 0.3, open)
    for (let i = 0; i < 24; i++) if (!open.includes(i)) { const a = PI / 2 + (i / 24) * PI * 2; const at = (o: number): Point => [cos(a) * (rr + o), sin(a) * (rr + o)]; for (const o of [-0.8, 0.8]) { const [x, z] = at(o); q.drum(x, z, 0.1, y0 + 2.7, y0 + 4.1, '#c9a24e', 5) ; q.light(undefined, true); s.add(new T.CylinderGeometry(0.35, 0.62, 0.5, 9).translate(x, y0 + 4.3, z), paint('#5fae84'), 40); q.light(DAY) } const [cx, cz] = at(2.9); q.box(cx, cz, 1.3, 1.3, y0 + 1.5, y0 + 1.75, wood[1]); q.drum(cx, cz, 0.5, y0, y0 + 1.5, wood[0], 6); const [bx, bz] = at(3.5); q.drum(bx, bz, 0.25, y0 + 1.7, y0 + 3.4, wood[0], 6); if (i % 3 === 1) { const [x, z] = at(1.1); q.box(x, z, 0.9, 1.1, y0 + 2.7, y0 + 2.95, ['#8f3f34', '#3f5a86', '#b98a3e'][i % 9 === 1 ? 0 : i % 9 === 4 ? 1 : 2]) } }
  }
  return { stage: q, solids }
}
