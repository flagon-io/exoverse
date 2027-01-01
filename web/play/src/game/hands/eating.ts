/**
 * How each thing to eat is held and gets less. What one takes in one's hands has bites taken out of it, what lies in pieces goes piece by
 * piece, and what is in a bowl sinks. Used by whoever draws it (articles.ts), serves it (serving.ts) and holds it (holding.ts).
 */
import * as T from 'three'
import type { ArticleId } from '@/rules/things/stock'

type P = [number, number, number]
/** What is on the end of the other hand: pinch is a piece between two fingers. */
export type Tool = 'fork' | 'spoon' | 'sticks' | 'pinch'
export type Eaten = {
  /** hand: taken off its plate, which stays. tub: held as a cup, and tipped. tray: the plate in the left hand, and something in the right one. */
  way: 'hand' | 'tub' | 'tray'
  /** In how many bites it is gone. */
  bites: number
  /** hand and tub: how thick it is where it is held, and how high that is. tray: how far out its edge is, and how high. */
  r: number; grip: number
  /** hand: how it is turned and moved, so that a fist around the origin has it. */
  turn?: P; at?: P
  /** hand: it takes both of them. */
  both?: true
  /** What it is in is full up to there, and it goes down to it. */
  level?: number
  /** Where the bites come from, as it lies in its own feet, and how large they are. Without it, it goes by pieces or it sinks. */
  bite?: { from: P; to: P; r: number }
  tool?: Tool; /** What is on the end of it: a color, and how large. */ morsel?: [color: string, w: number, h: number, d: number]
  /** It has a point, and has to stand in something. */
  rack?: true
}
const Q = Math.PI / 2
export const EATEN: Partial<Record<ArticleId, Eaten>> = {
  burger: { way: 'hand', bites: 4, r: 0.28, grip: 0.25, both: true, bite: { from: [0, 0.32, -0.36], to: [0, 0.2, 0.06], r: 0.24 } },
  tower: { way: 'hand', bites: 4, r: 0.28, grip: 0.34, both: true, bite: { from: [0, 0.98, -0.2], to: [0, 0.42, 0.02], r: 0.36 } },
  slice: { way: 'hand', bites: 4, r: 0.07, grip: 0, turn: [Q * 0.8, Math.PI, 0], at: [0, 0.2, 0], bite: { from: [0, 0, 0.42], to: [0, 0, -0.16], r: 0.26 } },
  burrito: { way: 'hand', bites: 4, r: 0.15, grip: 0, turn: [0, 0, Q], at: [0.14, 0.04, 0], bite: { from: [0.46, 0.14, 0], to: [0, 0.14, 0], r: 0.2 } },
  kebab: { way: 'hand', bites: 4, r: 0.15, grip: 0.3, rack: true, bite: { from: [0, 0.86, -0.08], to: [0, 0.48, 0], r: 0.24 } },
  sandwich: { way: 'hand', bites: 4, r: 0.2, grip: 0.12, both: true, bite: { from: [-0.1, 0.42, -0.12], to: [0.1, 0.2, 0], r: 0.25 } },
  donut: { way: 'hand', bites: 3, r: 0.09, grip: 0, turn: [Q, 0, 0], at: [-0.15, 0, -0.1], bite: { from: [-0.26, 0.1, -0.2], to: [0, 0.1, -0.02], r: 0.2 } },
  croissant: { way: 'hand', bites: 3, r: 0.1, grip: 0, turn: [0, 0, -Q], at: [-0.1, -0.06, 0.08], bite: { from: [-0.34, 0.1, 0.06], to: [-0.04, 0.1, 0], r: 0.17 } },
  roll: { way: 'hand', bites: 3, r: 0.1, grip: 0, turn: [Q, 0, 0], at: [-0.14, 0, -0.1], bite: { from: [-0.25, 0.1, -0.2], to: [0, 0.1, -0.02], r: 0.2 } },
  tart: { way: 'hand', bites: 2, r: 0.19, grip: 0.13, bite: { from: [0, 0.3, -0.24], to: [0, 0.24, -0.06], r: 0.18 } },
  scoop: { way: 'hand', bites: 4, r: 0.1, grip: 0.3, rack: true, bite: { from: [0, 0.78, -0.12], to: [0, 0.5, -0.02], r: 0.16 } },
  scoops: { way: 'hand', bites: 4, r: 0.1, grip: 0.3, rack: true, bite: { from: [0, 1.2, -0.1], to: [0, 0.62, -0.02], r: 0.24 } },
  fries: { way: 'tub', bites: 4, r: 0.17, grip: 0.18, level: 0.34 },
  popcorn: { way: 'tub', bites: 4, r: 0.22, grip: 0.28, level: 0.5 },
  wingsy: { way: 'tub', bites: 3, r: 0.25, grip: 0.2 },
  pizza: { way: 'tray', bites: 4, r: 0.72, grip: 0.03, tool: 'pinch', morsel: ['#ffcf4d', 0.24, 0.3, 0.05] },
  tacos: { way: 'tray', bites: 3, r: 0.6, grip: 0.06, tool: 'pinch', morsel: ['#f0bc55', 0.1, 0.24, 0.34] },
  noodles: { way: 'tray', bites: 4, r: 0.44, grip: 0.28, level: 0.33, tool: 'sticks', morsel: ['#f4d68a', 0.13, 0.2, 0.13] },
  dumplings: { way: 'tray', bites: 3, r: 0.45, grip: 0.12, tool: 'sticks', morsel: ['#fbeed6', 0.2, 0.15, 0.2] },
  sushi: { way: 'tray', bites: 4, r: 0.47, grip: 0.05, tool: 'sticks', morsel: ['#ff8a5a', 0.17, 0.12, 0.17] },
  curry: { way: 'tray', bites: 4, r: 0.44, grip: 0.28, level: 0.33, tool: 'spoon', morsel: ['#e08a24', 0.15, 0.08, 0.13] },
  pasta: { way: 'tray', bites: 4, r: 0.44, grip: 0.28, level: 0.33, tool: 'fork', morsel: ['#f4c95a', 0.17, 0.15, 0.17] },
  steak: { way: 'tray', bites: 4, r: 0.58, grip: 0.07, tool: 'fork', morsel: ['#8a4a30', 0.14, 0.1, 0.13], bite: { from: [0.42, 0.12, -0.16], to: [-0.12, 0.12, 0], r: 0.2 } },
  battered: { way: 'tray', bites: 4, r: 0.42, grip: 0.11, tool: 'fork', morsel: ['#e8a740', 0.15, 0.11, 0.13], bite: { from: [0.46, 0.18, -0.06], to: [-0.1, 0.18, 0], r: 0.24 } },
  omelet: { way: 'tray', bites: 4, r: 0.56, grip: 0.07, tool: 'fork', morsel: ['#ffd04a', 0.15, 0.09, 0.13], bite: { from: [-0.44, 0.16, 0.06], to: [0, 0.16, 0], r: 0.22 } },
  special: { way: 'tray', bites: 4, r: 0.58, grip: 0.07, tool: 'fork', morsel: ['#a5603a', 0.14, 0.1, 0.13], bite: { from: [0.46, 0.16, -0.1], to: [-0.14, 0.16, 0.02], r: 0.25 } },
  soup: { way: 'tray', bites: 4, r: 0.44, grip: 0.28, level: 0.33, tool: 'spoon', morsel: ['#e8743a', 0.16, 0.05, 0.13] },
}

