import { dismiss, getReady } from '@/scene/earth/sketcher'
import { streetAhead } from '@/state/ahead'
import { bringHome } from '@/state/home'
import { bringMe, me } from '@/state/me'

/** Who plays, their home, their street and those who draw it, all at once: each of them takes its time, and so does the program. Only in the browser: see House.tsx.
 * It says what goes before all of it, if anything does: a new password, or when they were born. Until then the server hands out nothing else, and nobody goes on asking it. */
export async function bring(): Promise<'password' | 'born' | null> {
  const home = bringHome()
  home.catch(() => {}) // it is heard below
  getReady()
  await bringMe()
  const first = me()?.renew ? 'password' : me()?.ask ? 'born' : null
  if (first) {
    dismiss()
    return first
  }
  streetAhead(me())
  await home
  return null
}
