/** What stands next to the Colosseum: an arch for an emperor, the temple of two goddesses on its platform, two bases without what stood on them, and the road between. From public measurements, in the frame of the Colosseum, each on ground of its own. */
import * as T from 'three'
import { AROUND } from '@/rules/places/colosseum'
import { CYPRESSES, FORUM, GROUNDS, HOLY_ROAD, PINES } from '@/rules/places/forum'
import { turned } from '@/rules/home/house'
import type { Point } from '@/rules/home/plan'
import { made } from '@/engine/paint/finishes'
import type { Kit } from '@/scene/earth/landmarks'
import { write } from '@/engine/paint/letters'
import type { Corner } from '@/engine/paint/solid'
import { cypress, pine, Site, STONES, type Stones } from '@/scene/earth/roman/parts'
import { COATS, type Coats } from './colosseum'
import { altar, king, senate } from './king'
import { type Coat, dot, Mason } from './mason'
import { aemilia, caesar, castor, curia, type Draw, faustina, hall as bigHall, julia, maxentius, palace, phocas, romulus, rostra, saturn, severus, titus, vespasian, vesta, vestals } from './ruins'

const { cos, sin, PI, min, max, hypot } = Math
const up = (p: Point, y: number): Corner => [p[0], y, p[1]]
const round = (n: number, r: number): Point[] => Array.from({ length: n }, (_, i) => [cos((i / n) * PI * 2) * r, sin((i / n) * PI * 2) * r])

/** Draws and builds in the frame of one of them. */
function site(k: Kit, id: keyof typeof AROUND) {
  const { at, turn } = AROUND[id]
  k.s.stand(at)
  const p = (u: number, w: number): Point => turned(at[0], at[1], turn, [u, w])
  const box = (u: number, w: number, a: number, b: number, low: number, high: number, c: T.Color, solid = false) => k.box(...p(u, w), a, b, low, high, c, solid, turn)
  return { p, box }
}

