/**
 * Where The First Draft ends: with whatever holds the sheet down. Two pencils lie along either side of it, a steel ruler stands on its edge where the
 * avenue runs out, and behind whoever arrives is a row of books. The guide lines go on past all of that, and so does the desk.
 */
import * as T from 'three'
import { rect } from '@/rules/home/house'
import type { Corner } from '@/engine/paint/solid'
import type { Steps } from '@/engine/render/warm'
import { pick, type Stage } from '@/game/places/towns'
import { bar } from '@/scene/space/surface'
import { box, type Draw, paint, type Pile, poly, say, sheet, type Sign } from '@/scene/kit/kit'

/** To either side, to the back and to the front. */
const [WIDE, BACK, FRONT] = [386, -642, 288]
const [WOOD, LEAD, STEEL, EDGE, TICK, PAGE, LINE] = ['#f0c795', '#4a4540', '#c3c8cc', '#8f97a3', '#3a3f48', '#f6efdc', '#c9bfa6'].map(paint)
/** One with six sides, r thick, which lies along z with its point to -z. */
const pencil = (long: number, r: number, c: T.Color, band: T.Color): Draw => (q) => {
  const ring = (k: number, z: number): Corner[] => Array.from({ length: 6 }, (_, i) => { const a = (i / 6) * Math.PI * 2; return [Math.cos(a) * k, r * 0.87 + Math.sin(a) * k, z] })
  const tip = -long / 2
  const parts: [number, number, number, number, T.Color][] = [[0.3, tip, r * 0.26, tip + r * 0.9, LEAD], [r * 0.26, tip + r * 0.9, r, tip + r * 3.4, WOOD], [r, tip + r * 3.4, r, long / 2 - r * 3.6, c], [r * 1.06, long / 2 - r * 3.6, r * 1.06, long / 2 - r * 1.8, band], [r * 0.96, long / 2 - r * 1.8, r * 0.96, long / 2, paint('#e8909a')]]
  for (const [k0, z0, k1, z1, col] of parts) {
    const [a, b] = [ring(k0, z0), ring(k1, z1)]
    for (let i = 0; i < 6; i++) { const j = (i + 1) % 6; const shade = i % 2 && col === c ? c.clone().multiplyScalar(0.86) : col; q.triangles([a[i], b[i], b[j], a[i], b[j], a[j]], shade); q.line(a[i], b[i]) }
    q.line(...b, b[0])
  }
  poly(q, ring(r * 0.96, long / 2), paint('#e8909a'))
}
/** It lies, with its back to whoever comes: w wide, h thick. */
const book = (w: number, h: number, d: number, c: T.Color, trim: T.Color): Draw => (q, f) => {
  box(q, -w / 2, 0, 0, w, 2, d, c); box(q, -w / 2, h - 2, 0, w, 2, d, c); box(q, -w / 2, 2, 0, w, h - 4, 3, c)
  q.prism(rect(-w / 2 + 2, 3, w - 4, d - 5), 2, h - 2, PAGE, PAGE)
  for (const k of [-1, 1]) for (let y = 3.4; y < h - 2; y += 1.4) f.line([k * (w / 2 - 1.95), y, 4], [k * (w / 2 - 1.95), y, d - 3])
  for (const x of [-w / 2 + 8, w / 2 - 11]) sheet(q, x, 0.1, -0.06, 3, h - 0.2, trim)
}

