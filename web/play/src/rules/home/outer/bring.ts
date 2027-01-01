/**
 * Somebody's own model of a house, made into one of ours: few flat colors, few faces, ink where it bends, in feet, with its front to the
 * street and its foot on the ground. What was a picture on it becomes the color it has there on average.
 */
import { curve, type Part, readWorn, straight, writeGlb, type Worn } from '../../base/glb'
import { detailed, SPOTS } from './detail'
import { calmed, coarse, type Mesh, thinned, welded } from './thin'

/** What a home's model may be. The server asks the same: internal/hull. */
export const MOST = { faces: 14_000, bytes: 1_000_000, colors: 16, high: 120, wide: 200 }
/** And what Exoverse stands somewhere for everybody, which may be a tower, and there is only one of it. */
export const WORKS: typeof MOST = { faces: 20_000, bytes: 1_400_000, colors: 16, high: 2800, wide: 2800 }
/** What somebody can hand in, before it gets smaller. */
export const BROUGHT = { bytes: 120_000_000, faces: 3_000_000 }
/** The color of a picture at a spot of it, as three numbers from 0 to 255. */
export type Picture = (u: number, v: number) => readonly [number, number, number]

/** What a part is, by what whoever made it called it. */
export const OTHER = 0, GLASS = 1, DOOR = 2
const kindOf = ({ name, mesh }: Part) => {
  const said = `${name} ${mesh}`
  return /glass|window|glazing|vitre|fenster|ventana|glas\b/i.test(said) && !/frame|sill|shutter|trim/i.test(said) ? GLASS : /door|t[uü]r\b|porte|puerta/i.test(said) && !/frame|trim|outdoor|indoor|doorstep/i.test(said) ? DOOR : OTHER
}
/** One part of a file, as whoever made it called it. */
export type Piece = { name: string; faces: number }
/** Before it stands anywhere: as large as it came, with its colors. kinds: what each color stands for. out: which of its parts were left out. worn: its colors come from pictures, where they change for no reason one could see. */
export type Gathered = { parts: Piece[]; out: number[]; worn: boolean; mesh: Mesh; colors: string[]; kinds: number[]; size: [number, number, number]; faces: number; /** How far it has to turn for its walls to run along the plan. */ askew: number }

const hexOf = (c: ArrayLike<number>) => `#${[0, 1, 2].map((k) => Math.round(Math.min(255, Math.max(0, c[k]))).toString(16).padStart(2, '0')).join('')}`
const numbersOf = (c: string) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16))
/** How different two colors look, roughly. */
const unlike = (a: ArrayLike<number>, b: ArrayLike<number>) => { const m = (a[0] + b[0]) / 2; return (2 + m / 256) * (a[0] - b[0]) ** 2 + 4 * (a[1] - b[1]) ** 2 + (2 + (255 - m) / 256) * (a[2] - b[2]) ** 2 }

/** At most so many colors, each the average of what became it. Glass and doors keep to themselves. */
function fewer(all: { color: number[]; kind: number; area: number }[], most: number) {
  let groups = all.map((c, i) => ({ ...c, color: [...c.color], of: [i] }))
  // what hardly covers anything is put with what looks most like it, then the two that look most alike, and so on
  while (groups.length > 1) {
    let [best, a, b] = [Infinity, 0, 0]
    for (let i = 0; i < groups.length; i++) for (let j = i + 1; j < groups.length; j++) {
      if (groups[i].kind !== groups[j].kind) continue
      const [p, q] = [groups[i].area, groups[j].area]
      const d = unlike(groups[i].color, groups[j].color) * ((p * q) / (p + q || 1)) ** 0.5
      if (d < best) [best, a, b] = [d, i, j]
    }
    if (best === Infinity || (groups.length <= most && unlike(groups[a].color, groups[b].color) > 220)) break
    const [p, q] = [groups[a], groups[b]]
    const area = p.area + q.area || 1
    const one = { kind: p.kind, area, of: [...p.of, ...q.of], color: p.color.map((v, k) => (v * p.area + q.color[k] * q.area) / area) }
    groups = [...groups.filter((_, i) => i !== a && i !== b), one]
  }
  return groups.toSorted((p, q) => q.area - p.area)
}

