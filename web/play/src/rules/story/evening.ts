/**
 * The last evening of all: what brings it on, and what of it has happened. It is a secret. Nothing that a player gets to see may say that anything
 * is counted, or that there is something to come, before the first of it has happened: evening.test.ts looks for that. What it is about is in
 * docs/progression.md, under "When they come home". The server counts by the same rule, in internal/story/evening.go.
 */
import { OURS } from '../space/inns'
import { BUILT } from './journey'
import { past, QUESTS, type Story } from './story'

/** Whether any of it can happen at all. Switched off, nothing of it is there, neither to see nor to do, and the server says no as well: only the song is remembered. After changing it, `make content`. */
export const TONIGHT = { on: true }

/** What happens, each of it once, and what has to have happened before. */
export const EVENING = {
  /** The whole tune, on the great stage. */
  song: null,
  /** One bowl too many on the counter of the Layover, and the next time two. */
  bowl: 'song',
  bowls: 'bowl',
  /** The slip, turned over. */
  back: 'bowls',
  /** The back door is open. */
  door: 'back',
  /** What was held for somebody. */
  sock: 'door',
  /** Everybody has sat down. */
  chair: 'sock',
  /** Somebody has told the rest of the first comic. */
  told: 'chair',
  /** A name on the empty line. */
  rota: 'chair',
  /** Somebody has been at one's own front door. */
  visit: 'chair',
} as const satisfies Record<string, string | null>
export type Hour = keyof typeof EVENING
export const HOURS = Object.keys(EVENING) as Hour[]
/** What has to be behind somebody as well. The way to Exo and what one is asked there come after it, once they are made: then it is the last of those. */
export const AFTER = BUILT.fallow ? 'chair' : 'downstairs'
/** How many places it takes. How this number came about is in docs/progression.md. */
export const ENOUGH = 150

/** Steps of the story that are done by getting somewhere. */
const THERE = /^(?:visit|land|near):(.+)$/
/**
 * Where somebody has been, and whom and what they have come across: each of it once, however often, and none of it ever less. Not how far,
 * how long or for how much, so nobody gets there by walking in a circle. Doors take nothing off it.
 */
export function places(s: Story): Set<string> {
  const all = new Set<string>()
  // the first morning
  if (past(s, 'up')) all.add('home')
  for (const id of s.stamps) all.add(`stamp/${id}`)
  for (const kind of Object.keys(s.taps)) all.add(`spot/${kind}`)
  for (const q of QUESTS) {
    const behind = past(s, q.id)
    q.steps.forEach((t, i) => { const to = THERE.exec(t.on[0])?.[1]; if (to && (behind || (s.at[q.id]?.[i] ?? 0) >= (t.many ?? 1))) all.add(`place/${to}`) })
  }
  // what plays by itself is nowhere that one has been
  for (const id of Object.keys(s.lore)) if (s.lore[id] > 0 && !id.startsWith('moment/') && !OURS.test(id)) all.add(id)
  return all
}
export const been = (s: Story, what: Hour) => TONIGHT.on && s.evening.includes(what)
/** Whether it can happen now. */
export function due(s: Story, what: Hour): boolean {
  if (s.evening.includes(what) || (!TONIGHT.on && what !== 'song')) return false
  const first = EVENING[what]
  if (first) return been(s, first) && (what !== 'bowl' || (past(s, AFTER) && places(s).size >= ENOUGH))
  return past(s, 'layover')
}
/** Whose evening it is, by the day of the week as the calendar has it. Nobody has Thursday yet. */
export const ROTA: Record<number, { who: string; /** How far off the note is, as a share of it, with them on the way. */ off: number }> = {
  1: { who: 'The moths, if somebody leaves a lamp on', off: 0.012 },
  2: { who: 'The Movers’ Union. They bring their own cart', off: -0.02 },
  3: { who: 'Two of us. We would miss it', off: 0 },
  5: { who: 'Three knights, in step', off: -0.008 },
  6: { who: 'A goldfish. Somebody carries it', off: 0.03 },
  0: { who: 'The cook', off: 0.018 },
}
export const FREE = 4
/** The tune, as it goes on the great stage: the last note is not the end of it. */
export const TUNE = [293.7, 196, 392, 246.9, 293.7, 293.7, 196, 392, 440]
/** How a watch is handed over, everywhere out there: whoever goes hums two notes, waits, and only lets go once they have been hummed back. */
export const RELIEF = TUNE.slice(0, 2)

/** What was handed over the counter in the Layover, and stays in one's bag from then on. The slip has always had a back. */
export function kept(s: Story): { id: 'slip' | 'sock'; name: string; say: string; /** Whether somebody would think of turning it over, and whether they have. */ turn?: 'can' | 'done' }[] {
  if (!TONIGHT.on || !past(s, 'claim')) return []
  return [
    { id: 'slip', name: 'Slip, in ten pieces', say: 'Not picked up, it says. And on the half from the counter: owner still out.', ...(been(s, 'back') ? { turn: 'done' as const } : due(s, 'back') && { turn: 'can' as const }) },
    ...(been(s, 'sock') ? [] : [{ id: 'sock' as const, name: 'One sock', say: 'Three heels, and very small. Somebody ought to ask around.' }]),
  ]
}
/** What is written there, in a small and very neat hand, under a line of music. */
export const OVERLEAF = ['When you can do without us, sing this, and we will come in.', 'Until then keep a light on, and watch your door.', 'P.']
/** What was printed on it before, at the bottom. */
export const FORM = 'The Layover. Kitchen, back door'
