/** What there is to see from the wall of Umbra: whether the sun has turned the town towards the earth, and which side of the earth has day. */
import { body, fromGlobe, onGlobe, placeOf, siteNamed, turnOf, wayTo } from '../space/planets'

/** Whether the earth stands over the wall. The sun goes around once in about four weeks, as seen from here, so it does for two of them. */
export function overTheWall(days: number) {
  const [e, t] = [placeOf('earth', days), turnOf(body('sun'), days) + (siteNamed('umbra')!.lon * Math.PI) / 180]
  return e[0] * Math.cos(t) - e[2] * Math.sin(t) > 0
}
/** In how many days that changes, rounded up. */
export function turnsIn(days: number) {
  const now = overTheWall(days)
  for (let n = 1; n < 30; n++) if (overTheWall(days + n) !== now) return n
  return 30
}
/** Where on the earth the sun stands straight overhead. It is the middle of what one sees from there. */
export const noonAt = (days: number) => fromGlobe(wayTo('sun', days, 0, 0))
/** The way that spot has from the middle of a globe that stands upright. */
export const noonWay = (days: number) => { const { lat, lon } = noonAt(days); return onGlobe(lat, lon) }
const OVER: [from: number, name: string][] = [[-170, 'the Pacific'], [-112, 'the Americas'], [-38, 'the Atlantic'], [-14, 'Africa'], [45, 'the Indian Ocean'], [72, 'India'], [90, 'the far end of Asia'], [130, 'the Pacific']]
/** What lies there, more or less. */
export const noonOver = (days: number) => { const { lon } = noonAt(days); return OVER.findLast(([from]) => lon >= from)?.[1] ?? 'the Pacific' }
