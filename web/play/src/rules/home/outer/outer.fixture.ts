/** Models as somebody might bring them, made here: a house with a gable, and a castle with round towers on a plate. */
import { type Part, writeGlb } from '../../base/glb'

type V = [number, number, number]
const part = (name: string, color: string, faces: V[][]): Part => {
  const [corners, triangles]: [number[], number[]] = [[], []]
  for (const f of faces) { const n = corners.length / 3; corners.push(...f.flat()); for (let i = 2; i < f.length; i++) triangles.push(n, n + i - 1, n + i) }
  return { name, mesh: name, color, corners: Float32Array.from(corners), triangles: Uint32Array.from(triangles) }
}
const box = (x0: number, x1: number, y0: number, y1: number, z0: number, z1: number): V[][] => [
  [[x0, y0, z0], [x1, y0, z0], [x1, y1, z0], [x0, y1, z0]], [[x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]],
  [[x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0]], [[x1, y0, z0], [x1, y0, z1], [x1, y1, z1], [x1, y1, z0]],
  [[x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1]], [[x0, y1, z0], [x1, y1, z0], [x1, y1, z1], [x0, y1, z1]],
]
const tube = (x: number, z: number, r: number, y0: number, y1: number, tip: number, n = 24): [V[][], V[][]] => {
  const at = (i: number, y: number, k = r): V => [x + Math.cos((i / n) * Math.PI * 2) * k, y, z + Math.sin((i / n) * Math.PI * 2) * k]
  const all = Array.from({ length: n }, (_, i) => i)
  return [all.map((i) => [at(i, y0), at(i + 1, y0), at(i + 1, y1), at(i, y1)]), all.map((i) => [at(i, y1, r * 1.2), at(i + 1, y1, r * 1.2), [x, tip, z] as V])]
}
const named = (parts: Part[]) => {
  const bytes = writeGlb(parts, {})
  // our own files don't say what a part is called, others do
  const long = new DataView(bytes.buffer).getUint32(12, true)
  const g = JSON.parse(new TextDecoder().decode(bytes.subarray(20, 20 + long))) as { materials: { name?: string }[] }
  g.materials.forEach((m, i) => { m.name = parts[i].name })
  const text = new TextEncoder().encode(JSON.stringify(g))
  const size = Math.ceil(text.length / 4) * 4
  const out = new Uint8Array(bytes.length - long + size).fill(32, 20, 20 + size)
  out.set(bytes.subarray(0, 20)); out.set(text, 20); out.set(bytes.subarray(20 + long), 20 + size)
  const head = new DataView(out.buffer)
  head.setUint32(8, out.length, true); head.setUint32(12, size, true)
  return out
}
/** In meters: 12 wide, 9 deep, 6 to the eaves and 9 to the ridge, with two rows of windows and a door to the street. */
const house = () => [
  part('plaster', '#e2c9a0', [...box(-6, 6, 0, 6, -4.5, 4.5).slice(0, 4), [[-6, 6, -4.5], [-6, 6, 4.5], [-6, 9, 0]], [[6, 6, -4.5], [6, 6, 4.5], [6, 9, 0]]]),
  part('roof tiles', '#a8452f', [[[-6.4, 5.8, -4.9], [6.4, 5.8, -4.9], [6.4, 9.05, 0], [-6.4, 9.05, 0]], [[-6.4, 5.8, 4.9], [6.4, 5.8, 4.9], [6.4, 9.05, 0], [-6.4, 9.05, 0]]]),
  part('window glass', '#7fb2c9', [-4, 0, 4].flatMap((x) => [...(x ? box(x - 0.6, x + 0.6, 1, 2.2, 4.48, 4.55) : []), ...box(x - 0.6, x + 0.6, 4, 5.2, 4.48, 4.55), ...box(x - 0.6, x + 0.6, 4, 5.2, -4.55, -4.48)])),
  part('front door', '#3f6b52', box(-0.55, 0.55, 0.2, 2.3, 4.47, 4.56)),
]
export const cottage = () => named(house())
/** The same in front of a wall, as somebody left it who took a picture of it. */
export const studio = () => named([...house(), part('backdrop', '#101014', [[[-30, 0, -40], [30, 0, -20], [30, 40, -20], [-30, 40, -40]]])])
/** In meters as well: walls 16 by 12, four round towers, all on a plate that is far wider. */
export const castle = () => {
  const towers = [[-8, -6], [8, -6], [-8, 6], [8, 6]].map(([x, z]) => tube(x, z, 2.5, 1, 12, 17))
  return named([
    part('stone', '#9a9ba6', [...box(-8, 8, 1, 9, -6, 6), ...towers.flatMap(([w]) => w)]),
    part('slate', '#4a5a86', towers.flatMap(([, r]) => r)),
    part('grass', '#6f9a52', box(-16, 16, 0, 1, -14, 14)),
  ])
}
