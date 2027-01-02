/** What stands around the hall on the last evening: everybody's ships, none of them straight, and the gate that the Office has brought along to be shut. Seen from the ice (set.ts), and through the window (sameroom.ts). */
import * as T from 'three'
import type { Point } from '@/rules/home/plan'
import { type Draw, paint } from '@/scene/kit/kit'
import { bar, thing } from '@/scene/space/surface'
import { sheet } from './parts'

const { sin, cos, PI } = Math
const [RED, GREEN, LAMP, CREAM, LILAC, INK, DOME] = ['#c9542f', '#2f8f8c', '#ffd27a', '#f1e4c8', '#8a76c4', '#23202b', '#ffe0a0'].map(paint)
/** Where each of them is, how long it is from the middle on, and which way it ended up. */
export const SHIPS: [x: number, z: number, r: number, turn: number, c: T.Color][] = [[62, 30, 9, 0.5, RED], [76, 46, 12, 1.9, GREEN], [54, 48, 6, -0.7, LAMP], [92, 24, 15, 1.1, CREAM], [70, 4, 7, 2.6, LILAC], [60, -30, 10, 0.2, GREEN], [84, -44, 13, 1.5, RED]]
/** light: how much of their color is left at this hour, from 0 to 1. ground: how high the ice is under each. */
export const ships = (light = 1, ground: (x: number, z: number) => number = () => 0): Draw => (q) => {
  for (const [x, z, r, turn, c] of SHIPS) {
    const at = (g: T.BufferGeometry, color: T.Color) => q.add(g.rotateZ(0.16 * sin(turn * 5)).rotateY(turn).translate(x, r * 0.46 + ground(x, z), z), color.clone().multiplyScalar(light), 40)
    at(new T.SphereGeometry(r, 20, 12).scale(1, 0.42, 0.62), c); at(new T.SphereGeometry(r * 0.36, 14, 9).translate(-r * 0.34, r * 0.34, 0), DOME); at(new T.ConeGeometry(r * 0.3, r * 0.8, 5).rotateZ(-0.7).translate(r * 0.8, r * 0.44, 0), c)
    for (const k of [-1, 1]) at(new T.CylinderGeometry(r * 0.05, r * 0.05, r * 0.5, 6).translate(k * r * 0.4, -r * 0.4, 0), INK)
  }
}

/** A gate on a sled, under a sheet. Nobody is fooled by the sheet. Its front is to +z. */
export function covered() {
  const [WOOD, PALE, CLOTH, FOLD, ROPE] = ['#8a5f3c', '#ecc78d', '#fbf6ea', '#e6dfd0', '#b98a4f'].map(paint)
  /** Around an arch from one foot to the other: how far out, and how high. */
  const arch = (w: number, h: number): Point[] => Array.from({ length: 15 }, (_, i) => { const a = PI * (1 - i / 14); return [cos(a) * w, h - w + sin(a) * w] })
  const o = thing((s) => {
    for (const e of [-1, 1]) { bar(s, [-5.4, 0.25, e * 1.7], [4.6, 0.25, e * 1.7], 0.34, PALE); bar(s, [4.6, 0.25, e * 1.7], [6, 1.5, e * 1.7], 0.34, PALE); for (const x of [-4, 0, 4]) bar(s, [x, 0.3, e * 1.7], [x, 1.1, e * 1.6], 0.24, WOOD) }
    for (let i = 0; i < 8; i++) s.prism([[-5 + i * 1.28, -2], [-3.9 + i * 1.28, -2], [-3.9 + i * 1.28, 2], [-5 + i * 1.28, 2]], 1.1, 1.34, WOOD, WOOD)
    // the cloth: over the arch from front to back, and wider at the foot, where it hangs in folds
    const top = arch(3.7, 11.4).map(([x, y]): Point => [x, y + 1.3])
    for (const e of [-1, 1]) {
      const d = e * 0.95
      const foot = Array.from({ length: 15 }, (_, i): [number, number, number] => [-4.3 + (i / 14) * 8.6, 1.5, e * (i % 2 ? 1.25 : 1.75)])
      const rim = top.map(([x, y]): [number, number, number] => [x, y, d])
      for (let i = 0; i < 14; i++) s.triangles([rim[i], foot[i], foot[i + 1], rim[i], foot[i + 1], rim[i + 1]], i % 2 ? CLOTH : FOLD)
      s.line(...rim); s.line(...foot)
    }
    for (let i = 0; i < 14; i++) { const [[x, y], [u, v]] = [top[i], top[i + 1]]; s.triangles([[x, y, -0.95], [u, v, -0.95], [u, v, 0.95], [x, y, -0.95], [u, v, 0.95], [x, y, 0.95]], CLOTH) }
    for (const e of [-1, 1]) s.triangles([[e * 3.7, 9, -0.95], [e * 3.7, 9, 0.95], [e * 4.3, 1.5, 1.75], [e * 3.7, 9, -0.95], [e * 4.3, 1.5, 1.75], [e * 4.3, 1.5, -1.75]], FOLD)
    for (const y of [3.4]) for (const e of [-1, 1]) bar(s, [-4.3, y, e * 1.66], [4.3, y, e * 1.66], 0.16, ROPE)
  })
  const sign = sheet(4.6, 2)
  sign.draw('wet', (p, w, h, font) => { p.fillStyle = '#fffaf0'; p.fillRect(0, 0, w, h); p.strokeStyle = '#23202b'; p.lineWidth = 8; p.strokeRect(4, 4, w - 8, h - 8); p.fillStyle = '#c9542f'; p.font = `800 ${h * 0.44}px ${font}`; p.textAlign = 'center'; p.textBaseline = 'middle'; p.fillText('WET PAINT', w / 2, h * 0.53, w * 0.88) })
  sign.mesh.position.set(0, 6.6, 1.72)
  o.add(sign.mesh)
  return o
}

/** What hangs in the door of the hall while there are too many inside to leave it open. Its front is to +z, its foot at 0. */
export const curtain = () => thing((s) => {
  const [A, B, RAIL] = ['#ffb765', '#f09c45', '#8a5f3c'].map(paint)
  const x = (i: number) => -2.55 + i * 0.51
  const fold = (i: number) => (i % 2 ? 0.28 : 0)
  for (let i = 0; i < 10; i++) { const [a, b, u, v] = [x(i), x(i + 1), fold(i), fold(i + 1)]; s.triangles([[a, 0.1, u], [b, 0.1, v], [b, 7.1, v * 0.4], [a, 0.1, u], [b, 7.1, v * 0.4], [a, 7.1, u * 0.4]], i % 2 ? A : B); if (i) s.line([a, 0.1, u], [a, 7.1, u * 0.4]) }
  bar(s, [-2.8, 7.1, 0.1], [2.8, 7.1, 0.1], 0.2, RAIL)
})
