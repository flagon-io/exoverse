/**
 * Makes the model of a landmark out of somebody else's: `node tools/landmark.ts liberty ~/statue.glb`. What to do with it stands in
 * content/landmarks/<id>/landmark.json (content/README.md), and model.glb is written next to that: fewer faces, our colors, in feet,
 * with its front to the south and its middle where the landmark stands.
 */
import { readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { MeshoptSimplifier } from 'meshoptimizer'
import { type Drawing, draw } from './planes.ts'
import { type Part, readGlb, writeGlb } from '../src/rules/base/glb.ts'

type Cut = {
  faces: number
  /** The names of parts that stay out. */
  without?: string[]
  /** Degrees clockwise from above, for a front that doesn't look to the south. */
  turn?: number
  /** What becomes the middle, in the model's own measures after turning; otherwise the middle of everything. */
  middle?: [x: number, z: number]
  /** From which height to which it goes. */
  feet: [low: number, high: number]
  /** How much wider than it was made, where the height is right and the width isn't. */
  wide?: number
  /** One color for all of it, or one for each material by name. */
  color?: string
  colors?: Record<string, string>
  /** For a scan: planes and ink instead of its own faces (planes.ts). */
  draw?: Drawing
  /** Whatever is higher up than this has another one. */
  above?: [feet: number, color: string]
}
const [id, from] = process.argv.slice(2)
const dir = join(import.meta.dirname, '../../../content/landmarks', id)
const { credit, cut } = JSON.parse(readFileSync(join(dir, 'landmark.json'), 'utf8')) as { credit: object; cut: Cut }
let parts = readGlb(readFileSync(from)).filter((p) => !cut.without?.includes(p.mesh))

// into feet
const a = ((cut.turn ?? 0) * Math.PI) / 180
const ends = [Infinity, -Infinity, Infinity, -Infinity, Infinity, -Infinity]
for (const { corners: c } of parts) for (let i = 0; i < c.length; i += 3) {
  const [x, z] = [c[i] * Math.cos(a) - c[i + 2] * Math.sin(a), c[i] * Math.sin(a) + c[i + 2] * Math.cos(a)]
  ;[c[i], c[i + 2]] = [x, z]
  for (let k = 0; k < 3; k++) ends[k * 2] = Math.min(ends[k * 2], c[i + k]), ends[k * 2 + 1] = Math.max(ends[k * 2 + 1], c[i + k])
}
const [x0, x1, y0, y1, z0, z1] = ends
const by = (cut.feet[1] - cut.feet[0]) / (y1 - y0)
const wide = by * (cut.wide ?? 1)
const [mx, mz] = cut.middle ?? [(x0 + x1) / 2, (z0 + z1) / 2]
for (const { corners: c } of parts) for (let i = 0; i < c.length; i += 3) c[i] = (c[i] - mx) * wide, c[i + 1] = cut.feet[0] + (c[i + 1] - y0) * by, c[i + 2] = (c[i + 2] - mz) * wide

// what has the same color is one piece, and corners in the same place are one corner
const pieces = new Map<string, { seen: Map<string, number>; corners: number[]; triangles: number[] }>()
for (const p of parts) {
  const color = cut.color ?? cut.colors?.[p.name] ?? p.color
  let o = pieces.get(color)
  if (!o) pieces.set(color, (o = { seen: new Map(), corners: [], triangles: [] }))
  const to = Array.from({ length: p.corners.length / 3 }, (_, i) => {
    const at = [0, 1, 2].map((k) => Math.round(p.corners[i * 3 + k] * 50) / 50)
    const key = at.join()
    let n = o.seen.get(key)
    if (n === undefined) o.seen.set(key, (n = o.corners.length / 3)), o.corners.push(...at)
    return n
  })
  for (let i = 0; i < p.triangles.length; i += 3) {
    const t = [0, 1, 2].map((k) => to[p.triangles[i + k]])
    if (new Set(t).size === 3) o.triangles.push(...t)
  }
}
/** What is higher up than cut.above gets that color. */
function split(o: Part): Part[] {
  if (!cut.above) return [o]
  const [high, color] = cut.above
  const over = (v: number) => o.corners[v * 3 + 1] > high
  const some = (list: Uint32Array, each: number, top: boolean) => { const to: number[] = []; for (let i = 0; i < list.length; i += each) { const c = list.subarray(i, i + each); if (c.every(over) === top) to.push(...c) } return new Uint32Array(to) }
  return [false, true].map((top) => {
    const [triangles, lines] = [some(o.triangles, 3, top), some(o.lines!, 2, top)]
    const used = [...new Set([...triangles, ...lines])]
    const back = new Map(used.map((v, i) => [v, i]))
    const take = (from: Float32Array) => new Float32Array(used.flatMap((v) => [from[v * 3], from[v * 3 + 1], from[v * 3 + 2]]))
    return { ...o, color: top ? color : o.color, corners: take(o.corners), normals: take(o.normals!), triangles: triangles.map((v) => back.get(v)!), lines: lines.map((v) => back.get(v)!) }
  }).filter((p) => p.triangles.length)
}
await MeshoptSimplifier.ready
const all = [...pieces.values()].reduce((n, p) => n + p.triangles.length / 3, 0)
parts = (await Promise.all([...pieces].map(async ([color, p]): Promise<Part[]> => {
  const share = Math.min(1, cut.faces / all)
  if (cut.draw) {
    const { out, folds } = await draw({ corners: new Float32Array(p.corners), triangles: new Uint32Array(p.triangles) }, Math.floor((p.triangles.length / 3) * share), cut.draw)
    const made: Part[] = [{ name: '', mesh: '', color, ...out }, { name: '', mesh: '', color: cut.draw.fold?.[0] ?? color, ...folds }]
    return made.filter((o) => o.triangles.length).flatMap((o) => split(o))
  }
  const corners = new Float32Array(p.corners)
  const kept = share < 1 ? MeshoptSimplifier.simplify(new Uint32Array(p.triangles), corners, 3, Math.floor((p.triangles.length / 3) * share) * 3, 0.05, ['Prune'])[0] : new Uint32Array(p.triangles)
  const high = (i: number) => !!cut.above && [0, 1, 2].every((k) => corners[kept[i + k] * 3 + 1] > cut.above![0])
  const pick = (top: boolean, paint: string): Part[] => {
    const which: number[] = []
    for (let i = 0; i < kept.length; i += 3) if (high(i) === top) which.push(kept[i], kept[i + 1], kept[i + 2])
    const used = [...new Set(which)]
    const back = new Map(used.map((v, i) => [v, i]))
    return which.length ? [{ name: '', mesh: '', color: paint, corners: new Float32Array(used.flatMap((v) => [corners[v * 3], corners[v * 3 + 1], corners[v * 3 + 2]])), triangles: new Uint32Array(which.map((v) => back.get(v)!)) }] : []
  }
  return [...pick(false, color), ...pick(true, cut.above?.[1] ?? color)]
}))).flat()
const made = writeGlb(parts, { credit })
writeFileSync(join(dir, 'model.glb'), made)
console.log(`${id}: ${all.toLocaleString('en-US')} faces, now ${parts.reduce((n, p) => n + p.triangles.length / 3, 0).toLocaleString('en-US')} in ${parts.length} colors, ${Math.round(made.length / 1024)} KB, ${Math.round((x1 - x0) * wide)} by ${Math.round((z1 - z0) * wide)} feet`)
