/**
 * What stands at each home: one landmark for every world in rules/lore/homes.ts, drawn around its own middle, with its front to +z. Few
 * faces, large shapes, and one idea each. Whoever makes a real town out of one of them takes its entry out of here.
 */
import * as T from 'three'
import type { Corner, Solid } from '@/engine/paint/solid'
import { bar } from '@/scene/space/surface'
import { paint, type Sign } from './kit'

type Block = { x: number; z: number; w: number; d: number; high: number }
/** Draws, and remembers what one would walk into. */
export class Mark {
  blocks: Block[] = []
  signs: Sign[] = []
  private paints = new Map<string, T.Color>()
  constructor(private q: Solid, private lit: Solid, readonly ground: string) {}
  private c(color: string) { let c = this.paints.get(color); if (!c) this.paints.set(color, (c = paint(color))); return c }
  private stop(x: number, y: number, z: number, w: number, d: number, high: number) { if (y < 5 && high > 1.4) this.blocks.push({ x, z, w, d, high }) }
  /** x and z are its middle, y its foot. */
  box(x: number, y: number, z: number, w: number, h: number, d: number, color: string, walk = false) {
    this.q.prism([[x - w / 2, z - d / 2], [x + w / 2, z - d / 2], [x + w / 2, z + d / 2], [x - w / 2, z + d / 2]], y, y + h, this.c(color))
    if (!walk) this.stop(x, y, z, w, d, y + h)
    return this
  }
  can(x: number, y: number, z: number, r: number, h: number, color: string, top = r, n = 16) {
    this.q.add(new T.CylinderGeometry(top, r, h, n).translate(x, y + h / 2, z), this.c(color), 40)
    this.stop(x, y, z, Math.max(r, top) * 1.7, Math.max(r, top) * 1.7, y + h)
    return this
  }
  orb(x: number, y: number, z: number, r: number, color: string, flat = 1, long = 1) {
    this.q.add(new T.SphereGeometry(r, 18, 12).scale(1, flat, long).translate(x, y, z), this.c(color), 60)
    this.stop(x, y - r * flat, z, r * 1.5, r * 1.5 * long, y + r * flat)
    return this
  }
  bar(a: Corner, b: Corner, thick: number, color: string) { bar(this.q, a, b, thick, this.c(color)); return this }
  /** Part of a ring that stands up. from, to: in turns, from the right and over the top. */
  arch(x: number, y: number, z: number, r: number, thick: number, color: string, from = 0, to = 0.5) {
    this.q.add(new T.TorusGeometry(r, thick, 10, 40, (to - from) * Math.PI * 2).rotateZ(from * Math.PI * 2).translate(x, y, z), this.c(color), 50)
    return this
  }
  /** Something that shines by itself. */
  glow(x: number, y: number, z: number, r: number, color: string, flat = 1) { this.lit.add(new T.SphereGeometry(r, 14, 9).scale(1, flat, 1).translate(x, y, z), this.c(color), 180); return this }
  shine(x: number, y: number, z: number, w: number, h: number, d: number, color: string) { this.lit.prism([[x - w / 2, z - d / 2], [x + w / 2, z - d / 2], [x + w / 2, z + d / 2], [x - w / 2, z + d / 2]], y, y + h, this.c(color), this.c(color), false); return this }
  /** A flat shape that stands up, by its corners seen from the front. */
  cut(corners: [x: number, y: number][], z: number, deep: number, color: string) {
    this.q.add(new T.ExtrudeGeometry(new T.Shape(corners.map(([x, y]) => new T.Vector2(x, y))), { depth: deep, bevelEnabled: false }).translate(0, 0, z - deep / 2), this.c(color), 30)
    return this
  }
  /** A flat piece of cloth or a board that lies however it likes, by its four corners in a ring. */
  slab(corners: [Corner, Corner, Corner, Corner], thick: number, color: string) {
    const g = new T.BoxGeometry(2, 1, 2)
    const p = g.getAttribute('position')
    for (let i = 0; i < p.count; i++) { const [x, y, z] = corners[p.getZ(i) < 0 ? (p.getX(i) < 0 ? 0 : 1) : p.getX(i) > 0 ? 2 : 3]; p.setXYZ(i, x, y - (p.getY(i) < 0 ? thick : 0), z) }
    // wound the other way around it would be lit from below
    const [u, w] = [[1, 0], [3, 0]].map(([i, k]) => new T.Vector3(...corners[i]).sub(new T.Vector3(...corners[k])))
    if (u.cross(w).y > 0) g.index!.array.reverse()
    g.computeVertexNormals()
    this.q.add(g, this.c(color), 40)
    return this
  }
  /** A flat shape that shines by itself, to the front. */
  sheen(corners: [x: number, y: number][], z: number, color: string) { this.lit.add(new T.ShapeGeometry(new T.Shape(corners.map(([x, y]) => new T.Vector2(x, y)))).translate(0, 0, z), this.c(color), 180); return this }
  word(text: string, x: number, y: number, z: number, high: number, ink = '#2b2a3a', more: Partial<Sign> = {}) { this.signs.push({ text, high, ink, at: [x, y, z], both: true, ...more }); return this }
  /** Something for each of so many. */
  each(n: number, what: (i: number, k: number) => void) { for (let i = 0; i < n; i++) what(i, n > 1 ? i / (n - 1) : 0); return this }
  /** A lamp post. */
  lamp(x: number, z: number, h: number, color = '#ffd98a', on = true) {
    this.can(x, 0, z, 0.5, h, INK, 0.3, 8).box(x, h, z, 2.6, 3.2, 2.6, INK, true)
    if (on) this.shine(x, h + 0.4, z, 2.8, 2.4, 2.8, color); else this.box(x, h + 0.4, z, 2.8, 2.4, 2.8, '#6b7280', true)
    return this
  }
  /** One of those doors. */
  door(x: number, z: number, w: number, h: number, frame: string, leaf: string, y = 0) {
    this.box(x - w / 2 - 0.8, y, z, 1.6, h + 1.6, 2.2, frame).box(x + w / 2 + 0.8, y, z, 1.6, h + 1.6, 2.2, frame).box(x, y + h, z, w + 3.2, 1.6, 2.2, frame, true).box(x, y, z, w, h, 0.8, leaf).orb(x + w * 0.36, y + h * 0.46, z + 0.8, Math.max(0.35, w * 0.045), GOLD)
    return this
  }
}
const [INK, CREAM, WOOD, DARKWOOD, GOLD, RED, TEAL, SLATE, WHITE, PLUM, LEAF, ORANGE, BRICK, STONE] = ['#2b2a3a', '#f3e6cc', '#a8743f', '#6d4a34', '#e8b93f', '#d2452f', '#2f8f8b', '#6f7a8c', '#fbf7ee', '#6d3f66', '#5f9a4a', '#e8843c', '#a8503f', '#9a948c']

