/** What the story waits for between the worlds, where there is no ground to stand on: how one tells that it has happened. Rules only; the ship asks them in voyage.ts. */
import { leagueOf } from '../space/calling'
import type { BodyId } from '../space/planets'
import { type Story, wants } from './story'

/** How things are around the ship. Lengths in kilometers. */
export type Passing = {
  /** What one is at, and where one is from its middle, now and a moment ago: y is along the axis it turns around. */
  at: BodyId; own: readonly number[]; was: readonly number[]; radius: number
  /** In atmospheres, inside of the clouds. */ pressure: number
  /** How many times faster the clocks at home go. */ slow: number
  /** What was built and drifts next to the ship, if anything. */ beside: string | null
  /** Which eye one looks with, and whether one holds up the real picture. */ eye: string; real: boolean
}
/** How hard it pressed on the probe that fell into Jupiter in 1995, when it stopped talking. */
export const DEEP = 22
/** The gap at Saturn, in its radii: the clouds end, and the rings begin. */
const GAP = [1.005, 1.235] as const
/** From how many radii on one is at something (the ship halts at up to 22, in front of the hole), and through how much of the middle of the Cartwheel one has to go. */
const [NEAR, HUB] = [26, 0.35]
const size = (v: readonly number[]) => Math.hypot(...v)

/** Everything that is true right now and that the story could be waiting for. */
export function passed(p: Passing): string[] {
  const off = size(p.own) / p.radius
  const out: string[] = []
  if (off < NEAR) out.push(`near:${p.at}`, `sight:${p.at}`, `eye:${p.eye}:${p.at}`, ...(p.real ? [`real:${p.at}`] : []))
  if (off < NEAR && p.at !== 'sun' && leagueOf(p.at) === 'star') out.push('out:star')
  if (p.beside) out.push(`near:${p.beside}`)
  if (p.at === 'jupiter') out.push(...(p.pressure >= DEEP ? ['deep:jupiter'] : off > 1.02 ? ['clear:jupiter'] : []))
  // through the plane of the rings, inside of them
  if (p.at === 'saturn' && Math.sign(p.own[1]) !== Math.sign(p.was[1])) { const r = Math.hypot(p.own[0], p.own[2]) / p.radius; if (r > GAP[0] && r < GAP[1]) out.push('gap:saturn') }
  if (p.at === 'hole' && p.slow >= 1.5) out.push('slow:hole')
  if (p.at === 'cartwheel' && nearest(p.was, p.own) / p.radius < HUB) out.push('through:cartwheel')
  return out
}
/** How close the way from one spot to another came to the middle. */
export function nearest(a: readonly number[], b: readonly number[]) {
  const d = a.map((v, i) => b[i] - v)
  const l = d.reduce((n, v) => n + v * v, 0)
  const t = l ? Math.max(0, Math.min(1, -a.reduce((n, v, i) => n + v * d[i], 0) / l)) : 0
  return size(a.map((v, i) => v + d[i] * t))
}

/** What is talked over in the ship, once one is there: a question, and what each answer comes to. right: the only one that will do, if there is one. */
export type Talked = { at: string; who: string; lines: string[]; options: string[]; right?: number; replies: string[] }
export const TALKS: Record<string, Talked> = {
  'hello:sound': { at: 'near:voyager1', who: 'Voyager 1', lines: ['Fifty-five languages, a kiss, a train, rain, whales, and some very good songs. There is a little room left on the record, near the edge.', 'What do you leave?'], options: ['The hum of the machine in your lab', 'Gus, whistling', 'Your washing machine, on its last spin'], replies: ['It fits, as if there had been a place kept for it. The needle knows the tune already.', 'He does not know that he does it. Now it is going to outlast the sun.', 'In a billion years, somebody is going to think that this was the music.'] },
  'sisters:beat': { at: 'near:trappiste', who: 'Seven worlds', lines: ['Tick. Tick-tick. Tick. They pass between you and the star, one after the other, and the ship turns it into sound.', 'The first goes around eight times. How often does the next one, until both are back where they began?'], options: ['Eight times as well', 'Five times', 'Seven and a half times'], right: 1, replies: ['They run apart. That is not it.', 'Eight, five, three, two. The whole family has fallen into step, and nobody told them to.', 'Almost. But they like whole numbers. They have been at it for seven billion years.'] },
  'shell:count': { at: 'eye:mid:ringnebula', who: 'The ring', lines: ['Around the bright ring there are thin ones, evenly apart, like the rings of a tree. You count from the inside out.'], options: ['Two or three', 'About ten', 'More than a hundred'], right: 1, replies: ['Look closer. They are thin, and they go on.', 'About ten. One for every three hundred years or so, while the star was letting go.', 'Now you are counting the scratches on the window.'] },
}
/** What the story waits for that has just happened, and what there is to talk about here, if anything. */
export function news(s: Story, p: Passing): { tell: string[]; talk: [on: string, t: Talked] | null } {
  const now = passed(p)
  return { tell: now.filter((what) => wants(s, what)), talk: Object.entries(TALKS).find(([on, t]) => wants(s, on) && now.includes(t.at)) ?? null }
}
