/** The one kind of trash can there is: of zinc, ribbed, with a loose lid. Two stand at every house, and one of them ends up behind the ship. */
import * as T from 'three'
import type { Solid } from '@/engine/paint/solid'

const [ZINC, RIB, LID, DARK] = ['#aab2ba', '#8d969f', '#c3c9cf', '#3b3a4c'].map((c) => new T.Color(c))
/** From its foot to its rim, how wide it is at both, and by how much smaller the ones at the house are than what is strapped to a ship with all that tape. */
const [TALL, FOOT, RIM] = [3.4, 1.62, 1.84]
export const AT_HOME = 0.74
type Part = [T.BufferGeometry, T.Color, number]
/** The can without its lid, its middle at 0 and its mouth up. sides: where it has a handle. */
export const canParts = (sides: number[]): Part[] => [
  [new T.CylinderGeometry(RIM, FOOT, TALL, 20, 1, true), ZINC, 40], [new T.CylinderGeometry(RIM - 0.14, FOOT - 0.12, TALL - 0.04, 20, 1, true), DARK, 179],
  ...[-1, 1].map((k): Part => [new T.TorusGeometry(k > 0 ? RIM : FOOT, 0.11, 6, 22).rotateX(Math.PI / 2).translate(0, k * 1.68, 0), ZINC, 70]),
  ...Array.from({ length: 14 }, (_, i): Part => [new T.BoxGeometry(0.16, 2.3, 0.26).rotateX(0.065).translate(0, 0, 1.78).rotateY((i / 14) * Math.PI * 2), RIB, 30]),
  ...sides.map((k): Part => [new T.TorusGeometry(0.42, 0.09, 6, 10, Math.PI).rotateZ((-k * Math.PI) / 2).translate(k * 1.75, 0.2, 0), DARK, 70]),
]
/** The lid, its rim at 0. */
export const lidParts = (): Part[] => [[new T.CylinderGeometry(1.5, 1.88, 0.3, 20).translate(0, 0.08, 0), LID, 40], [new T.TorusGeometry(0.42, 0.09, 6, 10, Math.PI).translate(0, 0.22, 0), DARK, 70]]
/** One that stands on the ground, with its lid as somebody has left it. */
export function ashcan(s: Solid, [x, y, z]: [x: number, y: number, z: number] = [0, 0, 0], size = AT_HOME) {
  const put = (g: T.BufferGeometry) => g.translate(0, TALL / 2 + 0.1, 0).scale(size, size, size).translate(x, y, z)
  for (const [g, color, creases] of canParts([-1, 1])) s.add(put(g), color, creases)
  s.add(put(new T.CylinderGeometry(FOOT, FOOT, 0.08, 20).translate(0, 0.04 - TALL / 2, 0)), DARK, 40)
  for (const [g, color, creases] of lidParts()) s.add(put(g.rotateZ(-0.07).rotateY(0.5).translate(0.06, TALL / 2 + 0.12, 0)), color, creases)
}
/** What of one at the house is in the way. */
export const canSolid = ({ x, y, z }: { x: number; y: number; z: number }) => ({ kind: 'wall' as const, outline: Array.from({ length: 8 }, (_, i): [number, number] => [x + Math.sin((i / 4) * Math.PI) * RIM * AT_HOME, z + Math.cos((i / 4) * Math.PI) * RIM * AT_HOME]), low: y - 1, high: y + (TALL + 0.4) * AT_HOME })
