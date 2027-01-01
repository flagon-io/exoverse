/** Which of the homes that a browser has seen it goes on keeping. */
import { steps, type Tile } from '../base/geo'

/** of: for whom, how it was, and from where. at: when it was last looked at. */
export type Seen = { of: string; tile: Tile; at: number }

const apart = (a: Tile, b: Tile) => Math.hypot(...steps(a, b))
/**
 * Which ones go once there are too many: those farthest from where one lives and from where one is. One is at home far more than anywhere
 * else, so what is around it counts as closer than it is. Of those equally far it is whatever was not looked at for the longest.
 */
export function leaving(all: Iterable<[string, Seen]>, most: number, homes: Tile[], here: Tile): string[] {
  const far = (s: Seen) => Math.round(Math.min(apart(here, s.tile), ...homes.map((h) => apart(h, s.tile) / 4)))
  const list = [...all].map(([id, s]) => ({ id, at: s.at, far: far(s) }))
  return list.sort((a, b) => a.far - b.far || b.at - a.at).slice(most).map((o) => o.id)
}
