/** What somebody says who has nothing to sell: put together from what is known about their people, so that nobody says anything that isn't so. */
import { peopleOf } from '../people/peoples'
import { dice } from '../base/rough'
import { homeOf } from './homes'
import { kinOf } from './kin'
import { tieOf, tiesOf } from './ties'

const inner = (t: string) => t.replace(/“/g, '‘').replace(/”/g, '’')
/** One of them, with the right word in front. */
export const oneOf = (id: string) => { const n = peopleOf(id)!.one; return `${/^[aeiou]/i.test(n) ? 'an' : 'a'} ${n}` }
/** About somebody they like, or don't. */
const about = (me: string, how: 'friends' | 'grudge', roll: () => number) => {
  const all = tiesOf(me).filter((t) => t.how === how)
  const t = all[Math.floor(roll() * all.length)]
  if (!t) return null
  const name = peopleOf(t.with)!.name
  return how === 'friends' ? [`${name}, now, those I like. ${t.why}`, `If you meet ${oneOf(t.with)}, say hello from us. ${t.why}`, `We get on with ${name}. ${t.why}`][Math.floor(roll() * 3)] : [`${name}? Let us talk about something else. ${t.why}`, `You didn’t come with ${oneOf(t.with)}, did you? ${t.why}`, `I have nothing against ${name}. ${t.why}`][Math.floor(roll() * 3)]
}
/** at: where they stand. seed: who it is, as not everybody has the same to say. */
export function smallTalk(who: string, at: string, seed: number): string[] {
  const [kin, people, roll] = [kinOf(who)!, peopleOf(who)!, dice(seed * 37 + 5)]
  const here = kin.home === at
  const more = [
    here ? `Have you looked up? ${homeOf(at)!.over}` : `I am only visiting. I am from ${homeOf(kin.home)!.name}. ${homeOf(kin.home)!.say}.`,
    `My mother used to say: “${kin.proverb}”`, `What we eat? ${kin.food}`, about(who, 'friends', roll), about(who, 'grudge', roll), kin.custom,
  ].filter((l): l is string => !!l).map(inner)
  // not in the same order from everybody
  for (let i = more.length - 1; i > 0; i--) { const j = Math.floor(roll() * (i + 1)); [more[i], more[j]] = [more[j], more[i]] }
  return [inner(`${kin.greeting} ${people.says}`), ...more.slice(0, 4)]
}
/** What somebody says about whoever stands next to them, if there is anything between those two peoples. */
export function aside(me: string, them: string): string | null {
  const t = tieOf(me, them)
  if (!t) return null
  const one = peopleOf(them)!.one
  return inner(t.how === 'friends' ? `The ${one} over there? With me. ${t.why}` : `Not so loud. There is ${oneOf(them)} behind you. ${t.why}`)
}
