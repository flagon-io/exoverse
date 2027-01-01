/** A picture of a small thing on a flat page, such as the screen of a computer: worked out here, dot by dot, since a page like that has no graphics card of its own. */
import * as T from 'three'
import type { Solid } from './solid'

type Shape = Pick<ReturnType<Solid['arrays']>, 'points' | 'normals' | 'colors' | 'edges'>
/** How far one is around it and above it. */
const [ROUND, ABOVE] = [0.5, 0.3]
const SUN = new T.Vector3(-0.45, 0.75, 0.6).normalize()
/** Paint that lights up by itself carries that in its red: see neon, roomPaint and windowPaint in solid.ts. */
const plain = (r: number) => (r >= 20 ? r - 20 : r >= 12 ? r - 12 : r >= 8 ? r - 8 : Math.min(r, 1))

/** Dots of size by size, with nothing behind it and ink around it. ink: how thick, in dots. */
export function still(shapes: { shape: Shape; at?: readonly [number, number, number] }[], size: number, ink = 3): Uint8ClampedArray<ArrayBuffer> {
  const out = new Uint8ClampedArray(size * size * 4)
  const [cr, sr, ca, sa] = [Math.cos(ROUND), Math.sin(ROUND), Math.cos(ABOVE), Math.sin(ABOVE)]
  const flat = (p: ArrayLike<number>, [ox, oy, oz]: readonly [number, number, number]) => {
    const q = new Float32Array(p.length)
    for (let i = 0; i < p.length; i += 3) {
      const [x, y, z] = [p[i] + ox, p[i + 1] + oy, p[i + 2] + oz]
      const [u, w] = [x * cr - z * sr, x * sr + z * cr]
      q.set([u, y * ca - w * sa, w * ca + y * sa], i)
    }
    return q
  }
  const all = shapes.map(({ shape, at = [0, 0, 0] }) => ({ shape, tri: flat(shape.points, at), edge: flat(shape.edges, at) }))
  let [x0, x1, y0, y1] = [Infinity, -Infinity, Infinity, -Infinity]
  for (const { tri } of all) for (let i = 0; i < tri.length; i += 3) { x0 = Math.min(x0, tri[i]); x1 = Math.max(x1, tri[i]); y0 = Math.min(y0, tri[i + 1]); y1 = Math.max(y1, tri[i + 1]) }
  if (!(x1 > x0)) return out
  const k = (size - ink * 4) / Math.max(x1 - x0, y1 - y0)
  const [X, Y] = [(x: number) => size / 2 + (x - (x0 + x1) / 2) * k, (y: number) => size / 2 - (y - (y0 + y1) / 2) * k]
  const near = new Float32Array(size * size).fill(-Infinity)
  const tone = new T.Color()
  for (const { shape, tri } of all) for (let i = 0; i < tri.length; i += 9) {
    const [ax, ay, bx, by, cx, cy] = [X(tri[i]), Y(tri[i + 1]), X(tri[i + 3]), Y(tri[i + 4]), X(tri[i + 6]), Y(tri[i + 7])]
    const area = (bx - ax) * (cy - ay) - (by - ay) * (cx - ax)
    if (Math.abs(area) < 1e-6) continue
    const light = shape.normals[i] * SUN.x + shape.normals[i + 1] * SUN.y + shape.normals[i + 2] * SUN.z
    const much = light > 0.55 ? 1 : light > 0 ? 0.86 : 0.7
    tone.setRGB(plain(shape.colors[i]), Math.min(1, shape.colors[i + 1]), Math.min(1, shape.colors[i + 2])).convertLinearToSRGB()
    const [r, g, b] = [tone.r * 255 * much, tone.g * 255 * much, tone.b * 255 * (much + (1 - much) * 0.3)]
    for (let y = Math.max(0, Math.ceil(Math.min(ay, by, cy))); y <= Math.min(size - 1, Math.max(ay, by, cy)); y++) for (let x = Math.max(0, Math.ceil(Math.min(ax, bx, cx))); x <= Math.min(size - 1, Math.max(ax, bx, cx)); x++) {
      const v = ((x - ax) * (cy - ay) - (y - ay) * (cx - ax)) / area
      const w = ((bx - ax) * (y - ay) - (by - ay) * (x - ax)) / area
      if (v < -1e-4 || w < -1e-4 || v + w > 1.0001) continue
      const deep = tri[i + 2] * (1 - v - w) + tri[i + 5] * v + tri[i + 8] * w
      const n = y * size + x
      if (deep <= near[n]) continue
      near[n] = deep
      out[n * 4] = r; out[n * 4 + 1] = g; out[n * 4 + 2] = b; out[n * 4 + 3] = 255
    }
  }
  const dark = (n: number) => { out[n * 4] = 29; out[n * 4 + 1] = 27; out[n * 4 + 2] = 34; out[n * 4 + 3] = 255 }
  const inside = near.map((d) => (d > -Infinity ? 1 : 0))
  // the edges one can see, finer than what goes around it
  for (const { edge } of all) for (let i = 0; i < edge.length; i += 6) {
    const [ax, ay, bx, by] = [X(edge[i]), Y(edge[i + 1]), X(edge[i + 3]), Y(edge[i + 4])]
    const steps = Math.ceil(Math.max(Math.abs(bx - ax), Math.abs(by - ay))) + 1
    for (let s = 0; s <= steps; s++) {
      const [x, y, deep] = [Math.round(ax + ((bx - ax) * s) / steps), Math.round(ay + ((by - ay) * s) / steps), edge[i + 2] + ((edge[i + 5] - edge[i + 2]) * s) / steps]
      for (const [u, v] of [[0, 0], [1, 0], [0, 1]]) {
        const n = (y + v) * size + x + u
        if (x + u >= 0 && x + u < size && y + v >= 0 && y + v < size && inside[n] && deep > near[n] - 3 / k) dark(n)
      }
    }
  }
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    if (inside[y * size + x]) continue
    let by = false
    for (let v = -ink; v <= ink && !by; v++) for (let u = -ink; u <= ink && !by; u++) by = u * u + v * v <= ink * ink && x + u >= 0 && x + u < size && y + v >= 0 && y + v < size && !!inside[(y + v) * size + x + u]
    if (by) dark(y * size + x)
  }
  return out
}
