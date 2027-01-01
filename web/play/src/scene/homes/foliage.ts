/** What grows: in round heaps, dark and cool at the foot and lit from above, the way one would paint it. */
import * as T from 'three'
import { type Corner, mix, type Solid } from '@/engine/paint/solid'
import type { Aside } from './aside'

const [SHADE, SHINE] = [new T.Color('#1d4a4c'), new T.Color('#ffeeb0')]
const BARK = new T.Color('#8a6248')
/** Something steady between 0 and 1 for a spot. */
const chance = (a: number, b: number) => Math.abs((Math.sin(a * 12.9898 + b * 78.233) * 43758.5453) % 1)

/** A shape with its shade painted on: low and turned away is dark, high and turned up is light. from, to: where the whole plant starts and ends. */
function painted(s: Solid, g: T.BufferGeometry, color: T.Color, from: number, to: number, by?: Aside) {
  const p = (g.index ? g.toNonIndexed() : g).getAttribute('position')
  const [a, b, c, n] = [new T.Vector3(), new T.Vector3(), new T.Vector3(), new T.Vector3()]
  for (let i = 0; i < p.count; i += 3) {
    a.fromBufferAttribute(p, i)
    b.fromBufferAttribute(p, i + 1)
    c.fromBufferAttribute(p, i + 2)
    n.crossVectors(b.clone().sub(a), c.clone().sub(a)).normalize()
    // three paints and no more: in the shade, as it is, and lit, one to a face
    const high = Math.max(0, Math.min(1, ((a.y + b.y + c.y) / 3 - from) / (to - from)))
    const k = high * 0.5 + (n.y * 0.5 + 0.5) * 0.5 + (chance(a.x + b.z, c.y) - 0.5) * 0.08
    const paint = k < 0.4 ? mix(color, SHADE, 0.36) : k < 0.68 ? color : mix(color, SHINE, 0.24)
    const corners = [paint, paint, paint]
    s.painted([a, b, c].map((v): Corner => (by ? by([v.x, v.y, v.z]) : [v.x, v.y, v.z])), corners)
  }
}
/**
 * Leaves in one round heap. The light goes over it as if the whole plant was one soft shape, which leaves a few large patches of it
 * instead of a hundred facets: a crown as someone with a broad brush has it.
 */
export function leaves(s: Solid, g: T.BufferGeometry, own: [number, number, number], heart: [number, number, number], color: T.Color, from: number, to: number, by?: Aside) {
  const p = (g.index ? g.toNonIndexed() : g).getAttribute('position')
  const [v, n, m] = [new T.Vector3(), new T.Vector3(), new T.Vector3()]
  const [low, top] = [mix(color, SHADE, 0.34), mix(color, SHINE, 0.2)]
  for (let i = 0; i < p.count; i += 3) {
    const [corners, paints, normals]: [Corner[], T.Color[], number[]] = [[], [], []]
    for (let j = 0; j < 3; j++) {
      v.fromBufferAttribute(p, i + j)
      n.set(v.x - own[0], v.y - own[1], v.z - own[2]).normalize().multiplyScalar(0.8)
      n.add(m.set(v.x - heart[0], v.y - heart[1], v.z - heart[2]).normalize().multiplyScalar(0.55)).normalize()
      const k = Math.max(0, Math.min(1, (v.y - from) / (to - from)))
      corners.push(by ? by([v.x, v.y, v.z]) : [v.x, v.y, v.z])
      paints.push(k < 0.55 ? mix(low, color, k / 0.55) : mix(color, top, (k - 0.55) / 0.45))
      normals.push(n.x, n.y, n.z)
    }
    s.painted(corners, paints, normals)
  }
}
/** A clump of leaves that is never quite round. */
export function clump(radius: number, x: number, y: number, z: number, squash: number, detail: number) {
  const g = new T.IcosahedronGeometry(1, detail)
  const p = g.getAttribute('position')
  for (let i = 0; i < p.count; i++) {
    const [u, v, w] = [p.getX(i), p.getY(i), p.getZ(i)]
    const lump = 1 + 0.12 * Math.sin(u * 5.1 + x * 3.3) * Math.cos(w * 4.7 + z * 2.9) + 0.1 * Math.sin(v * 6.3 + x + z)
    p.setXYZ(i, x + u * radius * lump, y + v * radius * squash * lump, z + w * radius * lump)
  }
  return g
}