const spanOf = (all: readonly Part[]) => {
  const ends = [Infinity, Infinity, Infinity, -Infinity, -Infinity, -Infinity]
  for (const { corners } of all) for (let i = 0; i < corners.length; i++) { const k = i % 3; ends[k] = Math.min(ends[k], corners[i]); ends[k + 3] = Math.max(ends[k + 3], corners[i]) }
  return [0, 1, 2].map((k) => ends[k + 3] - ends[k])
}
/** Whether all of it lies in one plane, whichever way that is turned. */
function level({ corners: c, triangles: t }: Part): boolean {
  let [best, way, at] = [0, [0, 0, 0], 0]
  for (let i = 0; i < t.length; i += 3) {
    const [a, b, d] = [t[i] * 3, t[i + 1] * 3, t[i + 2] * 3]
    const [ux, uy, uz, vx, vy, vz] = [c[b] - c[a], c[b + 1] - c[a + 1], c[b + 2] - c[a + 2], c[d] - c[a], c[d + 1] - c[a + 1], c[d + 2] - c[a + 2]]
    const n = [uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx]
    const long = Math.hypot(...n)
    if (long > best) [best, way, at] = [long, n.map((v) => v / long), a]
  }
  const off = best ** 0.5 / 50
  return best > 0 && t.every((v) => Math.abs([0, 1, 2].reduce((s, k) => s + (c[v * 3 + k] - c[at + k]) * way[k], 0)) < off)
}
/** What was only put around it for a picture of it: a sheet, such as a wall behind it or water below, that is far larger than all the rest. */
function scenery(parts: readonly Part[]): number[] {
  const spans = parts.map((p) => spanOf([p]))
  const sheet = parts.map((p) => p.triangles.length <= 36 && level(p))
  const rest = parts.filter((_, i) => !sheet[i])
  const long = Math.max(...spanOf(rest))
  return rest.length ? parts.flatMap((_, i) => (sheet[i] && Math.max(...spans[i]) > long * 1.5 ? [i] : [])) : []
}

/** Reads a file. without: which of its parts to leave out. By itself it leaves out scenery. pictures: how to look at those in it, one for each, or null for one that can't be opened. */
export async function gather(bytes: Uint8Array, pictures: (Picture | null)[], rest: () => Promise<unknown> = async () => {}, most = MOST, without?: readonly number[]): Promise<Gathered> {
  const whole: Worn[] = readWorn(bytes).filter((p) => p.triangles.length)
  const out = [...(without ?? scenery(whole))]
  const kept = whole.filter((_, i) => !out.includes(i))
  const came = kept.reduce((n, p) => n + p.triangles.length / 3, 0)
  if (!came) throw new Error('there is nothing in it to see')
  if (came > BROUGHT.faces) throw new Error(`it has ${Math.round(came / 1e6)} million faces. ${BROUGHT.faces / 1e6} million is the most`)
  const parts = detailed(kept, pictures, Math.max(...spanOf(kept)) / 350, 220_000)
  const faces = parts.reduce((n, p) => n + p.triangles.length / 3, 0)
  await rest()
  const total = parts.reduce((n, p) => n + p.corners.length, 0)
  const mesh: Mesh = { corners: new Float64Array(total), faces: new Uint32Array(faces * 3), paint: new Uint8Array(faces) }
  // first in steps of 12 out of 255: that is close enough to tell what there is
  const known = new Map<number, number>()
  const all: { color: number[]; kind: number; area: number }[] = []
  const first = new Uint16Array(faces)
  let [c, f] = [0, 0]
  for (const p of parts) {
    mesh.corners.set(p.corners, c * 3)
    const plain = numbersOf(p.color)
    const look = p.picture === undefined ? null : pictures[p.picture]
    const kind = kindOf(p)
    for (let i = 0; i < p.triangles.length; i += 3, f++) {
      const t = [p.triangles[i], p.triangles[i + 1], p.triangles[i + 2]]
      for (let k = 0; k < 3; k++) mesh.faces[f * 3 + k] = t[k] + c
      let color = plain
      if (p.shades) color = color.map((v, k) => 255 * curve(straight(v / 255) * ((p.shades![t[0] * 3 + k] + p.shades![t[1] * 3 + k] + p.shades![t[2] * 3 + k]) / 3)))
      if (look && p.on) {
        const sum = [0, 0, 0]
        for (const w of SPOTS) {
          const s = w[0] + w[1] + w[2]
          const [u, v] = [0, 1].map((k) => (p.on![t[0] * 2 + k] * w[0] + p.on![t[1] * 2 + k] * w[1] + p.on![t[2] * 2 + k] * w[2]) / s)
          look(u, v).forEach((n, k) => { sum[k] += n / SPOTS.length })
        }
        color = color.map((v, k) => 255 * curve(straight(v / 255) * straight(sum[k] / 255)))
      }
      const [r, g, b] = color.map((v) => Math.round(v / 12))
      const key = ((r * 32 + g) * 32 + b) * 4 + kind
      const at = (v: number, k: number) => p.corners[t[v] * 3 + k]
      const [ux, uy, uz, vx, vy, vz] = [at(1, 0) - at(0, 0), at(1, 1) - at(0, 1), at(1, 2) - at(0, 2), at(2, 0) - at(0, 0), at(2, 1) - at(0, 1), at(2, 2) - at(0, 2)]
      const area = Math.hypot(uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx) / 2
      let n = known.get(key)
      if (n === undefined) { known.set(key, (n = all.length)); all.push({ color: [0, 0, 0], kind, area: 0 }) }
      const o = all[n]
      const sum = o.area + area || 1
      o.color = o.color.map((v, k) => (v * o.area + color[k] * area) / sum)
      o.area += area
      first[f] = n
    }
    c += p.corners.length / 3
    await rest()
  }
  // the many shades of a picture are told apart by what covers the most
  const seen = all.map((o, i) => ({ ...o, i })).toSorted((a, b) => b.area - a.area)
  const [main, tail] = [seen.slice(0, 160), seen.slice(160)]
  const groups = fewer(main, most.colors)
  const to = new Uint8Array(all.length)
  groups.forEach((g, n) => g.of.forEach((i) => { to[main[i].i] = n }))
  for (const o of tail) {
    let [best, n] = [Infinity, 0]
    groups.forEach((g, i) => { const d = unlike(g.color, o.color) + (g.kind === o.kind ? 0 : 1e6); if (d < best) [best, n] = [d, i] })
    to[o.i] = n
  }
  for (let i = 0; i < faces; i++) mesh.paint[i] = to[first[i]]

  const ends = [Infinity, Infinity, Infinity, -Infinity, -Infinity, -Infinity]
  for (let i = 0; i < mesh.corners.length; i++) { const k = i % 3; ends[k] = Math.min(ends[k], mesh.corners[i]); ends[k + 3] = Math.max(ends[k + 3], mesh.corners[i]) }
  const size = [0, 1, 2].map((k) => ends[k + 3] - ends[k]) as [number, number, number]
  const long = Math.max(...size)
  if (!(long > 0) || !Number.isFinite(long)) throw new Error('it has no size')
  for (let i = 0; i < mesh.corners.length; i++) mesh.corners[i] -= i % 3 === 1 ? ends[1] : (ends[i % 3] + ends[(i % 3) + 3]) / 2
  await rest()
  const worn = parts.some((p) => p.shades || (p.picture !== undefined && pictures[p.picture]))
  const near = coarse(welded(mesh, long / 6000), 260_000, long)
  const one = worn ? calmed(near, (long / 70) ** 2, (c) => groups[c].kind !== OTHER) : near
  await rest()
  const few = await thinned(one, most.faces, long / 2500, rest)
  return { parts: whole.map((p) => ({ name: p.name || p.mesh, faces: p.triangles.length / 3 })), out, worn, mesh: few, colors: groups.map((g) => hexOf(g.color)), kinds: groups.map((g) => g.kind), size, faces: came, askew: askewOf(few) }
}

