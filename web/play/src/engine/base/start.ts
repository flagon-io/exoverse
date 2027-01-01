import type { Where } from '@/rules/base/answers'
import type { Bound } from '@/game/voyage'

export type Start = { at: Where; /** The way one faces, in radians left of the back of the plan. */ yaw?: number } | 'home'
/** Where the next walk begins, when that isn't where the last one ended: another place, or the front walk of the home. */
let next: Start | null = null
export const startAt = (at: Where | 'home', yaw?: number, ship = false) => void ((next = at === 'home' ? at : { at, yaw }), (bound = null), (wheel = ship))
/** Whether that is in the ship, up in the air. */
let wheel = false
export const atWheel = () => { const was = wheel; wheel = false; return was }
/** Where a trip off the earth begins. It goes on there until someone starts from somewhere else. */
let bound: Bound | null = null
export const spaceBound = () => bound
export const startOut = (to: Bound) => void (bound = to)
/** Down on the earth again, without starting over. */
export const stay = () => void (bound = null)
/** Whether the way off the earth was a door that stands in one's house and stays there, so that one comes back out of it and not to the front walk. */
let stands = false
export const byDoor = (on: boolean) => void (stands = on)
export const doorStands = () => stands
export const begin = () => {
  const was = next
  next = null
  return was
}

/** The page was loaded again in the middle of a game: the curtain is up before anything else is, and the game that starts behind it has to know that nobody else puts one up. */
let resumed = false
export const resume = () => void (resumed = true)
export const resumes = () => { const was = resumed; resumed = false; return was }

/** Whether the game that has just ended was only drawn anew, and goes right on. Then nobody comes from the menu, and nothing unfolds. */
const page = globalThis as { redrawn_?: boolean }
export const redraw = (on: boolean) => void (page.redrawn_ = on)
export const redrawn = () => !!page.redrawn_
