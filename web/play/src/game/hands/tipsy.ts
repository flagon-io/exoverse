/** What a couple too many do to the picture: it leans a little, slowly, and stops again. Nothing else. */
import type { Euler } from 'three'
import { sober, swayBy } from '@/rules/things/bars'

let [had, since] = [0, 0]
const now = () => performance.now() / 1000
export function drank(kick: number) {
  ;[had, since] = [Math.min(6, sober(had, now() - since) + kick), now()]
}
/** From 0 to 1. */
export const tipsy = () => (had ? swayBy(sober(had, now() - since)) : 0)
/** Tablets that fizz: says whether there is anything to be done about, and does it. */
export function sobered(take: boolean): boolean {
  const some = tipsy() > 0
  if (take) had = 0
  return some
}
let shown = 0
/** Leans whoever is on foot. calm: for people who have asked their computer for less of that. */
export function reel(eyes: Euler, seconds: number, calm: boolean) {
  shown += ((calm ? 0 : tipsy()) - shown) * Math.min(1, seconds * 0.8)
  if (shown < 0.002) return
  const t = now()
  eyes.z += shown * 0.045 * Math.sin(t * 0.7)
  eyes.y += shown * 0.02 * Math.sin(t * 0.43)
}
