/**
 * What grows on TRAPPIST-1e. Its sun is small and red and never sets, so the leaves are dark to get something out of it, and all of them look the
 * same way. Between the woods: ponds that have never been anything but lukewarm, and arches that the wind has been at.
 */
import type { Corner } from '@/engine/paint/solid'
import { horizon, shapes, strewn } from '@/scene/kit/afar'
import { can, orb } from '@/scene/kit/exoparts'
import { type Draw, paint, Pile, poly, vivid } from '@/scene/kit/kit'
import { bar, ring } from '@/scene/space/surface'
import type { Stage } from './towns'

const [BARK, ROCK, WATER, FOAM] = ['#5b4552', '#a97f74', '#5fa3a6', '#cfe6d2'].map(paint)
const DARKS = ['#4a3a68', '#7a3f5c', '#35606a', '#9a5148'].map(paint)
/** Where the sun is, for whatever turns to it. */
const SUNNY = 0.9

/** A fan as wide as a house, held up to the light. */
const fan = (i: number): Draw => (q) => {
  bar(q, [0, -2, 0], [0, 15, -1], 1.5, BARK)
  for (let k = -3; k <= 3; k++) {
    const [a, b] = [k * 0.36 - 0.17, k * 0.36 + 0.17]
    const p = (t: number, r: number, z: number): Corner => [Math.sin(t) * r, 14 + Math.cos(t) * r, z]
    poly(q, [p((a + b) / 2, 1, 0), p(a, 13, 1.4), p((a + b) / 2, 17 - Math.abs(k), 2.6), p(b, 13, 1.4)], k % 2 ? DARKS[i] : DARKS[i].clone().lerp(FOAM, 0.16))
  }
}
/** Plates on a stalk, one over the other, and each gets what the one above leaves. */
const plates = (i: number): Draw => (q) => { bar(q, [0, -2, 0], [1, 24, 0], 1.2, BARK); for (const [y, r, x] of [[9, 7.5, 1], [16, 6, -1], [23, 4.4, 1]]) { can(q, x, y, 0, r, 1.4, DARKS[i], 11, r * 0.72); can(q, x, y - 0.5, 0, r * 0.7, 0.5, FOAM, 11, r) } }
const bulbs = (i: number): Draw => (q) => { for (const [x, z, h, r] of [[0, 0, 6, 2.6], [3.4, 1, 4, 1.9], [-2.6, 2.4, 3, 1.6], [0.6, -3, 3.6, 1.7]]) { bar(q, [x * 0.4, -1, z * 0.4], [x, h, z], 0.5, BARK); orb(q, x, h + r * 0.6, z, r, DARKS[i].clone().lerp(FOAM, 0.3), 8) } }
const arch: Draw = (q) => {
  const [n, m] = [12, 6]
  const at = (i: number, k: number): Corner => { const [a, t] = [(i / n) * Math.PI, (k / m) * Math.PI * 2]; const r = 34 + Math.cos(t) * (11 - 5 * Math.sin(a)) * (1 + 0.16 * Math.sin(i * 2.3)); return [-Math.cos(a) * r * 1.2, Math.sin(a) * r * 1.35 - 6, Math.sin(t) * (12 - 5 * Math.sin(a))] }
  for (let i = 0; i < n; i++) for (let k = 0; k < m; k++) { q.triangles([at(i, k), at(i, k + 1), at(i + 1, k + 1), at(i, k), at(i + 1, k + 1), at(i + 1, k)], (i + k) % 3 ? ROCK : ROCK.clone().multiplyScalar(0.88)); if (k % 2) q.line(at(i, k), at(i + 1, k)) }
}

export function* twilight(s: Stage) {
  const all = horizon(s.high)
  const clear = (x: number, z: number, more = 0) => Math.hypot(x, z + 50) > 105 + more
  const ponds = strewn({ seed: 61, many: 15, from: 300, to: 2400, apart: 330, thin: 1.1, free: (x, z) => clear(x, z, 120) })
  const wide = (o: { luck: number }) => 60 + o.luck * 130
  const flat = new Pile()
  for (const o of ponds) flat.put((q) => {
    const r = wide(o)
    const shore = ring(30, r).map(([a, b], i): [number, number] => { const k = 1 + 0.13 * Math.sin(i * 0.63 + o.i) + 0.05 * Math.sin(i * 1.9); return [a * k, b * k] })
    const low = Math.min(...shore.map(([a, b]) => s.high(o.x + a, o.z + b)))
    const at = (k: number, i: number): Corner => { const [a, b] = shore[i % 30]; const [x, z] = [o.x + a * k, o.z + b * k]; return [x, Math.max(low, s.high(x, z)) + 1 + o.far / 320, z] }
    for (const [a, b, c] of [[1.04, 0.97, FOAM], [0.97, 0.6, WATER], [0.6, 0.57, FOAM], [0.57, 0.001, WATER]] as const) for (let i = 0; i < 30; i++) q.triangles([at(a, i), at(b, i), at(b, i + 1), at(a, i), at(b, i + 1), at(a, i + 1)], c)
    q.line(...Array.from({ length: 31 }, (_, i) => at(1.04, i)))
  })
  flat.build(s.root, { shadow: false, strength: 0.6, far: [600, 2600], dress: vivid(0.2) })
  yield
  const dry = (x: number, z: number) => !ponds.some((o) => Math.hypot(o.x - x, o.z - z) < wide(o) * 1.25 + 12)
  const [stone] = shapes(arch)
  for (const o of strewn({ seed: 62, many: 9, from: 340, to: 2600, apart: 420, free: (x, z) => clear(x, z, 160) && dry(x, z) })) all.put(stone, o.x, o.z, o.turn, 0.8 + o.luck * 1.6, -4)
  const plants = shapes(fan(0), fan(1), fan(2), fan(3), plates(0), plates(2), plates(1))
  const free = (x: number, z: number) => clear(x, z) && dry(x, z)
  for (const g of strewn({ seed: 63, many: 120, from: 150, to: 2700, apart: 105, thin: 1.2, free }))
    for (const o of strewn({ seed: 100 + g.i, many: 6 + Math.floor(g.luck * 9), from: 0, to: 46 + g.luck * 40, middle: [g.x, g.z], apart: 19, thin: 0.7, free })) all.put(plants[(g.i + (o.i % 4 ? 0 : 4)) % 7], o.x, o.z, SUNNY + (o.luck - 0.5) * 0.5, 0.8 + o.luck * 0.9)
  yield
  const small = shapes(bulbs(0), bulbs(1), bulbs(2), bulbs(3))
  for (const o of strewn({ seed: 64, many: 260, from: 110, to: 1500, apart: 30, thin: 1.3, free })) all.put(small[o.i % 4], o.x, o.z, o.turn, 0.6 + o.luck * 1.1)
  all.build(s.root, { dress: vivid(0.16) })
}
