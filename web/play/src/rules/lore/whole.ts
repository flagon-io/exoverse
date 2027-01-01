/**
 * All of the lore in one: what is written in content/lore, and what is kept in code because something is built from it. That is the row of
 * each people (kin.ts), which has a body to go with it, whom they like (ties.ts), and the worlds (homes.ts), whose order is their number in
 * the sky. A file for one of those adds to it. From this come the pages of the Field Guide and of the site.
 */
import { PEOPLES } from '../people/peoples'
import type { Entry, Kind, Ref, Tied } from './format'
import { HOMES, KNOWN, REGIONS, regionOf, STARS } from './homes'
import { KIN, kinOf } from './kin'
import { TIES } from './ties'

const blank = { also: [], state: 'canon', shown: 'open', ties: [], facts: {}, claims: [], found: [], is: {}, text: '' } as const
const entry = (kind: Kind, id: string, name: string, line: string, more: Partial<Entry>): Entry => ({ ...structuredClone(blank) as unknown as Entry, ref: `${kind}/${id}`, kind, id, name, line, ...more })
const end = (t: string) => (/[.!?”]$/.test(t) ? t : `${t}.`)

/** What the code knows. */
export function known(): Entry[] {
  const folk = PEOPLES.map((p) => {
    const k = kinOf(p.id)!
    const ties: Tied[] = [
      { to: `place/${k.home}`, why: '' }, { to: `side/${k.faction}`, why: '' },
      ...TIES.filter((t) => t.a === p.id).map((t): Tied => ({ to: `people/${t.b}`, how: t.how === 'friends' ? 'friend' : 'grudge', why: t.why })),
    ]
    return entry('people', p.id, p.name, p.life.split(/(?<=[.!?]) /)[0], { also: [p.one], ties, found: [`people/${p.id}`], is: { since: k.since, year: `${k.year}`, life: p.life, says: p.says, varies: p.varies, kinds: p.kinds.map((o) => o.name).join(', '), looks: k.looks, deed: k.deed, custom: k.custom, food: k.food, greeting: k.greeting, curse: k.curse, proverb: k.proverb } })
  })
  const worlds = [...HOMES, ...KNOWN].map((h) => {
    const star = 'star' in h ? STARS.find((s) => s.id === h.star)! : null
    return entry('place', h.id, h.name, end(h.say), { found: [`place/${h.id}`], is: { region: REGIONS.find((r) => r.id === regionOf(h.id))!.name, over: h.over, ...(h.spot && { spot: h.spot.name, there: end(h.spot.say) }), ...(star && { star: star.name, light: end(star.say), sort: 'kind' in h ? h.kind : '' }), site: 'site' in h ? h.site : h.id } })
  })
  // the one people that needs no body from us: what there is to say about them is in their file
  return [...folk, ...worlds, entry('people', 'human', '', '', { found: ['place/layover'] })]
}
/** Those, with what was written added to them, and everything else. */
export function whole(written: Entry[]): Entry[] {
  const all = new Map(known().map((e) => [e.ref, e]))
  for (const w of written) {
    const had = all.get(w.ref)
    all.set(w.ref, !had ? w : { ...had, ...w, name: w.name || had.name, line: w.line || had.line, also: [...had.also, ...w.also], ties: [...had.ties, ...w.ties], found: [...new Set([...had.found, ...w.found])], is: { ...had.is, ...w.is }, from: w.from ?? had.from, to: w.to ?? had.to })
  }
  return [...all.values()]
}
/** Every tie, from the side of whoever asks: it takes two, so both know. */
export function tiesFor(ref: Ref, all: Entry[]): Tied[] {
  const own = all.find((e) => e.ref === ref)!.ties
  const theirs = all.flatMap((e) => e.ties.filter((t) => t.to === ref && e.ref !== ref).map((t) => ({ ...t, to: e.ref })))
  return [...own, ...theirs.filter((t) => !own.some((o) => o.to === t.to))]
}
export const peopleExist = (id: string) => KIN.find((k) => k.id === id)?.since