/** Which way most of its walls run, in degrees from -45 to 45 off the plan. */
function askewOf({ corners, faces }: Mesh): number {
  const by = new Float64Array(90)
  for (let i = 0; i < faces.length; i += 3) {
    const [a, b, c] = [faces[i] * 3, faces[i + 1] * 3, faces[i + 2] * 3]
    const [ux, uy, uz, vx, vy, vz] = [0, 1, 2].flatMap((k) => corners[b + k] - corners[a + k]).concat([0, 1, 2].map((k) => corners[c + k] - corners[a + k]))
    const [x, y, z] = [uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx]
    const flat = Math.hypot(x, z)
    if (flat < Math.abs(y) * 4) continue
    const at = ((Math.atan2(z, x) * 180) / Math.PI + 360) % 90
    by[Math.round(at) % 90] += flat
  }
  const near = [...by].map((_, i) => by[(i + 89) % 90] + by[i] * 2 + by[(i + 1) % 90])
  const top = near.indexOf(Math.max(...near))
  return top > 45 ? top - 90 : top
}

/** How it is to stand. high: feet from its foot to its top. turn: degrees clockwise, on top of what straightens it. tip: quarter turns onto its feet, for one that lies on its back. off: how much of it is under the ground, in feet. */
export type Stance = { high: number; turn: number; tip: 0 | 1 | 2 | 3; off: number }
export type Standing = { corners: Float32Array; faces: Uint32Array; paint: Uint8Array; wide: number; deep: number; high: number }
/** Stands it on a plan: its middle at 0, its front to the street, in feet. */
export function stood({ mesh, askew }: Gathered, { high, turn, tip, off }: Stance): Standing {
  const corners = new Float32Array(mesh.corners.length)
  const a = ((turn - (tip ? 0 : askew)) * Math.PI) / 180
  const [cos, sin] = [Math.cos(a), Math.sin(a)]
  const ends = [Infinity, Infinity, Infinity, -Infinity, -Infinity, -Infinity]
  for (let i = 0; i < corners.length; i += 3) {
    let [x, y, z] = [mesh.corners[i], mesh.corners[i + 1], mesh.corners[i + 2]]
    for (let k = 0; k < tip; k++) [y, z] = [z, -y]
    ;[x, z] = [x * cos - z * sin, x * sin + z * cos]
    const at = [x, y, z]
    for (let k = 0; k < 3; k++) { corners[i + k] = at[k]; ends[k] = Math.min(ends[k], at[k]); ends[k + 3] = Math.max(ends[k + 3], at[k]) }
  }
  const by = high / (ends[4] - ends[1] || 1)
  const foot = Math.max(0, Math.min(off, high - 7))
  const [mx, mz] = [(ends[0] + ends[3]) / 2, (ends[2] + ends[5]) / 2]
  for (let i = 0; i < corners.length; i += 3) { corners[i] = (corners[i] - mx) * by; corners[i + 1] = (corners[i + 1] - ends[1]) * by - foot; corners[i + 2] = (corners[i + 2] - mz) * by }
  let [faces, paint] = [mesh.faces, mesh.paint]
  if (foot > 0) {
    // what is all under the ground is nobody's concern, and it often is a plate that it stood on
    const stays: number[] = []
    for (let f = 0; f < paint.length; f++) if ([0, 1, 2].some((k) => corners[faces[f * 3 + k] * 3 + 1] > 0.02)) stays.push(f)
    faces = Uint32Array.from(stays.flatMap((f) => [mesh.faces[f * 3], mesh.faces[f * 3 + 1], mesh.faces[f * 3 + 2]]))
    paint = Uint8Array.from(stays, (f) => mesh.paint[f])
    for (let i = 1; i < corners.length; i += 3) corners[i] = Math.max(corners[i], -0.4)
  }
  // its middle is that of what is left
  const box = [Infinity, Infinity, -Infinity, -Infinity]
  for (const v of faces) { box[0] = Math.min(box[0], corners[v * 3]); box[2] = Math.max(box[2], corners[v * 3]); box[1] = Math.min(box[1], corners[v * 3 + 2]); box[3] = Math.max(box[3], corners[v * 3 + 2]) }
  const [cx, cz] = [(box[0] + box[2]) / 2 || 0, (box[1] + box[3]) / 2 || 0]
  for (let i = 0; i < corners.length; i += 3) { corners[i] -= cx; corners[i + 2] -= cz }
  return { corners, faces, paint, wide: box[2] - box[0], deep: box[3] - box[1], high: high - foot }
}