/** The arch of Constantine: 85 feet wide, 24 deep and 69 high, with three ways through it and most of its pictures taken from older ones. */
function arch(k: Kit) {
  const c = COATS()
  const m = new Mason(k)
  const { p, box } = site(k, 'arch')
  const marble = made('ashlar', '#ece0c8', { size: 3, wear: 2 })
  const [pale, warm, shade, gold, disc] = ['#f6eddb', '#dccaa8', '#c2ac8a', '#d9b26a', '#b98a78'].map((n) => new T.Color(n))
  const coat: Coat = { front: marble, back: marble, jamb: warm }
  for (const [u0, u1, half, spring] of [[-42.5, -14.5, 5.6, 18.6], [-14.5, 14.5, 10.7, 27], [14.5, 42.5, 5.6, 18.6]]) {
    // seen from the front, its outer side goes to the left
    m.wall([p(u1, 12), p(u0, 12), p(u1, -12), p(u0, -12)], 0, 46, { half, foot: 0, spring, up: half }, { ...coat }, { arc: 10 })
    for (const s of [1, -1]) {
      const f = s > 0 ? [p(u1, 12), p(u0, 12), p(u1, -12), p(u0, -12)] as const : [p(u0, -12), p(u1, -12), p(u0, 12), p(u1, 12)] as const
      m.ring([...f], { half, foot: 0, spring, up: half }, 1.7, 0.35, pale, 9, gold)
    }
  }
  for (const s of [-1, 1]) m.toward(p(s * 42.5, -12), p(s * 42.5, 12), 0, 46, marble, [p(s, 0)[0] - p(0, 0)[0], p(s, 0)[1] - p(0, 0)[1]])
  // a cornice, the attic, and another cornice
  box(0, 0, 87, 26.6, 43, 44.4, pale); box(0, 0, 89.4, 29, 44.4, 46.4, pale); box(0, 0, 83, 23, 46.4, 66, marble, true); box(0, 0, 86.4, 26.4, 66, 67.4, pale); box(0, 0, 88, 28, 67.4, 69, pale, true)
  for (const s of [-1, 1]) {
    const face = (u: number, y: number, o: number): Corner => up(p(u * s, s * o), y)
    for (const u of [-39.6, -15.8, 15.8, 39.6]) {
      // four columns to a side, each with its own piece of the cornice, and somebody in chains on top
      box(u * s, s * 16, 5.6, 6.6, 0, 1.2, pale); box(u * s, s * 16, 4.8, 5.8, 1.2, 11, marble, true); box(u * s, s * 16, 5.8, 6.8, 11, 12.2, pale)
      const [x, z] = p(u * s, s * 16)
      k.drum(x, z, 2.1, 12.2, 13.4, pale, 12); k.drum(x, z, 1.6, 13.4, 38, gold, 12, 1.4); k.drum(x, z, 1.4, 38, 41.4, pale, 8, 2.4)
      box(u * s, s * 15.4, 5.6, 8, 41.4, 44.4, pale); box(u * s, s * 15.4, 7.4, 9.8, 44.4, 46.4, pale)
      box(u * s, s * 14.4, 4.2, 4.4, 46.4, 49, marble)
      const [sx, sz] = p(u * s, s * 14.4)
      k.drum(sx, sz, 1.5, 49, 53.6, shade, 8, 1.2); k.drum(sx, sz, 1.75, 53.6, 57.2, shade, 8, 1.1); k.drum(sx, sz, 0.75, 57.2, 59, warm, 8, 0.6)
    }
    for (const mid of [-27.6, 27.6]) {
      // two round pictures over each of the small ways, and a long one under them
      for (const o of [-5.6, 5.6]) {
        const ringed = (r: number, off: number) => Array.from({ length: 16 }, (_, i): Corner => face(mid + o + cos((i / 16) * PI * 2) * r, 36.6 + sin((i / 16) * PI * 2) * r, off))
        for (const [r, off, color] of [[4.5, 12.25, pale], [3.8, 12.4, disc]] as const) { const q = ringed(r, off); for (let i = 0; i < 16; i++) k.s.triangles([face(mid + o, 36.6, off), q[(i + 1) % 16], q[i]], color); k.s.line(...q, q[0]) }
        // a rider, as far as one can still tell
        k.quad(face(mid + o - 1.7, 35.2, 12.5), face(mid + o + 1.7, 35.2, 12.5), face(mid + o + 1.4, 37, 12.5), face(mid + o - 1.4, 37, 12.5), warm); k.quad(face(mid + o - 0.5, 37, 12.5), face(mid + o + 0.5, 37, 12.5), face(mid + o + 0.4, 39, 12.5), face(mid + o - 0.4, 39, 12.5), warm)
      }
      k.quad(face(mid - 10.6, 27.6, 12.3), face(mid + 10.6, 27.6, 12.3), face(mid + 10.6, 31, 12.3), face(mid - 10.6, 31, 12.3), warm, true)
      for (let i = 0; i < 9; i++) { const u = mid - 9.4 + i * 2.35; k.quad(face(u - 0.5, 27.8, 12.4), face(u + 0.5, 27.8, 12.4), face(u + 0.35, 30.2 + dot(i + mid) * 0.5, 12.4), face(u - 0.35, 30.2 + dot(i + mid) * 0.5, 12.4), i % 3 ? pale : shade) }
      for (const o of [-5.4, 5.4]) { k.quad(face(mid + o - 4.6, 49, 11.7), face(mid + o + 4.6, 49, 11.7), face(mid + o + 4.6, 64, 11.7), face(mid + o - 4.6, 64, 11.7), warm, true); for (let i = 0; i < 4; i++) { const u = mid + o - 3 + i * 2; k.quad(face(u - 0.75, 50, 11.85), face(u + 0.75, 50, 11.85), face(u + 0.45, 56.5 + dot(i + o) * 2, 11.85), face(u - 0.45, 56.5 + dot(i + o) * 2, 11.85), i % 2 ? shade : pale) } }
    }
    // what it says, as far as one can read it from down there
    ;['IMP CAES FL CONSTANTINO', 'MAXIMO P F AVGVSTO', 'S P Q R'].forEach((line, i) => write(k.s, line, 1.5, c.number, (u, v) => face(u, 60.4 - i * 3.2 + v, 11.75), 0.5))
  }
}

