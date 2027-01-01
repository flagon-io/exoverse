/**
 * What there is to know about the world, for the site. lore.json is written by `make lore` out of content/lore, and has nothing in it
 * that is a secret of the game: what isn't open isn't even named in there. Only pages made on the server read it, as it is large.
 */
import { existsSync } from 'node:fs'
import { join } from 'node:path'
import all from './lore.json'
import { TONES } from './tones'

/** A piece of text, or a link with what it says. */
export type Bit = string | [to: string, say: string]
export type Kind = 'age' | 'event' | 'place' | 'people' | 'who' | 'side' | 'thing' | 'question' | 'tale'
export type Tie = { to: string; how?: string; why: Bit[] }
type Raw = {
  kind: Kind; name: string; line: string; rumor?: true; from?: number; to?: number; text: Bit[][]; is: Record<string, Bit[]>
  ties: Tie[]; claims?: Tie[]; found?: string[]; notes?: number; look?: [ground: string, sky: string]; whence?: string
}
export type Entry = Raw & { ref: string; id: string }
/** Of each kind: many of them, one of them, and what they are in a line. */
export const KINDS: Record<Kind, [many: string, one: string, say: string]> = {
  age: ['Ages', 'Age', 'Thirteen of them, from the first light on a ridge to the queue you are standing in.'],
  event: ['What happened', 'Event', 'In order, as far as anybody agrees on it.'],
  place: ['Places', 'Place', 'Homes, stops, and some villages that one can’t get to any more.'],
  people: ['Peoples', 'People', 'Whoever has a word for home.'],
  who: ['Characters', 'Character', 'People with a name, and what they did with it.'],
  side: ['Sides', 'Side', 'What somebody belongs to says more about them than how many legs they have.'],
  thing: ['Things', 'Thing', 'Doors, days, languages, and one teaspoon.'],
  question: ['Open questions', 'Question', 'Everybody has an answer. They don’t go together.'],
  tale: ['Stories', 'Story', 'Letters, logs, a trial and some homework.'],
}
export const isKind = (k: string): k is Kind => Object.hasOwn(KINDS, k)
export const ENTRIES: Entry[] = Object.entries(all.pages as unknown as Record<string, Raw>).map(([ref, p]) => ({ ...p, ref, id: ref.slice(ref.indexOf('/') + 1) }))
const byRef = new Map(ENTRIES.map((e) => [e.ref, e]))
export const entry = (ref: string) => byRef.get(ref)
export const REGIONS = [...all.regions, { name: 'Next Door', line: 'Behind a door of its own', say: 'Places that lie on no line. One gets there, and it is hard to say how.' }]
export const plain = (bits: Bit[] = []) => bits.map((b) => (typeof b === 'string' ? b : b[1])).join('').replace(/\*\*|\*|~~/g, '')

export const NOW = 300_012
/** When something was, as people say it: 9 million years ago, 44 years before the war ended. */
export const yearly = (year: number): string => {
  const ago = NOW - year
  if (year === 0) return 'the night the war ended'
  if (year > -1000 && year < 1000) return `${Math.abs(year)} year${Math.abs(year) === 1 ? '' : 's'} ${year < 0 ? 'before the war ended' : 'after the war'}`
  // so long ago that a war more or less makes no difference
  if (ago >= 1e6) return `${Math.round(-year / 1e5) / 10} million years ago`
  return `${(ago < 1e4 ? ago : Math.round(ago / 1000) * 1000).toLocaleString('en-US')} years ago`
}
/** From when to when, without saying anything twice. */
export const span = (from: number, to: number) => {
  const [a, b] = [from, to].map((y) => (y === 0 ? '300,000 years ago' : yearly(y))) as [string, string]
  if (a === b) return a
  if (to === NOW) return `${a} to today`
  for (const end of [' million years ago', ' years ago', ' years before the war ended']) if (a.endsWith(end) && b.endsWith(end) && (end !== ' years ago' || !b.endsWith(' million years ago'))) return `${a.slice(0, -end.length)} to ${b}`
  return `${a} to ${b}`
}
/** When something was, in words. */
export function when(e: Entry) {
  if (e.from === undefined) return ''
  if (e.to === undefined) return yearly(e.from)
  return span(e.from, e.to)
}
const inOrder = (a: Entry, b: Entry) => (a.from ?? 1e9) - (b.from ?? 1e9) || a.name.localeCompare(b.name)
export const allOf = (k: Kind) => ENTRIES.filter((e) => e.kind === k).sort(k === 'age' || k === 'event' || k === 'tale' ? inOrder : (a, b) => a.name.localeCompare(b.name))
export const AGES = allOf('age')
export const ageAt = (year: number) => AGES.find((a) => year >= a.from! && year < a.to!) ?? AGES.at(-1)!

/** Where a people is at home, and who lives in a place. Those two ties need no reason. */
export const homeOf = (e: Entry) => (e.id === 'pell' ? undefined : e.id === 'human' ? entry('place/earth') : e.ties.map((t) => (t.to.startsWith('place/') && !t.why.length ? entry(t.to) : undefined)).find(Boolean))
export const sideOf = (e: Entry) => e.ties.map((t) => (t.to.startsWith('side/') && !t.why.length ? entry(t.to) : undefined)).find(Boolean)
export const PEOPLES = allOf('people')
export const livesIn = (place: Entry) => PEOPLES.filter((p) => homeOf(p) === place)
export const regionOf = (e: Entry): string => plain((e.kind === 'people' ? homeOf(e) : e)?.is.region) || 'Next Door'

const film = (name: string) => existsSync(join(/*turbopackIgnore: true*/ process.cwd(), 'public/film', `${name}.webp`))
const seen = new Map<string, string | undefined>()
/** Its picture in public/film, if somebody has taken one. */
export function pictureOf(e: Entry): string | undefined {
  if (!seen.has(e.ref)) {
    const own = plain(e.is.picture)
    const names = [own, e.kind === 'people' ? `kin-${e.id}` : e.kind === 'place' ? `world-${e.id}` : '', e.kind === 'place' ? e.id : ''].filter(Boolean)
    const name = names.find(film)
    seen.set(e.ref, name && `/film/${name}.webp`)
  }
  return seen.get(e.ref)
}
/** The same, or that of their people, or of where it is. */
export const anyPicture = (e: Entry): string | undefined => { const own = pictureOf(e); if (own) return own; const home = e.kind === 'people' ? homeOf(e) : e.kind === 'who' ? entry(`people/${plain(e.is.of)}`) ?? entry(`place/${plain(e.is.home)}`) : undefined; return home && (pictureOf(home) ?? (e.kind === 'who' ? anyPicture(home) : undefined)) }

const OF: Record<Kind, string> = { age: '#ffc02e', event: '#ff9a6a', place: '#8d96f0', people: '#8fd66a', who: '#ffd05c', side: '#53c4b4', thing: '#c9a4e8', question: '#7ab8ff', tale: '#f1f2ff' }
export const toneOf = (e: Entry): string => (e.kind === 'people' ? TONES[e.id] ?? e.look?.[1] ?? '#ffcf4a' : e.kind === 'place' ? e.look?.[1] ?? OF.place : e.kind === 'who' ? toneOf(entry(`people/${plain(e.is.of)}`) ?? { ...e, kind: 'side' }) : OF[e.kind])
const light = (hex: string) => { const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)); return r! * 0.3 + g! * 0.59 + b! * 0.11 }
/** What one can read on it. */
export const onTone = (hex: string) => (light(hex) > 105 ? 'var(--color-ink)' : 'var(--color-pale)')