export function* edges(s: Stage, desk: Pile, signs: Sign[]): Steps {
  s.bound([[-WIDE, BACK], [WIDE, BACK], [WIDE, FRONT], [-WIDE, FRONT]], 'That is the edge of the sheet. Whatever is past it is somebody else’s drawing')
  // two to a side. The bridge of the train goes over them
  const R = 8
  const brands: [number, number, number, string, string, string][] = [[1, -410, 470, '#e0a52c', '#4f9a6a', '2B, OR NOT'], [1, 62, 456, '#4f86d8', '#e0a83e', 'NICE BLUE'], [-1, -404, 482, '#c8463a', '#aab3bc', 'RED (FOR REGRETS)'], [-1, 68, 444, '#3f8f6a', '#e0a83e', 'HB. HARDLY BOTHERED']]
  for (const [k, z, long, c, band, name] of brands) {
    desk.put(pencil(long, R, paint(c), paint(band)), k * (WIDE + R + 0.4), 0, z, z > 0 ? Math.PI : 0)
    for (const at of [-long * 0.22, long * 0.2]) signs.push({ text: name, high: 3.4, ink: '#fff3d8', at: [k * (WIDE + 0.2), R * 0.87, z + at], turn: -k * Math.PI / 2 })
  }
  yield
  desk.put((q, f) => {
    const [x0, high] = [-WIDE - 30, 9]
    box(q, x0, 0, -2, WIDE * 2 + 60, high, 2, STEEL); box(q, x0, 0, -2.1, WIDE * 2 + 60, 0.9, 2.2, EDGE)
    for (let i = 0; i <= 200; i++) { const x = x0 + 8 + i * 4; sheet(q, x - 0.14, high - (i % 10 ? (i % 5 ? 2 : 3) : 4.6), 0.06, 0.28, i % 10 ? (i % 5 ? 2 : 3) : 4.6, TICK) }
    f.line([x0, 1.6, 0.05], [-x0, 1.6, 0.05])
  }, 0, 0, BACK - 0.6)
  for (let i = 1; i < 20; i += 1) signs.push({ text: `${i * 10}`, high: 2.6, ink: '#3a3f48', at: [-WIDE - 22 + i * 40 + 3.4, 2.8, BACK - 0.4] })
  s.act(0, BACK + 6, 12, 'E: look over the ruler', () => say(pick(['More paper. Somebody wrote “and so on” and went to lunch', 'The lines go on to one point. You can’t see who is standing on it', 'It says STAINLESS. There is a stain on it'])))
  yield
  // books, which somebody meant to read first
  let x = -WIDE - 40
  const shelf: [number, number, string, string, string][] = [[176, 34, '#2f6f6c', '#e0a83e', 'PERSPECTIVE FOR THE IMPATIENT'], [150, 46, '#a8323c', '#fff3d8', 'CITIES, AND HOW TO STOP'], [170, 28, '#35456e', '#e0a83e', 'ONE THOUSAND DOORS'], [158, 40, '#7a4a8a', '#fff3d8', 'DRAWING HANDS: A WARNING'], [196, 32, '#4f7f4a', '#ffd45c', 'TREES, PROBABLY']]
  for (const [w, h, c, trim, name] of shelf) {
    desk.put(book(w - 1, h, 120, paint(c), paint(trim)), x + w / 2, 0, FRONT + 1)
    signs.push({ text: name, high: Math.min(8, h * 0.22), ink: trim, at: [x + w / 2, h / 2, FRONT + 0.7], turn: Math.PI, most: w - 34 })
    x += w
  }
  // and a stack on those, with a bookmark out of it
  desk.put(book(140, 26, 104, paint('#c9862f'), paint('#3a3f48')), -150, 46, FRONT + 9, 0.05); desk.put((q) => poly(q, [[0, 0, 0], [7, 0, 0], [7, -24, -0.3], [3.5, -20, -0.3], [0, -24, -0.3]], paint('#d5402f')), -190, 60, FRONT + 6)
  signs.push({ text: 'ERASING, VOL. 1 OF 1', high: 5.6, ink: '#3a3f48', at: [-150, 59, FRONT + 8.4], turn: Math.PI + 0.05, most: 100 })
  desk.put((q) => { for (let i = 0; i < 5; i++) bar(q, [i * 2.2, 0.4, i * 7], [i * 2.2 + 16, 0.4, i * 7 - 5], 0.8, LINE) }, 300, 0, 262)
}
