/** The front steps of every capitol: whoever walks up to the door of one gets into the hall, and from there down to the counter. */
import type { Standing } from '@/rules/base/answers'
import { turned } from '@/rules/home/house'
import type { Point } from '@/rules/home/plan'
import { seats } from '@/state/seats'
import { toCapitol } from './bureaus'

/** How wide the steps are to both sides of the middle, and how far they come out of the front, in feet. */
const [HALF, OUT] = [16, 46]
export function startSteps(at: (x: number, z: number) => Standing | null, spot: (id: string) => { x: number; z: number; turn: number } | null) {
  let here: { region: string; name: string } | null = null
  return {
    tick(x: number, z: number, afoot: boolean) {
      here = null
      const o = afoot ? at(x, z) : null
      const s = o && !o.gone && !o.work && seats().find((c) => (o.capital ? c.region === o.capital.region : c.drawn === o.id))
      const on = s && spot(o!.id)
      if (!on) return
      const [u, v]: Point = turned(0, 0, -on.turn, [x - on.x, z - on.z])
      if (Math.abs(u) < HALF && v > s.deep / 2 - 24 && v < s.deep / 2 + OUT) here = s
    },
    hint: () => here && { say: 'The front door', hint: 'E: go in' },
    key(code: string) {
      if (code !== 'KeyE' || !here) return false
      toCapitol(here.region, here.name, true)
      return true
    },
  }
}
