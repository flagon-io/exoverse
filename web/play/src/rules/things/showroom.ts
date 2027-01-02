/**
 * A shop for things one drives: each on a stand of its own, with room to walk around it, the dearest next to the window. What they have is
 * in vehicles.ts. As in any shop x runs along the front and z out of it.
 */
import { dice } from '../base/rough'
import type { Fixture, Store } from './stores'
import { RIDES, soldAt } from './vehicles'

/** In feet: between two of them, from the walls, how far a stand goes past what is on it, how high it is, and the most there are of a kind. */
const [APART, WALL, EDGE, HIGH, MOST] = [3.4, 1.6, 1, 0.45, 2]
/** How deep the room is at most. What is behind it is where they fix them, and nobody gets in there. */
const DEEP = 46
export const sells = (trade?: string) => trade === 'luxury' || trade === 'cycles'
export function shallow(s: Store): Store {
  if (s.d <= DEEP + 2) return s
  const w = s.w / 2
  return { ...s, d: DEEP, rest: [...s.rest, { outline: [[-w, -s.d], [w, -s.d], [w, -DEEP], [-w, -DEEP]], high: s.top }] }
}

export function showroom(s: Store, trade: 'luxury' | 'cycles', seed: number, till: Fixture): Fixture[] {
  const out = [till]
  const rides = soldAt(trade)
  const roll = dice(seed)
  const first = Math.floor(roll() * 2)
  const clear = (x: number, z: number, w: number, d: number) => {
    const [l, r, back, front] = [x - w / 2, x + w / 2, z - d / 2, z + d / 2]
    if (l < -s.w / 2 + WALL || r > s.w / 2 - WALL || back < -s.d + WALL || front > -2.6) return false
    // the way in, and as far as the till
    if (l < s.door.u + 3.2 && r > s.door.u - 3.2 && front > till.z - 5) return false
    // whoever works there, and whoever pays
    if (l < till.x + till.w / 2 + 2 && r > till.x - till.w / 2 - 2 && front > till.z - 6 && back < till.z + 6) return false
    return out.every((o) => o === till || l > o.x + o.w / 2 + APART || r < o.x - o.w / 2 - APART || back > o.z + o.d / 2 + APART || front < o.z - o.d / 2 - APART)
  }
  let missed = 0
  for (let i = 0; i < rides.length * MOST && missed < rides.length; i++) {
    const ride = rides[i % rides.length]
    const [w, long] = [RIDES[ride].size[0] + EDGE * 2, RIDES[ride].size[1] + EDGE * 2]
    const spot = (() => {
      for (const k of [first, 1 - first]) {
        const [a, b] = k ? [long, w] : [w, long]
        for (let z = -2.7 - b / 2; z > -s.d + b / 2; z -= 2) for (let n = 0; n * 2 < s.w; n++) {
          const x = (n % 2 ? -1 : 1) * Math.ceil(n / 2) * 2
          if (clear(x, z, a, b)) return { x, z, w: a, d: b, face: k ? 90 : 0 }
        }
      }
      return null
    })()
    if (!spot) { missed++; continue }
    missed = 0
    out.push({ kind: 'stand', ride, h: HIGH, ...spot })
  }
  return out
}
