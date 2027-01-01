/**
 * What stands around Umbra: black crags that the fire has cooled into, pools that throw some of it up, and Outer Umbra, where everybody lives who came
 * after the gate was shut. The ground itself is made in scene/space/surface.ts. Behind all of it the edge of the spot stands up like mountains.
 */
import * as T from 'three'
import type { Point } from '@/rules/home/plan'
import { rect } from '@/rules/home/house'
import { made } from '@/engine/paint/finishes'
import type { Solid } from '@/engine/paint/solid'
import { still } from '@/scene/earth/land'
import { bar, ring, riverAt, SHADE, thing } from '@/scene/space/surface'
import { note } from '@/state/game'
import { lava } from './moat'
import { board, lit, pick, type Stage } from './towns'
import { wrecks } from './wrecks'

const paint = (c: string) => new T.Color(c)
const [ROCK, DARK, WORN, FIRE, GOLD, BEAM, INK, CREAM, RUST] = ['#5a3f48', '#3a2630', '#8a5d50', '#ff7a1f', '#ffd62e', '#5e3727', '#2a1420', '#fff3d6', '#b8401f'].map(paint)
type House = (q: Solid, w: number, d: number, high: number, look: number) => void

export function outskirts(s: Stage, house: House) {
  const polar = (a: number, r: number): Point => [Math.sin(a) * r, SHADE.z + Math.cos(a) * r]
  /** Whether nothing else is there: the town, the road and where one lands, a river, a farm. */
  const free = (x: number, z: number, wide: number) => {
    const [off, a] = [Math.hypot(x, z - SHADE.z), Math.atan2(x, z - SHADE.z)]
    if ((Math.abs(x) < 128 + wide && z < 175 + wide && z > -300 - wide) || (z > SHADE.z && Math.abs(x) < 74 + wide)) return false
    if (Math.abs(a - riverAt(Math.round(((a - 0.29) / (Math.PI * 2)) * SHADE.rivers), off)) * off < 40 + wide) return false
    return SHADE.farms.every(([b, r]) => { const [u, v] = polar(b, r); return Math.hypot(x - u - 40, z - v) > 150 + wide })
  }

  // crags: columns with six sides, the way that rock comes out when it cools slowly. High in the middle, and broken off toward the edge
  const [side, top, worn] = [made('plaster', ROCK, { wear: 2 }), made('plaster', WORN, { wear: 2 }), made('plaster', DARK, { wear: 2 })]
  const spots: { x: number; z: number; r: number; high: number }[] = []
  for (let i = 0; i < 900 && spots.length < 64; i++) {
    const [near, a] = [spots.length < 26, s.roll() * Math.PI * 2]
    const [x, z] = polar(a, near ? 215 + s.roll() * 260 : 420 + s.roll() ** 1.3 * 1700)
    const r = (near ? 13 : 22) + s.roll() * (near ? 17 : 38)
    if (free(x, z, r) && spots.every((o) => Math.hypot(o.x - x, o.z - z) > o.r + r + 14)) spots.push({ x, z, r, high: r * (1.3 + s.roll() * 1.5) })
  }
  const cracks: [number, number, number, number][] = []
  for (let part = 0; part < 4; part++) s.root.add(thing((q) => {
    for (const { x, z, r, high } of spots.filter((_, i) => i % 4 === part)) {
      const w = r / 3.4
      const lean = s.roll() * 6.28
      for (let u = -4; u <= 4; u++) for (let v = -4; v <= 4; v++) {
        const [px, pz] = [(u + v / 2) * w * 1.76, v * w * 1.52]
        const off = Math.hypot(px, pz) / r
        if (off > 1 || (off > 0.7 && s.roll() < 0.3)) continue
        const y = s.high(x + px, z + pz)
        // one side of it has come down in steps
        const up = high * (1 - off ** 1.7 * 0.75) * (0.86 + s.roll() * 0.24) * (1 - 0.42 * Math.max(0, (Math.cos(lean) * px + Math.sin(lean) * pz) / r))
        q.prism(ring(6, w, 0).map(([b, c]): Point => [x + px + b, z + pz + c]), y - 6, y + Math.max(2, up), off > 0.62 ? worn : side, top)
        if (off > 0.55 && s.roll() < 0.2) cracks.push([x + px, y, z + pz, w])
      }
    }
  }))
  for (const { x, z, r, high } of spots) s.wall(x, z, r * 1.75, r * 1.75, high * 0.6)
  // it still glows where the columns meet the ground
  s.root.add(lit((q) => { for (const [x, y, z, w] of cracks) q.prism(ring(6, w * 1.12, 0).map(([b, c]): Point => [x + b, z + c]), y - 5, y + 0.5 + s.roll(), FIRE) }))

  // pools, and what they throw up when nobody looks, and when somebody does
  const melt = lava(s)
  const jets: { o: T.Group; wait: number; size: number }[] = []
  for (let i = 0, n = 0; i < 300 && n < 11; i++) {
    const [x, z] = polar(s.roll() * 6.283, n < 6 ? 210 + s.roll() * 190 : 420 + s.roll() * 900)
    const r = 11 + s.roll() * 13
    if (!free(x, z, r) || spots.some((o) => Math.hypot(o.x - x, o.z - z) < o.r + r + 6)) continue
    n++
    const y = Math.min(...ring(8, r).map(([a, b]) => s.high(x + a, z + b)))
    s.root.add(thing((q) => { for (const [k, [a, b]] of ring(15, r + 2).entries()) { const l = 3 + s.roll() * 3.4; q.prism(ring(5, l, s.roll()).map(([u, v]): Point => [x + a + u, z + b + v]), y - 5, y + 2.4 + ((k * 7) % 5) * 0.9, k % 3 ? worn : side, top) } }))
    const pool = new T.Mesh(new T.CircleGeometry(r + 1, 20).rotateX(-Math.PI / 2), melt)
    pool.position.set(x, y + 1.7, z)
    s.root.add(pool)
    s.wall(x, z, r * 2, r * 2, 6)
    const o = lit((q) => { for (let k = 0; k < 5; k++) { const [a, h] = [k * 1.257, 9 + (k % 3) * 6]; q.add(new T.ConeGeometry(1.5 + (k % 2), h, 7).translate(0, h / 2, 0).rotateZ(0.16 + (k % 3) * 0.07).rotateY(a), k % 2 ? GOLD : FIRE, 40) } })
    o.position.set(x, y + 1, z)
    o.visible = false
    s.root.add(o)
    jets.push({ o, wait: 1 + s.roll() * 9, size: r / 11 })
  }
  s.turns.push((dt) => {
    for (const j of jets) {
      j.wait -= dt
      const u = -j.wait / 1.7
      j.o.visible = u > 0
      if (u <= 0) continue
      if (u >= 1) { j.wait = 4 + Math.random() * 9; j.o.visible = false; continue }
      const up = Math.sin(Math.PI * u ** 0.7)
      j.o.scale.set(j.size * (0.5 + 0.5 * up), j.size * 2.2 * Math.max(0.02, up), j.size * (0.5 + 0.5 * up))
      j.o.rotation.y += dt * 2
    }
  })

  // the crust: cracks that run through it, with the fire looking up, and slabs that have come loose
  const open = (x: number, z: number) => !((Math.abs(x) < 112 && z < -38 && z > -300) || (z > -60 && Math.abs(x) < 17) || Math.hypot(x - 90, z - 60) < 62)
  const lines: [number, number][][] = []
  for (let i = 0; i < 74; i++) {
    let [x, z] = polar(s.roll() * 6.283, 90 + s.roll() ** 1.4 * 620)
    let a = s.roll() * 6.283
    const line: [number, number][] = []
    for (let k = 0, n = 6 + s.roll() * 12; k < n && open(x, z); k++) { line.push([x, z]); a += (s.roll() - 0.5) * 1.5; const l = 4 + s.roll() * 7; x += Math.cos(a) * l; z += Math.sin(a) * l }
    if (line.length > 4) lines.push(line)
  }
  const along = (q: Solid, wide: number, up: number, c: T.Color) => {
    for (const line of lines) {
      const at = line.map(([x, z], i) => { const [[a, b], [d, e]] = [line[Math.max(0, i - 1)], line[Math.min(line.length - 1, i + 1)]]; const l = Math.hypot(d - a, e - b) || 1; const w = wide * Math.sin(((i + 0.02) / (line.length - 0.96)) * Math.PI) * (0.7 + ((i * 5) % 4) * 0.2); return [-1, 1].map((k): [number, number, number] => { const [u, v] = [x - (k * w * (e - b)) / l, z + (k * w * (d - a)) / l]; return [u, s.high(u, v) + up, v] }) })
      for (let i = 1; i < at.length; i++) { const [[a, b], [c1, d]] = [at[i - 1], at[i]]; q.triangles([a, b, d, a, d, c1], c) }
      if (wide > 2) for (const k of [0, 1]) q.line(...at.map((o) => o[k]))
    }
  }
  s.root.add(thing((q) => {
    along(q, 2.7, 0.16, DARK)
    for (let i = 0, n = 0; i < 400 && n < 90; i++) {
      const [x, z] = polar(s.roll() * 6.283, 80 + s.roll() * 520)
      if (!open(x, z) || !open(x + 8, z) || !open(x - 8, z)) continue
      n++
      const [r, h] = [2 + s.roll() * 5, 0.3 + s.roll() * 0.9]
      const y = s.high(x, z)
      q.prism(ring(5 + (i % 3), r, s.roll()).map(([a, b]): Point => [x + a * 1.3, z + b]), y - 2, y + h, side, worn)
    }
  }))
  s.root.add(lit((q) => along(q, 1.1, 0.3, FIRE)))

  // Outer Umbra. They came for the opening, and it was over
  const [MID, HUTS]: [Point, [number, number, number, number, number][]] = [[90, 62], [[62, 6, 15, 13, 15], [96, 0, 14, 13, 17], [122, 34, 15, 13, 14.6], [120, 78, 14, 12, 16], [92, 112, 16, 13, 15], [58, 100, 13, 12, 14.6]]]
  HUTS.forEach(([x, z, w, d, high], i) => {
    const turn = Math.atan2(MID[0] - x, MID[1] - z)
    s.put(thing((q) => { house(q, w, d, high, i * 3 + 1); q.prism(rect(w / 2 - 3.4, -d / 2 + 1, 2.2, 2.2), high, high + w * 0.72 + 3 - (i % 2), DARK, INK) }), x, z, turn, 11)
    s.wall(x, z, w, d, 9, turn)
  })
  s.put(thing((q) => {
    // a fire in the middle, with a pot over it, and logs to sit on. It is two thousand degrees out, and it is cozy
    for (const [a, b] of ring(9, 3)) q.add(new T.IcosahedronGeometry(0.9, 0).translate(a, 0.4, b), ROCK, 30)
    for (const k of [-1, 1]) bar(q, [k * 3, 0, 0], [k * 0.2, 6.4, 0], 0.36, BEAM)
    q.add(new T.CylinderGeometry(1.3, 1, 1.5, 12).translate(0, 3.4, 0), INK, 40); q.line([0, 4.2, 0], [0, 6.2, 0])
    for (const a of [0.5, 2.4, 4.1]) q.add(new T.CylinderGeometry(0.8, 0.8, 6, 9).rotateX(Math.PI / 2).translate(8, 0.8, 0).rotateY(a), BEAM, 40)
  }), MID[0], MID[1], 0, 3.4)
  const fire = s.put(lit((q) => { q.add(new T.ConeGeometry(1.4, 3.4, 7).translate(0, 1.5, 0), FIRE, 40); q.add(new T.ConeGeometry(0.8, 2.1, 7).translate(0.1, 1.1, 0.9), GOLD, 40) }), MID[0], MID[1])
  s.turns.push((_, t) => fire.scale.set(1 + 0.1 * Math.sin(t * 9), 1 + 0.2 * Math.sin(t * 7), 1))
  // the washing, which has been dry for a while
  const wash = s.put(thing((q) => {
    q.line(...Array.from({ length: 13 }, (_, i): [number, number, number] => [-13 + i * 2.17, 10 - 1.6 * Math.sin((i / 12) * Math.PI), 0]))
    for (let i = 0; i < 6; i++) { const [x, w, l] = [-10 + i * 4, 1.2 + (i % 2) * 0.5, 2.6 + (i % 3)]; const y = 10 - 1.6 * Math.sin(((x + 13) / 26) * Math.PI); q.prism(rect(x - w, -0.06, w * 2, 0.12), y - l, y, [CREAM, RUST, paint('#6b3a5c')][i % 3]) }
  }), 108, 17, -0.75)
  s.turns.push((_, t) => (wash.rotation.x = Math.sin(t * 1.1) * 0.05))
  s.put(thing((q) => { for (const k of [-5, 5]) bar(q, [k, -1, 0], [k, 9, 0], 0.7, BEAM); q.prism(rect(-6.5, -0.5, 13, 1), 9, 9.7, BEAM) }), 47, 52, Math.PI / 2)
  s.put(board('OUTER UMBRA', 2.1, '#2a1420', '#f3dcb2'), 46.6, 52, -Math.PI / 2, 0, 7.6)
  s.put(board('WE ARE ON THE LIST', 0.9, '#f3dcb2', '#2a1420', true), 46.5, 52, -Math.PI / 2, 0, 5.6)
  s.someone('Late Perkin', 'hood', '#c98b6a', '#7d6a3a', MID[0] - 8, MID[1] + 3, 7, ['We came for the opening. The gate shut right in front of us. Any day now', 'Number two on the list. Number one is Aunt Tarry, and she won’t say what it is a list of'], -1)
  s.someone('Aunt Tarry', 'hood', '#e8b088', '#6b3a5c', MID[0] + 7, MID[1] - 5, 5, ['It is quieter out here. And the light is better, which is what everybody runs from', 'You can walk in? Just like that? …Nobody ever tried the gate'], 1)
  s.act(MID[0], MID[1], 8, 'E: look into the pot', () => note(pick(['Soup. It has been boiling since the Middle Ages, and is nearly done', 'You get a spoon of it. It tastes of iron, in a good way', 'Stones, for soup. “They have to go in first,” says Aunt Tarry']), 'space'))

  wrecks(s)

  // the edge of the spot, all around: two rows of it, one behind the other, and soot that hangs over them
  const far = (r: number, base: number, high: number, color: string, seed: number, order: number) => {
    const n = 220
    const [p, index]: [number[], number[]] = [[], []]
    for (let i = 0; i <= n; i++) {
      const a = (i / n) * Math.PI * 2
      const u = Math.abs(Math.sin(a * 7 + seed)) * 0.5 + Math.abs(Math.sin(a * 17 + seed * 3)) * 0.3 + Math.abs(Math.sin(a * 41 + seed * 7)) * 0.2
      p.push(Math.sin(a) * r, -1200, Math.cos(a) * r, Math.sin(a) * r, base + high * u, Math.cos(a) * r)
      if (i < n) index.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2)
    }
    const g = new T.BufferGeometry()
    g.setAttribute('position', new T.Float32BufferAttribute(p, 3))
    g.setIndex(index)
    const o = new T.Mesh(g, still(new T.MeshBasicMaterial({ color, side: T.DoubleSide, fog: false, depthWrite: false })))
    o.renderOrder = order
    s.sky.push(o)
  }
  far(7300, 260, 900, '#c93f16', 1.3, -48.6)
  far(6900, 90, 620, '#8f2c1c', 4.1, -48.5)
  const soot = new T.Group()
  const smoke = [['#c8431a', 1.25], ['#a53319', 1]].map(([c]) => still(new T.MeshBasicMaterial({ color: c as string, side: T.DoubleSide, fog: false, depthWrite: false })))
  for (let i = 0; i < 15; i++) {
    const [a, y, w] = [(i / 15) * 6.283 + (i % 4) * 0.13, 1500 + ((i * 7) % 5) * 520, 700 + ((i * 5) % 4) * 330]
    // long and flat, with a few humps on top, no two as wide
    const shape = new T.Shape()
    shape.moveTo(-w, 0)
    const ends = [[0, 0.16, 0.42, 0.62, 1], [0, 0.3, 0.52, 0.86, 1], [0, 0.12, 0.5, 0.74, 1]][i % 3].map((u) => -w + u * w * 2)
    for (let k = 0; k < 4; k++) { const [x0, x1] = [ends[k], ends[k + 1]]; const h = (x1 - x0) * (0.3 + ((k * 3 + i) % 3) * 0.05); shape.bezierCurveTo(x0 - (k ? w * 0.03 : 0), h, x1 + (k < 3 ? w * 0.03 : 0), h, x1, k === 3 ? 0 : w * 0.05) }
    shape.quadraticCurveTo(0, -w * 0.09, -w, 0)
    const o = new T.Mesh(new T.ShapeGeometry(shape, 8), smoke[i % 2])
    o.position.set(Math.sin(a) * 7200, y, Math.cos(a) * 7200)
    o.rotation.y = a + Math.PI
    o.renderOrder = -48.8
    soot.add(o)
  }
  s.sky.push(soot)
  s.turns.push((dt) => (soot.rotation.y += dt * 0.0016))
}
