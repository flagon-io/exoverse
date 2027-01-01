import { expect, it } from 'vitest'
import { packed, unpacked } from './bc7'

const paint = (n: number, of: (x: number, y: number) => number[]) => { const out = new Uint8ClampedArray(n * n * 4); for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) out.set(of(x, y), (y * n + x) * 4); return out }
const worst = (a: Uint8ClampedArray, b: Uint8ClampedArray) => a.reduce((m, v, i) => Math.max(m, Math.abs(v - b[i])), 0)

it('gives flat paint back as it was, but for a 0, which becomes a 1', () => {
  const all = paint(64, (x, y) => [((x >> 2) * 17 + 3) % 256, ((y >> 2) * 16) % 256, ((x >> 2) * (y >> 2) + 128) % 256, 255])
  expect(worst(all.map((v) => Math.max(1, v)), unpacked(packed(all, 64, 64)[0]))).toBe(0)
})
it('keeps a line of ink on it to a few steps', () => {
  const all = paint(64, (x, y) => (Math.abs(x - y - 0.4) < 1.5 ? [29, 21, 38, 255] : [134, 185, 74, 255]))
  expect(worst(all, unpacked(packed(all, 64, 64)[0]))).toBeLessThanOrEqual(2)
})
it('leaves out what was cut out, and nothing else', () => {
  const all = paint(32, (x) => (x < 13 ? [200, 180, 120, 255] : [0, 0, 0, 0]))
  const back = unpacked(packed(all, 32, 32)[0])
  for (let i = 3; i < all.length; i += 4) expect(back[i] >= 128).toBe(all[i] === 255)
})
it('keeps the light of a picture when it gets smaller, like a graphics card does', () => {
  const all = packed(paint(8, (x) => (x % 2 ? [255, 255, 255, 255] : [0, 0, 0, 255])), 8, 8)
  expect(unpacked(all[1])[0]).toBe(188)
})
it('has every size down to a single dot', () => {
  const all = packed(paint(16, () => [10, 200, 30, 255]), 16, 16)
  expect(all.map((p) => [p.width, p.data.length])).toEqual([[16, 256], [8, 64], [4, 16], [2, 16], [1, 16]])
  expect([...unpacked(all[4])]).toEqual([10, 200, 30, 255])
})
it('packs one picture after the other as if each were the first', () => {
  const [a, b] = [(x: number, y: number) => [x * 7 % 256, y * 5 % 256, 90, 255], (x: number, y: number) => [200, x * y % 256, y * 3 % 256, x > 9 ? 255 : 0]].map((of) => paint(32, of))
  const alone = packed(a, 32, 32).map((p) => [...p.data])
  packed(b, 32, 32)
  packed(paint(64, () => [1, 2, 3, 255]), 64, 64)
  expect(packed(a, 32, 32).map((p) => [...p.data])).toEqual(alone)
})

/** What a phone makes of a block: only the two kinds that are written here. */
function read(data: Uint8Array, o: number): number[][] {
  const bit = (i: number) => (data[o + (i >> 3)] >> (i & 7)) & 1
  const bits = (from: number, n: number) => { let v = 0; for (let i = 0; i < n; i++) v |= bit(from + i) << i; return v }
  const [mode, parts, kind] = [bits(0, 11), bits(11, 2), bits(13, 4)]
  expect([[0x53, 0, 8], [0x42, 0, 12]]).toContainEqual([mode, parts, kind])
  const [many, n] = kind === 8 ? [3, 3] : [4, 2]
  const e = Array.from({ length: many * 2 }, (_, i) => bits(17 + i * 8, 8))
  expect(e[1] + e[3] + e[5]).toBeGreaterThanOrEqual(e[0] + e[2] + e[4])
  return Array.from({ length: 16 }, (_, i) => {
    let v = 0
    for (let k = 0; k < n; k++) v |= bit(127 - i * n - k) << k
    let w = n === 3 ? (v << 3) | v : (v << 4) | (v << 2) | v
    if (w > 32) w++
    return Array.from({ length: 4 }, (_, k) => (k < many ? Math.round((e[k * 2] * (64 - w) + e[k * 2 + 1] * w) / 64) : 255))
  })
}
const phone = (all: Uint8ClampedArray, n: number) => { const { data } = packed(all, n, n, 'astc')[0]; const out = new Uint8ClampedArray(n * n * 4); for (let y = 0, o = 0; y < n; y += 4) for (let x = 0; x < n; x += 4, o += 16) read(data, o).forEach((p, i) => out.set(p, ((y + (i >> 2)) * n + x + (i & 3)) * 4)); return out }
it('packs for a phone: flat paint exactly, a line of ink closely, and holes as holes', () => {
  const flat = paint(64, (x, y) => [((x >> 2) * 17) % 256, ((y >> 2) * 16) % 256, ((x >> 2) * (y >> 2) + 128) % 256, 255])
  expect(worst(flat, phone(flat, 64))).toBe(0)
  const ink = paint(64, (x, y) => (Math.abs(x - y - 0.4) < 1.5 ? [29, 21, 38, 255] : [134, 185, 74, 255]))
  expect(worst(ink, phone(ink, 64))).toBeLessThanOrEqual(2)
  const back = phone(paint(32, (x) => (x < 14 ? [90, 200, 40, 255] : [0, 0, 0, 0])), 32)
  expect([back[3], back[13 * 4 + 3], back[14 * 4 + 3], back[31 * 4 + 3]]).toEqual([255, 255, 0, 0])
})