export const MARKS: Record<string, (m: Mark) => void> = {
  // a quay for lamps: they come in to be cleaned, and nine stay dark on the top shelf
  vesper: (m) => {
    m.box(0, 0, -8, 96, 3, 26, DARKWOOD).box(0, 3, -16, 88, 46, 3, '#4a4258')
    m.each(4, (i) => { m.box(0, 9 + i * 10, -12, 84, 1, 7, WOOD, true); if (i < 3) m.each(14, (j) => m.shine(-39 + j * 6, 10 + i * 10, -12, 2.6, 4.6, 2.6, ['#ffd98a', '#ffb86a', '#fff0c0'][(i + j) % 3])) })
    m.each(9, (j) => m.box(-32 + j * 8, 40, -12, 2.8, 5, 2.8, '#59566a', true)).word('LAMPWHARF', 0, 54, -14, 9, '#ffe2a6')
    m.each(4, (i) => m.lamp(-42 + i * 28, 20, 15))
  },
  tuffet: (m) => {
    m.orb(0, 0, -20, 52, '#7fb457', 0.8).orb(-52, 0, -8, 26, '#8fc466', 0.75).orb(50, 0, -12, 30, '#8fc466', 0.7)
    m.each(17, (i) => { const [a, r] = [[-34, 6], [-20, 6], [-5, 8], [10, 6], [24, 6], [38, 5], [-28, 18], [-12, 20], [4, 20], [20, 19], [34, 15], [-20, 31], [-4, 33], [12, 32], [25, 28], [-9, 42], [6, 43]][i]; const z = -20 + Math.sqrt(Math.max(0, (1 - (r / 41.6) ** 2) * 2704 - a * a)); m.can(a, r - 2.2, z - 1, 2.6, 4.6, CREAM, 2.6).glow(a, r + 0.4, z + 0.7, 1.7, '#ffe08a') })
    m.door(0, 33, 7, 9, CREAM, RED).each(3, (i) => m.can(-14 + i * 15, 38 - Math.abs(i - 1) * 5, -24, 1.6, 9, BRICK))
  },
  // everybody has a stone here, by the order in which they had to get up
  scoria: (m) => {
    m.each(6, (i) => { m.box(0, i * 3.4, -10 - i * 9, 104 - i * 9, 3.4, 9, i % 2 ? '#d98b5c' : '#c87848'); m.each(11 - i, (j) => m.orb(-44 + i * 4 + (j * (88 - i * 8)) / (10 - i), 3.4 * i + 4, -10 - i * 9, 2, ['#7a3f30', '#93513a', '#b06a4a'][(i * 3 + j) % 3], 0.5)) })
    m.box(0, 20, -62, 60, 34, 3, '#f0d2a4', true).each(9, (i) => m.box(0, 24 + i * 3.1, -60, 50 - (i % 3) * 7, 0.8, 0.4, BRICK, true)).glow(0, 66, -64, 9, '#fff0b0')
  },
  karst: (m) => {
    m.orb(0, -8, -24, 40, '#8f857a', 0.7).box(-16, 0, 10, 7, 74, 8, '#4a3a34').box(16, 0, 10, 7, 74, 8, '#4a3a34').box(0, 74, 10, 46, 8, 10, '#4a3a34', true).box(0, 0, 9, 25, 74, 3, '#7a5236')
    m.each(7, (i) => m.box(0, 4 + i * 10.4, 11, 25, 1.4, 1, DARKWOOD, true)).box(0, 34, 13, 44, 5, 3, INK, true).each(3, (i) => m.can(-34 + i * 7, 0, 22, 3, 5, WOOD, 3, 10)).word('ASK TWICE', 0, 78, 15.3, 5, '#e8d2b0')
  },
  loam: (m) => {
    m.each(46, (i) => { const [a, r] = [i * 2.4, 14 + Math.sqrt(i) * 8.4]; m.can(Math.cos(a) * r, 0, Math.sin(a) * r - 14, 2 + (i % 4) * 0.7, 1.3 + (i % 3) * 0.6, '#a87a4c', undefined, 10) })
    m.each(11, (i) => { const a = Math.PI + (i / 10) * Math.PI; m.can(Math.cos(a) * 88, 0, Math.sin(a) * 66 - 22, 4.4, 40 + (i % 3) * 9, '#6b5238', 2.8, 9).orb(Math.cos(a) * 88, 50 + (i % 3) * 9, Math.sin(a) * 66 - 22, 19, i % 2 ? '#5f7a3a' : '#6f8a42', 0.6) }).can(0, 0, -14, 9, 4, '#8a5f3a', 9, 14)
  },
  hollin: (m) => {
    m.orb(0, -14, -24, 60, '#8fa05c', 0.5)
    m.each(9, (i) => { const [x, z] = [-44 + i * 11, -24 - Math.sin(i * 1.7) * 12]; const y = 16 - Math.abs(i - 4) * 3.6; m.can(x, y - 6, z, 3.4, 18, '#7a624a', 2.4, 9).orb(x, y + 19, z, 8 + (i % 3), ['#e8b04a', '#7fa84e', '#e79ab4', '#c4682f'][i % 4], 0.85).box(x, y - 1, z + 4, 9, 2, 5, '#8a7052', true) }).box(0, 15, 6, 22, 1.4, 4, WOOD, true)
  },
  brack: (m) => {
    m.box(0, 0, -20, 74, 5, 40, '#d8c4a4').box(0, 5, -22, 62, 3, 30, CREAM)
    m.each(6, (i) => m.can(-25 + i * 10, 8, -9, 2.2, 26, WHITE, 1.8)).box(0, 34, -20, 62, 4, 30, CREAM, true).cut([[-34, 38], [34, 38], [0, 54]], -8, 6, '#e8b8a0')
    m.orb(-14, 47, -4, 4, RED, 0.6).each(2, (i) => m.bar([-9 + i * 18, 42, -3], [-13 + i * 26, 48, -3], 1.6, RED)).orb(0, 42.5, -3, 5, RED, 0.6).box(0, 8, -18, 16, 9, 6, WOOD).word('LOWCOURT', 0, 36, -4.7, 3.4, INK).each(2, (i) => m.box(-37.2 + i * 74.4, 9, -20, 0.6, 1.2, 38, TEAL, true))
  },
  oriel: (m) => {
    m.each(12, (i) => m.box(0, i * 2.4, 14 - i * 5.4, 56 - i * 1.6, 2.4, 5.4, i % 2 ? '#f0c8b8' : '#e2a89c')).box(6, 2.3, 14, 5, 0.3, 3.4, '#8a4a58', true)
    m.each(2, (i) => m.can(-32 + i * 64, 0, -4, 3, 44, '#f6e4d4', 2.2).glow(-32 + i * 64, 48, -4, 5, i ? '#8fe0d8' : '#ff9ac0')).orb(0, 34, -56, 15, '#c87aa8', 1.1).each(6, (i) => m.bar([-9 + i * 3.6, 24, -52], [-16 + i * 6.4, 29, -40], 1.7, '#b0628f'))
  },
  sump: (m) => {
    m.each(3, (i) => { m.box(0, 2 + i * 17, -16, 94, 2, 12, DARKWOOD, i > 0); m.each(9, (j) => { const [x, y] = [-42 + j * 10.5, 4 + i * 17]; m.can(x, y, -16, 3.6, 10, ['#a8d8b8', '#c4e4b0', '#9accc4'][(i + j) % 3], 3.6, 12).can(x, y + 10, -16, 3.8, 1.6, ORANGE, 3.8, 12).orb(x, y + 3.6, -12.8, 1.5, ['#4f7a3a', '#7a9a3a'][(i + j) % 2], 1).bar([x, y + 3, -12.2], [x + 1.8, y + 1.4, -11.8], 0.6, '#4f7a3a') }) }).each(2, (i) => m.box(-49 + i * 98, 0, -16, 3, 58, 13, DARKWOOD)).word('PLEASE DO NOT TAP', 0, 57, -12, 5, CREAM, { under: '#3f5a3a' })
  },
  brine: (m) => {
    m.each(5, (i) => { const x = -44 + i * 22; m.box(x, 0, -18, 15, 58, 16, '#5a6a78'); m.each(8, (k) => m.box(x, 3 + k * 6.8, -9.6, 13, 4.8, 1, ['#d8d0b8', '#b8c4c0', '#c8b098', '#9ab0b8'][(i + k) % 4], true)) }).box(0, 58, -18, 112, 3, 22, SLATE, true).each(12, (i) => m.orb(-52 + i * 9.4, 54 - ((i * 7) % 5) * 8, -7, 0.9, '#9ad0e0', 1.6)).can(-20, 0, 12, 6, 2, TEAL, 7).box(24, 0, 10, 18, 7, 8, WOOD).bar([30, 7, -8], [36, 50, -10], 1, WOOD).bar([36, 7, -8], [42, 50, -10], 1, WOOD)
  },
  cochlea: (m) => {
    m.each(56, (i, k) => { const [a, r] = [i * 0.46, 34 - k * 25]; const [x, z] = [Math.sin(a) * r, Math.cos(a) * r - 24]; m.box(x, 0, z, 9 - k * 4, 1.2 + i * 1.05, 9 - k * 4, i % 2 ? '#7ab8ae' : '#5aa39a') }).orb(0, 66, -24, 7, '#f0a898', 1.2).arch(0, 66, -20, 11, 2.2, '#f0b8a8', -0.2, 0.6)
  },
  mere: (m) => {
    m.can(0, 0, -16, 40, 0.5, WHITE, 40, 40).each(5, (i) => m.arch(-20 + i * 10, 0.4, -16, 4 + i, 0.18, '#d8a0a0', 0, 0.5))
    m.each(2, (i) => { const s = i ? 1 : -1; m.can(s * 9, 0, -20, 0.8, 34, '#e87a8c', 0.8, 8).can(s * 13, 0, -20, 0.8, 34, '#e87a8c', 0.8, 8).orb(s * 11, 42, -20, 11, s > 0 ? '#f6b8c0' : WHITE, 0.8).bar([s * 7, 48, -18], [s * 6, 68, -17], 2.6, s > 0 ? '#f6b8c0' : WHITE).orb(s * 5.4, 70, -16, 4, s > 0 ? '#f6b8c0' : WHITE).bar([s * 4, 70, -14], [s * 0.6, 60, -12], 1.4, GOLD) })
  },
  nadir: (m) => {
    m.each(7, (i) => { const [x, h] = [-48 + i * 16, 24 + ((i * 5) % 7) * 6]; m.can(x, 0, -16 - (i % 2) * 14, 3, h, '#2a3350', 1.6, 9).bar([x, h, -16 - (i % 2) * 14], [x + 6, h + 7, -8 - (i % 2) * 14], 1, '#3a4668').glow(x + 7, h + 4, -7 - (i % 2) * 14, 3.4, ['#9af0d8', '#ffd98a', '#c4a8ff', '#8fd0ff'][i % 4]) }).orb(0, 4, -42, 26, '#39304f', 0.7, 1.4).each(9, (i) => m.glow(-20 + i * 5, 9, -8, 0.9, '#9af0d8'))
  },
  lugsend: (m) => {
    m.box(0, 0, -20, 44, 3, 34, STONE).box(0, 3, -20, 40, 26, 30, CREAM).cut([[-25, 29], [25, 29], [0, 48]], -20, 34, BRICK).door(0, -4.6, 7, 12, WOOD, TEAL, 3).each(4, (i) => m.shine([-13, 13, -13, 13][i], [9, 9, 20, 20][i], -4.9, 6, 7, 0.6, '#ffe2a0'))
    m.can(14, 40, -26, 2.4, 13, BRICK).each(2, (i) => m.bar([-26 + i * 52, 0, 0], [-26 + i * 52, 44, -40], 1.1, '#d8b070')).each(4, (i) => m.box(-36 + (i % 2) * 4, (i >> 1) * 5, 14, 6, 5, 5, WOOD)).box(34, 0, 14, 5, 7, 5, DARKWOOD).box(34, 7, 14, 4.4, 4.4, 4.4, '#cfe8ec', true).bar([33, 9, 14], [35.4, 9.6, 14], 0.4, GOLD)
  },
  drape: (m) => {
    m.each(6, (i) => m.can(-75 + i * 30, 0, -12, 0.9, 34, WOOD, 0.7, 8)).each(5, (i) => { const x = -75 + i * 30; m.bar([x, 33, -12], [x + 15, 29, -12], 0.4, i === 2 ? RED : INK).bar([x + 15, 29, -12], [x + 30, 33, -12], 0.4, i === 2 ? RED : INK); m.each(3, (j) => m.cut([[x + 4 + j * 8, 30], [x + 10 + j * 8, 29.6], [x + 11 + j * 8, 13 + ((i + j) % 3) * 3], [x + 7 + j * 8, 10 + ((i * j) % 4) * 2], [x + 3 + j * 8, 14]], -12, 0.7, ['#b8b4c4', '#d2453a', '#9aa4c0', '#e0d8d0'][(i + j) % 4])) })
  },
  mull: (m) => {
    m.box(0, 0, -20, 76, 34, 30, '#a8a4b0').box(0, 0, -4, 24, 24, 3, '#5a5468').box(0, 0, -2.2, 18, 21, 1, CREAM).each(5, (i) => m.can(-28 + i * 14, 34, -20, 8, 5 + (i % 2) * 3, '#c4b0b8', 7).arch(-28 + i * 14, 38 + (i % 2) * 3, -14, 5, 1.6, '#b89aa8', 0.1, 0.75)).word('AFTERWARD', 0, 28.6, -4.6, 5, INK).each(6, (i) => m.box(-33 + (i > 2 ? i + 1.7 : i) * 8.4, 8, -4.8, 4, 13, 0.6, '#6d6880', true))
  },
  dovecote: (m) => {
    m.box(0, 0, -20, 20, 46, 20, '#e6d2c4').box(0, 46, -20, 74, 5, 40, CREAM, true).box(0, 51, -24, 64, 26, 26, '#c8909c', true).box(0, 77, -24, 70, 3, 32, GOLD, true).each(9, (i) => m.shine(-28 + i * 7, 56, -10.8, 4, 16, 0.6, '#ffe8b0')).each(3, (i) => m.can(-22 + i * 22, 80, -24, 5, 9, '#c8909c', 0.4, 12)).each(2, (i) => m.box(-34 + i * 68, 51, -3, 1, 4, 5, WHITE, true)).box(14, 0, 4, 5, 8, 4, RED).box(14, 5, 6.2, 3.6, 0.7, 0.4, INK, true).each(10, (i) => m.box(-22 - i * 1.6, i * 4.6, -6 - i * 1.4, 9, 1, 3, STONE, i > 0))
  },
  gulletrow: (m) => {
    m.each(5, (i) => { const x = -52 + i * 26; m.box(x, 0, -22, 22, 32 + (i % 2) * 7, 20, ['#e0b84c', '#c08a3a'][i % 2]).door(x, -11, 6, 9, PLUM, ['#8a4a70', '#5a3058'][i % 2]).shine(x - 5, 18, -11.8, 5, 6, 0.5, '#ffe8a8').shine(x + 5, 18, -11.8, 5, 6, 0.5, '#ffe8a8') })
    m.can(0, 0, 8, 1.2, 52, INK, 1.2, 8).can(28, 0, 8, 1.2, 52, INK, 1.2, 8).box(14, 34, 8, 40, 18, 2, PLUM, true).word('NO VACANCY', 14, 43, 9.2, 11, '#ffd84a', { most: 36, both: false })
  },
  heft: (m) => {
    m.each(2, (i) => m.box(-26 + i * 52, 0, -16, 8, 62, 12, WOOD)).box(0, 62, -16, 66, 7, 14, DARKWOOD, true).can(0, 18, -16, 19, 30, '#c89a3c', 11, 24).orb(0, 48, -16, 11, '#c89a3c', 0.6).can(0, 15, -16, 21, 4, '#e0b450', 19, 24).orb(0, 13, -16, 5.4, '#e6dfe8', 0.9).bar([-20, 50, -8], [20, 26, 4], 0.7, CREAM).each(5, (i) => m.can(-46 + i * 3, 0, 8 - i * 5, 1.4, 3 + i, GOLD, 0.9, 10))
  },
  mandible: (m) => {
    const colors = [RED, TEAL, ORANGE, '#5a7a4a', '#d8b04a', PLUM]
    m.each(4, (r) => m.each(7 - r, (i) => m.box(-48 + r * 7 + i * 16, r * 9, -24 + (r % 2) * 3, 15, 9, 9, colors[(i * 2 + r) % 6], r > 0)))
    m.each(2, (i) => m.bar([28 + i * 14, 0, 6], [32 + i * 6, 70, 2], 2, GOLD)).bar([34, 70, 2], [-34, 62, 2], 2.2, GOLD).bar([-26, 62, 2], [-26, 40, 2], 0.5, INK).box(-26, 30, 2, 15, 9, 9, '#8a5a3a', true).box(-14, 27, -21, 4, 3, 2, ORANGE, true).orb(-14, 31, -20, 1.8, ORANGE)
  },
  tingle: (m) => {
    m.can(0, 0, -20, 34, 22, '#e87a9c', 30, 28).orb(0, 22, -20, 30, '#d8688c', 0.5).door(0, 13.4, 6, 10, INK, '#f4c0d0').each(16, (i) => { const a = (i / 16) * Math.PI * 2; m.orb(Math.sin(a) * 38, 1.4, Math.cos(a) * 38 - 20, 2.6, '#b84a74', 0.55) }).each(5, (i) => m.can(-60 + i * 30, 0, -56, 0.7, 50 + (i % 2) * 14, SLATE, 0.4, 8).glow(-60 + i * 30, 51 + (i % 2) * 14, -56, 2.2, '#c8a0ff')).word('QUIET ROOM', 0, 27, 14, 3, WHITE, { under: '#b84a74', both: false })
  },
  // a house that stands on its roof
  antipode: (m) => {
    m.cut([[-8, 0], [8, 0], [27, 18], [-27, 18]], -20, 34, BRICK).box(0, 18, -20, 40, 26, 30, CREAM, true).box(0, 44, -20, 48, 3, 38, LEAF, true).each(2, (i) => m.shine(-12 + i * 24, 27, -4.6, 6, 7, 0.6, '#ffe2a0')).box(0, 32, -4.6, 7, 12, 0.8, TEAL, true).can(14, 0, -26, 2.4, 10, BRICK).can(-19, 47, -14, 2, 9, WOOD, 1.4, 8).orb(-19, 60, -14, 7, LEAF).each(14, (i) => m.bar([-46 + i * 7, 4 + ((i * 11) % 9) * 5, 2 - (i % 3) * 6], [-46 + i * 7, 9 + ((i * 11) % 9) * 5, 2 - (i % 3) * 6], 0.35, '#5aa8d8'))
  },
  tilt: (m) => {
    m.each(9, (i) => { const [x, y] = [-60 + i * 15, 0.4 + i * 2.1]; m.box(x, 0, -16, 15, y, 22, i % 2 ? '#a8a08c' : '#989078'); const c = [RED, TEAL, GOLD, PLUM, LEAF, ORANGE, SLATE, BRICK, '#c87aa8'][i]; m.door(x, -20, 4 + (i % 3) * 2, 9 + (i % 4) * 3, CREAM, c, y) }).each(4, (i) => m.lamp(-52 + i * 34, 4, 18))
  },
  orrery: (m) => {
    m.cut([[-9, 0], [10, 0], [8, 30], [4, 47], [-3, 50], [-8, 34]], -16, 9, '#b8a88c').each(8, (i) => { const a = (i / 8) * Math.PI * 2 + 0.2; m.orb(Math.sin(a) * 26, 1.6, Math.cos(a) * 22 - 16, 3.4, '#a89a80', 0.6) }).box(-22, 0, 8, 12, 5, 8, WOOD).can(-22, 5, 8, 4, 3, WHITE).can(-22, 8, 8, 2.6, 2.4, '#f0a0b0')
    m.each(26, (i) => m.box(18 + i * 4.4, 0, 6 - i * 3.4, 2.6, 0.3, 1.6, '#8a7a4c', true)).each(3, (i) => m.bar([-3 + i * 2.6, 47, -16], [-14 + i * 14, 62, -16], 1.5, WHITE))
  },
  lee: (m) => {
    m.orb(0, -8, -30, 58, '#efe0c0', 0.55).each(90, (i) => { const a = i * 2.4; const r = Math.sqrt(i) * 5.4; const [x, z] = [Math.cos(a) * r, Math.sin(a) * r * 0.75]; const y = -8 + 31.9 * Math.sqrt(Math.max(0, 1 - (x * x + z * z) / 3364)); m.box(x, y, z - 30, 4.4, 0.5, 3, [WHITE, '#f4ead0', '#e0ecf0', '#f8d8c8'][i % 4], true) }).box(0, 24, -30, 5, 5, 5, WOOD, true).box(34, 0, 10, 8, 12, 6, RED).box(34, 8, 13.2, 5, 0.9, 0.4, INK, true).can(-32, 0, 6, 0.7, 44, WOOD, 0.5, 8).cut([[-32, 42], [-6, 38], [-8, 30], [-32, 32]], 6, 0.5, '#f0a868')
  },
  withy: (m) => {
    m.each(4, (i) => m.box(-60 + i * 40, 0, -18, 9, 40, 16, '#8a8478')).each(3, (i) => m.arch(-40 + i * 40, 26, -18, 16, 3.2, '#a09a8c')).box(0, 44, -18, 146, 5, 20, STONE, true).each(2, (i) => m.box(0, 49, -27.5 + i * 19, 146, 4, 1.4, '#a09a8c', true))
    // a table, and two chairs, on what is the floor to them
    m.each(3, (i) => { const x = -40 + i * 40; m.box(x, 38, -10, 8, 0.8, 6, WOOD, true).bar([x, 38.6, -10], [x, 43, -10], 1, DARKWOOD).can(x + 2, 36.6, -10, 0.7, 1.4, WHITE, 0.9, 8); m.box(x - 8, 38, -10, 4, 5.6, 4, TEAL, true).box(x + 8, 38, -10, 4, 5.6, 4, RED, true).glow(x, 33, -14, 1.6, '#ffe08a') })
  },
  halt: (m) => {
    m.box(0, 0, -14, 120, 3.4, 20, '#b8a490', true).each(6, (i) => m.can(-50 + i * 20, 3.4, -18, 0.8, 20, '#3f5a6a', 0.7, 8)).box(0, 23, -16, 116, 1.6, 22, BRICK, true).each(2, (i) => m.bar([-70, 0.6, 4 + i * 5], [70, 0.6, 4 + i * 5], 0.6, '#5a5a64')).each(18, (i) => m.box(-68 + i * 8, 0, 6.5, 2.6, 0.4, 9, DARKWOOD, true))
    m.can(0, 24, -14, 1, 10, INK, 1, 8).can(0, 33, -15, 8, 2, INK, 8, 24).word('LATE', 0, 38, -11, 4, INK).box(-30, 3.4, -20, 14, 4, 4, WOOD).box(30, 3.4, -20, 14, 4, 4, WOOD).word('4', 46, 17, -10, 7, WHITE, { under: '#2f4a6a' })
  },
  mortmain: (m) => {
    m.each(2, (i) => m.box(-11 + i * 22, 0, 14, 5, 22, 5, '#5a5668').orb(-11 + i * 22, 24, 14, 3.2, STONE)).arch(0, 20, 14, 11, 0.9, INK).each(64, (i) => { const [x, z] = [-42 + (i % 8) * 12, -6 - (i >> 3) * 8]; m.can(x + ((i * 7) % 5) - 2, 0, z, 0.4, 3 + (i % 3), LEAF, 0.4, 6).orb(x + ((i * 7) % 5) - 2, 4 + (i % 3), z, 1.7, ['#f0a0b8', '#f8e0a0', WHITE, '#c8a8e0', '#f0b070'][i % 5], 0.8) }).can(0, 0, -76, 3, 34, '#6a5a50', 2, 9).orb(0, 42, -76, 15, '#8a9a70', 0.7).orb(9, 30, -62, 1.3, INK, 1, 1.5)
  },
  ansel: (m) => {
    m.each(40, (i) => { const s = i % 2 ? 1 : -1; const h = 26 + ((i * 7) % 11) * 2.6; const [x, z] = [s * (14 + (i >> 1) * 3), -14 - ((i * 5) % 7) * 4]; m.bar([x, 0, z], [x + s * 2, h, z], 0.9, ['#a8b85a', '#8fa04c', '#c4b870'][i % 3]).orb(x + s * 2, h, z, 1.5, '#8a5f3a', 2.6) })
    m.box(-9, 0, -14, 3, 24, 3, WOOD).box(9, 0, -14, 3, 24, 3, WOOD).box(0, 24, -14, 26, 3, 4, '#d8809a', true).bar([-7.4, 0, -14], [-7.4, 18, -8], 0.5, WOOD).cut([[-7, 0.6], [3, 0.6], [3, 18], [-7, 18]], -24, 1, '#e8a0b0').word('AFTER YOU', 0, 30, -13, 4, '#5a6a2c')
  },
  linger: (m) => {
    m.each(9, (i) => { const [z, k] = [8 - i * 11, 1 - i * 0.055]; m.box(-15 * k, 0, z, 2, 30 * k, 3, '#6f9a80').box(15 * k, 0, z, 2, 30 * k, 3, '#6f9a80').box(0, 30 * k, z, 32 * k, 2, 3, '#5a8068', true); if (i % 2) m.box(-13.6 * k, 0, z + 5, 0.6, 12 * k, 6, DARKWOOD).box(13.6 * k, 0, z + 5, 0.6, 12 * k, 6, DARKWOOD) }).shine(0, 6, -92, 12, 14, 0.5, '#fff6d0').box(0, 12.6, -91.4, 13, 0.7, 0.7, WHITE, true).box(0, 6, -91.4, 0.7, 14, 0.7, WHITE, true).box(5, 0, -84, 4, 4, 4, WOOD).each(12, (i) => m.box(-10 + (i % 2) * 2, i * 1.3, 4, 5, 1.2, 4, CREAM))
  },
  pinch: (m) => {
    const colors = ['#8f9ad0', RED, GOLD, TEAL, '#f0a0b0', LEAF, ORANGE]
    m.each(13, (i) => { const a = Math.PI * (0.08 + (i / 12) * 0.84); const [x, z] = [Math.cos(a) * 58, -Math.sin(a) * 50 + 14]; m.box(x, 0, z, 10, 4.4, 6, i % 2 ? WOOD : DARKWOOD).box(x, 13, z, 13, 1.2, 9, colors[i % 7], true).each(2, (k) => m.can(x - 5 + k * 10, 4.4, z, 0.4, 9, INK, 0.4, 6)).orb(x - 2.4, 5.8, z, 1.5, colors[(i + 3) % 7]).box(x + 2.4, 4.4, z, 2.4, 2, 2.4, colors[(i + 5) % 7], true) })
    m.each(2, (i) => m.box(-9 + i * 18, 0, -42, 4, 28, 4, '#8f9ad0')).box(0, 28, -42, 26, 5, 5, '#7f8cc0', true).word('SECOND ENTRANCE', 0, 30.6, -39.3, 3.2, WHITE, { most: 23 }).can(0, 33, -42, 7, 1, INK, 7, 20).can(0, 34, -42, 4.6, 9, INK, 5.2, 20).can(0, 34.6, -42, 5, 1.8, RED, 5, 20)
  },
  hexham: (m) => {
    m.box(0, 0, -30, 90, 26, 32, '#8a4f3c').each(6, (i) => m.cut([[-45 + i * 15, 26], [-30 + i * 15, 26], [-45 + i * 15, 36]], -30, 32, '#6d3f33').shine(-37.5 + i * 15, 10, -13.6, 9, 8, 0.6, '#ffd07a')).each(3, (i) => m.can(-30 + i * 30, 26, -38, 4.4, 40 + (i % 2) * 12, '#a8604a', 3.2).can(-30 + i * 30, 60 + (i % 2) * 12, -38, 3.8, 3, GOLD, 3.8))
    m.can(0, 0, 4, 1.4, 24, INK, 1.4, 10).can(0, 23, 2.8, 8, 2.4, GOLD, 8, 6).word('6', 0, 24.4, 6, 9, INK).box(-13, 0, -13, 8, 14, 1, '#3f7ac0').box(13, 9, -13.2, 6, 1, 0.6, GOLD, true).box(13, 11, -13.2, 6, 1, 0.6, GOLD, true)
  },
  tuck: (m) => {
    m.box(0, 5, -34, 9, 1.4, 104, WHITE, true).each(8, (i) => m.box(0, 0, 14 - i * 14, 5, 5, 2, WOOD)).each(26, (i) => { const [s, z] = [i % 2 ? 1 : -1, 15 - (i >> 1) * 7.8]; m.box(s * 8, 0, z, 3.4, 4, 3.4, i === 0 ? GOLD : DARKWOOD).box(s * 9.6, 4, z, 0.6, 5, 3.4, i === 0 ? GOLD : DARKWOOD, true).can(s * 2.8, 6.4, z, 1.6, 0.4, i === 0 ? WHITE : '#c8dce8', 1.9, 12) }).box(-4.7, 0, -34, 0.3, 5.2, 104, WHITE).box(4.7, 0, -34, 0.3, 5.2, 104, WHITE)
    m.each(5, (i) => m.can(0, 6.4, 6 - i * 18, 3, 3.4, ['#c87a3c', TEAL][i % 2], 3.6, 14)).each(2, (i) => m.can(-34 + i * 68, 0, -40, 14, 14, '#4a4a58', 16, 20).orb(-34 + i * 68, 14, -40, 15, i ? '#e0a050' : '#a8c070', 0.2))
  },
  focus: (m) => {
    m.can(0, 0, -22, 11, 58, '#c4c8a8', 7).each(4, (i) => m.can(0, 6 + i * 13, -22, 11.2 - i * 0.9, 4, ['#d2453a', '#6fa84e'][i % 2], 10.9 - i * 0.9)).can(0, 58, -22, 13, 2, SLATE, 13).orb(0, 73, -22, 13, WHITE).glow(0, 73, -11, 6.4, '#8fd0ff', 1).orb(0, 73, -5.6, 3, INK).each(2, (i) => m.bar([-9 + i * 18, 60, -14], [-22 + i * 44, 76, -10], 2.6, '#6fa84e'))
  },
  tether: (m) => {
    m.can(0, 0, -16, 4, 14, '#8a7a94', 3).arch(0, 15, -16, 3.4, 0.8, GOLD, 0, 1).each(8, (i) => { const a = (i / 8) * Math.PI * 2; m.orb(Math.sin(a) * 13, 1, Math.cos(a) * 11 - 16, 1.8, '#a8a0b8', 0.7) })
    m.each(9, (i) => { const [x, y, z] = [-52 + i * 13, 36 + ((i * 5) % 7) * 9, -30 - (i % 3) * 16]; m.orb(x, y, z, 5 + (i % 3) * 1.6, ['#f0a0b8', '#f8c880', '#b8a0e0', '#90c8d8'][i % 4], 1.1).bar([x, y - 6, z], [x * 0.1, 14, -16], 0.18, CREAM) })
  },
  rookery: (m) => {
    m.each(3, (i) => { const y = i * 24; m.can(0, y, -20, 26 - i * 6, 9, '#8a6a4c', 30 - i * 6, 18); m.each(16, (j) => { const a = (j / 16) * Math.PI * 2; const r = 28 - i * 6; m.bar([Math.sin(a) * r, y + 2, Math.cos(a) * r - 20], [Math.sin(a + 0.7) * (r + 3), y + 9, Math.cos(a + 0.7) * (r + 3) - 20], 1, ['#6d5038', '#a5825c'][j % 2]) }); if (i < 2) m.can(0, y + 9, -20, 6, 15, '#6d5a4c', 5, 10) }).each(3, (i) => m.orb(-6 + i * 6, 60, -18, 4, ['#d8dce4', '#c4c8d4'][i % 2], 1.3)).box(0, 14, 10, 10, 7, 0.6, WHITE, true).each(3, (i) => m.box(0, 16 + i * 1.6, 10.5, 7, 0.4, 0.2, SLATE, true))
  },
  drip: (m) => {
    m.box(-22, 36, -20, 62, 13, 13, '#b8c0c4', true).can(-46, 0, -20, 9, 48, '#a4b0b8', 9).can(8, 22, -20, 6.4, 14, '#b8c0c4', 6.4).can(-14, 49, -20, 3, 10, '#a4b0b8', 3).box(-14, 59, -20, 34, 4, 5, RED, true).orb(-31, 61, -20, 3.4, RED).orb(3, 61, -20, 3.4, RED).glow(8, 13, -20, 4, '#a8f080', 1.5).can(8, 0, -20, 19, 1.4, '#8fd060', 19, 26).can(8, 1.4, -20, 9, 0.6, '#b8f088', 9, 20)
  },
  lint: (m) => {
    m.each(4, (i) => m.can([-50, 50, -50, 50][i], 0, [6, 6, -60, -60][i], 4.4, 74, DARKWOOD, 3.4, 10)).box(0, 74, -27, 116, 6, 80, '#8a5f3e', true).each(7, (i) => m.box(-48 + i * 16, 71, -27, 7, 3, 76, '#a87a50', true)).each(5, (i) => m.orb(-30 + i * 15, 2, -24 - (i % 2) * 8, 9 + (i % 3) * 2, ['#e0c088', '#c8a068', '#d8b078'][i % 3], 0.7)).each(12, (i) => m.box(-34 + i * 6, 0, 0 - ((i * 5) % 4) * 3, 2.6, 2.2, 2.6, ['#e8d0a0', '#d0a868'][i % 2], true)).can(26, 0, 4, 5, 1.4, RED, 5, 18)
  },
  sidelong: (m) => {
    m.each(13, (i) => { const [x, z, r] = [-58 + i * 9.6, -14 - ((i * 7) % 5) * 9, 6 + ((i * 3) % 4) * 1.6]; const c = ['#f0a8b0', '#a8d8d0', '#f0d890', '#b8b0e0', '#f0c0a0'][i % 5]; m.orb(x, r * 0.5, z, r, c, 0.46).bar([x - r, r * 0.5, z + r * 0.2], [x + r, r * 0.5, z + r * 0.2], 0.4, INK) }).can(0, 0, 6, 0.8, 16, WOOD, 0.8, 8).word('10 TILL 4', 0, 17, 6.6, 4.4, INK, { under: WHITE }).cut([[-14, 11], [-6, 11], [-6, 9.4], [-4, 12.4], [-6, 15.4], [-6, 13.8], [-14, 13.8]].map(([x, y]) => [-x - 18, y] as [number, number]), 6, 0.6, RED)
  },
  tailback: (m) => {
    m.box(0, 0, -30, 26, 0.3, 120, '#6a6670', true).each(8, (i) => m.box(0, 0.3, 20 - i * 14, 1, 0.1, 6, WHITE, true)).each(9, (i) => { const [s, z] = [i % 2 ? 6.4 : -6.4, 14 - i * 12]; m.orb(s, 4, z, 4.6, ['#c8a060', '#a8b8c8', '#c88a7a', '#90a878'][i % 4], 0.95).box(s, 0.3, z, 6, 2, 9, '#b8a078').box(s + 1, 7, z, 1.6, 3.4, 1.6, BRICK, true).shine(s, 4, z + 4.4, 1.6, 1.8, 0.4, '#ffe08a') })
    m.can(22, 0, -8, 1, 26, WOOD, 0.8, 8).cut([[22, 21], [44, 21], [48, 24], [44, 27], [22, 27]], -8, 1, CREAM).word('NEARLY', 33, 24, -7.2, 4, INK)
  },
  ditto: (m) => {
    m.box(-14, 0, -22, 28, 28, 26, '#e0a0b8').box(14, 0, -22, 28, 28, 26, '#a0c890').cut([[-30, 28], [0, 28], [0, 46]], -22, 30, PLUM).cut([[0, 28], [30, 28], [0, 46]], -22, 30, '#4a7a48').door(-14, -8, 6, 11, WHITE, PLUM).door(14, -8, 6, 11, WHITE, '#4a7a48').box(0, 0, 4, 1.6, 9, 26, BRICK).each(2, (i) => m.shine(-22 + i * 44, 16, -8.6, 5, 6, 0.5, '#ffe6a0')).can(-20, 40, -26, 2, 10, BRICK, 2, 8).can(20, 40, -26, 2, 10, BRICK, 2, 8)
  },
  matinee: (m) => {
    m.box(0, 8, -54, 90, 48, 2, '#5a3048', true).shine(0, 12, -52.8, 80, 40, 0.4, '#f4ead0').box(-46, 0, -54, 4, 60, 6, BRICK).box(46, 0, -54, 4, 60, 6, BRICK).each(4, (r) => m.each(9, (i) => { const [x, z] = [-36 + i * 9 + (r % 2) * 2, -30 + r * 10]; m.box(x, 0, z, 6.4, 3.4, 5, '#b83a4a').box(x, 3.4, z + 2.2, 6.4, 5, 1, '#d2505c', true) })).box(0, 18, -52.4, 14, 34, 0.4, '#4a3a52', true).orb(0, 50, -52, 6, '#4a3a52', 1, 0.1).can(-52, 0, 10, 3, 7, WHITE, 4, 12).orb(-52, 8, 10, 4.4, '#f8e8b0', 0.6)
  },
  rung: (m) => {
    m.each(5, (i) => m.box(0, i * 17, -26, 78, 1.8, 14, WOOD, i > 0)).each(3, (i) => m.box(-39 + i * 39, 0, -26, 2.4, 84, 14, DARKWOOD)).each(16, (i) => { const [r, c] = [i >> 2, i % 4]; const x = [-31, -16, 10, 28][c]; if (r > 2 || c !== 1) m.can(x, r * 17 + 1.8, -24, 4 + (i % 3), 6 + ((i * 5) % 4) * 2, ['#d8e0d0', '#c8a0c0', TEAL, '#e0c078'][(i * 3) % 4], 3.4 + (i % 2) * 2, 12) }).each(3, (i) => m.can(-14 + i * 10, 70, -22, 4.4, 0.8, WHITE, 5, 16)).bar([30, 0, 4], [30, 84, -18], 1, GOLD).bar([37, 0, 4], [37, 84, -18], 1, GOLD).each(13, (i) => m.bar([30, 4 + i * 6.2, 3 - i * 1.63], [37, 4 + i * 6.2, 3 - i * 1.63], 0.7, GOLD))
  },
  hoop: (m) => { m.arch(0, 34, -18, 30, 5, '#8fc0a0', 0, 1).box(0, 0, -18, 26, 6, 14, '#6fa088').each(12, (i) => { const a = (i / 12) * Math.PI * 2; m.orb(Math.cos(a) * 30, 34 + Math.sin(a) * 30, -12.4, 1.9, CREAM, 1, 0.5) }).can(0, 6, -18, 5, 4, STONE, 5, 14).each(2, (i) => m.bar([-5 + i * 10, 8, -18], [-5 + i * 10, 17, -18], 0.7, WOOD)).bar([-6, 17, -18], [6, 17, -18], 1, WOOD).bar([0, 17, -18], [0, 12, -18], 0.3, INK) },
  basin: (m) => {
    m.can(0, 7, -24, 28, 28, '#c0683c', 34, 28).can(0, 34, -24, 36, 3, '#d8804c', 36, 28).orb(0, 36, -24, 32, '#e8b860', 0.12).each(8, (i) => m.orb(Math.cos(i * 2.2) * (8 + i * 2.4), 40, Math.sin(i * 2.2) * (8 + i * 2) - 24, 3.4, ['#d2453a', '#8fb04a', '#f4e0a0', '#e8843c'][i % 4], 0.6)).bar([12, 38, -20], [34, 78, -8], 2.4, WOOD).each(7, (i) => { const a = (i / 7) * Math.PI * 2; m.can(Math.sin(a) * 22, 0, Math.cos(a) * 22 - 24, 2.4, 8, DARKWOOD, 2.4, 8) }).glow(0, 3, -24, 12, '#ff9a4a', 0.4)
  },
  tierce: (m) => { m.can(0, 0, -18, 11, 3.6, '#a8c4d8', 11, 3).can(0, 3.6, -18, 2, 1, GOLD).each(3, (i) => { const a = (i / 3) * Math.PI * 2 + Math.PI / 3; const [x, z] = [Math.sin(a) * 27, Math.cos(a) * 25 - 18]; const c = ['#e87a7a', '#7ab0e8', '#e8c87a'][i]; m.can(x, 0, z, 8, 5, WHITE, 8, 6).can(x, 5, z, 2.4, 26, '#d8e8f0', 1.6, 6).cut([[x, 30], [x + 13, 27], [x, 22]], z, 0.6, c) }).each(14, (i) => m.box(-46 + i * 7, 0, -52, 5.4, 11, 3, i === 9 ? '#c8d8e4' : '#90a8bc')) },
  ledge: (m) => {
    const c = ['#a49a8e', '#8f867c', '#b4a898']
    m.orb(4, 9, -22, 17, c[0], 0.62).orb(2, 24, -22, 13, c[1], 0.62).orb(5, 36, -22, 10.4, c[2], 0.62).orb(3, 45.6, -22, 8, c[0], 0.62).orb(4.6, 53, -22, 6, c[1], 0.62).orb(3.8, 58.8, -22, 4.4, c[2], 0.62).orb(4.2, 63, -22, 3, c[0], 0.62)
    m.can(-9, 0, -22, 14, 0.25, '#7a7068', 14, 20).each(5, (i) => m.box(-62 + i * 7, 0, -40 + i * 3, 22, 26 - i * 5, 12, ['#b0a494', '#9c9080'][i % 2])).each(3, (i) => m.bar([-20 + i * 2, 0.3, 4 - i], [22 + i * 2, 0.3, 4 - i], 0.4, CREAM))
  },
  hum: (m) => { m.each(4, (i) => m.box([-11, 11, -11, 11][i], 0, [-32, -32, -10, -10][i], 2, 116, 2, '#5a5f78')).each(10, (i) => m.box(0, i * 12.6 + 12, -32, 24, 1, 1, SLATE, true).box(-11, i * 12.6 + 12, -21, 1, 1, 22, SLATE, true).box(11, i * 12.6 + 12, -21, 1, 1, 22, SLATE, true)).box(0, 44, -21, 18, 17, 18, GOLD, true).shine(-4, 47, -11.8, 6, 11, 0.4, '#fff4c8').shine(4, 47, -11.8, 6, 11, 0.4, '#fff4c8').bar([0, 61, -21], [0, 116, -21], 0.6, INK).box(0, 0, -21, 20, 1.6, 20, '#e8c040', true).box(-32, 0, -18, 12, 20, 9, TEAL).shine(-33.4, 7, -13.2, 7, 10, 0.5, '#d8f4ff').box(32, 0, -18, 12, 20, 9, '#c84a5a').shine(30.6, 7, -13.2, 7, 10, 0.5, '#ffe8c8').word('0', 0, 20, -9, 6, WHITE, { under: INK }) },
  crate: (m) => { m.each(15, (i) => { const [r, c] = i < 5 ? [0, i] : i < 9 ? [1, i - 5] : i < 12 ? [2, i - 9] : i < 14 ? [3, i - 12] : [4, 0]; const [x, y] = [-40 + r * 10 + c * 20, r * 17]; m.box(x, y, -26 - (i % 3) * 2, 18, 17, 18, ['#d0a468', '#c09050', '#dcb880'][i % 3], r > 0).box(x, y + 7.6, -16.8 - (i % 3) * 2, 18.2, 1.6, 0.5, '#f0dca8', true) }).cut([[-3, 72], [-3, 80], [-6, 80], [0, 86], [6, 80], [3, 80], [3, 72]].map(([x, y]) => [x, y - 6 + 0] as [number, number]), -14, 0.4, RED).word('THIS WAY UP', 0, 12, -15.4, 3.4, RED, { both: false }).each(6, (i) => m.can(-30 + i * 7, 0, 6 + (i % 2) * 5, 1.2, 1, SLATE, 1.2, 6)) },
  outtray: (m) => { m.cut([[-44, 0], [44, 0], [44, 62], [30, 76], [-44, 76]], -26, 1.2, WHITE).cut([[30, 76], [30, 62], [44, 62]], -25, 1.4, '#d8dce0').each(9, (i) => m.box(-3 - (i % 3) * 5, 62 - i * 6, -25.2, 66 - (i % 3) * 10, 0.9, 0.3, i === 4 ? RED : '#8fa4b8', true)).bar([-36, 2, -25], [-36, 74, -25], 0.4, '#e89090').box(0, 0, 0, 40, 3, 16, SLATE).each(3, (i) => m.box(0, 3 + i * 0.8, 0, 36, 0.6, 13, i % 2 ? CREAM : WHITE, true)).bar([24, 1, 10], [48, 3, 2], 1.6, GOLD) },
  sill: (m) => { m.box(0, 0, -20, 92, 7, 20, WHITE).each(3, (i) => m.box(-42 + i * 42, 7, -20, 4, 92, 5, WHITE)).each(3, (i) => m.box(0, 7 + i * 44, -20, 88, 4, 5, WHITE, true)).glow(16, 74, -60, 13, '#fff0a0').each(4, (i) => { const x = -32 + i * 21; m.can(x, 7, -14, 3.4, 6, '#c8683c', 4.4, 12).bar([x, 13, -14], [x + 1, 26 + (i % 2) * 6, -15], 0.9, LEAF); m.each(8, (k) => m.orb(x + 1 + Math.cos(k * 0.785) * 4.2, 28 + (i % 2) * 6 + Math.sin(k * 0.785) * 4.2, -14, 2.2, ['#f0a0b8', '#f8d060', '#e87a5a', '#c0a0e8'][i], 1, 0.4)); m.orb(x + 1, 28 + (i % 2) * 6, -13.4, 2.8, '#8a5a30', 1, 0.5) }) },
  divan: (m) => { const c = '#a8485c'; m.each(4, (i) => m.can([-32, 32, -32, 32][i], 0, [2, 2, -46, -46][i], 3, 11, DARKWOOD, 3.6, 10)).box(0, 11, -22, 74, 14, 56, c, true).box(0, 25, -18, 60, 8, 46, '#c8687a', true).box(0, 25, -46, 74, 52, 10, c, true).box(-36, 25, -20, 12, 18, 54, c, true).box(36, 25, -20, 12, 18, 54, c, true).orb(-36, 44, 6, 7, '#c8687a').orb(36, 44, 6, 7, '#c8687a').each(6, (i) => m.orb(-20 + (i % 3) * 20, 48 + (i > 2 ? 16 : 0), -40.6, 1.8, GOLD, 1, 0.5)).cut([[-9, 33], [9, 33], [11, 48], [-11, 48]], -38, 4, '#e8c878').box(0, 0, 14, 50, 0.4, 14, '#c89a5a', true) },
  drawer: (m) => { m.each(8, (i) => { const x = -52.5 + i * 15; const h = [52, 40, 60, 0, 46, 34, 56, 44][i]; const z = -22 - (i % 2) * 12; if (!h) return void m.can(x, 0, z, 6, 0.6, '#8a8494', 6, 18); m.can(x, 0, z, 6.4, 3, GOLD, 7.4, 16).can(x, 3, z, 4, h, ['#f4e8d0', '#e8b0a8', '#c8d8c0'][i % 3], 4, 16).bar([x, h + 3, z], [x + 0.4, h + 5, z], 0.5, INK).glow(x, h + 8, z, 1.9, '#ffd070', 1.8) }).each(5, (i) => m.bar([-40 + i * 16, 0.4, 6 + (i % 2) * 5], [-26 + i * 16, 0.4, 10 - (i % 2) * 6], 0.6, '#d8c8a0')) },
  porthole: (m) => { const [a, b] = ['#e88ab0', '#c86a94']; m.box(0, 0, -24, 48, 26, 26, a).each(4, (i) => { const [x, z] = [[-26, 26, -26, 26][i], [-10, -10, -38, -38][i]]; m.can(x, 0, z, 8, 40, b, 7.4, 14).can(x, 40, z, 9.4, 13, '#6a9ae0', 0.4, 14) }).can(0, 26, -26, 9, 28, a, 8.4, 14).can(0, 54, -26, 11, 15, '#f0c050', 0.4, 14).arch(0, 0, -10.6, 6.6, 1.2, WHITE).box(0, 0, -11, 11, 6, 1, INK).each(6, (i) => m.orb(-42 + i * 2.6, 12 + i * 9, -2, 1 + (i % 3) * 0.7, '#d8f4f8')).each(5, (i) => m.bar([40 + i * 4, 0, -12 - i * 5], [44 + i * 3, 26 + i * 4, -10 - i * 5], 1.4, '#5aa86a')).box(-34, 0, 8, 9, 5, 6, DARKWOOD).box(-34, 5, 6, 9, 4, 2, GOLD, true) },
  westerly: (m) => { m.each(26, (i) => { const [x, z] = [-56 + ((i * 17) % 112), -14 - ((i * 11) % 60)]; const [y, dx] = [56 + ((i * 7) % 9) * 6, 12]; m.can(x, 0, z, 0.5, 2.4, WOOD, 0.4, 6).bar([x, 2, z], [x + dx, y, z - 8], 0.16, CREAM); const c = [RED, GOLD, TEAL, '#f0a0b8', '#8f9ad0'][i % 5]; m.cut([[x + dx, y - 6], [x + dx + 5, y + 1], [x + dx, y + 6], [x + dx - 5, y + 1]], z - 8, 0.4, c).bar([x + dx, y - 6, z - 8], [x + dx - 3, y - 13, z - 8], 0.5, c) }) },
  incline: (m) => { m.each(14, (i) => m.box(0, 0, -62 + i * 6, 26, 70 - i * 5, 6, i % 2 ? '#c8a070' : '#b88c5c')).each(14, (i) => m.box(0, 70 - i * 5, -62 + i * 6, 1.4, 0.3, 3, WHITE, true)).can(-20, 0, 12, 0.8, 18, WOOD, 0.8, 8).cut([[-29, 13], [-11, 13], [-20, 28]], 12, 0.8, GOLD).word('!', -20, 18.4, 12.7, 9, INK).each(5, (i) => m.can(22 + (i % 2) * 4, i * 2.4, 6, 4, 2.4, '#3a3a44', 4, 16)).arch(0, 84, -62, 10, 3, '#3a3a44', 0, 1).can(0, 78.4, -63, 3, 0.1, GOLD) },
  halloway: (m) => { m.box(0, 0, -20, 30, 1.6, 14, STONE, true).box(0, 1.6, -22, 20, 1.6, 10, CREAM, true).door(0, -24, 9, 18, WHITE, '#2f5a48', 3.2).each(2, (i) => m.can(-9 + i * 18, 3.2, -22, 1.4, 20, WHITE, 1.2)).cut([[-13, 24], [13, 24], [0, 32]], -23, 5, WHITE).box(0, 0, -46, 34, 5.6, 8, WHITE).each(12, (i) => m.box(-14 + (i % 6) * 5.6, 0, -53 + (i > 5 ? 14 : 0), 3, 7, 3, DARKWOOD)).each(6, (i) => m.can(-14 + i * 5.6, 5.6, -46, 0.3, 3.4, GOLD, 0.3, 6).glow(-14 + i * 5.6, 9.8, -46, 0.5, '#ffd880', 1.6)).each(2, (i) => m.orb(-24 + i * 48, 5, -16, 6, LEAF, 1.1)).box(0, 0, -11, 7, 0.3, 4, BRICK, true) },
  fallow: (m) => {
    m.each(7, (i) => { const [x, z, k] = [-66 + i * 22, -26 - (i % 2) * 9, 1 + (i % 3) * 0.14]; const c = ['#a85a38', '#8f6a4a', '#b87848'][i % 3]; m.box(x, 4 * k, z, 15 * k, 15 * k, 11 * k, c).box(x, 19 * k, z + 1, 9 * k, 7 * k, 8 * k, '#8a4c34', true).shine(x - 2 * k, 22 * k, z + 5.2 * k, 1.6, 1.6, 0.4, '#ffe08a').shine(x + 2 * k, 22 * k, z + 5.2 * k, 1.6, 1.6, 0.4, '#ffe08a').each(2, (s) => m.box(x + (s ? 5 : -5) * k, 0, z + 11 * k, 4.6 * k, 5 * k, 14 * k, '#7a4a38').box(x + (s ? 9.4 : -9.4) * k, 5 * k, z + 2, 3.4 * k, 11 * k, 4 * k, '#7a4a38', true)).can(x + 4 * k, 24 * k, z - 3, 1.6, 9 * k, SLATE, 1.4, 8) })
    m.each(54, (i) => { const [x, z] = [-78 + ((i * 29) % 156), 2 - ((i * 13) % 26)]; m.bar([x, 0, z], [x, 2.4, z], 0.25, LEAF).orb(x, 2.7, z, 0.8, i % 4 ? WHITE : '#f0b0c0', 0.6).orb(x, 3, z, 0.34, GOLD) })
  },
  whereabouts: (m) => { m.can(0, 0, -16, 7, 1.4, DARKWOOD, 6).can(0, 1.4, -16, 1.4, 40, WOOD, 1.1, 10).orb(0, 42, -16, 2.4, WOOD).each(6, (i) => { const a = (i / 6) * Math.PI * 2; const [x, z, y] = [Math.sin(a) * 8, Math.cos(a) * 8 - 16, 36 - (i % 2) * 11]; m.bar([0, y - 4, -16], [x, y, z], 1, WOOD); if (i !== 2) m.can(x, y, z, 5, 0.7, [INK, '#8a5a3a', SLATE, RED, PLUM, '#4a6a4a'][i], 5, 16).can(x, y + 0.7, z, 3, 4.4, [INK, '#8a5a3a', SLATE, RED, PLUM, '#4a6a4a'][i], 3, 16) }).each(5, (i) => m.box(10 + i * 5, 0, 2 + i * 4, 1.6, 0.2, 3, '#8a867e', true)) },
}
