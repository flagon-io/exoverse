/**
 * What everything on wheels looks like: the measurements of each, and those that have no roof. A car is a page of numbers (bodies.ts); docs/look.md
 * has the table of them, next to what such a thing measures in real life. Like all furniture it is in feet, with its nose towards +z, and the ground at 0.
 */
import { block, body, both, bothLines, CLAD, type Corner, DARK, GLASS, LAMP, lerp, loft, type Look, mesh, moved, out, PAINT, pipe, RED, STEEL, TIRE, wheel } from './bodies'
import type { Part, Tone } from '../home/furniture'
import type { Point } from '../home/plan'
import { type Ride, rideOf, RIDES, type Spec, type Street, STREET } from './vehicles'

const lamps = (front: Look['lamps']['front'], back: Look['lamps']['back']) => ({ front, back })
/** A plain sedan of the first years of the century: upright, thin posts, steel wheels under plastic covers. */
const perennial: Look = {
  size: [5.6, 14.9, 4.8], paint: RIDES.perennial.paint as Tone, fore: 2.9, base: 8.6, wheel: 1.0, tire: 0.62, rim: 'cover',
  line: [[0, 1.98, 0.64, 0.8], [0.14, 2.2, 0.76, 0.74], [0.45, 2.4, 0.86, 0.64], [1.1, 2.56, 0.94, 0.6], [2.3, 2.76, 0.99, 0.6], [3.9, 3, 1, 0.6], [7.4, 3.08, 1, 0.6], [11.6, 3.18, 1, 0.6], [13.4, 3.2, 0.965, 0.62], [14.35, 3.16, 0.89, 0.66], [14.76, 3.02, 0.8, 0.72], [14.9, 2.8, 0.72, 0.85]],
  cabin: [0.9, 0.7], glass: [3.95, 6.35, 10.1, 12.5],
  side: [['pane', [7.75, 7.7]], ['post', [7.98, 7.92]], ['pane', [10.95, 9.75]], ['wall']],
  doors: [4.62, 7.86, 10.98], lamps: lamps([1.66, 2.05, 1.25, 0.42], [2.12, 2.72, 0.62, 0.5]), mouths: [[0.62, 0.62, 1.74, 1.98], [1.3, 1.16, 0.95, 1.25]],
}
/** The one for the long way home: a long hood, the cabin set far back, and a roof that runs down into the tail. */
const detour: Look = {
  size: [6, 16, 4.75], paint: RIDES.detour.paint as Tone, fore: 2.65, base: 9.5, wheel: 1.12, tire: 0.76, rim: 'many',
  line: [[0, 1.86, 0.64, 0.74], [0.14, 2.1, 0.78, 0.66], [0.5, 2.36, 0.89, 0.56], [1.2, 2.58, 0.965, 0.54], [2.6, 2.8, 1, 0.54], [5.1, 3.02, 0.99, 0.54], [8.4, 3.08, 0.985, 0.54], [12.1, 3.26, 1, 0.54], [14.3, 3.36, 0.965, 0.56], [15.4, 3.42, 0.89, 0.6], [15.82, 3.36, 0.82, 0.66], [16, 3.05, 0.75, 0.8]],
  cabin: [0.88, 0.67], glass: [5.2, 7.95, 10.75, 14.4],
  side: [['pane', [8.95, 8.85]], ['post', [9.2, 9.08]], ['pane', [12.6, 10.7]], ['wall']],
  doors: [5.95, 9.08, 12.0], lamps: lamps([1.72, 1.94, 1.7, 0.3], [2.62, 2.86, 0.9, 0.1]), mouths: [[1.36, 0.86, 0.86, 1.34]],
}
/** Low, wide, its engine behind the seats: hardly any nose, a cabin far in front, and a wing. */
const sport: Look = {
  size: [6.5, 14.6, 3.95], fore: 3.05, base: 8.7, wheel: 1.12, tire: 0.88, rim: 'five',
  line: [[0, 1.12, 0.66, 0.6], [0.16, 1.4, 0.8, 0.5], [0.6, 1.76, 0.91, 0.42], [1.5, 2.2, 0.985, 0.4], [3.05, 2.6, 1, 0.4], [4.4, 2.56, 1, 0.4], [7.6, 2.62, 1, 0.4], [9.6, 2.82, 1, 0.4], [11.75, 2.98, 1, 0.4], [13.6, 2.98, 0.965, 0.46], [14.36, 2.9, 0.9, 0.6], [14.6, 2.62, 0.84, 0.8]],
  cabin: [0.86, 0.6], glass: [3.7, 6.95, 8.65, 12.0], bend: [0.7, 0.3],
  side: [['pane', [8.55, 8.3]], ['wall']],
  doors: [4.75, 8.5], lamps: lamps([1.02, 1.2, 1.55, 0.72], [2.22, 2.42, 0.7, 0]), mouths: [[1.5, 1.3, 0.62, 0.92]],
  more: (at, far) => [
    // what the engine breathes through, and the wing
    mesh(out(both(at.wrap(8.75, 9.95, (s) => [1.3 + (s - 8.75) * 0.18, 2.36 - (s - 8.75) * 0.1], 0.02)), [0, 1.6, at.f - 9.3]), DARK, { bare: far }),
    ...(far ? [] : [mesh([0.3, 0.42, 0.54, 0.66].map((v) => [at.pane(-0.7, v, 0.03, true), at.pane(0.7, v, 0.03, true), at.pane(0.7, v + 0.045, 0.05, true), at.pane(-0.7, v + 0.045, 0.05, true)]), DARK, { bare: true })]),
    mesh(out(both([[[0, 3.72, at.b + 1.15], [2.85, 3.72, at.b + 1.15], [2.85, 3.86, at.b + 0.02], [0, 3.86, at.b + 0.02]], [[0, 3.8, at.b + 1.1], [2.85, 3.8, at.b + 1.1], [2.85, 3.95, at.b + 0.04], [0, 3.95, at.b + 0.04]]]), [0, 3.83, at.b + 0.5]), PAINT, { crease: 20, bare: far }),
    ...[-1, 1].flatMap((k) => [block([k * 2.88, 3.8, at.b + 0.58], [0.07, 0.42, 1.2], DARK, { top: 1, more: { bare: far } }), block([k * 1.75, 3.35, at.b + 0.72], [0.09, 0.86, 0.36], DARK, { top: 1, more: { bare: far } })]),
  ],
}
/** A hood just long enough for an engine, a tall flat-sided box behind it, a sliding door on each side and two doors at the back. */
const van: Look = {
  size: [6.8, 19, 8.4], fore: 3.15, base: 11.9, wheel: 1.14, tire: 0.72, rim: 'steel',
  line: [[0, 2.74, 0.72, 0.9], [0.16, 3.05, 0.83, 0.82], [0.5, 3.42, 0.915, 0.76], [1.2, 3.8, 0.97, 0.74], [2.5, 4.2, 0.995, 0.74], [4, 4.3, 1, 0.74], [18.5, 4.3, 1, 0.74], [18.86, 4.3, 0.975, 0.78], [19, 4.3, 0.955, 0.85]],
  cabin: [0.975, 0.86], glass: [2.35, 5.35, 18.55, 18.96], bend: [0.6, 0.1],
  side: [['pane', [7.95, 7.95]], ['wall', [8.75, 8.75]], ['wall', [9.1, 9.1]], ['pane', [12.35, 12.35]], ['wall', [12.8, 12.8]], ['wall']],
  up: { side: [0.05, 0.6], front: [0.05, 0.8], back: [0.08, 0.6] }, split: true,
  doors: [4.55, 8.25], lamps: lamps([2.3, 2.85, 1.0, 0.62], [2.5, 4.1, 0.26, 0.86]), mouths: [[1.45, 1.35, 1.95, 2.45], [1.6, 1.6, 1.12, 1.4]], clad: 1.62,
  more: (at, far) => far ? [] : [
    // the sliding door hangs on a rail; the doors behind have hinges and a handle
    mesh([], DARK, { lines: bothLines([[at.skin(8.75, 4.24), at.skin(8.75, 1), at.skin(12.8, 1), at.skin(12.8, 4.24)], [at.skin(12.8, 3.72), at.skin(17.6, 3.72)]]) }),
    ...[-1, 1].map((k) => { const [x, y, z] = at.skin(9.1, 3.6); return block([k * (x + 0.03), y, z], [0.09, 0.5, 0.11], DARK, { top: 0.8 }) }),
    block([0.22, 3.5, at.b - 0.04], [0.1, 0.5, 0.09], DARK), ...[-1, 1].flatMap((k) => [2.1, 3.95].map((y) => block([k * at.W * 0.9, y, at.b - 0.01], [0.16, 0.26, 0.12], CLAD))),
    mesh([], DARK, { lines: [[at.pane(-0.92, 0.82, 0.02, true), at.pane(0.92, 0.82, 0.02, true)]] }),
  ],
}
/** The one piece of a van's side with nothing on it: behind the sliding door and its window, above the rail that the door hangs on, and short of the back. From the nose, and from the ground. */
export const SIGNED = { from: 13.25, to: 18.05, low: 4.75, high: 7.75 } as const
/** Where a sign goes there, in a van with its nose towards +z: its middle on the right side, its size, and how far the wall leans in, as an angle. */
export function signOn() {
  const [[w, d, h], [foot, roof], level] = [van.size, van.cabin, 4.28]
  const half = (y: number) => (w / 2) * (foot + ((roof - foot) * (y - level)) / (h - level))
  const { from, to, low, high } = SIGNED
  const y = (low + high) / 2
  return { at: [half(y), y, d / 2 - (from + to) / 2] as [number, number, number], wide: to - from, high: high - low, lean: Math.atan2(half(low) - half(high), high - low) }
}
/** Where the doors and the panes on the side of a van are, from its nose. */
export const sideOf = () => ({ doors: van.doors, side: van.side, rear: van.glass[2], slides: [8.75, 12.8] as const })
// ---------- those on the street ----------
const hatch: Look = {
  size: [6, 14.2, 4.85], fore: 2.75, base: 8.7, wheel: 1.05, tire: 0.7, rim: 'five',
  line: [[0, 2.02, 0.66, 0.76], [0.14, 2.28, 0.79, 0.68], [0.45, 2.52, 0.89, 0.6], [1.1, 2.72, 0.96, 0.58], [2.3, 2.94, 1, 0.58], [3.7, 3.14, 1, 0.58], [8, 3.24, 1, 0.58], [11.4, 3.4, 1, 0.58], [13.2, 3.44, 0.955, 0.62], [13.9, 3.36, 0.9, 0.7], [14.1, 3.1, 0.86, 0.76], [14.2, 2.7, 0.82, 0.85]],
  cabin: [0.9, 0.71], glass: [3.6, 6.2, 12.85, 13.9],
  side: [['pane', [7.5, 7.45]], ['post', [7.75, 7.68]], ['pane', [11.0, 11.0]], ['post', [11.2, 11.18]], ['pane', [12.45, 12.0]], ['wall']],
  doors: [4.5, 7.62, 11.05], lamps: lamps([1.7, 2.14, 1.5, 0.45], [2.3, 3.0, 0.8, 0.62]), mouths: [[1.5, 1.2, 0.9, 1.4]],
}
const sedan: Look = {
  size: [6.1, 15.4, 4.8], fore: 2.9, base: 9.15, wheel: 1.07, tire: 0.72, rim: 'five',
  line: [[0, 1.95, 0.65, 0.76], [0.14, 2.2, 0.79, 0.68], [0.5, 2.46, 0.895, 0.58], [1.2, 2.66, 0.965, 0.56], [2.5, 2.88, 1, 0.56], [4.3, 3.08, 1, 0.56], [8.2, 3.16, 0.995, 0.56], [12, 3.32, 1, 0.56], [13.9, 3.38, 0.96, 0.58], [14.85, 3.36, 0.89, 0.64], [15.24, 3.24, 0.82, 0.72], [15.4, 2.95, 0.76, 0.84]],
  cabin: [0.89, 0.69], glass: [4.25, 7.05, 10.5, 13.45],
  side: [['pane', [8.2, 8.12]], ['post', [8.44, 8.34]], ['pane', [11.75, 10.35]], ['wall']],
  doors: [5.0, 8.3, 11.6], lamps: lamps([1.72, 2.0, 1.6, 0.4], [2.36, 2.7, 1.0, 0.32]), mouths: [[0.95, 1.2, 1.55, 1.78], [1.35, 1.1, 0.9, 1.28]],
}
const wagon: Look = {
  ...sedan, size: [6, 15.8, 4.95], fore: 2.95, base: 9.2, rim: 'many',
  line: [...sedan.line.slice(0, 8), [14.4, 3.42, 0.965, 0.58], [15.45, 3.42, 0.91, 0.66], [15.7, 3.2, 0.86, 0.74], [15.8, 2.8, 0.82, 0.84]],
  glass: [4.15, 6.85, 14.2, 15.5],
  side: [['pane', [8.05, 8]], ['post', [8.28, 8.22]], ['pane', [11.3, 11.1]], ['post', [11.55, 11.35]], ['pane', [14.6, 13.7]], ['wall']],
  doors: [4.95, 8.16, 11.42], lamps: lamps([1.74, 2.08, 1.4, 0.45], [2.2, 3.2, 0.7, 0.76]), mouths: [[1.4, 1.5, 1.05, 1.3], [0.7, 0.8, 1.6, 1.86]], rails: true,
}
const crossover: Look = {
  size: [6.2, 15, 5.5], fore: 2.85, base: 8.85, wheel: 1.18, tire: 0.76, rim: 'five',
  line: [[0, 2.4, 0.68, 0.98], [0.14, 2.68, 0.81, 0.86], [0.45, 2.96, 0.9, 0.76], [1.1, 3.18, 0.965, 0.72], [2.4, 3.36, 1, 0.72], [3.8, 3.52, 1, 0.72], [8, 3.6, 1, 0.72], [12, 3.78, 1, 0.72], [13.9, 3.82, 0.96, 0.76], [14.65, 3.76, 0.9, 0.84], [14.88, 3.5, 0.85, 0.92], [15, 3.1, 0.81, 1]],
  cabin: [0.9, 0.72], glass: [3.7, 6.2, 12.9, 14.6],
  side: [['pane', [7.55, 7.5]], ['post', [7.8, 7.74]], ['pane', [10.9, 10.7]], ['post', [11.15, 10.92]], ['pane', [13.0, 12.1]], ['wall']],
  doors: [4.6, 7.68, 11.0], lamps: lamps([2.2, 2.46, 1.5, 0.5], [2.7, 3.2, 1.0, 0.5]), mouths: [[1.2, 1.35, 1.62, 2.0]], clad: 1.36, rails: true,
}
const family: Look = {
  size: [6.5, 16.4, 5.85], fore: 2.75, base: 9.6, wheel: 1.28, tire: 0.84, rim: 'many',
  line: [[0, 2.9, 0.78, 0.98], [0.12, 3.2, 0.87, 0.88], [0.4, 3.44, 0.935, 0.8], [1.1, 3.58, 0.98, 0.76], [2.6, 3.68, 1, 0.76], [4.1, 3.8, 1, 0.76], [12.4, 3.86, 1, 0.76], [15.6, 3.88, 0.985, 0.8], [16.15, 3.82, 0.95, 0.88], [16.34, 3.5, 0.92, 0.96], [16.4, 3.1, 0.9, 1.04]],
  cabin: [0.93, 0.79], glass: [4.2, 6.1, 15.1, 16.05], bend: [0.34, 0.14],
  side: [['pane', [7.75, 7.72]], ['post', [8.0, 7.97]], ['pane', [11.15, 11.1]], ['post', [11.4, 11.35]], ['pane', [15.0, 14.6]], ['wall']],
  doors: [4.75, 7.88, 11.28], lamps: lamps([2.45, 2.95, 0.8, 0.7], [2.3, 3.4, 0.4, 0.84]), mouths: [[1.6, 1.6, 2.4, 2.85], [1.5, 1.35, 1.6, 2.0]], clad: 1.42, rails: true,
}
const pickup: Look = {
  size: [6.3, 17.6, 5.9], fore: 2.95, base: 10.6, wheel: 1.3, tire: 0.84, rim: 'steel',
  line: [[0, 3.02, 0.8, 1.15], [0.12, 3.3, 0.88, 1.04], [0.4, 3.52, 0.94, 0.96], [1.2, 3.68, 0.985, 0.92], [2.8, 3.78, 1, 0.92], [4.4, 3.88, 1, 0.92], [11.6, 3.96, 1, 0.92], [17.1, 4, 0.99, 0.98], [17.5, 4, 0.97, 1.1], [17.6, 3.98, 0.96, 1.15]],
  cabin: [0.93, 0.77], glass: [4.5, 6.7, 10.95, 11.5], bend: [0.34, 0.1],
  side: [['pane', [8.0, 7.95]], ['post', [8.25, 8.2]], ['pane', [10.85, 10.55]], ['wall']],
  doors: [4.95, 8.12, 11.2], lamps: lamps([2.5, 3.05, 0.7, 0.74], [2.6, 3.7, 0.24, 0.86]), mouths: [[1.6, 1.7, 2.35, 2.95], [1.4, 1.4, 1.55, 1.85]], clad: 1.6, bed: [11.95, 17.35, 1.55],
}
/** Three rows of windows for whoever is taken somewhere together. */
const shuttle: Look = {
  ...van, rim: 'cover',
  side: [['pane', [7.95, 7.95]], ['post', [8.3, 8.3]], ['pane', [11.3, 11.3]], ['post', [11.55, 11.55]], ['pane', [14.6, 14.6]], ['post', [14.85, 14.85]], ['pane', [18.1, 18.1]], ['wall']],
  more: (at, far) => [
    mesh(out(both(at.wrap(4.4, 18.6, () => [2.62, 2.95], 0.022)), [0, 2.8, 0]), '#e0b23a', { bare: true }),
    ...(far ? [] : [mesh([], DARK, { lines: bothLines([[at.skin(8.45, 4.24), at.skin(8.45, 1), at.skin(11.42, 1), at.skin(11.42, 4.24)]]) })]),
  ],
}
/** A pickup with a short cab, that somebody has put onto wheels as tall as a person. */
const monster: Look = {
  size: [10.4, 18, 10.4], fore: 3.4, base: 11.2, wheel: 2.75, tire: 2.9, rim: 'dish', lift: 4.5, out: 5.2,
  line: [[0, 2.96, 0.8, 1.2], [0.14, 3.28, 0.89, 1.06], [0.45, 3.52, 0.95, 0.98], [1.4, 3.7, 0.99, 0.94], [3.2, 3.86, 1, 0.94], [5.2, 3.94, 1, 0.94], [10.6, 3.98, 1, 0.94], [17.3, 4.04, 0.985, 1], [17.86, 4.04, 0.965, 1.1], [18, 4, 0.95, 1.2]],
  cabin: [0.93, 0.75], glass: [5.3, 7.5, 9.9, 10.6], bend: [0.34, 0.1],
  side: [['pane', [9.7, 9.5]], ['wall']],
  doors: [5.9, 9.8], lamps: lamps([2.35, 2.85, 0.7, 0.66], [2.6, 3.6, 0.24, 0.84]), mouths: [[1.55, 1.7, 2.2, 2.9]], clad: 1.62, bed: [11, 17.7, 1.5],
  more: (at, far) => {
    const under = (p: Part) => moved(p, [0, -4.5, 0])
    const [front, rear] = [at.f - 3.4, at.f - 14.6]
    // teeth of another color along its sides
    const teeth = (n: number) => Array.from({ length: n }, (_, i): Corner[] => { const [a, c] = [0.9 + (i / n) * 10.5, 0.9 + ((i + 1) / n) * 10.5]; const top = 3.02 - (i / n) * 0.1; return [at.skin(a, top + 0.4, 0.05), at.skin(c, top + 0.4, 0.05), at.skin(c, top, 0.05), at.skin((a + c) / 2 + 0.5, top - 0.75, 0.05), at.skin(a, top, 0.05)] })
    return [
      mesh(out(both(teeth(7)), [0, 2.5, 0]), '#f0b429', { bare: far }),
      // the frame, both axles, the arms that hold them and a spring at every corner
      ...[-1.35, 1.35].map((x) => under(block([x, 4.75, at.f - 9], [0.34, 0.5, 15.4], CLAD, { top: 1, more: { bare: far } }))),
      ...[front, rear].map((z) => under(pipe([[-2.6, 2.75, z], [2.6, 2.75, z]], 0.32, CLAD, { bare: far }, far ? 4 : 8))),
      ...(far ? [] : [
        ...[front, rear].map((z) => under(block([0.3, 2.75, z], [1, 1, 1], '#e0b23a', { top: 0.7 }))),
        ...[front, rear].flatMap((z, i) => [-1, 1].flatMap((k) => [
          under(pipe([[k * 1.5, 2.6, z], [k * 1.2, 4.5, z + (i ? 3.9 : -3.9)]], 0.12, '#e0b23a')), under(pipe([[k * 1.9, 2.9, z + 0.4], [k * 1.75, 5.5, z + 0.7]], 0.2, RED)), under(pipe([[k * 1.9, 2.9, z - 0.4], [k * 1.75, 5.5, z - 0.7]], 0.2, RED)),
        ])),
        // four lamps over the bed
        pipe([[-2.3, 3.7, at.f - 11.3], [-2.3, 5.76, at.f - 11.3], [2.3, 5.76, at.f - 11.3], [2.3, 3.7, at.f - 11.3]], 0.11, DARK),
        ...[-1.65, -0.55, 0.55, 1.65].map((x) => block([x, 5.72, at.f - 11.12], [0.56, 0.42, 0.24], LAMP, { top: 0.9, more: { lamp: 'head' } })),
      ]),
    ]
  },
}

