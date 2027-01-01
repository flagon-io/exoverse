/** What the story wants Downstairs (downstairs.ts is the place): who is talked to, which three pages lie where, and what one leaves. */
import { bottom, DOWN, GATE, spot } from '../places/downstairs'
import type { Point } from '../home/plan'
import type { Prop, Stop } from './stops'

/** A spot in front of something, so many feet from it, on the side where one stands. */
const toward = ({ at, face }: { at: Point; face: number }, off: number) => ({ x: at[0] - Math.sin(face) * off, z: at[1] - Math.cos(face) * off })
const PAGES = [spot(-0.09, 952), spot(-0.04, 819), spot(0.105, 694)]
export const DOWNSTOP: Stop = {
  on: { site: DOWN.site }, quest: 'downstairs', name: 'Downstairs', say: 'Please take a number',
  props: [
    { id: 'numbers', kind: 'here', ...toward(DOWN.numbers, 1), name: 'PLEASE TAKE A NUMBER' },
    { id: 'desk', kind: 'here', ...toward(DOWN.reception, 5), name: 'Perpetua, at reception' },
    { id: 'next', kind: 'here', ...toward(DOWN.next, 1), name: 'Ambrose, number 83' },
    { id: 'copier', kind: 'here', x: 62, z: -221, name: 'The copier' },
    { id: 'phone', kind: 'here', ...toward(DOWN.phone, 1), name: 'A telephone that rings' },
    ...PAGES.map(([x, z], i): Prop => ({ id: `page${i}`, kind: 'page', x, z, turn: i * 40, name: `Page ${[3, 40, 84][i]} of your file`, from: 'below:page', until: 'below:page' })),
    { id: 'window', kind: 'here', ...toward(DOWN.complaints, 3), name: 'Isidor, at the window' },
    { id: 'shelf', kind: 'here', ...toward(DOWN.shelf, 1), name: 'The shelf' },
  ],
  folk: [],
  tasks: {
    'below:gate': { do: 'reach', spot: [0, GATE.z + 12], y: bottom(0, GATE.z + 12), within: 14, hint: 'It is open. It has always been open' },
    'below:number': { do: 'touch', of: ['numbers'], hint: 'E to take a number', sound: 'click' },
    'below:name': { do: 'talk', to: 'desk', lines: ['Name? No, don’t. I have it here. It is the thick one.', 'Mugs. A router, twice. One fern, neglected, three years. A leaf blower. A tarpaulin that said NOT YET.', 'And you would like to complain. About us?'], options: ['About a hum', 'About the line', 'I only fell in'], replies: ['“A hum.” They write it down. “That would be complaints. Straight down. Everything is straight down. And 84 is a very good number.”', '“You have only just joined it.” They look at your slip. “84! We printed that one specially.”', '“Fallen in?” They stand up, sit down again, and straighten their tie. “Nobody has ever fallen in. Nobody has ever come at all. Would you like a leaflet?”'] },
    'below:trade': { do: 'talk', to: 'next', lines: ['I am next. I have been next since there was a next.', 'If they ever call me I would have to go in, you see. And I have grown fond of this.', 'You wouldn’t want to be next, would you?'], options: ['Swap numbers with me', 'What are you waiting for?'], right: 0, replies: ['“And I would be 84?” They hold it up to the light. “With somebody in front of me? Oh, that is nice. That is very nice.”', '“I had it written down,” they say. “It was a good reason. It was a Tuesday.”'] },
    'below:copy': { do: 'talk', to: 'copier', lines: ['LOAD BRIMSTONE IN TRAY 2, it says. Then it changes its mind. WHAT WOULD YOU LIKE TWO OF?'], options: ['Number 84', 'Number 83, off the board', 'Your hand'], right: 1, replies: ['Now there are two of you waiting. That is not better.', 'It takes a picture of the whole board, and hums. Out comes an 83, still warm. The board looks at it. Then it does what boards do when somebody has been served.', 'It copies your hand. It keeps the copy.'] },
    'below:phone': { do: 'talk', to: 'phone', lines: ['It rings. It has rung since before there was a wood.', '“Your call is important to us. Please say, in a few words, why you are calling.”'], options: ['I would like to wait', 'I am calling you back', 'Help'], right: 1, replies: ['“You are doing very well,” it says, and there is music.', 'It is quiet for a long time. “You are calling us… back?” Somebody cries a little. “Nobody has ever. Go right through, dear.”', '“You have said: KELP. Is that right?”'] },
    'below:page': { do: 'ask', hint: 'E to read it', of: [
      { at: 'page0', who: 'Page 3', lines: ['“One mug, under the bed. Since: always. Knew about it: yes.”'], options: ['It was there when I moved in', 'What mug?', 'Yes. That was me'], right: 2, yes: 'The ink goes pale, and then there is no ink. Nobody down here has seen that before. People argue with their pages. It is what they are for.', no: 'The page gets a line longer.' },
      { at: 'page1', who: 'Page 40', lines: ['“One spoon, bent, taken along out of somebody else’s ship. Not theirs.”'], options: ['I found it', 'I took it. It goes back', 'Which spoon?'], right: 1, yes: 'It thinks about that. Then it lets go of the line, one letter at a time.', no: '“That is what it says here,” says the page, more or less.' },
      { at: 'page2', who: 'Page 84', lines: ['“Has opened: one can, one tarpaulin, and a number of doors. Was told not to: each time.”'], options: ['Somebody had to', 'It said NOW, in the end', 'I wanted to know what was behind them'], right: 2, yes: 'Under it, in very small letters, it says: so did we. Then that is gone as well.', no: 'True, and not what it asked. The page waits.' },
    ] },
    'below:window': { do: 'talk', to: 'window', lines: ['Shh. Quietly, in order, in triplicate.', 'A hum. Behind the walls. Since always. Yes, we have those. We have never closed one. Nobody has ever closed any.', 'It is the stamp. It is loud, and you have seen who is asleep up there.'], options: ['Then I will stamp it', 'How long do I have to wait?'], right: 0, replies: ['They look at you for a long time. Then they push the stamp over, with one finger. “It has to be paid for,” they whisper. “Not with money. With something that you would rather have kept. Go and look at the shelf.”', '“There is a bench,” they whisper. “It is quite a good bench.”'] },
    'below:shelf': { do: 'touch', of: ['shelf'], hint: 'E to look at the shelf', sound: 'chime', tell: { shelf: ['There it is. You had put it into the funnel, and it got here before you did.', 'Somebody has made room for it, and dusted it. The card is in very careful letters: FROM OUR FIRST VISITOR. And then your name.', 'You could take it back. You leave it where it is.'] } },
    'below:stamp': { do: 'touch', of: ['window'], hint: 'E to stamp it: CLOSED', sound: 'clang' },
  },
}
