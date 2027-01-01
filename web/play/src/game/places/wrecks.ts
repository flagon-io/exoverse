/** Whoever did not fly lower: ships that came down around Umbra, in more pieces than they were made of. */
import * as T from 'three'
import type { Point } from '@/rules/home/plan'
import { dice } from '@/rules/base/rough'
import { made } from '@/engine/paint/finishes'
import type { Solid } from '@/engine/paint/solid'
import { still } from '@/scene/earth/land'
import { bar, ring, thing } from '@/scene/space/surface'
import { lit, type Stage } from './towns'

const paint = (c: string) => new T.Color(c)
const [INK, SOOT, STEEL, INSIDE, BEAM, RUST, EMBER, WIRE] = ['#2a1420', '#38262f', '#8d8791', '#4a3440', '#5e3727', '#b8401f', '#ff7a1f', '#ffd23f'].map(paint)
type V = [number, number, number]
type Kind = 'halves' | 'dive' | 'ribs'

/** Some of a hull, as it would be cut from a cake: from there, and how much of all the way around. It has an inside. */
function shell(q: Solid, m: T.Matrix4, r: number, from: number, wide: number, color: T.Color, lid = true) {
  const n = Math.max(3, Math.round((wide / 6.283) * 26))
  // a plate each, some of them gone and some of them burnt, so that one looks into it
  for (const [prof, part] of [[[[0.34, 0.27], [0.7, 0.2], [1, 0]], 0], [[[1, 0], [0.72, -0.17], [0.3, -0.25]], 1]] as const) {
    if (part === 0 && !lid) continue
    const pts = prof.map(([a, b]) => new T.Vector2(a * r, b * r))
    const back = prof.map(([a, b]) => new T.Vector2(a * r * 0.965, b * r * 0.9)).reverse()
    q.add(new T.LatheGeometry([...pts, ...back, pts[0]].reverse(), n, from, wide).applyMatrix4(m), color, 40)
  }
  const m_ = (a: number): V => new T.Vector3(Math.sin(a) * r * 1.005, 0, Math.cos(a) * r * 1.005).applyMatrix4(m).toArray() as V
  for (let i = 0; i < n; i++) bar(q, m_(from + (i / n) * wide), m_(from + ((i + 1) / n) * wide), r * 0.05, INK)
}
/** What holds it together, once it doesn't: ribs, a ring, and wires that hang out. */
function bones(q: Solid, m: T.Matrix4, r: number, from: number, wide: number, roll: () => number) {
  const at = (a: number, l: number, y: number): V => new T.Vector3(Math.sin(a) * l * r, y * r, Math.cos(a) * l * r).applyMatrix4(m).toArray() as V
  const n = Math.max(2, Math.round(wide / 0.42))
  for (let i = 0; i <= n; i++) {
    const a = from + (i / n) * wide
    const short = roll() < 0.35 ? 0.72 : 1
    bar(q, at(a, 0.24, 0.2), at(a, 0.68, 0.16), 0.5, STEEL); bar(q, at(a, 0.68, 0.16), at(a, 0.98 * short, 0.01), 0.42, STEEL)
    bar(q, at(a, 0.26, -0.18), at(a, 0.7, -0.13), 0.42, STEEL); if (short === 1) bar(q, at(a, 0.7, -0.13), at(a, 0.98, -0.01), 0.42, STEEL)
    if (i < n) for (const [l, y] of [[0.68, 0.16], [0.26, 0.2]]) bar(q, at(a, l, y), at(a + wide / n, l, y), 0.34, STEEL)
  }
  for (let i = 0; i < 5; i++) { const a = from + roll() * wide; const [p, d] = [at(a, 0.5 + roll() * 0.3, 0.1), at(a + 0.1, 0.8, -0.1)]; const pts = Array.from({ length: 7 }, (_, k): V => [p[0] + (d[0] - p[0]) * (k / 6), p[1] + (d[1] - p[1]) * (k / 6) - Math.sin((k / 6) * Math.PI) * 1.5, p[2] + (d[2] - p[2]) * (k / 6)]); for (let k = 1; k < 7; k++) bar(q, pts[k - 1], pts[k], 0.14, i % 2 ? WIRE : RUST) }
}
/** A bent bit of sheet, lying as it fell. */
function scrapOf(q: Solid, x: number, z: number, y: number, size: number, color: T.Color, roll: () => number) {
  const m = new T.Matrix4().makeRotationFromEuler(new T.Euler((roll() - 0.5) * 0.9, roll() * 6.28, (roll() - 0.5) * 0.9)).setPosition(x, y + size * 0.16, z)
  // torn along its edge, and folded once
  const n = 7
  const out = Array.from({ length: n }, (_, i): [number, number] => { const a = (i / n) * 6.283; const l = size * (0.32 + roll() * 0.34); return [Math.cos(a) * l * 1.35, Math.sin(a) * l * 0.8] })
  const fold = size * (0.12 + roll() * 0.3)
  const at = ([a, b]: [number, number], up: number): V => new T.Vector3(a, up + Math.max(0, a) * (fold / size) * 1.6, b).applyMatrix4(m).toArray() as V
  for (let i = 1; i < n - 1; i++) { q.triangles([at(out[0], 0.09), at(out[i + 1], 0.09), at(out[i], 0.09)], color); q.triangles([at(out[0], -0.09), at(out[i], -0.09), at(out[i + 1], -0.09)], color) }
  q.line(...[...out, out[0]].map((o) => at(o, 0)))
}
/** The bolt that did it. */
function bolt(q: Solid, m: T.Matrix4, long = 26) {
  const at = (x: number, y: number, z: number): V => new T.Vector3(x, y, z).applyMatrix4(m).toArray() as V
  bar(q, at(0, -3, 0), at(0, long, 0), 1, BEAM)
  for (let i = 0; i < 3; i++) { const a = i * 2.09; const [u, v] = [Math.cos(a) * 2.6, Math.sin(a) * 2.6]; for (const s of [0, 1]) q.triangles(s ? [at(0, long - 5, 0), at(u, long - 1, v), at(0, long, 0)] : [at(0, long, 0), at(u, long - 1, v), at(0, long - 5, 0)], RUST) }
}

