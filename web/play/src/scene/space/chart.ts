/**
 * How one looks at the chart, from a ball that fills the picture to all the galaxies there are: what is up, how fast it zooms, the way from one
 * view to another, and the worlds around a star. Light years; the frame is that of yearsOf() in rules/space/galaxy.ts, and what belongs to a star
 * is measured from it, since numbers that reach across a galaxy can't tell a planet from its moon.
 */
import * as T from 'three'
import { body, BODIES, type Body, type BodyId, daysAt, onGlobe, orbit, placeOf, turnOf, type V3 } from '@/rules/space/planets'
import { LIGHT_YEAR, yearsOf } from '@/rules/space/galaxy'
import { isMade, systemOf } from '@/rules/space/systems'
import { earthSheet, pictureOf } from '../earth/globe'

const RAD = Math.PI / 180
const smooth = (k: number) => { const v = Math.max(0, Math.min(1, k)); return v * v * (3 - 2 * v) }
/** How far a number is from one to another, by how many times it doubles on the way. */
export const between = (v: number, a: number, b: number) => smooth(Math.log(v / a) / Math.log(b / a))
const mix = (a: V3, b: V3, k: number): V3 => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k]
const long = (p: V3) => Math.hypot(...p)
/** The star of whatever there is, or itself. */
export const starAt = (id: BodyId): BodyId => { const b = body(id); return b.at ? id : b.round ? starAt(b.round.id) : 'sun' }

// ---------- what is up ----------
const way = (p: V3) => new T.Vector3(...yearsOf(p, true))
const framed = (x: V3, y: V3, z: V3) => new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(way(x), way(y), way(z))).invert()
const LEAN = 23.44 * RAD
/** The disc of the galaxy, the plane that the planets go around in, and the equator of the earth. */
const [DISC, PLANE, EQUATOR] = [new T.Quaternion(), framed([1, 0, 0], [0, 1, 0], [0, 0, 1]), framed([1, 0, 0], [0, Math.cos(LEAN), Math.sin(LEAN)], [0, -Math.sin(LEAN), Math.cos(LEAN)])]
export type Look = { turn: number; tip: number; reach: number }
/** The rows of it say what is right, down and toward us in the picture. What is flat lies flat: the earth's equator, then its orbit, then the galaxy. */
export function facing({ turn, tip, reach }: Look): [V3, V3, V3] {
  const q = EQUATOR.clone().slerp(PLANE, between(reach, 3e-8, 2e-6)).slerp(DISC, between(reach, 5e-3, 1.5)).invert()
  const [c, s, ct, st] = [Math.cos(turn), Math.sin(turn), Math.cos(tip), Math.sin(tip)]
  const row = (x: number, y: number, z: number) => new T.Vector3(x, y, z).applyQuaternion(q).toArray() as V3
  return [row(c, 0, -s), row(s * st, -ct, c * st), row(s * ct, st, c * ct)]
}
/** The turn and tip that have a spot of the earth in the middle of the picture, from close by. */
export function over(lat: number, lon: number, days: number): Pick<Look, 'turn' | 'tip'> {
  const [x, , z] = onGlobe(lat, lon + turnOf(body('earth'), days) / RAD)
  return { turn: Math.atan2(x, z), tip: lat * RAD }
}
/** And the spot that is there. */
export function under({ turn, tip }: Look, days: number) {
  const lon = Math.atan2(-Math.cos(turn), Math.sin(turn)) / RAD - turnOf(body('earth'), days) / RAD
  return { lat: tip / RAD, lon: ((((lon + 180) % 360) + 360) % 360) - 180 }
}

// ---------- from far to near ----------
/** Light years from the middle of the picture to its edge, at most, and at least where there is nothing to get close to. */
export const [WIDEST, OPEN] = [7e8, 3]
/** How close one gets to something: it fills most of the picture. */
export const floorOf = (id: BodyId | null) => { const b = id && body(id); return !b || b.mist || b.id === 'andromeda' ? OPEN : (b.radius / LIGHT_YEAR) * (b.rings ? 2.6 : 1.3) }
/** Between a planet and its sun, and between a sun and the next one, there is nothing: one passes over that more quickly. */
export const paceAt = (reach: number) => (reach < 1e-7 ? 1.2 : reach < 4e-6 ? 3 : reach < 2e-3 ? 1.4 : reach < 1.5 ? 6 : reach < 1e5 ? 1.5 : 2.2)
export const STEPS = ['ball', 'sun', 'stars', 'galaxy', 'many'] as const
export type Step = (typeof STEPS)[number]
export const stepAt = (reach: number): Step => (reach < 2e-7 ? 'ball' : reach < 0.05 ? 'sun' : reach < 1500 ? 'stars' : reach < 4e5 ? 'galaxy' : 'many')

