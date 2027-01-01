/** What the peoples have in common: a face that also shows in feelers, crests and skin, and arms with room for a body in between. */
import type * as T from 'three'
import { type Build, type Corner, type Egg, INK, type Lump, type Motion, plate, worm } from '@/scene/people/species/kit'

/** What somebody feels, in numbers for whatever isn't a face. up: startled or keen. mad: cross. low: worried. shut: bored or tired. joy: from -1 to 1. */
export const mood = ({ face: f }: Motion) => {
  const slant = (f.slant[0] + f.slant[1]) / 2
  return { up: (f.inner[0] + f.inner[1] + f.outer[0] + f.outer[1]) / 4, mad: Math.max(0, slant), low: Math.max(0, -slant), shut: Math.max(0, (f.lids[0] + f.lids[1]) / 2 - 0.14), joy: f.smile }
}
/** Feelers that stand up at a surprise, lie back in anger and hang when nothing is any use. Left first. */
export const feelers = (all: T.Object3D[], m: Motion, much = 1) => all.forEach((o, i) => {
  const [k, q] = [i % 2 ? 1 : -1, mood(m)]
  o.rotation.set((q.mad * 1.1 - q.up * 0.7 + q.shut * 0.5 + Math.sin(m.time * 1.7 + i * 2) * 0.05 - m.going * Math.sin(m.phase * 2 + i) * 0.05) * much, 0, -k * (q.low * 0.9 + q.shut * 0.9 - q.up * 0.35 + Math.sin(m.time * 1.1 + i * 1.3) * 0.05 + m.say * Math.sin(m.time * 7 + i) * 0.08) * much)
})
/** Arms swing against the legs, and make a point when there is one. Left first, in pairs. */
export const arms = (all: T.Object3D[], m: Motion, { swing = 0.45, out = 0 } = {}) => all.forEach((o, i) => {
  const k = i % 2 ? 1 : -1
  o.rotation.set(-Math.sin(m.phase + i * Math.PI + Math.floor(i / 2) * 1.2) * swing * m.going + m.say * Math.max(0, Math.sin(m.time * 4.6 + i * 2.4)) * 0.55, 0, k * (out + Math.sin(m.time * 1.4 + i) * 0.015 + m.say * 0.06))
})
/** It breathes, and gives a little with every step. */
export const bob = (b: Build, m: Motion, roll = 0.05) => { b.body.position.y = m.ride + Math.sin(m.time * 1.8) * 0.012; b.body.rotation.z = -m.lean * roll }
/** How far an eye stands out, to how wide it is. */
const ROUND = 0.32
/** Both eyes on a head, turned as far to the side as they sit there. The left one is a little larger, as with everybody. */
export function eyes(c: Lump, h: Egg, x: number, y: number, w: number, high: number, { turn = 0.4, out = 0.05, ...look }: { turn?: number; out?: number } & Parameters<Lump['eye']>[3] = {}, brow?: { color: T.Color; thick?: number; up?: number }) {
  for (const k of [-1, 1]) c.put({ x: k * x, y, z: h.front(k * x, y) - out, turn: [0, -k * turn, 0] }, () => {
    const s = k < 0 ? 1.06 : 0.97
    // it goes around with the head, seen from where it is turned to
    const wrap = (p: number, q: number) => Math.min(0.3, Math.max(-0.03, (h.front(k * x + p * Math.cos(turn), Math.min(y + q, h.h ? h.y + h.h * 0.9 : Infinity)) - h.front(k * x, y) - k * p * Math.sin(turn)) * Math.cos(turn) * 0.9))
    c.eye([k * 0.03, k * -0.012, out * 0.7], w * s, high * s, { ball: w * s * ROUND, wrap, ...look })
    if (brow) c.brow([k * 0.05, high * 0.58 + (brow.up ?? 0.05), -0.05], w * 1.05, 0, brow.color, brow.thick ?? 0.1)
  })
}
/** The many small windows of an insect's eye: a few lines on it say so. */
export const facets = (c: Lump, h: Egg, x: number, y: number, w: number, high: number, turn: number, out: number) => { for (const k of [-1, 1]) c.put({ x: k * x, y, z: h.front(k * x, y) - out, turn: [0, -k * turn, 0] }, () => {
  for (const [a, b] of [[0.55, 1.15], [1.45, 2.05]] as const) c.ink([0, 0.5, 1].map((t): Corner => { const q = a + (b - a) * t; const s = k < 0 ? 1.06 : 0.97; return [k * (0.03 + Math.sin(q) * w * 0.4), Math.cos(q) * high * 0.4, Math.max(0, out - 0.015) * 0.7 - w * s * ROUND * 0.62 - 0.01] }))
}) }
/** A leg from its hip down to a foot: where the knee is and where the foot, from the hip. */
export const leg = (c: Lump, knee: Corner, foot: Corner, thick: [number, number, number], color: T.Color, sides = 8) => c.add(worm([[0, 0, 0], knee, foot], thick, { sides, steps: 9 }), color)
/** Toes that point forward. */
export const toes = (c: Lump, [x, y, z]: Corner, long: number, thick: number, color: T.Color, many = 3, spread = 0.5) => c.sole([x, y + thick * 0.5, z], (c) => { for (let i = 0; i < many; i++) { const a = many > 1 ? (i / (many - 1) - 0.5) * 2 * spread : 0; c.add(worm([[x, y + thick * 0.5, z], [x + Math.sin(a) * long * 0.6, y + thick * 0.35, z - Math.cos(a) * long * 0.6], [x + Math.sin(a) * long, y, z - Math.cos(a) * long]], [thick, thick * 0.95, thick * 0.45], { sides: 6, steps: 4 }), color) } })
/** A small round thing on whatever faces to the front: buttons, warts, lights. */
export const dot = (c: Lump, [x, y, z]: Corner, r: number, color: T.Color = INK) => c.add(plate(r * 2, r * 2, [x, y, z], { soft: 2, sides: 9, deep: 0.05 }), color)
