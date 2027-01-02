/** The drawing of the whole earth, out of its real heights: flat colors, with an ink line around every shore. */
import { air, EARTH, landColor, seaColor } from './climate'

/** How many dots it has each way. */
export const [WIDE, HIGH] = [2048, 1024]
const INK = [29, 21, 38]

/** W, H: how many heights there are each way. */
export function dotsOf(heights: Int16Array, W = 1024, H = 512): Uint8ClampedArray<ArrayBuffer> {
  const dots = new Uint8ClampedArray(WIDE * HIGH * 4)
  const at = (x: number, y: number) => heights[Math.max(0, Math.min(H - 1, y)) * W + (((x % W) + W) % W)]
  const high = (x: number, y: number) => {
    const u = ((x + 0.5) * W) / WIDE - 0.5, v = ((y + 0.5) * H) / HIGH - 0.5
    const i = Math.floor(u), j = Math.floor(v), a = u - i, b = v - j
    return (at(i, j) * (1 - a) + at(i + 1, j) * a) * (1 - b) + (at(i, j + 1) * (1 - a) + at(i + 1, j + 1) * a) * b
  }
  const all = new Float32Array(WIDE * HIGH)
  for (let y = 0; y < HIGH; y++) for (let x = 0; x < WIDE; x++) all[y * WIDE + x] = high(x, y)
  for (let y = 0; y < HIGH; y++) {
    const lat = 90 - ((y + 0.5) / HIGH) * 180
    for (let x = 0; x < WIDE; x++) {
      const m = all[y * WIDE + x], here = air(lat, ((x + 0.5) / WIDE) * 360 - 180)
      const land = m > 0 || (lat < -78 && m > -500)
      const right = all[y * WIDE + ((x + 1) % WIDE)], down = all[Math.min(HIGH - 1, y + 1) * WIDE + x]
      const line = Math.abs(lat) < 84 && (m > 0 !== right > 0 || m > 0 !== down > 0)
      const shore = land && m < 24 && here.desert > 1 && here.cold < 60 && !here.ice
      const color = line ? INK : shore ? EARTH.shore : land ? landColor(here, m) : seaColor(m)
      const k = (y * WIDE + x) * 4
      for (let i = 0; i < 3; i++) dots[k + i] = color[i]
      dots[k + 3] = 255
    }
  }
  return dots
}
