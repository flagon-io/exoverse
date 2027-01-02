/**
 * What stands in a gas station: fridges with a light in them, low shelves full of small bags, a counter for coffee, papers, and ice. Where
 * each of it stands is in rules/things/station.ts. The same thing always lies next to itself, a few of it side by side, or it would look
 * like confetti and not like a shop.
 */
import * as T from 'three'
import type { Brand } from '@/rules/earth/brands'
import type { Fixture, Store } from '@/rules/things/stores'
import { dice } from '@/rules/base/rough'
import { neon, roomPaint } from '@/engine/paint/solid'
import type { Kit } from '@/scene/earth/landmarks'

const c = (v: string) => roomPaint(v)
const BAGS = ['#e2603a', '#f2b43c', '#2f9c95', '#6a7fd6', '#d65a8c', '#7fae55', '#8a5ac2', '#c23b45']
const DRINKS: [body: string, cap: string][] = [['#c23b45', '#f4efe0'], ['#3f8f5b', '#f2b43c'], ['#8fd0e6', '#3a6fb0'], ['#f2a33c', '#3a4152'], ['#5b3a8c', '#c8f04a'], ['#f4efe0', '#c23b45'], ['#2f4f8c', '#dfe6ee'], ['#3a2d28', '#d8b25c']]
const [STEEL, DARK, PALE, WOOD, TIN] = ['#8f98a3', '#3a4152', '#fff6e2', '#b07a48', '#dfe5e8']