/** How high it probably is: as it says, for files are in meters, unless that is no house. */
export function guessed({ size }: Gathered, most = MOST): number {
  const [feet, wide] = [size[1] * 3.28084, Math.max(size[0], size[2]) * 3.28084]
  if (feet >= 9 && feet <= most.high && wide <= most.wide) return Math.round(feet)
  // no house is that large, but a tower may have come in feet
  if (most.high > 1000 && size[1] >= 9 && size[1] <= most.high) return Math.round(size[1])
  return Math.round(Math.min(26, (size[1] / Math.max(size[0], size[2])) * 60))
}
/** How much of its foot is a plate it was put on: where it suddenly gets a lot narrower, close to the ground. */
export function plate(s: Standing): number {
  let foot = 0
  const flat = new Map<number, number>()
  for (let f = 0; f < s.paint.length; f++) {
    const [a, b, c] = [0, 1, 2].map((k) => s.faces[f * 3 + k] * 3)
    const p = s.corners
    const up = Math.abs((p[b + 2] - p[a + 2]) * (p[c] - p[a]) - (p[b] - p[a]) * (p[c + 2] - p[a + 2])) / 2
    const [low, high] = [Math.min(p[a + 1], p[b + 1], p[c + 1]), Math.max(p[a + 1], p[b + 1], p[c + 1])]
    if (high - low > 0.15 || high < 0.05 || high > Math.min(6, s.high * 0.25)) continue
    const at = Math.round(high * 4)
    flat.set(at, (flat.get(at) ?? 0) + up)
  }
  for (const [at, area] of flat) if (area > s.wide * s.deep * 0.35) foot = Math.max(foot, at / 4 + 0.2) // a little more, so that nothing of it is left
  return foot
}

