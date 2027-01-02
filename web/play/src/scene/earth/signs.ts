/**
 * Signs that want to be seen: neon, light bulbs, arrows, and for every trade a picture in tubes and a giant thing on the roof. All
 * of it is ours, and none of the shops is anybody else's. A new trade needs a line in ICONS and one in TOPS.
 */
import * as T from 'three'
import type { Brand, Trade } from '@/rules/earth/brands'
import type { Point } from '@/rules/home/plan'
import { lengthOf, write } from '@/engine/paint/letters'
import { type Corner, neon, roomPaint, type Solid } from '@/engine/paint/solid'

/** A spot on the face of a sign: to the right, up, and out of it. */
export type Place = (u: number, v: number, off?: number) => Corner
type Tube = [color: string, ...line: Point[]]

/** What hangs in the window. */
export const OPEN = ['OPEN', 'OPEN-ISH', 'OPEN', 'YES', 'STILL OPEN', 'OPEN', 'WE EXIST']
const NIGHT = new T.Color('#1b1530')

/** One bent tube, as a flat band with a dim one around it. */
export function tube(s: Solid, [color, ...line]: Tube, wide: number, place: Place) {
  for (const [w, much, off] of [[wide * 2.6, 0.32, 0], [wide, 1, 0.05]] as const) line.slice(1).forEach(([u, v], i) => {
    const [a, b] = line[i]
    const l = Math.hypot(u - a, v - b) || 1
    const [dx, dy] = [((u - a) / l) * w * 0.5, ((v - b) / l) * w * 0.5]
    const q = [[a - dx * 0.8 - dy, b - dy * 0.8 + dx], [a - dx * 0.8 + dy, b - dy * 0.8 - dx], [u + dx * 0.8 + dy, v + dy * 0.8 - dx], [u + dx * 0.8 - dy, v + dy * 0.8 + dx]].map(([x, y]) => place(x, y, off))
    s.triangles([q[0], q[1], q[2], q[0], q[2], q[3]], neon(color, much))
  })
}
/** A line in letters of neon. */
export function neonText(s: Solid, text: string, high: number, color: string, place: Place) {
  write(s, text, high, neon(color, 0.32), (u, v) => place(u, v, 0), 0.95)
  write(s, text, high, neon(color), (u, v) => place(u, v, 0.05), 0.5)
}
/** A word in the window, on a dark plate that keeps it apart from the light behind it. */
export function windowText(s: Solid, text: string, high: number, color: string, place: Place) {
  const [w, h] = [(lengthOf(text) * high) / 2 + high * 0.5, high * 0.95]
  slab(s, [[-w, -h], [w, -h], [w, h], [-w, h]], 0.08, NIGHT, place)
  neonText(s, text, high, color, (u, v, off = 0) => place(u, v, off + 0.06))
}
/** The glass of a shop with the lights off. */
export const DIM = new T.Color('#33435a')
/** The card on a door that is locked: that it is, and why. place: around the middle of it. wide: how much room there is. */
export function closedCard(s: Solid, why: string, wide: number, place: Place) {
  const w = Math.min(3.6, wide)
  // as short a line as the words allow, and never more than three
  const words = why.split(' ')
  const rows = [1, 2, 3].map((n) => { const most = Math.max(...words.map(lengthOf), lengthOf(why) / n + (n > 1 ? 1.2 : 0)); return words.reduce<string[]>((all, o) => { const last = all.at(-1); if (last !== undefined && lengthOf(`${last} ${o}`) <= most) all[all.length - 1] += ` ${o}`; else all.push(o); return all }, []) })
  const of = rows.map((r) => ({ r, high: Math.min(0.42, (w - 0.4) / Math.max(...r.map(lengthOf))) })).sort((a, b) => b.high - a.high)[0]
  const big = Math.min(0.62, (w - 0.5) / lengthOf('CLOSED'))
  const tall = big * 1.9 + of.r.length * of.high * 1.5 + 0.35
  slab(s, [[-w / 2, -tall / 2], [w / 2, -tall / 2], [w / 2, tall / 2], [-w / 2, tall / 2]], 0.06, roomPaint('#f4ecd8'), place)
  for (const k of [-1, 1]) s.line(place((k * w) / 2, tall / 2, 0.01), place(0, tall / 2 + w * 0.22, 0.01))
  write(s, 'CLOSED', big, roomPaint('#c2402f'), (u, v) => place(u, tall / 2 - big * 1.05 + v, 0.03), 0.9)
  of.r.forEach((r, i) => write(s, r, of.high, roomPaint('#2a2438'), (u, v) => place(u, tall / 2 - big * 1.9 - of.high * (0.75 + i * 1.5) + v, 0.03), 0.6))
}
/** Light bulbs along a line, about every so many feet. */
export function bulbs(s: Solid, line: Point[], every: number, color: string, place: Place) {
  const lit = neon(color)
  line.slice(1).forEach(([u, v], i) => {
    const [a, b] = line[i]
    const n = Math.max(1, Math.round(Math.hypot(u - a, v - b) / every))
    for (let k = 0; k < n; k++) {
      const [x, y] = [a + ((u - a) * k) / n, b + ((v - b) * k) / n]
      const r = every * 0.2
      const q = [0, 1, 2, 3, 4, 5].map((j) => place(x + Math.cos((j * Math.PI) / 3) * r, y + Math.sin((j * Math.PI) / 3) * r, 0.08))
      for (let j = 1; j < 5; j++) s.triangles([q[0], q[j], q[j + 1]], lit)
    }
  })
}
/** A board of any outline, a foot thick at most. */
export function slab(s: Solid, outline: Point[], deep: number, color: T.Color, place: Place) {
  for (const t of T.ShapeUtils.triangulateShape(outline.map(([u, v]) => new T.Vector2(u, v)), [])) for (const off of [0, -deep]) s.triangles(t.map((i) => place(...outline[i], off)), color)
  outline.forEach((p, i) => {
    const q = outline[(i + 1) % outline.length]
    const c = [place(...p, 0), place(...q, 0), place(...q, -deep), place(...p, -deep)]
    s.triangles([c[0], c[1], c[2], c[0], c[2], c[3]], color)
    s.line(c[0], c[1])
    s.line(c[3], c[2])
  })
}
/** A bent arrow with bulbs in it, that starts at the top and points down and to the right. */
export function arrow(s: Solid, place: Place, [u, v]: Point, color: string) {
  const at: Place = (a, b, off = 0) => place(u + a, v + b, off)
  slab(s, [[-3, 3.4], [2, 3.4], [2, 1.8], [-1.4, 1.8], [-1.4, -3.2], [0.4, -3.2], [-2.2, -6.4], [-4.8, -3.2], [-3, -3.2]], 0.5, new T.Color(color), at)
  bulbs(s, [[1.4, 2.6], [-2.2, 2.6], [-2.2, -5.4]], 0.95, '#fff3c4', at)
}

