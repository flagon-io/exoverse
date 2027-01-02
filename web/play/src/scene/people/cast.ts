/** People with a name. Each has a shape of their own on top of what everybody else is made of, so that one knows them from the end of the street. To add one: a Role here, and buildPerson(paper, THAT). */
import * as T from 'three'
import type { Face, Feeling } from '@/rules/people/faces'
import type { Looks } from '@/rules/people/looks'
import { block, type Clay, deep, type Egg, hem, loft, type Ring, slab, worm } from '@/engine/paint/clay'
import type { Habit, Pose } from './habits'
import type { Corner } from '@/engine/paint/solid'

type Over = (y: number, off?: number) => Ring
export type Role = {
  id: string; looks: Looks; /** What a long coat is made of, where it is not that of a laboratory. */ cloth?: string; skull: 'sharp' | 'wedge'
  /** What they feel about most things, and what is different about their face while they feel it. */
  mood: Feeling; face?: Partial<Face>
  habit?: Habit
  /** Both eyes, if theirs aren't like everybody's, and brows that one can see from the street. */
  eyes?: { x: number; y: number; r: number }[]; brow?: { color: string; thick: number; w: number; /** How far they are over the eyes. */ up: number }
  belly?: number; stoop?: number
  /** Instead of the usual hair, hat and glasses. */
  hair?: (c: Clay, k: Egg) => void
  /** Something on the head that comes along a little later than the head does. */
  sways?: { at: Corner; draw: (c: Clay) => void }
  /** On top of the usual clothes. */
  over?: (c: Clay, over: Over) => void
  /** Instead of the usual clothes, and over what the arms (left first) and the shins have. */
  body?: (c: Clay, over: Over) => void; hands?: [((c: Clay) => void) | null, ((c: Clay) => void) | null]; shin?: (c: Clay, k: number) => void; /** Goes with a shin of their own. */ shoe?: (c: Clay, k: number) => void
  /** What the hands do while they talk. */
  talk?: (t: number) => Pose
}
const paint = (c: string) => new T.Color(c)
const [INK, CREAM, STEEL] = ['#1d1a24', '#fff3dc', '#c4ccd4'].map(paint)
const FOIL = ['#7e90a6', '#aebfd0', '#e4eef6'].map(paint)
const SOFT = { soft: 2.5 }

