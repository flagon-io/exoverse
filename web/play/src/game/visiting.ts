/** Going to the home of somebody. Where it is the server only tells housemates, and whoever has a key to it. */
import type { Somebody } from '@/rules/base/answers'
import { playing, setHud, voyaging } from '@/state/game'
import { travel } from './portal'
import { startAt } from '@/engine/base/start'

/** Starts the walk anew, wherever that is now. */
export type Again = () => void
/** Goes there, or says why it can't. */
export function visit(who: Somebody | undefined, again: Again): string | void {
  const home = who?.home
  if (!who) return 'They aren’t here any more'
  if (!home) return `You need a key from ${who.name} to know where they live`
  if (voyaging()) return 'Come back to the earth first'
  const old = playing()
  setHud({ over: null })
  travel({ kind: 'ink', name: `${who.name}’s place`, go: () => (startAt(home.at, home.yaw ?? undefined), again()), arrival: () => (playing() === old ? null : (playing()?.arrival() ?? null)), land: () => playing()?.land() })
}
