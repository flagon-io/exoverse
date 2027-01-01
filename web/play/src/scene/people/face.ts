/** Eyes, brows and mouths that can move, for whoever has any, and however many. All of them on one lump are one mesh, and a face that changes only moves its corners. */
import * as T from 'three'
import { lidOf, type Shown } from '@/rules/people/faces'
import type { Corner } from '@/engine/paint/solid'

type Placed = { /** What it is turned and moved by. */ on?: T.Matrix4 | null }
export type Eye = Placed & {
  /** The middle of its front, or of the ball if it has one, and its whole size. */
  at: Corner; w: number; h: number; soft?: number
  /** How far it is round to the front. An eye of 0 is flat. */
  ball?: number
  /** How much further back than its middle the head is there: an eye goes around with it, and does not stand off at the temple. */
  wrap?: (x: number, y: number) => number
  /** How much its lid hides anyway, and how far it hangs to one side. */
  lid?: number; tilt?: number; skin: T.Color; rim: number
  /** What is painted on its upper lid, and how long its lashes are, to how wide it is. */
  shadow?: T.Color; lashes?: number
  pupil: [w: number, h: number]; aside?: [number, number]; shine?: T.Color
}
export type Brow = Placed & { at: Corner; w: number; tilt?: number; thick: number; color: T.Color; /** How high its eye is, and how far up the brow may go before there is a hat. */ eye: number; most?: number; on3?: (x: number, y: number) => number }
export type Mouth = Placed & { at: Corner; w: number; bend?: number; crooked?: number; thick: number; open: number; tongue: T.Color; /** What is painted on its lips. */ paint?: T.Color; teeth?: T.Color; on3?: (x: number, y: number) => number }
export type Parts = { eyes: Eye[]; brows: Brow[]; mouths: Mouth[]; ink: T.Color }

const [ACROSS, ROUND, RINGS, LIPS] = [10, 20, 3, 14]
/** Where on the lid each lash is, from the middle to the outer corner, how much it leans out, and how long it is. */
const LASH = [[0.34, 0.5, 0.7], [0.66, 0.85, 0.9], [0.92, 1.2, 1]] as const
const clamp = (v: number, low = 0, high = 1) => Math.max(low, Math.min(high, v))
/** Which side of a face something is on: 0 is left, and 1 is right. */
const side = (x: number, i: number) => (Math.abs(x) < 0.02 ? i % 2 : x > 0 ? 1 : 0)

