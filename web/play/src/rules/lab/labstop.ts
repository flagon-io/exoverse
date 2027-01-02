/**
 * What the story wants of the funnel in the lab, which makes one’s own first color, and of the round glass at the taps: the green one, with somebody in it. And the scene at the Layover
 * after which Tilda is gone. The funnel itself is in game/lab/funnel.ts, the glass in game/lab/tubes.ts, and the words of the quests in journey.ts and story.ts.
 */
import type { Point } from '../home/plan'
import type { Prop, Stop } from '../story/stops'
import { LAYOVER, UNDER } from '../story/story'

/** Under the tap of the barrel that the Still runs into, in the pipe that feeds the ring, as the lab comes. */
export const FUNNEL = { x: -5.9, z: -36.8 }
const funnel: Prop = { id: 'funnel', kind: 'here', ...FUNNEL, name: 'The funnel' }
/** It goes along with the big machine, for whoever has moved that in the Editor. */
export function placeFunnel([x, z]: Point) { Object.assign(FUNNEL, { x, z }); Object.assign(funnel, { x, z }) }
const lab = { on: { site: UNDER.site }, name: 'The lab', folk: [] }

/** The round glass at the taps, in which one sees what comes of them, as the lab comes. */
export const GLASS = { x: 14.35, z: -36.1 }
const glass: Prop = { id: 'glass', kind: 'here', ...GLASS, name: 'The round glass at the taps' }
/** It goes along with the big machine as well. */
export function placeGlass([x, z]: Point) { Object.assign(GLASS, { x, z }); Object.assign(glass, { x, z }) }

export const FUNNEL_RED: Stop = {
  ...lab, props: [funnel], quest: 'red', say: 'A funnel, and blue out of the tap',
  tasks: {
    'red:blue': { do: 'touch', of: ['funnel'], hint: 'E to let some blue run into it', sound: 'chime' },
    leave: {
      do: 'leave', at: 'funnel', hint: 'E to put something of yours in', lines: ['It has to be something that you would rather keep. The blue won’t take anything else.', 'What goes in there is gone from your home, and it doesn’t come back.'], yes: 'You hold it a little longer than you have to. Then you let go.',
    },
  },
}
export const GLASS_MIX: Stop = {
  ...lab, props: [glass], quest: 'awake', say: 'Two colors, one glass',
  tasks: {
    'mix:two': {
      do: 'talk', to: 'glass', quiet: true, lines: ['Blue out of one tap, and yellow out of the other, very slowly.', 'How much of which?'], options: ['Half and half', 'More yellow', 'More blue'],
      replies: ['It turns green, sits up, and looks at you. Then it has forgotten what it wanted, and is two colors again.', 'It turns green, and is quite sure that it wants to stay. It does. It falls asleep.', 'It turns green, and asks for a timetable. There is none. It lies down again.'],
    },
    'mix:three': {
      do: 'talk', to: 'glass', quiet: true, lines: ['A clean glass, and some blue. It lies there, and waits for somebody to have an idea.', 'What goes in with it?'], options: ['A pinch of salt', 'A handful of lettuce', 'A spoonful of Mother', 'An ember'], right: 2,
      replies: ['It floats. It is still white, and now it is also wet.', 'You have made a salad. It is a blue one, and it hums. You wouldn’t.', 'The spoon goes in, and comes out clean. For a moment nothing happens, and then all of it does.', 'Purple again, and it boils over again. The jug is getting used to you.'],
    },
  },
}
/** They have gates out there, and guards next to them. Nobody has ever seen one that somebody carries around. */
export const GUARD: Stop = {
  on: { site: LAYOVER.site }, quest: 'weekend', name: 'The Layover', say: 'The guard at gate one', props: [],
  folk: [
    { id: 'guard', name: 'The guard at gate one', x: 67, z: -121, who: { shape: 'hulk', skin: '#7f93b8', cloth: '#2c3f66', kind: 'guard' }, lines: ['Move along, please.'], from: 'guard', until: 'guard' },
    { id: 'tilda', name: 'Tilda', x: 62.4, z: -120.5, who: 'tilda', lines: ['Look at that. Nine million years, and they still queue on the wrong side.', 'Talk to them. Be nice. Keep your jacket shut.'], from: 'guard', until: 'guard' },
    { id: 'guest', name: 'Tilda', x: -18.4, z: -101.6, who: 'tilda', lines: ['Nine million years, and there is still somebody who brings a salad.', 'They asked me how long I can stay. Nobody asked me why.', 'Is there a chair? I don’t mind. I have stood at a fence for eleven years.'], from: 'chairs:ask', until: 'chairs:put' },
  ],
  tasks: {
    'chairs:put': {
      do: 'talk', to: 'guest', lines: ['Chairs! Where did you get those? They’re ironed. Who irons a chair?', 'Sit down. No, here. This one has a shell, and that one has wings, and they’ve been explaining a card game to me for an hour. I think that I’m winning.'],
      options: ['Sit down'], replies: ['It gets late. Somebody brings more soup, and somebody else sings. You haven’t seen her laugh like that before.'],
    },
    guard: {
      do: 'talk', to: 'guard', lines: ['Evening. I won’t keep you. It is only about what you have there, on your belt.', 'We have gates. Everybody has gates. They stand still, and one of us stands next to each. That is how it is done, and there is a reason for it.', 'They look at it again. Then they look over their shoulder, and speak very quietly. “Nobody has ever had one in their hand.”', '“Whose is that?”'],
      options: ['“It’s –”'], replies: ['Tilda steps in front of you. “Mine,” she says. “I built it. They only carry it for me.”'],
    },
  },
}