const round = (color: string, u: number, v: number, r: number, from = 0, to = 360): Tube => [color, ...Array.from({ length: 13 }, (_, i): Point => { const a = ((from + ((to - from) * i) / 12) * Math.PI) / 180; return [u + Math.cos(a) * r, v + Math.sin(a) * r] })]
const [PINK, MINT, SUN, SKY, FIRE, MILK, PLUM] = ['#ff5fa2', '#5dffb5', '#ffd84a', '#59c8ff', '#ff6a3d', '#fff4dc', '#b98bff']
/** A picture for each trade in a few tubes, from -1 to 1 both ways. */
const ICONS: Record<Trade, Tube[]> = {
  fuel: [['#c8f04a', [0, 1], [0.36, 0.35], [0.62, -0.15], [0.55, -0.62], [0.2, -0.92], [-0.2, -0.92], [-0.55, -0.62], [-0.62, -0.15], [-0.36, 0.35], [0, 1]], round(MILK, -0.2, -0.15, 0.17), round(MILK, 0.24, -0.1, 0.12), round(PINK, 0, -0.42, 0.24, 200, 340)],
  groceries: [[MINT, [-0.9, 0.6], [-0.6, 0.6], [-0.35, -0.4], [0.6, -0.4], [0.8, 0.3], [-0.5, 0.3]], round(SUN, -0.2, -0.75, 0.16), round(SUN, 0.45, -0.75, 0.16), [FIRE, [0, 0.35], [0.25, 0.95], [0.4, 0.35]]],
  hardware: [[SUN, [0, -0.95], [0, 0.35]], [SKY, [-0.6, 0.35], [0.5, 0.35], [0.85, 0.6], [0.5, 0.85], [-0.6, 0.85], [-0.6, 0.35]], [FIRE, [0.55, -0.9], [0.6, -0.4], [0.85, -0.2]]],
  coffee: [[MILK, [-0.6, 0.15], [-0.45, -0.8], [0.35, -0.8], [0.5, 0.15], [-0.6, 0.15]], round(MILK, 0.52, -0.25, 0.28, -80, 80), round(SUN, -0.05, 0.62, 0.32, 60, 300), round(PINK, 0.1, 0.62, 0.25, 90, 270)],
  food: [round(SUN, 0, 0.1, 0.8, 0, 180), [MINT, [-0.9, -0.05], [-0.6, -0.2], [-0.3, -0.05], [0, -0.2], [0.3, -0.05], [0.6, -0.2], [0.9, -0.05]], [FIRE, [-0.8, -0.4], [0.8, -0.4]], [SUN, [-0.8, -0.62], [-0.6, -0.85], [0.6, -0.85], [0.8, -0.62]], round(MILK, 0.2, 0.42, 0.2)],
  burgers: [[SUN, [-0.8, 0.1], [-0.65, 0.55], [-0.3, 0.8], [0.3, 0.8], [0.65, 0.55], [0.8, 0.1], [-0.8, 0.1]], [MINT, [-0.9, -0.12], [-0.6, -0.27], [-0.3, -0.12], [0, -0.27], [0.3, -0.12], [0.6, -0.27], [0.9, -0.12]], [FIRE, [-0.82, -0.45], [0.82, -0.45]], [SUN, [-0.8, -0.66], [-0.65, -0.88], [0.65, -0.88], [0.8, -0.66], [-0.8, -0.66]]],
  pizza: [[SUN, [-0.75, 0.65], [0, -0.95], [0.75, 0.65]], [FIRE, [-0.8, 0.7], [-0.4, 0.86], [0, 0.9], [0.4, 0.86], [0.8, 0.7]], round(FIRE, -0.15, 0.3, 0.17), round(FIRE, 0.28, 0.42, 0.13), round(FIRE, 0.04, -0.25, 0.14)],
  tacos: [round(SUN, 0, -0.5, 0.85, 0, 180), [SUN, [-0.85, -0.5], [0.85, -0.5]], [MINT, [-0.75, 0.1], [-0.6, 0.45], [-0.35, 0.35], [-0.15, 0.65], [0.1, 0.45], [0.35, 0.6], [0.5, 0.3], [0.78, 0.1]], [FIRE, [-0.3, -0.1], [-0.1, -0.1]], [FIRE, [0.2, 0], [0.4, -0.1]]],
  noodles: [round(SKY, 0, 0, 0.8, 180, 360), [SKY, [-0.95, 0], [0.95, 0]], [SUN, [-0.45, 0.05], [-0.3, 0.3], [-0.5, 0.5], [-0.3, 0.75]], [SUN, [-0.1, 0.05], [0.05, 0.3], [-0.15, 0.5], [0.05, 0.75]], [FIRE, [0.2, 0.05], [0.75, 0.95]], [FIRE, [0.4, 0.05], [0.95, 0.85]]],
  ice: [[SUN, [-0.42, -0.1], [0, -0.98], [0.42, -0.1], [-0.42, -0.1]], round(PINK, -0.24, 0.15, 0.3), round(MINT, 0.26, 0.15, 0.3), round(MILK, 0, 0.55, 0.3), round(FIRE, 0, 0.92, 0.08)],
  donuts: [round(PINK, 0, 0, 0.85), round(SUN, 0, 0, 0.3), [SKY, [-0.55, 0.2], [-0.4, 0.4]], [MINT, [0.1, 0.55], [0.3, 0.5]], [SUN, [0.5, 0], [0.6, -0.22]], [MILK, [-0.2, -0.6], [0, -0.52]], [MINT, [-0.6, -0.25], [-0.48, -0.4]]],
  bank: [round(PINK, -0.05, -0.05, 0.62), round(PINK, -0.05, -0.12, 0.2), [PINK, [0.4, 0.35], [0.55, 0.75], [0.15, 0.55]], [SKY, [-0.6, 0.25], [0.5, 0.25]], [SUN, [-0.25, 0.75], [0.05, 0.75]]],
  pharmacy: [[MINT, [-0.25, 0.75], [0.25, 0.75], [0.25, 0.25], [0.75, 0.25], [0.75, -0.25], [0.25, -0.25], [0.25, -0.75], [-0.25, -0.75], [-0.25, -0.25], [-0.75, -0.25], [-0.75, 0.25], [-0.25, 0.25], [-0.25, 0.75]], round(PINK, 0, 0.05, 0.16, 200, 340)],
  library: [[SKY, [0, 0.6], [-0.8, 0.75], [-0.8, -0.6], [0, -0.75], [0.8, -0.6], [0.8, 0.75], [0, 0.6], [0, -0.75]]],
  cinema: [[FIRE, [-0.5, 0.1], [-0.35, -0.9], [0.35, -0.9], [0.5, 0.1], [-0.5, 0.1]], [MILK, [0, 0.05], [0, -0.85]], round(SUN, -0.32, 0.35, 0.2), round(SUN, 0.05, 0.55, 0.23), round(SUN, 0.38, 0.33, 0.19)],
  clothes: [[PINK, [-0.25, 0.75], [-0.9, 0.35], [-0.7, 0], [-0.45, 0.15], [-0.45, -0.85], [0.45, -0.85], [0.45, 0.15], [0.7, 0], [0.9, 0.35], [0.25, 0.75], [0, 0.55], [-0.25, 0.75]], [SUN, [0.45, -0.1], [0.9, -0.4], [0.75, -0.65], [0.45, -0.45]]],
  doctor: [[FIRE, [-0.8, 0], [-0.3, 0], [-0.1, 0.6], [0.15, -0.6], [0.35, 0], [0.8, 0]]],
  school: [[SUN, [-0.9, 0.3], [0, 0.7], [0.9, 0.3], [0, -0.1], [-0.9, 0.3]], [SUN, [0.7, 0.35], [0.7, -0.4]]],
  gym: [[MILK, [-0.4, 0], [0.4, 0]], [FIRE, [-0.4, 0.6], [-0.4, -0.6], [-0.7, -0.6], [-0.7, 0.6], [-0.4, 0.6]], [FIRE, [0.4, 0.6], [0.4, -0.6], [0.7, -0.6], [0.7, 0.6], [0.4, 0.6]]],
  park: [[MINT, [0, 0.9], [0.6, -0.4], [-0.6, -0.4], [0, 0.9]], [SUN, [0, -0.4], [0, -0.9]]],
  garage: [round(MILK, 0, 0, 0.78), round(SUN, 0, 0, 0.32), [SUN, [0.25, 0.25], [0.95, 0.95]], [SUN, [-0.25, -0.25], [-0.95, -0.95]]],
  oil: [[SUN, [0, 0.9], [0.42, 0.2], [0.5, -0.2], [0.35, -0.55], [0, -0.7], [-0.35, -0.55], [-0.5, -0.2], [-0.42, 0.2], [0, 0.9]], [MILK, [-0.25, -0.15], [-0.18, -0.4], [0, -0.48]]],
  tires: [round(MILK, 0, 0, 0.85), round(MILK, 0, 0, 0.5), round(SUN, 0, 0, 0.16), ...[0, 1, 2, 3, 4].map((i) => { const a = (i * 2 * Math.PI) / 5 + Math.PI / 2; return [SUN, [Math.cos(a) * 0.18, Math.sin(a) * 0.18], [Math.cos(a) * 0.48, Math.sin(a) * 0.48]] as Tube })],
  parts: [[MILK, [-0.25, 0.9], [0.25, 0.9], [0.25, 0.6], [-0.25, 0.6], [-0.25, 0.9]], [SUN, [-0.35, 0.55], [0.35, 0.55], [0.35, 0.15], [-0.35, 0.15], [-0.35, 0.55]], [MILK, [-0.22, 0.1], [-0.22, -0.55]], [MILK, [0.22, 0.1], [0.22, -0.55]], [MILK, [-0.22, -0.15], [0.22, -0.15]], [MILK, [-0.22, -0.4], [0.22, -0.4]], [FIRE, [0.1, -0.62], [0.1, -0.9], [-0.25, -0.9]]],
  dealer: [[FIRE, [-0.95, -0.35], [-0.9, 0.02], [-0.5, 0.1], [-0.25, 0.5], [0.35, 0.5], [0.6, 0.1], [0.92, 0], [0.95, -0.35], [-0.95, -0.35]], [SKY, [-0.35, 0.12], [-0.17, 0.36], [0.27, 0.36], [0.43, 0.12], [-0.35, 0.12]], round(MILK, -0.52, -0.42, 0.2), round(MILK, 0.52, -0.42, 0.2)],
  wash: [round(SKY, -0.3, -0.2, 0.5), round(MILK, 0.45, 0.35, 0.32), round(PINK, 0.45, -0.55, 0.2), round(MILK, -0.42, 0, 0.18, 90, 180)],
  salon: [round(PLUM, -0.5, -0.55, 0.28), round(PLUM, 0.5, -0.55, 0.28), [MILK, [-0.35, -0.3], [0.45, 0.9]], [MILK, [0.35, -0.3], [-0.45, 0.9]]],
  pets: [round(SUN, 0, -0.35, 0.38), round(SUN, -0.6, 0.2, 0.18), round(SUN, -0.22, 0.55, 0.19), round(SUN, 0.22, 0.55, 0.19), round(SUN, 0.6, 0.2, 0.18)],
  // a ball that has just left, and what it left from
  sports: [round(MILK, 0.5, 0.55, 0.3), [SKY, [0.1, 0.2], [-0.12, 0]], [SKY, [0.32, 0.02], [0.16, -0.2]], [SUN, [0.1, -0.85], [-0.5, -0.85], [-0.62, -0.6], [-0.2, -0.55], [-0.75, 0.9]]],
  stuff: [[SKY, [-0.75, 0.1], [-0.75, -0.85], [0.75, -0.85], [0.75, 0.1], [-0.75, 0.1], [-0.95, 0.45]], [SKY, [0.75, 0.1], [0.95, 0.45]], [PINK, [-0.25, 0.6], [0, 0.9], [0.25, 0.6], [0, 0.4], [0, 0.25]]],
  // a glass at an angle, with a stick in it that somebody will lose an eye to
  bar: [[MINT, [-0.78, 0.7], [0.78, 0.7], [0, -0.12], [-0.78, 0.7]], [MINT, [0, -0.12], [0, -0.85]], [MINT, [-0.42, -0.88], [0.42, -0.88]], [SUN, [-0.1, 0.32], [0.62, 1.02]], round(FIRE, 0.12, 0.5, 0.15)],
  pub: [[SUN, [-0.62, 0.42], [-0.55, -0.88], [0.35, -0.88], [0.42, 0.42]], round(SUN, 0.42, -0.22, 0.34, -86, 86), [MILK, [-0.72, 0.42], [-0.74, 0.7], [-0.5, 0.86], [-0.22, 0.76], [-0.02, 0.96], [0.28, 0.8], [0.52, 0.7], [0.5, 0.42], [-0.72, 0.42]], [FIRE, [-0.3, 0.1], [-0.27, -0.55]], [FIRE, [0.08, 0.1], [0.06, -0.55]]],
  club: [round(PINK, 0, -0.05, 0.72), [SKY, [-0.7, 0.1], [0.7, 0.1]], [SKY, [-0.66, -0.32], [0.66, -0.32]], [PLUM, [-0.28, 0.6], [-0.34, -0.05], [-0.26, -0.7]], [PLUM, [0.28, 0.6], [0.34, -0.05], [0.26, -0.7]], [MILK, [0, 0.68], [0, 1]], [SUN, [0.72, 0.66], [0.92, 0.92]], [SUN, [-0.72, 0.66], [-0.92, 0.92]]],
  garden: [[SUN, [-0.9, 0.12], [0.9, 0.12]], [SUN, [-0.95, -0.3], [-0.5, -0.3]], [SUN, [0.5, -0.3], [0.95, -0.3]], [SUN, [-0.45, 0.12], [-0.7, -0.85]], [SUN, [0.45, 0.12], [0.7, -0.85]], [MINT, [-0.2, 0.2], [-0.2, 0.62], [0.16, 0.62], [0.16, 0.2]], [MILK, [-0.24, 0.74], [0.2, 0.74]]],
  theater: [round(SUN, -0.34, 0.12, 0.5, 170, 370), [SUN, [-0.84, 0.2], [-0.8, 0.78], [0.1, 0.78], [0.16, 0.2]], round(SUN, -0.34, 0.12, 0.24, 200, 340), round(SKY, 0.42, -0.42, 0.4, 170, 370), [SKY, [0.02, -0.34], [0.08, 0.08], [0.82, 0.08], [0.82, -0.34]], round(SKY, 0.42, -0.72, 0.2, 30, 150)],
  trattoria: [round(MILK, 0, -0.2, 0.75, 180, 360), [MILK, [-0.95, -0.2], [0.95, -0.2]], round(SUN, 0, 0, 0.5, 0, 180), round(SUN, 0, 0, 0.26, 0, 180), round(FIRE, 0, 0.62, 0.17)],
  bistro: [[MILK, [-0.75, 0.9], [-0.75, -0.9]], [MILK, [-0.95, 0.9], [-0.95, 0.4], [-0.55, 0.4], [-0.55, 0.9]], [PINK, [0, 0.8], [0.1, 0.2], [0.45, 0], [0.8, 0.2], [0.9, 0.8], [0, 0.8]], [PINK, [0.45, 0], [0.45, -0.85]], [PINK, [0.1, -0.88], [0.8, -0.88]]],
  sushi: [[MILK, [-0.85, -0.5], [-0.7, -0.1], [0.7, -0.1], [0.85, -0.5], [-0.85, -0.5]], [FIRE, [-0.95, 0.02], [-0.6, 0.42], [0.55, 0.42], [0.95, 0.1]], [MINT, [-0.15, 0.42], [-0.15, -0.5]], [MINT, [0.15, 0.42], [0.15, -0.5]], [SUN, [-0.9, 0.75], [0.9, 0.95]]],
  curry: [round(SUN, -0.1, -0.1, 0.7, 180, 360), [SUN, [-0.95, -0.1], [0.95, -0.1]], [FIRE, [0, 0.1], [0.35, 0.3], [0.55, 0.75], [0.15, 0.6], [0, 0.1]], [MINT, [0.55, 0.75], [0.7, 0.95]]],
  steak: [[FIRE, [-0.7, -0.5], [-0.85, 0.1], [-0.4, 0.65], [0.3, 0.7], [0.85, 0.3], [0.6, -0.2], [0.1, -0.2], [-0.2, -0.65], [-0.7, -0.5]], [MILK, [-0.4, 0.35], [-0.15, 0.1], [0.15, 0.35]], [MILK, [-0.15, 0.1], [-0.3, -0.25]]],
  seafood: [[SKY, [-0.9, 0], [-0.4, 0.5], [0.2, 0.45], [0.55, 0], [0.2, -0.45], [-0.4, -0.5], [-0.9, 0]], [SKY, [0.55, 0], [0.95, 0.45], [0.95, -0.45], [0.55, 0]], round(MILK, -0.5, 0.12, 0.1)],
  chicken: [round(SUN, -0.2, 0.25, 0.55), [MILK, [0.18, -0.15], [0.6, -0.6]], round(MILK, 0.76, -0.6, 0.15), round(MILK, 0.62, -0.78, 0.15), [FIRE, [-0.45, 0.4], [-0.2, 0.55]]],
  kebab: [[MILK, [0, 0.98], [0, -0.98]], [FIRE, [-0.6, 0.65], [0.6, 0.65], [0.25, -0.7], [-0.25, -0.7], [-0.6, 0.65]], [SUN, [-0.5, 0.25], [0.5, 0.25]], [SUN, [-0.38, -0.2], [0.38, -0.2]]],
  sandwiches: [[SUN, [-0.85, 0.15], [0, 0.85], [0.85, 0.15], [-0.85, 0.15]], [MINT, [-0.9, -0.05], [-0.6, -0.2], [-0.3, -0.05], [0, -0.2], [0.3, -0.05], [0.6, -0.2], [0.9, -0.05]], [FIRE, [-0.85, -0.38], [0.85, -0.38]], [SUN, [-0.85, -0.55], [0.85, -0.55], [0.85, -0.8], [-0.85, -0.8], [-0.85, -0.55]]],
  tea: [round(MINT, 0, -0.15, 0.55), [MINT, [0.5, 0], [0.9, 0.4]], round(MINT, -0.62, -0.1, 0.25, 90, 270), [MINT, [-0.3, 0.42], [0.3, 0.42]], round(SUN, 0, 0.56, 0.1)],
  bakery: [[SUN, [-0.9, -0.35], [-0.8, 0.2], [-0.3, 0.5], [0.3, 0.5], [0.8, 0.2], [0.9, -0.35], [-0.9, -0.35]], [MILK, [-0.45, 0.3], [-0.3, -0.05]], [MILK, [0, 0.35], [0.15, 0]], [MILK, [0.42, 0.28], [0.55, -0.05]]],
  sweets: [round(PINK, 0, 0, 0.42), [PINK, [-0.4, 0.12], [-0.9, 0.45], [-0.9, -0.45], [-0.4, -0.12]], [PINK, [0.4, 0.12], [0.9, 0.45], [0.9, -0.45], [0.4, -0.12]], [MILK, [-0.2, 0.3], [0.2, -0.3]]],
  butcher: [[MILK, [-0.85, 0.75], [0.35, 0.75], [0.35, 0], [-0.85, 0], [-0.85, 0.75]], [FIRE, [0.35, 0.6], [0.95, 0.6]], [PINK, [-0.6, -0.4], [0.6, -0.4]], round(PINK, -0.75, -0.4, 0.17), round(PINK, 0.75, -0.4, 0.17)],
  greens: [[FIRE, [0, -0.95], [-0.35, 0.25], [0.35, 0.25], [0, -0.95]], [MINT, [0, 0.25], [-0.45, 0.85]], [MINT, [0, 0.25], [0, 0.98]], [MINT, [0, 0.25], [0.45, 0.85]]],
  corner: [[SKY, [-0.8, -0.85], [-0.8, 0.3], [0.8, 0.3], [0.8, -0.85], [-0.8, -0.85]], [FIRE, [-0.95, 0.3], [-0.75, 0.8], [0.75, 0.8], [0.95, 0.3]], [SUN, [-0.15, -0.85], [-0.15, -0.05], [0.35, -0.05], [0.35, -0.85]]],
  wine: [[MINT, [-0.15, 0.95], [-0.15, 0.4], [-0.4, 0.1], [-0.4, -0.9], [0.4, -0.9], [0.4, 0.1], [0.15, 0.4], [0.15, 0.95], [-0.15, 0.95]], [PINK, [-0.4, -0.15], [0.4, -0.15]], [PINK, [-0.4, -0.6], [0.4, -0.6]]],
  florist: [round(PINK, 0, 0.68, 0.24), round(PINK, 0.32, 0.4, 0.24), round(PINK, -0.32, 0.4, 0.24), round(SUN, 0, 0.42, 0.13), [MINT, [0, 0.2], [0, -0.95]], [MINT, [0, -0.5], [0.45, -0.15]], [MINT, [0, -0.65], [-0.45, -0.3]]],
  books: [[FIRE, [-0.8, -0.8], [-0.8, 0.7], [-0.4, 0.7], [-0.4, -0.8], [-0.8, -0.8]], [SKY, [-0.25, -0.8], [-0.25, 0.9], [0.1, 0.9], [0.1, -0.8], [-0.25, -0.8]], [SUN, [0.25, -0.8], [0.55, 0.65], [0.9, 0.55], [0.62, -0.8]]],
  optician: [round(SKY, -0.5, 0, 0.38), round(SKY, 0.5, 0, 0.38), round(SKY, 0, 0.02, 0.13, 0, 180), [MILK, [-0.62, -0.1], [-0.42, 0.15]], [MILK, [0.38, -0.1], [0.58, 0.15]]],
  laundry: [[MILK, [-0.75, -0.9], [-0.75, 0.9], [0.75, 0.9], [0.75, -0.9], [-0.75, -0.9]], round(SKY, 0, -0.2, 0.48), [SKY, [-0.4, -0.25], [-0.1, -0.1], [0.15, -0.3], [0.42, -0.15]], [FIRE, [-0.55, 0.65], [-0.3, 0.65]]],
  hotel: [[SKY, [-0.95, 0.6], [-0.95, -0.6]], [SKY, [-0.95, -0.25], [0.95, -0.25], [0.95, -0.6]], round(MILK, -0.6, 0.05, 0.18), [PINK, [-0.3, -0.1], [-0.3, 0.2], [0.75, 0.15], [0.95, -0.1]], [SUN, [0.3, 0.5], [0.65, 0.5], [0.3, 0.88], [0.65, 0.88]]],
  souvenirs: [round(SKY, 0, 0.1, 0.62), [SKY, [-0.62, -0.62], [0.62, -0.62]], [SKY, [-0.62, -0.62], [-0.45, -0.32]], [SKY, [0.62, -0.62], [0.45, -0.32]], [FIRE, [-0.25, -0.3], [-0.25, 0.1], [0, 0.35], [0.25, 0.1], [0.25, -0.3]]],
  jewelry: [round(SUN, 0, -0.3, 0.6), [SKY, [0, 0.3], [-0.38, 0.65], [-0.2, 0.92], [0.2, 0.92], [0.38, 0.65], [0, 0.3]], [SKY, [-0.38, 0.65], [0.38, 0.65]]],
  furniture: [[FIRE, [-0.6, 0.9], [-0.5, -0.1], [0.5, -0.1], [0.6, 0.9], [-0.6, 0.9]], [SUN, [-0.75, -0.1], [0.75, -0.1], [0.75, -0.35], [-0.75, -0.35], [-0.75, -0.1]], [MILK, [-0.6, -0.35], [-0.7, -0.95]], [MILK, [0.6, -0.35], [0.7, -0.95]]],
  phones: [[SKY, [-0.45, -0.95], [-0.45, 0.95], [0.45, 0.95], [0.45, -0.95], [-0.45, -0.95]], [MINT, [-0.25, -0.55], [-0.25, -0.2]], [MINT, [0, -0.55], [0, 0.15]], [MINT, [0.25, -0.55], [0.25, 0.5]]],
  toys: [round(SUN, 0, -0.1, 0.62), round(SUN, -0.55, 0.6, 0.24), round(SUN, 0.55, 0.6, 0.24), round(MILK, -0.22, 0.08, 0.08), round(MILK, 0.22, 0.08, 0.08), round(FIRE, 0, -0.25, 0.25, 200, 340)],
  shoes: [[PINK, [-0.85, 0.6], [-0.8, -0.5], [0.9, -0.5], [0.85, -0.15], [0.1, 0.1], [-0.3, 0.6], [-0.85, 0.6]], [MILK, [-0.85, -0.68], [0.9, -0.68]], [MILK, [-0.1, 0.3], [0.08, 0.42]]],
  beauty: [[PLUM, [-0.3, -0.9], [-0.3, 0], [0.3, 0], [0.3, -0.9], [-0.3, -0.9]], [FIRE, [-0.2, 0.05], [-0.2, 0.6], [0.2, 0.92], [0.2, 0.05]], [SUN, [0.65, 0.5], [0.65, 0.9]], [SUN, [0.45, 0.7], [0.85, 0.7]]],
  bikes: [round(MILK, -0.55, -0.3, 0.38), round(MILK, 0.55, -0.3, 0.38), [FIRE, [-0.55, -0.3], [-0.2, 0.35], [0.4, 0.35], [0, -0.3], [-0.55, -0.3]], [FIRE, [-0.2, 0.35], [0, -0.3]], [FIRE, [0.55, -0.3], [0.35, 0.6], [0.6, 0.65]], [SUN, [-0.4, 0.5], [-0.05, 0.5]]],
  antiques: [round(SUN, 0, 0.3, 0.5), [SUN, [-0.6, -0.9], [-0.35, -0.1]], [SUN, [0.6, -0.9], [0.35, -0.1]], [SUN, [-0.6, -0.9], [0.6, -0.9]], [MILK, [0, 0.6], [0, 0.3], [0.22, 0.18]]],
  kiosk: [[MILK, [-0.8, -0.75], [-0.8, 0.75], [0.8, 0.75], [0.8, -0.75], [-0.8, -0.75]], [FIRE, [-0.55, 0.45], [0.55, 0.45]], [SKY, [-0.55, 0.1], [-0.05, 0.1], [-0.05, -0.45], [-0.55, -0.45], [-0.55, 0.1]], [MILK, [0.2, 0.05], [0.55, 0.05]], [MILK, [0.2, -0.22], [0.55, -0.22]], [MILK, [0.2, -0.48], [0.55, -0.48]]],
  bowling: [[MILK, [-0.42, -0.9], [-0.62, -0.35], [-0.35, 0.3], [-0.4, 0.75], [-0.2, 0.95], [0, 0.75], [-0.05, 0.3], [0.2, -0.35], [0, -0.9], [-0.42, -0.9]], [FIRE, [-0.36, 0.36], [-0.04, 0.36]], round(SKY, 0.5, -0.5, 0.38), round(SKY, 0.42, -0.36, 0.05), round(SKY, 0.6, -0.36, 0.05)],
  pool: [round(MILK, -0.3, -0.35, 0.42), round(FIRE, 0.45, -0.35, 0.3), [SUN, [-0.9, 0.9], [0.9, 0.2]], round(MILK, -0.3, -0.35, 0.16)],
  arcade: [[PLUM, [-0.6, -0.9], [-0.6, 0.9], [0.6, 0.9], [0.6, -0.9], [-0.6, -0.9]], [MINT, [-0.4, 0.15], [-0.4, 0.65], [0.4, 0.65], [0.4, 0.15], [-0.4, 0.15]], [SUN, [-0.25, -0.45], [-0.25, -0.12]], round(FIRE, 0.2, -0.3, 0.12)],
  lasertag: [[MINT, [-0.85, 0.35], [0.45, 0.35], [0.45, 0.05], [-0.3, 0.05], [-0.4, -0.7], [-0.75, -0.7], [-0.85, 0.35]], [FIRE, [0.6, 0.2], [0.98, 0.2]], [FIRE, [0.6, 0.45], [0.85, 0.7]], [FIRE, [0.6, -0.05], [0.85, -0.3]]],
  rink: [[MILK, [-0.6, 0.85], [-0.6, -0.35], [0.75, -0.35], [0.7, 0], [0, 0.2], [-0.05, 0.85], [-0.6, 0.85]], [SKY, [-0.8, -0.75], [0.75, -0.75], [0.95, -0.55]], [SKY, [-0.4, -0.35], [-0.4, -0.75]], [SKY, [0.45, -0.35], [0.45, -0.75]]],
  escape: [[SUN, [-0.6, -0.9], [-0.6, 0.1], [0.6, 0.1], [0.6, -0.9], [-0.6, -0.9]], round(MILK, 0, 0.1, 0.42, 0, 180), round(FIRE, 0, -0.3, 0.14), [FIRE, [0, -0.44], [0, -0.7]]],
  art: [[SUN, [-0.9, -0.7], [-0.9, 0.7], [0.9, 0.7], [0.9, -0.7], [-0.9, -0.7]], [MINT, [-0.65, -0.45], [-0.2, 0.2], [0.15, -0.2], [0.4, 0.05], [0.65, -0.45]], round(FIRE, 0.4, 0.38, 0.14)],
  luxury: [[SUN, [-0.95, -0.3], [-0.85, 0.02], [-0.3, 0.14], [0, 0.4], [0.45, 0.36], [0.72, 0.06], [0.95, 0], [0.95, -0.3], [-0.95, -0.3]], round(MILK, -0.55, -0.32, 0.2), round(MILK, 0.55, -0.32, 0.2), [FIRE, [0.72, 0.5], [0.98, 0.5]]],
  cycles: [round(MILK, -0.6, -0.4, 0.36), round(MILK, 0.6, -0.4, 0.36), [SUN, [-0.6, -0.4], [-0.2, 0.1], [0.3, 0.1], [0.6, -0.4]], [SUN, [-0.45, 0.25], [-0.05, 0.22]], [FIRE, [0.3, 0.1], [0.2, 0.55], [0.45, 0.6]]],
  vacant: [round(SUN, -0.45, 0, 0.36), [SUN, [-0.08, 0], [0.9, 0]], [SUN, [0.55, 0], [0.55, -0.32]], [SUN, [0.82, 0], [0.82, -0.32]]],
  office: [[SKY, [-0.85, -0.6], [-0.85, 0.35], [0.85, 0.35], [0.85, -0.6], [-0.85, -0.6]], [SKY, [-0.3, 0.35], [-0.3, 0.68], [0.3, 0.68], [0.3, 0.35]], [SUN, [-0.85, -0.05], [0.85, -0.05]]],
  post: [[SUN, [-0.9, -0.55], [-0.9, 0.55], [0.9, 0.55], [0.9, -0.55], [-0.9, -0.55]], [FIRE, [-0.9, 0.55], [0, -0.1], [0.9, 0.55]]],
}
/** The sign over a door: a picture and the name in neon on a dark board, in a frame that depends on what they sell. */
const signHigh = (brand: Brand, room: number, most: number) => Math.min(most, (room * 0.56) / lengthOf(brand.sign))
/** How far a sign goes up and down from its middle. */
export const signHalf = (brand: Brand, room: number, most = 3.8) => signHigh(brand, room, most) * 0.98 + 0.35
export function shopSign(s: Solid, trade: Trade, brand: Brand, place: Place, room: number, most = 3.8) {
  if (trade === 'vacant') {
    // a cloth tied over where the last one's name was
    const high = signHigh(brand, room, 1.5)
    const [w, h] = [lengthOf(brand.sign) * high * 0.5 + high, high * 0.95]
    slab(s, [[-w, -h * 0.94], [w, -h], [w * 0.99, h], [-w, h * 0.92]], 0.12, new T.Color('#f4ecd8'), place)
    for (const [u, v] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) s.line(place(u * w, v * h, 0), place(u * (w + 1.1), v * (h + 0.35), -0.3))
    write(s, brand.sign, high, new T.Color('#c2402f'), (u, v) => place(u, v, 0.15), 0.95)
    return
  }
  const high = signHigh(brand, room, most)
  // letters that are dark on their board would be lost at night: then the two change places
  const ink = new T.Color(brand.ink).getHSL({ h: 0, s: 0, l: 0 }, T.SRGBColorSpace).l < 0.5 ? brand.band : brand.ink
  const [text, pic] = [lengthOf(brand.sign) * high, high * 0.95]
  const [w, h] = [(text + pic * 3 + high * 1.1) / 2, high * 0.98]
  const shape = [...brand.sign].length % 3
  // a plain board, one with its corners off, or one that leans into the wind
  const outline: Point[] = shape === 0 ? [[-w, -h], [w, -h], [w, h], [-w, h]] : shape === 1 ? [[-w + h * 0.6, -h], [w - h * 0.6, -h], [w, 0], [w - h * 0.6, h], [-w + h * 0.6, h], [-w, 0]] : [[-w, -h], [w - h * 0.35, -h * 0.85], [w + h * 0.35, h * 1.15], [-w + h * 0.2, h]]
  slab(s, outline.map(([u, v]): Point => [u + Math.sign(u) * 0.35, v + Math.sign(v) * 0.35]), 0.7, new T.Color(brand.band), (u, v, off = 0) => place(u, v, off - 0.06))
  slab(s, outline, 0.1, NIGHT, place)
  const border = [...outline, outline[0]]
  if (/^(food|cinema|theater|wash|coffee|stuff|burgers|tacos|ice|donuts)$/.test(trade)) bulbs(s, border, high * 0.62, '#fff0b0', (u, v, off = 0) => place(u * 1.01, v * 1.04, off))
  else tube(s, [brand.band, ...border.map(([u, v]): Point => [u * 0.985, v * 0.92])], high * 0.05, (u, v, off = 0) => place(u, v, off + 0.03))
  const left = -w + pic * 1.55
  for (const t of ICONS[trade]) tube(s, [t[0], ...(t.slice(1) as Point[]).map(([u, v]): Point => [left + u * pic, v * pic * 0.88])], high * 0.075, (u, v, off = 0) => place(u, v, off + 0.06))
  neonText(s, brand.sign, high, ink, (u, v, off = 0) => place(u + pic * 1.15, v, off + 0.06))
}

