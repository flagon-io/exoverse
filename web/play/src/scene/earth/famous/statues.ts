/** Eight figures of plaster who stand for something each, as large as one likes. What somebody holds says who it is. */
import * as T from 'three'
import type { Figure } from '@/rules/space/figures'
import type { Corner, Solid } from '@/engine/paint/solid'
import { corinthian } from './set'

const { cos, sin, PI } = Math
export type Add = Parameters<typeof corinthian>[0]
/** turn: which way it looks, 0 to the front, going around to the right. */
export function statue(add: Add, x: number, y: number, z: number, size: number, turn: number, who: Figure, c: T.Color, gold: T.Color) {
  const s: Solid = add.s
  const [cs, sn] = [cos(turn), sin(turn)]
  const at = (u: number, v: number, w: number): Corner => [x + (u * cs + w * sn) * size, y + v * size, z + (w * cs - u * sn) * size]
  const put = (g: T.BufferGeometry, u: number, v: number, w: number, color = c, crease = 80) => s.add(g.scale(size, size, size).rotateY(turn).translate(...at(u, v, w)), color, crease)
  const limb = (a: Corner, b: Corner, r0: number, r1: number, color = c) => { const [p, q] = [new T.Vector3(...a), new T.Vector3(...b)]; const way = q.clone().sub(p); const m = p.clone().add(q).multiplyScalar(0.5); put(new T.CylinderGeometry(r1, r0, way.length() * 1.08, 8).applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), way.normalize())), m.x, m.y, m.z, color) }
  // from the hem to the neck
  const robe = [[0, 0.95, 0.75, 0.12], [1.6, 0.8, 0.62, 0.14], [3.1, 0.86, 0.6, 0.08], [3.7, 0.62, 0.46, 0.05], [4.6, 0.8, 0.52, 0.03], [5.05, 0.86, 0.44, 0], [5.35, 0.3, 0.28, 0], [5.6, 0.24, 0.24, 0]]
  add.loft(robe.map(([v, rx, rz, deep]) => Array.from({ length: 18 }, (_, i): Corner => { const a = (i / 18) * PI * 2; const f = 1 + (i % 2 ? deep : -deep); return at(cos(a) * rx * f, v, sin(a) * rz * f) })), c, false)
  // a cloak over one shoulder
  add.loft([[5.1, 0.5], [3.6, 0.35], [2.2, 0.4]].map(([v, w], j) => Array.from({ length: 6 }, (_, i): Corner => at(0.75 - (i / 5) * (1.4 - j * 0.15) + j * 0.1, v - (i / 5) * 0.9, w + 0.18 + (i % 2) * 0.1))), c, true)
  put(new T.SphereGeometry(0.4, 12, 9).scale(0.86, 1.15, 0.95), 0, 6.02, 0.06); put(new T.SphereGeometry(0.46, 12, 8), 0, 6.2, -0.1); put(new T.SphereGeometry(0.22, 8, 6), 0, 6.1, -0.52); put(new T.ConeGeometry(0.07, 0.24, 5).rotateX(-0.35), 0, 5.98, 0.46, c, 40)
  const arm = (e: number, elbow: Corner, hand: Corner) => { limb([e * 0.8, 4.95, 0], elbow, 0.26, 0.24); limb(elbow, hand, 0.24, 0.14); put(new T.SphereGeometry(0.17, 8, 6), ...hand) }
  const down = (e: number) => arm(e, [e * 1.08, 3.9, 0.1], [e * 0.95, 3, 0.45])
  if (who === 'science') { arm(-1, [-1.1, 3.95, 0.3], [-0.75, 3.7, 1.15]); down(1); put(new T.SphereGeometry(0.55, 14, 10), -0.75, 4.35, 1.2, gold); s.add(new T.TorusGeometry(0.72 * size, 0.05 * size, 5, 20).rotateX(1.2).rotateY(turn).translate(...at(-0.75, 4.35, 1.2)), gold, 60) }
  else if (who === 'law') { down(-1); arm(1, [1.1, 3.95, 0.3], [0.8, 3.7, 1]); for (const e of [-1, 1]) put(new T.BoxGeometry(0.55, 1.2, 0.14).rotateY(e * 0.2), 0.8 + e * 0.29, 4.3, 1.1, gold, 30) }
  else if (who === 'poetry') { down(1); arm(-1, [-1.15, 4.1, 0.2], [-1, 3.6, 0.9]); for (const e of [-1, 1]) limb([-1 + e * 0.15, 3.7, 1], [-1 + e * 0.6, 5.4, 1], 0.09, 0.05, gold); limb([-1.5, 5, 1], [-0.5, 5, 1], 0.05, 0.05, gold); for (let i = 0; i < 4; i++) s.line(at(-1.18 + i * 0.12, 3.8, 1), at(-1.3 + i * 0.2, 5, 1)) }
  else if (who === 'history') { down(-1); arm(1, [1.1, 3.9, 0.3], [0.7, 3.8, 1]); put(new T.BoxGeometry(1, 0.2, 1.3).rotateX(0.5), 0.6, 4.05, 1.15, gold, 30) }
  else if (who === 'art') { down(1); arm(-1, [-1.2, 4.3, 0.3], [-1.3, 5.3, 0.8]); limb([-1.45, 5, 0.85], [-1.1, 6, 0.85], 0.06, 0.03, gold); put(new T.CylinderGeometry(0.6, 0.6, 0.08, 14).rotateX(1.2), 0.95, 3.2, 0.75, gold, 40) }
  else if (who === 'commerce') { down(-1); arm(1, [1.15, 4.2, 0.3], [1.2, 4.9, 0.9]); put(new T.SphereGeometry(0.34, 10, 7).scale(1, 0.85, 1), 1.2, 4.15, 0.95, gold); put(new T.BoxGeometry(1.5, 0.4, 0.5), -1, 0.2, 1, gold, 30); limb([-1, 0.3, 1], [-1, 1.5, 1], 0.05, 0.04, gold); s.triangles([at(-1, 0.6, 1), at(-0.3, 0.6, 1), at(-1, 1.4, 1)], gold) }
  else if (who === 'religion') { arm(-1, [-0.95, 4, 0.5], [-0.12, 4.4, 0.95]); arm(1, [0.95, 4, 0.5], [0.12, 4.4, 0.95]); put(new T.ConeGeometry(0.2, 0.5, 6), 0, 4.75, 0.98, gold) }
  else { down(-1); arm(1, [1.05, 4, 0.5], [0.35, 5.4, 0.7]); put(new T.BoxGeometry(0.9, 1.1, 0.25), -0.95, 3.3, 0.6, gold, 30) }
}
