/** The thirteen ages, and what one can belong to. The whole story of them is in docs/lore.md; what the game and the site say about it is written in content/lore. */
import written from './written.json'

export type AgeId = 'lamps' | 'walking' | 'house' | 'embers' | 'chalk' | 'timetable' | 'wanting' | 'latch' | 'apology' | 'hush' | 'tours' | 'thin' | 'hours'
/** Years are counted from the night the war ended, for sorting. Nobody ever sees one: `yearly` says it. */
export type Age = { id: AgeId; name: string; from: number; to: number; /** In one line. */ line: string; /** What happened, a paragraph each. */ story: string[]; /** What is still lying around from it. */ left: string }
export const NOW = 300_012
/** A year on earth, in that count. */
export const sinceWar = (earth: number) => earth + 297_986

/** Written in content/lore/age, and put together by `make lore`. */
export const AGES = written.ages as Age[]
export const ageOf = (year: number) => AGES.find((a) => year >= a.from && year < a.to) ?? AGES.at(-1)!
/** When something was, as people say it: 9 million years ago, 44 years before the war ended. */
export const yearly = (year: number) => {
  const ago = NOW - year
  if (year === 0) return 'the night the war ended'
  if (year > -1000 && year < 1000) return `${Math.abs(year)} year${Math.abs(year) === 1 ? '' : 's'} ${year < 0 ? 'before the war ended' : 'after the war'}`
  if (ago >= 1e6) return `${Math.round(ago / 1e5) / 10} million years ago`
  return `${(ago < 1e4 ? ago : Math.round(ago / 1000) * 1000).toLocaleString('en-US')} years ago`
}
/** From when to when, without saying anything twice. */
export const span = (from: number, to: number) => {
  const [a, b] = [yearly(from), yearly(to)]
  if (a === b) return a
  for (const end of [' million years ago', ' years ago', ' years before the war ended']) if (a.endsWith(end) && b.endsWith(end) && (end !== ' years ago' || !b.endsWith(' million years ago'))) return `${a.slice(0, -end.length)} to ${b}`
  return `${a} to ${to === NOW ? 'today' : b}`
}

export type FactionId = 'office' | 'latch' | 'ajar' | 'lamplighters' | 'movers' | 'table' | 'choir' | 'pinch' | 'customs' | 'overdue'
export type Faction = { id: FactionId; name: string; wants: string; does: string; best: string; worst: string; against: FactionId[] }
/** Written in content/lore/side. */
export const FACTIONS = written.sides as Faction[]
export const factionOf = (id: FactionId) => FACTIONS.find((o) => o.id === id)!