/** The same stance for the same file with other parts of it: as large as before, and without a plate. */
export function restood(at: Stance, from: Gathered, to: Gathered, most = MOST): Stance {
  const up = at.tip % 2 ? 2 : 1
  const next = { ...at, off: 0, high: Math.min(most.high, Math.max(8, (at.high * to.size[up]) / (from.size[up] || 1))) }
  return { ...next, off: plate(stood(to, next)) }
}

/** Its parts for a list to choose from, the largest first. n: which one in the file. */
export const listed = ({ parts, out }: Gathered) => parts.map((p, n) => ({ n, name: p.name || `Part ${n + 1}`, faces: p.faces, kept: !out.includes(n) })).toSorted((a, b) => Number(a.kept) - Number(b.kept) || b.faces - a.faces).slice(0, 40)

/** What is bent everywhere, such as rock, is rough: there only what bends a lot gets ink. A building mostly bends by a right angle. */
const SHARP = Math.cos((34 * Math.PI) / 180), ROUGH = Math.cos((62 * Math.PI) / 180)
/** Where its faces meet at an angle, end, or change color: that is where our ink goes. plain: which colors get no ink just for ending at another one of them. */
export function inked({ corners, faces, paint }: Pick<Standing, 'corners' | 'faces' | 'paint'>, plain: (color: number) => boolean = () => false): Uint32Array[] {
  const n = corners.length / 3
  const way = (f: number) => {
    const [a, b, c] = [0, 1, 2].map((k) => faces[f * 3 + k] * 3)
    const [ux, uy, uz, vx, vy, vz] = [corners[b] - corners[a], corners[b + 1] - corners[a + 1], corners[b + 2] - corners[a + 2], corners[c] - corners[a], corners[c + 1] - corners[a + 1], corners[c + 2] - corners[a + 2]]
    const m = [uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx]
    const long = Math.hypot(...m) || 1
    return m.map((v) => v / long)
  }
  const at = new Map<number, number[]>()
  for (let f = 0; f < paint.length; f++) for (let k = 0; k < 3; k++) {
    const [u, v] = [faces[f * 3 + k], faces[f * 3 + ((k + 1) % 3)]]
    const key = Math.min(u, v) * n + Math.max(u, v)
    const all = at.get(key)
    if (all) all.push(f)
    else at.set(key, [f])
  }
  const ways = Array.from(paint, (_, f) => way(f))
  // which side is which differs from file to file
  const bend = (f: number, g: number) => Math.abs(ways[f][0] * ways[g][0] + ways[f][1] * ways[g][1] + ways[f][2] * ways[g][2])
  let [some, much] = [0, 0]
  for (const [, [f, g]] of at) if (g !== undefined) { const b = bend(f, g); if (b < ROUGH) much++; else if (b < SHARP) some++ }
  const flat = some > much ? ROUGH : SHARP
  const out: number[][] = []
  for (const [key, all] of at) {
    const [u, v] = [Math.floor(key / n), key % n]
    // a hair of a line is only dirt
    if (Math.hypot(corners[u * 3] - corners[v * 3], corners[u * 3 + 1] - corners[v * 3 + 1], corners[u * 3 + 2] - corners[v * 3 + 2]) < 0.3) continue
    const [f, g] = all
    if (all.length === 2 && (paint[f] === paint[g] || (plain(paint[f]) && plain(paint[g]))) && bend(f, g) > flat) continue
    ;(out[paint[f]] ??= []).push(u, v)
  }
  return Array.from(out, (l) => Uint32Array.from(l ?? []))
}

/** It as a file of ours, the same as everything else that is a model here. */
export function filed(s: Standing, { colors, kinds, worn }: Pick<Gathered, 'colors' | 'kinds' | 'worn'>): Uint8Array {
  const lines = inked(s, (c) => worn && kinds[c] === OTHER)
  const parts = colors.flatMap((color, n) => {
    const back = new Map<number, number>()
    const spots: number[] = []
    const own = (v: number) => { let w = back.get(v); if (w === undefined) { back.set(v, (w = back.size)); spots.push(s.corners[v * 3], s.corners[v * 3 + 1], s.corners[v * 3 + 2]) } return w }
    const triangles: number[] = []
    for (let f = 0; f < s.paint.length; f++) if (s.paint[f] === n) for (let k = 0; k < 3; k++) triangles.push(own(s.faces[f * 3 + k]))
    const ink = Array.from(lines[n] ?? [], own)
    return triangles.length ? [{ color, triangles: Uint32Array.from(triangles), lines: Uint32Array.from(ink), corners: Float32Array.from(spots) }] : []
  })
  return writeGlb(parts, {})
}
