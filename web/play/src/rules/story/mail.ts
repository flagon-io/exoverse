/** What comes in the mail. A letter waits in the box from the day there is a reason for it, until it is read. */
import { DENIES, GUEST_LETTERS } from './assembly'
import { BUILT } from './journey'
import type { Load } from '../things/goods'
import type { Story } from './story'

export type Letter = {
  id: string
  from: string
  title: string
  text: string[]
  /** The quest that has to be done before it comes. */
  after?: string
  /** What is in the envelope besides. */
  cash?: number
  goods?: Load
  /** What is in there to look at (Belt.tsx). */
  shows?: 'knots' | 'lead' | 'clay' | 'cave'
}
export const GUS = 'Gus'
export const LETTERS: Letter[] = [
  // whoever has got a chair at the table (assembly.ts)
  ...(BUILT.concern ? [...GUEST_LETTERS, DENIES] : []),
  { id: 'lawn', after: 'trash', from: 'Your neighborhood association', title: 'About your leaves', text: ['Dear neighbor, your leaves have been on your lawn since they were on your trees.', 'We would also like to know what the blue light on your property is. It is a nice blue. It is not one of the approved blues.'] },
  { id: 'thursday', after: 'leaves', from: 'T., no return address', title: 'Postmarked next Thursday', text: ['You do not know me yet. You will like me, or at least you will not throw me out.', 'Your leaf blower is not broken. It is a hair flat. Most people never notice. I hope that you are not most people.', 'Then step back, and leave some room outside. About as much as a door needs.'] },
  { id: 'coupon', after: 'blower', from: 'Bargain Barn', title: 'We noticed a hole in the air above your house', text: ['Dear neighbor, holes in the air are not covered by your lawn plan.', 'To say sorry for telling you in writing, here is store credit. It is good anywhere, because it is money.'], cash: 60 },
  { id: 'thanks', after: 'yard', from: 'Somebody. The stamp is from no country', title: 'About my backyard', text: ['You were in my backyard. You took some rocks. It is not a test range. I do not know who keeps telling people that.', 'I have wanted to get rid of those rocks for longer than you would think. Here are two more things I do not need.'], goods: { metal: 4, crystal: 2 } },
  { id: 'inspector', after: 'bench', from: 'Department of Basements', title: 'Your permit', text: ['We have looked for your basement, and there is none. We have found nothing in the rules against that.', 'We have also found a drain cover that is on no plan. Please do not tell us more.'] },
  { id: 'sock', after: 'claim', from: 'The shelf, under the information counter', title: 'About your sock', text: ['You have signed for one sock. It was our oldest. We have dusted where it was, and it looks very empty there.', 'The owner has not been in. If you meet them, please don’t wash it first.'], goods: { ember: 4 } },
  // the copies whose places aren't made yet. Whoever wants to know more about one goes there, once one can
  ...(BUILT.bridge ? [] : [{ id: 'knots', after: 'row', from: 'Four villages in the Andes', title: 'Copy five. Please don’t untie it', shows: 'knots', text: ['We never had any use for paper. Follow it with your fingers: a knot for ONE, a knot for THREE, and a long end that is tied to nothing.', 'We tie it again every year. So nobody can say how old it is, and we find the question a little rude.'] } as Letter]),
  ...(BUILT.alexandria ? [] : [{ id: 'borrowed', after: 'row', from: 'The library in Alexandria, what is left of it', title: 'Copy four. Yours is in the post, too', shows: 'lead', text: ['Every ship that came in had to hand over its books. We made a copy, and the ship got the copy. So this is the original, and we are sorry about yours.', 'It was filed under tragedies: “The one that was left behind.”'] } as Letter]),
  ...(BUILT.uruk ? [] : [{ id: 'receipt', after: 'souvenir', from: 'A tent in Uruk, second trench', title: 'Copy two. Mind the corner', shows: 'clay', text: ['It is five thousand years old, as large as a cookie, and signed by somebody who counted barley. It wasn’t with the treasure, the laws or the prayers. It was with the bills.', 'Under the marks is a line, for whoever comes to pick it up. It is empty.'] } as Letter]),
  ...(BUILT.cave ? [] : [{ id: 'hands', after: 'souvenir', from: 'Whoever has the key to the cave, Sulawesi', title: 'Copy one. A photo, as the wall stays here', shows: 'cave', text: ['More than fifty thousand years old. Next to the hands somebody has painted a visitor, very exactly, the way one paints what nobody is going to believe.', 'A small one, with one shoe on. I have counted the heels on the other foot. Count them too, and don’t tell me.'] } as Letter]),
  { id: 'gus', after: 'tinker', from: 'Gus, your mailman', title: 'Not a complaint', text: ['I have carried mail for thirty-one years. I have never before carried a letter that was warm.', 'Whatever you are doing in there, it is good for the hydrangeas. I put something in the envelope for the next one.'], cash: 40 },
]
/** What is in the box right now, the oldest first. */
export const waiting = (s: Story) => (s.begun ? LETTERS.filter((l) => !s.read.includes(l.id) && (!l.after || s.done.includes(l.after))) : [])
/** What the mailman has to say, one after the other. */
export const SMALL_TALK = ['I have a drawer at home with photographs of the sun. You know the spots on it? One of them has corners. I have put it at the bottom.', 'Morning. One for you, and it is ticking. Kidding. It was, and then it stopped.', 'They told me about Sundays once. I did not care for it.', 'Your neighbor gets eleven catalogs. Eleven. For one pair of feet.', 'Nice day for it. I say that every day, and nobody has ever asked for what.', 'If a tall lady in goggles asks, I was never here on a Thursday.', 'Some of it has a postmark from next week. The sorting machine. Everybody likes it when it is the machine.', 'This round? I had it from Agnes. She had it from a man with a horse. It comes with the bag.', 'There is a book that goes with it. Every stop has a tick behind it, every day. One line has none. I don’t like to look at it.', 'Once a month there is a sack for Florida. Don’t ask me. I only lift it.', '“Left, and left, and…” Was I humming? It comes with the bag. I don’t know how it goes on. Agnes didn’t, either.']
