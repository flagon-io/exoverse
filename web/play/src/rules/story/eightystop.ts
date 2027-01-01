/**
 * What one does in Rome in the year 80, and what comes of it in the Forum of today: the stops of the quests `opening` and `mess` (trail.ts).
 * The door to it is in one's own lab (SEAT in rules/lab/labplan.ts), and the lab says so by itself. Rules only, as in stops.ts. Where things
 * are is in eighty.ts, and what moves in there is in game/places/eighty.ts.
 */
import { at, DEEP, SEATS } from '../places/colosseum'
import { BLACK, CHISEL, EIGHTY, GATE, ROPE, ROPE_Y, TRUNK } from '../places/eighty'
import { STATUE } from '../places/forum'
import type { Looks } from '../people/looks'
import type { Point } from '../home/plan'
import type { Folk, Prop, Stop } from './stops'
import { SCULPTOR } from './trail'

/** What they wore, out of what there is to wear here. Nobody has a hat on: that is how one was found out. */
const wool = (topColor: string, more: Partial<Looks> = {}): Partial<Looks> => ({ top: 'dress', topColor, bottom: 'shorts', hat: 'none', eyewear: 'none', shoes: '#7a4a30', footwear: 'flats', earrings: 'none', shadow: undefined, ...more })
const near = (u: number, d: number, y: number) => { const [x, z] = at(u, d); return { x, z, y } }
const [dx, dz] = (([x, z]: Point) => { const l = Math.hypot(x, z); return [x / l, z / l] })(ROPE)
const sailor = (id: string, side: number, out: number, who: number, topColor: string, lines: string[]): Folk => ({ id, name: 'A sailor', x: ROPE[0] - dz * side + dx * out, z: ROPE[1] + dx * side + dz * out, y: ROPE_Y, who, wears: wool(topColor, { cut: 'short' }), lines })
/** Those with something to say, whichever of the quests one is there for. */
const CREW: Folk[] = [
  { id: 'steward', name: 'Somebody with a list', ...near(GATE + 0.12, -7, 0), who: 33, wears: wool('#b9603f', { cut: 'short' }), lines: ['Fifty-two, up the stairs, block seven. It is on your clay. It is on everybody’s clay, and everybody asks me.', 'Everybody has a seat. A senator has one, and so does whoever carried the stones. It is not the same seat. But it has a number, and nobody can take it from you.', 'It costs nothing. The emperor pays. If you ask me what with, I am going to look at my list.'] },
  { id: 'neighbor', name: 'Whoever sits next to you', ...near(GATE + 0.22, 161.6, 12.02), who: 58, wears: wool('#5f7f9a', { top: 'gown', cut: 'bun' }), lines: ['I have been here since it was dark. I wanted to see it empty. It was more beautiful empty, but don’t tell anybody.', 'A hundred days of it. In the morning it is animals. At noon… you don’t look as if you want to be here at noon. I don’t want to either. I came for the roof.', 'My brother set the stones in that arch there. The third one. No, the one next to it. He says that it will stand for a hundred years.'] },
  sailor('bosun', -6.4, 3, 12, '#8f7a55', ['A thousand of us, from the fleet. A cloth is a sail, and wind is wind. Only the sea is missing, and nobody misses it.', 'You pull when the others pull. That is all there is to it. That is all there ever was to it.']),
  sailor('mate', 5.6, 5, 71, '#5f7f9a', ['One rope each, and all of them at once. If one of us sneezes, it rains on a senator.']),
]
const CUTTER = (x: number, z: number, y: number, lines: string[]): Folk => ({ id: 'cutter', name: 'The one with stone dust on their apron', x, z, y, who: 24, wears: wool('#e8dcc0', { cut: 'bun', hair: '#4a3528' }), lines })
const SEAT: Prop[] = SEATS.map(({ number, bay }): Prop => { const [x, z] = at(bay + 0.5, 164); return { id: `seat${number}`, kind: 'here', x, z, y: 12.02, name: `Block ${number}` } })