/** Draws it if it belongs to a gas station, and says whether it did. */
export function stationPiece(k: Kit, f: Fixture, brand: Brand, n: number): boolean {
  const [y, top] = [0.3, 0.3 + f.h]
  const roll = dice(n * 31 + Math.round(f.x * 7) + Math.round(f.z * 13) + 5)
  const pick = <V,>(all: V[]) => all[Math.floor(roll() * all.length)]
  const block = (high = top) => k.solid([[f.x - f.w / 2, f.z - f.d / 2], [f.x + f.w / 2, f.z - f.d / 2], [f.x + f.w / 2, f.z + f.d / 2], [f.x - f.w / 2, f.z + f.d / 2]], 0, high)
  if (f.kind === 'gondola') {
    k.box(f.x, f.z, f.w, f.d, y, y + 0.35, c(DARK))
    k.box(f.x, f.z, 0.16, f.d - 0.1, y + 0.35, top, c(PALE))
    for (const e of [-1, 1]) k.box(f.x, f.z + e * (f.d / 2 - 0.06), f.w - 0.3, 0.12, y + 0.35, top, c(brand.band))
    const levels = 3
    const each = (f.h - 0.35) / levels
    const many = Math.max(2, Math.round((f.d - 0.5) / 2.1))
    const wide = (f.d - 0.5) / many
    for (const e of [-1, 1]) for (let i = 0; i < levels; i++) {
      const deep = f.w / 2 - 0.1 - i * 0.18
      const low = y + 0.35 + i * each
      if (i) k.box(f.x + e * deep / 2, f.z, deep, f.d - 0.3, low - 0.1, low, c(STEEL))
      // the strip with the prices, which nobody reads
      k.box(f.x + e * (deep + 0.02), f.z, 0.05, f.d - 0.3, low - 0.14, low + 0.06, c(PALE))
      for (let j = 0; j < many; j++) {
        if (roll() < 0.06) continue // sold
        const [tint, kind, mid] = [c(pick(BAGS)), Math.floor(roll() * 3), f.z + ((j + 0.5) / many - 0.5) * (f.d - 0.5)]
        const x = f.x + e * (deep - 0.45)
        if (kind === 0) for (const o of [-0.5, 0.5]) { k.box(x, mid + o * wide * 0.46, 0.5, wide * 0.42, low, low + each * 0.74, tint); k.box(x + e * 0.27, mid + o * wide * 0.46, 0.04, wide * 0.24, low + each * 0.24, low + each * 0.5, c(PALE)) }
        else if (kind === 1) for (let o = 0; o < 3; o++) k.box(x, mid + (o - 1) * wide * 0.3, 0.6, wide * 0.25, low, low + each * (0.5 + (o % 2) * 0.1), tint)
        else { k.box(x, mid, 0.7, wide * 0.88, low, low + each * 0.34, tint); k.box(x - e * 0.05, mid, 0.55, wide * 0.8, low + each * 0.34, low + each * 0.62, c(pick(BAGS))) }
      }
    }
    block()
    return true
  }
  if (f.kind === 'fridge') {
    const many = Math.max(1, Math.round(f.w / 2.8))
    const wide = f.w / many
    const [back, face] = [f.z - f.d / 2, f.z + f.d / 2]
    k.box(f.x, f.z, f.w, f.d, y, y + 0.7, c(DARK))
    k.box(f.x, back + 0.08, f.w, 0.16, y + 0.7, top, neon('#cfeaf2', 0.9))
    k.box(f.x, f.z, f.w, f.d, top, top + 0.9, c(brand.band))
    k.box(f.x, face + 0.03, f.w - 0.6, 0.06, top + 0.34, top + 0.5, neon('#dff6ff'))
    for (let i = 0; i <= many; i++) k.box(f.x - f.w / 2 + i * wide, f.z, 0.14, f.d, y + 0.7, top, c(DARK))
    const levels = Math.max(2, Math.floor((f.h - 0.7) / 1.45))
    const each = (f.h - 0.8) / levels
    for (let i = 0; i < many; i++) {
      const mid = f.x - f.w / 2 + (i + 0.5) * wide
      for (let j = 0; j < levels; j++) {
        const low = y + 0.75 + j * each
        if (j) k.box(mid, f.z - 0.1, wide - 0.14, f.d - 0.5, low - 0.07, low, c(TIN))
        const [body, cap] = pick(DRINKS)
        const cans = roll() < 0.35
        const n_ = cans ? 4 : 3
        for (let o = 0; o < n_; o++) {
          if (roll() < 0.07) continue
          const x = mid + ((o + 0.5) / n_ - 0.5) * (wide - 0.3)
          const r = ((wide - 0.3) / n_) * 0.34
          if (cans) { k.box(x, face - 0.75, r * 2, 0.5, low, low + each * 0.42, c(body)); k.box(x, face - 0.75, r * 2, 0.5, low + each * 0.46, low + each * 0.84, c(body)) }
          else { k.box(x, face - 0.75, r * 2, 0.5, low, low + each * 0.58, c(body)); k.box(x, face - 0.75, r * 0.9, 0.24, low + each * 0.58, low + each * 0.8, c(cap)) }
        }
      }
      // the door: a frame, and something to pull at
      for (const e of [-1, 1]) k.box(mid + e * (wide / 2 - 0.13), face - 0.03, 0.12, 0.1, y + 0.7, top, c(STEEL))
      k.box(mid, face - 0.03, wide - 0.2, 0.1, top - 0.14, top, c(STEEL))
      k.box(mid + wide / 2 - 0.3, face + 0.1, 0.1, 0.16, y + 2.4, y + 4.4, c(TIN))
    }
    block(top + 0.9)
    return true
  }
  if (f.kind === 'brew') {
    // along a wall: it looks into the room
    const e = f.face === 90 ? -1 : 1
    k.box(f.x, f.z, f.w, f.d, y, top - 0.18, c(WOOD))
    k.box(f.x + e * 0.1, f.z, f.w + 0.2, f.d + 0.2, top - 0.18, top, c(TIN))
    const wall = f.x - e * f.w / 2
    k.box(wall + e * 0.1, f.z, 0.2, f.d, top, top + 2.6, c(brand.band))
    const put = (z: number, w: number, d: number, low: number, high: number, tint: T.Color, off = 0) => k.box(f.x - e * 0.2 + e * off, z, w, d, top + low, top + high, tint)
    let z = f.z - f.d / 2 + 0.9
    const end = f.z + f.d / 2 - 0.5
    for (let i = 0; z < end; i++) {
      if (i % 3 === 0 && z + 1.1 < end) {
        // coffee, in a can that is never quite empty
        put(z, 1, 1.2, 0, 1.9, c(DARK)); put(z, 0.1, 0.9, 1.1, 1.6, c('#d8502f'), 0.53); put(z, 0.5, 0.5, 0, 0.55, c('#6b4a33'), 0.75); put(z, 0.1, 0.3, 0.75, 0.95, c(STEEL), 0.6)
        z += 1.8
      } else if (i % 3 === 1 && z + 1 < end) {
        // something frozen, in a color that nothing has
        const tint = ['#5fd0e6', '#e2507a', '#7fdc5f'][(n + i) % 3]
        put(z, 1, 1.1, 0, 0.5, c(STEEL)); put(z, 0.9, 1, 0.5, 1.7, neon(tint, 0.9)); put(z, 1, 1.1, 1.7, 1.9, c(DARK)); put(z, 0.16, 0.2, 0.3, 0.55, c(DARK), 0.6)
        z += 1.7
      } else {
        for (const [o, tall] of [[0, 1.5], [0.55, 1.1], [1.1, 1.3]] as const) put(z + o - 0.2, 0.42, 0.42, 0, tall, c(o === 0.55 ? brand.band : PALE))
        z += 1.9
      }
    }
    block()
    return true
  }
  if (f.kind === 'papers') {
    k.box(f.x, f.z, f.w, f.d, y, y + 0.9, c(DARK))
    for (let i = 0; i < 3; i++) {
      const [low, z] = [y + 0.9 + i * 1.1, f.z + f.d / 2 - 0.35 - i * 0.45]
      k.box(f.x, z - 0.2, f.w, 0.5, low - 0.08, low, c(STEEL))
      for (let j = 0; j < 3; j++) { const x = f.x + (j - 1) * (f.w / 3); k.box(x, z - 0.1, f.w / 3 - 0.16, 0.2, low, low + 0.95, c(i === 2 ? pick(BAGS) : PALE)); if (i < 2) { k.box(x, z + 0.02, f.w / 3 - 0.3, 0.04, low + 0.68, low + 0.84, c(DARK)); k.box(x - 0.12, z + 0.02, f.w / 6, 0.04, low + 0.2, low + 0.56, c(pick(BAGS))) } }
    }
    for (const e of [-1, 1]) k.box(f.x + e * f.w / 2, f.z, 0.1, f.d, y, top, c(DARK))
    block()
    return true
  }
  if (f.kind === 'chest') {
    k.box(f.x, f.z, f.w, f.d, y, top - 0.3, c('#eef5f7'))
    k.box(f.x, f.z, f.w + 0.12, f.d + 0.12, top - 0.3, top, c('#8fd0e6'))
    k.box(f.x, f.z + f.d / 2 + 0.03, f.w - 0.5, 0.06, y + 0.9, y + 2, c('#3a6fb0'))
    for (const o of [-0.7, 0, 0.7]) k.box(f.x + o, f.z + f.d / 2 + 0.07, 0.4, 0.04, y + 1.2, y + 1.7, c(PALE))
    block()
    return true
  }
  return false
}