/** on: the world in the middle, or the star itself. at: the star, or a spot out in the open. off: where the world is, from there. */
export type View = Look & { on: BodyId | null; at: V3; off: V3 }
/** Far enough out, it is the sun that is in the middle, and not the planet. */
export function middleOf(v: Pick<View, 'off' | 'reach'>): V3 {
  const d = long(v.off)
  const k = d ? 1 - between(v.reach / d, 0.35, 2.5) : 0
  return [v.off[0] * k, v.off[1] * k, v.off[2] * k]
}
/** The way from one view to another: out until both are in the picture, and in again on the other. k: from 0 to 1. */
export function glide(from: View, to: View, k: number): View {
  const e = smooth(k)
  const gap = Math.max(long([to.at[0] - from.at[0], to.at[1] - from.at[1], to.at[2] - from.at[2]]), long([to.off[0] - from.off[0], to.off[1] - from.off[1], to.off[2] - from.off[2]]))
  const top = gap > 0.6 * Math.max(from.reach, to.reach) ? gap * 1.2 : Math.max(from.reach, to.reach)
  const [out, back] = [Math.log(top / from.reach), Math.log(top / to.reach)]
  const gone = e * (out + back)
  const reach = out + back < 0.05 ? from.reach * (to.reach / from.reach) ** e : gone < out ? from.reach * Math.exp(gone) : top * Math.exp(out - gone)
  // what is under way moves with the picture: as much of the gap is left as there is of the way in
  const w = out + back < 0.05 ? e : back > 0.05 ? (gone < out ? 0 : 1 - (reach - to.reach) / (top - to.reach)) : (reach - from.reach) / (top - from.reach)
  const near = (a: number, b: number) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * e
  if (k >= 1) return { ...to }
  return { turn: near(from.turn, to.turn), tip: from.tip + (to.tip - from.tip) * e, reach, on: to.on, at: w >= 1 ? to.at : w <= 0 ? from.at : mix(from.at, to.at, w), off: mix(from.off, to.off, w) }
}
/** How long that takes, in seconds. */
export const takes = (from: View, to: View) => Math.min(1.9, 0.45 + 0.06 * Math.abs(Math.log(to.reach / from.reach)) + (from.at === to.at || long([to.at[0] - from.at[0], to.at[1] - from.at[1], to.at[2] - from.at[2]]) < from.reach ? 0 : 0.7))

// ---------- the worlds around a star ----------
export const relOf = (id: BodyId, days: number): V3 => yearsOf(placeOf(id, days, body(starAt(id)).at ?? [0, 0, 0]), true).map((v) => v / LIGHT_YEAR) as V3
/** One of them: where it is from its star, and the way it goes, from what it goes around. */
export type Near = { b: Body; at: V3; from: BodyId; way: V3[] }
const systems = new Map<string, Near[]>()
export function worldsOf(star: BodyId, days: number): Near[] {
  const key = `${star} ${Math.floor(days * 288)}`
  const known = systems.get(key)
  if (known) return known
  const all = isMade(star) ? systemOf(star) : star === 'sun' ? BODIES.filter((b) => !b.at && !b.craft && (!b.round || starAt(b.id) === 'sun')) : BODIES.filter((b) => !b.at && !b.craft && b.round && starAt(b.id) === star)
  const less = (p: V3) => yearsOf(p, true).map((v) => v / LIGHT_YEAR) as V3
  const made = all.filter((b) => b.id !== star).map((b): Near => {
    const from: BodyId = b.id === 'moon' ? 'earth' : (b.round?.id ?? star)
    const ring = b.id === 'moon' ? Array.from({ length: 72 }, (_, i) => { const d = days + (27.32 * i) / 72; const [p, e] = [placeOf('moon', d), placeOf('earth', d)]; return less([p[0] - e[0], p[1] - e[1], p[2] - e[2]]) })
      : b.round ? Array.from({ length: 96 }, (_, i) => { const a = (i / 96) * Math.PI * 2; return less([Math.cos(a) * b.round!.km, Math.sin(a) * b.round!.km * 0.06, -Math.sin(a) * b.round!.km]) })
      : orbit(b.id, 160).map(less)
    return { b, at: relOf(b.id, days), from, way: ring }
  })
  if (systems.size > 20) systems.clear()
  systems.set(key, made)
  return made
}

