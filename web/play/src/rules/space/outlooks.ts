/** What Explore shows past the earth, in the order of the way there. What the site tells of is open to everybody, and the rest to whoever has been there. */
import { beenTo } from '@/rules/story/achievements'
import type { Story } from '@/rules/story/story'
import { body, type BodyId, bodyNamed, siteNamed } from './planets'

/** globe: seen from outside, all of it. all: every universe there is. */
export type Look = { id: string; name: string; say: string; how: 'place' | 'globe' | 'all' }
export type Region = 'sun' | 'stars' | 'next'
export const REGIONS: [id: Region, name: string][] = [['sun', 'Our sun'], ['stars', 'Stars'], ['next', 'Next door']]
export const globe = (id: BodyId): Look => ({ id, name: body(id).name, say: body(id).say, how: 'globe' })
const place = (id: string): Look => { const s = siteNamed(id)!; return { id, name: s.name, say: s.say, how: 'place' } }
const OPEN: Record<Region, () => Look[]> = {
  sun: () => [globe('sun'), place('umbra'), globe('mercury'), globe('venus'), { ...globe('earth'), name: 'Earth, from up here' }, globe('moon'), place('apollo11'), place('tycho'), place('layover'), globe('mars'), globe('jupiter'), globe('saturn'), globe('uranus'), globe('neptune'), globe('pluto')],
  stars: () => [globe('proxima'), place('thursday'), globe('sirius'), globe('vega'), place('trappiste'), globe('keplerb'), place('dunes'), globe('betelgeuse'), place('laststop')],
  next: () => [{ id: 'universes', name: 'All of them', say: 'Every universe we know of, from outside. They come in all sizes', how: 'all' }, place('plaza'), place('draft'), place('sugarfall'), place('lostfound'), place('downstairs')],
}
/** Nobody hears of these before they have stood there. */
const SHUT: Record<Region, string[]> = {
  sun: ['oldmars', 'weekend'],
  stars: ['proximab', 'farside', 'vesper', 'fallow', 'tailback', 'brack', 'porthole', 'hum', 'tilt'].filter((id) => siteNamed(id)),
  next: ['exo'],
}
/** What somebody may look at there, and how much more there is that they may not. */
export function outlooks(r: Region, s: Story, all = false): { open: Look[]; shut: number } {
  const been = beenTo(s)
  const known = SHUT[r].filter((id) => all || been.has(`land:${id}`))
  return { open: [...OPEN[r](), ...known.map(place)], shut: SHUT[r].length - known.length }
}
/** Whether there is a ball to look at up close. What is only mist, or swallows all light, is best seen from afar. */
export const isBall = (id: BodyId) => { const b = bodyNamed(id); return !!b && !b.mist && !b.dark && !b.sky && !b.out && !b.under }
/** What is open to look at on a world. */
export const placesOn = (id: BodyId, s: Story, all = false): Look[] => REGIONS.flatMap(([r]) => outlooks(r, s, all).open).filter((l) => l.how === 'place' && siteNamed(l.id)?.on === id)
/** Universes that whoever hasn't been there shouldn't see. */
export const unseen = (s: Story, all = false): BodyId[] => (all || beenTo(s).has('land:exo') ? [] : ['exo'])
