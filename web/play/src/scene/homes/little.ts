/**
 * A small picture of a house, for a card: walls, windows, doors and roofs in flat colors with ink around them, as if cut out of paper. It is
 * worked out here, dot by dot, so that no graphics card has to learn anything first and a whole list is there at once. What a home looks like
 * in the world is for drafting.ts to show.
 */
import * as T from 'three'
import { type Block, type House, underRoofs } from '@/rules/home/house'
import { facedAlong, sidesOf } from '@/rules/home/facings'
import type { Point } from '@/rules/home/plan'
import { dressed, type Outer } from './outer'
import { HOUSE as COLORS, YARD } from '@/engine/paint/tints'

type V = [x: number, y: number, z: number]
const [W, H] = [600, 380] // dots, as wide for its height as a card
const FROM = new T.Vector3(0.5, 0.46, 1).normalize()
const RIGHT = new T.Vector3(0, 1, 0).cross(FROM).normalize()
const UP = FROM.clone().cross(RIGHT)
const SUN = new T.Vector3(-0.55, 0.85, 0.5).normalize()
const [LAWN, SHADE, INK, GLASS, CONCRETE] = ['#b4db74', '#86b765', '#1d1733', '#7fc4e8', '#b7b2a8']
const rgb = (c: string) => { const n = parseInt(new T.Color(c).getHexString(), 16); return [n >> 16, (n >> 8) & 255, n & 255] }
const DARK = rgb('#4a3f7a')

