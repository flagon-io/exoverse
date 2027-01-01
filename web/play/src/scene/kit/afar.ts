/**
 * What there is around a place, out to where the haze takes it. Whoever looks down on a town from a hill, or from Explore, sees that a world goes
 * on behind it, and nothing of it is worth more than a few faces: a handful of shapes each, put there over and over in one mesh for each side of the sky.
 */
import type * as T from 'three'
import { dice } from '@/rules/base/rough'
import { type Draw, type Drawn, drawn, Pile } from './kit'

export type Spot = { x: number; z: number; /** How far from the middle. */ far: number; /** From 0 to 1, for whatever is to differ. */ luck: number; turn: number; i: number }
type Where = {
  seed: number; many: number
  /** In feet from the middle. */ from: number; to: number; middle?: [x: number, z: number]
  /** How close together they get. Those further out keep further apart, or it would be a wall. */ apart: number
  /** More than 1: most of them are close by. */ thin?: number
  /** Whether nothing else is there. */ free?: (x: number, z: number, far: number) => boolean
}
/** Spots all around, always the same ones, and none on top of another. */
export function strewn({ seed, many, from, to, middle: [mx, mz] = [0, 0], apart, thin = 1.5, free = () => true }: Where): Spot[] {
  const roll = dice(seed)
  const out: Spot[] = []
  const cell = apart * 2
  const near = new Map<string, Spot[]>()
  const gap = (far: number) => apart * (0.6 + 0.8 * ((far - from) / Math.max(1, to - from)))
  for (let n = 0; n < many * 5 && out.length < many; n++) {
    const [a, far, luck, turn] = [roll() * Math.PI * 2, from + (to - from) * roll() ** thin, roll(), roll() * Math.PI * 2]
    const [x, z] = [mx + Math.sin(a) * far, mz + Math.cos(a) * far]
    const [u, v] = [Math.floor(x / cell), Math.floor(z / cell)]
    if (!free(x, z, far)) continue
    let taken = false
    for (let i = -1; i <= 1 && !taken; i++) for (let j = -1; j <= 1 && !taken; j++) taken = !!near.get(`${u + i} ${v + j}`)?.some((o) => Math.hypot(o.x - x, o.z - z) < gap(far))
    if (taken) continue
    const o = { x, z, far, luck, turn, i: out.length }
    out.push(o)
    near.set(`${u} ${v}`, [...(near.get(`${u} ${v}`) ?? []), o])
  }
  return out
}
/** A mesh for each side of the sky, so that what is behind one isn't drawn. */
export function horizon(high: (x: number, z: number) => number, sides = 6) {
  const piles = Array.from({ length: sides }, () => new Pile())
  const at = (x: number, z: number) => piles[Math.floor(((Math.atan2(x, z) / (Math.PI * 2) + 1) % 1) * sides) % sides]
  return {
    /** up: over the ground, or into it. */
    put(what: Draw | Drawn, x: number, z: number, turn = 0, scale: number | [number, number, number] = 1, up = 0) { at(x, z).put(what, x, high(x, z) + up, z, turn, scale) },
    build(root: T.Object3D, how: Parameters<Pile['build']>[1]) { for (const p of piles) p.build(root, { shadow: false, strength: 0.6, far: [500, 2600], ...how }) },
  }
}
/** Draws each shape once, however often it is there. */
export const shapes = (...all: Draw[]) => all.map((d) => drawn(d))