/** What hangs on the walls: posters for things that cost two for three, and over the counter what there is to eat. d: how deep the room is. */
export function stationWalls(k: Kit, s: Store, d: number, all: Fixture[], brand: Brand, seed: number) {
  const roll = dice(seed + 77)
  const W = s.w / 2 - 0.35
  const poster = (at: (u: number, y: number) => [number, number, number], wide: number, high: number) => {
    const tint = c(BAGS[Math.floor(roll() * BAGS.length)])
    const sheet = (u0: number, u1: number, y0: number, y1: number, color: T.Color, inked = false) => k.quad(at(u0, y0), at(u1, y0), at(u1, y1), at(u0, y1), color, inked)
    sheet(-wide / 2, wide / 2, 0, high, tint, true)
    return sheet
  }
  // on both sides, where no shelf is in front
  for (const e of [-1, 1]) for (let z = -5; z > -d + 6; z -= 9) {
    if (all.some((f) => Math.abs(f.x - e * W) < 4 && Math.abs(f.z - z) < f.d / 2 + 2)) continue
    const [off, low] = [[0.03, 0.06, 0.09], 3.6]
    const way = e > 0 ? 1 : -1
    const on = (i: number) => (u: number, y: number): [number, number, number] => [e * (W - off[i]), low + y, z + u * way]
    poster(on(0), 2.8, 3.6)
    const put = (i: number, u0: number, u1: number, y0: number, y1: number, color: string) => { const at = on(i); k.quad(at(u0, y0), at(u1, y0), at(u1, y1), at(u0, y1), c(color)) }
    if (roll() < 0.5) { put(1, -0.5, 0.5, 0.9, 2.3, PALE); put(1, -0.24, 0.24, 2.3, 2.9, PALE); put(2, -0.5, 0.5, 1.3, 1.9, brand.band) } // a bottle
    else { put(1, -0.9, 0.9, 0.9, 1.3, '#c98a45'); put(1, -1.1, 1.1, 1.3, 1.6, '#c23b45'); put(1, -0.9, 0.9, 1.6, 2.2, '#c98a45') } // something hot in bread
    put(1, -1.1, 1.1, 0.25, 0.6, DARK)
  }
  // behind whoever is at the counter, if the wall is right there: shelves with what one only gets by asking
  const till = all[0]
  if (till.z + d < 9) {
    const at = -d + 0.35
    k.box(till.x, at, till.w, 0.1, 3.4, 7.9, c(brand.band))
    for (let i = 0; i < 3; i++) {
      const low = 3.6 + i * 1.45
      k.box(till.x, at + 0.35, till.w - 0.3, 0.6, low - 0.1, low, c(WOOD))
      for (let x = till.x - till.w / 2 + 0.5; x < till.x + till.w / 2 - 0.4; x += 0.7) { const tall = 0.5 + roll() * 0.5; k.box(x, at + 0.35, 0.5, 0.36, low, low + tall, c(BAGS[Math.floor((x * 1.3 + i * 3 + 90) % BAGS.length)])) }
    }
  }
}