/** Whoever goes around a golf course in it sees everything: a tub, a bench, a roof on four posts. */
function cart(_w: number, _h: number, _d: number, far = false): Part[] {
  const [f, W] = [4, 2]
  const skirt = (cuts: [z: number, low: number, top: number, x: number][]) => loft(cuts.map(([z, low, top, x]) => ({ z, half: [[x * 0.93, low], [x, low + 0.24], [x, top - 0.16], [x * 0.88, top], [x * 0.4, top + 0.04]] as Point[] })))
  const seat = (z: number, y: number): Part[] => [block([0, y, z], [3.5, 0.36, 1.55], '#d9c39a', { top: 0.94, more: { bare: far } }), block([0, y + 0.95, z - 0.82], [3.5, 1.15, 0.3], '#d9c39a', { top: 0.92, more: { bare: far } })]
  const [front, rear] = [f - 1.25, f - 6.75]
  return [
    // the nose over the front wheels, the floor, and the box under the bench
    mesh(skirt([[1.75, 1.2, 2.62, 1.86], [2.3, 1.62, 2.66, 1.9], [3.3, 1.62, 2.34, 1.84], [3.72, 1.1, 2.05, 1.68], [3.95, 0.95, 1.7, 1.42], [4, 1, 1.5, 1.3]]), PAINT, { crease: 48, stop: true, bare: far }),
    block([0, 0.98, 0.2], [3.7, 0.2, 3.4], CLAD, { top: 1, more: { stop: true, bare: far } }),
    mesh(skirt([[-4, 1, 1.9, 1.5], [-3.85, 0.92, 2.1, 1.75], [-3.4, 1.62, 2.2, 1.9], [-2, 1.62, 2.24, 1.92], [-1.75, 0.95, 2.24, 1.92], [-0.55, 0.95, 2.2, 1.9]]), PAINT, { crease: 48, stop: true, bare: far }),
    ...seat(-1.2, 2.38),
    // the basket behind, with a bag of clubs in it
    ...(far ? [] : [
      pipe([[-1.6, 2.2, -2.6], [-1.6, 2.95, -3.85], [1.6, 2.95, -3.85], [1.6, 2.2, -2.6]], 0.05, CLAD), pipe([[-1.6, 2.5, -3.75], [1.6, 2.5, -3.75]], 0.04, CLAD),
      pipe([[0.75, 2.1, -3.1], [0.85, 4.1, -3.3]], 0.32, '#b5552f', {}, 10), ...[-0.12, 0.02, 0.15].map((x, i) => pipe([[0.83 + x, 4, -3.25 - i * 0.05], [0.86 + x * 1.8, 4.9 - i * 0.12, -3.36 - i * 0.05]], 0.03, STEEL)), ...[-0.12, 0.02, 0.15].map((x, i) => block([0.92 + x * 1.8, 4.92 - i * 0.12, -3.36 - i * 0.05], [0.24, 0.12, 0.1], i ? STEEL : DARK)),
      // the wheel and its column, on the left as in any car, and two pedals
      ...ringAt([0.9, 3.34, 1.02], 0.52, 0.045), pipe([[0.9, 3.3, 1.04], [0.9, 2.4, 1.8]], 0.06, DARK), ...[0.65, 1.05].map((x) => block([x, 1.3, 1.55], [0.22, 0.34, 0.06], DARK)),
      mesh([], DARK, { lines: [[[-1.35, 2.7, 2.5], [-1.2, 2.52, 3.2], [1.2, 2.52, 3.2], [1.35, 2.7, 2.5]]] }),
      ...[-1, 1].map((k) => pipe([[k * 1.86, 2.75, -1.6], [k * 1.86, 3.05, -1.5], [k * 1.86, 3.05, -0.75]], 0.045, DARK)),
    ]),
    // four posts and a roof that is a little rounder than it has to be
    ...[-1, 1].flatMap((k) => [pipe([[k * 1.72, 2.5, 1.95], [k * 1.72, 5.72, 1.0]], 0.065, CLAD, { bare: far }, far ? 4 : 6), pipe([[k * 1.72, 2.1, -2.35], [k * 1.72, 5.72, -2.05]], 0.065, CLAD, { bare: far }, far ? 4 : 6)]),
    mesh(loft([[-2.75, 0.8], [-2.6, 1], [1.45, 1], [1.62, 0.8]].map(([z, k]) => ({ z, half: [[W * 0.95 * (0.9 + k * 0.1), 5.68], [W * 0.97 * (0.9 + k * 0.1), 5.76], [W * 0.88, 5.8 + k * 0.1], [W * 0.45, 5.8 + k * 0.19]] as Point[] }))), PAINT, { crease: 50, stop: true, bare: far }),
    ...[-1, 1].flatMap((k) => [mesh(out([disc([k * 1.0, 1.62, 3.99], 0.17)], [0, 1.6, 0]), LAMP, { lamp: 'head', bare: far }), mesh(out([[[k * 1.05, 1.3, -4.02], [k * 1.38, 1.3, -4.02], [k * 1.38, 1.55, -4.02], [k * 1.05, 1.55, -4.02]]], [0, 1.4, 0]), RED, { lamp: 'tail', bare: far })]),
    ...[front, rear].flatMap((z) => [-1, 1].flatMap((k) => wheel(1.96, k, 0.75, z, 0.75, 0.56, 'dish', far))),
  ]
}
const disc = ([x, y, z]: Corner, r: number, n = 14) => Array.from({ length: n }, (_, i): Corner => [x + Math.cos((i / n) * Math.PI * 2) * r, y + Math.sin((i / n) * Math.PI * 2) * r, z])
/** A steering wheel that leans towards whoever holds it. */
const ringAt = ([x, y, z]: Corner, r: number, thick: number): Part[] => {
  const at = (a: number, k = 1): Corner => [x + Math.cos(a) * r * k, y + Math.sin(a) * r * 0.72 * k, z + Math.sin(a) * r * 0.69 * k]
  return [pipe(Array.from({ length: 15 }, (_, i) => at((i / 14) * Math.PI * 2)), thick, DARK, { bare: true }, 5), ...[0, 2.1, 4.2].map((a) => pipe([[x, y, z], at(a)], thick * 0.8, DARK, { bare: true }, 4))]
}

