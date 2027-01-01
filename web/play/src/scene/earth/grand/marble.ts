/** Walls in marble of several colors, and what is built of them: panels in frames, bell towers. As in kit.ts every part gets its sizes from whoever puts it up, and knows nothing of any place. */
import type * as T from 'three'
import type { Point } from '@/rules/home/plan'
import type { Site } from '@/scene/earth/roman/parts'
import { board, type Face, facing, lights } from './gothic'
import { balustrade, turnedOn } from './kit'

const { cos, sin, PI, max, round } = Math

export type Marble = { wall: T.Color; frame: T.Color; accent: T.Color; light: T.Color; pane: T.Color }
/** A plain wall laid out in upright panels, each in a dark frame, some with a field of the third color in it. skip: where there is something else, from t0 to t1 and from y0 to y1. */
export function clad(o: Site, f: Face, t0: number, t1: number, y0: number, y1: number, c: Marble, { wide = 8, tall = 14, skip = [] as [number, number, number, number][] } = {}) {
  if (!o.fine) return
  const [n, m] = [max(1, round((t1 - t0) / wide)), max(1, round((y1 - y0) / tall))]
  const [w, h] = [(t1 - t0) / n, (y1 - y0) / m]
  for (let j = 0; j < m; j++) {
    const [a, b] = [y0 + j * h + 0.7, y0 + (j + 1) * h - 0.7]
    for (let i = 0; i < n; i++) {
      const [p, q] = [t0 + i * w + 0.6, t0 + (i + 1) * w - 0.6]
      if (skip.some((s) => q > s[0] && p < s[1] && b > s[2] && a < s[3])) continue
      board(o, f, p, q, a, b, c.frame, { d: 0.06, sides: false }); board(o, f, p + 0.75, q - 0.75, a + 0.75, b - 0.75, (i + j) % 3 === 1 ? c.accent : c.wall, { d: 0.12, sides: false, inked: true })
    }
  }
}
/** A course of stone along a wall: how far it stands out, from where to where up. */
export const course = (o: Site, f: Face, low: number, high: number, c: T.Color, d = 1.2) => board(o, f, -d * 0.4, f.long + d * 0.4, low, high, c, { d, inked: o.fine })

/** One storey of a bell tower: up to where it goes, and what is in each of its sides: so many windows of so many lights, or fields in the wall. */
export type Storey = { high: number; windows?: number; lights?: number }
/** A square tower with a post at each corner, one storey over the other, and a gallery on top that stands out. */
export function bellTower(o: Site, u: number, w: number, { half, post, low, storeys, out, c }: { /** Half as wide as it is. */ half: number; /** How far the posts at its corners reach. */ post: number; low: number; storeys: Storey[]; /** How far the gallery stands out. */ out: number; c: Marble }) {
  const at = (i: number, r = half): Point => [u + ([1, 1, -1, -1][i % 4]) * r, w + ([1, -1, -1, 1][i % 4]) * r]
  const top = storeys.at(-1)!.high
  for (let i = 0; i < 4; i++) {
    const f = facing(at(i), at(i + 1))
    board(o, f, 0, f.long, low - 2, top, c.wall, { sides: false })
    if (o.fine) turnedOn(o, ...at(i, half - post * 0.35), [[post, low - 2], [post, top]], 8, c.wall, { from: PI / 8, to: PI * 2 + PI / 8, ribs: true })
    else turnedOn(o, ...at(i, half - post * 0.35), [[post, low - 2], [post, top]], 4, c.wall, { from: PI / 4, to: PI * 2 + PI / 4 })
    let y = low
    for (const { high, windows = 0, lights: many = 2 } of storeys) {
      const h = high - y
      course(o, f, high - 3, high, c.light, 1.8); course(o, f, high - 4.6, high - 3, c.accent, 0.9)
      const [a, b] = [post * 1.1, f.long - post * 1.1]
      if (windows) {
        const each = (b - a) / windows
        const r = each * (windows > 1 ? 0.24 : 0.27)
        const skip: [number, number, number, number][] = []
        for (let k = 0; k < windows; k++) {
          const t = a + (k + 0.5) * each
          const hole = { at: t, half: r, foot: y + h * 0.16, spring: y + h * 0.62, rise: r * 1.35 }
          const tip = hole.spring + hole.rise + r * 0.9
          skip.push([t - r * 1.5, t + r * 1.5, hole.foot - 2, tip])
          lights(o, f, hole, { many: o.fine ? many : 1, pane: () => c.pane, stone: c.light, d: 0.35, bar: 0.7 })
          if (!o.fine) continue
          for (const s of [-1, 1]) board(o, f, t + s * (r + 0.9) - 0.7, t + s * (r + 0.9) + 0.7, hole.foot - 1, hole.spring, c.light, { d: 1, inked: true })
          board(o, f, t - r - 1.8, t + r + 1.8, hole.foot - 2, hole.foot - 0.8, c.light, { d: 1.6, inked: true })
          for (const s of [-1, 1]) o.bar(f.at(t + s * (r + 1.8), hole.spring + 0.6, 0.6), f.at(t, tip, 0.6), 0.9, c.light)
        }
        clad(o, f, a, b, y + 1.4, high - 5.4, c, { wide: (b - a) / (windows * 4), tall: h / 4, skip })
      } else {
        clad(o, f, a, b, y + 1.4, high - 5.4, c, { wide: (b - a) / 5, tall: h / 3 })
        // a small field on its corner in each panel of the middle row
        if (o.fine) for (let k = 0; k < 5; k++) { const [t, v, r] = [a + ((k + 0.5) / 5) * (b - a), y + 1.4 + (h - 6.8) / 2, 2.2]; o.quad(f.at(t - r, v, 0.2), f.at(t, v - r, 0.2), f.at(t + r, v, 0.2), f.at(t, v + r, 0.2), c.light, true) }
      }
      y = high
    }
    // little arches carry the gallery
    const g = facing(at(i, half + out), at(i + 1, half + out))
    board(o, g, 0, g.long, top + 4, top + 9, c.light, { sides: false, inked: o.fine })
    o.quad(f.at(0, top), f.at(f.long, top), g.at(g.long, top + 4), g.at(0, top + 4), c.accent)
    if (o.fine) { const n = round(g.long / 4); for (let k = 0; k < n; k++) { const t = ((k + 0.5) / n) * f.long; board(o, f, t - 0.5, t + 0.5, top - 0.5, top + 3.6, c.light, { d: out * 0.7, inked: true }) } }
    balustrade(o, [at(i, half + out - 0.8), at(i + 1, half + out - 0.8)], top + 9, 4.4, c.light, { solid: false, each: 2.6 })
  }
  o.lay([0, 1, 2, 3].map((i) => at(i, half + out)), top + 9, c.light)
  turnedOn(o, u, w, [[half * 1.1, top + 9], [0, top + 9 + half * 0.36]], 4, c.accent, { from: PI / 4, to: PI * 2 + PI / 4, ribs: true })
  if (o.fine) o.k.solid([0, 1, 2, 3].map((i) => o.p(...at(i, half + post * 0.5))), low - 2, top + 9)
}
/** The corners of something with eight sides, one of which looks to the front. r: to its corners. */
export const eight = (u: number, w: number, r: number): Point[] => Array.from({ length: 8 }, (_, i): Point => { const a = PI / 8 + (i / 8) * PI * 2; return [u + cos(a) * r, w + sin(a) * r] })
