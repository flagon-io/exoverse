/** The four stops of the hunt (hunt.ts): what stands there, who is there, and what one does. In feet, in the frame of each landmark; the rooms are in sites.ts. */
import { type Figure, figureSpot } from '../space/figures'
import { BRICKS, CASE, HALL, HOURS, SECTIONS, thatDay, THIRTEEN, UP, VAULT } from '../places/sites'
import type { Folk, Prop, Stop } from './stops'

const LOW = 0.5
/** What stands on a table is held to its top. */
const TABLE = 3.1
const sections = SECTIONS.map(({ id, board, x, z }): Prop => { const [dx, dz] = [VAULT.x - x, VAULT.z - z]; const l = Math.hypot(dx, dz); return { id, kind: 'spot', x: x + (dx / l) * 0.4, z: z + (dz / l) * 0.4, y: LOW, name: `The counter for ${board.toLowerCase()}` } })
const NAMES: Record<Figure, string> = { philosophy: 'Philosophy', art: 'Art', history: 'History', commerce: 'Commerce', religion: 'Religion', science: 'Science', law: 'Law', poetry: 'Poetry' }
const FIGURE_WORDS: Record<Figure, string> = {
  philosophy: 'Philosophy carries a book, and a great many doubts. No earth',
  art: 'Art carries a brush and a palette. The earth is on there somewhere, in brown',
  history: 'History carries a book. The earth is in it, but only up to last week',
  commerce: 'Commerce carries a purse. They would like to have the earth, and have made an offer',
  religion: 'Religion carries a flame, with both hands. The earth is somebody else’s department',
  science: '', law: 'Law carries two tablets. It says on them that one may not carry off the earth', poetry: 'Poetry carries a lyre, and the whole world, but not so that one could see it',
}
const GUARD: Folk['wears'] = { top: 'jacket', topColor: '#33476b', bottom: 'trousers', bottomColor: '#2f3440', shoes: '#2f3440', hat: 'cap', hatColor: '#33476b', eyewear: 'none', build: 'broad' }
const RANGER: Folk['wears'] = { top: 'shirt', topColor: '#a89f86', bottom: 'trousers', bottomColor: '#4d5a55', shoes: '#8a5a3c', hat: 'cowboy', hatColor: '#8a7a63', eyewear: 'none' }
const guests: Folk[] = [
  { id: 'guest1', name: 'Somebody with a small plate', x: 58, z: 52, y: UP, who: 12, wears: { top: 'dress', topColor: '#c9542f', hat: 'none', cut: 'bun' }, lines: ['I am here for the shrimp. There is a letter next door, I hear.', 'Do you know anybody here? I don’t. I got in by carrying a chair.'] },
  { id: 'guest2', name: 'Somebody who gave money', x: 90, z: 32, y: UP, who: 55, wears: { top: 'jacket', topColor: '#2f3440', bottom: 'trousers', bottomColor: '#2f3440', hat: 'none', hair: '#c9c2b4', cut: 'short', build: 'broad' }, lines: ['My picture hangs over there. The third one. They were very kind about the chin.', 'The archivist? Never takes the gloves off. Not for soup, not for handshakes. Only for sealing wax: gloves melt, and those cost forty dollars.'] },
  { id: 'guest3', name: 'Somebody who has read all about it', x: 72, z: 41, y: UP, who: 34, wears: { top: 'dress', topColor: '#2f8f8c', hat: 'none', cut: 'long', eyewear: 'cat' }, lines: ['They agreed on the fourth of July. But they signed on the second of August! Most of them. Nobody wants to hear that at a party.', 'The locks downstairs all use the real date. The archivist thinks that is very funny.'] },
  { id: 'waiter', name: 'The waiter', x: 80, z: 58, y: UP, who: 71, wears: { top: 'jacket', topColor: '#f1ead6', bottom: 'trousers', bottomColor: '#2f3440', shoes: '#2f3440', hat: 'none', cut: 'short', eyewear: 'none' }, way: [[80, 58], [60, 58], [60, 32], [86, 32], [86, 44]], pace: 2.6, lines: ['Shrimp? They are on a stick. Everything is on a stick now.', 'The kitchen is right below us. One takes the lift, behind the door that says STAFF ONLY. I am staff. I still ask, every time.'] },
]
export const HUNT: Stop[] = [
  {
    on: { mark: 'archives' }, quest: 'burglary', name: 'Washington: the National Archives', say: 'One letter, one party, one gift shop',
    land: [0, 214], look: [0, 60], door: [46, 200, 0],
    props: [
      { id: 'case', kind: 'case', x: CASE[0], z: CASE[1], y: UP + 1.4, name: 'The Declaration of Independence' },
      { id: 'plaque', kind: 'plaque', x: 10.4, z: -1.6, y: UP, turn: 24, name: 'A plaque' },
      { id: 'wax', kind: 'item', word: 'wax', x: 83, z: 63.2, y: UP + TABLE, name: 'A stick of sealing wax, for the menus' },
      { id: 'pen', kind: 'item', word: 'pen', x: 75, z: 62.4, y: UP + TABLE, name: 'A very good pen' },
      { id: 'glass', kind: 'item', word: 'glass', x: 67, z: 62.6, y: UP + TABLE, name: 'A glass of something with bubbles' },
      { id: 'guestbook', kind: 'book', x: 96, z: 47, y: UP, turn: 90, name: 'The guest book', word: 'GUESTS' },
      { id: 'cap', kind: 'cap', x: 50, z: 37, y: UP, turn: -90, name: 'A guide’s cap, on a hook' },
      { id: 'staffdoor', kind: 'spot', x: 63, z: 22.6, y: UP, name: 'STAFF ONLY' },
      { id: 'keypad', kind: 'keypad', x: 6, z: 8.3, y: LOW, name: 'The lock of the lab' },
      { id: 'night', kind: 'button', x: 11.5, z: -9, y: LOW, turn: 90, name: 'A button that says GOOD NIGHT', word: 'GOOD NIGHT' },
      { id: 'lowered', kind: 'shaft', x: CASE[0], z: CASE[1], y: LOW, name: 'The back of the case' },
      { id: 'slip', kind: 'slip', x: 71, z: 40, y: LOW + TABLE, name: 'The slip, face down on a clean towel', from: 'case:sour', until: 'case:pay' },
      { id: 'pickles', kind: 'item', word: 'pickles', x: 47, z: 34, y: LOW + TABLE, turn: 90, name: 'A jar of pickles' },
      { id: 'sugar', kind: 'item', word: 'sugar', x: 47, z: 40, y: LOW + TABLE, turn: 90, name: 'A bag of sugar' },
      { id: 'cream', kind: 'item', word: 'cream', x: 47, z: 46, y: LOW + TABLE, turn: 90, name: 'A bowl of whipped cream' },
      { id: 'lemons', kind: 'item', word: 'lemons', x: 57.4, z: 40, y: LOW + TABLE, name: 'Two lemons' },
      { id: 'warmer', kind: 'warmer', x: 74.4, z: 40, y: LOW + TABLE, name: 'A lamp that keeps plates warm' },
      { id: 'oven', kind: 'spot', x: 81, z: 35, y: LOW, name: 'The big stove' },
    ],
    folk: [
      { id: 'guard', name: 'The guard', x: 57, z: 25, y: UP, who: 41, wears: GUARD, way: [[57, 25], [57.5, 24.6], [66, 28], [66, 52], [66, 28]], pace: 3, lines: ['Welcome. The letter is in the round room, the shrimp are over there. Please don’t mix them up.', 'People come in here, look at it, and get very quiet. I have done this for twenty-two years. I still do.'] },
      { id: 'archivist', name: 'The archivist', x: 92, z: 48, y: UP, who: 68, wears: { top: 'jacket', topColor: '#7c5238', bottom: 'trousers', bottomColor: '#4d5a55', hat: 'none', cut: 'curls', hair: '#c9c2b4', eyewear: 'half', frame: '#d9a441' }, gloves: '#fffdf4', lines: ['Have you signed the guest book? Everybody signs it. I seal the page at the end of the evening, if anybody ever brings the wax.', 'White gloves, always. Skin is a disaster for paper.'] },
      { id: 'group', name: 'A group without a guide', x: 52, z: 44, y: UP, who: 17, wears: { top: 'stripes', bottom: 'shorts', hat: 'none', eyewear: 'big' }, lines: ['We are waiting for our guide. They should have a cap on.'] },
      { id: 'visitor', name: 'Somebody who is looking at the letter', x: -5, z: 4, y: UP, who: 27, lines: ['One can hardly read it any more. It hung in the sun for thirty-five years. They thought that was nice for it.', 'My grandmother stood in line for this in 1952. She said it was smaller than she thought, and then she did not say anything until dinner.'] },
      ...guests,
      { id: 'cook', name: 'The cook', x: 78, z: 50, y: LOW, who: 9, wears: { top: 'coat', bottom: 'trousers', bottomColor: '#5b6f8c', hat: 'beanie', hatColor: '#f1ead6' }, lines: ['If you are staff, wash your hands. If you are not staff, wash them anyway.', 'Lemon juice, you know what my kids do with that? They write with it. You hold it over the lamp, and there it is. Works with anything sour.', 'Don’t go near the stove with paper. We had a menu once. It was a good menu.'] },
      { id: 'cashier', name: 'The one at the counter', x: -106, z: 87.2, y: LOW, who: 83, lines: ['We close at nine. Everything here is a copy. I am the only original.', 'Bags are free. Bags are the only thing here that is.'] },
      { id: 'porter', name: 'The guard at the shop door', x: -125.6, z: 90, y: LOW, who: 38, wears: GUARD, lines: ['Bags open, please. All of them. Behind the postcards? Nobody has ever looked behind the postcards.', 'Nice postcard. My sister has the same one. Hers is a bit less torn.'] },
    ],
    tasks: {
      'visit:archives': { do: 'arrive' },
      'case:look': { do: 'touch', of: ['plaque'], hint: 'E to read it', sound: 'click', tell: { plaque: ['“In Congress, July 4, 1776”: that is the day they agreed on the words. Most of them signed on the second of August.', 'Every evening the case goes down into the vault by itself, through the floor, so that nothing can happen to it. In the morning it comes up again.', 'Under that, somebody has scratched something with a key: THE LAB OPENS FOR THE ARCHIVIST’S THUMB, AND THE RIGHT DATE.'] } },
      'case:print': {
        do: 'fetch', to: 'archivist', right: 'wax', hint: 'E to give it to them', lines: ['Have you signed the guest book? Good. I should seal the page, really, but I would need a reason to take these off.', 'White gloves, always. Not for soup. Not for handshakes. You would have to bring me something that ruins gloves.'],
        items: { wax: 'Red, and it smells of birthdays', pen: 'It writes even upside down, it says on it', glass: 'It has bubbles in it, and a small umbrella' },
        wrong: { pen: '“Lovely pen,” they say, and sign their name, with the gloves on. It is beautiful, and it is no thumb.', glass: '“Cheers!” They drink it in one go. On the glass there is now a perfect print of a glove.' },
        yes: '“Sealing wax! Oh, one moment, that ruins them.” Off comes a glove. A drop on the page, a drop next to it to test it, and a thumb into both. “My grandmother did it like that.” They only need one of the two.',
      },
      'case:talk': { do: 'talk', to: 'guard', lines: ['That door is for staff. Are you staff?', 'The letter only goes down there at night. The last time it went any farther was the war. It was in a vault in Kentucky, next to the gold. Somebody signed for it.'], options: ['“There is something behind it. I want to look, and bring it back.”', '“I am from the government.”', '“What is over there?”'], right: 0, replies: ['“Behind it?” They look at the round room for a long time. “Twenty-two years, and nobody has ever asked me about the back. I am going to have my coffee now. That door sticks. One has to push it. I have not told you that.”', '“So am I,” says the guard. “Which part?” You have not thought about which part.', '“A wall,” says the guard. “A good one.”'] },
      'case:guide': { do: 'ask', hint: 'E to put it on, and be the guide', of: [{ at: 'cap', who: 'A group without a guide', lines: ['There you are! With a cap on. We were promised the kitchen as well.', 'But first: which day did they sign it? We have a bet.'], options: ['Most of them in August. On the fourth of July they agreed on the words.', 'On the fourth of July, with fireworks.', 'It was never signed.'], right: 0, yes: '“August!” Somebody pays somebody ten dollars. The guard has heard all of it, nods, and holds the door that says STAFF ONLY open for you. Your group finds the shrimp instead.', no: '“Are you new?” they ask. The guard looks over. You put the cap back for a moment.' }] },
      'case:sneak': { do: 'sneak', at: 'staffdoor', past: 'guard', sees: 30, hint: 'E to slip through, while the guard is looking at the shrimp', caught: '“The restroom is the other way,” says the guard. They are very nice about it. That makes it worse' },
      'case:code': { do: 'code', at: 'keypad', right: '0802', hint: 'Thumb: yes. Now month and day, with the number keys', no: 'BZZT, says the door, but politely', wrong: { '0704': 'BZZT. That is the day they agreed on the words. The door has heard that one before', '1776': 'BZZT. A year has no day in it', '0208': 'BZZT. The month first. This is America' } },
      'case:swap': { do: 'lower', at: 'night', of: 'lowered', down: 7, stays: 50, hint: 'E to say good night to it', swap: 'E to open the back. Gently', late: 'It goes up again. It does that when nobody tucks it in. Press the button once more' },
      'case:sour': {
        do: 'fetch', to: 'slip', right: 'sour', hint: 'E to dab a little of it on the back', lines: ['The slip lies on a clean towel, face down. There is something on the back, very faint. What does one use for that? Something sour, the cook would say.'],
        items: { pickles: 'Mostly vinegar. It bites a little', sugar: 'Five pounds. You feel silly already', cream: 'It looks at you like a cloud', lemons: 'They have been cut in half, for the fish' }, same: { pickles: 'sour', lemons: 'sour' },
        wrong: { sugar: 'Now there is sugar on it. You blow it off. Nobody has seen it.', cream: 'No. You stop, a quarter of an inch above it. There are limits.' },
        yes: 'A little, with the corner of a napkin. For a moment there is a line. Then it is gone again. It wants to be warm.',
      },
      'case:back': { do: 'pick', of: ['warmer', 'oven'], right: 'warmer', hint: 'E to hold it there', wrong: '', tell: { oven: '“NOT THE STOVE,” says the cook, without turning around. They seem to have eyes for this' }, says: ['Brown lines come up out of the paper, slowly, in very good handwriting:', '“We were asked to keep this behind the thing we are proudest of. It took us until the fourth of July to have one.”', '“Nobody remembers who asked, and nobody can read it. But what the first line says has come down with it: HELD FOR YOU. So it must be a treasure.”', '“Where we signed, let the clock strike once for every colony. Lift what the tower points at.”', 'And next to it, small: “If you can read this, you have had pickles.”'] },
      'case:pay': { do: 'talk', to: 'cashier', lines: ['Oh, that is a nice one. A bit torn. Ninety-nine cents.', 'I did not even know we had those. I would have put them in the front.'], options: ['“It is not a postcard.”', 'Pay for it.', '“I came in with it.”'], right: 1, replies: ['“It is the size of one, though,” they say, and hold it next to one. “Ninety-nine.” You can hear the guard at the door listening.', 'You pay. They put it into a small paper bag, with a free sticker, and give you a receipt. “No returns without the receipt.”', '“Everybody says that,” they say. “We have a jar for them.” There is in fact a jar.'] },
      'case:out': { do: 'reach', spot: [-119.5, 118], y: 0, within: 8, hint: 'Out, and to the street' },
    },
  },
  {
    on: { mark: 'independence' }, quest: 'shadow', name: 'Philadelphia: Independence Hall', say: 'A clock that one may touch, and a tower that points',
    sun: thatDay(HOURS[0]), land: [52, 196], look: [0, 0], door: [80, 160, -20],
    props: [
      { id: 'clock', kind: 'clock', x: 22, z: 84, turn: -14, name: 'A clock on a post. PROPERTY OF THE OFFICE', word: 'TURN ME' },
      ...HOURS.map((h): Prop => ({ id: `stone${h}`, kind: 'plate', x: BRICKS[h][0], z: BRICKS[h][1], name: 'A pale stone among the bricks', word: '' })),
      { id: 'glasses', kind: 'glasses', x: BRICKS[THIRTEEN][0] + 3.4, z: BRICKS[THIRTEEN][1], name: 'A small tin box', from: 'shadow:lens', until: 'shadow:lens' },
    ],
    folk: [
      { id: 'guide', name: 'The park ranger', x: -14, z: 62, who: 23, wears: RANGER, lines: ['They argued about it in there all summer, with the windows shut so that nobody could listen. In coats. In July.', 'How many colonies? Thirteen. Count the stripes, if you forget. Everybody does it.', 'The tower is on the other side of the house. From here one only gets the shadow of it. It goes over the yard like a hand.'] },
      { id: 'picnic', name: 'Somebody with a sandwich', x: 60, z: 104, who: 62, lines: ['I sit in the shadow of the tower. I have to move every few minutes. It is a kind of sport.', 'Clocks used to have twenty-four hours on them, somewhere. Imagine that. It strikes thirteen, and everybody only wants lunch.'] },
    ],
    tasks: {
      'visit:independence': { do: 'arrive' },
      'shadow:brick': {
        do: 'shade', at: 'clock', hours: [...HOURS], of: HOURS.map((h) => `stone${h}`), right: `stone${THIRTEEN}`, hint: 'E to turn it one hour on', lift: 'E to lift it',
        dark: 'It does not move. The tower points somewhere else right now',
        wrong: { stone10: 'You lift it. A worm, who was asleep. “Ten,” it seems to say', stone11: 'You lift it. A penny from 1974, and a note: NOT THIS ONE', stone12: 'You lift it. Twelve colonies? Somebody has scratched: ASK GEORGIA', stone14: 'You lift it. There was no fourteenth. Vermont came late' },
      },
      'shadow:lens': { do: 'touch', of: ['glasses'], hint: 'E to open the box', sound: 'chime', tell: { glasses: ['Glasses, with brass hinges, and one lens too many. “Two were not enough for Ben either,” says a card in the lid.', 'On the frame, in a much younger hand: FOR USE IN THE ROOM WITH EIGHT SIDES. PLEASE WHISPER.'] } },
    },
  },
  {
    on: { mark: 'library' }, quest: 'lenses', name: 'Washington: the Library of Congress', say: 'Eight sides, eight figures, and one whisper',
    land: [44, 262], look: [0, 90], door: [70, 256, 0],
    props: [
      ...(['red', 'green', 'blue'] as const).map((c, i): Prop => { const a = Math.PI / 2 + ([-3, 9, 15][i] / 24) * Math.PI * 2; return { id: c, kind: 'reader', x: Math.cos(a) * 22, z: Math.sin(a) * 22, y: LOW + 2.7, turn: (a * 180) / Math.PI - 90, name: `A lamp, and room for a slip of paper. You try the ${c} lens`, word: c } }),
      ...(Object.keys(NAMES) as Figure[]).map((id): Prop => { const [x, z] = figureSpot(id); return { id, kind: 'spot', x, z, y: LOW, name: NAMES[id] } }),
    ],
    folk: [
      { id: 'librarian', name: 'The librarian', x: 0, z: 6.6, y: LOW, who: 44, wears: { top: 'dress', topColor: '#5b6f8c', hat: 'none', cut: 'bun', hair: '#f4f1e8', eyewear: 'half', frame: '#c9542f' }, lines: ['Shh. That was not you, I say that to everybody.', 'Eight figures, for eight kinds of knowing. Look at what they carry. It is not very subtle, and that is why it works.', 'It smells of paper here. If you ever smell anything else, please run and tell me.'] },
      { id: 'reader', name: 'Somebody with eleven books', x: -26, z: 14, y: LOW, who: 77, lines: ['I came in for one fact. That was in March.', '…'] },
    ],
    tasks: {
      'visit:library': { do: 'arrive' },
      'lens:look': { do: 'touch', of: ['red', 'green', 'blue'], hint: 'E to lay the slip under it, and look', sound: 'chime', tell: { red: ['Through the red one, half of the writing is gone. What is left says: ASK THE ONE'], green: ['Through the green one, there are other words between the lines: WHO CARRIES THE EARTH'], blue: ['Through the blue one, all the way down in the corner: IN ONE HAND'] } },
      'lens:figure': { do: 'pick', of: Object.keys(NAMES), right: 'science', hint: 'E to look at what they carry', wrong: 'Not that one', tell: FIGURE_WORDS, says: ['Science holds up the globe, as if it weighed nothing. Behind it, where nobody dusts, there is a card.', 'It is a call number. It begins with a mountain.'] },
      'lens:call': { do: 'talk', to: 'librarian', lines: ['That number is not in this house. It is one of the old ones.', 'This library burned in 1814, and once more in 1851. After that, somebody decided that the really important things should be kept in something that does not burn. In what, do you think?'], options: ['Water.', 'Stone.', 'Another library.'], right: 1, replies: ['“For paper?” They look at you as if you had licked a book.', '“Stone,” they whisper. “A whole mountain of it. They blasted a room for it, in 1938. It is in South Dakota, behind the last head. Nobody has ever come back to say whether there is anything in it.”', '“That is what they said in 1814,” they say.'] },
    },
  },
  {
    on: { mark: 'rushmore' }, quest: 'hall', name: 'South Dakota: Mount Rushmore', say: 'Four heads, four opinions, and a room behind them',
    land: [0, 480], look: [0, 0], door: [70, 455, 0],
    props: [
      ...([-48, -16, 16, 48].map((x, i): Prop => ({ id: `scope${i}`, kind: 'telescope', x, z: 424, turn: [-8, -3, 3, 8][i], name: `The telescope for the ${['first', 'second', 'third', 'last'][i]} head` }))),
      { id: 'torch', kind: 'spot', x: HALL.x + HALL.half - 2, z: HALL.z + 0.5, y: LOW, name: 'A torch, in an iron ring' },
      ...sections,
      { id: 'returns', kind: 'returns', x: VAULT.x + 9.6, z: VAULT.z + 4, y: LOW, turn: -67, name: 'A slot for things that have to go back', word: 'RETURNS' },
    ],
    folk: [{ id: 'ranger', name: 'The ranger', x: -78, z: 440, who: 23, wears: RANGER, lines: ['You can talk to them, if you like. Most people only take pictures.', 'This mountain is called Six Grandfathers, and it was, long before anybody came with dynamite. The Black Hills were promised to the Lakota by a treaty, for good, and then they were taken. The highest court said in 1980 that this was wrong. The Lakota did not want the money. They want the hills.', 'Behind them there is a canyon. One goes around the last head on the right. Mind the loose stones. They are the part that was in the way.'] }],
    tasks: {
      'visit:rushmore': { do: 'arrive' },
      'face:yes': { do: 'ask', hint: 'E to talk into it', of: [
        { at: 'scope0', who: 'The first head', lines: ['Speak up. I am made of granite, not of ears.', 'You want to go behind us, with something old. Did you ask nicely for it?'], options: ['I left the big one where it was, and I am going to bring the small one back.', 'Nobody noticed.', 'It was my turn.'], right: 0, yes: '“Then you may. I once gave back a whole country, when they would have let me keep it. I recommend it. One sleeps better.”', no: '“Hm,” says the head. A pebble comes down. “Think again. I have time.”' },
        { at: 'scope1', who: 'The second head', lines: ['You have been behind my letter. I wrote that. Most of it. They took out a quarter, and I have been cross about it since.', 'So. Is it finished?'], options: ['Yes. It is in a glass case.', 'No. It says “all”, and somebody still has to do that part.', 'I have not read it.'], right: 1, yes: '“No,” says the head, after a long time. “It was not true when I wrote it, not even in my own house. Go on in. And when you bring that back, read the front as well.”', no: '“That is what I was afraid of,” says the head.' },
        { at: 'scope2', who: 'The third head', lines: ['A caper! I would come along, but I am holding up a hill.', 'Did anybody get hurt? Did you at least climb something?'], options: ['Nobody. And there were stairs.', 'I took the elevator.', 'It is none of your business.'], right: 0, yes: '“Stairs! Splendid. You have my vote, and my regards to the animals.”', no: '“Oh,” says the head. It sounds like a very large dog that has been told to stay.' },
        { at: 'scope3', who: 'The last head', lines: ['It is my back you want to go behind, so I would like to know. Who is it for, that slip of yours?'], options: ['For head office.', 'For the people who come after.', 'For me.'], right: 1, yes: '“Then mind the step,” says the last head. “It is dusty back there. They ran out of money before they ran out of rock.”', no: '“I have heard shorter answers that were longer,” says the last head. “Try me again.”' },
      ] },
      'hall:torch': { do: 'touch', of: ['torch'], hint: 'E to light it', sound: 'click' },
      'hall:in': { do: 'reach', spot: [VAULT.x, VAULT.z + 34], y: LOW, within: 12, hint: 'In, to the end' },
      'hall:section': { do: 'pick', of: SECTIONS.map((s) => s.id), right: 'copies', hint: 'E to ring the bell', wrong: '', tell: { originals: 'The drawer is empty. There is a note in it: OUT SINCE BEFORE WE OPENED. The bell says no', departures: 'TO WHERE? asks a small card. You don’t know that yet. The bell says no', love: 'HELD FOR YOU does sound like one. But there is no name under it. The bell says no, but kindly' } },
      'hall:file': { do: 'touch', of: ['copies'], hint: 'E to hand in the slip', sound: 'clang' },
      'hall:return': { do: 'touch', of: ['returns'], hint: 'E to send it back', sound: 'chime', tell: { returns: ['NO RETURNS WITHOUT A RECEIPT, it says, in very small letters.', 'You look through your pockets. A piece of wax. And there it is: one postcard, ninety-nine cents.'] } },
    },
  },
]
