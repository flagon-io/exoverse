/** Everything at once, without the story: for building the game, and for whoever looks after a world. Nothing of it is kept. */
import { me } from './me'
import { wish, wishes } from '@/engine/base/wishes'

/** Whether one may. The server says so: anybody on a development server, and only the host of a real one. */
export const mayBeGod = () => !!me()?.god
export const god = () => mayBeGod() && wishes().god
/** Turns it on or off. The story one is in waits exactly where it is, and the page loads anew. */
export function beGod(on: boolean) {
  if (on === wishes().god) return
  wish({ god: on })
  void import('./story').then((m) => m.settled()).finally(() => location.reload())
}