/** A pipe from one spot to another, seen from the side. */
const tube = (x: number, y0: number, z0: number, y1: number, z1: number, thick: number, tone: Tone): Part => {
  const l = Math.hypot(y1 - y0, z1 - z0)
  const [ny, nz] = [((z1 - z0) / l) * thick, (-(y1 - y0) / l) * thick]
  return { form: 'side', x: [x - thick, x + thick], y: [Math.min(y0, y1), Math.max(y0, y1)], z: [Math.min(z0, z1), Math.max(z0, z1)], tone, side: [[z0 - nz, y0 - ny], [z1 - nz, y1 - ny], [z1 + nz, y1 + ny], [z0 + nz, y0 + ny]] }
}
/** A bare bike with a fairing, twin seats and one exhaust, leaning on nothing: whoever parks it has it on its stand. */
function bike(w: number, h: number, d: number): Part[] {
  const [r, front, rear] = [0.99, d / 2 - 1, -d / 2 + 1]
  const [paint, trim]: [Tone, Tone] = [RIDES.fuse.paint as Tone, '#6fbf3a']
  const wheel = (z: number, wide: number): Part[] => {
    const round = (half: number, far: number, tone: Tone): Part => ({ form: 'roll', x: [-half, half], y: [r - far, r + far], z: [z - far, z + far], tone, wheel: true })
    return [round(wide, r, TIRE), round(wide + 0.01, r * 0.72, '#4a4f57'), round(wide + 0.02, r * 0.6, TIRE), { form: 'side', x: [-wide - 0.03, wide + 0.03], y: [0.3, 1.7], z: [z - 0.7, z + 0.7], tone: trim, side: Array.from({ length: 20 }, (_, i): Point => { const a = ((Math.floor(i / 4) + [-0.1, 0.1, 0.3, 0.7][i % 4]) / 5) * Math.PI * 2; const far = i % 4 < 2 ? r * 0.68 : 0.16; return [z + Math.sin(a) * far, r + Math.cos(a) * far] }), wheel: true }, round(wide + 0.07, r * 0.42, STEEL), round(wide + 0.09, r * 0.2, DARK)]
  }
  return [
    ...wheel(front, 0.2), ...wheel(rear, 0.27),
    ...[-1, 1].flatMap((k) => [tube(k * 0.31, r, front, 2.95, front - 0.95, 0.07, STEEL), tube(k * 0.36, r, rear, 1.35, rear + 1.75, 0.09, trim)]),
    // the engine between a frame of tubes, and the exhaust under it
    { form: 'soft', x: [-0.45, 0.45], y: [0.75, 1.85], z: [-0.65, 0.85], tone: '#5b6068', stop: true },
    ...[1.05, 1.25, 1.45].map((y): Part => ({ form: 'box', x: [-0.48, 0.48], y: [y, y + 0.07], z: [0.05, 0.8], tone: STEEL })),
    ...[-1, 1].flatMap((k) => [tube(k * 0.4, 2.7, 1.15, 1.45, -0.95, 0.06, trim), tube(k * 0.4, 2.35, -1.5, 1.75, 0.35, 0.06, trim)]),
    { form: 'roll', x: [0.3, 0.62], y: [0.62, 1.02], z: [-1.75, -0.3], tone: DARK },
    // tank, seats and tail
    mesh(loft([[-0.55, 2.55, 0.22, 2.35], [-0.2, 2.9, 0.36, 2.2], [0.45, 3.2, 0.46, 2.1], [1.1, 3.15, 0.42, 2.25], [1.4, 2.9, 0.26, 2.45]].map(([z, top, x, low]) => ({ z, half: [[x * 0.7, low], [x, lerp(low, top, 0.55)], [x * 0.72, top - 0.07], [x * 0.25, top]] as Point[] }))), paint, { crease: 34, stop: true }),
    mesh(loft([[-1.75, 2.78, 0.3], [-1.5, 2.66, 0.36], [-0.95, 2.6, 0.38], [-0.5, 2.68, 0.26]].map(([z, top, x]) => ({ z, half: [[x, 2.42], [x * 0.95, top - 0.05], [x * 0.6, top]] as Point[] }))), DARK, { crease: 40 }),
    mesh(loft([[-2.95, 3.12, 0.1, 2.95], [-2.4, 3.1, 0.26, 2.6], [-1.65, 2.95, 0.33, 2.4]].map(([z, top, x, low]) => ({ z, half: [[x * 0.8, low], [x, top - 0.1], [x * 0.7, top]] as Point[] }))), paint, { crease: 34 }),
    { form: 'box', x: [-0.12, 0.12], y: [2.9, 3.05], z: [-3.02, -2.9], tone: RED, lamp: 'tail' },
    tube(0, 2.65, -2.5, 2, -3.05, 0.09, DARK),
    // the fairing with its lamp, a low screen, side panels
    mesh(loft([[1.35, 3.3, 0.5, 2.35], [1.85, 3.3, 0.5, 2.35], [2.35, 3, 0.36, 2.4], [2.62, 2.75, 0.18, 2.5]].map(([z, top, x, low]) => ({ z, half: [[x * 0.6, low], [x, lerp(low, top, 0.5)], [x * 0.7, top]] as Point[] }))), paint, { crease: 34 }),
    mesh(both([[[0.06, 2.62, 2.66], [0.2, 2.68, 2.6], [0.33, 2.9, 2.4], [0.06, 2.78, 2.62]]]), LAMP, { lamp: 'head' }),
    mesh([[[-0.3, 3.05, 2.32], [0.3, 3.05, 2.32], [0.22, h - 0.02, 1.72], [-0.22, h - 0.02, 1.72]], [[0.3, 3.05, 2.32], [0.42, 3.25, 1.7], [0.22, h - 0.02, 1.72]], [[-0.42, 3.25, 1.7], [-0.3, 3.05, 2.32], [-0.22, h - 0.02, 1.72]]], GLASS),
    mesh(both([[[0.47, 2.75, 1.75], [0.5, 2.05, 1.15], [0.47, 1.7, 0.55], [0.46, 2.45, 0.7]]]), trim),
    { form: 'side', x: [-0.24, 0.24], y: [1.9, 2.15], z: [front - 0.75, front + 0.55], tone: paint, side: [[front - 0.8, 1.75], [front - 0.35, 2.1], [front + 0.15, 2.12], [front + 0.6, 1.85], [front + 0.2, 2.04], [front - 0.35, 2.02]] },
    // bars, grips, mirrors
    { form: 'roll', x: [-w / 2 + 0.05, w / 2 - 0.05], y: [3.28, 3.36], z: [1.02, 1.1], tone: DARK }, ...[-1, 1].flatMap((k): Part[] => [
      { form: 'roll', x: k < 0 ? [-w / 2, -w / 2 + 0.45] : [w / 2 - 0.45, w / 2], y: [3.25, 3.39], z: [0.99, 1.13], tone: '#17191d' },
      { form: 'box', x: [k * 0.72 - 0.025, k * 0.72 + 0.025], y: [3.34, h - 0.08], z: [1.2, 1.25], tone: DARK }, { form: 'soft', x: [k * 0.86 - 0.2, k * 0.86 + 0.2], y: [h - 0.16, h + 0.06], z: [1.15, 1.23], tone: DARK },
      { form: 'roll', x: k < 0 ? [-0.75, -0.4] : [0.4, 0.75], y: [1.22, 1.3], z: [-0.55, -0.45], tone: STEEL },
    ]),
    tube(-0.42, 1, -0.3, 0.05, 0.1, 0.035, DARK),
  ]
}

