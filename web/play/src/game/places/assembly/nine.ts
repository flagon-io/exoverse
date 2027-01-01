/**
 * The nine who meet in Antarctica, dressed for it. Nobody had anything for the cold, so each has brought what there was at home: filled in
 * black one still knows who is who. Who they are and what they say is in rules/story/assembly.ts.
 */
import * as T from 'three'
import type { Looks } from '@/rules/people/looks'
import type { Role } from '@/scene/people/cast'
import { ball, block, type Clay, deep, hem, loft, type Ring, worm } from '@/engine/paint/clay'
import type { Corner } from '@/engine/paint/solid'

type Over = (y: number, off?: number) => Ring
const { sin, cos, PI } = Math
const paint = (c: string) => new T.Color(c)
const SOFT = { soft: 2.5, sides: 20 }
const ROUND = { soft: 2, sides: 16 }
const [INK, WOOL, STEEL, PAPER] = ['#1d1a24', '#f4f1e8', '#c4ccd4', '#fff3dc'].map(paint)
const looks = (l: Partial<Looks>): Looks => ({ skin: '#d09f78', hair: '#4a3528', cut: 'short', beard: 'none', hat: 'none', hatColor: '#2f3440', eyewear: 'none', top: 'hoodie', topColor: '#5b6f8c', bottom: 'trousers', bottomColor: '#4d5a55', shoes: '#4a3528', footwear: 'boots', build: 'usual', tall: 5.8, ...l })

/** A quilted coat: rows of it, each as thick as said, from its hem up to the neck. */
function quilted(c: Clay, over: Over, color: T.Color, low: number, fat: number, rows = 5, much = (_: number) => 1) {
  const top = 4.24
  const body = (y: number, off: number): Ring => { const r = over(Math.max(y, 2.3), off); return y < 2.3 ? [y, r[1] * (1 + (2.3 - y) * 0.1), r[2] * (1 + (2.3 - y) * 0.12), r[3], r[4]] : [y, r[1], r[2], r[3], r[4]] }
  const all: Ring[] = []
  for (let i = 0; i < rows; i++) {
    const [a, b] = [low + ((top - low) * i) / rows, low + ((top - low) * (i + 1)) / rows]
    const k = fat * much(i / (rows - 1))
    const row = [body(a, k * 0.45), body(a + (b - a) * 0.22, k * 0.92), body((a + b) / 2, k), body(a + (b - a) * 0.8, k * 0.9), body(b, k * 0.42)]
    c.add(loft(row, SOFT), i % 2 ? color : deep(color, 0.94))
    all.push(...row)
    if (i) c.ink(hem(body(a, k * 0.5), SOFT))
  }
  c.buried(all, SOFT.soft)
}
/** Fur, or a scarf, around the neck. */
function around(c: Clay, over: Over, color: T.Color, r: number, thick: number, y = 4.36, lumps = 0) {
  const [, , , z = 0] = over(4.2)
  const ring = Array.from({ length: 13 }, (_, i): Corner => { const a = (i / 12) * PI * 2; const l = lumps ? 1 + 0.12 * sin(i * lumps) : 1; return [sin(a) * r * l, y + 0.06 * cos(a * 2) + 0.05 * sin(a), z - cos(a) * r * 0.86 * l] })
  c.add(worm(ring, [thick, thick * 1.1, thick], { sides: 9, steps: 26 }), color)
}
const belt = (c: Clay, over: Over, y: number, off: number, color: T.Color, high = 0.16) => { c.add(loft([over(y - high / 2, off), over(y + high / 2, off)], SOFT), color); c.ink(hem(over(y - high / 2, off + 0.01), SOFT)) }
const front = (over: Over, y: number, off = 0) => { const r = over(y, off); return (r[3] ?? 0) - r[2] }
const back = (over: Over, y: number, off = 0) => { const r = over(y, off); return (r[3] ?? 0) + r[2] }

