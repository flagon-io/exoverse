/** The jetpack while somebody plays: on their back, with a gauge of how high it still goes, and a word when that is all. The same on the earth and off it. */
import { packOf, spent } from '@/rules/things/pack'
import { onLand } from './perks'
import { strapOn, type Worn } from '@/scene/things/pack'
import type { Person } from '@/scene/people/person'
import { hud, note, setHud } from '@/state/game'
import { story } from '@/state/story'
import { wishes } from '@/engine/base/wishes'

export type Lifting = { person: Person; /** Whether it is on their back at all, and whether it is switched on. */ here: boolean; on: boolean; /** Whether it pushes right now. */ push: boolean; grounded: boolean; /** Feet over whatever is below. */ over: number }
/** hills: whether it is the earth, where the ground is only bent when it is drawn, and whoever stands on it as well. */
export function startLift(hills: boolean) {
  let worn: { of: string; by: Person; is: Worn } | null = null
  let [time, stuck, told] = [0, 0, -1]
  let [held, down, flew] = [false, false, false]
  return {
    get pack() { return packOf(story()) },
    /** Whether it goes down, by whether that key is held. It is the one for running as well, so whoever takes off at a run has to press it anew. */
    down(key: boolean, aloft: boolean) { down = key && aloft && (down || !held); held = key; return down },
    tick({ person, here, on, push, grounded, over }: Lifting, seconds: number) {
      const pack = packOf(story())
      const of = `${pack.flames} ${pack.fins}`
      if (worn && (worn.of !== of || worn.by !== person)) worn.is.dispose(), worn = null
      if (!worn && here) { worn = { of, by: person, is: strapOn(person, pack) }; if (hills) onLand(worn.is.root) }
      if (worn) { worn.is.root.visible = here; worn.is.burn(here && push, time += seconds) }
      const up = here && on && !grounded && over > 6
      const lift = up ? { over: Math.round(Math.min(over, 9999)), high: pack.high } : null
      if (lift?.over !== hud().lift?.over || lift?.high !== hud().lift?.high) setHud({ lift })
      if (up && !flew) { flew = true; note('Space goes up, Shift goes down. With both of them you stay where you are', 'jetpack') }
      // said once for each flame, by whoever has pushed against it for a moment
      stuck = up && push && spent(over, pack.high) ? stuck + seconds : 0
      if (stuck > 0.7 && told !== pack.flames) {
        told = pack.flames
        const { metric } = wishes()
        const high = metric ? `${Math.round(pack.high * 0.3048)} meters` : `${pack.high.toLocaleString('en-US')} feet`
        note(`That is as high as it goes: ${high} over whatever is below you${pack.flames < 2 ? '. The workbench in your lab has a longer flame' : ''}`, 'jetpack')
      }
    },
    stop() { worn?.is.dispose(); worn = null; if (hud().lift) setHud({ lift: null }) },
  }
}
