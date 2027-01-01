/**
 * Pictures packed the way a graphics card reads them, at one byte a dot instead of four: blocks of four by four dots, each with two colors and
 * for every dot one of sixteen steps between them (BC7, mode 6). Flat paint comes out as it went in, and a line of ink on it nearly so.
 * Phones read another kind (ASTC, 4 by 4), which has eight steps here, or four where something can be seen through.
 */
export type Pack = 'bc7' | 'astc'
const STEPS = [0, 4, 9, 13, 17, 21, 26, 30, 34, 38, 43, 47, 51, 55, 60, 64]
export type Packed = { data: Uint8Array<ArrayBuffer>; width: number; height: number }

const at = new Uint8Array(16)
/** Writes one block: the two colors with seven bits each and one more that all four parts of a color share, and which step each dot is at. */
function write(out: Uint32Array, o: number, e: Uint8Array) {
  if (at[0] > 7) {
    // the first dot has to be in the lower half, so its step takes a bit less
    for (let i = 0; i < 4; i++) { const t = e[i]; e[i] = e[i + 4]; e[i + 4] = t }
    for (let i = 0; i < 16; i++) at[i] = 15 - at[i]
  }
  const r0 = e[0] >> 1, g0 = e[1] >> 1, b0 = e[2] >> 1, a0 = e[3] >> 1, r1 = e[4] >> 1, g1 = e[5] >> 1, b1 = e[6] >> 1, a1 = e[7] >> 1
  out[o] = 0x40 | (r0 << 7) | (r1 << 14) | (g0 << 21) | (g1 << 28)
  out[o + 1] = (g1 >> 4) | (b0 << 3) | (b1 << 10) | (a0 << 17) | (a1 << 24) | ((e[0] & 1) << 31)
  out[o + 2] = (e[4] & 1) | (at[0] << 1) | (at[1] << 4) | (at[2] << 8) | (at[3] << 12) | (at[4] << 16) | (at[5] << 20) | (at[6] << 24) | (at[7] << 28)
  out[o + 3] = at[8] | (at[9] << 4) | (at[10] << 8) | (at[11] << 12) | (at[12] << 16) | (at[13] << 20) | (at[14] << 24) | (at[15] << 28)
}
/** The same for a phone: whole colors with eight bits each, and the steps from the far end of the block backwards. */
function writeAstc(out: Uint32Array, o: number, e: Uint8Array, solid: boolean) {
  const most = solid ? 7 : 3
  // the brighter end is the second one, or it would be read as something else
  const turned = e[4] + e[5] + e[6] < e[0] + e[1] + e[2]
  const [p, q] = turned ? [4, 0] : [0, 4]
  let [a, b, c, d] = [(solid ? 0x53 : 0x42) | ((solid ? 8 : 12) << 13), 0, 0, 0]
  // from bit 17 on: red, red, green, green, blue, blue, and how much one sees of it
  a |= (e[p] << 17) | (e[q] << 25)
  b = (e[q] >> 7) | (e[p + 1] << 1) | (e[q + 1] << 9) | (e[p + 2] << 17) | (e[q + 2] << 25)
  c = e[q + 2] >> 7
  if (!solid) c |= (e[p + 3] << 1) | (e[q + 3] << 9)
  const bits = solid ? 3 : 2
  for (let i = 0; i < 16; i++) {
    const v = turned ? most - at[i] : at[i]
    for (let k = 0; k < bits; k++) if ((v >> k) & 1) { const spot = 127 - i * bits - k; if (spot > 95) d |= 1 << (spot - 96); else c |= 1 << (spot - 64) }
  }
  out[o] = a; out[o + 1] = b; out[o + 2] = c; out[o + 3] = d
}
const [block, ends] = [new Uint8Array(64), new Uint8Array(8)]
/** The nearest number whose last bit is that one. */
const odd = (v: number, bit: number) => Math.max(bit, Math.min(254 + bit, Math.round((v - bit) / 2) * 2 + bit))
function pack(from: Uint8ClampedArray, w: number, h: number, out: Uint32Array, astc: boolean) {
  const all = new Uint32Array(from.buffer, from.byteOffset, w * h)
  let o = 0
  for (let y = 0; y < h; y += 4) for (let x = 0; x < w; x += 4, o += 4) {
    // most of a map is flat
    const first = all[y * w + x]
    let [same, solid] = [true, true]
    for (let j = 0, k = 0; j < 4; j++) for (let i = 0; i < 4; i++, k += 4) {
      const p = Math.min(h - 1, y + j) * w + Math.min(w - 1, x + i)
      if (all[p] !== first) same = false
      block[k] = from[p * 4]; block[k + 1] = from[p * 4 + 1]; block[k + 2] = from[p * 4 + 2]
      if ((block[k + 3] = from[p * 4 + 3]) < 255) solid = false
    }
    if (same && astc) {
      for (let i = 0; i < 4; i++) ends[i] = ends[i + 4] = block[i]
      at.fill(0)
      writeAstc(out, o, ends, solid)
      continue
    }
    if (same) {
      const bit = block[3] >> 7
      // halfway between its two neighbors where it can't be said itself
      for (let i = 0; i < 4; i++) { const v = block[i]; const off = (v & 1) !== bit; ends[i] = off ? Math.max(bit, v - 1) : v; ends[i + 4] = off ? Math.min(254 + bit, v + 1) : v }
      at.fill(7)
      write(out, o, ends)
      continue
    }
    // the line through all of its colors that is closest to them
    const n = solid ? 3 : 4
    let m0 = 0, m1 = 0, m2 = 0, m3 = 0
    for (let k = 0; k < 64; k += 4) { m0 += block[k]; m1 += block[k + 1]; m2 += block[k + 2]; m3 += block[k + 3] }
    m0 /= 16; m1 /= 16; m2 /= 16; m3 = solid ? 255 : m3 / 16
    let c00 = 0, c01 = 0, c02 = 0, c11 = 0, c12 = 0, c22 = 0, c03 = 0, c13 = 0, c23 = 0, c33 = 0
    for (let k = 0; k < 64; k += 4) {
      const a = block[k] - m0, b = block[k + 1] - m1, c = block[k + 2] - m2
      c00 += a * a; c01 += a * b; c02 += a * c; c11 += b * b; c12 += b * c; c22 += c * c
      if (n === 4) { const d = block[k + 3] - m3; c03 += a * d; c13 += b * d; c23 += c * d; c33 += d * d }
    }
    let v0 = c00 + c01 + c02 + c03, v1 = c01 + c11 + c12 + c13, v2 = c02 + c12 + c22 + c23, v3 = c03 + c13 + c23 + c33
    if (Math.abs(v0) + Math.abs(v1) + Math.abs(v2) + Math.abs(v3) < 1) { v0 = c00; v1 = c01 || c11; v2 = c02 || c22 }
    for (let i = 0; i < 5; i++) {
      const a = c00 * v0 + c01 * v1 + c02 * v2 + c03 * v3, b = c01 * v0 + c11 * v1 + c12 * v2 + c13 * v3, c = c02 * v0 + c12 * v1 + c22 * v2 + c23 * v3, d = c03 * v0 + c13 * v1 + c23 * v2 + c33 * v3
      const l = Math.max(Math.abs(a), Math.abs(b), Math.abs(c), Math.abs(d)) || 1
      v0 = a / l; v1 = b / l; v2 = c / l; v3 = d / l
    }
    const l = v0 * v0 + v1 * v1 + v2 * v2 + v3 * v3 || 1
    let low = Infinity, high = -Infinity
    for (let k = 0; k < 64; k += 4) { const t = ((block[k] - m0) * v0 + (block[k + 1] - m1) * v1 + (block[k + 2] - m2) * v2 + (block[k + 3] - m3) * v3) / l; if (t < low) low = t; if (t > high) high = t }
    const [p, q] = solid ? [1, 1] : [m3 + v3 * low >= 128 ? 1 : 0, m3 + v3 * high >= 128 ? 1 : 0]
    if (astc) {
      const whole = (v: number) => Math.max(0, Math.min(255, Math.round(v)))
      ends[0] = whole(m0 + v0 * low); ends[1] = whole(m1 + v1 * low); ends[2] = whole(m2 + v2 * low); ends[3] = whole(m3 + v3 * low)
      ends[4] = whole(m0 + v0 * high); ends[5] = whole(m1 + v1 * high); ends[6] = whole(m2 + v2 * high); ends[7] = whole(m3 + v3 * high)
    } else {
      ends[0] = odd(m0 + v0 * low, p); ends[1] = odd(m1 + v1 * low, p); ends[2] = odd(m2 + v2 * low, p); ends[3] = odd(m3 + v3 * low, p)
      ends[4] = odd(m0 + v0 * high, q); ends[5] = odd(m1 + v1 * high, q); ends[6] = odd(m2 + v2 * high, q); ends[7] = odd(m3 + v3 * high, q)
    }
    const steps = astc ? (solid ? 7 : 3) : 15
    const d0 = ends[4] - ends[0], d1 = ends[5] - ends[1], d2 = ends[6] - ends[2], d3 = ends[7] - ends[3]
    const long = d0 * d0 + d1 * d1 + d2 * d2 + d3 * d3 || 1
    for (let i = 0; i < 16; i++) {
      const k = i * 4
      const t = ((block[k] - ends[0]) * d0 + (block[k + 1] - ends[1]) * d1 + (block[k + 2] - ends[2]) * d2 + (block[k + 3] - ends[3]) * d3) / long
      at[i] = t <= 0 ? 0 : t >= 1 ? steps : Math.round(t * steps)
    }
    if (astc) writeAstc(out, o, ends, solid)
    else write(out, o, ends)
  }
}
// half of a line of ink is half of its light, which isn't half of the number: else everything would get darker the farther off it is
const LIGHT = Float32Array.from({ length: 256 }, (_, i) => (i / 255 <= 0.04045 ? i / 255 / 12.92 : ((i / 255 + 0.055) / 1.055) ** 2.4))
const SHADE = Uint8Array.from({ length: 4097 }, (_, i) => { const v = i / 4096; return Math.round((v <= 0.0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - 0.055) * 255) })
/** What the smaller sizes are written into, over and over: each picture would leave a megabyte behind. */
const rooms = new Map<number, Uint8ClampedArray>()
/** Half as wide and high. */
function half(from: Uint8ClampedArray, w: number, h: number) {
  const [a, b] = [Math.max(1, w >> 1), Math.max(1, h >> 1)]
  let out = rooms.get(a * b)
  // the one it reads from may have as many dots, if it is a strip
  if (!out || out === from) rooms.set(a * b, (out = new Uint8ClampedArray(a * b * 4)))
  const [right, down] = [w > 1 ? 4 : 0, h > 1 ? w * 4 : 0]
  for (let y = 0, o = 0; y < b; y++) for (let x = 0; x < a; x++) {
    let k = (y * 2 * w + x * 2) * 4
    for (let i = 0; i < 4; i++, k++, o++) {
      const [p, q, r, s] = [from[k], from[k + right], from[k + down], from[k + down + right]]
      out[o] = p === q && r === s && p === r ? p : i === 3 ? (p + q + r + s + 2) >> 2 : SHADE[Math.round((LIGHT[p] + LIGHT[q] + LIGHT[r] + LIGHT[s]) * 1024)]
    }
  }
  return out
}
/** All of a picture, from its full size down to a single dot, in one piece of memory. */
export function packed(from: Uint8ClampedArray, width: number, height: number, how: Pack = 'bc7'): Packed[] {
  const sizes: [number, number][] = [[width, height]]
  while (sizes.at(-1)!.some((n) => n > 1)) sizes.push(sizes.at(-1)!.map((n) => Math.max(1, n >> 1)) as [number, number])
  const bytes = sizes.map(([w, h]) => Math.ceil(w / 4) * Math.ceil(h / 4) * 16)
  const room = new ArrayBuffer(bytes.reduce((a, b) => a + b))
  let o = 0
  return sizes.map(([w, h], i) => {
    if (i) from = half(from, ...sizes[i - 1])
    pack(from, w, h, new Uint32Array(room, o, bytes[i] / 4), how === 'astc')
    const data = new Uint8Array(room, o, bytes[i])
    o += bytes[i]
    return { data, width: w, height: h }
  })
}
/** What a card makes of it, to look at without one. */
export function unpacked({ data, width, height }: Packed): Uint8ClampedArray {
  const out = new Uint8ClampedArray(width * height * 4)
  const bits = (o: number, from: number, n: number) => { let v = 0; for (let i = 0; i < n; i++) v |= ((data[o + ((from + i) >> 3)] >> ((from + i) & 7)) & 1) << i; return v }
  for (let y = 0, o = 0; y < height; y += 4) for (let x = 0; x < width; x += 4, o += 16) {
    const e = Array.from({ length: 8 }, (_, i) => (bits(o, 7 + i * 7, 7) << 1) | bits(o, 63 + (i & 1), 1)) // r0 r1 g0 g1 and so on
    for (let i = 0, from = 65; i < 16; i++) {
      const step = STEPS[bits(o, from, i ? 4 : 3)]
      from += i ? 4 : 3
      const [u, v] = [x + (i & 3), y + (i >> 2)]
      if (u < width && v < height) for (let k = 0; k < 4; k++) out[(v * width + u) * 4 + k] = ((64 - step) * e[k * 2] + step * e[k * 2 + 1] + 32) >> 6
    }
  }
  return out
}
