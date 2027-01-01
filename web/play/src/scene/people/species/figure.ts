/**
 * A body with shoulders, elbows and knees, in the measures of a person (person.ts), for those who are nearly one. What is off about them is for the
 * species to say, and that is one thing, taken all the way.
 *
 *   const f = figure(b, { hip: 3.2, stoop: 0.8 })      how they are built. All of it in feet, and what isn't said is as with people
 *   f.trunk((c) => { f.shirt(c, b.wear); ... })         the body in its clothes: whatever is put on through f makes room for the arms
 *   f.limbs({ sleeve: b.wear })                         arms and legs, after the clothes
 *   const head = f.head((c) => { ... }, 0.7)            as with people: chin at 0, about two high and one and a third wide, and that many times as large in the end
 *   return (m) => { f.move(m); ... }
 */
import type * as T from 'three'
import { around, type Build, type Corner, deep, type Egg, hem, INK, loft, type Lump, type Motion, type Ring, slab, step, WHITE, worm } from './kit'
import { mood } from '@/scene/people/species/folk/kin'

export type Frame = {
  /** How high the hips are, and from there to the shoulders. */ hip?: number; trunk?: number
  /** Half as wide as they are there, and as deep. */ shoulders?: number; hips?: number; depth?: number
  belly?: number; /** 1 is an old man at a bus stop. */ stoop?: number; neck?: number
  /** How long the arms are, and how thick everything that hangs or stands: 1 is a person's. */ arm?: number; thick?: number; hand?: number; fingers?: number
  /** How far apart the feet are. */ stance?: number
}
export type Limbs = { sleeve?: T.Color | null; /** As far as the elbow. */ short?: boolean; cuff?: T.Color; trousers?: T.Color | null; feet?: 'shoe' | 'boot' | 'toes' | 'hoof'; shoes?: T.Color; hand?: T.Color; /** Without arms, or only with one of them. */ arms?: number[] }
/** How an arm is held while nothing else happens: how it turns at the shoulder and at the elbow. */
export type Hold = [upper: Corner, lower: Corner]
export type Figure = ReturnType<typeof figure>
const LEGS = [-1, 1]
const between = (k: number) => Math.max(0, Math.min(1, k))
/** How wide a body is by how far up it is, from the hips at 0 to the shoulders at 1. */
const OUTLINE: [t: number, k: number][] = [[-0.17, 0.62], [-0.09, 0.92], [0.08, 1], [0.33, 0.93], [0.67, 0.96], [0.87, 1], [1, 0.89], [1.1, 0.68], [1.21, 0.42], [1.3, 0.34]]

