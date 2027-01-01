import { hud, setHud, type Tab } from '@/state/game'
import { openPanel, panelOf } from './panels'

/**
 * The pages about players: somebody's own, by their username, or who is best at something, as "by/portals". They open over the title, where
 * each has an address, and in the middle of the game. Either way one step back leads to the page that one came from.
 */
type From = 'social' | 'feats'
type Stop = { from: From } | { whom: string }
let trail: Stop[] = []
let at: Stop | null = null

const PANEL = { social: 'social', feats: 'achievements' } as const satisfies Record<From, string>
function go(to: Stop) {
  at = to
  const inside = !!hud().over
  if ('whom' in to) return inside ? setHud({ over: 'players', whom: to.whom }) : openPanel('players', to.whom || null)
  return inside ? setHud({ over: to.from as Tab }) : openPanel(PANEL[to.from])
}
/** from: the page that the button is on, if it is none of these. */
export function openPlayers(whom: string, from?: From) {
  trail = from ? [{ from }] : at ? [...trail, at] : trail
  go({ whom })
}
/** Returns false when there is nothing to go back to. */
export function backFromPlayers(): boolean {
  const to = trail.pop()
  if (!to) return false
  go(to)
  return true
}
/** What is on the page now, however one got there: by its address as well. */
export const atPlayers = (whom: string) => void (at = { whom })
/** One that was shut doesn't lead back to anywhere. */
export function leftPlayers() {
  if (hud().over !== 'players' && panelOf(location.pathname).panel !== 'players') [trail, at] = [[], null]
}
