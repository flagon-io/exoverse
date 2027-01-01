/** Back to how things were: for trying the game out over and over. Both load the page anew, since whatever runs still remembers. */
import { LEFTOVERS, NOWHERE } from '@/rules/story/carried'
import { call } from './live'
import { flush, forgetPlace, me, stayPut } from './me'
import { fresh } from '@/rules/base/fresh'
import { hush, save } from '@/engine/base/storage'
import { wish } from '@/engine/base/wishes'

const TIDY = ['house:ship', 'house:insides', 'house:walker'] as const
const PROGRESS = ['house:purse', 'house:garden', 'house:things', 'house:places', 'house:story'] as const
async function wipe(keys: readonly (keyof typeof NOWHERE)[], more: string[]) {
  for (const k of keys) save(k, NOWHERE[k], localStorage)
  // whatever still runs may not write down again where it is
  hush()
  for (const k of ['house:cars', 'house:desks', ...more]) localStorage.removeItem(k), sessionStorage.removeItem(k)
  await flush()
}
/** Every car, the ship, the doors, the desks and the player go back to where they start. Nothing that was earned is lost. */
export async function putBack() {
  await wipe(TIDY, [])
  location.reload()
}
/** After moving in somewhere: places are told from one's own front door, so whatever has one stays at the old house. */
export async function settledIn() {
  await wipe([...TIDY, 'house:places', 'house:garden'], ['house:mode', 'house:been'])
  location.replace('/')
}
/** After moving in with somebody or out again, when the server has put away what was around the old house and brought what is around this one. */
export function rehomed(to = '/', news = '', walk = false) {
  hush()
  forgetPlace()
  for (const k of LEFTOVERS) localStorage.removeItem(k), sessionStorage.removeItem(k)
  if (news) sessionStorage.setItem(NEWS, news)
  // straight to the front door, and not by way of the title
  if (walk) sessionStorage.setItem('house:mode', '"walk"')
  location.replace(to)
}
const NEWS = 'house:news'
/** What happened to one's home while one was looking elsewhere, to be said once. */
export function takeNews() {
  const news = sessionStorage.getItem(NEWS) ?? ''
  sessionStorage.removeItem(NEWS)
  return news
}
/** Moves in with whoever asked, or whose link it is. What lies around one's own house has to be on the server first, to be there later. */
export async function moveInWith(who: { with: string } | { code: string }) {
  await flush()
  await stayPut(() => call('POST', '/api/household', who))
  rehomed()
}
export async function moveOut() {
  await flush()
  await stayPut(() => call('DELETE', `/api/household/people/${me()!.id}`))
  rehomed()
}
/** The game from the first morning on. Houses, layouts, lots, outposts and settings stay. */
export async function startOver() {
  // with everything at hand there is no first morning
  wish({ god: false })
  await call('DELETE', '/api/finds')
  await call('POST', '/api/me/story', { id: fresh(), deeds: [{ do: 'over' }] })
  await wipe([...TIDY, ...PROGRESS], LEFTOVERS)
  location.reload()
}