/** A low cruiser: a wide saddle in two pieces, fenders over wire wheels, two cylinders in a V, and chrome wherever there was room. */
function cruiser(w: number, h: number, d: number): Part[] {
  const [r, front, rear] = [1.02, d / 2 - 1.05, -d / 2 + 1.1]
  const [paint, gold, black]: Tone[] = [RIDES.sunday.paint as Tone, '#c9a45c', '#1d1f24']
  const wheel = (z: number, wide: number): Part[] => {
    const round = (half: number, far: number, tone: Tone): Part => ({ form: 'roll', x: [-half, half], y: [r - far, r + far], z: [z - far, z + far], tone, wheel: true })
    const spokes = Array.from({ length: 48 }, (_, i): Point => { const a = ((Math.floor(i / 4) + [-0.05, 0.05, 0.12, 0.88][i % 4]) / 12) * Math.PI * 2; const l = i % 4 < 2 ? r * 0.7 : 0.18; return [z + Math.cos(a) * l, r + Math.sin(a) * l] })
    return [round(wide, r, TIRE), round(wide + 0.01, r * 0.74, STEEL), round(wide + 0.02, r * 0.68, TIRE), { form: 'side', x: [-wide - 0.03, wide + 0.03], y: [r * 0.3, r * 1.7], z: [z - r * 0.7, z + r * 0.7], tone: STEEL, side: spokes, wheel: true }, round(wide + 0.06, 0.2, STEEL)]
  }
  /** A fender: a band around a wheel, from one angle to another. */
  const fender = (z: number, from: number, to: number, half: number): Part => {
    const at = (k: number, far: number): Point => { const a = from + (to - from) * k; return [z + Math.cos(a) * far, r + Math.sin(a) * far] }
    const ks = Array.from({ length: 11 }, (_, i) => i / 10)
    return { form: 'side', x: [-half, half], y: [r, r + 1.2], z: [z - 1.2, z + 1.2], tone: paint, side: [...ks.map((k) => at(k, r + 0.17)), ...ks.reverse().map((k) => at(k, r + 0.07))] }
  }
  return [
    ...wheel(front, 0.17), ...wheel(rear, 0.25), fender(front, 0.35, 2.75, 0.25), fender(rear, 0.55, 3.25, 0.36),
    ...[-1, 1].flatMap((k) => [tube(k * 0.3, r, front, 3, front - 1.15, 0.08, STEEL), tube(k * 0.4, r, rear, 2.1, rear + 0.55, 0.1, STEEL), tube(k * 0.3, 2.45, 1.3, 0.75, 0.95, 0.05, black), tube(k * 0.3, 0.7, 0.95, 0.75, -0.9, 0.05, black)]),
    // the engine, with fins on both cylinders, and the round air cleaner at its side
    { form: 'soft', x: [-0.42, 0.42], y: [0.62, 1.25], z: [-0.75, 0.8], tone: '#aeb4ba', stop: true },
    ...[[0.45, 0.35], [-0.28, -0.35]].flatMap(([z, lean]) => [0, 1, 2, 3].map((i): Part => ({ form: 'soft', x: [-0.34, 0.34], y: [1.24 + i * 0.17, 1.36 + i * 0.17], z: [z + lean * i * 0.17 - 0.27, z + lean * i * 0.17 + 0.27], tone: i % 2 ? '#7f868e' : STEEL }))),
    { form: 'roll', x: [0.36, 0.56], y: [1.45, 1.95], z: [-0.12, 0.38], tone: STEEL },
    // two pipes, one over the other
    { form: 'soft', x: [0.42, 0.62], y: [0.7, 0.9], z: [-2.7, 0.3], tone: STEEL }, { form: 'soft', x: [0.42, 0.62], y: [0.96, 1.16], z: [-2.45, 0], tone: STEEL }, tube(0.5, 0.8, 0.25, 1.45, 0.85, 0.08, STEEL),
    // the tank like a drop, with its gold line, and what sits on it
    mesh(loft([[-0.75, 2.34, 0.16, 2.05], [-0.3, 2.62, 0.36, 2], [0.35, 2.82, 0.5, 1.98], [0.95, 2.82, 0.44, 2.05], [1.3, 2.7, 0.24, 2.25]].map(([z, top, x, low]) => ({ z, half: [[x * 0.7, low], [x, lerp(low, top, 0.5)], [x * 0.75, top - 0.08], [x * 0.25, top]] as Point[] }))), paint, { crease: 38, stop: true }),
    mesh(both([[[0.47, 2.5, 0.95], [0.52, 2.44, 0.35], [0.4, 2.32, -0.25], [0.52, 2.37, 0.35]]]), gold),
    { form: 'round', x: [-0.13, 0.13], y: [2.78, 2.86], z: [0.3, 0.56], tone: STEEL },
    mesh(both([[[0.4, 1.95, -0.65], [0.42, 1.95, -1.25], [0.4, 1.4, -1.15], [0.4, 1.4, -0.7]]]), paint),
    // the saddle, and the smaller one behind it
    mesh(loft([[-1.75, 2.4, 0.4], [-1.45, 2.16, 0.5], [-0.95, 2.1, 0.44], [-0.55, 2.3, 0.24]].map(([z, top, x]) => ({ z, half: [[x * 0.9, 1.86], [x, top - 0.1], [x * 0.6, top]] as Point[] }))), black, { crease: 45, stop: true }),
    mesh(loft([[-2.75, 2.52, 0.24], [-2.4, 2.56, 0.36], [-1.8, 2.46, 0.32]].map(([z, top, x]) => ({ z, half: [[x * 0.9, 2.2], [x, top - 0.09], [x * 0.6, top]] as Point[] }))), black, { crease: 45 }),
    { form: 'box', x: [-0.16, 0.16], y: [1.85, 2.05], z: [-d / 2 - 0.02, -d / 2 + 0.12], tone: RED, lamp: 'tail' },
    // the lamp, the lights beside it, wide bars and round mirrors
    { form: 'ball', x: [-0.3, 0.3], y: [2.5, 3.08], z: [front - 0.85, front - 0.3], tone: STEEL }, { form: 'ball', x: [-0.24, 0.24], y: [2.55, 3.03], z: [front - 0.5, front - 0.22], tone: LAMP, lamp: 'head' },
    ...[[front - 0.75, 2.62], [-d / 2 + 0.3, 1.9]].flatMap(([z, y]) => [-1, 1].map((k): Part => ({ form: 'ball', x: k < 0 ? [-0.62, -0.42] : [0.42, 0.62], y: [y, y + 0.2], z: [z - 0.1, z + 0.12], tone: '#e08a2c' }))),
    { form: 'roll', x: [-0.7, 0.7], y: [3.2, 3.27], z: [1.02, 1.09], tone: STEEL },
    ...[-1, 1].flatMap((k): Part[] => [
      tube(k * 0.72, 3.23, 1.08, 3.3, 0.55, 0.035, STEEL), { form: 'roll', x: k < 0 ? [-w / 2, -0.72] : [0.72, w / 2], y: [3.26, 3.33], z: [0.5, 0.57], tone: STEEL }, { form: 'roll', x: k < 0 ? [-w / 2, -w / 2 + 0.42] : [w / 2 - 0.42, w / 2], y: [3.22, 3.37], z: [0.46, 0.61], tone: black },
      tube(k * (w / 2 - 0.5), 3.3, 0.56, h - 0.05, 0.66, 0.025, STEEL), { form: 'soft', x: [k * (w / 2 - 0.4) - 0.2, k * (w / 2 - 0.4) + 0.2], y: [h - 0.16, h + 0.08], z: [0.62, 0.68], tone: STEEL },
      { form: 'roll', x: k < 0 ? [-0.8, -0.4] : [0.4, 0.8], y: [0.85, 0.94], z: [0.55, 0.66], tone: black },
    ]),
    tube(-0.42, 0.9, -0.2, 0.05, 0.2, 0.035, black),
  ]
}

