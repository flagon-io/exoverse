/** Going to the home of a friend. Where it is the server only tells friends and housemates. */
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
  if (!home) return who.with ? `${who.name} lives with somebody you don’t know` : `${who.name} has no home yet`
  if (voyaging()) return 'Come back to the earth first'
  const old = playing()
  setHud({ over: null })
  travel({ kind: 'ink', name: `${who.name}’s place`, go: () => (startAt(home.at, home.yaw ?? undefined), again()), arrival: () => (playing() === old ? null : (playing()?.arrival() ?? null)), land: () => playing()?.land() })
}
