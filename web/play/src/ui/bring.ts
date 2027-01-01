import { dismiss, getReady } from '@/scene/earth/sketcher'
import { streetAhead } from '@/state/ahead'
import { bringHome } from '@/state/home'
import { bringMe, me } from '@/state/me'

/** Who plays, their home, their street and those who draw it, all at once: each of them takes its time, and so does the program. Only in the browser: see House.tsx.
 * True if they haven't said yet when they were born: until then the server hands out nothing else, and nobody goes on asking it. */
export async function bring(): Promise<boolean> {
  const home = bringHome()
  home.catch(() => {}) // it is heard below
  getReady()
  await bringMe()
  if (me()?.ask) {
    dismiss()
    return true
  }
  streetAhead(me())
  await home
  return false
}
