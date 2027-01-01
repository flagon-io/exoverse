/** What people do with themselves while nothing happens: something in a hand, something around the middle, and hands that are never quite still. */
import * as T from 'three'
import { block, type Clay, deep, hem, loft, plate, type Ring, slab, worm } from '@/engine/paint/clay'

export type Does = 'sort' | 'toss' | 'polish' | 'count' | 'sip' | 'hips' | 'fold' | 'watch'
export type Habit = { does: Does; /** Over the clothes. */ wears?: 'apron' | 'mailbag'; color?: string }
const paint = (c: string) => new T.Color(c)
const [WHITE, INK, STEEL] = ['#fffdf4', '#1d1a24', '#c4ccd4'].map(paint)
const ROUND = { soft: 2, sides: 14 }

/** What is in the left and in the right hand, drawn from the middle of a palm. A finger points to -y, the thumb to -z. */
export const HELD: Partial<Record<Does, [left: ((c: Clay, color: T.Color) => unknown) | null, right: ((c: Clay, color: T.Color) => unknown) | null]>> = {
  sort: [(c) => { ['#fffdf4', '#f2e2c0', '#fffdf4', '#cfe0f0'].forEach((p, i) => c.put({ x: 0.06, y: -0.24 - i * 0.03, z: -0.12 + i * 0.03, turn: [0, i * 0.12 - 0.2, 0] }, () => c.add(block(0.055, 0.5, 0.78, [0.06 + i * 0.05, 0, 0], { soft: 8, bevel: 0.01 }), paint(p)))) }, (c) => c.add(block(0.05, 0.46, 0.7, [-0.1, -0.26, 0], { soft: 8, bevel: 0.01 }), WHITE).add(block(0.06, 0.12, 0.12, [-0.1, -0.38, -0.22], { soft: 8, bevel: 0.01 }), paint('#d5402f'))],
  toss: [null, (c) => c.add(loft([[-0.42, 0.2, 0.2], [-0.4, 0.22, 0.22], [0.1, 0.22, 0.22], [0.12, 0.2, 0.2]], ROUND), STEEL).add(loft([[-0.32, 0.23, 0.23], [0.02, 0.23, 0.23]], ROUND), paint('#7bff4a')).ink(hem([-0.4, 0.23, 0.23], ROUND), hem([0.1, 0.23, 0.23], ROUND))],
  polish: [null, (c) => c.add(block(0.34, 0.2, 0.6, [0, -0.3, 0], { bevel: 0.07 }), WHITE).add(worm([[-0.05, -0.3, 0.2], [-0.24, -0.34, 0.4], [-0.62, -0.3, 0.44]], [0.16, 0.26, 0.2], { sides: 7, flat: 0.35 }), WHITE)],
  count: [(c, color) => c.add(block(0.09, 0.95, 0.72, [0.12, -0.3, -0.05], { soft: 7, bevel: 0.02 }), color).add(block(0.06, 0.82, 0.6, [0.18, -0.3, -0.05], { soft: 7, bevel: 0.01 }), WHITE).ink(...[0, 0.15, 0.3, 0.45].map((k): [number, number, number][] => [[0.215, -0.52 + k, 0.16], [0.215, -0.52 + k, -0.22]])), (c) => c.add(worm([[0, -0.05, -0.3], [0, -0.62, -0.36]], [0.035, 0.035], { sides: 6, steps: 2 }), paint('#ffb52e')).add(worm([[0, -0.62, -0.36], [0, -0.72, -0.37]], [0.035, 0.005], { sides: 6, steps: 2 }), INK)],
  sip: [null, (c, color) => c.add(loft([[-0.2, 0.17, 0.17], [0.18, 0.2, 0.2]], ROUND).map((g) => g.rotateX(-Math.PI / 2).translate(0, -0.22, -0.16)), color)],
}
export function clothes(c: Clay, habit: Habit, over: (y: number, off?: number) => Ring) {
  const color = paint(habit.color ?? '#3f7a6a')
  if (habit.wears === 'apron') {
    const front = Math.min(...[2.5, 2.9, 3.3, 3.7].map((y) => { const r = over(y, 0.1); return r[3]! - r[2] }))
    const half = over(2.7, 0.04)[1]
    const skirt: [number, number][] = [[-half * 0.86, 2.98], [half * 0.86, 3.0], [half * 0.96, 1.86], [half * 0.7, 1.76], [-half * 0.7, 1.8], [-half * 0.92, 1.92]]
    c.add(slab(skirt.toReversed(), front, 0.1), color).ink([...skirt, skirt[0]].map(([x, y]): [number, number, number] => [x, y, front - 0.01]))
    c.add(slab([[-half * 0.58, 2.94], [half * 0.58, 2.94], [half * 0.48, 3.74], [-half * 0.5, 3.7]], front, 0.08), color)
    c.add(slab([[-0.2, 2.5], [0.18, 2.52], [0.16, 2.24], [-0.17, 2.22]].toReversed() as [number, number][], front - 0.03, 0.06), deep(color, 0.8)).add(plate(0.14, 0.14, [half * 0.28, 3.52, front - 0.02], { soft: 2 }), WHITE)
    const tie = [over(2.92, 0.09), over(3.04, 0.085)]
    c.add(loft(tie), deep(color, 0.8)).ink(hem(tie[0]))
    const z = over(4.3)[3]!
    for (const k of [-1, 1]) c.add(worm([[k * half * 0.44, 3.68, front + 0.04], [k * 0.24, 4.2, z - 0.2], [k * 0.17, 4.4, z + 0.06]], [0.04, 0.04], { sides: 6 }), deep(color, 0.8))
  }
  if (habit.wears === 'mailbag') {
    const [w, on] = [over(3)[1], (y: number, k: number) => { const r = over(y, 0.09); return r[3]! + k * r[2] }]
    for (const k of [-1, 1]) c.add(worm([[w * 0.5, 4.22, on(4.2, 0)], [w * 0.44, 3.98, on(3.95, k) + k * 0.05], [-w * 0.1, 3.4, on(3.4, k)], [-w * 0.6, 2.9, on(2.9, k)], [-w - 0.12, 2.6, k * 0.1]], [0.07, 0.07], { sides: 7, flat: 0.5 }), deep(color, 0.6))
    c.add(block(0.4, 0.82, 1.0, [-w - 0.3, 2.14, 0.02], { bevel: 0.09, soft: 5 }), color).add(block(0.45, 0.38, 1.05, [-w - 0.3, 2.42, 0.02], { bevel: 0.08, soft: 5 }), deep(color, 0.8)).add(block(0.08, 0.14, 0.15, [-w - 0.55, 2.25, 0.02], { bevel: 0.025 }), paint('#ffd84a'))
    for (const [i, t] of [-0.28, 0, 0.23].entries()) c.add(block(0.05, 0.32, 0.4, [-w - 0.25 - i * 0.04, 2.62 + i * 0.04, t], { soft: 8, bevel: 0.01 }), i === 1 ? paint('#cfe0f0') : WHITE)
  }
}
type Turn = [x: number, y: number, z: number]
/** Where everything goes: both arms with their elbows, the head, and how far what is held is off the hand. Left first. */
export type Pose = { arms: [Turn, Turn]; elbows: [Turn, Turn]; head?: Turn; up?: number; spin?: number }
const now = (t: number, every: number, long: number) => { const k = (t % every) / long; return k < 1 ? Math.sin(k * Math.PI) : 0 }
export const DOING: Record<Does, (t: number) => Pose> = {
  // two for this street, one for the next, and who writes to number nine
  sort: (t) => { const k = now(t, 1.3, 0.8); const up = now(t, 7, 2); return { arms: [[0.42, 0, 0.1], [0.5 + k * 0.2, 0, -0.12 + k * 0.4]], elbows: [[1.35, 0, 0.45], [1.3 - k * 0.3, 0, -0.55 + k * 0.5]], head: [-0.24 * (1 - up), up * 0.25, 0.03] } },
  toss: (t) => { const k = (t % 2.6) / 0.95; const air = k < 1 ? 4 * k * (1 - k) : 0; const dip = k < 1 ? 0 : now(t - 0.95, 2.6, 0.3); return { arms: [[0, 0, -0.62], [0.35 - dip * 0.12, 0, 0.12]], elbows: [[0.25, 0, 1.5], [1.15 + (air > 0.02 ? 0.12 : 0) - dip * 0.2, 0, -0.1]], head: [0.05 + air * 0.16, -0.12, 0.06], up: air * 1.7, spin: k < 1 ? k * 12.566 : 0 } },
  polish: (t) => ({ arms: [[0, 0, -0.62], [0.72 + Math.cos(t * 4) * 0.1, 0, 0.02 + Math.sin(t * 4) * 0.16]], elbows: [[0.25, 0, 1.5], [0.75, 0, -0.2]], head: [-0.16, Math.sin(t * 4) * 0.05, -0.05] }),
  count: (t) => { const k = Math.abs(Math.sin(t * 5)) * (t % 4 < 2.6 ? 1 : 0); const up = t % 4 < 2.6 ? 0 : 1; return { arms: [[0.45, 0, 0.08], [0.55 + k * 0.05, 0, -0.1]], elbows: [[1.35, 0, 0.4], [1.3 + k * 0.1, 0, -0.62]], head: [up ? 0.08 : -0.22, up * 0.2, up * 0.12] } },
  sip: (t) => { const k = Math.min(1, now(t, 5.2, 2) * 2); return { arms: [[0.05, 0, -0.16], [0.4 + k * 0.42, 0, 0.1 - k * 0.2]], elbows: [[0.25, 0, 0], [1.2 + k * 0.85, 0, -0.1 - k * 0.45]], head: [k * 0.1, 0, 0] } },
  hips: (t) => ({ arms: [[0, 0, -0.62], [0, 0, 0.62]], elbows: [[0.25, 0, 1.5], [0.25, 0, -1.5]], head: [0.02, Math.sin(t * 0.7) * 0.2, 0.05] }),
  fold: (t) => ({ arms: [[0.55, 0, -0.1], [0.68, 0, 0.1]], elbows: [[1.0, 0, 1.25], [1.0, 0, -1.25]], head: [0.03, Math.sin(t * 0.6) * 0.16, -0.06] }),
  watch: (t) => { const k = Math.min(1, now(t, 4.4, 1.8) * 2); return { arms: [[0.08 + k * 0.5, 0, -0.14], [0.05, 0, 0.16]], elbows: [[0.25 + k * 1.05, 0, k * 0.9], [0.25, 0, 0]], head: [-0.22 * k, k * 0.16, 0] } },
}
