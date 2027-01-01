/** What is behind the last head: a hall in the rock, and at its end a round room with more drawers than anybody has needed so far. It comes in pieces, since the light does. */
import * as T from 'three'
import { rect } from '@/rules/home/house'
import { HALL, RECORDS, SECTIONS, TORCHES, VAULT } from '@/rules/places/sites'
import type { Bare } from '@/rules/play/walk'
import { write } from '@/engine/paint/letters'
import type { Corner } from '@/engine/paint/solid'
import { type Mood, paint, Stage } from './set'

const { cos, sin, PI } = Math
const FIRE: Mood = { lit: '#ffdca0', shade: '#8a5a60' }
const COOL: Mood = { lit: '#ffe6b4', shade: '#7f6f94', from: 44, above: '#8f86b8' }
const wob = (n: number) => { const v = sin(n * 91.17) * 437.5; return v - Math.floor(v) - 0.5 }
/** parts: the hall from the front to its end, one for each pair of torches, and the round room as the last of them. */
export function recordsIn(): { parts: Stage[]; solids: Bare[] } {
  const parts: Stage[] = []
  const solids: Bare[] = []
  const y0 = RECORDS[0].y
  const [x0, x1] = [HALL.x - HALL.half, HALL.x + HALL.half]
  const n = TORCHES.length
  const long = HALL.long / n
  // ---------- the hall: rock that somebody drilled, and stopped, and somebody else who didn't
  for (let i = 0; i < n; i++) {
    const q = new Stage().light(FIRE)
    const [a, b] = [HALL.z - i * long, HALL.z - (i + 1) * long]
    const skin = (v: number, z: number): Corner => {
      // from the foot on the left, over the top, to the right
      const p: [number, number] = v < 0.3 ? [x0, (v / 0.3) * (HALL.high - 6)] : v > 0.7 ? [x1, ((1 - v) / 0.3) * (HALL.high - 6)] : [HALL.x - cos(((v - 0.3) / 0.4) * PI) * HALL.half, HALL.high - 6 + sin(((v - 0.3) / 0.4) * PI) * 6]
      const k = wob(Math.round(v * 20) * 7.1 + Math.round(z) * 1.3) * 0.7
      return [p[0] - Math.sign(p[0] - HALL.x) * Math.abs(k), y0 + p[1] - (v > 0.3 && v < 0.7 ? Math.abs(k) : 0), z]
    }
    for (let j = 0; j < 2; j++) for (let v = 0; v < 20; v++) { const [z, w] = [a + ((b - a) * j) / 2, a + ((b - a) * (j + 1)) / 2]; const c = ['#c9b8a4', '#bba792', '#d4c4ae'][(v * 5 + j * 3 + i) % 3]; q.quad(skin(v / 20, z), skin((v + 1) / 20, z), skin((v + 1) / 20, w), skin(v / 20, w), c, (v + j + i) % 3 === 0) }
    // the lines of the drills, all along it
    for (let v = 1; v < 19; v += 2) q.s.line(skin(v / 20, a), skin(v / 20, b))
    q.floor([[x0, b], [x1, b], [x1, a], [x0, a]], y0 + 0.05, i % 2 ? '#a8957f' : '#b5a28b')
    q.floor(rect(HALL.x - 2.4, b + 0.3, 4.8, long - 0.6), y0 + 0.07, '#8f7d6c')
    // a frame of cut stone, with what holds the fire
    const z = a - 1
    for (const e of [-1, 1]) {
      q.box(HALL.x + e * (HALL.half - 0.7), z, 1.6, 1.8, y0, y0 + 12.6, '#e2d3bb'); q.box(HALL.x + e * (HALL.half - 0.9), z, 2, 2.2, y0, y0 + 1.4, '#cbb99f'); q.box(HALL.x + e * (HALL.half - 0.9), z, 2.2, 2.4, y0 + 12, y0 + 12.8, '#efe2cb')
      const [tx, ty, tz] = TORCHES[i][e < 0 ? 0 : 1]
      q.drum(tx, tz, 0.55, ty - 0.7, ty, '#c9964a', 8, 0.75); q.drum(tx, tz, 0.16, ty - 2.4, ty - 0.7, '#6b4632', 6, 0.3); q.box(tx + e * 0.4, tz, 1, 0.3, ty - 1.6, ty - 1.3, '#4a3a34')
      solids.push({ kind: 'wall', outline: rect(HALL.x + e * (HALL.half - 0.9) - 1, z - 1.1, 2, 2.2), low: y0, high: y0 + 12 })
    }
    for (let k = 0; k < 10; k++) { const p = (t: number, r: number): Corner => [HALL.x - cos((t / 10) * PI) * r, y0 + 12.8 + sin((t / 10) * PI) * (r - 2.2), z + 0.9]; q.quad(p(k, 5.4), p(k + 1, 5.4), p(k + 1, 7), p(k, 7), k === 4 || k === 5 ? '#efe2cb' : '#e2d3bb', true) }
    // hands of paint along the wall would be easy. a line of small bronze plates is what people like better
    if (i % 2) for (const e of [-1, 1]) { const zz = (a + b) / 2 - 1; const x = HALL.x + e * (HALL.half - 0.5); const g = (u: number, v: number): Corner => [x, y0 + 6 + v, zz - e * u]; q.quad(g(-2, -1.4), g(2, -1.4), g(2, 1.4), g(-2, 1.4), '#9a7038', true); for (let l = 0; l < 4; l++) q.quad([x - e * 0.05, y0 + 6.8 - l * 0.5, zz - 1.5], [x - e * 0.05, y0 + 6.8 - l * 0.5, zz + 1.4 - (l === 3 ? 1.2 : 0)], [x - e * 0.05, y0 + 6.62 - l * 0.5, zz + 1.4 - (l === 3 ? 1.2 : 0)], [x - e * 0.05, y0 + 6.62 - l * 0.5, zz - 1.5], '#e8c98a') }
    parts.push(q)
  }
  // ---------- the round room
  const q = new Stage().light(COOL)
  const { s } = q
  const N = RECORDS[1].outline.length
  const { x: cx, z: cz, r } = VAULT
  /** k: which side, u: along it from -1 to 1, y: how high, d: how far in from the wall. */
  const at = (k: number, u: number, y: number, d = 0): Corner => { const t = PI / 2 + ((k + u / 2) / N) * PI * 2; const f = (r - d) * cos(PI / N) / cos((u / 2 / N) * PI * 2); return [cx + cos(t) * f, y0 + y, cz + sin(t) * f] }
  const blue = ['#3f6fa8', '#4a7cb8', '#38639a', '#5488c2']
  for (let k = 0; k < N; k++) {
    const door = k === 0
    q.quad(at(k, -1, door ? HALL.high : 0), at(k, 1, door ? HALL.high : 0), at(k, 1, 40), at(k, -1, 40), '#2c4a78')
    if (door) for (const e of [-1, 1]) q.quad(at(k, e * 0.99, 0, 0.6), at(k, e * 1.24, 0, 0.6), at(k, e * 1.24, HALL.high, 0.6), at(k, e * 0.99, HALL.high, 0.6), '#efe2cb', true)
    for (let row = 0; row < 18; row++) {
      const y = 1 + row * 2 + (row > 8 ? 2.4 : 0)
      if (door && y < HALL.high + 1) continue
      for (let c = 0; c < 4; c++) {
        const [a, b] = [-0.94 + c * 0.47, -0.94 + (c + 1) * 0.47 - 0.04]
        const pull = (k * 7 + row * 5 + c * 3) % 41 === 0 ? 1.4 : 0.25
        q.quad(at(k, a, y, pull), at(k, b, y, pull), at(k, b, y + 1.8, pull), at(k, a, y + 1.8, pull), blue[(k * 5 + row * 3 + c * 7) % 4], true)
        if (pull > 1) { q.quad(at(k, a, y + 1.8, pull), at(k, b, y + 1.8, pull), at(k, b, y + 1.8, 0), at(k, a, y + 1.8, 0), '#f3e8cf'); q.quad(at(k, a, y, pull), at(k, a, y, 0), at(k, a, y + 1.8, 0), at(k, a, y + 1.8, pull), '#2c4a78'); q.quad(at(k, b, y, pull), at(k, b, y, 0), at(k, b, y + 1.8, 0), at(k, b, y + 1.8, pull), '#2c4a78') }
        const m = (a + b) / 2
        q.quad(at(k, m - 0.12, y + 0.95, pull + 0.05), at(k, m + 0.12, y + 0.95, pull + 0.05), at(k, m + 0.12, y + 1.5, pull + 0.05), at(k, m - 0.12, y + 1.5, pull + 0.05), '#f3e8cf'); q.quad(at(k, m - 0.07, y + 0.4, pull + 0.1), at(k, m + 0.07, y + 0.4, pull + 0.1), at(k, m + 0.07, y + 0.62, pull + 0.1), at(k, m - 0.07, y + 0.62, pull + 0.1), '#e0ac44')
      }
    }
    // a walk half way up, of brass, and a stone edge that the dome stands on
    if (!door) { q.quad(at(k, -1, 19.4), at(k, 1, 19.4), at(k, 1, 19.4, 3.4), at(k, -1, 19.4, 3.4), '#7a5a34', true); q.quad(at(k, -1, 19, 3.4), at(k, 1, 19, 3.4), at(k, 1, 19.6, 3.4), at(k, -1, 19.6, 3.4), '#e0ac44', true); for (const u of [-0.66, 0, 0.66]) q.quad(at(k, u - 0.03, 19.6, 3.4), at(k, u + 0.03, 19.6, 3.4), at(k, u + 0.03, 22.4, 3.4), at(k, u - 0.03, 22.4, 3.4), '#e0ac44'); q.quad(at(k, -1, 22.4, 3.4), at(k, 1, 22.4, 3.4), at(k, 1, 22.8, 3.4), at(k, -1, 22.8, 3.4), '#e0ac44', true) }
    q.quad(at(k, -1, 40, 1), at(k, 1, 40, 1), at(k, 1, 42, 1.6), at(k, -1, 42, 1.6), '#efe2cb', true)
    // night, with stars somebody has put in order
    for (let j = 0; j < 6; j++) { const h = (t: number): [number, number] => [42 + sin((t / 6) * PI * 0.46) * 22, 1.6 + (1 - cos((t / 6) * PI * 0.46)) * r * 0.98]; const [[ya, da], [yb, db]] = [h(j), h(j + 1)]; q.quad(at(k, -1, ya, da), at(k, 1, ya, da), at(k, 1, yb, db), at(k, -1, yb, db), j % 2 ? '#2f3f7a' : '#35478a'); if (k % 2 === 0) s.line(at(k, -1, ya, da), at(k, -1, yb, db)); if ((k + j * 3) % 4 !== 3 && j < 5) { const p = at(k, 0.6 * wob(k * 3 + j) * 2, (ya + yb) / 2 - 0.5, (da + db) / 2 + 0.6); q.light(undefined, true); s.add(new T.OctahedronGeometry(0.75).translate(...p), paint('#f3cf7a'), 60); q.light(COOL) } }
  }
  // the floor: a wheel with a spoke for every section
  s.flat(RECORDS[1].outline, () => y0 + 0.04, paint('#d9cbb2'))
  for (const [rr, c, o] of [[45, '#7f93b8', 0.05], [43.6, '#e9dcc4', 0.06], [24, '#c98f5a', 0.07], [22.8, '#e9dcc4', 0.08], [9.4, '#3f6fa8', 0.09]] as const) q.round(cx, cz, rr, y0 + o, c, 48)
  for (let i = 0; i < 12; i++) { const [a, b] = [(i / 12) * PI * 2, ((i + 0.5) / 12) * PI * 2]; const p = (t: number, d: number): Corner => [cx + cos(t) * d, y0 + 0.1, cz + sin(t) * d]; s.triangles([p(a, 24.6), p((a + b) / 2, 42.8), p(b, 24.6)], paint(i % 2 ? '#7f93b8' : '#c98f5a')) }
  // the round desk where whoever is on duty isn't
  q.drum(cx, cz, 7.4, y0, y0 + 3.2, '#7a4a30', 20); q.drum(cx, cz, 8, y0 + 3.2, y0 + 3.6, '#c98f5a', 20); solids.push({ kind: 'wall', outline: rect(cx - 6, cz - 6, 12, 12), low: y0, high: y0 + 3.6 })
  q.box(cx - 4, cz + 3.6, 2.4, 1.8, y0 + 3.6, y0 + 4.4, '#e8e0cc'); q.box(cx + 4, cz + 3.4, 2, 1.6, y0 + 3.6, y0 + 3.9, '#8f3f34'); q.drum(cx, cz, 0.5, y0 + 3.6, y0 + 8, '#e0ac44', 8); q.light(undefined, true); q.ball(cx, y0 + 9, cz, 1.7, '#fff0b8'); q.light(COOL)
  // four sections, each with its name on a board and a counter in front of it
  for (const o of SECTIONS) {
    const [dx, dz] = [o.x - cx, o.z - cz]
    const l = Math.hypot(dx, dz)
    const [ox, oz] = [dx / l, dz / l]
    // to the right as one looks at it from the middle
    const p = (u: number, y: number, d: number): Corner => [o.x + ox * d - oz * u, y0 + y, o.z + oz * d + ox * u]
    const slab = (u0: number, u1: number, a: number, b: number, d0: number, d1: number, c: string) => { q.quad(p(u0, a, d0), p(u1, a, d0), p(u1, b, d0), p(u0, b, d0), c, true); for (const y of [a, b]) q.quad(p(u0, y, d0), p(u1, y, d0), p(u1, y, d1), p(u0, y, d1), c); for (const u of [u0, u1]) q.quad(p(u, a, d0), p(u, a, d1), p(u, b, d1), p(u, b, d0), c, true) }
    slab(-5, 5, 0, 3.2, 0, 2, '#7a4a30'); slab(-5.4, 5.4, 3.2, 3.5, -0.3, 2.3, '#c98f5a')
    solids.push({ kind: 'wall', outline: [p(-5, 0, 0), p(5, 0, 0), p(5, 0, 2), p(-5, 0, 2)].map((c): [number, number] => [c[0], c[2]]), low: y0, high: y0 + 3.5 })
    for (const e of [-1, 1]) slab(e * 5.4 - 0.3, e * 5.4 + 0.3, 0, 13, 1, 1.7, '#e0ac44')
    slab(-6.4, 6.4, 13, 16, 0.9, 1.8, '#f3e8cf'); write(s, o.board, o.board.length > 10 ? 1 : 1.25, paint('#35478a'), (u, v) => p(u, 14.5 + v, 0.82))
  }
  parts.push(q)
  return { parts, solids }
}