/** A leafy tree. wide: half its width; high: all of it. by: what pushes its leaves aside, if it stands close to something. */
export function tree(s: Solid, x: number, z: number, crown: number, high: number, color: T.Color, detail = 1, by?: Aside) {
  const wide = Math.max(crown, high * 0.16)
  const r = chance(x, z)
  const spin = r * Math.PI * 2
  const bare = Math.min(8, high * 0.34)
  const lean = [Math.cos(spin) * wide * 0.1, Math.sin(spin) * wide * 0.1]
  const thick = 0.3 + wide * 0.055
  const trunk = new T.CylinderGeometry(thick * 0.55, thick * 1.25, bare + wide * 0.5, 6)
  const t = trunk.getAttribute('position')
  for (let i = 0; i < t.count; i++) if (t.getY(i) > 0) t.setXYZ(i, t.getX(i) + lean[0], t.getY(i), t.getZ(i) + lean[1])
  painted(s, trunk.translate(x, (bare + wide * 0.5) / 2 - 0.4, z), BARK, 0, high)
  const tall = high - bare
  const squash = Math.max(0.7, Math.min(1.25, tall / (wide * 2)))
  // a heart, a wreath of puffs around it and some on top: what one sees of them is a scalloped edge
  const [cx, cz] = [x + lean[0] * 1.3, z + lean[1] * 1.3]
  const half = (high - bare) / 2
  const heart: [number, number, number] = [cx, bare + half, cz]
  const puff = (r_: number, u: number, y: number, w: number, k = squash) => leaves(s, clump(r_, u, y, w, k, detail), [u, y, w], heart, color, bare - 1, high, by)
  // from far away a crown is one heap, as wide as its puffs reach
  s.far(() => leaves(s, clump(wide * 0.98, cx, bare + half, cz, half / wide, 1), [cx, bare + half, cz], heart, color, bare - 1, high, by))
  s.near(() => {
    puff(wide * 0.8, cx, bare + half, cz, half / wide)
    const rings = Math.max(2, Math.round((half * 2) / (wide * 0.95)))
    for (let j = 0; j < rings; j++) {
      const up = (j + 0.5) / rings
      const out = wide * 0.62 * Math.sqrt(Math.max(0.12, 1 - (up * 1.75 - 0.72) ** 2))
      const n = detail ? (j < rings - 1 ? 4 : 3) : 3
      for (let k = 0; k < n; k++) {
        const a = spin + j * 0.8 + (k * Math.PI * 2) / n
        const big = wide * (0.42 + 0.12 * chance(x + k * 3, z + j))
        puff(big, cx + Math.cos(a) * out, bare + big * 0.6 + (half * 2 - big * 1.7) * up, cz + Math.sin(a) * out, Math.min(1.1, squash))
      }
    }
    const top = wide * 0.42
    puff(top, cx, high - top * 0.95, cz, 1)
  })
}

/** A spruce: skirts of branches, one over the other. */
export function spruce(s: Solid, x: number, z: number, wide: number, high: number, color: T.Color, by?: Aside) {
  const tiers = Math.max(3, Math.min(5, Math.round(high / 3)))
  painted(s, new T.CylinderGeometry(0.12 * wide, 0.18 * wide, high * 0.2, 5).translate(x, high * 0.08, z), BARK, 0, high)
  for (let i = 0; i < tiers; i++) {
    const k = i / tiers
    const [r, tall] = [wide * (1 - k * 0.78), (high / tiers) * 1.65]
    const from = high * 0.1 + (high * 0.9 - tall) * (tiers === 1 ? 0 : i / (tiers - 1))
    const n = 9
    const g = new T.ConeGeometry(r, tall, n, 1, true)
    const p = g.getAttribute('position')
    for (let j = 0; j < p.count; j++) if (p.getY(j) < 0) {
      const tip = Math.round((Math.atan2(p.getZ(j), p.getX(j)) / Math.PI / 2) * n + n) % n
      const long = 0.86 + 0.26 * chance(tip + i * 7, x + z)
      p.setXYZ(j, p.getX(j) * long, p.getY(j) - (long - 0.9) * tall * 0.4, p.getZ(j) * long)
    }
    painted(s, g.rotateY(i * 1.1 + chance(x, z) * 6).translate(x, from + tall / 2, z), color, 0, high, by)
  }
}

/** A bush: a heap of clumps that sit on the ground, one over the other until it is as high as it should be. */
export function bush(s: Solid, x: number, z: number, wide: number, high: number, color: T.Color, detail = 1, by?: Aside) {
  const spin = chance(x, z) * Math.PI * 2
  s.far(() => leaves(s, clump(wide * 0.95, x, high * 0.48, z, (high * 0.54) / (wide * 0.95), 0), [x, high * 0.48, z], [x, high * 0.4, z], color, -0.6, high, by))
  s.near(() => {
    const tiers = Math.max(1, Math.round((high - wide * 0.9) / (wide * 0.95)))
    const step = (high - wide * 0.95) / tiers
    for (let t = 0; t < tiers; t++) {
      const n = wide > 1 ? 4 : 3
      const slim = 1 - (t / (tiers + 1)) * 0.35
      for (let k = 0; k < n; k++) {
        const a = spin + t * 0.9 + (k * Math.PI * 2) / n
        const big = wide * slim * (0.56 + 0.16 * chance(x + k + t * 5, z - k))
        const squash = (step / big) * 0.75
        const [u, y, w] = [x + Math.cos(a) * wide * slim * 0.42, step * (t + 0.5), z + Math.sin(a) * wide * slim * 0.42]
        leaves(s, clump(big, u, y, w, Math.max(0.6, Math.min(1.3, squash)), detail), [u, y, w], [x, high * 0.4, z], color, -0.6, high, by)
      }
    }
    const top = wide * 0.62
    leaves(s, clump(top, x, high - top * 0.95, z, 0.95, detail), [x, high - top * 0.95, z], [x, high * 0.4, z], color, -0.6, high, by)
  })
}
