/**
 * Where the bridge touches a world. It never lies on the ground: it comes down out of the sky onto a round of stone steps, and ends there. Next to them
 * stands the marker with that world on top, and at every landing there is an inn. From there on it is an ordinary path. docs/story.md, "The bridge".
 */
import * as T from 'three'
import { band, type Strip, through } from './band'
import { build, halo, v } from './scarf'
import type { V } from './studio'
import { marker, onto, STEP, steps } from './worlds'

/** What an ordinary path looks like. */
export const GRAVEL = '#efd9a8'
type Glow = (c: T.Camera) => void

type To = {
  /** Where in the sky it is lost from sight. */ to: V
  /** The world that it comes down on, over there, and on which side of it it goes up. */ onto?: { at: V; r: number; by?: -1 | 1 }
  name?: string; k?: number; strip?: Strip
  /** Half as wide as it is at its foot. */ wide?: number
  /** How steeply it goes up, and how far to the side it swings. */ steep?: number; swing?: number
  lamps?: boolean; /** Whether they burn. */ on?: boolean
  /** On which side the marker stands, and how it is turned. */ side?: -1 | 1; turn?: number
  /** Which parts of it are still there, along its way from 0 to 1. */ left?: [from: number, to: number][]
  colors?: [stone: string, light: string]
}
/** The steps, two lamps, the marker, and the bridge, which goes up and gets thinner until it is a thread. */
export function landing(scene: T.Object3D, at: V, { to, name, k = 1, strip = 'bridge', wide = 3, steep = 0.34, swing = 0, lamps = true, on = true, side = -1, turn = 0, left = [[0, 1]], colors, onto: there }: To) {
  const r = (wide + 1.5) * k
  const h = STEP * k
  steps(scene, at, r, k, colors)
  const top = v(at).add(v([0, h + 0.05, 0]))
  const away = v([to[0] - at[0], 0, to[2] - at[2]])
  const far = away.length()
  away.normalize()
  const across = v([-away.z, 0, away.x])
  const p = (a: number, up: number, s = 0) => top.clone().addScaledVector(away, far * a).add(v([0, (to[1] - top.y) * up, 0])).addScaledVector(across, swing * s)
  // to where it passes the other world, and not to that world itself, or it would cross the face of it
  const rise = (last: T.Vector3[]) => [[0.12, 0.05], [0.45, 0.32]].map(([a, u]) => { const q = top.clone().lerp(last[0], a); q.y = top.y + (last[0].y - top.y) * u; return q }).concat(last)
  // flat where one steps off it, then up like the side of a hill
  const line = new T.CatmullRomCurve3([top.clone().addScaledVector(away, -r * 0.5), top.clone().addScaledVector(away, r * 0.6).add(v([0, 0.25 * k, 0])), ...(there ? rise(onto(there, top, there.by ?? 1)) : [p(0.14, 0.14 * steep * 2, 0.5), p(0.38, steep, 1), p(0.7, 0.72, 0.6), v(to)])], false, 'centripetal')
  // it is as wide out there as it is here: what makes it a thread is the way
  const broad = (t: number) => wide * k * Math.max(there ? 0.62 : 0.05, (1 - t) ** 1.25)
  const spot = through(line, broad)
  for (const [a, b] of left) band(scene, (t, s, lift) => { const q = a + (b - a) * t; return spot(q, s, lift * Math.max(0.15, 1 - q)) }, strip, { steps: 420, up: 0, over: 0.16, both: true })
  const rings: Glow[] = []
  const post = ([x, y, z]: V, q: number) => { build(scene, (m) => m.lamp(0, 0, 9, '#ffd98a', on), [x, y, z]).scale.setScalar(q); if (on) rings.push(halo(scene, [x, y + 10.4 * q, z + q], 4.2 * q, '#ffd98a', 0.24)) }
  if (lamps) {
    for (const s of [-1, 1]) post(top.clone().addScaledVector(across, s * (r + 1.9 * k)).addScaledVector(away, r * 0.2).add(v([0, -h, 0])).toArray() as V, k * 0.95)
  }
  if (name) { const q = top.clone().addScaledVector(across, side * (r + 7 * k)).addScaledVector(away, -r * 0.9); marker(scene, name, [q.x, at[1] - 0.3, q.z], turn, k * 1.15) }
  return { line, spot, top: top.toArray() as V, glow: (c: T.Camera) => { for (const f of rings) f(c) } }
}
