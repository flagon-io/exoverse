/** What one finds out goes into the Field Guide. The server decides whether it counts; here it is only said once. */
import { knows, past } from '@/rules/story/story'
import { LEARN } from '@/rules/lore/learnt'
import { tellerOf } from '@/rules/lore/tellers'
import { peopleOf } from '@/rules/people/peoples'
import { note } from './game'
import { deed, story } from './story'

/** what: people/…, place/… or note/…, as in content/lore. */
export function found(what: string, name?: string) {
  const s = story()
  const had = s.lore[what] ?? 0
  if (!knows(s) || had >= (LEARN[what] ?? 0) || !deed({ do: 'learn', what })) return
  if (!had) note(`New in the Field Guide: ${name ?? peopleOf(what.slice(7))?.name ?? 'something you have read'}`, 'guide')
}
/** Whether somebody has the next chapter of their comic to tell. */
const chapter = (name: string) => { const s = story(); const t = tellerOf(name); const c = t?.chapters[s.lore[`who/${t.id}`] ?? 0]; return t && c && knows(s) && past(s, c.after) ? { ...t, says: c.says } : null }
export const tells = (name: string) => !!chapter(name)
/** They tell it: what they begin with, or null if there is nothing. The pages are among the comics from then on. */
export function toldBy(name: string): string | null {
  const c = chapter(name)
  if (!c || !deed({ do: 'learn', what: `who/${c.id}` })) return null
  note(`New comic pages: ${c.comic}. They are under Comics in the menu`, 'comics')
  return c.says
}