/** Tall and narrow, for roads that aren't any: knobs on the tires, a beak for a fender, a flat seat, and the exhaust up high where no river gets into it. */
function scrambler(w: number, h: number, d: number): Part[] {
  const [front, rear] = [d / 2 - 1.1, -d / 2 + 1.05]
  const wheel_ = (z: number, r: number, wide: number): Part[] => {
    const round = (half: number, far: number, tone: Tone): Part => ({ form: 'roll', x: [-half, half], y: [r - far, r + far], z: [z - far, z + far], tone, wheel: true })
    const knobs = Array.from({ length: 72 }, (_, i): Point => { const a = ((Math.floor(i / 4) + [-0.28, 0.28, 0.36, 0.64][i % 4]) / 18) * Math.PI * 2; const l = i % 4 < 2 ? r : r * 0.94; return [z + Math.cos(a) * l, r + Math.sin(a) * l] })
    const spokes = Array.from({ length: 56 }, (_, i): Point => { const a = ((Math.floor(i / 4) + [-0.06, 0.06, 0.14, 0.86][i % 4]) / 14) * Math.PI * 2; const l = i % 4 < 2 ? r * 0.76 : 0.16; return [z + Math.cos(a) * l, r + Math.sin(a) * l] })
    return [{ form: 'side', x: [-wide, wide], y: [0, 2 * r], z: [z - r, z + r], tone: TIRE, side: knobs, wheel: true }, round(wide + 0.01, r * 0.8, '#c9a45c'), round(wide + 0.02, r * 0.74, DARK), { form: 'side', x: [-wide - 0.03, wide + 0.03], y: [r * 0.2, r * 1.8], z: [z - r * 0.8, z + r * 0.8], tone: STEEL, side: spokes, wheel: true }, round(wide + 0.07, 0.2, STEEL)]
  }
  const slab = (cuts: [z: number, top: number, x: number, low: number][], tone: Tone, more: Partial<Part> = {}) => mesh(loft(cuts.map(([z, top, x, low]) => ({ z, half: [[x * 0.7, low], [x, low + (top - low) * 0.55], [x * 0.75, top - 0.06], [x * 0.25, top]] as Point[] }))), tone, { crease: 40, ...more })
  return [
    ...wheel_(front, 1.1, 0.13), ...wheel_(rear, 1.05, 0.18),
    // the fork with its boots, the arm behind, and a frame around the engine
    ...[-1, 1].flatMap((k) => [pipe([[k * 0.28, 1.1, front], [k * 0.28, 2.2, front - 0.42]], 0.085, DARK), pipe([[k * 0.28, 2.2, front - 0.42], [k * 0.28, 3.35, front - 0.86]], 0.06, STEEL), pipe([[k * 0.32, 1.05, rear], [k * 0.3, 1.42, rear + 1.9]], 0.08, STEEL), pipe([[k * 0.22, 3.05, 1.35], [k * 0.26, 1.15, 0.95], [k * 0.26, 0.98, -0.45], [k * 0.26, 1.5, -0.62], [k * 0.26, 2.62, -0.95]], 0.055, DARK)]),
    pipe([[0, 1.45, rear + 1.75], [0, 2.5, -0.75]], 0.13, '#c9a45c'),
    block([0, 1.32, 0.15], [0.74, 0.6, 1.15], '#7f868e', { more: { stop: true } }), ...[0, 1, 2, 3].map((i) => block([0, 1.72 + i * 0.16, 0.42 + i * 0.05], [0.56, 0.1, 0.6], i % 2 ? '#7f868e' : STEEL, { top: 1 })),
    mesh([], DARK, { lines: [-1, 1].map((k) => disc([0, 1.3, 0], 0.24).map(([u, y]): Corner => [k * 0.385, y, u - 0.12])) }),
    // up from the cylinder, along under the seat, and out behind
    pipe([[0.24, 2.05, 0.72], [0.4, 1.9, 0.85], [0.46, 1.75, 0.5], [0.46, 2.2, -0.6]], 0.075, STEEL), pipe([[0.48, 2.18, -0.55], [0.5, 2.62, -2.3]], 0.15, STEEL, {}, 9), pipe([[0.5, 2.61, -2.25], [0.5, 2.64, -2.4]], 0.09, DARK),
    // the tank, a long flat seat, the side panels with a place for a number, both fenders
    slab([[-0.35, 2.92, 0.26, 2.6], [0, 3.12, 0.36, 2.5], [0.6, 3.28, 0.42, 2.42], [1.15, 3.24, 0.32, 2.5], [1.38, 3.1, 0.2, 2.62]], PAINT, { stop: true }),
    slab([[-2.2, 3.06, 0.24, 2.84], [-1.9, 3.02, 0.34, 2.74], [-0.7, 2.96, 0.34, 2.68], [-0.05, 3.08, 0.24, 2.78]], '#3a3230', { stop: true }),
    mesh(both([[[0.34, 2.72, -0.25], [0.36, 2.1, -0.5], [0.34, 2.2, -1.25], [0.32, 2.68, -1.55]]]), '#f4efe2', { crease: 10 }),
    slab([[-3.05, 2.98, 0.1, 2.9], [-2.5, 2.92, 0.24, 2.76], [-1.6, 2.86, 0.26, 2.7]], PAINT), block([0, 2.86, -3.0], [0.3, 0.16, 0.12], RED, { more: { lamp: 'tail' } }),
    slab([[1.55, 2.62, 0.16, 2.54], [2.3, 2.6, 0.26, 2.48], [3.1, 2.44, 0.22, 2.36], [3.5, 2.3, 0.08, 2.26]], PAINT),
    // a round lamp behind a guard, wide bars, mirrors on stalks
    pipe([[0, 3, front - 0.72], [0, 3, front - 0.38]], 0.27, DARK, {}, 12), mesh(out([disc([0, 3, front - 0.37], 0.22)], [0, 3, 0]), LAMP, { lamp: 'head' }),
    pipe([[-w / 2, 3.5, 0.9], [-0.55, 3.62, 1.28], [0.55, 3.62, 1.28], [w / 2, 3.5, 0.9]], 0.045, STEEL), ...[-1, 1].flatMap((k) => [
      pipe([[k * (w / 2 - 0.42), 3.53, 1.03], [k * w / 2, 3.5, 0.9]], 0.075, DARK), pipe([[k * 0.62, 3.6, 1.24], [k * 0.72, h - 0.12, 1.12]], 0.022, DARK), block([k * 0.8, h - 0.09, 1.1], [0.34, 0.2, 0.07], DARK),
      pipe([[k * 0.3, 1.12, -0.35], [k * 0.72, 1.14, -0.35]], 0.05, STEEL),
    ]),
    pipe([[-0.3, 1.1, -0.35], [-0.62, 0.04, -0.75]], 0.035, DARK),
  ]
}