// ---------- a ball ----------
const PLAIN: Partial<Record<BodyId, string>> = { mercury: '#a99c92', venus: '#ecc56f', earth: '#4f9fd8', moon: '#cdd0dc', mars: '#d9694a', jupiter: '#e0b088', saturn: '#ecd59f', uranus: '#a6e3e4', neptune: '#4f74d9', pluto: '#d9c2a8', thursday: '#6d8f78', diner: '#6f6a86', proximab: '#a8523c', trappiste: '#c9b79a', twindunes: '#e8b56a', keplerb: '#d9a07a' }
export const colorOf = (b: Body) => b.star ?? PLAIN[b.id] ?? b.world?.paint.base ?? '#b9a7d6'
type Drawing = { w: number; h: number; data: Uint8ClampedArray }
const drawings = new Map<BodyId, Drawing | null>()
/** Has the earth painted, for whoever may be about to look at it. */
export const readyEarth = () => void drawingOf(body('earth'))
/** What is painted on a world, once it is there. */
function drawingOf(b: Body): Drawing | null {
  const had = drawings.get(b.id)
  if (had !== undefined) return had
  drawings.set(b.id, null)
  const take = (c: HTMLCanvasElement) => void drawings.set(b.id, { w: c.width, h: c.height, data: c.getContext('2d')!.getImageData(0, 0, c.width, c.height).data })
  if (b.id === 'earth') void earthSheet().then(take, () => {})
  else setTimeout(() => take(pictureOf(b.id)), 0)
  return null
}
const kept = new Map<string, HTMLCanvasElement>()
const FINE = 300
/** The side of it that one sees, as a picture. rows: how one looks at it. sun: which way that is, as the chart has it. */
function sideOf(b: Body, d: Drawing, rows: [V3, V3, V3], sun: V3, days: number, n: number): HTMLCanvasElement {
  const key = `${b.id} ${n} ${rows.flat().map((v) => v.toFixed(3)).join()}`
  const had = kept.get(key)
  if (had) return had
  // from the picture to the ground: as yearsOf() has it, then upright, then turned
  const [lean, spun] = [b.tilt * RAD, turnOf(b, days)]
  const axes = ([[1, 0, 0], [0, Math.cos(lean), Math.sin(lean)], [0, -Math.sin(lean), Math.cos(lean)]] as V3[]).map((p) => yearsOf(p, true))
  const dot = (a: V3, c: V3) => a[0] * c[0] + a[1] * c[1] + a[2] * c[2]
  const m = axes.map((a) => rows.map((r) => dot(a, r)))
  const light = rows.map((r) => dot(r, sun))
  const c = document.createElement('canvas')
  c.width = c.height = n
  const p = c.getContext('2d')!
  const out = p.createImageData(n, n)
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const [u, v] = [((i + 0.5) / n) * 2 - 1, ((j + 0.5) / n) * 2 - 1]
    const t = 1 - u * u - v * v
    if (t < 0) continue
    const z = Math.sqrt(t)
    const [x, y, q] = [m[0][0] * u + m[0][1] * v + m[0][2] * z, m[1][0] * u + m[1][1] * v + m[1][2] * z, m[2][0] * u + m[2][1] * v + m[2][2] * z]
    const lon = ((Math.atan2(-q, x) - spun) / (Math.PI * 2) + 2.5) % 1
    const k = (Math.min(d.h - 1, Math.floor((0.5 - Math.asin(Math.max(-1, Math.min(1, y))) / Math.PI) * d.h)) * d.w + Math.min(d.w - 1, Math.floor(lon * d.w))) * 4
    const lit = b.star || light[0] * u + light[1] * v + light[2] * z > -0.04
    const o = (j * n + i) * 4
    out.data[o] = lit ? d.data[k] : d.data[k] * 0.42 + 12
    out.data[o + 1] = lit ? d.data[k + 1] : d.data[k + 1] * 0.42 + 12
    out.data[o + 2] = lit ? d.data[k + 2] : d.data[k + 2] * 0.5 + 34
    out.data[o + 3] = 255
  }
  p.putImageData(out, 0, 0)
  if (kept.size > 12) kept.delete(kept.keys().next().value!)
  kept.set(key, c)
  return c
}
const INK = '#1d1526'
/** Draws a world or a star, r pixels to its edge. */
export function drawBall(p: CanvasRenderingContext2D, b: Body, x: number, y: number, r: number, rows: [V3, V3, V3], sun: V3, days: number, moving = false) {
  const color = colorOf(b)
  p.save()
  p.translate(x, y)
  if (b.star) {
    // rays, in two flat shades
    for (const [far, n, alpha] of [[1.75, 16, 0.22], [1.38, 16, 0.5]] as const) {
      p.globalAlpha = alpha
      p.fillStyle = color
      p.beginPath()
      for (let i = 0; i < n * 2; i++) { const a = (i / (n * 2)) * Math.PI * 2; const q = r * (i % 2 ? far * 0.8 : far); p.lineTo(Math.cos(a) * q, Math.sin(a) * q) }
      p.fill()
    }
    p.globalAlpha = 1
  }
  const ring = (front: boolean) => {
    if (!b.rings) return
    // its rings lie around its equator: an ellipse, as wide as they are and as thin as one sees them from here
    const lean = b.tilt * RAD
    const pole = yearsOf([0, Math.cos(lean), Math.sin(lean)], true)
    const n = rows.map((q) => q[0] * pole[0] + q[1] * pole[1] + q[2] * pole[2])
    p.save()
    p.rotate(Math.atan2(n[1], n[0]) + Math.PI / 2)
    const thin = b.rings[1] - b.rings[0] < 0.1
    const mid = ((b.rings[0] + b.rings[1]) / 2) * r
    const flat = Math.max(0.03, Math.abs(n[2]))
    p.scale(1, flat)
    p.beginPath()
    p.arc(0, 0, mid, front !== n[2] < 0 ? 0 : Math.PI, front !== n[2] < 0 ? Math.PI : Math.PI * 2)
    Object.assign(p, { lineWidth: thin ? Math.max(1, r * 0.05) : (b.rings[1] - b.rings[0]) * r, strokeStyle: thin ? '#c9eef0' : '#d8c08c' })
    p.stroke()
    if (!thin && r > 9) { p.lineWidth = r * 0.08; p.strokeStyle = '#6d5b3f'; p.beginPath(); p.arc(0, 0, mid * 1.06, front !== n[2] < 0 ? 0 : Math.PI, front !== n[2] < 0 ? Math.PI : Math.PI * 2); p.stroke() }
    p.restore()
  }
  ring(false)
  const d = !b.star && !b.dark && r > 15 ? drawingOf(b) : null
  p.beginPath()
  p.arc(0, 0, r, 0, 7)
  p.save()
  p.clip()
  if (d) {
    p.imageSmoothingQuality = 'high'
    p.drawImage(sideOf(b, d, rows, sun, days, moving ? 180 : FINE), -r, -r, r * 2, r * 2)
  } else {
    p.fillStyle = b.dark ? '#000' : color
    p.fillRect(-r, -r, r * 2, r * 2)
    if (b.star) { p.fillStyle = '#ffffff'; p.globalAlpha = 0.45; p.beginPath(); p.arc(0, 0, r * 0.72, 0, 7); p.fill() }
    else if (!b.dark) {
      // the night side: the half away from the sun, and more or less of it by how much one looks at that side
      const s = rows.map((q) => q[0] * sun[0] + q[1] * sun[1] + q[2] * sun[2])
      p.fillStyle = '#1b1440'
      p.globalAlpha *= 0.55
      p.rotate(Math.atan2(s[1], s[0]))
      p.beginPath()
      p.arc(0, 0, r, Math.PI / 2, Math.PI * 1.5)
      p.ellipse(0, 0, Math.min(1, Math.abs(s[2])) * r, r, 0, -Math.PI / 2, Math.PI / 2, s[2] > 0)
      p.fill()
    }
  }
  p.restore()
  if (r > 5) { p.beginPath(); p.arc(0, 0, r, 0, 7); Object.assign(p, { lineWidth: Math.min(3.5, 1 + r * 0.02), strokeStyle: b.dark ? '#ffb46b' : INK }); p.stroke() }
  ring(true)
  p.restore()
}
export const today = (ms: number) => daysAt(ms)