/** The temple of Venus and Roma: the largest there ever was in the city. What still stands is the platform, some of its columns, and two half round halls back to back: that of Venus looks at the Colosseum, and that of Roma has a convent around it. */
export const temple: Draw = (k, s, fine) => {
  const c = COATS()
  const { half, deep } = AROUND.temple
  const TOP = 9
  const o = new Site(k, AROUND.temple.at, 0, fine)
  o.slab(-half, half, -deep, deep, -26, TOP, s.gravel, s.core)
  // a kerb of stone around it, and grass where nobody walks
  for (const g of [-1, 1]) { o.box(0, g * (deep - 2), half * 2, 4, TOP - 0.8, TOP + 0.5, s.travertine); o.box(g * (half - 2), g > 0 ? 0 : 0, 4, deep * 2 - 8, TOP - 0.8, TOP + 0.12, s.travertine) }
  for (const g of [-1, 1]) for (const [u0, u1] of [[-60, 60], [84, 196]]) o.lay([[u0, g * 62], [u1, g * 62], [u1, g * 122], [u0, g * 122]], TOP + 0.08, s.lawn)
  for (let i = 0; i < 12; i++) o.slab(half + i * 1.2, half + (i + 1) * 1.2, -52, 52, -12, TOP - (i + 1) * 0.72, s.travertine, s.trim)
  for (const roma of [false, true]) hall(new Site(k, o.p(-23, 0), roma ? 180 : 0, fine), k, c, TOP, roma ? 3 : 5, o.at)
  // columns: some of them put up again, some only as a stump, and a box hedge for the rest
  for (const g of [-1, 1]) for (const row of [0, 1]) for (let i = 0; i < 15; i++) {
    const [u, w] = [-half + 26 + i * 30.5, g * (deep - 14 - row * 17)]
    const whole = !row && (g > 0 ? i > 4 && i % 7 !== 3 : i > 8 && i !== 12)
    if (row && dot(i * 7 + g) > 0.55) continue
    if (whole) o.column(u, w, { r: 2.9, low: TOP, high: TOP + 46, shaft: s.granite, stone: s.white, sides: 16 })
    else o.stump(u, w, 2.8, TOP, TOP + 2.5 + dot(i * 3 + g + row) * (row ? 2 : 7), s.granite, s.white)
    if (!row && i < 14) o.box(u + 15.2, w, 19, 4, TOP, TOP + 2.8, new T.Color('#6f9f4e'), true)
  }
}
/** A half round end with half a dome over it, and what is left of the walls next to it. It opens to its right. */
function hall(o: Site, k: Kit, c: Coats, TOP: number, long: number, foot: Point) {
  const { m, fine } = o
  k.s.stand(foot)
  const [ax, r, wall, high] = [36.5, 31, 5.5, 44]
  const n = fine ? 14 : 8
  const on = (i: number, rr: number): Point => { const g = PI / 2 + (i / n) * PI; return o.p(ax + cos(g) * rr, sin(g) * rr) }
  const rows = fine ? 6 : 3
  for (let i = 0; i < n; i++) {
    const niche = fine && i % 4 === 2
    m.wall([on(i + 1, r), on(i, r), on(i + 1, r + wall), on(i, r + wall)], TOP, TOP + high, niche ? { half: 2.2, foot: TOP + 5, spring: TOP + 13, up: 2.2 } : null, { front: c.brick, back: c.brick, jamb: c.lining }, { arc: 6 })
    if (niche) m.toward(on(i, r + 3), on(i + 1, r + 3), TOP + 4, TOP + 16, c.rough, o.way(1, 0))
    const dome = (a: number, j: number, rr: number): Corner => { const g = (j / rows) * PI * 0.5; return up(on(a, rr * cos(g)), TOP + high + sin(g) * rr) }
    for (let j = 0; j < rows; j++) {
      const last = j === rows - 1
      const q = [dome(i, j, r), dome(i + 1, j, r), dome(i + 1, j + 1, r), dome(i, j + 1, r)] as [Corner, Corner, Corner, Corner]
      if (last) k.s.triangles([q[0], q[1], q[2]], c.vault)
      else {
        k.quad(...q, c.vault)
        // coffers, as lozenges: a lighter one in each piece
        const s = r - 0.25
        if (fine) k.quad(dome(i + 0.5, j + 0.08, s), dome(i + 0.92, j + 0.5, s), dome(i + 0.5, j + 0.92, s), dome(i + 0.08, j + 0.5, s), c.trim, true)
      }
      const e = [dome(i, j, r + wall), dome(i + 1, j, r + wall), dome(i + 1, j + 1, r + wall), dome(i, j + 1, r + wall)] as [Corner, Corner, Corner, Corner]
      if (last) k.s.triangles([e[0], e[1], e[2]], c.rough); else k.quad(...e, c.rough)
      if (i === 0 || i === n - 1) { const f = i ? n : 0; k.quad(dome(f, j, r), dome(f, j + 1, r), dome(f, j + 1, r + wall), dome(f, j, r + wall), c.brick, true) }
    }
  }
  for (const s of [-1, 1]) for (let i = 0; i < long; i++) {
    const [x0, x1] = [ax + i * 11, ax + (i + 1) * 11]
    const y = TOP + (i < 2 ? high : high - 6 - i * 5 - dot(i + s) * 5)
    const [z0, z1] = [s * r, s * (r + wall)]
    m.wall(s > 0 ? [o.p(x0, z0), o.p(x1, z0), o.p(x0, z1), o.p(x1, z1)] : [o.p(x1, z0), o.p(x0, z0), o.p(x1, z1), o.p(x0, z1)], TOP, y, i % 2 ? { half: 2.6, foot: TOP + 4, spring: TOP + 11, up: 2.6 } : null, { front: c.brick, back: c.brick, jamb: c.lining, top: c.rough, ends: c.brick }, { arc: 6 })
  }
  // its floor, of colored stone, and where the goddess sat
  if (fine) for (let i = 0; i < long + 1; i++) for (let j = 0; j < 7; j++) m.flat([[0, 0], [1, 0], [1, 1], [0, 1]].map(([a, b]) => o.p(ax + (i + a) * 8, -28 + (j + b) * 8)), TOP + 0.1, new T.Color((i + j) % 2 ? '#b9695a' : '#efe3cc'))
  o.box(ax - 14, 0, 14, 14, TOP, TOP + 5, c.pale, true)
}
/** The church that stands on the other end of the platform, with its white front to the Forum, its tower of brick, and a convent around it. */
export const church: Draw = (k, s, fine) => {
  const o = new Site(k, FORUM.church.at, FORUM.church.turn, fine)
  const F = 60
  o.box(0, -4, 36, 128, -8, 60, s.cream, true); for (const g of [-1, 1]) { o.box(g * 26, -8, 18, 112, -8, 32, s.cream, true); o.box(g * 26, -8, 20, 114, 31, 32.4, s.trim); o.quad([g * 18, 40, g > 0 ? 48 : -64], [g * 36.6, 32.4, g > 0 ? 48 : -64], [g * 36.6, 32.4, g > 0 ? -64 : 48], [g * 18, 40, g > 0 ? -64 : 48], s.tiles, true) }
  o.gable(18, -4, 60, 68, 126, s.trim, s.cream); o.roof(18, -67, 58, 60.4, 69.4, s.tiles)
  if (fine) for (const g of [-1, 1]) for (let i = 0; i < 6; i++) { const w = -56 + i * 19; const q = (d: number, y: number): Corner => [g * 18.1, y, w - g * d]; o.quad(q(-2.4, 44), q(2.4, 44), q(2.4, 54), q(-2.4, 54), s.glass, true) }
  // the front: a porch of three arches, four tall pilasters and a gable with somebody on each corner
  o.slab(-37, 37, F, F + 13, -10, 1.8, s.travertine, s.travertine)
  for (const [i, h] of [[-1, 5], [0, 6.6], [1, 5]] as const) { const b = i * 21; const wide = i ? 9.6 : 11.4; o.m.wall([o.p(b + wide, F + 11), o.p(b - wide, F + 11), o.p(b + wide, F + 8), o.p(b - wide, F + 8)], 1.8, 34, { half: h, foot: 1.8, spring: 19, up: h }, { front: s.white, back: s.cream, jamb: s.pale }, { arc: fine ? 9 : 4 }) }
  for (const g of [-1, 1]) { o.box(g * 34, F + 5.5, 7, 12, 1.8, 34, s.white, true); o.box(g * 34, F + 5.5, 8.4, 13.4, 34, 36, s.pale) }
  o.box(0, F + 1, 64, 15, 34, 36, s.pale); o.box(0, F + 7, 45, 6, 36, 72, s.white, true)
  for (const u of [-20.4, -9.8, 9.8, 20.4]) { o.box(u, F + 11.4, 4.4, 2.6, 1.8, 6, s.pale, true); o.box(u, F + 11.2, 3.6, 2, 6, 62, s.pale); o.box(u, F + 11.4, 4.8, 3, 62, 66, s.white) }
  o.box(0, F + 8, 47, 8.4, 66, 72, s.pale); o.gable(23, F + 8, 72, 83, 8, s.pale, s.white)
  o.quad([-4.4, 40, F + 10.1], [4.4, 40, F + 10.1], [4.4, 56, F + 10.1], [-4.4, 56, F + 10.1], s.glass, true)
  for (const u of [-23, 0, 23]) o.statue(u, F + 8, u ? 73.4 : 84.6, 8.4, 0, s.white)
  o.steps(-30, 30, F + 13, 1.8, -3, s.travertine)
  // the tower, storey over storey, each with its little arches
  const [tu, tw, a] = [47, -78, 17.5]
  o.box(tu, tw, a, a, -8, 58, s.brick, true)
  for (let j = 0; j < 5; j++) {
    const [y0, y1] = [58 + j * 17, 58 + (j + 1) * 17]
    o.box(tu, tw, a + 1.6, a + 1.6, y0 - 0.9, y0 + 0.7, s.pale)
    for (let e = 0; e < 4; e++) {
      const t = new Site(k, o.p(tu, tw), o.turn + e * 90, fine)
      const n = fine ? 3 : 1
      for (let i = 0; i < n; i++) { const w = a / n; const u = -a / 2 + i * w; t.m.wall([t.p(u + w, a / 2), t.p(u, a / 2), t.p(u + w, a / 2 - 2), t.p(u, a / 2 - 2)], y0, y1, { half: fine ? 1.75 : 5.4, foot: y0 + 4, spring: y0 + 10.4, up: 1.75 }, { front: s.brick, back: s.brick, jamb: s.pale }, { arc: 5, solid: false }) }
      if (fine) t.bar([-1.2, y0 + 2.4, a / 2 + 0.05], [1.2, y0 + 2.4, a / 2 + 0.05], 0.7, j % 2 ? s.bronze : s.porphyry)
    }
  }
  k.s.stand(o.at)
  o.box(tu, tw, a + 2.4, a + 2.4, 142.4, 144, s.pale)
  { const t = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, j]): Corner => o.c(tu + i * (a / 2 + 1.8), 144, tw + j * (a / 2 + 1.8))); const tip = o.c(tu, 151, tw); t.forEach((q, i) => { k.s.triangles([t[(i + 1) % 4], q, tip], s.tiles); k.s.line(q, tip) }) }
  // the convent, around a court that has the hall of Roma in it. It stands on the platform
  const p = new Site(k, AROUND.temple.at, 0, fine)
  p.house(-141, -58, 192, 40, 46, s.ochre, s, { storeys: 3 }); p.house(-64, -104, 34, 48, 40, s.peach, s, { storeys: 3 }); p.house(-149, 42, 112, 26, 40, s.peach, s, { storeys: 3 }); p.house(-222, 24, 28, 60, 50, s.cream, s, { storeys: 4 })
}