/** Its dots, four numbers each, or null if there is nothing to be seen. */
export function little(house: House, outer: Outer | null = null): { dots: Uint8ClampedArray<ArrayBuffer>; wide: number; high: number } | null {
  const { HOUSE, ZONES, ROOFS, plan } = house
  const { BLOCKS, GABLES } = underRoofs(house)
  const own = HOUSE.colors
  const [wall, roof, trim, door] = [own?.wall ?? COLORS.stucco, own?.roof ?? COLORS.roof, own?.trim ?? COLORS.trim, own?.door ?? COLORS.door]
  const faces: { at: V[]; color: string; round?: boolean }[] = []
  const add = (color: string, ...at: V[]) => void faces.push({ at, color })
  const lying = (color: string, q: Point[], y: (x: number, z: number) => number) => void faces.push({ at: q.map(([x, z]) => [x, y(x, z), z]), color })
  const box = (color: string, q: Point[], low: number, high: number) => {
    q.forEach((a, i) => { const b = q[(i + 1) % q.length]; add(color, [a[0], low, a[1]], [b[0], low, b[1]], [b[0], high, b[1]], [a[0], high, a[1]]) })
    lying(color, q, () => high)
  }
  /** What covers the foot of a wall outside: brick over a footing of concrete, where the plan has any. */
  const foot = (b: Block) => sidesOf(b.outline).forEach(([u, v]) => {
    const wide = Math.hypot(v[0] - u[0], v[1] - u[1])
    if (wide < 0.7) return // the end of a wall
    const at = (k: number, y: number): V => [u[0] + ((v[0] - u[0]) * k + (v[1] - u[1]) * 0.2) / wide, y, u[1] + ((v[1] - u[1]) * k - (v[0] - u[0]) * 0.2) / wide]
    for (const { from, to, facing } of facedAlong(HOUSE.facings, b.layer, u, v)) {
      if (!facing && !HOUSE.facings?.length) continue
      const under = facing?.[4] ?? 1.3
      const [low, high] = [Math.max(0, b.low), Math.min(b.high, facing?.[3] ?? under)]
      if (high <= low) continue
      if (low < under) add(CONCRETE, at(from, low), at(to, low), at(to, Math.min(high, under)), at(from, Math.min(high, under)))
      if (high > under) add(facing?.[5] ?? COLORS.wainscot, at(from, Math.max(low, under)), at(to, Math.max(low, under)), at(to, high), at(from, high))
    }
  })
  for (const b of BLOCKS) {
    if (b.hidden || b.fence) continue
    if (b.kind === 'wall' && (b.layer === 'main' || b.layer === 'base')) foot(b)
    if (b.layer === 'base') {
      // over a basement a wall outside begins at the floor, and what is under that, down to the lawn, belongs to the basement
      if (b.high > 0.05 && (b.kind === 'wall' || b.kind === 'glass')) box(b.kind === 'glass' ? GLASS : (b.tone ?? wall), b.outline, Math.max(0, b.low), b.high)
      continue
    }
    if (b.kind === 'wall') box(b.tone ?? wall, b.outline, b.low, b.high)
    else if (b.kind === 'siding') box(b.tone ?? wall, b.outline, b.low, b.high)
    else if (b.kind === 'glass') box(GLASS, b.outline, b.low, b.high)
    else if (b.kind === 'door') box(door, b.outline, b.low, b.high)
    else if (b.kind === 'slab' || b.kind === 'post' || b.kind === 'sill') box(trim, b.outline, b.low, b.high)
  }
  for (const [q, y] of HOUSE.outside) if (y > 0) box('#d8c9ae', q, 0, y - 0.05)
  // what stands open: a garage gets its door, anything else a pane
  for (const b of house.DOORWAYS) {
    if (b.layer === 'base') continue
    const wide = Math.max(...[0, 1].map((k) => Math.max(...b.outline.map((p) => p[k])) - Math.min(...b.outline.map((p) => p[k]))))
    if (wide > 4) box(wide > 7 ? trim : GLASS, b.outline, b.low, b.high)
  }
  // windows with arches and the like come with the piece of wall around them, and no block says anything of either
  for (const [layer, line, half, around, panes, along] of HOUSE.shaped) {
    if (layer === 'base') continue
    for (const k of [-1, 1]) for (const [color, q, out] of [[wall, around, half], ...panes.map((p) => [GLASS, p, half + 0.2] as const)] as const) add(color, ...q.map(([u, y]): V => (along ? [line + k * out, y, u] : [u, y, line + k * out])))
  }
  for (const z of ZONES) if (z.layer !== 'base') lying('#c9ae8a', z.outline, () => z.y)
  for (const { outline, height } of ROOFS) {
    lying(roof, outline, height)
    outline.forEach((a, i) => { const b = outline[(i + 1) % outline.length]; add(trim, [a[0], height(...a) - 0.6, a[1]], [b[0], height(...b) - 0.6, b[1]], [b[0], height(...b), b[1]], [a[0], height(...a), a[1]]) })
  }
  for (const [line] of GABLES) line.slice(1).forEach((b, i) => {
    // flush with both faces of the wall under it
    const a = line[i]
    const far = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1
    for (const v of [-0.25, 0.25]) {
      const [x, z] = [(-(b[1] - a[1]) / far) * v, ((b[0] - a[0]) / far) * v]
      add(wall, [a[0] + x, a[2] - 0.6, a[1] + z], [b[0] + x, b[2] - 0.6, b[1] + z], [b[0] + x, b[3], b[1] + z], [a[0] + x, a[3], a[1] + z])
    }
  })
  // somebody's own model around it, whose faces are small and many
  for (const { color, faces: f } of outer?.drawn ?? []) for (let i = 0; i < f.length; i += 9) faces.push({ color, round: true, at: [0, 3, 6].map((k): V => [f[i + k], f[i + k + 1], f[i + k + 2]]) })
  if (!faces.length) return null

  // where all of it is on the paper, with a margin
  const flat = ([x, y, z]: V) => [RIGHT.x * x + RIGHT.y * y + RIGHT.z * z, UP.x * x + UP.y * y + UP.z * z, FROM.x * x + FROM.y * y + FROM.z * z]
  let [x0, x1, y0, y1] = [Infinity, -Infinity, Infinity, -Infinity]
  for (const f of faces) for (const p of f.at) { const [x, y] = flat(p); x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y) }
  const k = Math.min((W * 0.84) / (x1 - x0), (H * 0.8) / (y1 - y0))
  const [cx, cy] = [(x0 + x1) / 2, (y0 + y1) / 2]
  const [depth, which] = [new Float32Array(W * H).fill(-Infinity), new Uint16Array(W * H)]
  const colors: number[][] = [rgb(LAWN), rgb(SHADE)]
  let ground = 2 // the numbers under it are the ground
  /** The paint of each face: two of different colors on the same spot don't flicker through each other. */
  const of: string[] = []
  const known: { color: string; n: T.Vector3; off: number; id: number }[] = []
  /** Fills a triangle, wherever it is in front. */
  const fill = (a: number[], b: number[], c: number[], n: number) => {
    const area = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])
    if (Math.abs(area) < 1e-6) return
    const [l, r, t, u] = [Math.max(0, Math.ceil(Math.min(a[0], b[0], c[0]))), Math.min(W - 1, Math.floor(Math.max(a[0], b[0], c[0]))), Math.max(0, Math.ceil(Math.min(a[1], b[1], c[1]))), Math.min(H - 1, Math.floor(Math.max(a[1], b[1], c[1])))]
    for (let y = t; y <= u; y++) for (let x = l; x <= r; x++) {
      const v = ((x - a[0]) * (c[1] - a[1]) - (y - a[1]) * (c[0] - a[0])) / area
      const w = ((b[0] - a[0]) * (y - a[1]) - (b[1] - a[1]) * (x - a[0])) / area
      if (v < 0 || w < 0 || v + w > 1) continue
      const d = a[2] + (b[2] - a[2]) * v + (c[2] - a[2]) * w
      const i = y * W + x
      if (d > depth[i] + (of[which[i]] === of[n] ? 0 : 0.06)) { depth[i] = d; which[i] = n }
    }
  }
  const onPaper = (p: V) => { const [x, y, d] = flat(p); return [W / 2 + (x - cx) * k, H / 2 - (y - cy) * k, d] }
  const paint = (at: V[], n: number, d?: number) => {
    // the shape as it lies on the paper, cut into triangles
    const q = at.map(onPaper)
    if (d !== undefined) for (const p of q) p[2] = d
    for (const [a, b, c] of T.ShapeUtils.triangulateShape(q.map((p) => new T.Vector2(p[0], p[1])), [])) fill(q[a], q[b], q[c], n)
  }
  // what lies on the lawn, in the order it was laid
  plan.site.grounds?.forEach(([kind, q], i) => { colors.push(rgb(YARD[kind])); ground = colors.length; paint(q.map(([x, z]): V => [x, 0, z]), ground - 1, -2e6 + i * 1000) })
  // the shadow on the lawn: roofs and walls, pushed away from the sun
  for (const { outline, height } of ROOFS) paint(outline.map(([x, z]): V => { const y = height(x, z); return [x - (SUN.x / SUN.y) * y, 0, z - (SUN.z / SUN.y) * y] }), 1, -1e6)
  if (outer) for (const { at, round } of faces) if (round) paint(at.map(([x, y, z]): V => [x - (SUN.x / SUN.y) * Math.max(0, y), 0, z - (SUN.z / SUN.y) * Math.max(0, y)]), 1, -1e6)
  for (const { at, color, round } of faces) {
    const [a, b, c] = at.map((p) => new T.Vector3(...p))
    const n = b.sub(a).cross(c.sub(a)).normalize()
    if (!(n.lengthSq() > 0.5)) continue
    if (n.dot(FROM) < 0) n.negate()
    // pieces of one wall are one face, or there would be ink between them
    const off = n.dot(a)
    let id = known.find((o) => o.color === color && (round ? o.n.dot(n) > 0.86 : o.n.dot(n) > 0.995 && Math.abs(o.off - off) < 0.6))?.id
    if (id === undefined) {
      of[colors.length] = color
      known.push({ color, n, off, id: (id = colors.length) })
      const lit = Math.max(0, n.dot(SUN))
      const much = lit > 0.55 ? 0 : lit > 0.2 ? 0.1 : 0.34
      colors.push(rgb(color).map((v, i) => v + (DARK[i] - v) * much))
    }
    paint(at, id)
  }

  // ink wherever one face ends, and more of it around the whole
  const dots = new Uint8ClampedArray(W * H * 4)
  const ink = rgb(INK)
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const i = y * W + x
    const own_ = which[i]
    let line = false
    for (let v = -2; v <= 2 && !line; v++) for (let u = -2; u <= 2; u++) {
      if (Math.abs(u) + Math.abs(v) > 3 || x + u < 0 || x + u >= W || y + v < 0 || y + v >= H) continue
      const other = which[i + v * W + u]
      if (other === own_ || (other < ground && own_ < ground)) continue
      if ((other < ground || own_ < ground) || (Math.abs(u) + Math.abs(v) < 2 && other > own_)) { line = true; break }
    }
    const c = line ? ink : colors[own_]
    dots.set([c[0], c[1], c[2], 255], i * 4)
  }
  return { dots, wide: W, high: H }
}

/** The same as something an img can show. */
export async function littleCard(whole: House): Promise<string | null> {
  const { house, outer } = await dressed(whole)
  const it = little(house, outer)
  const canvas = document.createElement('canvas')
  const pen = canvas.getContext('2d')
  if (!it || !pen) return null
  Object.assign(canvas, { width: it.wide, height: it.high })
  pen.putImageData(new ImageData(it.dots, it.wide, it.high), 0, 0)
  const blob = await new Promise<Blob | null>((done) => canvas.toBlob(done, 'image/webp', 0.92))
  return blob && URL.createObjectURL(blob)
}
