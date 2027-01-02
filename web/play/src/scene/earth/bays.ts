/** What is on the front of a place for cars, next to its office: see rules/earth/bays.ts. */
import * as T from 'three'
import { type Solid } from '@/engine/paint/solid'
import { write } from '@/engine/paint/letters'
import type { Face } from '@/rules/base/rough'
import type { Bays, Workshop } from '@/rules/earth/bays'
import type { Brand } from '@/rules/earth/brands'
import { turned } from '@/rules/home/house'
import { DIM, type Place, slab } from './signs'

const [DARK, FRAME, YELLOW, BLACK, RUBBER, RIM] = ['#23252e', '#3b3e46', '#f2bf2f', '#26262e', '#33353d', '#c7ccd1'].map((c) => new T.Color(c))
const DOOR: Record<Workshop, string> = { garage: '#d3dade', oil: '#ecd07a', tires: '#dcd6c6', wash: '#2b3c52' }
const STRIPS = ['#3f8fd0', '#e8553f', '#f4ecd8'].map((c) => new T.Color(c))
const PANELS = 5
/** The radius of a tire that lies there, and how high it is. */
export const TIRE = { r: 1.3, high: 0.8 }

export function drawBays(s: Solid, trade: Workshop, brand: Brand, f: Face, bays: Bays) {
  const on = (u: number): Place => (x, y, off = 0) => { const [p, q] = turned(f.x, f.z, f.turn, [u + x, off]); return [p, y, q] }
  const box = (at: Place, a: number, b: number, y0: number, y1: number, off: number, color: T.Color) => {
    const [p, q, r, t] = [at(a, y0, off), at(b, y0, off), at(b, y1, off), at(a, y1, off)]
    s.triangles([p, q, r, p, r, t], color)
    s.line(p, q, r, t, p)
  }
  /** Something flat on the wall, whose face is so far out. */
  const plate = (at: Place, outline: [number, number][], out: number, color: T.Color) => slab(s, outline, out, color, (u, v, off = 0) => at(u, v, off + out))
  const color = new T.Color(DOOR[trade])
  bays.doors.forEach(({ u, w, h, up }, i) => {
    const at = on(u)
    const half = w / 2
    // a frame that stands out a little, in the color of the shop
    for (const k of [-1, 1]) plate(at, [[k * half - 0.35, 0], [k * half + 0.35, 0], [k * half + 0.35, h + 0.5], [k * half - 0.35, h + 0.5]], 0.34, FRAME)
    plate(at, [[-half - 0.35, h], [half + 0.35, h], [half + 0.35, h + 0.7], [-half - 0.35, h + 0.7]], 0.4, new T.Color(brand.band))
    box(at, -half, half, 0.05, h, 0.08, DARK)
    if (trade === 'wash') {
      // what hangs in the way in, and slaps the car
      const n = 11
      for (let j = 0; j < n; j++) {
        const a = -half + 0.5 + ((w - 1) * j) / n
        box(at, a, a + ((w - 1) / n) * 0.86, 1.2 + ((j * 7 + i * 3) % 5) * 0.35, h - 0.1, 0.16 + (j % 2) * 0.06, STRIPS[(j + i) % 3])
      }
    } else {
      // one piece after the other, as it goes up around the corner
      const each = (h - 0.1) / PANELS
      for (let j = 0; j < PANELS; j++) {
        const y = 0.05 + up + j * each
        if (y + each > h + 0.06) { box(at, -half + 0.35, half - 0.35, y, h, 0.16, color); break }
        box(at, -half + 0.35, half - 0.35, y, y + each, 0.16, color)
        if (j === 2) for (const k of [-1.5, -0.5, 0.5, 1.5]) box(at, k * 2.45 - 0.95, k * 2.45 + 0.95, y + 0.4, y + each - 0.4, 0.22, DIM)
      }
      plate(at, [[-0.5, up + 0.5], [0.5, up + 0.5], [0.5, up + 0.72], [-0.5, up + 0.72]], 0.3, FRAME)
    }
    const says = trade === 'wash' ? (i ? 'OUT' : 'IN') : `${i + 1}`
    plate(at, [[-1.3, h - 1.75], [1.3, h - 1.75], [1.3, h - 0.25], [-1.3, h - 0.25]], 0.36, BLACK)
    write(s, says, 0.95, YELLOW, (x, y) => at(x, h - 1 + y, 0.4), 1)
  })
  for (const [u, v] of bays.posts) {
    const [x, z] = turned(f.x, f.z, f.turn, [u, v])
    for (const [y, c] of [[0, YELLOW], [1.5, trade === 'oil' ? BLACK : YELLOW], [2.1, YELLOW]] as const) s.add(new T.CylinderGeometry(0.34, 0.34, y === 0 ? 1.5 : y === 1.5 ? 0.6 : 1.1, 10).translate(x, y + (y === 0 ? 0.75 : y === 1.5 ? 0.3 : 0.55), z), c, 50)
  }
  for (const { u, v, many } of bays.stacks) for (let i = 0; i < many; i++) {
    const [x, z] = turned(f.x, f.z, f.turn, [u + ((i * 5) % 3) * 0.12 - 0.12, v + ((i * 7) % 3) * 0.1 - 0.1])
    const ring = new T.LatheGeometry([[0.62, 0.06], [1.12, 0], [TIRE.r, 0.2], [TIRE.r, 0.6], [1.12, 0.78], [0.62, 0.72], [0.62, 0.06]].map(([a, b]) => new T.Vector2(a, b)), 18)
    s.add(ring.translate(x, i * TIRE.high, z), RUBBER, 50)
    if (i + 1 === many && (i & 1)) s.add(new T.CylinderGeometry(0.6, 0.6, 0.2, 14).translate(x, i * TIRE.high + 0.5, z), RIM, 50)
  }
}

const FLAGS = ['#e8553f', '#ffd23f', '#3f8fd0', '#f7f2e6', '#5aa845'].map((c) => new T.Color(c))
/** A line with little flags on it, which hangs through a bit. */
export function pennants(s: Solid, a: [number, number, number], b: [number, number, number]) {
  const long = Math.hypot(b[0] - a[0], b[2] - a[2])
  if (long < 4) return
  const n = Math.round(long / 2.2)
  const at = (k: number, down = 0): [number, number, number] => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k - 4 * k * (1 - k) * Math.min(3, long * 0.05) - down, a[2] + (b[2] - a[2]) * k]
  for (let i = 0; i < n; i++) {
    const [p, q, tip] = [at((i + 0.12) / n), at((i + 0.88) / n), at((i + 0.5) / n, 1.7)]
    s.line(at(i / n), at((i + 1) / n))
    s.triangles([p, q, tip, p, tip, q], FLAGS[i % FLAGS.length])
    s.line(p, tip, q)
  }
}