const [MUSTARD, TEAL, RUST, SNOW, SPILL, ROPE] = ['#e8b23a', '#2f8f8c', '#c9542f', '#f4f1e8', '#7fd84f', '#d9b98a'].map(paint)
/** How the hair stands: up, and then it had another idea. */
const HIVE: Ring[] = [[-0.1, 0.62, 0.62], [0.12, 0.82, 0.78, 0.02, 0.01], [0.5, 0.9, 0.86, 0.06, 0.05], [0.95, 0.86, 0.82, 0.1, 0.13], [1.4, 0.74, 0.71, 0.12, 0.25], [1.78, 0.57, 0.55, 0.12, 0.39], [2.04, 0.36, 0.35, 0.1, 0.5], [2.16, 0.1, 0.1, 0.09, 0.55]]
const onHive = (a: number, y: number, off = 0): Corner => {
  const i = Math.max(1, HIVE.findIndex((r) => r[0] >= y))
  const [p, q] = [HIVE[i - 1], HIVE[i]]
  const t = (y - p[0]) / (q[0] - p[0])
  const mix = (n: 1 | 2 | 3 | 4) => (p[n] ?? 0) + ((q[n] ?? 0) - (p[n] ?? 0)) * t
  return [Math.sin(a) * (mix(1) + off) + mix(4), y, -Math.cos(a) * (mix(2) + off) + mix(3)]
}
/** A hat out of kitchen foil, pressed on by hand: every dent of it is flat, and no two shine alike. */
function foil(c: Clay) {
  const SIDES = 15
  const rough = (i: number, n: number) => { const x = Math.sin((i % SIDES) * 127.1 + n * 311.7) * 43758.5; return x - Math.floor(x) - 0.5 }
  // the rim stands off, then it holds on to the hair, and past the end of that it is twisted to a point
  const rows = [...[[0.98, 0.56], [1.1, 0.4], [1.28, 0.32], [1.55, 0.3], [1.8, 0.29], [2.02, 0.27]].map(([y, off], n) => Array.from({ length: SIDES }, (_, i): Corner => {
    const [x, up, z] = onHive((i / SIDES) * Math.PI * 2, y, off + rough(i, n) * (n ? 0.075 : 0.13))
    return [x, up + rough(i, n + 20) * (n ? 0.08 : 0.17), z]
  })), ...[[2.34, 0.3, 0.09, 0.58], [2.56, 0.13, 0.05, 0.72], [2.78, 0.055, 0.0, 0.8], [3.02, 0.03, -0.03, 0.82]].map(([y, r, x, z], n) => Array.from({ length: SIDES }, (_, i): Corner => {
    const a = (i / SIDES) * Math.PI * 2 + n * 0.3
    const far = r * (1 + rough(i, n + 40) * 0.35)
    return [x + Math.sin(a) * far, y + rough(i, n + 60) * 0.05, z - Math.cos(a) * far]
  }))]
  const shine: number[][] = [[], [], []]
  for (let n = 0; n + 1 < rows.length; n++) for (let i = 0; i < SIDES; i++) {
    const j = (i + 1) % SIDES
    const [p, q, r, t] = [rows[n][i], rows[n][j], rows[n + 1][j], rows[n + 1][i]]
    const cut = rough(i, n + 80) > 0
    ;(cut ? [[p, r, q], [p, t, r]] : [[p, t, q], [q, t, r]]).forEach((ring, m) => shine[Math.floor((rough(i, n * 2 + m + 100) + 0.5) * 3)].push(...ring.flat()))
    // what is under the rim
    if (!n) shine[0].push(...[p, q, r].flat(), ...[p, r, t].flat())
  }
  shine.forEach((at, k) => {
    const g = new T.BufferGeometry().setAttribute('position', new T.BufferAttribute(new Float32Array(at), 3))
    g.computeVertexNormals()
    c.add(g, FOIL[k])
  })
  c.ink([...rows[0], rows[0][0]])
  for (const [i, from, to] of [[1, 1, 5], [4, 2, 6], [7, 1, 4], [10, 2, 6], [13, 1, 5]]) c.ink(rows.slice(from, to).map((r, n) => r[(i + (n % 2)) % SIDES]))
  // a ring from a curtain, for reception
  c.add(new T.TorusGeometry(0.17, 0.028, 6, 14).rotateY(0.5).translate(-0.03, 3.14, 0.82), FOIL[0])
}
/** What is on top of her head, with the hat or without it. */
const crown = (hat: boolean) => (c: Clay) => {
  c.add(loft(HIVE, { soft: 2, sides: 22 }), SNOW)
  // locks that were wound up one over the other, and pinned by somebody who was talking. One of them was in the can
  for (let n = 0; n < 9; n++) {
    const [from, twist, up] = [n * 0.698 + 0.25, 0.85 + (n % 3) * 0.22, 1.86 + (n % 4) * 0.08]
    const way = (lift: number, over = 0) => Array.from({ length: 9 }, (_, i) => { const t = i / 8; return onHive(from + over + twist * t * t, Math.min(2.14, -0.08 + up * t), lift * (0.5 + 0.5 * Math.sin(Math.PI * Math.min(1, t * 1.1)))) })
    c.add(worm(way(0.0), [0.15, 0.27, 0.3, 0.26, 0.1], { sides: 8, steps: 14, flat: 0.62 }), SNOW)
    if (n === 1) c.add(worm(way(0.2, -0.06), [0.02, 0.13, 0.15, 0.12, 0.02], { sides: 8, steps: 14, flat: 0.7 }), SPILL)
    c.ink(way(0.17, 0.3).slice(1, 8))
  }
  // and what no pin has ever held
  for (const [a, y, out, up, thick, curl] of [[2.0, 1.1, 0.3, 0.1, 0.06, 0.5], [4.4, 0.7, 0.3, -0.12, 0.06, -0.4]]) c.add(worm([onHive(a, y, -0.04), onHive(a + curl * 0.15, y, out * 0.7).map((v, i) => (i === 1 ? v + up * 0.7 : v)) as Corner, onHive(a + curl * 0.45, y, out).map((v, i) => (i === 1 ? v + up : v)) as Corner, onHive(a + curl * 0.8, y, out * 1.25).map((v, i) => (i === 1 ? v + up * 0.72 : v)) as Corner], [thick, thick, thick * 0.8, 0.01], { sides: 6, steps: 9 }), SNOW)
  // foil over all of it, shiny side out. The spike picks up what the foil keeps out
  if (hat) foil(c)
  // goggles, for whenever one is needed on the way
  c.add(worm(Array.from({ length: 21 }, (_, i) => { const a = -1.9 + (i / 20) * 3.8; return onHive(a, 0.28 + 0.07 * (1 - Math.cos(a)), 0.25) }), [0.055, 0.055], { sides: 6, steps: 26 }), INK)
  for (const s of [-1, 1]) c.put({ x: s * 0.31, y: 0.3 + s * 0.025, z: -0.96, turn: [0.06, -s * 0.24, 0] }, () => {
    const cup = (r: number, z: number, deepness: number) => loft([[0, r, r * 0.92], [deepness, r, r * 0.92]], { soft: 2.3, sides: 18 }).map((g) => g.rotateX(-Math.PI / 2).translate(0, 0, z + deepness))
    c.add(cup(0.3, -0.1, 0.2), RUST).add(cup(0.22, -0.115, 0.05), paint('#8fe3ee')).add(slab([[-0.13, 0.12], [-0.03, 0.14], [-0.1, -0.1], [-0.17, -0.06]], -0.13, 0.02), CREAM)
    c.ink(Array.from({ length: 19 }, (_, i): Corner => [Math.sin((i / 18) * Math.PI * 2) * 0.31, Math.cos((i / 18) * Math.PI * 2) * 0.285, -0.1]))
  })
  // whatever one puts there one finds again
  c.put({ x: 0.72, y: 1.25, z: -0.2, turn: [0.15, 0, -0.85] }, () => c.add(worm([[0, -0.5, 0], [0, 0.55, 0]], [0.05, 0.05], { sides: 6, steps: 1 }), paint('#a96c42')).add(block(0.3, 0.42, 0.12, [0, 0.72, 0], { soft: 2.2, bevel: 0.05 }), paint('#a96c42')))
  c.put({ x: -0.55, y: 1.35, z: -0.25, turn: [0.1, 0, 0.75] }, () => c.add(worm([[0, -0.4, 0], [0, 0.42, 0]], [0.05, 0.05], { sides: 6, steps: 1 }), paint('#ffd84a')).add(worm([[0, 0.42, 0], [0, 0.55, 0]], [0.05, 0.008], { sides: 6, steps: 1 }), INK))
  c.put({ x: -0.62, y: 0.86, z: -0.2, turn: [0.1, 0, 1.15] }, () => c.add(worm([[0, -0.3, 0], [0, 0.34, 0]], [0.07, 0.065], { sides: 7, steps: 1 }), paint('#a9e8c8')))
}
export const TILDA: Role = {
  id: 'tilda', skull: 'sharp', mood: 'smug', belly: 0.7, stoop: 0.35,
  looks: { skin: '#d09f78', hair: '#f4f1e8', cut: 'bun', beard: 'none', hat: 'none', hatColor: '#c9542f', eyewear: 'none', top: 'hoodie', topColor: '#e8b23a', bottom: 'trousers', bottomColor: '#2f8f8c', shoes: '#c9542f', build: 'broad', tall: 5 },
  habit: { does: 'toss' },
  eyes: [{ x: -0.285, y: 0.02, r: 0.305 }, { x: 0.262, y: -0.02, r: 0.255 }], brow: { color: '#4a3b3f', thick: 0.13, w: 0.52, up: 0.02 },
  hair(c, k) {
    // swept up from all around, and gone up from there
    const low = (a: number) => { const f = Math.cos(a); return f > 0.45 ? 1.74 : f > 0 ? 1.12 + 0.62 * (f / 0.45) ** 2 : 1.12 + 0.6 * f }
    c.add(k.shell({ low, off: 0.07, sides: 30, rows: 6 }), SNOW).ink(k.edge(low, 0.085, 36))
    for (const s of [-1, 1]) for (const [a0, y0, a1] of [[0.55, 1.6, 0.8], [1.5, 1.2, 1.25], [2.3, 0.86, 2.0]]) c.ink([k.at(s * a0, y0, 0.085), k.at(s * (a0 + a1) * 0.5, (y0 + 1.72) / 2, 0.09), k.at(s * a1, 1.72, 0.09)])
    for (const [a, y] of [[2.0, 0.8], [2.5, 0.62], [3.0, 0.54], [3.5, 0.6], [4.05, 0.74]]) c.add(worm([k.at(a, y, -0.02), k.at(a + 0.05, y + 0.3, 0.12), k.at(a + 0.16, 1.4, 0.16), k.at(a + 0.3, 1.8, 0.1)], [0.06, 0.19, 0.22, 0.16], { sides: 7, steps: 8, flat: 0.7 }), SNOW).ink([k.at(a + 0.26, y + 0.12, 0.09), k.at(a + 0.32, y + 0.4, 0.13), k.at(a + 0.42, 1.5, 0.15)])
    // one curl got away in front of each ear, and it would like to be a ring
    for (const s of [-1, 1]) {
      c.add(worm([k.at(s * 1.25, 1.3, 0.05), k.at(s * 1.2, 1.02, 0.16), k.at(s * 1.3, 0.84, 0.1), k.at(s * 1.12, 0.78, 0.08)], [0.08, 0.075, 0.05, 0.01], { sides: 6, steps: 7 }), SNOW)
      const [x, , z] = k.at((s * Math.PI) / 2, 0.8)
      c.add(new T.TorusGeometry(0.115, 0.03, 6, 12).rotateY(0.4 * s).translate(x + s * 0.12, 0.62, z + 0.02), STEEL)
    }
  },
  sways: { at: [0, 1.79, 0.1], draw: crown(true) },
  body(c, over) {
    const wrap = (...rows: [number, number][]) => rows.map(([y, off]) => over(y, off))
    const front = (y: number, off = 0) => { const r = over(y, off); return r[3]! - r[2] }
    c.add(loft(wrap([2.24, 0], [2.62, 0], [3.0, 0.01]), { sides: 16 }), TEAL).add(loft(wrap([2.95, 0.01], [3.5, 0.015], [4.06, 0.01], [4.34, 0.012]), { sides: 16 }), CREAM)
    // a coat from a time when one went from door to door with blenders
    const gap = 0.3
    const skirt: Ring[] = [[1.3, 0.98, 0.8, 0.02], [1.36, 1.0, 0.82, 0.02], [1.8, 0.9, 0.73], [2.4, 0.76, 0.6], ...wrap([2.86, 0.07], [3.0, 0.045])]
    const lop = (g: T.BufferGeometry[]) => { for (const one of g) { const p = one.getAttribute('position'); for (let i = 0; i < p.count; i++) if (p.getY(i) < 1.6) p.setY(i, p.getY(i) + p.getX(i) * 0.1); one.computeVertexNormals() } return g }
    c.add(lop(loft(skirt, { ...SOFT, gap, thick: 0.06, sides: 24 })), MUSTARD).ink(hem(skirt[1], { ...SOFT, gap, sides: 24 }).map(([x, y, z]): Corner => [x, y + x * 0.1, z]))
    const top = wrap([2.98, 0.05], [3.2, 0.075], [3.5, 0.08], [3.86, 0.06], [4.06, 0.05], [4.22, 0.045])
    c.add(loft(top, { ...SOFT, gap: 0.34, thick: 0.05, sides: 20 }), MUSTARD)
    for (const y of [3.3, 3.62, 3.92]) c.add(block(0.075, 0.075, 0.05, [0.02, y, front(y, 0.02)], { soft: 2, sides: 8 }), RUST)
    // a collar with opinions
    for (const s of [-1, 1]) c.put({ x: 0, y: 4.3, z: front(4.2, 0.02) - 0.02, turn: [0.42, s * -0.4, s > 0 ? 0.16 : -0.04], size: [s, 1, 1] }, () => { const p: [number, number][] = [[0.02, 0], [0.24, 0.12], [0.6, -0.12], [0.5, -0.4], [0.2, -0.34]]; c.add(slab(p.toReversed(), -0.06, 0.06), TEAL).ink([...p, p[0]].map(([x, y]): Corner => [x, y, -0.065])) })
    // her rope goes around twice, and the rest of it hangs at the side
    const r = over(2.98, 0.1)
    for (const [y, tip] of [[2.93, 0.03], [3.05, -0.03]]) c.add(worm(Array.from({ length: 25 }, (_, i): Corner => { const a = (i / 24) * Math.PI * 2; return [Math.sin(a) * r[1], y + Math.sin(a) * tip, -Math.cos(a) * r[2] + r[3]!] }), [0.062, 0.062], { sides: 6, steps: 36 }), ROPE)
    for (let n = 0; n < 3; n++) c.add(worm(Array.from({ length: 15 }, (_, i): Corner => { const a = (i / 14) * Math.PI * 2; return [r[1] + 0.12 + n * 0.055, 2.42 - Math.cos(a) * -(0.46 + n * 0.03), Math.sin(a) * (0.24 + n * 0.03) - 0.12] }), [0.055, 0.055], { sides: 6, steps: 22 }), n === 1 ? deep(ROPE, 0.86) : ROPE)
    // two pockets that have never been empty
    for (const s of [-1, 1]) {
      const z = -0.66
      c.put({ x: s * 0.5, y: 2.1 + s * 0.04, z: z + 0.06, turn: [0.2, -s * 0.42, s * 0.05] }, () => {
        c.add(block(0.46, 0.5, 0.18, [0, 0, 0], { soft: 6, bevel: 0.04 }), deep(MUSTARD, 0.84)).add(block(0.5, 0.13, 0.2, [0, 0.24, -0.01], { soft: 6, bevel: 0.03 }), MUSTARD).ink([[-0.25, 0.18, -0.12], [0.25, 0.18, -0.12]])
        if (s < 0) {
          // a whisk is a good antenna
          c.add(worm([[0, 0.1, 0.0], [-0.04, 0.55, 0]], [0.045, 0.045], { sides: 6, steps: 1 }), RUST)
          for (const t of [0, 1.05, 2.1]) c.add(worm([[-0.04, 0.55, 0], [-0.05 + Math.cos(t) * 0.14, 0.82, Math.sin(t) * 0.14], [-0.07, 0.98, 0], [-0.05 - Math.cos(t) * 0.14, 0.82, -Math.sin(t) * 0.14], [-0.04, 0.55, 0]], [0.016, 0.016], { sides: 4, steps: 12 }), STEEL)
        } else c.add(block(0.16, 0.34, 0.06, [-0.08, 0.36, 0], { soft: 6, bevel: 0.02 }), CREAM).add(worm([[0.1, 0.2, 0], [0.13, 0.5, 0]], [0.045, 0.045], { sides: 6, steps: 1 }), SPILL)
      })
    }
  },
  // a door is hot on the first day
  hands: [(c) => {
    c.add(loft([[-0.52, 0.13, 0.15], [-0.54, 0.16, 0.18], [-0.66, 0.16, 0.18], [-0.68, 0.14, 0.16]], SOFT), CREAM).ink(hem([-0.66, 0.16, 0.18], SOFT))
    c.add(loft([[-0.66, 0.135, 0.16], [-0.86, 0.15, 0.23], [-1.08, 0.15, 0.235], [-1.26, 0.115, 0.18], [-1.33, 0.05, 0.08]], { soft: 2.4 }), RUST).add(worm([[0, -0.78, -0.14], [0.01, -0.86, -0.32], [0.01, -1.02, -0.38]], [0.1, 0.105, 0.05], { sides: 8, steps: 6 }), RUST)
    for (const s of [-1, 1]) for (const [y, z] of [[-0.86, 0.05], [-1.02, -0.08], [-1.1, 0.1]]) c.add(block(0.03, 0.07, 0.07, [s * 0.145, y, z], { soft: 2, sides: 7 }), CREAM)
  }, null],
  shin(c, k) {
    c.add(loft([[0.12, 0.13, 0.14], [0, 0.185, 0.2], [-0.3, 0.215, 0.23], [-0.44, 0.17, 0.18]], SOFT), TEAL)
    // rubber boots, a size apart
    const s = k > 0 ? 1.06 : 1
    const top: Ring = [-0.4 - (k > 0 ? 0 : 0.07), 0.215 * s, 0.235 * s]
    c.add(loft([[top[0] - 0.09, top[1], top[2]], [top[0], top[1] + 0.012, top[2] + 0.012], [top[0] + 0.02, top[1] - 0.03, top[2] - 0.03]], SOFT), CREAM).ink(hem([top[0] - 0.09, top[1], top[2]], SOFT))
    c.add(loft([[top[0] - 0.05, 0.2 * s, 0.22 * s], [-0.8, 0.175 * s, 0.195 * s], [-1.0, 0.165 * s, 0.185 * s]], SOFT), RUST)
  },
  shoe(c, k) {
    const s = k > 0 ? 1.06 : 1
    c.add(loft([[-0.86, 0.165 * s, 0.185 * s], [-0.98, 0.18 * s, 0.24 * s, -0.04], [-1.12, 0.2 * s, 0.35 * s, -0.13], [-1.24, 0.21 * s, 0.41 * s, -0.17]], SOFT), RUST)
    const sole: Ring[] = [[-1.32, 0.2 * s, 0.4 * s, -0.17], [-1.31, 0.225 * s, 0.43 * s, -0.17], [-1.23, 0.225 * s, 0.43 * s, -0.17]]
    c.add(loft(sole, { soft: 2.4 }), CREAM).ink(hem(sole[2], { soft: 2.4 }))
  },
  // the mitten makes the point, and then the finger does
  talk(t) {
    const beat = (t % 3.4) / 3.4
    const at = Math.max(0, Math.min(1, Math.sin(beat * Math.PI * 2) * 3))
    return { arms: [[0.75 + Math.sin(t * 6.1) * 0.28, 0, -0.42], [0.3 + at * 0.85, 0, 0.46 - at * 0.4]], elbows: [[1.15 + Math.sin(t * 6.1 + 0.8) * 0.35, 0, 0.35], [1.95 - at * 1.7 + Math.sin(t * 5.3) * 0.2, 0, -0.1]], head: [0.03 - at * 0.1 + Math.sin(t * 6.1) * 0.03, Math.sin(t * 1.7) * 0.12, 0.09 - at * 0.16] }
  },
}
/** The same, from the day on that she found out about the Layover: she has taken the hat off, and can hear the hum. */
export const UNCOVERED: Role = { ...TILDA, id: 'tilda-uncovered', sways: { at: [0, 1.79, 0.1], draw: crown(false) } }