/** All bodies there are, by what they belong to. */
export const LOOKS_OF: Record<Exclude<Ride, 'car' | 'fuse' | 'sunday' | 'cart' | 'moto'>, Look> & Record<Street, Look> = { perennial, detour, sport, van, monster, hatch, sedan, wagon, crossover, family, pickup, shuttle }
type Draw = (w: number, h: number, d: number, far?: boolean) => Part[]
const OPEN: Partial<Record<string, Draw>> = { fuse: bike, sunday: cruiser, moto: scrambler, cart }
/** Which body something is: for a mere car, the one of those on the street that is the closest in size. */
export function bodyOf(kind: string, [w, d, h]: [number, number, number]): string {
  if (kind !== 'car') return kind
  const off = ([a, b, c]: [number, number, number]) => Math.abs(Math.log(w / a)) * 0.5 + Math.abs(Math.log(d / b)) + Math.abs(Math.log(h / c))
  return (Object.keys(STREET) as Street[]).reduce((a, b) => (off(STREET[b].size) < off(STREET[a].size) ? b : a))
}
/**
 * How large it is where somebody left it so much room: as large as it is, or as large as fits on that ground, all of it at once. Nothing on wheels
 * is ever drawn out or squashed, and how high somebody says it is only helps to tell which car they mean.
 */