export type Moving = { mesh: T.Mesh; set: (now: Shown) => void }
export function buildFace({ eyes, brows, mouths, ink }: Parts, faces: T.Material): Moving {
  const [colors, index]: [number[], number[]] = [[], []]
  /** Room for a sheet of n by m, and where in the list it begins. */
  const sheet = (n: number, m: number, color: T.Color) => {
    const first = colors.length / 3
    for (let i = 0; i < (n + 1) * (m + 1); i++) colors.push(color.r, color.g, color.b)
    for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) { const a = first + j * (n + 1) + i; const b = a + n + 1; index.push(a, b, b + 1, a, b + 1, a + 1) }
    return first
  }
  const round = (color: T.Color) => {
    const first = colors.length / 3
    for (let i = 0; i <= ROUND * RINGS; i++) colors.push(color.r, color.g, color.b)
    for (let i = 0; i < ROUND; i++) {
      const j = (i + 1) % ROUND
      index.push(first, first + 1 + i, first + 1 + j)
      // rings, so that it lies on a round eye instead of cutting through it
      for (let k = 1; k < RINGS; k++) { const [a, b] = [first + 1 + (k - 1) * ROUND, first + 1 + k * ROUND]; index.push(a + i, b + i, b + j, a + i, b + j, a + j) }
    }
    return first
  }
  const rows = (e: Eye) => (e.ball ? 3 : 1)
  const seen = eyes.map((e) => ({ e, dot: round(ink), shine: e.shine ? round(e.shine) : -1, high: sheet(ACROSS, rows(e), e.shadow ?? e.skin), highEdge: sheet(ACROSS, 1, ink), low: sheet(ACROSS, rows(e), e.skin), lowEdge: sheet(ACROSS, 1, ink), lashes: e.lashes ? LASH.map(() => sheet(1, 1, ink)) : [] }))
  const above = brows.map((b) => ({ b, from: sheet(8, 2, b.color) }))
  const said = mouths.map((m) => ({ m, paint: m.paint ? sheet(LIPS, m.on3 ? 4 : 1, m.paint) : -1, lips: sheet(LIPS, m.on3 ? 4 : 1, ink), teeth: m.teeth ? sheet(LIPS, 1, m.teeth) : -1, tongue: sheet(LIPS, 1, m.tongue) }))
  const many = colors.length / 3
  const first = (s?: (typeof said)[number]) => s && (s.paint >= 0 ? s.paint : s.lips)
  const points = new Float32Array(many * 3)
  const normals = new Float32Array(many * 3)
  const g = new T.BufferGeometry().setIndex(index)
  g.setAttribute('position', new T.BufferAttribute(points, 3).setUsage(T.DynamicDrawUsage))
  g.setAttribute('normal', new T.BufferAttribute(normals, 3))
  g.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  const v = new T.Vector3()
  let on: T.Matrix4 | null | undefined = null
  const put = (i: number, x: number, y: number, z: number) => { v.set(x, y, z); if (on) v.applyMatrix4(on); v.toArray(points, i * 3) }
  // all of it faces to the front, as if drawn on
  const facing = (from: number, to: number, m?: T.Matrix4 | null) => { v.set(0, 0, -1); if (m) v.transformDirection(m); for (let i = from; i < to; i++) v.toArray(normals, i * 3) }
  seen.forEach(({ e, dot }, i) => facing(dot, seen[i + 1]?.dot ?? above[0]?.from ?? first(said[0]) ?? many, e.on))
  above.forEach(({ b, from }, i) => facing(from, above[i + 1]?.from ?? first(said[0]) ?? many, b.on))
  said.forEach((s, i) => facing(first(s)!, first(said[i + 1]) ?? many, s.m.on))

  function set(now: Shown) {
    seen.forEach(({ e, ...at }, n) => {
      on = e.on
      const [x, y, z] = e.at
      const [a, b, soft, s] = [e.w / 2, e.h / 2, e.soft ?? 2, side(x, n)]
      const more = e.ball ? 0.03 : 0.012
      // what is drawn on somebody large lies further apart, or it would flicker from far away
      const large = Math.max(1, e.h)
      const tall = (p: number) => Math.max(0, 1 - Math.abs(p) ** soft) ** (1 / soft)
      /** How far out in front the eye is there, or something that lies on it. */
      const out = (p: number, q: number, off: number) => (e.wrap ? e.wrap(x + p * a, y + q * b) : 0) + (e.ball ? z - e.ball * Math.sqrt(Math.max(0, 1 - p * p - q * q)) - off : z - off * 2 * large)
      const inward = (s ? -1 : 1) * (Math.abs(x) < 0.02 ? 0 : 1)
      const lid = lidOf(e.lid ?? 0.27, now.lids[s])
      const cover = lid + (1.04 - lid) * now.shut
      const low = now.low[s] * (1 - now.shut)
      const lean = (now.slant[s] * inward * -0.32 + (e.tilt ?? 0) * -2) * (1 - now.shut)
      // a shut eye is a line that hangs a little
      const lidAt = (p: number, top = tall(p)) => clamp(1 - cover * 2 + lean * p + now.shut * 0.55 - now.shut * 0.3 * (1 - p * p), -top, top)
      for (let i = 0; i <= ACROSS; i++) {
        const p = Math.sin((i / ACROSS - 0.5) * Math.PI)
        const top = tall(p)
        const cut = lidAt(p, top)
        const under = clamp(-1 + low * 2 + low * 0.5 * (1 - p * p) * 0.6 - lean * p * 0.3, -top, cut)
        const m = rows(e)
        const lidded = cover > 0.01
        for (let j = 0; j <= m; j++) {
          const q = lidded ? cut + ((top - cut) * j) / m : top
          put(at.high + j * (ACROSS + 1) + i, x + p * (a + more), y + q * (b + more), out(p, q, more + 0.012))
          const r = low > 0.01 ? -top + ((under + top) * j) / m : -top
          put(at.low + j * (ACROSS + 1) + i, x + p * (a + more), y + r * (b + more), out(p, r, more + 0.008))
        }
        const thin = (e.rim * (e.lashes ? 1.7 : 1.15)) / b
        for (const [j, q] of [lidded ? Math.max(-top, cut - thin) : top, lidded ? Math.min(top, cut + thin * 0.25) : top].entries()) put(at.highEdge + j * (ACROSS + 1) + i, x + p * (a + more), y + q * (b + more), out(p, q, more + 0.02))
        const [r0, r1] = low > 0.01 ? [Math.max(-top, under - thin * 0.1), Math.min(top, under + thin * (e.lashes ? 0.25 : 0.6))] : [-top, -top]
        for (const [j, q] of [r0, r1].entries()) put(at.lowEdge + j * (ACROSS + 1) + i, x + p * (a + more), y + q * (b + more), out(p, q, more + 0.016))
      }
      // lashes stand up from the edge of the lid, and go down with it
      at.lashes.forEach((from, n) => {
        const [p, lean, long] = LASH[n]
        const o = s ? 1 : -1
        const on2 = (q: number): Corner => { const h = lidAt(q); return [x + q * (a + more), y + h * (b + more), out(q, h, more + 0.022)] }
        const [l, r] = [on2(o * (p - 0.13)), on2(o * Math.min(0.995, p + 0.1))]
        const turn = lean + now.shut * 0.9
        const size = e.lashes! * e.w * long
        const tip: Corner = [(l[0] + r[0]) / 2 + o * Math.sin(turn) * size, (l[1] + r[1]) / 2 + Math.cos(turn) * size, Math.min(l[2], r[2]) - 0.02]
        // whatever faces away is not drawn, so it goes round the right way
        const [u, w] = (r[0] - l[0]) * (tip[1] - l[1]) - (r[1] - l[1]) * (tip[0] - l[0]) > 0 ? [l, r] : [r, l]
        put(from, ...u); put(from + 1, ...w); put(from + 2, ...tip); put(from + 3, ...tip)
      })
      // the dot follows, and stays where a lid leaves something to see of it
      const [pw, ph] = [(e.pupil[0] / 2) * now.dot, (e.pupil[1] / 2) * now.dot]
      const [sx, sy] = [Math.max(0, a - pw) * 0.62, Math.max(0, b - ph) * 0.6]
      const px = clamp(now.look[0] * sx + (e.aside?.[0] ?? 0) * e.w + inward * a * 0.14 * (e.ball ? 1 : 0.3), -sx * 1.2, sx * 1.2)
      const py = clamp(now.look[1] * sy + (e.aside?.[1] ?? 0) * e.h + (Math.max(0, low - 0.1) - Math.max(0, lid - 0.12)) * b * 0.62, -sy, sy)
      const spot = (first: number, cx: number, cy: number, w: number, h: number, off: number) => { put(first, x + cx, y + cy, out(cx / a, cy / b, off)); for (let k = 0; k < RINGS; k++) for (let i = 0; i < ROUND; i++) { const t = (i / ROUND) * Math.PI * 2; const s = (k + 1) / RINGS; const [p, q] = [cx + Math.sin(t) * w * s, cy + Math.cos(t) * h * s]; put(first + 1 + k * ROUND + i, x + p, y + q, out(p / a, q / b, off)) } }
      spot(at.dot, px, py, pw, ph, e.ball ? 0.012 : 0.006)
      if (at.shine >= 0) spot(at.shine, px + pw * 0.42, py + ph * 0.42, pw * 0.36, pw * 0.42, e.ball ? 0.018 : 0.01)
    })
    above.forEach(({ b, from }, n) => {
      on = b.on
      const [x, y, z] = b.at
      const s = side(x, n)
      // one that goes over both eyes is a bit of either
      const whole = Math.abs(x) < 0.02
      const [l, r] = whole ? [now.outer[0] * 0.5 + now.inner[0] * 0.5, now.outer[1] * 0.5 + now.inner[1] * 0.5] : s ? [now.inner[1], now.outer[1]] : [now.outer[0], now.inner[0]]
      for (let i = 0; i <= 8; i++) {
        const p = i / 4 - 1
        const mid = whole ? (now.inner[0] + now.inner[1] - now.outer[0] - now.outer[1]) * 0.25 * (1 - p * p) : 0
        const by = Math.min(b.most ?? 1e9, y + (b.tilt ?? 0) * p + b.w * 0.1 * (1 - p * p) + ((l + r) / 2 + ((r - l) / 2) * p + mid) * b.eye)
        const thick = b.thick * (0.35 + 0.65 * Math.sqrt(Math.max(0, 1 - ((s ? p : -p) * 0.55 + 0.35) ** 2 * (whole ? 0.6 : 1))))
        const bx = x + (p * b.w) / 2
        const bz = b.on3 ? Math.min(b.on3(bx, by), z) : z
        for (let j = 0; j <= 2; j++) put(from + j * 9 + i, bx, by + (j - 1) * thick * 0.5, bz - (j === 1 ? Math.min(0.06 * Math.max(1, b.w), b.thick * 0.6) : 0))
      }
    })
    for (const { m, ...at } of said) {
      on = m.on
      const [x, y, z] = m.at
      const w = m.w * (now.wide + (1 - now.wide) * (m.on3 ? 0 : 0.35))
      const wide = clamp(Math.max(now.open, now.say), 0, 1)
      const gap = m.w * m.open * wide
      const bend = ((m.bend ?? 0) * 0.45 + now.smile * 0.17) * m.w
      const middle = (u: number) => { const t = u * 2 - 1; return bend * (t * t * 1.35 - 0.4) + now.skew * m.w * 0.13 * (t + t * t * Math.sign(now.skew) * 0.6) - (m.crooked ?? 0) * t + now.wave * m.w * 0.05 * Math.sin(u * Math.PI * 3.2 + 0.4) * (1 - wide) }
      const part = (u: number) => gap * Math.max(0, 1 - Math.abs(u * 2 - 1) ** 2.4) ** 0.6
      const line = (u: number) => m.thick * (0.3 + 0.7 * Math.sin(Math.PI * clamp(u * 0.9 + 0.05)) ** 0.7) * 0.5
      const up = (u: number) => middle(u) + part(u) * 0.3
      const down = (u: number) => middle(u) - part(u) * 0.7
      const depth = (px: number, py: number, off: number) => (m.on3 ? m.on3(px, py) - off : z - (off + 0.03 * Math.min(1, wide * 5)) * Math.max(1, m.w))
      const rowsOf = m.on3 ? 4 : 1
      for (let i = 0; i <= LIPS; i++) {
        const u = i / LIPS
        const px = x + (u - 0.5) * w
        const [a, b] = [y + up(u) + line(u), y + down(u) - line(u)]
        for (let j = 0; j <= rowsOf; j++) { const q = b + ((a - b) * j) / rowsOf; put(at.lips + j * (LIPS + 1) + i, px, q, depth(px, q, at.paint >= 0 ? 0.016 : 0.012)) }
        if (at.paint >= 0) {
          // fuller in the middle, with a dip under the nose
          const [full, t] = [Math.sin(Math.PI * u) ** 0.8 * m.w, Math.abs(u * 2 - 1)]
          const [c, d] = [a + full * (0.085 - 0.03 * Math.max(0, 1 - t * 5)), b - full * 0.115]
          for (let j = 0; j <= rowsOf; j++) { const q = d + ((c - d) * j) / rowsOf; put(at.paint + j * (LIPS + 1) + i, px, q, depth(px, q, 0.006)) }
        }
        if (at.teeth >= 0) {
          const k = 0.09 + u * 0.82
          const tx = x + (k - 0.5) * w
          const high = Math.min(part(k) - m.thick * 0.2, now.teeth > 0.5 && now.say < 0.1 ? part(k) - m.thick * 0.5 : m.w * m.open * 0.34)
          const top = y + up(k)
          for (const [j, q] of [top - Math.max(0, high), top].entries()) put(at.teeth + j * (LIPS + 1) + i, tx, q, depth(tx, q, 0.02) + (high <= 0 ? 0.04 : 0))
        }
        const k = 0.24 + u * 0.5
        const tx = x + (k - 0.5) * w
        const much = now.teeth > 0.5 && now.say < 0.1 ? 0 : Math.max(0, part(k) * 0.42 * Math.sin(Math.PI * u) ** 0.5 - m.thick * 0.2)
        const foot = y + down(k) + m.thick * 0.1
        for (const [j, q] of [foot, foot + much].entries()) put(at.tongue + j * (LIPS + 1) + i, tx, q, depth(tx, q, 0.018) + (much <= 0 ? 0.04 : 0))
      }
    }
    on = null
    g.getAttribute('position').needsUpdate = true
  }
  const mesh = new T.Mesh(g, faces)
  // its corners move, and it is never far from the head it is on
  const all = [...eyes, ...brows, ...mouths].map((o) => ({ at: new T.Vector3(...o.at).applyMatrix4(o.on ?? new T.Matrix4()), w: o.w }))
  const mid = all[0]?.at.clone() ?? new T.Vector3()
  g.boundingSphere = new T.Sphere(mid, all.reduce((r, o) => Math.max(r, o.at.distanceTo(mid) + o.w * 2), 1))
  return { mesh, set }
}
/** Where something is for whoever looks from here to -z, from -1 to 1, or null if they would have to turn around for it. */
export function towards(root: T.Object3D, at: T.Vector3 | null, high: number): [number, number] | null {
  if (!at) return null
  const v = root.worldToLocal(at.clone())
  const a = Math.atan2(v.x, -v.z)
  return Math.abs(a) > 1.3 ? null : [clamp(a / 0.8, -1, 1), clamp(((v.y - high) / Math.max(1, Math.hypot(v.x, v.z))) * 1.6, -1, 1)]
}
