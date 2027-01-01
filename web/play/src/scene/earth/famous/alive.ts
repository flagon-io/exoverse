/** Stone that talks: a block of jaw that goes down and up, and lids that come down over the eyes, once in a while and in no hurry. */
import type * as T from 'three'
import type { Alive, Loosened } from './rushmore'

const { sin, cos, min, max, floor } = Math
const soft = (k: number) => { const t = min(1, max(0, k)); return t * t * t * (t * (6 * t - 15) + 10) }
const dot = (n: number) => { const v = sin(n * 12.9898 + 4.1) * 43758.5453; return v - floor(v) }
/** Puts a piece where it is at that much of its way, 0 to 1. home: where its corners are at 0. down: how far it fell from there. */
export function put(at: { [n: number]: number }, { index, by, about, axis, angle }: Loosened, home: Float32Array, k: number, down = 0) {
  if (about && axis) {
    const [c, s] = [cos(angle! * k), sin(angle! * k)]
    const [u, v, w] = axis
    for (let i = 0; i < index.length; i++) {
      const [x, y, z] = [home[i * 3] - about[0], home[i * 3 + 1] - about[1], home[i * 3 + 2] - about[2]]
      const d = (u * x + v * y + w * z) * (1 - c)
      at[index[i] * 3] = about[0] + x * c + (v * z - w * y) * s + u * d
      at[index[i] * 3 + 1] = about[1] + y * c + (w * x - u * z) * s + v * d
      at[index[i] * 3 + 2] = about[2] + z * c + (u * y - v * x) * s + w * d
    }
  } else for (let i = 0; i < index.length; i++) for (let n = 0; n < 3; n++) at[index[i] * 3 + n] = home[i * 3 + n] + by![n] * k - (n === 1 ? down : 0)
}
export const homeOf = (at: ArrayLike<number>, { index }: Loosened) => { const out = new Float32Array(index.length * 3); index.forEach((n, i) => { for (let c = 0; c < 3; c++) out[i * 3 + c] = at[n * 3 + c] }); return out }

/** How long a lid takes to come down, stays there, and takes to go up again. */
export const BLINK = { down: 1.5, shut: 0.6, up: 2 }
export const lidsAt = (t: number) => (t < 0 ? 0 : t < BLINK.down ? soft(t / BLINK.down) : t < BLINK.down + BLINK.shut ? 1 : 1 - soft((t - BLINK.down - BLINK.shut) / BLINK.up))

export function startAlive(all: Alive[], [faces]: { geometry: T.BufferGeometry }[]) {
  const p = faces.geometry.getAttribute('position') as T.BufferAttribute
  const at = p.array as Float32Array
  let luck = 1
  const next = () => dot((luck += 1))
  const part = (m: Loosened) => {
    const home = homeOf(at, m)
    const from = m.index.reduce((a, b) => min(a, b), 1e9)
    const many = m.index.reduce((a, b) => max(a, b), 0) + 1 - from
    let was = '0 0'
    return (k: number, down = 0) => {
      const now = `${k} ${down}`
      if (now === was) return
      was = now
      put(at, m, home, k, down)
      // only that piece goes to the card, and not the whole mountain
      p.addUpdateRange(from * 3, many * 3)
      p.needsUpdate = true
    }
  }
  const heads = all.map((a, i) => ({ jaw: part(a.jaw), lids: a.lids.map(part), crumbs: a.crumbs.map(part), left: 0, open: 0, from: 0, to: 0, t: 1, long: 1, fell: 99, blink: -(4 + i * 7 + next() * 6) }))
  return {
    talk(who: number, seconds: number) {
      const h = heads[who]
      if (!h) return
      if (seconds > 0 && !h.left && h.open < 0.01 && h.fell > 3) h.fell = 0
      h.left = seconds
    },
    tick(seconds: number) {
      heads.forEach((h, i) => {
        h.left = max(0, h.left - seconds)
        h.t += seconds / h.long
        const shut = !h.left && h.to > 0
        if (h.t >= 1 || (shut && h.t > 0.5)) {
          // down, and most of the way up again: a word takes as long as it takes a block of that size
          const to = h.left ? (h.to > 0.4 ? 0.12 * next() : 0.6 + 0.4 * next()) : 0
          if (to !== h.to || h.open) { h.from = h.open; h.to = to; h.t = 0; h.long = 0.55 + 0.3 * next() + 0.3 * Math.abs(to - h.open) }
        }
        h.open = h.from + (h.to - h.from) * soft(h.t)
        h.jaw(h.open)
        const before = h.blink
        if ((h.blink += seconds) >= BLINK.down + BLINK.shut + BLINK.up) h.blink = -(15 + 25 * next())
        // now and then the one beside sees it, and thinks of it as well
        const beside = heads[(i + 1) % heads.length]
        if (before < 0 && h.blink >= 0 && beside.blink < -4 && next() < 0.3) beside.blink = -0.7
        for (const lid of h.lids) lid(lidsAt(h.blink))
        if (h.fell < 3) {
          h.fell += seconds
          h.crumbs.forEach((c, n) => { const t = h.fell - n * 0.09; c(t > 0 && t < 2.2 ? 1 + t * 0.12 : 0, t > 0 && t < 2.2 ? 16 * t * t : 0) })
        }
      })
    },
  }
}
