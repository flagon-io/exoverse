/** One's own hands around whatever has a grip, for whoever looks out of their own eyes. The same skin and sleeves as in the mirror. */
import * as T from 'three'
import type { Looks } from '@/rules/people/looks'
import { deep, worm } from '@/engine/paint/clay'
import { BAR, clench, holds, SECOND, SLOPE, WRIST, wrap } from '@/scene/things/guns/clench'
import { c, Metal } from '@/scene/things/guns/kit'

type P = [number, number, number]
export const LONG = ['hoodie', 'coat', 'jacket']
export const SLEEVE: Partial<Record<Looks['top'], string>> = { coat: '#f4f1e8', jacket: '#f6f1e6' }
export const CUFF: Partial<Record<Looks['top'], 'bottom'>> = { jacket: 'bottom' }
/** two: with the left one on the second handle, or over a bar that goes across. */
export function fist(looks: Pick<Looks, 'skin' | 'top' | 'topColor' | 'bottomColor'>, faces: T.Material, lines: T.Material, two: boolean | 'bar' = false) {
  const m = new Metal()
  const [skin, cloth] = [c(looks.skin), c(SLEEVE[looks.top] ?? looks.topColor)]
  const cuff = CUFF[looks.top] ? c(looks.bottomColor) : deep(cloth, 0.86)
  const long = LONG.includes(looks.top)
  /** From the wrist to somewhere out of the picture. */
  const arm = (k: number, at: P, to: P) => {
    const [a, b] = [new T.Vector3(k * WRIST[0] + at[0], WRIST[1] + at[1], WRIST[2] + at[2]), new T.Vector3(...to)]
    if (k < 0 && two === 'bar') {
      const mid = new T.Vector3(...at)
      const it = holds(k, new T.Vector3(...SLOPE), b.clone().sub(mid))
      wrap((g) => { for (const o of [g].flat()) m.add(o.applyQuaternion(it.turn).translate(...at), skin) }, k)
      a.copy(mid).add(it.wrist)
    } else clench((g) => m.add(g, skin), k, at)
    const on = (t: number): P => a.clone().lerp(b, t).toArray() as P
    const limb = (from: number, till: number, thick: number[], color: T.Color, sides = 14) => m.add(worm(thick.map((_, i) => on(from + ((till - from) * i) / (thick.length - 1))), thick, { sides }), color)
    limb(0, 1, [0.064, 0.074, 0.09, 0.1], skin)
    if (long) limb(0.07, 1, [0.1, 0.12, 0.135, 0.15], cloth), limb(0.03, 0.13, [0.118, 0.128, 0.126], cuff)
    else limb(0.86, 1.1, [0.13, 0.14, 0.15], cloth)
  }
  arm(1, [0, 0, 0], [0.24, -0.76, 1.12])
  if (two === 'bar') arm(-1, BAR, [-1.0, -0.7, 0.86])
  else if (two) arm(-1, SECOND, [-0.62, -0.86, 0.78])
  return m.into(new T.Group(), faces, lines)
}
