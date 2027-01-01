/**
 * Capitols put together from what most of them have: a long house on a base, a porch with columns and a gable to the front and to the back,
 * and something on top. What each is like comes out of its file in content/capitals, so a new one needs no code.
 */
import * as T from 'three'
import { type Building, highOf } from '@/rules/earth/capitals'
import type { Point } from '@/rules/home/plan'
import { finishOf, made } from '@/engine/paint/finishes'
import { Kit, ringOf } from './landmarks'

const paint = (c: string) => new T.Color(c)
export function drawCapitol(b: Building) {
  const k = new Kit()
  const [W, D, top] = [b.wide / 2, b.deep / 2, highOf(b)]
  // what is cut out of it, columns and cornices, stays smooth
  const stone = made('ashlar', b.stone ?? '#e6e1d5', { size: 2 })
  const [shade, pale, dark, roof] = [Object.assign(stone.clone().multiplyScalar(0.84), { of: finishOf('ashlar', { size: 3, wear: 1 }) }), stone.clone().lerp(paint('#ffffff'), 0.45), paint('#4a5c70'), paint('#8b9196')]
  const cap = paint(b.dome ?? '#ece8de')
  const rib = cap.clone().multiplyScalar(0.86)
  /** Windows on the sides of a block, in rows. skip: how far to both sides of the middle there are none in front. */
  const windows = (x: number, z: number, hw: number, hd: number, rows: [number, number][], skip = 0, wide = 5, every = 14) => {
    for (const [half, off, along] of [[hw, hd, true], [hd, hw, false]] as const) {
      const n = Math.max(1, Math.floor((half * 2 - 8) / every))
      for (let i = 0; i < n; i++) {
        const u = (i - (n - 1) / 2) * every
        if (along && Math.abs(u) < skip) continue
        for (const s of [-1, 1]) for (const [low, high] of rows) {
          const at = (v: number, y: number): [number, number, number] => (along ? [x + v, y, z + s * (off + 0.4)] : [x + s * (off + 0.4), y, z + v])
          k.quad(at(u - wide / 2, low), at(u + wide / 2, low), at(u + wide / 2, high), at(u - wide / 2, high), dark, true)
        }
      }
    }
  }
  /** One part of the house, with a base, a cornice and a flat roof. */
  const block = (x: number, z: number, hw: number, hd: number, high: number, skip = 0) => {
    k.box(x, z, hw * 2 + 4, hd * 2 + 4, 0, 6, shade, true)
    k.box(x, z, hw * 2, hd * 2, 6, high, stone, true)
    k.box(x, z, hw * 2 + 3, hd * 2 + 3, high, high + 3, pale)
    k.box(x, z, hw * 2 - 5, hd * 2 - 5, high + 3, high + 6, roof)
    windows(x, z, hw, hd, high > 52 ? [[10, 18], [25, 37], [43, high - 7]] : high > 34 ? [[10, 18], [24, high - 6]] : [[10, high - 7]], skip)
  }
  /** Steps, columns and a gable, on the front (1) or the back (-1). */
  const porch = (z: number, half: number, high: number, side: number) => {
    const deep = 20
    const n = Math.max(4, Math.round(half / 6.5) * 2)
    const at = (d: number) => side * (z + d)
    for (let i = 0; i < 7; i++) k.box(0, at(deep + 7 - i * 1.3), half * 2 + 8, 16, i * 0.86, i * 0.86 + 0.86, i % 2 ? pale : shade, true)
    k.box(0, at(deep / 2), half * 2, deep, 0, 6, shade, true)
    for (let i = 0; i < n; i++) {
      const x = -half + 4 + (i * (half * 2 - 8)) / (n - 1)
      k.box(x, at(deep - 4), 5.4, 5.4, 6, 8, pale)
      k.drum(x, at(deep - 4), 2.3, 8, high - 4, pale, 12, 1.9)
      k.box(x, at(deep - 4), 5.6, 5.6, high - 4, high - 1, pale)
      k.solid([[x - 2, at(deep - 6)], [x + 2, at(deep - 6)], [x + 2, at(deep - 2)], [x - 2, at(deep - 2)]] as Point[], 6, high)
    }
    k.box(0, at(deep / 2), half * 2 + 3, deep + 2, high - 1, high + 5, stone)
    const [l, r, m] = [-half - 2, half + 2, high + 5 + half * 0.34]
    const [f, e] = [at(deep + 1), at(-8)]
    k.quad([l, high + 5, f], [r, high + 5, f], [0, m, f], [0, m, f], stone, true)
    k.quad([l, high + 5, f], [0, m, f], [0, m, e], [l, high + 5, e], pale, true)
    k.quad([r, high + 5, f], [0, m, f], [0, m, e], [r, high + 5, e], pale, true)
    // the way in, though not yet for visitors
    k.quad([-5, 6, side * (z + 0.5)], [5, 6, side * (z + 0.5)], [5, 21, side * (z + 0.5)], [-5, 21, side * (z + 0.5)], dark, true)
  }
  /** A round room with columns around it, and a dome on that. */
  const dome = (r: number, low: number, high: number) => {
    const [a, c] = [low + (high - low) * 0.12, low + (high - low) * 0.5]
    k.box(0, 0, r * 2.5, r * 2.5, low - 12, low, stone, true)
    k.drum(0, 0, r * 1.18, low, a, pale, 28)
    k.drum(0, 0, r * 0.92, a, c, stone, 28)
    const n = 20
    for (let i = 0; i < n; i++) {
      const u = ((i + 0.5) / n) * Math.PI * 2
      k.drum(Math.cos(u) * r * 1.07, Math.sin(u) * r * 1.07, r * 0.05, a, c - 4, pale, 8)
      const w = (i / n) * Math.PI * 2
      const at = (o: number, y: number): [number, number, number] => [Math.cos(w + o) * r * 0.935, y, Math.sin(w + o) * r * 0.935]
      k.quad(at(-0.07, a + 4), at(0.07, a + 4), at(0.07, c - 9), at(-0.07, c - 9), dark, true)
    }
    k.drum(0, 0, r * 1.16, c - 4, c, pale, 28)
    const up = high - c
    k.loft(Array.from({ length: 9 }, (_, i) => { const t = (i / 9) * (Math.PI / 2); return ringOf(24, Math.cos(t) * r, Math.cos(t) * r, c + Math.sin(t) * up * 0.72) }), (_, i) => (i % 2 ? cap : rib))
    k.drum(0, 0, r * 0.24, c + up * 0.68, c + up * 0.9, pale, 14)
    k.drum(0, 0, r * 0.3, c + up * 0.88, c + up * 0.91, pale, 14)
    k.cone(0, 0, r * 0.2, c + up * 0.91, high, cap, 10)
  }

  const h = Math.min(70, Math.max(38, 30 + Math.min(b.wide, b.deep * 2) * 0.12))
  if (b.style === 'tower') {
    const [low, half] = [Math.min(46, h), Math.min(W, D, 60) * 0.72]
    block(0, 0, W, D, low, W * 0.22)
    const n = Math.max(3, Math.round(half / 6))
    const last = top * 0.86
    k.box(0, 0, half * 2, half * 2, low, last, stone, true)
    k.stripes(0, 0, half * 2, half * 2, low + 8, last - 8, [n, n], dark, 0.42)
    k.box(0, 0, half * 1.6, half * 1.6, last, last + (top - last) * 0.45, pale, true)
    if (b.dome) k.loft(Array.from({ length: 6 }, (_, i) => { const t = (i / 6) * (Math.PI / 2); return ringOf(20, Math.cos(t) * half * 0.6, Math.cos(t) * half * 0.6, last + (top - last) * 0.45 + Math.sin(t) * (top - last) * 0.55) }), cap)
    else k.box(0, 0, half, half, last + (top - last) * 0.45, top, stone)
    porch(D, Math.min(W * 0.2, 32), Math.min(34, low - 6), 1)
  } else if (b.style === 'round') {
    const r = Math.min(W, D)
    k.drum(0, 0, r, 0, top - 8, stone, 40)
    k.drum(0, 0, r + 2, top - 8, top - 4, pale, 40)
    k.drum(0, 0, r * 0.45, top - 4, top, roof, 28)
    k.solid(ringOf(20, r, r, 0).map(([x, , z]): Point => [x, z]), 0, top)
    for (let i = 0; i < 40; i++) { const w = (i / 40) * Math.PI * 2; const at = (o: number, y: number): [number, number, number] => [Math.cos(w + o) * (r + 0.6), y, Math.sin(w + o) * (r + 0.6)]; if (i % 10) for (const [a, c] of [[9, 19], [27, top - 14]]) k.quad(at(-0.03, a), at(0.03, a), at(0.03, c), at(-0.03, c), dark, true) }
    // four wings, as on the sign of the sun it is built after
    for (const [x, z, w, d] of [[0, r, 44, 26], [0, -r, 44, 26], [r, 0, 26, 44], [-r, 0, 26, 44]]) block(x, z, w / 2, d / 2, top - 16)
  } else if (b.style === 'open') {
    k.box(0, 0, W * 2, D * 2, 0, 4, shade, true)
    for (const s of [-1, 1]) for (let i = 0; i < 9; i++) for (const [x, z] of [[-W + 8 + (i * (W * 2 - 16)) / 8, s * (D - 6)], [s * (W - 6), -D + 8 + (i * (D * 2 - 16)) / 8]]) { k.drum(x, z, 2.4, 4, top - 26, pale, 10, 3.8); k.solid([[x - 2, z - 2], [x + 2, z - 2], [x + 2, z + 2], [x - 2, z + 2]], 4, top) }
    for (const s of [-1, 1]) k.box(s * W * 0.62, 0, W * 0.5, D * 1.6, 4, top - 26, stone, true)
    k.box(0, 0, W * 2, D * 2, top - 26, top, pale)
    k.box(0, 0, W * 2 - 6, D * 2 - 6, top - 22, top - 4, dark)
    k.box(0, 0, W * 2 + 4, D * 2 + 4, top - 3, top, stone)
  } else {
    // a house with a wing to each side, a little lower and not as deep
    const inner = b.wide > b.deep * 1.35 ? W * 0.42 : W
    if (inner < W) for (const s of [-1, 1]) block(s * (W + inner) / 2, 0, (W - inner) / 2, D * 0.74, h - 8)
    const porchHalf = Math.min(inner * 0.62, 48)
    block(0, 0, inner, D, h, porchHalf + 4)
    for (const s of [-1, 1]) porch(D, porchHalf, h - 6, s)
    const r = Math.min(inner, D, 78) * 0.52
    if (b.style === 'dome') dome(r, h + 18, top)
    if (b.style === 'cupola') { k.box(0, 0, r * 1.1, r * 1.1, h + 6, h + 22, stone, true); dome(r * 0.42, h + 32, top) }
    if (b.style === 'drum') {
      k.box(0, 0, r * 2.3, r * 2.3, h + 6, h + 14, stone, true)
      k.drum(0, 0, r, h + 14, top - 8, pale, 28)
      for (let i = 0; i < 20; i++) { const u = (i / 20) * Math.PI * 2; k.drum(Math.cos(u) * r * 1.03, Math.sin(u) * r * 1.03, r * 0.06, h + 16, top - 10, stone, 8) }
      k.drum(0, 0, r * 1.08, top - 9, top - 5, stone, 28)
      k.cone(0, 0, r * 1.04, top - 5, top, roof, 24)
    }
    if (b.style === 'hall') {
      // steep roofs, and a tower on each corner
      const red = made('scales', b.dome ?? '#a8553c', { size: 3, wear: 1 })
      const roofOver = (hw: number, hd: number, low: number, high: number) => { const q: [number, number, number][] = [[-hw, low, -hd], [hw, low, -hd], [hw, low, hd], [-hw, low, hd]]; const [a, c]: [number, number, number][] = [[-hw * 0.5, high, 0], [hw * 0.5, high, 0]]; k.quad(q[3], q[2], c, a, red, true); k.quad(q[1], q[0], a, c, red, true); k.quad(q[0], q[3], a, a, red, true); k.quad(q[2], q[1], c, c, red, true) }
      roofOver(inner + 2, D + 2, h + 3, top)
      for (const x of [-1, 1]) for (const z of [-1, 1]) { k.box(x * W * 0.92, z * D * 0.86, 40, 40, 0, h + 22, stone, true); const s = 21; const [cx, cz] = [x * W * 0.92, z * D * 0.86]; const q: [number, number, number][] = [[cx - s, h + 22, cz - s], [cx + s, h + 22, cz - s], [cx + s, h + 22, cz + s], [cx - s, h + 22, cz + s]]; q.forEach((p, i) => k.quad(p, q[(i + 1) % 4], [cx, top - 8, cz], [cx, top - 8, cz], red, true)) }
    }
  }
  return { mesh: k.s.arrays(), solids: k.blocks }
}