export function wrecks(s: Stage) {
  const smokes: { o: T.Mesh; x: number; y: number; z: number; from: number; wide: number }[] = []
  const puff = new T.IcosahedronGeometry(1, 1)
  const grays = ['#4a2a2e', '#5c3432'].map((c) => still(new T.MeshBasicMaterial({ color: c })))
  const all: [x: number, z: number, turn: number, tint: string, kind: Kind, r: number][] = [[-76, 116, 0.6, '#7fa89a', 'halves', 17], [104, 214, -0.9, '#c9b8b0', 'dive', 19], [-132, 330, 2, '#a98bff', 'ribs', 18], [84, 520, 0.2, '#8fa86a', 'halves', 20], [-86, 760, 2.7, '#d98a3c', 'dive', 17]]
  for (const [n, [x, z, turn, tint, kind, r]] of all.entries()) {
    const roll = dice(710 + n)
    const [hull, burnt] = [made('plates', tint, { wear: 3 }), made('plates', '#4b343f', { wear: 3 })]
    const pose = (px: number, py: number, pz: number, rx: number, ry: number, rz: number) => new T.Matrix4().makeRotationFromEuler(new T.Euler(rx, ry, rz, 'YXZ')).setPosition(px, py, pz)
    s.put(thing((q) => {
      // the furrow it made, from behind, with the earth thrown up on both sides
      const long = r * 3.4
      for (let i = 0; i < 9; i++) for (const k of [-1, 1]) { const u = i / 8; const l = 2.4 + roll() * 3.2; q.prism(ring(6, l, roll()).map(([a, b]): Point => [k * (r * (0.35 + 0.5 * (1 - u)) + roll() * 2) + a, -r * 0.7 - u * long + b]), -3, 0.6 + (1 - u) * 2.6 + roll(), SOOT, made('plaster', '#6d3a34', { wear: 2 })) }
      q.flat([[-r * 0.8, -r * 0.4], [r * 0.8, -r * 0.4], [r * 0.3, -r * 0.7 - long], [-r * 0.3, -r * 0.7 - long]], () => 0.14, SOOT)
      // scorched all around, in rays
      q.flat(ring(22, 1).map(([a, b], i): Point => { const l = r * (1.15 + (i % 2 ? 0.5 : 0) + ((i * 5) % 4) * 0.09); return [a * l, b * l] }), () => 0.1, SOOT)
      if (kind === 'halves') {
        // it broke across the middle, and the two of them went on by themselves
        const [a, b] = [pose(-r * 0.36, r * 0.13, -r * 0.2, 0.1, 0.3, 0.46), pose(r * 0.66, r * 0.3, r * 0.42, -0.5, -0.8, -0.75)]
        shell(q, a, r, Math.PI * 1.06, Math.PI * 0.82, hull); bones(q, a, r, Math.PI * 1.0, Math.PI * 1.02, roll)
        shell(q, b, r, 0.2, Math.PI * 0.55, hull); shell(q, b, r, 0.2 + Math.PI * 0.55, 0.6, burnt, false); bones(q, b, r, 0.05, Math.PI * 0.95, roll)
        // the chair is still between them, and quite all right
        q.prism(ring(8, 1.5).map(([u, v]): Point => [u + r * 0.12, v + r * 0.3]), 0, 1.7, INSIDE, RUST); q.prism([[r * 0.12 - 1.5, r * 0.3 - 1.7], [r * 0.12 + 1.5, r * 0.3 - 1.7], [r * 0.12 + 1.5, r * 0.3 - 1.2], [r * 0.12 - 1.5, r * 0.3 - 1.2]], 1.7, 5, RUST, RUST)
        bolt(q, pose(-r * 0.5, r * 0.3, -r * 0.1, 0.5, 0.4, 0.35))
      } else if (kind === 'dive') {
        // nose first, up to its middle in the ground, with a bite out of the top
        const a = pose(0, r * 0.36, 0, 1.12, 0, 0.22)
        shell(q, a, r, 0.55, Math.PI * 0.62, hull); shell(q, a, r, 0.55 + Math.PI * 0.62, 0.5, burnt, false); shell(q, a, r, 3.6, 2.1, hull); shell(q, a, r, 5.7, 0.45, burnt)
        bones(q, a, r, 0, Math.PI * 1.98, roll)
        for (const [i, [u, v]] of ring(11, r * 0.72).entries()) q.prism(ring(5, 2.6 + (i % 3), i).map(([c, d]): Point => [u + c, v * 0.45 + r * 0.42 + d]), -3, 1.4 + ((i * 5) % 4) * 0.9, made('plaster', '#6d3a34', { wear: 2 }), SOOT)
        bolt(q, pose(-r * 0.2, r * 0.66, r * 0.2, 0.75, 0.2, 0.2), 30); bolt(q, pose(r * 0.44, r * 0.4, r * 0.24, 0.9, -0.3, -0.3), 22)
      } else {
        // it burned out: what is left is a cage, with two plates that nobody wanted
        const a = pose(0, r * 0.17, 0, 0.14, 0.4, -0.3)
        bones(q, a, r, 0, Math.PI * 1.96, roll)
        shell(q, a, r, 1.1, 0.7, burnt); shell(q, a, r, 3.9, 0.42, hull, false); shell(q, a, r, 5, 0.3, burnt)
        bolt(q, pose(r * 0.1, r * 0.2, 0, 0.3, 0, -0.5))
      }
      // the dome came off and rolled, and has a tooth missing. The engine went further
      const dome = pose(r * 1.25, r * 0.16, -r * 0.55, 0.6, roll() * 6, 1.1)
      for (const [f, w] of [[0, 1.5], [1.9, 1], [3.3, 2.1]]) q.add(new T.SphereGeometry(r * 0.36, Math.round(w * 5), 6, f, w, 0, 1.35).applyMatrix4(dome), SOOT, 50)
      q.add(new T.TorusGeometry(r * 0.35, 0.5, 6, 20).rotateX(Math.PI / 2).applyMatrix4(dome), STEEL, 40)
      const engine = pose(-r * 1.2, r * 0.12, r * 0.75, 1.35, 0.7, 0)
      q.add(new T.CylinderGeometry(r * 0.14, r * 0.2, r * 0.36, 12, 1, true).applyMatrix4(engine), burnt, 40); q.add(new T.CylinderGeometry(r * 0.1, r * 0.1, r * 0.5, 10).applyMatrix4(engine), INSIDE, 40); q.add(new T.TorusGeometry(r * 0.2, 0.4, 6, 14).rotateX(Math.PI / 2).translate(0, -r * 0.18, 0).applyMatrix4(engine), INK, 40)
      // a leg that held, and is all by itself now
      bar(q, [r * 0.9, 0, r * 1.05], [r * 0.98, r * 0.42, r * 1.2], 0.7, STEEL); bar(q, [r * 0.98, r * 0.42, r * 1.2], [r * 0.8, r * 0.52, r * 1.36], 0.5, STEEL); q.add(new T.CylinderGeometry(1.7, 2, 0.6, 12).translate(r * 0.9, 0.3, r * 1.05), INK, 40)
      for (let i = 0; i < 34; i++) { const [a, l] = [roll() * 6.283, r * (0.8 + roll() ** 1.5 * 1.7)]; scrapOf(q, Math.sin(a) * l, Math.cos(a) * l, 0, 1.4 + roll() ** 2 * 5, i % 3 ? hull : i % 2 ? burnt : STEEL, roll) }
    }), x, z, turn, r * 0.9)
    // it isn't quite out yet
    s.put(lit((q) => { for (let i = 0; i < 9; i++) { const [a, l] = [roll() * 6.283, r * (0.15 + roll() * 0.6)]; q.add(new T.IcosahedronGeometry(0.4 + roll() * 0.7, 0).translate(Math.sin(a) * l, 0.4, Math.cos(a) * l), i % 3 ? EMBER : WIRE, 40) } }), x, z, turn)
    if (n < 3) for (let i = 0; i < 16; i++) { const o = new T.Mesh(puff, grays[i % 2]); s.root.add(o); smokes.push({ o, x: x + (roll() - 0.5) * 4, y: s.high(x, z) + r * 0.3, z: z + (roll() - 0.5) * 4, from: (i + roll() * 0.5) / 16, wide: 2.6 + roll() * 2.4 }) }
  }
  s.turns.push((_, t) => { for (const { o, x, y, z, from, wide } of smokes) { const u = (t * 0.075 + from) % 1; const w = wide * Math.sin(Math.PI * Math.min(1, u * 1.04)) ** 0.7 * (0.5 + u * 1.5); o.scale.set(w, w * 0.85, w); o.position.set(x + u * u * 24, y + u * 58, z + Math.sin(u * 5 + from * 9) * 3); o.rotation.y = from * 9 + u } })
}