/** Takes bites out of something, or pieces off it. marks: how many triangles were there before each piece. Gives back what sets how much of it there is, from 1 to 0. */
export function eatenOff(o: T.Object3D, is: Eaten, marks: number[]): (k: number) => void {
  let mesh: T.Mesh | null = null
  o.traverse((m) => { if (m instanceof T.Mesh) mesh ??= m })
  if (!mesh) return () => {}
  const g = (mesh as T.Mesh).geometry
  const [p, n] = [g.getAttribute('position') as T.BufferAttribute, g.getAttribute('normal') as T.BufferAttribute]
  let shown = is.bites
  let whole: { p: Float32Array; n: Float32Array } | null = null
  const [a, b, d, at, v, w] = Array.from({ length: 6 }, () => new T.Vector3())
  return (k) => {
    k = Math.max(0, Math.min(1, k))
    o.visible = k > 0.01
    if (is.level) {
      o.scale.setScalar(Math.max(0.01, 0.35 + 0.65 * k))
      o.position.y = is.level * (1 - o.scale.x)
      return
    }
    const left = Math.ceil(k * is.bites - 1e-6)
    if (left === shown || (!is.bite && !marks.length)) return
    shown = left
    if (marks.length) return void g.setDrawRange(0, left === is.bites ? Infinity : marks[Math.round((left / is.bites) * marks.length)] * 3)
    whole ??= { p: (p.array as Float32Array).slice(), n: (n.array as Float32Array).slice() }
    p.array.set(whole.p)
    n.array.set(whole.n)
    const { from, to, r } = is.bite!
    a.set(...from)
    d.set(...to).sub(a)
    w.copy(d).normalize()
    // every bite is a bowl: whatever is in it, or before it, goes to the far side of it
    for (let i = 0; i < is.bites - left; i++) {
      at.copy(a).addScaledVector(d, is.bites > 2 ? i / (is.bites - 2) : 1)
      // a little to one side, and then to the other
      if (Math.abs(w.x) < 0.7) at.x += (i % 2 ? 1 : -1) * r * 0.2
      for (let j = 0; j < p.count; j++) {
        v.fromBufferAttribute(p, j).sub(at)
        const along = v.dot(w)
        const off = v.lengthSq() - along * along
        if (off >= r * r) continue
        const deep = Math.sqrt(r * r - off)
        if (along < deep) v.addScaledVector(w, deep - along).add(at), p.setXYZ(j, v.x, v.y, v.z)
      }
    }
    // what has moved is flat, face by face
    if (left < is.bites) for (let j = 0; j < p.count; j += 3) {
      let moved = false
      for (let i = j * 3; i < j * 3 + 9 && !moved; i++) moved = p.array[i] !== whole.p[i]
      if (!moved) continue
      a.fromBufferAttribute(p, j)
      b.fromBufferAttribute(p, j + 1).sub(a)
      v.fromBufferAttribute(p, j + 2).sub(a)
      if (b.cross(v).lengthSq() < 1e-14) continue
      b.normalize()
      for (let i = 0; i < 3; i++) n.setXYZ(j + i, b.x, b.y, b.z)
    }
    p.needsUpdate = n.needsUpdate = true
  }
}