const [NAVY, SKY, GOLD, WOOL, SKIN] = ['#33507f', '#8fb3d9', '#ffd84a', '#b9b2a6', '#e8b48c'].map(paint)
export const GUS: Role = {
  id: 'gus', skull: 'wedge', mood: 'annoyed', belly: 1.75, stoop: 0.7,
  looks: { skin: '#e8b48c', hair: '#b9b2a6', cut: 'short', beard: 'none', hat: 'none', hatColor: '#33507f', eyewear: 'none', top: 'shirt', topColor: '#8fb3d9', bottom: 'shorts', bottomColor: '#33507f', shoes: '#4a3528', build: 'broad', tall: 5.9 },
  habit: { does: 'sort', wears: 'mailbag', color: '#8a5a3c' },
  brow: { color: '#857d72', thick: 0.2, w: 0.5, up: 0.03 },
  hair(c, k) {
    c.add(k.shell({ low: (a) => (Math.cos(a) > 0.1 ? 1.5 : 0.48), high: () => 1.66, off: 0.05, sides: 28, rows: 3 }), WOOL)
    for (const s of [-1, 1]) {
      // whiskers that were in fashion when the route was new
      c.add(worm([k.at(s * 1.5, 1.4, 0.0), k.at(s * 1.42, 1.0, 0.06), k.at(s * 1.2, 0.62, 0.1), k.at(s * 1.0, 0.42, 0.04)], [0.09, 0.15, 0.2, 0.02], { sides: 8, steps: 9 }), WOOL)
      const z = k.front(0.2, 0.58)
      c.add(worm([[s * 0.0, 0.6, z - 0.08], [s * 0.3, 0.6, z - 0.16], [s * 0.66, 0.42 - s * 0.03, z - 0.02], [s * 0.96, 0.44, z + 0.12], [s * (1.04 + s * 0.04), 0.7, z + 0.12]], [0.11, 0.17, 0.16, 0.09, 0.012], { sides: 9, steps: 14 }), WOOL)
      c.ink([[s * 0.14, 0.62, z - 0.29], [s * 0.42, 0.53, z - 0.28], [s * 0.72, 0.4, z - 0.12]])
    }
    // the hat of an official, a size too small, with the next three letters in its band
    c.put({ x: 0.03, y: 0.04, turn: [-0.07, 0.06, -0.1] }, () => {
      c.add(loft([[1.55, 0.66, 0.65], [1.8, 0.66, 0.64]], SOFT), deep(NAVY, 0.72)).add(loft([[1.8, 0.66, 0.64], [2.04, 0.92, 0.88], [2.16, 0.93, 0.89], [2.24, 0.78, 0.75], [2.26, 0.1, 0.1]], { soft: 2.3, sides: 24 }), NAVY).ink(hem([1.8, 0.665, 0.645], SOFT), hem([2.1, 0.935, 0.895], { soft: 2.3, sides: 26 }))
      c.put({ y: 1.6, z: -0.66, turn: [-0.3, 0, 0] }, () => c.add(block(1.08, 0.065, 0.62, [0, 0, -0.06], { soft: 2.4, bevel: 0.025 }), INK))
      c.add(block(0.3, 0.2, 0.06, [0, 1.94, -0.79], { soft: 5, bevel: 0.02 }), GOLD).ink([[-0.12, 2.0, -0.83], [0, 1.93, -0.83], [0.12, 2.0, -0.83]])
      for (const [a, tilt, color] of [[1.0, 0.2, CREAM], [1.35, -0.12, SKY], [1.75, 0.16, CREAM]] as const) c.put({ x: Math.sin(a) * 0.98, y: 2.18, z: -Math.cos(a) * 0.95, turn: [0, -a, tilt] }, () => c.add(block(0.32, 0.44, 0.04, [0, 0, 0], { soft: 8, bevel: 0.01 }), color))
    })
  },
  over(c, over) {
    const front = (y: number, off = 0) => { const r = over(y, off); return r[3]! - r[2] }
    // a tie that ends where the stomach begins, and braces that do the work of a belt
    c.add(worm([[0.02, 4.2, front(4.2, 0.03)], [0.03, 3.95, front(3.95, 0.05)], [0.06, 3.5, front(3.5, 0.07)], [0.1, 3.28, front(3.28, 0.08)]], [0.05, 0.06, 0.1, 0.05], { sides: 7, flat: 0.4 }), paint('#c9542f'))
    for (const s of [-1, 1]) for (const [y, x] of [[3.72, 0.3]] as const) c.add(block(0.26, 0.26, 0.05, [s * x, y, front(y, 0.045) + 0.05], { soft: 6, bevel: 0.02 }), deep(SKY, 0.84))
    c.add(block(0.2, 0.11, 0.05, [-0.3, 3.86, front(3.86, 0.05) + 0.03], { soft: 6, bevel: 0.02 }), GOLD)
  },
  shin(c, k) {
    c.add(loft([[0.1, 0.1, 0.11], [0, 0.115, 0.125], [-0.35, 0.12, 0.145, 0.02], [-1.0, 0.085, 0.09]], SOFT), SKIN)
    const y = k > 0 ? -0.24 : -0.52
    c.add(loft([[y, 0.13, 0.15, 0.01], [y - 0.1, 0.135, 0.155, 0.01], [-0.8, 0.105, 0.115], [-1.16, 0.115, 0.14]], SOFT), CREAM).add(loft([[y - 0.14, 0.145, 0.165, 0.01], [y - 0.21, 0.142, 0.16, 0.01]], SOFT), paint('#c9542f'))
  },
  shoe(c) {
    // resoled eleven times
    c.add(loft([[-1.32, 0.19, 0.42, -0.17], [-1.2, 0.2, 0.43, -0.17]], { soft: 2.5 }), INK).add(loft([[-1.2, 0.19, 0.42, -0.17], [-1.08, 0.19, 0.38, -0.15], [-0.96, 0.15, 0.2, -0.02], [-0.92, 0.13, 0.15, 0]], { soft: 2.5 }), paint('#6b4630')).ink(hem([-1.2, 0.195, 0.425, -0.17], { soft: 2.5 }))
  },
  // he has said all of it before, to other people
  talk: (t) => ({ arms: [[0.42, 0, 0.05], [0.5 + Math.sin(t * 4.6) * 0.2, 0, 0.3]], elbows: [[1.35, 0, 0.4], [1.5 + Math.sin(t * 4.6 + 0.7) * 0.4, 0, -0.1]], head: [-0.06 + Math.sin(t * 4.6) * 0.03, Math.sin(t * 3.1) * 0.16, -0.05] }),
}