function bases(k: Kit) {
  const c = COATS()
  const m = new Mason(k)
  {
    // the fountain: a kerb, a lawn, and the ring in the middle that the water ran down on
    const { p } = site(k, 'meta')
    const ring = (r0: number, r1: number, y: number, color: T.Color, side: T.Color) => { const [a, b] = [round(28, r1), round(28, r0)]; a.forEach((_, i) => { const j = (i + 1) % 28; const f = [p(...a[i]), p(...a[j]), p(...b[i]), p(...b[j])] as [Point, Point, Point, Point]; m.wall(f, 0, y, null, { front: side, back: side, jamb: side, top: color }, { inked: true }) }) }
    ring(23.5, 26, 1.2, c.pale, c.trim); ring(9, 12, 2.6, c.rough, c.brick)
    m.flat(round(28, 23.5).map((q) => p(...q)), 0.14, c.cap)
  }
  {
    const { box, p } = site(k, 'colossus')
    box(0, 0, 25, 25, 0, 1.4, c.rough, true); box(0, 0, 21, 21, 1.4, 5, c.rough, true)
    // whoever looks after the place has put up a sign, since there is nothing to see
    for (const u of [-2.6, 2.6]) k.bar(up(p(u, 17), 0), up(p(u, 17), 4.4), 0.3, c.beam)
    const f = (u: number, y: number, o: number) => up(p(u, 17 + o), y)
    k.quad(f(-4.6, 2.6, 0.2), f(4.6, 2.6, 0.2), f(4.6, 6, 0.2), f(-4.6, 6, 0.2), c.pale, true); k.quad(f(4.6, 2.6, 0.1), f(-4.6, 2.6, 0.1), f(-4.6, 6, 0.1), f(4.6, 6, 0.1), c.beam)
    ;['THE COLOSSUS', '100 FEET HIGH', 'MISSING'].forEach((l, i) => write(k.s, l, 0.66, c.dark, (u, v) => f(u, 5.35 - i * 1.02 + v, 0.24), 0.5))
  }
}

