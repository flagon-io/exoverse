/**
 * The seasons: a few days of the year on which the world is dressed for something. A season is data. It says when it is, what stands about
 * for whoever finds it, what the landmarks and lamps wear, and what one keeps of it. The server works out by the same list
 * (internal/story/seasons.go) whether it is that time of the year anywhere on earth, so that nobody can bring it about with their own clock.
 * How to add one is in docs/seasons.md.
 */
import type { Bought } from '../things/boutiques'

/** What the big things wear. */
export type Worn = 'partyhat' | 'knitted' | 'eyes'
/** What hangs at the street lamps. */
export type Hung = 'star' | 'wreath' | 'eyes'
/** What there is to find: see scene/season/finds.ts. */
export type Find = 'rocket' | 'present' | 'cushion'
export type Season = {
  id: string
  name: string
  /** For the menu, in a line. */
  say: string
  /** The first day and the last one, wherever somebody is: month and day. It may go over the end of a year. */
  from: [month: number, day: number]
  to: [month: number, day: number]
  worn: Worn
  hung: Hung
  /** The colors of the lights along the roof, or none. */
  lights?: string[]
  find: Find
  /** What one of them is called, more than one, and what one does with it. */
  one: string
  many: string
  hint: string
  /** After how many of them there is something to keep. */
  gifts: [many: number, what: Bought][]
  /** On which nights at which hour the sky goes off, and for how many minutes. No day: every evening. */
  sky?: { on?: [month: number, day: number]; hour: number; minutes: number }[]
}
export const SEASONS: Season[] = [
  {
    id: 'newyear', name: 'New Year', say: 'Somebody left fireworks all over the place, and nobody has lit them', from: [12, 28], to: [1, 3],
    worn: 'partyhat', hung: 'star', lights: ['#ffd23e', '#fff3c4', '#7fd8ff'], find: 'rocket', one: 'a firework', many: 'fireworks', hint: 'E to light it, and step back',
    gifts: [[3, 'twentyseven'], [10, 'mirrorball']],
    // ten minutes early on the night itself, as there is always one who can't wait
    sky: [{ hour: 19, minutes: 4 }, { hour: 21, minutes: 4 }, { on: [12, 31], hour: 23 + 50 / 60, minutes: 40 }],
  },
  {
    id: 'fools', name: 'April 1', say: 'The landmarks have been watching you. Today they stopped hiding it', from: [4, 1], to: [4, 1],
    worn: 'eyes', hung: 'eyes', find: 'cushion', one: 'a cushion', many: 'cushions', hint: 'E to sit down. It has been a long day',
    gifts: [[3, 'googly'], [8, 'mustache']],
  },
  {
    id: 'midwinter', name: 'Midwinter', say: 'Gus dropped a few. None of them says whose they are', from: [12, 10], to: [12, 27],
    worn: 'knitted', hung: 'wreath', lights: ['#ff5a4c', '#ffd23e', '#4fc46a', '#5aa8ff'], find: 'present', one: 'a present', many: 'presents', hint: 'E to see what somebody else is getting',
    gifts: [[3, 'antlers'], [10, 'snowcap']],
  },
]
/** Of each find, and how many of them pay on one day. */
export const [PAYS, A_DAY] = [40, 8]
/** Where one was found: a square of the world, and which of those in it. */
export const FOUND_AT = /^-?\d{1,7} -?\d{1,7} [0-3]$/

const DAY = 86_400_000
/** Between the places where a day begins first and last there are 26 hours: the clocks are up to 14 ahead of Greenwich, and up to 12 behind it. */
export const LAGS = [0, 14, -12]
const number = ([m, d]: [number, number]) => m * 100 + d
/** Whether it is that season on a day, which is given by a moment whose date in Greenwich is meant. And which one of its kind, by the year it began in. */
function during(s: Season, date: Date): string | null {
  const [today, a, b] = [number([date.getUTCMonth() + 1, date.getUTCDate()]), number(s.from), number(s.to)]
  const over = a > b
  if (over ? today < a && today > b : today < a || today > b) return null
  return `${s.id} ${date.getUTCFullYear() - +(over && today <= b)}`
}
/** What season it is where the clocks are so many seconds ahead of Greenwich. now: in milliseconds. */
export function seasonAt(now: number, ahead: number): { season: Season; of: string } | null {
  for (const season of SEASONS) {
    const of = during(season, new Date(now + ahead * 1000))
    if (of) return { season, of }
  }
  return null
}
/** The same for a single one, wherever on earth it is that day right now: for whoever counts. now: in seconds. */
export function seasonSomewhere(id: string, now: number): string | null {
  const season = SEASONS.find((s) => s.id === id)
  if (!season) return null
  for (const ahead of LAGS) {
    const of = during(season, new Date((now + ahead * 3600) * 1000))
    if (of) return of
  }
  return null
}
/** Whether the sky goes off right now, there. hour: from 0 to 24, by the clocks there. */
export function skyGoesOff(s: Season, now: number, ahead: number): boolean {
  const there = now + ahead * 1000
  return !!s.sky?.some(({ on, hour, minutes }) => {
    // it may begin before midnight and go on after it
    const began = new Date(there - (there % DAY) + hour * 3_600_000)
    return [0, 1].some((back) => { const from = began.getTime() - back * DAY; const day = new Date(from); return there >= from && there < from + minutes * 60_000 && (on ? number([day.getUTCMonth() + 1, day.getUTCDate()]) === number(on) : !!during(s, day)) })
  })
}