export function fits(kind: string, size: [w: number, d: number, h: number]): { body: string; k: number; size: [w: number, d: number, h: number] } {
  const body = bodyOf(kind, size)
  const own = STREET[body as Street]?.size ?? RIDES[body as Ride].size
  const k = Math.min(1, size[0] / own[0], size[1] / own[1])
  return { body, k, size: [own[0] * k, own[1] * k, own[2] * k] }
}
/** far: for whoever is more than a hundred feet away, in a tenth of the triangles; nothing for what there is only ever one of. */
export function onWheels(kind: string, w: number, h: number, d: number, far = false): Part[] {
  const { body: name, k, size } = fits(kind, [w, d, h])
  const own = size.map((v) => v / k)
  const look = LOOKS_OF[name as keyof typeof LOOKS_OF]
  const all = look ? body(look, far) : OPEN[name]!(own[0], own[2], own[1], far)
  return k === 1 ? all : all.map((p) => moved(p, [0, 0, 0], k))
}
export const ON_WHEELS = Object.fromEntries(Object.keys(RIDES).map((kind) => [kind, (w: number, h: number, d: number) => onWheels(kind, w, h, d)]))
/** What somebody drives, also when it is one of those on the street: how high one sits in it, and where its axles are. */
export const specOf = (c: { kind?: string; w: number; d: number; h: number }): Spec => { const kind = c.kind ?? 'car'; return kind === 'car' ? { ...RIDES.car, ...STREET[bodyOf(kind, [c.w, c.d, c.h]) as Street] } : rideOf(kind) }
/** What one sees of the hood from the driver's seat: how far its near and its far end are ahead of the eyes, and how high from the road. */
export function hoodOf(kind: string | undefined, size: [number, number, number]) {
  const name = bodyOf(kind ?? 'car', size)
  const look = LOOKS_OF[name as keyof typeof LOOKS_OF]
  if (!look) return null
  const at = (s: number) => { const i = Math.max(1, look.line.findIndex((l) => l[0] >= s)); return look.line[i] }
  const [near, end] = [at(look.glass[0]), at(0.4)]
  return { near: look.glass[0], far: end[0], high: near[1] + (look.lift ?? 0), low: end[1] + (look.lift ?? 0), wide: (look.lift ? look.size[0] * 0.63 : look.size[0]) / 2, long: look.size[1] }
}