export const eightyStops = (): Stop[] => {
  const site = { on: { site: EIGHTY }, name: 'Rome, in the year 80', say: 'The morning it opened' }
  const statue: Prop = { id: 'statue', kind: 'here', x: STATUE.at[0] + 3.8, z: STATUE.at[1] + 4.2, name: 'An old statue, with your hat on' }
  const cutter = CUTTER(CHISEL[0], CHISEL[1], 0, ['Stand where you like. I have you already.', 'Everybody wants to be remembered, and then they see the nose.', 'People will look at it when nobody knows your name any more. It does not need a name. It needs a good left hand.'])
  const tilda = (x: number, z: number, lines: string[]): Folk => ({ id: 'tilda', name: 'Tilda', x, z, who: 'tilda', lines })
  return [
    {
      ...site, quest: 'opening',
      props: [...SEAT, { id: 'trunk', kind: 'trunk', x: TRUNK[0], z: TRUNK[1], y: DEEP, turn: 12, name: 'A suitcase, still warm from somebody’s hand', from: 'eighty:follow' }],
      folk: [...CREW, CUTTER(ROPE[0] - dz * 11 + dx * 7, ROPE[1] + dx * 11 + dz * 7, ROPE_Y, ['Don’t mind me. I am only looking. Could you turn your head a little? No, back.', 'What do you call that, what you have on? It is very good. It throws a shadow.', 'I do faces. Anybody can do a horse.'])],
      tasks: {
        'eighty:seat': { do: 'pick', of: SEAT.map((s) => s.id), right: 'seat7', hint: 'E to sit down', wrong: 'Somebody shows you their clay, kindly. Not this block. Yours is VII' },
        'eighty:sail': { do: 'own', spot: ROPE, y: ROPE_Y },
        'eighty:follow': { do: 'own', spot: TRUNK, y: DEEP },
        'eighty:out': { do: 'own', spot: BLACK.lift.at, y: DEEP },
      },
    },
    {
      on: { mark: 'colosseum' }, quest: 'mess', name: 'Rome: the Forum', say: 'There is a new old statue',
      land: [STATUE.at[0] + 34, STATUE.at[1] + 38], look: STATUE.at, door: [STATUE.at[0] + 62, STATUE.at[1] + 30, 60],
      props: [statue],
      folk: [tilda(STATUE.at[0] - 4.6, STATUE.at[1] + 11, ['It was not here an hour ago. There is a guidebook from 1911 with a picture of it. I hate that color.', 'If you had only – no. If I had only – no. We are not doing that. That is how one ends up with two of oneself, and neither of them does the dishes.', 'Do you know what the worst part is? It is good.'])],
      tasks: {
        'mess:find': { do: 'touch', of: ['statue'], hint: 'E to read what it says', sound: 'chime' },
        'mess:hush': { do: 'talk', to: 'tilda', lines: ['Right. Hand. Nobody goes back in, nobody tries to explain it, and nobody says “finger”.', 'I could fix it, you know. It would only take one more – no. No! You see? That is exactly how it gets you.', 'It has been standing here for 1,900 years, and people like it. Let them.'] },
      },
    },
    { ...site, quest: 'mess', props: [], folk: [...CREW, cutter], tasks: { 'mess:no': { do: 'talk', to: 'cutter', lines: ['Oh, it’s you! The one from the rope. I have already begun. Do you like it?'], options: SCULPTOR.first.ask, replies: SCULPTOR.first.say } } },
    {
      ...site, quest: 'mess', props: [], folk: [...CREW, cutter, tilda(CHISEL[0] - 6, CHISEL[1] + 5, ['Five minutes. I am counting. I can’t count in here, but I am counting.'])],
      tasks: { 'mess:both': { do: 'talk', to: 'cutter', lines: SCULPTOR.second } },
    },
  ]
}
