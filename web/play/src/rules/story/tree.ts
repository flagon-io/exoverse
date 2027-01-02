/** The story as a tree: what leads to the end is the trunk, episode by episode, and whatever can wait branches off where one comes across it. */
import { ACTS, type Episode, EPISODES, numberOf, over, questsOf } from './episodes'
import { past, type Quest, type Story } from './story'

type Act = (typeof ACTS)[number]
/** An episode nobody needs: it lies beside the story, or all of it can wait. */
export const aside = (e: Episode) => { const all = questsOf(e); return !!ACTS.find((a) => a.side)?.episodes.includes(e) || (all.length > 0 && all.every((q) => q.spare)) }
/** Whether a quest can wait for as long as one likes. */
export const isSide = (q: Quest) => !!q.spare || (!!numberOf(q.chapter) && aside(EPISODES[numberOf(q.chapter)! - 1]))

/** A branch: a quest by itself, or an episode of its own with all that is in it. */
export type Branch = { id: string; name: string; say: string; /** The number of its episode, if it is one. */ n?: number; quests: Quest[] }
/** One stop on the trunk. None for what branches off before the first. */
export type Stop = { e: Episode; n: number; main: Quest[]; sides: Branch[] }
export function trunkOf(act: Act): { stops: Stop[]; loose: Branch[] } {
  const stops: Stop[] = []
  const loose: Branch[] = []
  for (const e of act.episodes) {
    const [n, all] = [EPISODES.indexOf(e) + 1, questsOf(e)]
    if (aside(e)) (stops.at(-1)?.sides ?? loose).push({ id: e.name, name: e.name, say: e.say, n, quests: all })
    else stops.push({ e, n, main: all.filter((q) => !q.spare), sides: all.filter((q) => q.spare).map((q) => ({ id: q.id, name: q.name, say: q.say, quests: [q] })) })
  }
  return { stops, loose }
}
export type Mark = 'done' | 'now' | 'far'
/** How far somebody is with a branch. now: what there is to do for them at the moment. */
export const markOf = (s: Story, all: Quest[], now: Quest[]): Mark => (all.length && all.every((q) => past(s, q.id)) ? 'done' : all.some((q) => past(s, q.id) || now.some((o) => o.id === q.id)) ? 'now' : 'far')
/** The same for a stop: what can still be done on the side there doesn't keep it from being over. */
export const stopMark = (s: Story, t: Stop, now: Quest[]): Mark => (over(s, t.e) ? 'done' : markOf(s, t.main, now))