/** In the order of DELEGATES. */
export const NINE: Record<string, Role> = {
  // everything they have is from a museum shop, and too good for this. The flaps stand out like a plane's
  washington: {
    id: 'washington', skull: 'sharp', mood: 'worried', stoop: 0.5,
    looks: looks({ skin: '#8a5a3c', hair: '#c9c2b4', cut: 'curls', eyewear: 'half', frame: '#d9a441', topColor: '#33476b', bottomColor: '#4d5a55', tall: 5.9, build: 'slim' }),
    sways: { at: [0, 1.62, 0], draw: (c) => {
      c.add(loft([[-0.16, 0.84, 0.84], [0.1, 0.88, 0.88], [0.44, 0.74, 0.74], [0.6, 0.3, 0.3]], ROUND), paint('#7c5238')).add(loft([[-0.2, 0.9, 0.9], [0.12, 0.92, 0.92]], ROUND), WOOL).ink(hem([0.12, 0.93, 0.93], ROUND))
      for (const s of [-1, 1]) c.put({ x: s * 0.88, y: -0.02, turn: [0, 0, s * 0.16] }, () => c.add(block(0.98, 0.16, 0.66, [s * 0.45, 0, 0], { soft: 3, bevel: 0.06 }), paint('#7c5238')).add(block(0.94, 0.1, 0.62, [s * 0.45, -0.1, 0], { soft: 3, bevel: 0.04 }), WOOL))
    } },
    over(c, over) { quilted(c, over, paint('#33476b'), 1.0, 0.2, 7); around(c, over, WOOL, 0.62, 0.2, 4.4, 2); belt(c, over, 2.96, 0.24, INK); c.add(block(0.44, 0.3, 0.05, [-0.34, 3.6, front(over, 3.6, 0.25)], { bevel: 0.02 }), PAPER) },
  },
  // it has never been below seventy degrees where they are from, so they wear all of it
  maros: {
    id: 'maros', skull: 'wedge', mood: 'happy', belly: 1.2,
    looks: looks({ skin: '#a97650', hair: '#2f2a2b', cut: 'mop', topColor: '#e8862a', bottomColor: '#4a6fb5', shoes: '#c9542f', tall: 4.9, build: 'broad' }),
    sways: { at: [0, 1.62, 0], draw: (c) => {
      for (const [i, color] of ['#2f8f8c', '#e8b23a', '#c9542f'].entries()) c.add(loft([[i * 0.24 - 0.1, 0.86 - i * 0.14, 0.86 - i * 0.14], [0.22 + i * 0.26, 0.84 - i * 0.15, 0.84 - i * 0.15], [0.46 + i * 0.28, 0.4, 0.4]], ROUND), paint(color)).ink(hem([i * 0.24 - 0.08, 0.875 - i * 0.14, 0.875 - i * 0.14], ROUND))
      c.add(ball(0.5, 0.5, 0.5, [0, 1.16, 0]), WOOL)
      // for the cave
      c.add(loft([[0, 0.19, 0.19], [0.2, 0.22, 0.22]], ROUND).map((g) => g.rotateX(-PI / 2).translate(0, 0.16, -0.8)), INK).add(ball(0.34, 0.34, 0.1, [0, 0.16, -1.02]), paint('#fff0b8'))
    } },
    over(c, over) { quilted(c, over, paint('#e8862a'), 1.5, 0.78, 4, (k) => 1 - (2 * k - 1) ** 2 * 0.42); around(c, over, paint('#c9542f'), 0.86, 0.24, 4.36); c.add(worm([[0.7, 4.1, front(over, 3.6, 0.6)], [0.1, 3.3, front(over, 3.2, 0.9)], [-0.8, 2.6, front(over, 2.6, 0.62)]], [0.07, 0.07], { sides: 6 }), paint('#d9b98a')) },
  },
  // straight as a ruler. The coat is buttoned all the way, and the scarf has been wound with care
  tokyo: {
    id: 'tokyo', skull: 'sharp', mood: 'neutral', stoop: 0,
    looks: looks({ skin: '#e8bd98', hair: '#2f2a2b', cut: 'bob', eyewear: 'square', frame: '#1d1526', topColor: '#c9a873', bottomColor: '#2f3440', shoes: '#2f3440', tall: 6.5, build: 'slim' }),
    sways: { at: [0, 1.7, 0], draw: (c) => c.add(loft([[0, 0.72, 0.72], [0.14, 0.74, 0.74], [1.02, 0.62, 0.62], [1.06, 0.5, 0.5]], ROUND), paint('#2f3440')).add(loft([[0.02, 0.745, 0.745], [0.24, 0.735, 0.735]], ROUND), paint('#c9542f')).ink(hem([1.02, 0.625, 0.625], ROUND), hem([0.02, 0.75, 0.75], ROUND)) },
    over(c, over) {
      const coat = paint('#c9a873')
      const rows: Ring[] = [[0.62, 0.86, 0.72, 0.02], [1.6, 0.82, 0.68, 0.02], over(2.4, 0.09), over(3.1, 0.08), over(3.8, 0.09), over(4.26, 0.07)]
      c.add(loft(rows, SOFT), coat).buried(rows, SOFT.soft).ink(hem(rows[0], SOFT), [1.0, 1.8, 2.4, 3.1, 3.8].map((y): Corner => [0.02, y, y < 2.4 ? -0.7 : front(over, y, 0.1)]))
      for (const y of [1.5, 2.1, 2.7, 3.3, 3.9]) c.add(ball(0.13, 0.13, 0.08, [0.12, y, (y < 2.4 ? -0.69 : front(over, y, 0.09)) - 0.02], 8), INK)
      for (const [i, y] of [4.3, 4.5, 4.7].entries()) around(c, over, paint(i % 2 ? '#fff3dc' : '#c9542f'), 0.5, 0.15, y)
      c.add(block(0.5, 1.7, 0.14, [0.26, 3.5, back(over, 3.6, 0.22)], { bevel: 0.04 }), paint('#c9542f'))
    },
  },
  // a cloak that is a triangle, and the knots hang where others have buttons
  andes: {
    id: 'andes', skull: 'wedge', mood: 'smug', belly: 0.4,
    looks: looks({ skin: '#a97650', hair: '#2f2a2b', cut: 'pigtails', topColor: '#7c2f4a', bottom: 'longskirt', bottomColor: '#2f3440', shoes: '#8a5a3c', tall: 5.1, build: 'broad' }),
    sways: { at: [0, 1.6, 0], draw: (c) => {
      c.add(loft([[-0.2, 0.84, 0.84], [0.16, 0.84, 0.84], [0.62, 0.54, 0.54], [1.1, 0.12, 0.12]], ROUND), paint('#c9542f')).add(loft([[-0.02, 0.86, 0.86], [0.14, 0.86, 0.86]], ROUND), paint('#e8b23a')).add(ball(0.42, 0.42, 0.42, [0.05, 1.22, 0.04]), paint('#2f8f8c'))
      for (const s of [-1, 1]) c.add(worm([[s * 0.8, 0, 0], [s * 0.96, -0.6, -0.06], [s * 0.94, -1.1, -0.1]], [0.3, 0.2, 0.06], { sides: 7, flat: 0.4 }), paint('#c9542f')).add(ball(0.2, 0.26, 0.2, [s * 0.94, -1.26, -0.1]), paint('#e8b23a'))
    } },
    over(c, over) {
      const at = (k: number): Ring => { const r = over(4.24, 0.08); return [4.24 - k * 2.5, r[1] + k * 1.06, r[2] + k * 0.86, (r[3] ?? 0) * (1 - k), 0] }
      const bands = ['#c9542f', '#e8b23a', '#2f8f8c', '#c9542f', '#fff3dc', '#7c2f4a']
      c.buried([at(1), at(0)], SOFT.soft)
      bands.forEach((color, i) => { c.add(loft([at((i + 1) / 6), at(i / 6)], { ...SOFT, sides: 22 }), paint(color)); c.ink(hem(at((i + 1) / 6), { ...SOFT, sides: 22 })) })
      const y = 3.2
      c.add(worm([[-0.5, y, -1.0], [0, y - 0.14, -1.12], [0.5, y, -1.0]], [0.05, 0.05], { sides: 6 }), PAPER)
      for (let i = 0; i < 6; i++) { const x = -0.42 + i * 0.17; const long = 0.6 + 0.25 * sin(i * 2.1); c.add(worm([[x, y - 0.08, -1.12], [x, y - long, -1.32]], [0.035, 0.03], { sides: 5, steps: 2 }), paint(['#d9b98a', '#c9542f', '#2f8f8c'][i % 3])); for (const k of [0.45, 0.8]) c.add(ball(0.11, 0.09, 0.11, [x, y - long * k, -1.12 - 0.2 * k], 7), paint(['#d9b98a', '#c9542f', '#2f8f8c'][i % 3])) }
    },
  },
  // whoever is from there has an umbrella along, and it is open in spirit
  london: {
    id: 'london', skull: 'sharp', mood: 'smug', stoop: 0.15,
    looks: looks({ skin: '#f3d3b8', hair: '#a9713f', cut: 'waves', beard: 'mustache', topColor: '#6f7d5e', bottomColor: '#4a4660', shoes: '#1d1a24', tall: 6.1, build: 'slim' }),
    sways: { at: [0, 1.68, 0], draw: (c) => c.add(loft([[0, 1.02, 0.9], [0.07, 1.06, 0.94], [0.1, 0.72, 0.68], [0.5, 0.68, 0.64], [0.66, 0.4, 0.4]], ROUND), paint('#4d5a55')).add(loft([[0.1, 0.735, 0.695], [0.24, 0.73, 0.69]], ROUND), paint('#8a5fb0')).ink(hem([0.04, 1.06, 0.94], ROUND)) },
    over(c, over) {
      const tweed = paint('#6f7d5e')
      const rows: Ring[] = [[1.5, 1.0, 0.84, 0.02], over(2.4, 0.15), over(3.2, 0.1), over(4.24, 0.1)]
      c.add(loft(rows, SOFT), tweed).buried(rows, SOFT.soft).ink(hem(rows[0], SOFT))
      const cape: Ring[] = [[2.9, 1.32, 1.02, 0.02], [3.5, 1.16, 0.9, 0.02], over(4.2, 0.16)]
      c.add(loft(cape, SOFT), deep(tweed, 0.86)).ink(hem(cape[0], SOFT))
      around(c, over, paint('#8a5fb0'), 0.5, 0.17)
      // on the back, corner to corner
      const z = back(over, 3.4, 0.5)
      c.add(worm([[-1.3, 1.5, z], [1.0, 5.3, z + 0.1]], [0.05, 0.2, 0.24, 0.1], { sides: 8, steps: 8 }), INK).add(worm([[1.0, 5.3, z + 0.1], [1.24, 5.72, z + 0.1], [1.52, 5.66, z + 0.1], [1.46, 5.4, z + 0.1]], [0.07, 0.08, 0.07], { sides: 7 }), paint('#a96c42'))
    },
  },
  // broad, quiet, and with a key for everything
  giza: {
    id: 'giza', skull: 'wedge', mood: 'bored', belly: 0.8,
    looks: looks({ skin: '#a97650', hair: '#2f2a2b', cut: 'short', beard: 'mustache', topColor: '#4f6d58', bottomColor: '#3f5a4a', shoes: '#1d1a24', tall: 6.4, build: 'broad', wide: 1.4 }),
    sways: { at: [0, 1.66, 0], draw: (c) => c.put({ turn: [0, 0, -0.14] }, () => c.add(loft([[0, 0.76, 0.76], [0.16, 0.78, 0.78], [0.3, 1.16, 1.0, 0, 0.2], [0.46, 1.1, 0.96, 0, 0.24], [0.54, 0.5, 0.5, 0, 0.2]], ROUND), paint('#2f3440')).add(ball(0.24, 0.28, 0.08, [-0.4, 0.2, -0.72]), paint('#ffd84a'))) },
    over(c, over) {
      const coat = paint('#4f6d58')
      const rows: Ring[] = [[0.9, 1.24, 1.04, 0.02], over(2.4, 0.24), over(3.3, 0.2), over(3.95, 0.26), over(4.26, 0.1)]
      c.add(loft(rows, SOFT), coat).buried(rows, SOFT.soft).ink(hem(rows[0], SOFT))
      for (const s of [-1, 1]) { c.add(block(0.74, 0.16, 0.7, [s * 1.02, 4.12, 0.04], { bevel: 0.05 }), paint('#ffd84a')); for (const y of [2.6, 3.1, 3.6]) c.add(ball(0.17, 0.17, 0.1, [s * 0.3, y, front(over, y, 0.23)], 8), paint('#ffd84a')) }
      around(c, over, deep(coat, 0.8), 0.6, 0.26, 4.42); belt(c, over, 2.5, 0.27, INK, 0.22)
      const [x, y, z] = [1.1, 1.95, -0.62]
      c.add(new T.TorusGeometry(0.34, 0.045, 6, 18).translate(x, y, z), STEEL)
      for (let i = 0; i < 5; i++) { const a = PI + (i / 4) * PI; c.put({ x: x + cos(a) * 0.34, y: y + sin(a) * 0.34, z, turn: [0, 0, a + PI / 2] }, () => c.add(block(0.1, 0.54, 0.06, [0, -0.28, 0], { bevel: 0.015 }), i % 2 ? STEEL : paint('#d9a441')).add(block(0.24, 0.1, 0.06, [0.08, -0.5, 0], { bevel: 0.015 }), i % 2 ? STEEL : paint('#d9a441'))) }
    },
  },
  // half of the dig is on their back
  uruk: {
    id: 'uruk', skull: 'sharp', mood: 'suspicious', stoop: 0.6,
    looks: looks({ skin: '#d09f78', hair: '#8a5a3c', cut: 'braid', eyewear: 'goggles', topColor: '#b5533a', bottomColor: '#8a7a63', shoes: '#8a5a3c', tall: 5.6 }),
    sways: { at: [0, 1.62, 0], draw: (c) => c.add(loft([[0.02, 1.62, 1.5], [0.08, 1.64, 1.52], [0.14, 0.8, 0.78], [0.6, 0.7, 0.68], [0.7, 0.4, 0.4]], { ...ROUND, sides: 22 }), paint('#c9a873')).add(loft([[0.14, 0.815, 0.795], [0.32, 0.79, 0.77]], ROUND), paint('#8a5a3c')).ink(hem([0.08, 1.64, 1.52], { ...ROUND, sides: 22 })) },
    over(c, over) {
      quilted(c, over, paint('#b5533a'), 2.1, 0.2, 4); around(c, over, paint('#e8b23a'), 0.54, 0.18)
      const z = back(over, 3.4, 0.2)
      c.add(block(1.7, 2.0, 0.86, [0, 3.3, z + 0.42], { bevel: 0.2 }), paint('#8a7a63')).add(block(1.76, 0.5, 0.92, [0, 4.22, z + 0.42], { bevel: 0.16 }), deep(paint('#8a7a63'), 0.8)).ink([[-0.5, 4.0, z + 0.9], [-0.5, 2.5, z + 0.9]], [[0.5, 4.0, z + 0.9], [0.5, 2.5, z + 0.9]])
      // a sieve, a spade, and something rolled up for the night
      c.add(new T.TorusGeometry(0.62, 0.07, 6, 20).translate(0.1, 3.3, z + 0.96), paint('#d9a566')).add(loft([[-1.0, 0.27, 0.27], [1.0, 0.27, 0.27]], ROUND).map((g) => g.rotateZ(PI / 2).translate(0, 2.06, z + 0.5)), paint('#2f8f8c'))
      c.add(worm([[-1.06, 2.2, z + 0.4], [-1.06, 5.2, z + 0.4]], [0.055, 0.055], { sides: 6, steps: 1 }), paint('#a96c42')).add(block(0.62, 0.86, 0.08, [-1.06, 5.5, z + 0.4], { soft: 3, bevel: 0.03 }), STEEL)
      for (const s of [-1, 1]) c.add(worm([[s * 0.56, 4.3, 0.2], [s * 0.6, 3.8, front(over, 3.8, 0.23)], [s * 0.7, 2.9, front(over, 2.9, 0.18)]], [0.08, 0.08], { sides: 6, flat: 0.5 }), paint('#5a4030'))
    },
  },
  // they have come in what they have slept in since the year 80
  line: {
    id: 'line', skull: 'wedge', mood: 'curious',
    looks: looks({ skin: '#f0c9a6', hair: '#4a3528', cut: 'mop', beard: 'stubble', topColor: '#3f9a86', bottomColor: '#5fae9a', shoes: '#e79a5b', tall: 5.7 }),
    over(c) {
      const bag = paint('#3f9a86')
      const at = (y: number, w: number, d: number): Ring => [y, w, d, 0.04]
      const rows = [at(0.42, 0.62, 0.6), at(0.6, 0.82, 0.76), at(1.4, 0.94, 0.86), at(2.3, 1.0, 0.88), at(3.2, 1.02, 0.86), at(3.95, 0.98, 0.82), at(4.3, 0.72, 0.66)]
      c.buried(rows, SOFT.soft)
      for (let i = 0; i + 1 < rows.length; i++) { const mid = rows[i].map((v, n) => (v! + rows[i + 1][n]!) / 2 + (n === 1 || n === 2 ? 0.09 : 0)) as unknown as Ring; c.add(loft([rows[i], mid, rows[i + 1]], SOFT), i % 2 ? bag : deep(bag, 0.9)); c.ink(hem(rows[i], SOFT)) }
      // the hood of it, which stands up behind the head
      c.add(loft([[4.1, 0.9, 0.62, 0.42], [4.8, 1.18, 0.6, 0.62], [5.6, 1.12, 0.46, 0.74], [6.2, 0.6, 0.26, 0.76]], SOFT), bag).add(loft([[4.4, 0.8, 0.3, 0.2], [5.5, 0.9, 0.3, 0.42]], SOFT), paint('#e79a5b'))
      c.ink([[0.3, 4.1, -0.86], [0.32, 3.0, -0.96], [0.28, 1.6, -0.94]])
      // number eighty
      c.add(block(0.56, 0.7, 0.05, [-0.42, 3.3, -0.98], { soft: 7, bevel: 0.01 }), PAPER).ink([[-0.58, 3.44, -1.02], [-0.46, 3.44, -1.02], [-0.46, 3.16, -1.02], [-0.58, 3.16, -1.02], [-0.58, 3.44, -1.02]], [[-0.58, 3.3, -1.02], [-0.46, 3.3, -1.02]], [[-0.38, 3.44, -1.02], [-0.26, 3.44, -1.02], [-0.26, 3.16, -1.02], [-0.38, 3.16, -1.02], [-0.38, 3.44, -1.02]])
    },
  },
  // small, and with more to read than to wear
  alexandria: {
    id: 'alexandria', skull: 'sharp', mood: 'curious',
    looks: looks({ skin: '#d09f78', hair: '#7c3f2a', cut: 'waves', eyewear: 'round', frame: '#8a5fb0', topColor: '#a58fc9', bottom: 'longskirt', bottomColor: '#4a4660', shoes: '#4a3528', tall: 4.8 }),
    sways: { at: [0, 1.5, 0], draw: (c) => {
      c.add(worm(Array.from({ length: 9 }, (_, i): Corner => { const a = -PI / 2 + (i / 8) * PI; return [sin(a) * 1.0, -0.42 + cos(a) * 0.92, 0] }), [0.07, 0.09, 0.07], { sides: 7 }), paint('#e8b23a'))
      for (const s of [-1, 1]) c.add(ball(0.5, 0.94, 0.94, [s * 1.02, -0.62, 0], 14), paint('#e79a5b'))
    } },
    over(c, over) {
      quilted(c, over, paint('#a58fc9'), 1.3, 0.24, 5)
      around(c, over, paint('#e79a5b'), 0.56, 0.2)
      const z = back(over, 3.2, 0.3)
      const books = ['#c9542f', '#e8b23a', '#2f8f8c', '#fff3dc', '#4a6fb5', '#8a5a3c', '#5fae52', '#d98fa9', '#c9542f']
      let y = 1.9
      books.forEach((color, i) => { const h = 0.3 + 0.13 * ((i * 7) % 3); const w = 1.5 - 0.12 * ((i * 5) % 4); c.put({ x: 0.07 * sin(i * 2.3), y: y + h / 2, z: z + 0.5, turn: [0, 0.14 * sin(i * 1.9), 0] }, () => c.add(block(w, h, 0.96, [0, 0, 0], { soft: 9, sides: 8, bevel: 0.02 }), paint(color)).add(block(w - 0.06, h * 0.62, 0.92, [0.06, 0, 0.05], { soft: 9, sides: 8, bevel: 0.01 }), PAPER).ink([[-w / 2, h / 2, 0.49], [w / 2, h / 2, 0.49]])); y += h })
      for (const s of [-1, 1]) c.add(worm([[s * 0.42, 1.86, z + 1.02], [s * 0.42, y + 0.04, z + 1.02], [s * 0.42, y + 0.04, z + 0.1], [s * 0.4, 4.1, front(over, 4.0, 0.26)], [s * 0.5, 3.0, front(over, 3.0, 0.32)]], [0.05, 0.05], { sides: 6, flat: 0.5 }), INK)
    },
  },
}