type Lay = (g: T.BufferGeometry, color: string | T.Color, creases?: number) => void
const ball = (r: number, x: number, y: number, z: number) => new T.SphereGeometry(r, 14, 10).translate(x, y, z)
const drum = (top: number, foot: number, h: number, x = 0, y = 0, z = 0) => new T.CylinderGeometry(top, foot, h, 18).translate(x, y + h / 2, z)
const box = (w: number, h: number, d: number, x = 0, y = 0, z = 0) => new T.BoxGeometry(w, h, d).translate(x, y + h / 2, z)
const bent = (line: [number, number, number][], r: number) => new T.TubeGeometry(new T.CatmullRomCurve3(line.map((p) => new T.Vector3(...p))), 14, r, 7)
const eye = (lay: Lay, x: number, y: number, z: number, r: number, look = 0.3) => { lay(ball(r, x, y, z), '#fbf8ef'); lay(ball(r * 0.42, x + look * r, y, z + r * 0.68), '#1d1a24') }
/** What stands on the roof, as any shop on earth might have it: silly, but nobody there has heard of aliens. It is about one high, one wide, and with its face to the front. */
const TOPS: Partial<Record<Trade, (lay: Lay, brand: Brand) => void>> = {
  fuel: (lay) => {
    lay(new T.LatheGeometry([[0, 0], [0.26, 0.03], [0.4, 0.17], [0.42, 0.33], [0.32, 0.55], [0.14, 0.8], [0, 1.08]].map(([x, y]) => new T.Vector2(x, y)), 18), '#a6d934')
    eye(lay, -0.14, 0.44, 0.27, 0.15); eye(lay, 0.17, 0.5, 0.2, 0.11, -0.2)
    lay(new T.TorusGeometry(0.15, 0.03, 6, 14, Math.PI).rotateZ(Math.PI).translate(0, 0.24, 0.4), '#3d5a12')
  },
  groceries: (lay) => {
    lay(box(0.62, 0.62, 0.4), '#c9a06a', 20)
    lay(drum(0.06, 0.05, 0.6, 0.18, 0.45), '#e7c27d'); lay(new T.ConeGeometry(0.11, 0.5, 10).rotateX(Math.PI).translate(-0.18, 0.72, 0), '#f08a2c')
    for (const i of [-1, 0, 1]) lay(bent([[-0.18, 0.92, 0], [-0.18 + i * 0.07, 1.05, 0], [-0.18 + i * 0.16, 1.14, 0.03]], 0.025), '#5aa845')
    eye(lay, -0.12, 0.4, 0.17, 0.08); eye(lay, 0.1, 0.4, 0.17, 0.08)
  },
  hardware: (lay) => {
    lay(drum(0.06, 0.07, 0.8), '#c98d4a'); lay(box(0.62, 0.22, 0.22, 0.02, 0.76), '#8f9aa6', 20)
    lay(new T.ConeGeometry(0.1, 0.24, 4).rotateZ(Math.PI / 2).translate(-0.4, 0.87, 0), '#8f9aa6', 20)
    lay(bent([[0.42, 0, 0.12], [0.43, 0.3, 0.12], [0.5, 0.42, 0.12], [0.66, 0.44, 0.12]], 0.035), '#c7ccd1'); lay(new T.CylinderGeometry(0.1, 0.1, 0.04, 12).rotateZ(Math.PI / 2).translate(0.68, 0.44, 0.12), '#c7ccd1')
  },
  coffee: (lay) => {
    lay(drum(0.5, 0.42, 0.06), '#efe6d2', 30); lay(drum(0.36, 0.24, 0.52, 0, 0.06), '#fff4dc', 30); lay(drum(0.32, 0.32, 0.02, 0, 0.565), '#4a2d1c', 30)
    lay(new T.TorusGeometry(0.16, 0.045, 8, 16).translate(0.36, 0.34, 0), '#fff4dc')
    lay(new T.TorusGeometry(0.2, 0.08, 8, 16, Math.PI * 1.25).rotateZ(-0.6).translate(0, 0.86, 0), '#ffe08a')
    eye(lay, -0.1, 0.36, 0.28, 0.07); eye(lay, 0.1, 0.36, 0.28, 0.07, -0.3)
  },
  food: (lay) => {
    lay(drum(0.5, 0.42, 0.14), '#d8963c', 40); lay(drum(0.54, 0.54, 0.1, 0, 0.15), '#6b3a22', 40); lay(box(0.86, 0.04, 0.86, 0, 0.25).rotateY(0.5), '#ffcf3f', 20); lay(drum(0.55, 0.52, 0.05, 0, 0.29), '#6fbf4a', 40)
    lay(new T.SphereGeometry(0.52, 18, 9, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 0.8, 1).translate(0, 0.42, 0), '#e8a647')
    for (const x of [-0.24, -0.08, 0.08, 0.24]) lay(box(0.11, 0.11, 0.05, x, 0.31, 0.5), '#fffdf4', 20)
    eye(lay, -0.17, 0.72, 0.36, 0.13); eye(lay, 0.18, 0.76, 0.32, 0.17, -0.2)
  },
  pizza: (lay) => {
    lay(new T.CylinderGeometry(0.62, 0.62, 0.09, 3).rotateX(Math.PI / 2).rotateZ(Math.PI / 6 + Math.PI).scale(0.9, 1.12, 1).translate(0, 0.66, 0), '#ffd25a', 40)
    lay(new T.CapsuleGeometry(0.1, 0.92, 4, 10).rotateZ(Math.PI / 2).translate(0, 1.02, 0), '#c98240')
    for (const [x, y] of [[-0.2, 0.86], [0.24, 0.8], [0.02, 0.36]]) lay(new T.CylinderGeometry(0.11, 0.11, 0.05, 14).rotateX(Math.PI / 2).translate(x, y, 0.06), '#c93a2c', 40)
    eye(lay, -0.1, 0.64, 0.1, 0.1); eye(lay, 0.12, 0.62, 0.1, 0.08, -0.2)
  },
  tacos: (lay) => {
    for (const k of [-1, 1]) lay(new T.CylinderGeometry(0.6, 0.6, 0.05, 24, 1, false, Math.PI / 2, Math.PI).rotateX(-Math.PI / 2).rotateX(k * 0.2).translate(0, 0.04, k * 0.16), '#f2b84b', 40)
    for (let i = 0; i < 9; i++) { const a = 0.35 + (i / 8) * (Math.PI - 0.7); lay(ball(0.13, Math.cos(a) * 0.5, 0.06 + Math.sin(a) * 0.56, 0), ['#6fbf4a', '#d8432f', '#6fbf4a', '#ffd23f'][i % 4]) }
    eye(lay, -0.14, 0.34, 0.24, 0.1); eye(lay, 0.12, 0.36, 0.24, 0.13, -0.3)
  },
  noodles: (lay) => {
    lay(new T.SphereGeometry(0.52, 18, 9, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2).translate(0, 0.54, 0), '#8c2f5c'); lay(drum(0.54, 0.54, 0.06, 0, 0.52), '#fff1dc', 40); lay(drum(0.24, 0.3, 0.08), '#8c2f5c', 40)
    for (let i = 0; i < 7; i++) lay(new T.TorusGeometry(0.13, 0.035, 6, 14).rotateX(Math.PI / 2 + (i % 3) * 0.3).translate(Math.cos(i * 2.4) * 0.26, 0.61 + (i % 2) * 0.04, Math.sin(i * 2.4) * 0.26), '#ffd98a')
    for (const x of [0.12, 0.22]) lay(new T.CylinderGeometry(0.02, 0.025, 0.95, 6).rotateZ(-0.5).translate(x + 0.1, 0.92, -0.05), '#c0392b')
    eye(lay, -0.14, 0.34, 0.44, 0.09); eye(lay, 0.12, 0.34, 0.44, 0.09)
  },
  ice: (lay) => {
    lay(new T.ConeGeometry(0.3, 0.72, 14).rotateX(Math.PI).translate(0, 0.38, 0), '#e2a85a', 40)
    lay(ball(0.32, 0, 0.82, 0), '#ff9ec4'); lay(ball(0.25, 0.03, 1.14, 0), '#aee8d4'); lay(ball(0.08, 0.05, 1.42, 0), '#d5402f')
    lay(new T.TorusGeometry(0.3, 0.055, 6, 18).rotateX(Math.PI / 2).translate(0, 0.72, 0), '#ff9ec4')
    eye(lay, -0.11, 0.86, 0.27, 0.09); eye(lay, 0.12, 0.88, 0.27, 0.11, -0.2)
  },
  donuts: (lay) => {
    lay(new T.TorusGeometry(0.36, 0.2, 12, 26).translate(0, 0.56, 0), '#c98240'); lay(new T.TorusGeometry(0.36, 0.2, 12, 26).scale(1.02, 1.02, 0.9).translate(0, 0.56, 0.06), '#ff7fb6')
    for (let i = 0; i < 16; i++) { const [a, r] = [i * 2.4, 0.28 + (i % 4) * 0.05]; lay(new T.CapsuleGeometry(0.018, 0.07, 2, 6).rotateZ(i).translate(Math.cos(a) * r, 0.56 + Math.sin(a) * r, 0.25), ['#ffd23f', '#7de0c0', '#fff6fa', '#59c8ff'][i % 4]) }
    eye(lay, -0.34, 0.62, 0.22, 0.1); eye(lay, 0.36, 0.64, 0.22, 0.08, -0.2)
  },
  bank: (lay) => {
    lay(ball(0.42, 0, 0.5, 0).scale(1.15, 1, 1), '#f29ab4'); lay(new T.CylinderGeometry(0.14, 0.14, 0.12, 14).rotateX(Math.PI / 2).translate(0, 0.46, 0.44), '#e77f9e', 40)
    for (const x of [-0.25, 0.25]) { lay(drum(0.09, 0.09, 0.18, x, 0, 0.15), '#e77f9e', 40); lay(new T.ConeGeometry(0.11, 0.2, 4).translate(x, 0.94, 0.05), '#e77f9e', 20) }
    lay(new T.TorusGeometry(0.41, 0.07, 6, 20).rotateX(Math.PI / 2).translate(0, 0.62, 0), '#231c30'); for (const x of [-0.15, 0.15]) eye(lay, x, 0.63, 0.37, 0.09)
    lay(new T.CylinderGeometry(0.15, 0.15, 0.03, 16).rotateX(Math.PI / 2).translate(0, 1.02, 0), '#ffd23f', 40)
  },
  pharmacy: (lay) => {
    const lean = (g: T.BufferGeometry) => g.rotateZ(-0.45).translate(0, 0.55, 0)
    lay(lean(new T.CylinderGeometry(0.25, 0.25, 0.32, 18).translate(0, 0.16, 0)), '#ff5f6d'); lay(lean(ball(0.25, 0, 0.32, 0)), '#ff5f6d')
    lay(lean(new T.CylinderGeometry(0.25, 0.25, 0.32, 18).translate(0, -0.16, 0)), '#fff8ea', 40); lay(lean(ball(0.25, 0, -0.32, 0)), '#fff8ea')
    eye(lay, 0.03, 0.68, 0.24, 0.08); eye(lay, 0.22, 0.62, 0.22, 0.08)
  },
  cinema: (lay) => {
    for (let i = 0; i < 12; i++) lay(new T.CylinderGeometry(0.42, 0.3, 0.62, 2, 1, true, (i * Math.PI) / 6, Math.PI / 6).translate(0, 0.31, 0), i % 2 ? '#fff8ea' : '#e2413a', 20)
    for (const [x, y, z, r] of [[-0.24, 0.66, 0.1, 0.16], [0.02, 0.7, 0.22, 0.17], [0.26, 0.66, 0.06, 0.16], [-0.08, 0.82, -0.04, 0.18], [0.16, 0.86, 0.04, 0.14], [0, 0.66, -0.2, 0.18]]) lay(ball(r, x, y, z), '#fff0b8')
    eye(lay, -0.12, 0.36, 0.33, 0.1); eye(lay, 0.13, 0.36, 0.33, 0.1, -0.3)
  },
  pub: (lay) => {
    lay(drum(0.36, 0.33, 0.72), '#eeb03c', 40); lay(drum(0.39, 0.36, 0.1), '#c98a2c', 40)
    for (const [x, y, z, r] of [[0, 0.76, 0, 0.32], [-0.24, 0.76, 0.1, 0.19], [0.24, 0.78, 0.06, 0.2], [0.04, 0.8, 0.22, 0.18], [0.06, 0.78, -0.22, 0.2], [0.3, 0.58, 0.2, 0.09]]) lay(ball(r, x, y, z), '#fff8e6')
    lay(new T.TorusGeometry(0.2, 0.06, 8, 16, Math.PI).rotateZ(-Math.PI / 2).translate(0.36, 0.36, 0), '#fff1c8')
    eye(lay, -0.12, 0.42, 0.3, 0.11); eye(lay, 0.13, 0.44, 0.3, 0.14, -0.3)
    lay(bent([[-0.1, 0.22, 0.34], [0.02, 0.17, 0.35], [0.14, 0.24, 0.34]], 0.022), '#7a4312')
  },
  bar: (lay) => {
    lay(drum(0.34, 0.36, 0.05), '#dff3f2', 40); lay(drum(0.035, 0.05, 0.42, 0, 0.05), '#dff3f2'); lay(new T.ConeGeometry(0.56, 0.52, 20).rotateX(Math.PI).translate(0, 0.72, 0), '#7fe0c4', 40); lay(drum(0.58, 0.56, 0.05, 0, 0.96), '#f4fffd', 40)
    lay(new T.CylinderGeometry(0.022, 0.022, 0.95, 6).rotateZ(-0.7).translate(0.24, 1.08, 0), '#c98a4b'); lay(ball(0.13, 0.12, 1.02, 0), '#7fae45'); lay(ball(0.05, 0.16, 1.05, 0.11), '#d8432f')
    eye(lay, -0.12, 0.8, 0.3, 0.12); eye(lay, 0.14, 0.82, 0.29, 0.1, -0.3)
  },
  club: (lay) => {
    // a ball of mirrors that listens to something else
    const g = new T.SphereGeometry(0.44, 14, 9).translate(0, 0.52, 0)
    lay(g, '#b9c6e6', 12)
    for (const k of [-1, 1]) lay(new T.CylinderGeometry(0.17, 0.17, 0.14, 14).rotateZ(Math.PI / 2).translate(k * 0.47, 0.5, 0), '#ff5fa2', 40)
    lay(new T.TorusGeometry(0.5, 0.045, 6, 20, Math.PI).translate(0, 0.52, 0), '#2a2438')
    lay(box(0.62, 0.17, 0.12, 0, 0.5, 0.38), '#1d1a24', 20)
  },
  garden: (lay) => {
    // salted, and tied by somebody with a grudge
    lay(new T.TubeGeometry(new T.CatmullRomCurve3([[-0.3, 0.12, 0.1], [0.1, 0.42, 0.12], [0.46, 0.76, 0], [0.26, 1.04, 0], [0, 0.82, 0], [-0.26, 1.04, 0], [-0.46, 0.76, 0], [-0.1, 0.42, -0.02], [0.3, 0.12, 0]].map((p) => new T.Vector3(...(p as [number, number, number])))), 40, 0.105, 8), '#b5682c')
    for (const [x, y] of [[-0.42, 0.86], [-0.2, 1.05], [0.2, 1.06], [0.42, 0.86], [0.2, 0.52], [-0.18, 0.36]]) lay(box(0.05, 0.05, 0.05, x, y, 0.1), '#fffdf4', 20)
    eye(lay, -0.17, 0.72, 0.1, 0.1); eye(lay, 0.17, 0.74, 0.1, 0.12, -0.2)
  },
  theater: (lay) => {
    for (const [x, y, k, c] of [[-0.24, 0.62, 1, '#ffd23f'], [0.26, 0.44, -1, '#7ab8e8']] as const) {
      lay(new T.SphereGeometry(0.36, 16, 10, 0, Math.PI).scale(1, 1.15, 0.5).translate(x, y, k * 0.04), c, 40)
      for (const e of [-0.13, 0.13]) lay(ball(0.065, x + e, y + 0.08, 0.17 + k * 0.04), '#231c30')
      lay(bent([[x - 0.15, y - 0.12 + k * 0.03, 0.17 + k * 0.04], [x, y - 0.12 - k * 0.07, 0.19 + k * 0.04], [x + 0.15, y - 0.12 + k * 0.03, 0.17 + k * 0.04]], 0.028), '#231c30')
    }
  },
  clothes: (lay, b) => {
    lay(box(0.5, 0.72, 0.2, 0, 0.1), b.band, 20)
    for (const [x, y, a] of [[-0.42, 0.62, 0.6], [0.42, 0.62, -0.6], [0.42, 0.32, -0.9]]) lay(new T.BoxGeometry(0.42, 0.17, 0.18).rotateZ(a).translate(x, y, 0), b.band, 20)
    lay(new T.TorusGeometry(0.12, 0.03, 6, 14, Math.PI).rotateZ(Math.PI).translate(0, 0.82, 0.08), '#fff6fa')
  },
  bowling: (lay) => {
    // it has seen the ball
    lay(new T.LatheGeometry([[0, 0], [0.2, 0], [0.3, 0.3], [0.26, 0.55], [0.13, 0.8], [0.15, 0.95], [0.18, 1.06], [0.12, 1.2], [0, 1.24]].map(([x, y]) => new T.Vector2(x, y)), 20), '#fbf6ea')
    lay(drum(0.145, 0.165, 0.07, 0, 0.76), '#d8402f'); eye(lay, -0.09, 0.98, 0.13, 0.075, 0.5); eye(lay, 0.09, 0.98, 0.13, 0.075, 0.5)
    lay(ball(0.24, 0.52, 0.24, 0.12), '#2f5fa8'); for (const [x, y] of [[0.46, 0.36], [0.56, 0.38], [0.52, 0.28]]) lay(ball(0.03, x, y, 0.32), '#16233c')
  },
  pool: (lay) => {
    lay(ball(0.34, -0.12, 0.34, 0), '#23232b'); lay(new T.CylinderGeometry(0.16, 0.16, 0.04, 18).rotateX(Math.PI / 2).translate(-0.12, 0.36, 0.32), '#fbf6ea')
    lay(ball(0.24, 0.42, 0.24, 0.05), '#e0a82a'); lay(new T.CylinderGeometry(0.03, 0.05, 1.3, 10).rotateZ(0.9).translate(0.02, 0.8, -0.1), '#c98d4a')
  },
  arcade: (lay) => {
    lay(box(0.8, 0.3, 0.6), '#4a2a7a', 20); lay(drum(0.05, 0.05, 0.46, -0.14, 0.3), '#c7ccd1'); lay(ball(0.19, -0.14, 0.86, 0), '#e0402f')
    lay(drum(0.11, 0.11, 0.07, 0.24, 0.3), '#ffd23f'); eye(lay, -0.21, 0.88, 0.14, 0.07); eye(lay, -0.07, 0.88, 0.14, 0.07)
  },
  rink: (lay) => {
    lay(box(0.34, 0.8, 0.3, -0.2, 0.24), '#fbf6ea', 20); lay(box(0.72, 0.3, 0.3, 0, 0.24), '#fbf6ea', 20); lay(box(0.95, 0.05, 0.06, 0.02, 0.03), '#9fb4c4', 20)
    for (const x of [-0.24, 0.24]) lay(box(0.06, 0.18, 0.06, x, 0.07), '#9fb4c4')
    for (const y of [0.6, 0.74, 0.88]) lay(box(0.03, 0.03, 0.32, -0.02, y), '#d8402f')
  },
  escape: (lay) => {
    lay(box(0.7, 0.56, 0.26), '#e0a82a', 20); lay(new T.TorusGeometry(0.22, 0.05, 8, 18, Math.PI).translate(0, 0.56, 0), '#9fa8b2')
    lay(new T.CylinderGeometry(0.07, 0.07, 0.04, 14).rotateX(Math.PI / 2).translate(0, 0.33, 0.13), '#2b2430'); lay(box(0.05, 0.16, 0.04, 0, 0.14, 0.13), '#2b2430')
  },
  gym: (lay) => {
    lay(new T.CylinderGeometry(0.05, 0.05, 1.3, 10).rotateZ(Math.PI / 2).translate(0, 0.42, 0), '#c7ccd1')
    for (const k of [-1, 1]) for (const [x, r] of [[0.44, 0.42], [0.56, 0.32]]) lay(new T.CylinderGeometry(r, r, 0.1, 20).rotateZ(Math.PI / 2).translate(k * x, 0.42, 0), r > 0.4 ? '#33363f' : '#e2662c', 40)
  },
  garage: (lay) => {
    lay(new T.TorusGeometry(0.36, 0.14, 10, 22).translate(0, 0.5, 0), '#2b2d35'); lay(new T.CylinderGeometry(0.24, 0.24, 0.12, 18).rotateX(Math.PI / 2).translate(0, 0.5, 0), '#c7ccd1', 40)
    eye(lay, -0.09, 0.54, 0.07, 0.1); eye(lay, 0.12, 0.54, 0.07, 0.08); lay(bent([[-0.12, 0.38, 0.09], [0, 0.35, 0.1], [0.14, 0.4, 0.09]], 0.02), '#2b2d35')
  },
  wash: (lay) => {
    for (const [x, y, z, r, c] of [[0, 0.36, 0, 0.36, '#8fd8ff'], [0.4, 0.62, 0.05, 0.2, '#d4f1ff'], [-0.38, 0.72, 0, 0.17, '#d4f1ff'], [0.08, 0.92, 0.05, 0.13, '#ffd0ea'], [-0.44, 0.18, 0.1, 0.17, '#ffd0ea']] as const) lay(ball(r, x, y, z), c)
    eye(lay, -0.1, 0.44, 0.3, 0.09); eye(lay, 0.13, 0.44, 0.3, 0.09)
  },
  salon: (lay) => {
    for (const k of [-1, 1]) { lay(new T.TorusGeometry(0.15, 0.05, 8, 16).translate(k * 0.24, 0.16, 0), '#9a5bb5'); lay(new T.ConeGeometry(0.075, 0.85, 4).rotateZ(k * 0.32).translate(-k * 0.03, 0.66, k * 0.03), '#d3d9e0', 20) }
  },
  pets: (lay) => {
    lay(new T.CylinderGeometry(0.11, 0.11, 0.8, 12).rotateZ(Math.PI / 2 - 0.4).translate(0, 0.5, 0), '#fff8ea')
    for (const k of [-1, 1]) for (const a of [-1, 1]) lay(ball(0.16, k * 0.4 - a * 0.05, 0.5 + k * 0.17 + a * 0.12, 0), '#fff8ea')
  },
  sports: (lay, b) => {
    // a ball on a tee that is out of breath already
    lay(drum(0.1, 0.24, 0.3), b.ink, 40); lay(ball(0.38, 0, 0.62, 0), '#fff8ea')
    eye(lay, -0.12, 0.68, 0.34, 0.09); eye(lay, 0.13, 0.68, 0.34, 0.09); lay(ball(0.075, 0.01, 0.48, 0.35), '#231c30')
  },
  stuff: (lay, b) => {
    lay(box(0.7, 0.5, 0.6), '#c9a06a', 20); lay(box(0.72, 0.1, 0.62, 0, 0.2), b.band, 20)
    for (const k of [-1, 1]) lay(new T.BoxGeometry(0.34, 0.03, 0.6).rotateZ(k * 0.6).translate(k * 0.48, 0.6, 0), '#dbb680', 20)
    lay(bent([[-0.14, 0.86, 0], [-0.08, 1.02, 0], [0.1, 1.02, 0], [0.13, 0.86, 0], [0, 0.76, 0], [0, 0.62, 0]], 0.055), '#ff5fa2')
  },
}
/** The giant thing on the roof, on a stand that holds it up in any storm. */
TOPS.burgers = TOPS.food
TOPS.tires = TOPS.garage
TOPS.oil = (lay) => {
  // a can with a spout, about to lose a drop
  lay(drum(0.34, 0.5, 0.72), '#e0a832', 40); lay(drum(0.36, 0.36, 0.08, 0, 0.72), '#3b3e46', 40); lay(ball(0.12, 0, 0.84, 0), '#3b3e46')
  lay(bent([[0.3, 0.3, 0], [0.66, 0.55, 0], [0.82, 0.92, 0], [1, 1, 0]], 0.06), '#3b3e46')
  lay(bent([[-0.38, 0.6, 0], [-0.72, 0.56, 0], [-0.7, 0.2, 0], [-0.46, 0.14, 0]], 0.05), '#3b3e46')
  lay(ball(0.09, 1.04, 0.82, 0), '#2a2438')
  eye(lay, -0.13, 0.46, 0.4, 0.12); eye(lay, 0.14, 0.48, 0.38, 0.1, 0.3)
}
TOPS.parts = (lay) => {
  // a spark plug that has had one idea too many
  lay(drum(0.11, 0.11, 0.2, 0, 1.2), '#c7ccd1', 40); lay(drum(0.2, 0.26, 0.6, 0, 0.62), '#fbf6ea', 40)
  for (const y of [0.78, 0.94, 1.1]) lay(new T.TorusGeometry(0.22, 0.03, 6, 18).rotateX(Math.PI / 2).translate(0, y, 0), '#e9e0cc')
  lay(new T.CylinderGeometry(0.38, 0.38, 0.24, 6).translate(0, 0.5, 0), '#aab2b9', 20); lay(drum(0.2, 0.2, 0.3, 0, 0.1), '#c7ccd1', 40)
  lay(bent([[0.17, 0.12, 0], [0.18, -0.06, 0], [0, -0.08, 0]], 0.04), '#8a929a')
  for (const k of [-1, 1]) lay(bent([[k * 0.34, 1.2, 0], [k * 0.5, 1.34, 0], [k * 0.46, 1.44, 0], [k * 0.64, 1.6, 0]], 0.03), '#ffd23f')
  eye(lay, -0.1, 0.9, 0.2, 0.1); eye(lay, 0.11, 0.94, 0.2, 0.12, -0.3)
}
TOPS.luxury = (lay) => {
  // what it turns into if you wait long enough: a golden snail that is going very fast
  lay(bent([[-0.75, 0.1, 0], [-0.3, 0.07, 0], [0.35, 0.08, 0], [0.62, 0.3, 0], [0.66, 0.62, 0]], 0.13), '#f0c96a')
  lay(new T.TorusGeometry(0.34, 0.2, 9, 22).translate(-0.16, 0.62, 0), '#c8322e'); lay(ball(0.24, -0.16, 0.62, 0), '#e8c97a')
  for (const z of [-0.07, 0.07]) lay(bent([[0.66, 0.66, z], [0.72, 0.86, z * 2], [0.7, 1, z * 2.6]], 0.03), '#f0c96a')
  lay(ball(0.09, 0.7, 1.02, 0.19), '#fbf8ef'); lay(ball(0.09, 0.7, 1.02, -0.19), '#fbf8ef'); lay(ball(0.04, 0.76, 1.03, 0.25), '#1d1a24')
  for (const y of [0.42, 0.66, 0.9]) lay(box(0.34, 0.04, 0.04, -0.92, y, 0), '#fbf6ea', 20)
}
TOPS.cycles = (lay) => {
  // a helmet, and somebody is in there
  lay(new T.SphereGeometry(0.56, 20, 14).scale(0.95, 1, 1).translate(0, 0.6, 0), '#2e3138'); lay(box(0.72, 0.3, 0.3, 0, 0.5, 0.36), '#8fd0e6', 20)
  lay(box(0.16, 0.5, 0.06, 0, 0.84, 0.36), '#ff9a3d', 20); lay(drum(0.44, 0.5, 0.12), '#c7ccd1', 40)
  eye(lay, -0.16, 0.66, 0.5, 0.11); eye(lay, 0.17, 0.67, 0.5, 0.13, -0.2)
  for (const k of [-1, 1]) lay(new T.ConeGeometry(0.1, 0.34, 8).rotateZ(-k * 0.5).translate(k * 0.4, 1.12, 0), '#fbf6ea', 40)
}
TOPS.dealer = (lay) => {
  // the one who is always glad to see you, as long as the fan runs
  lay(drum(0.3, 0.34, 0.22), '#3b3e46', 40)
  lay(bent([[0, 0.2, 0], [0.1, 0.55, 0.02], [-0.06, 0.95, 0], [0.08, 1.3, 0.04], [0.02, 1.5, 0.06]], 0.17), '#e8553f')
  lay(ball(0.18, 0.02, 1.52, 0.06), '#e8553f')
  lay(bent([[0.02, 1.02, 0], [-0.34, 1.16, 0.05], [-0.42, 1.5, 0], [-0.7, 1.66, 0.05]], 0.07), '#ffd23f')
  lay(bent([[0.02, 1, 0], [0.38, 0.94, 0.05], [0.6, 1.2, 0], [0.84, 1.1, 0.05]], 0.07), '#ffd23f')
  for (const [x, y] of [[-0.06, 1.78], [0.04, 1.84], [0.13, 1.76]]) lay(bent([[0.02, 1.64, 0.04], [x, y, 0.02]], 0.03), '#ffd23f')
  eye(lay, -0.06, 1.5, 0.24, 0.08); eye(lay, 0.11, 1.52, 0.23, 0.1, 0.2)
}
TOPS.food = (lay) => {
  // a cloche with somebody under it
  lay(drum(0.6, 0.6, 0.07), '#e9e4d8', 40); lay(new T.SphereGeometry(0.5, 18, 9, 0, Math.PI * 2, 0, Math.PI / 2).translate(0, 0.3, 0), '#c7ccd1'); lay(ball(0.08, 0, 0.86, 0), '#e0a83e')
  lay(drum(0.42, 0.42, 0.2, 0, 0.08), '#2a2438', 40); eye(lay, -0.12, 0.2, 0.38, 0.09); eye(lay, 0.14, 0.2, 0.38, 0.09, -0.3)
}
export function topper(s: Solid, trade: Trade, brand: Brand, [x, y, z]: Corner, turn: number, size: number) {
  const make = TOPS[trade]
  if (!make) return
  const to = new T.Matrix4().makeTranslation(x, y + size * 0.12, z).multiply(new T.Matrix4().makeRotationY((-turn * Math.PI) / 180)).multiply(new T.Matrix4().makeScale(size, size, size))
  const lay: Lay = (g, color, creases = 70) => s.add(g.applyMatrix4(to), roomPaint(color), creases)
  for (const u of [-0.25, 0.25]) lay(box(0.05, 0.16, 0.05, u, -0.14), '#3b3e46', 20)
  make(lay, brand)
}

/** The picture of a trade alone, in neon, for a wall inside. */
export const wallIcon = (s: Solid, trade: Trade, place: Place, size: number) => { for (const t of ICONS[trade]) tube(s, [t[0], ...(t.slice(1) as Point[]).map(([u, v]): Point => [u * size, v * size])], size * 0.085, place) }
