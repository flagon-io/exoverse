/** The door without any light in it, as it stands in the year 80: what it looks like, and who has walked into it. Its other end is in the lab (game/lab/labrooms.ts). */
import { LEAF } from '@/rules/places/eighty'
import * as T from 'three'
import type { Kit } from '@/scene/earth/landmarks'
import { Site } from '@/scene/earth/roman/parts'

let out = false
/** Somebody is on their way back out of it, and comes into the lab there and not through the gate. */
export const leaveBlack = () => void (out = true)
export const comesOutOfBlack = () => { const was = out; out = false; return was }

const [NOTHING, STONE, EDGE] = ['#020103', '#d9c6a2', '#6a5444'].map((c) => new T.Color(c))
/** Draws one: a frame of stone, and nothing in it. alone: it stands by itself, and has no light on its other side either. */
export function drawBlack(k: Kit, { at, turn }: { at: [number, number]; turn: number }, low: number, alone = false) {
  const s = new Site(k, at, turn)
  const [w, h] = [LEAF.w / 2, LEAF.h]
  for (const e of [-1, 1]) s.box(e * (w + 0.45), 0, 0.9, 1.2, low, low + h, STONE, alone)
  s.box(0, 0, w * 2 + 2.6, 1.4, low + h, low + h + 1, STONE); s.box(0, 0, w * 2 + 1.8, 1.8, low, low + 0.14, STONE)
  for (const e of alone ? [1, -1] : [1]) {
    const z = 0.1 * e
    const q = (a: number, b: number, y0: number, y1: number, o: number, c: T.Color) => s.quad([a * e, y0, z + o * e], [b * e, y0, z + o * e], [b * e, y1, z + o * e], [a * e, y1, z + o * e], c)
    q(-w, w, low, low + h, 0, EDGE); q(-w + 0.08, w - 0.08, low + 0.1, low + h - 0.08, 0.02, NOTHING)
  }
}
/**
 * Says when somebody walks into one. They have to have been a few steps away first, as one comes out right in front of it. back: how far
 * they are in front of it and to its side.
 */
export function sill({ at: [x, z], turn }: { at: [number, number]; turn: number }, alone = false) {
  const g = (turn * Math.PI) / 180
  let ready = false
  return (mx: number, mz: number) => {
    const [dx, dz] = [mx - x, mz - z]
    const [along, away] = [dx * Math.cos(g) + dz * Math.sin(g), -dx * Math.sin(g) + dz * Math.cos(g)]
    if (Math.hypot(along, away) > 5) ready = true
    else if (ready && Math.abs(along) < LEAF.w / 2 && (alone ? Math.abs(away) : away) < 1.7) { ready = false; return true }
    return false
  }
}