/** The holy road, in dark stones as large as a table: from the fountain past the temple, over the top under the arch of Titus and down through the Forum. Each piece goes by the land it is on. */
export function road(k: Kit, s: Stones) {
  k.s.follow()
  const m = new Mason(k)
  const lines: [Point[], number][] = [[[[-458, 11], [-404, 60], [-372, 150], [-353, 250], [-338, 380], [-322, 480]], 11], [[[-404, 60], [-352, 20], [-318, 6]], 8], ...HOLY_ROAD]
  for (const [line, half] of lines) line.slice(1).forEach((b, i) => {
    const a = line[i]
    const long = hypot(b[0] - a[0], b[1] - a[1])
    const side = (j: number): Point => { const [p, q] = [line[max(0, j - 1)], line[min(line.length - 1, j + 1)]]; const l = hypot(q[0] - p[0], q[1] - p[1]); return [-(q[1] - p[1]) / l, (q[0] - p[0]) / l] }
    const [s0, s1] = [side(i), side(i + 1)]
    const n = Math.ceil(long / 7)
    const at = (f: number, o: number): Point => [a[0] + (b[0] - a[0]) * f + (s0[0] + (s1[0] - s0[0]) * f) * o, a[1] + (b[1] - a[1]) * f + (s0[1] + (s1[1] - s0[1]) * f) * o]
    const strips = [[-half - 1.3, -half, s.kerb], ...[-1, -0.5, 0, 0.5].map((f) => [f * half, (f + 0.5) * half, s.basalt]), [half, half + 1.3, s.kerb]] as [number, number, T.Color][]
    for (let j = 0; j < n; j++) for (const [o0, o1, color] of strips) m.flat([at(j / n, o0), at((j + 1) / n, o0), at((j + 1) / n, o1), at(j / n, o1)], 0.2, color)
  })
  k.s.stand([0, 0])
}
/** The open square, where stones of every size lie the way they always have. It is level there. */
export const square: Draw = (k, s) => {
  const o = new Site(k, GROUNDS[0].at, 0)
  const [x, z] = GROUNDS[0].at
  o.lay(([[-2188, -96], [-2150, -150], [-2010, -126], [-1868, -92], [-1840, -20], [-1935, 6], [-2256, -18]] as Point[]).map(([u, w]) => [u - x, w - z]), 0.12, s.paving)
}
/** Pines on the slopes and along the platform, and cypresses in threes. */
export const trees: Draw = (k, _s, fine) => {
  for (const [x, z, high, wide] of PINES) pine(k, x, z, high, wide, fine)
  for (const [x, z, high] of CYPRESSES) cypress(k, x, z, high, fine)
}

/** All of it, a piece at a time, and where the middle of each is: famous/forum-live.ts puts up what is near. */
export const PIECES: { at: Point; reach: number; draw: Draw[] }[] = [
  { at: [-320, 60], reach: 330, draw: [(k) => { arch(k); bases(k) }] },
  { at: [-760, 0], reach: 380, draw: [temple, church, titus] },
  { at: [-1340, -200], reach: 420, draw: [maxentius, romulus, faustina] },
  { at: [-1640, 130], reach: 380, draw: [castor, caesar, vesta, vestals, palace, bigHall] },
  { at: [-2130, -110], reach: 420, draw: [square, aemilia, curia, severus, saturn, vespasian, rostra, phocas, julia] },
  { at: [-2740, -480], reach: 480, draw: [king, senate, altar] },
  { at: [-1200, 60], reach: 1100, draw: [trees] },
]
export function forum(k: Kit) {
  const s = STONES()
  for (const p of PIECES) for (const d of p.draw) d(k, s, true)
  road(k, s)
}
