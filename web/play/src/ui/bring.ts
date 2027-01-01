import { getReady } from '@/scene/earth/sketcher'
import { streetAhead } from '@/state/ahead'
import { bringHome } from '@/state/home'
import { bringMe, me } from '@/state/me'

/** Who plays, their home, their street and those who draw it, all at once: each of them takes its time, and so does the program. Only in the browser: see House.tsx. */
export async function bring() {
  const home = bringHome()
  home.catch(() => {}) // it is heard below
  getReady()
  await bringMe()
  streetAhead(me())
  await home
}