export function figure(b: Build, { hip = 2.5, trunk = 1.5, shoulders = 0.4, hips = 0.4, depth = 0.28, belly = 0, stoop = 0.35, neck = 0.46, arm = 1, thick = 1, hand = 1, fingers = 3, stance = 1 }: Frame = {}) {
  const top = hip + trunk
  /** A slice of the body at some height, and so much further out. */
  const over = (y: number, off = 0): Ring => {
    const t = (y - hip) / trunk
    const i = Math.max(1, OUTLINE.findIndex(([u]) => u >= t))
    const [p, q] = t > 1.3 ? [OUTLINE[9], OUTLINE[9]] : [OUTLINE[i - 1], OUTLINE[i]]
    const k = p === q ? p[1] : p[1] + (q[1] - p[1]) * between((t - p[0]) / (q[0] - p[0]))
    const s = between((t - 0.1) / 0.75)
    const wide = hips + (shoulders - hips) * s * s * (3 - 2 * s)
    const up = between((t - 1.02) / 0.22)
    const round = belly * Math.exp(-(((t - 0.24) / 0.3) ** 2))
    const w = wide * k * (1 - up) + 0.145 * thick ** 0.5 * up
    const d = (depth * (0.6 + (0.4 * wide) / 0.4)) * k * (1 - up) + 0.15 * thick ** 0.5 * up
    return [y, w + round * 0.17 + off, d + round * 0.24 + off, -round * 0.24 + stoop * 0.13 * Math.sin(Math.PI * between((t - 0.13) / 0.95)) - stoop * 0.3 * between((t - 0.53) / 0.7) ** 1.7]
  }
  const front = (y: number, off = 0) => { const r = over(y, off); return r[3]! - r[2] }
  /** By how far up the body, from the hips at 0 to the shoulders at 1. */
  const at = (t: number) => hip + t * trunk
  const [room, STEPS] = [new Float32Array(80), 10]
  /** Remembers how far something sticks out to the sides, so that the arms keep off it. */
  const wide = (rings: Ring[]) => { for (let i = 1; i < rings.length; i++) { const [p, q] = rings[i - 1][0] < rings[i][0] ? [rings[i - 1], rings[i]] : [rings[i], rings[i - 1]]; for (let n = Math.max(0, Math.floor(p[0] * STEPS)); n <= Math.min(79, Math.ceil(q[0] * STEPS)); n++) { const k = between((n / STEPS - p[0]) / (q[0] - p[0] || 1)); room[n] = Math.max(room[n], p[1] + (q[1] - p[1]) * k + Math.abs(p[4] ?? 0)) } } return rings }
  const soft = 2.6
  /** Something around the body: so high, and so far off it. */
  const wrap = (...rows: [t: number, off: number][]) => wide(rows.map(([t, off]) => over(at(t), off)))
  const cloth = {
    /** From the hips to the neck, with a hem. */
    shirt(c: Lump, color: T.Color, { low = -0.06, off = 0.04, high = 1.2 } = {}) { const r = wrap([low, off - 0.01], [low + 0.03, off + 0.012], [0.12, off + 0.008], [0.24, off], [0.35, off], [0.5, off], [0.67, off], [0.87, off], [1, off - 0.005], [1.1, off - 0.01], [high, off - 0.02]); c.add(loft(r, { soft, sides: 20 }), color).ink(hem(r[1], { soft })); return r },
    /** Wide below, and as long as one likes: to is in feet from the ground. gap: open in front. */
    gown(c: Lump, color: T.Color, { to = 0.5, flare = 0.3, off = 0.06, gap = 0, high = 1.14 } = {}) {
      const base = over(at(0.05), off)
      const down = (y: number): Ring => { const k = (hip - y) / hip; return [y, base[1] + flare * k, base[2] + flare * 0.8 * k, base[3]! * (1 - k)] }
      const r = wide([down(to), down(to + 0.05), down(to + (hip - to) * 0.5), over(at(0.05), off), over(at(0.12), off + 0.008), over(at(0.24), off), over(at(0.35), off), over(at(0.5), off), over(at(0.67), off), over(at(0.87), off), over(at(1), off - 0.005), over(at(1.1), off - 0.01), over(at(high), off - 0.015)])
      c.add(loft(r, { soft, sides: 22, gap, open: !gap, thick: 0.05 }), color).ink(hem(r[1], { soft, gap, sides: 24 }))
      if (gap) for (const s of [-1, 1]) c.ink(r.slice(1, -1).map((o): Corner => { const [x, z] = around(s * gap, o[1], o[2], soft); return [x, o[0], z + (o[3] ?? 0) - 0.015] }))
      return r
    },
    belt(c: Lump, color: T.Color, t = 0.1, { off = 0.07, high = 0.13, buckle }: { off?: number; high?: number; buckle?: T.Color } = {}) { const [p, q] = [t - high / trunk / 2, t + high / trunk / 2]; const r = wrap([p, off - 0.03], [p + 0.01, off], [q - 0.01, off], [q, off - 0.03]); c.add(loft(r, { soft, sides: 20 }), color); if (buckle) c.add(slab([[-0.09, at(p)], [0.09, at(p)], [0.09, at(q)], [-0.09, at(q)]], front(at(t), off) - 0.03, 0.08), buckle) },
    /** Open to where the coat is buttoned. */
    lapels(c: Lump, color: T.Color, { low = 0.5, off = 0.07, broad = 1 } = {}) { for (const s of [-1, 1]) { const p: [number, number][] = [[s * 0.03, at(low)], [s * 0.2 * broad, at(low + 0.26)], [s * 0.15 * broad, at(low + 0.32)], [s * 0.19 * broad, at(low + 0.48)], [s * 0.09, at(1.1)]]; const z = (y: number) => front(y, off) - 0.02; const g = slab(p, 0, 0.12); const q = g.getAttribute('position'); for (let i = 0; i < q.count; i++) q.setZ(i, q.getZ(i) + z(q.getY(i))); g.computeVertexNormals(); c.add(g, color).ink(p.map(([x, y]): Corner => [x, y, z(y) - 0.01])) } },
    tie(c: Lump, color: T.Color, { low = 0.4, off = 0.05, broad = 1 } = {}) { const [y1, y0] = [at(1.12), at(low)]; const z = Math.min(front(at(0.6), off), front(at(0.9), off), front(y0, off)); c.add(worm([[0, y1, front(y1, off) - 0.02], [0.01, (y1 + y0) / 2, Math.min(front((y1 + y0) / 2, off), z) - 0.02], [0.03, y0, z - 0.03]], [0.045 * broad, 0.07 * broad, 0.115 * broad, 0.02], { sides: 6, steps: 8, flat: 0.35 }), color) },
    buttons(c: Lump, color: T.Color, all: number[], { x = 0.04, off = 0.06, r = 0.045 } = {}) { for (const t of all) c.add(loft([[0, r, r], [0.04, r, r]], { soft: 2, sides: 8 }).map((g) => g.rotateX(-Math.PI / 2).translate(x, at(t), front(at(t), off) + 0.03)), color) },
    collar(c: Lump, color: T.Color, { off = 0.05, high = 0.13, t = 1.12 } = {}) { const r = wrap([t, off - 0.02], [t + 0.01, off], [t + high / trunk, off], [t + high / trunk + 0.01, off - 0.03]); c.add(loft(r, { soft: 2.2, sides: 16 }), color).ink(hem(r[1], { soft: 2.2 })) },
  }
  // which leg they stand on, and how much: nobody but a soldier stands on both
  const ease = b.some(0.4, 1) * (b.roll() < 0.5 ? -1 : 1)
  let body!: T.Group
  let skull: T.Group | null = null
  const [arms, fores, legs, shins]: T.Group[][] = [[], [], [], []]
  const holds: (Hold | undefined)[] = []
  const elbow = 0.86 * arm * (trunk / 1.5) ** 0.6
  const reach = 0.7 * arm * (trunk / 1.5) ** 0.6
  const [knee, below] = [hip * 0.472, hip * 0.528]
  let out: [number, number][] = [[0.2, 0.1], [0.2, 0.1]]
  return {
    over, at, front, wide, top, ...cloth,
    /** Where the head sits. */ nape: [0, top + neck, (over(top + neck * 0.7)[3] ?? 0) - 0.07] as Corner,
    /** tuck: how far the skin draws back at the shoulders, so that a shirt fits over it. */
    trunk(draw: (c: Lump) => void, skin = b.skin, tuck = -0.04 * shoulders) {
      body = b.part([0, 0, 0], (c) => {
        c.add(loft(wrap([-0.17, 0], [-0.09, 0], [0.08, 0], [0.24, 0], [0.35, 0], [0.5, 0], [0.67, 0], [0.87, 0], [1, tuck], [1.1, tuck], [1.21, 0], [1.3, 0]), { soft, sides: 16 }), skin)
        const z = over(top + 0.3)[3]!
        c.add(loft([[top + 0.14, 0.14 * thick ** 0.5, 0.14 * thick ** 0.5, z], [top + neck, 0.115 * thick ** 0.5, 0.12 * thick ** 0.5, z - 0.03], [top + neck + 0.26, 0.12 * thick ** 0.5, 0.12 * thick ** 0.5, z - 0.07]], { soft: 2, sides: 12 }), deep(b.skin, 0.88))
        draw(c)
      })
      return body
    },
    limbs({ sleeve = b.wear, short = false, cuff = sleeve ? deep(sleeve, 0.82) : undefined, trousers = b.dark, feet = 'shoe', shoes = deep(b.wear, 0.5), hand: palm = b.skin, arms: which = [-1, 1] }: Limbs = {}) {
      const f = thick
      const from = over(top)
      // the seat of the trousers
      if (trousers) b.part([0, 0, 0], (c) => c.add(loft([[-0.19, 0], [-0.1, 0.014], [0.04, 0.014], [0.1, 0.006]].map(([t, off]) => over(at(t), off)), { soft, sides: 16 }), trousers), body)
      for (const k of [-1, 1]) {
        const thigh = b.part([k * Math.max(0.17 * stance, hips * 0.5 * stance), hip, 0], (c) => c.add(loft([[0.16, 0.14 * f, 0.16 * f], [0.02, 0.2 * f, 0.215 * f], [-knee * 0.45, 0.17 * f, 0.185 * f], [-knee - 0.06, 0.13 * f, 0.14 * f]], { soft, sides: 12 }), trousers ?? b.skin), b.ground)
        const l = below
        const shin = b.part([0, -knee, 0], (c) => {
          const tone = trousers ?? b.skin
          const boot = feet === 'boot'
          const s = 0.8 + 0.2 * f
          if (feet === 'hoof') {
            c.add(worm([[0, 0.06, 0], [0, -l * 0.2, 0.1], [0, -l * 0.46, 0.3], [0, -l * 0.8, 0.12], [0, -l + 0.16, -0.02]], [0.145 * f, 0.15 * f, 0.105 * f, 0.085 * f, 0.1 * f], { sides: 10, steps: 14 }), b.skin)
            return void c.sole([0, -l + 0.24, -0.01], (c) => c.add(loft([[-l, 0.2 * f, 0.26 * f, -0.07], [-l + 0.06, 0.2 * f, 0.26 * f, -0.07], [-l + 0.3, 0.115 * f, 0.13 * f, -0.01]], { soft: 2.3, sides: 12 }), shoes).ink([[0, -l + 0.02, -0.07 - 0.265 * f], [0, -l + 0.26, -0.15 * f]]))
          }
          if (feet === 'toes') {
            c.add(loft([[0.08, 0.1 * f, 0.11 * f], [0, 0.135 * f, 0.145 * f], [-l * 0.35, 0.12 * f, 0.14 * f, 0.01], [-l + 0.2, 0.085 * f, 0.09 * f], [-l + 0.1, 0.085 * f, 0.09 * f]], { soft, sides: 12 }), b.skin)
            if (trousers) { const r: Ring[] = [[-l * 0.52, 0.165 * f, 0.175 * f], [-l * 0.48, 0.17 * f, 0.18 * f], [0, 0.145 * f, 0.155 * f], [0.09, 0.11 * f, 0.12 * f]]; c.add(loft(r, { soft, sides: 12 }), tone).ink(hem(r[1], { soft, sides: 12 })) }
            return void c.sole([0, -l + 0.17, 0], (c) => { c.add(loft([[-l + 0.02, 0.12 * f, 0.15 * f, -0.04], [-l + 0.12, 0.11 * f, 0.13 * f, -0.02], [-l + 0.23, 0.08 * f, 0.085 * f]], { soft, sides: 12 }), b.skin); for (const t of [-1, 0, 1]) c.add(worm([[t * 0.06 * f, -l + 0.1, -0.02], [t * 0.12 * f, -l + 0.09, -0.24 * f], [t * 0.15 * f, -l + 0.05, -0.42 * f + Math.abs(t) * 0.05]], [0.085 * f, 0.085 * f, 0.055 * f], { sides: 7, steps: 4 }), b.skin) })
          }
          const leg: Ring[] = [[-l + (boot ? 0.45 : 0.17), 0.16 * f, 0.175 * f], [-l + (boot ? 0.5 : 0.22), 0.165 * f, 0.18 * f], [-l * 0.35, 0.135 * f, 0.15 * f], [0, 0.145 * f, 0.155 * f], [0.09, 0.11 * f, 0.12 * f]]
          c.add(loft(leg, { soft, sides: 12 }), tone).ink(hem(leg[1], { soft, sides: 12 }))
          if (boot) c.add(loft([[-l + 0.18, 0.13 * s, 0.16 * s], [-l + 0.6, 0.18 * s, 0.19 * s], [-l + 0.66, 0.18 * s, 0.19 * s]], { soft, sides: 12 }), shoes)
          c.sole([0, -l + 0.24, 0], (c) => c.add(loft([[-l, 0.165 * s, 0.37 * s, -0.15 * s], [-l + 0.07, 0.175 * s, 0.375 * s, -0.15 * s]], { soft: 2.4, sides: 14 }), deep(shoes, 0.55)).add(loft([[-l + 0.07, 0.165 * s, 0.355 * s, -0.15 * s], [-l + 0.15, 0.165 * s, 0.345 * s, -0.14 * s], [-l + 0.23, 0.145 * s, 0.27 * s, -0.08 * s], [-l + 0.33, 0.125 * s, 0.17 * s]], { soft: 2.4, sides: 14 }), shoes))
        }, thigh, true)
        // one foot turned out more than the other
        shin.userData.foot.rotation.y = -k * (k > 0 ? 0.24 : 0.14)
        legs.push(thigh); shins.push(shin)
      }
      // away from the body as far as it takes to see daylight
      const need = (): [number, number] => { for (let a = 0.16; ; a += 0.02) { const back = Math.min(a * 0.6, 0.32); const free = Array.from({ length: 12 }, (_, i) => i / 11).every((t) => { const down = t * (elbow + reach + 0.42 * hand); const past = Math.max(0, down - elbow); const y = top - Math.min(down, elbow) * Math.cos(a) - past * Math.cos(a - back); const x = from[1] + Math.min(down, elbow) * Math.sin(a) + past * Math.sin(a - back); return down < 0.6 || x - 0.16 * f * (past > reach ? hand : 1) - room[Math.max(0, Math.min(79, Math.round(y * STEPS)))] > 0.08 }); if (free || a > 0.52) return [a, back] } }
      out = [need(), need()]
      for (const k of which) {
        const long = sleeve && !short
        const upper = b.part([k * (from[1] - 0.02), top - (k > 0 ? 0.03 : 0), from[3]!], (c) => {
          c.add(loft([[-elbow - 0.06, 0.085 * f, 0.095 * f], [-elbow * 0.5, 0.1 * f, 0.112 * f], [-0.08, 0.13 * f, 0.145 * f], [0.07, 0.1 * f, 0.115 * f, 0, -k * 0.02], [0.13, 0.05 * f, 0.07 * f, 0, -k * 0.05]], { soft, sides: 12 }), b.skin)
          if (!sleeve) return
          const r: Ring[] = long ? [[-elbow - 0.08, 0.1 * f, 0.11 * f], [-elbow * 0.94, 0.122 * f, 0.135 * f]] : [[-elbow * 0.55, 0.16 * f, 0.175 * f], [-elbow * 0.5, 0.16 * f, 0.175 * f]]
          c.add(loft([...r, [-0.08, 0.152 * f, 0.167 * f], [0.08, 0.12 * f, 0.135 * f, 0, -k * 0.02], [0.145, 0.05 * f, 0.07 * f, 0, -k * 0.05]], { soft, sides: 12 }), sleeve)
          if (!long) c.ink(hem(r[0], { soft, sides: 12 }))
        })
        const fore = b.part([0, -elbow, 0], (c) => {
          c.add(loft([[-reach - 0.02, 0.058 * f, 0.07 * f], [-reach * 0.6, 0.078 * f, 0.088 * f], [0, 0.09 * f, 0.098 * f], [0.08, 0.06 * f, 0.07 * f]], { soft, sides: 11 }), b.skin)
          if (long) { const r: Ring[] = [[-reach + 0.03, 0.125 * f, 0.135 * f], [-reach + 0.05, 0.145 * f, 0.155 * f], [-reach + 0.17, 0.145 * f, 0.155 * f], [-reach + 0.19, 0.12 * f, 0.13 * f]]; c.add(loft([[-reach + 0.18, 0.122 * f, 0.132 * f], [0, 0.122 * f, 0.135 * f], [0.09, 0.085 * f, 0.095 * f]], { soft, sides: 12 }), sleeve).add(loft(r, { soft, sides: 12 }), cuff ?? sleeve).ink(hem(r[1], { soft, sides: 12 })) }
          const s = hand
          const y = -reach
          c.add(loft([[y + 0.04, 0.05 * s, 0.066 * s], [y - 0.05 * s, 0.07 * s, 0.1 * s], [y - 0.2 * s, 0.076 * s, 0.13 * s], [y - 0.26 * s, 0.055 * s, 0.115 * s]], { soft, sides: 11 }), palm)
          for (let i = 0; i < fingers; i++) { const t = fingers > 1 ? (i / (fingers - 1)) * 2 - 1 : 0; const l = (0.3 - Math.abs(t) * 0.05) * s; c.add(worm([[0, y - 0.21 * s, t * 0.085 * s], [k * 0.012 * s, y - 0.24 * s - l * 0.5, t * 0.1 * s], [-k * 0.05 * s, y - 0.23 * s - l, t * 0.09 * s]], [0.045 * s, 0.045 * s, 0.028 * s], { sides: 7, steps: 4 }), palm) }
          c.add(worm([[0, y - 0.05 * s, -0.06 * s], [-k * 0.02 * s, y - 0.15 * s, -0.17 * s], [-k * 0.05 * s, y - 0.3 * s, -0.19 * s]], [0.05 * s, 0.05 * s, 0.03 * s], { sides: 7, steps: 4 }), palm)
        }, upper)
        arms.push(upper); fores.push(fore); holds.push(undefined)
      }
      if (which.includes(1)) b.spots.hand = { on: fores.at(-1)!, at: [0, -reach - 0.3 * hand, -0.02], wide: 0.28 }
    },
    head(draw: (c: Lump) => void, size = 0.645) {
      skull = b.part([0, top + neck, (over(top + neck * 0.7)[3] ?? 0) - 0.07], draw)
      skull.scale.setScalar(size)
      b.spots.given = { hat: { on: skull, at: [0, 1.62, 0.02], wide: 0.62 } }
      return skull
    },
    arms, fores, legs, shins,
    /** How an arm is held while nothing else happens. Left is 0. */
    hold(i: number, how: Hold) { holds[i] = how },
    /** Breathes, walks and makes a point. stride: how far the arms go with it. sway: how much the hips have to do with it. */
    move(m: Motion, { stride = 0.55, sway = 0.05 } = {}) {
      const q = mood(m)
      const breath = Math.sin(m.time * 1.7)
      // the leg one doesn't stand on is a little in front, and out
      step(legs, m, { mids: shins, lift: 0.1, narrow: 0.35, sway: sway * 0.9, ease: ease * 0.07, rest: LEGS.map((k) => { const off = Math.max(0, -k * ease); return [k * off * 0.12, off * 0.3] }) })
      arms.forEach((o, n) => {
        const k = o.position.x > 0 ? 1 : -1
        const [a, back] = out[k > 0 ? 1 : 0]
        const h = holds[n]
        const p = m.phase + (k > 0 ? 0 : Math.PI)
        const swing = -Math.sin(p + Math.PI) * stride * 0.75 * m.going
        const says = m.say * Math.max(0, Math.sin(m.time * 1.3 + (k > 0 ? 0 : 2.4)) * 1.6)
        const low = h ? 1 - 0.55 * m.going : 0
        o.rotation.set((h?.[0][0] ?? 0) * low + swing * (h ? 0.4 : 1) + says * 0.42 + breath * 0.012, (h?.[0][1] ?? 0) * low, k * a * (1 - low) + (h?.[0][2] ?? 0) * low + k * (breath * 0.012 + q.up * 0.1 + says * 0.12))
        fores[n].rotation.set(0.26 * (1 - low) + (h?.[1][0] ?? 0) * low + 0.3 * m.going * Math.max(0, Math.sin(p)) + says * (1.1 + 0.25 * Math.sin(m.time * 6.5)), k * 0.28 * (1 - low) + (h?.[1][1] ?? 0) * low, -k * back * (1 - low) + (h?.[1][2] ?? 0) * low)
      })
      b.body.position.set(m.shift, m.ride + breath * 0.01, 0)
      b.body.rotation.set(-0.05 * m.going, Math.sin(m.phase) * 0.06 * m.going, -m.lean * sway * 0.5 - ease * 0.028 * (1 - m.going))
      if (skull) skull.rotation.set(q.shut * 0.14 - q.up * 0.12 + m.say * Math.sin(m.time * 5.3) * 0.03, Math.sin(m.time * 0.6) * 0.16 * (1 - m.going * 0.6) - b.body.rotation.y, Math.sin(m.time * 0.8) * 0.03 - b.body.rotation.z)
      return q
    },
  }
}
/** Two plain round eyes on a skull, close together, as with people. x: how far each is from the middle, r: how large. The left one is always a little larger. */
export function stare(c: Lump, h: Egg, { x = 0.26, y = 1.13, r = 0.265, white = WHITE, pupil = 0.23, lid = 0.27, skin = deep(c.skin, 0.9), brow }: { x?: number; y?: number; r?: number; white?: T.Color; pupil?: number; lid?: number; skin?: T.Color; brow?: { color: T.Color; w?: number; thick?: number; up?: number; tilt?: number } } = {}) {
  for (const k of [-1, 1]) {
    const s = r * (k < 0 ? 1.04 : 0.97)
    const [px, py] = [k * x - 0.003, y - k * 0.011]
    c.eye([px, py, h.front(px * 0.9, py) + 0.035], s * 2, s * 2, { ball: s * 0.66, on: h, white, pupil: [pupil, pupil * 1.08], lid, tilt: k * 0.025, skin })
    if (brow) c.brow([px + k * 0.02, py + s + (brow.up ?? 0.07), 0], brow.w ?? 0.44, k * (brow.tilt ?? 0), brow.color, brow.thick ?? 0.1, h)
  }
}
/** A line on a skull: a wrinkle, a bag under an eye, a cheek. By places seen from the front. */
export const crease = (c: Lump, h: Egg, ...lines: [number, number][][]) => c.ink(...lines.map((l) => l.map(([x, y]): Corner => [x, y, h.front(x, y) - 0.014])))
/** A place on a skull as seen from the front, a bit off it. */
export const upon = (h: Egg, x: number, y: number, off = 0): Corner => [x, y, h.front(x, y) - off]
/** Teeth in a row that follows a skull: each by its middle, its width, and how far it goes up, or down below 0. */
export const teeth = (c: Lump, h: Egg, all: [x: number, y: number, w: number, l: number][], color = WHITE) => { for (const [x, y, w, l] of all) c.add(slab([[x - w / 2, y], [x + w / 2, y], [x + w * 0.36, y + l], [x - w * 0.3, y + l]], h.front(x, y) - 0.075, 0.06), color) }
export { INK }
