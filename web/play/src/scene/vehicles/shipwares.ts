/** What Warranty Void sells, on a ship: paint, what comes out behind, lights below, a bell, and somebody small on the dashboard. */
import * as T from 'three'
import type { Bought } from '@/rules/things/boutiques'
import { buildPerson, type Person } from '@/scene/people/person'
import { still } from '@/scene/earth/land'
import { me } from '@/state/me'
import { play } from '@/engine/sound/noises'
import { type Corner, PALETTE, type Solid } from '@/engine/paint/solid'
import { bell, c, glow, IDLE, lump, scrapped } from '@/scene/things/wares'

/** Where on the list of slots a ship is concerned. The horn is only heard. */
export const FITS = { paint: 1, exhaust: 1, extra: 1 } as Record<string, number>
type Hull = {
  root: T.Group; body: T.Group; wings: T.Group[]; tail: T.Group; main: T.Color; dull: T.Color
  group: (draw: (s: Solid) => void) => T.Group; on: (a: number, r: number, up?: number) => Corner
  patch: (s: Solid, a0: number, a1: number, r0: number, r1: number, color: T.Color, rivets?: boolean, up?: number) => void; legs: number
}
export type Dress = { ids: readonly Bought[]; /** Whether nothing burns behind it any more. */ cold: boolean; owns: (o: T.Object3D) => boolean; tick: (seconds: number, now: { power: number; legs: boolean; on: boolean }) => void; dispose: () => void }
const TAU = Math.PI * 2

export function dressShip(ids: readonly Bought[], h: Hull): Dress {
  const all = new T.Group()
  h.root.add(all)
  const ends: (() => void)[] = []
  const ticks: Dress['tick'][] = []
  const has = (id: Bought) => ids.includes(id)
  /** What was in the color of the hull gets another one, until it is taken off again. */
  const repaint = (to: T.Color) => {
    for (const g of new Set(h.wings)) {
      const at = (g.children[0] as T.Mesh).geometry.getAttribute('color')
      const was = (at.array as Float32Array).slice()
      const like = (i: number, of: T.Color) => Math.abs(at.getX(i) - of.r) + Math.abs(at.getY(i) - of.g) + Math.abs(at.getZ(i) - of.b) < 0.004
      for (let i = 0; i < at.count; i++) { const k = like(i, h.main) ? 1 : like(i, h.dull) ? 0.66 : 0; if (k) at.setXYZ(i, to.r * k, to.g * k, to.b * k) }
      at.needsUpdate = true
      ends.push(() => { (at.array as Float32Array).set(was); at.needsUpdate = true })
    }
  }
  if (has('checkers')) {
    repaint(c('#fbf3df'))
    // around where sheets are riveted on already
    const N = 28
    all.add(h.group((s) => { for (let i = 0; i < N; i++) for (let j = 0; j < 3; j++) if ((i + j) % 2) h.patch(s, (i / N) * TAU, ((i + 1) / N) * TAU, 4.6 + j * 1.05, 4.6 + (j + 1) * 1.05, c('#33304a'), false, 0.018) }))
  }
  if (has('night')) {
    repaint(c('#232252'))
    const star = (s: Solid, a: number, r: number, size: number, color: T.Color) => {
      const p = new T.Vector3(...h.on(a, r, 0.13))
      const [u, v] = [new T.Vector3(...h.on(a + 0.02, r, 0.13)).sub(p).normalize(), new T.Vector3(...h.on(a, r + 0.1, 0.13)).sub(p).normalize()]
      const tip = (n: number, k: number): Corner => { const w = (n / 8) * TAU; return p.clone().addScaledVector(u, Math.cos(w) * k).addScaledVector(v, Math.sin(w) * k).toArray() }
      for (let n = 0; n < 8; n++) s.triangles([p.toArray(), tip(n, n % 2 ? size * 0.34 : size), tip(n + 1, n % 2 ? size : size * 0.34)], color)
    }
    all.add(h.group((s) => { for (let i = 0; i < 46; i++) { const f = (n: number) => { const v = Math.sin(i * 127.1 + n * 311.7) * 43758.5453; return v - Math.floor(v) }; star(s, f(1) * TAU, 4.8 + f(2) * 2.7, 0.09 + f(3) ** 3 * 0.3, c(i % 7 ? '#fff6cf' : '#9fd8ff')) } }))
    // the edge of a galaxy, in three bands that get narrower
    all.add(h.group((s) => { for (const [w, color, up] of [[0.55, '#343378', 0.014], [0.32, '#4d47a0', 0.02], [0.12, '#7f74d0', 0.026]] as const) h.patch(s, 2.02 - w / 2, 2.02 + w / 2, 4.55, 7.75, c(color), false, up) }))
  }
  // ---------- what comes out behind ----------
  const cold = has('bubbles') || has('confetti') || has('lava')
  if (cold) {
    const kind = has('bubbles') ? 'bubbles' : has('confetti') ? 'confetti' : 'lava'
    const N = kind === 'confetti' ? 70 : 34
    const paints = kind === 'bubbles' ? [glow('#c9f6ff', 0.34), glow('#ffd9f0', 0.34), glow('#e4ffd9', 0.34)] : (kind === 'confetti' ? ['#ff5fa8', '#ffd45c', '#4f9bff', '#6fd08c', '#ff8a3d'] : ['#ff6a2a', '#ffb53a', '#3b2430']).map((x) => glow(x))
    const shape = kind === 'bubbles' ? new T.SphereGeometry(1, 14, 10) : kind === 'confetti' ? new T.PlaneGeometry(0.3, 0.46) : new T.SphereGeometry(1, 9, 7).scale(1, 1.25, 1)
    const spark = kind === 'bubbles' ? new T.CircleGeometry(0.2, 10).translate(-0.42, 0.42, 0.86) : null
    const white = glow('#ffffff')
    const bits = Array.from({ length: N }, (_, i) => { const o = new T.Mesh(shape, paints[i % paints.length]); if (spark) o.add(new T.Mesh(spark, white)); o.visible = false; all.add(o); return { o, k: 1, a: i * 2.4, far: 1, side: 0.4 + ((i * 0.618) % 1), pace: 0.8 + ((i * 0.381) % 1) * 0.5 } })
    ends.push(() => [shape, spark, white, ...paints].forEach((d) => d?.dispose()))
    let [next, time, n] = [0, 0, 0]
    ticks.push((s, { power }) => {
      time += s
      next += s * (power > 0.04 ? N * (0.28 + Math.min(1.2, power) * 0.42) : kind === 'lava' ? 1.2 : 0)
      while (next > 1) { next--; const b = bits[n++ % N]; if (b.k >= 1) { b.k = 0; b.far = kind === 'lava' ? 2 + power * 4 : 7 + power * 13 } }
      for (const b of bits) {
        if (b.k >= 1) { b.o.visible = false; continue }
        b.k += s * b.pace * (kind === 'bubbles' ? 0.62 : kind === 'lava' ? 0.72 : 0.85)
        const out = 1 - (1 - b.k) ** 2
        const wide = (kind === 'confetti' ? 4 : kind === 'bubbles' ? 2.3 : 0.7) * out * b.side
        b.o.visible = b.k < 1
        b.o.position.set(Math.cos(b.a) * wide, 0.3 + Math.sin(b.a) * wide + (kind === 'bubbles' ? b.k * 1.6 : kind === 'lava' ? -b.k * b.k * 13 : -b.k * b.k * 3.5), 11.4 + out * b.far)
        if (kind === 'confetti') { b.o.rotation.set(time * 5 + b.a, time * 7 * b.side, b.a); b.o.scale.setScalar(Math.min(1, (1 - b.k) * 4)) }
        else if (kind === 'bubbles') { const r = (0.25 + b.side * 0.5) * Math.min(1, b.k * 5) * (b.k > 0.94 ? 1.25 : 1); b.o.scale.set(r * (1 + Math.sin(time * 5 + b.a) * 0.06), r * (1 - Math.sin(time * 5 + b.a) * 0.06), r) }
        else { const r = 0.24 + b.side * 0.34; const long = 1 + b.k * 1.4; b.o.scale.set(r / Math.sqrt(long), r * long, r / Math.sqrt(long)).multiplyScalar(Math.min(1, b.k * 7, (1 - b.k) * 6)) }
      }
    })
  }
  // ---------- and the rest ----------
  if (has('underglow')) {
    const [tube, dim] = [glow('#d07bff'), c('#6a4a80')]
    const ring = new T.Mesh(new T.TorusGeometry(5.2, 0.16, 6, 56).rotateX(Math.PI / 2).scale(0.74, 1, 1.04).translate(0, -1.72, 0), tube)
    const pools = [[7.6, 0.16], [5.6, 0.2], [3.4, 0.24]].map(([r, o], i) => { const m = new T.Mesh(new T.CircleGeometry(r, 44).rotateX(-Math.PI / 2).scale(0.74, 1, 1.04).translate(0, -h.legs + 0.07 + i * 0.03, 0), glow('#c06bff', o)); m.renderOrder = 1 + i; return m })
    all.add(ring, ...pools)
    let k = 0
    ticks.push((s, { on, legs }) => {
      k += ((on ? 1 : 0) - k) * (1 - Math.exp(-5 * s))
      tube.color.copy(dim).lerp(c('#d07bff'), k)
      // only while there is ground right under it
      for (const p of pools) { p.visible = legs && k > 0.05; p.scale.setScalar(0.6 + 0.4 * k) }
    })
  }
  if (has('bell')) {
    const b = bell()
    b.root.scale.setScalar(1.15)
    b.root.rotation.y = Math.PI
    b.root.position.set(0, 3.55, 9.75)
    all.add(b.root)
    let was: boolean | null = null
    ticks.push((s, { legs, on }) => { if (was !== null && was !== legs && on) { b.ring(); play('bell') } was = legs; b.tick(s, IDLE) })
    ends.push(b.dispose)
  }
  if (has('bobble')) {
    const small: Person = buildPerson(PALETTE.light.paper, me()?.looks ?? undefined)
    small.root.traverse((o) => { if (o instanceof T.Mesh || o instanceof T.LineSegments) for (const m of [o.material].flat() as T.Material[]) still(m) })
    const stand = new T.Group().add(small.root)
    // it looks at whoever flies, who sits on the left
    stand.position.set(-0.1, 1.5, -3.05)
    stand.rotation.y = Math.PI - 0.4
    stand.scale.setScalar(0.19)
    // on a small box, or one would only ever see the top of its head
    all.add(stand, lump((k) => k.add(new T.CylinderGeometry(0.2, 0.26, 0.5, 14).translate(-0.1, 1.25, -3.05), c('#e0a93a')).add(new T.CylinderGeometry(0.27, 0.3, 0.12, 14).translate(-0.1, 1.02, -3.05), c('#6e4b39'))))
    const neck = small.head.parent!
    let [time, much] = [0, 0.3]
    ticks.push((s, { power }) => {
      time += s
      small.stride(s, 0, true)
      much += (0.1 + Math.min(1, power) * 0.16 - much) * (1 - Math.exp(-2 * s))
      neck.scale.setScalar(1.35)
      neck.rotation.set(Math.sin(time * 9) * much, Math.sin(time * 2.3) * 0.1, Math.sin(time * 6.1) * much * 0.4)
    })
    ends.push(() => small.dispose())
  }
  const mine = new Set<T.Object3D>()
  all.traverse((o) => mine.add(o))
  return { ids, cold, owns: (o) => mine.has(o), tick: (s, now) => ticks.forEach((t) => t(s, now)), dispose() { scrapped(all); ends.forEach((e) => e()) } }
}
