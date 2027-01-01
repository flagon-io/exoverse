/** Where the short ones happen: see aside.ts. */
import type { Prop, Stop } from './stops'

export const ASIDE_STOPS: Stop[] = [
  {
    on: { mark: 'chrysler' }, quest: 'spire', name: 'New York: the Chrysler Building', say: 'It has something up its sleeve',
    land: [-34, 128], look: [0, 0], door: [-62, 122, 0],
    props: [{ id: 'winch', kind: 'winch', x: 34, z: 118, name: 'A winch, and a rope that goes up into the roof' }],
    folk: [
      { id: 'counter', name: 'Somebody who counts floors', x: -14, z: 116, who: 23, lines: ['Seventy-five, seventy-six, seventy-seven. And then it goes on, but without floors. That is cheating. It is the best kind.', 'They bolted it together inside of the roof, in four pieces. In the roof! Everybody walked past down here and looked at their shoes.'] },
      { id: 'rival', name: 'Somebody from downtown, with a notebook', x: 24, z: 126, who: 57, way: [[24, 126], [66, 126], [66, 119], [8, 119]], pace: 2.6, lines: ['927 feet. That is ours. We are two feet taller. I only came to gloat, and I am nearly done.'] },
    ],
    tasks: {
      'visit:chrysler': { do: 'arrive' },
      'spire:ask': { do: 'talk', to: 'counter', lines: ['Shh. We do it every year, for the day. Do you see the one with the notebook? They are from the bank downtown. They think that they have won.', 'They put a flagpole on theirs at the last minute, two feet taller than ours. They have had the speeches and the sandwiches.', 'And now look up. There is something in our roof that isn’t in the papers. The winch is over there. But not while they are looking.'] },
      'spire:up': { do: 'sneak', at: 'winch', past: 'rival', sees: 60, hint: 'E to turn it, while nobody from downtown is looking', caught: '“What have you got there?” they say. A winch, you say. For the windows. They write it down' },
    },
  },
  {
    on: { mark: 'liberty' }, quest: 'size', name: 'New York: the Statue of Liberty', say: 'She is on her way somewhere',
    land: [0, 250], look: [0, 0], door: [46, 236, 0],
    props: [
      { id: 'small', kind: 'box', x: -30, z: 212, turn: 14, name: 'A shoebox', word: 'SIZE 8' },
      { id: 'middle', kind: 'box', x: -44, z: 198, turn: -20, name: 'A larger shoebox', word: 'SIZE 87' },
      { id: 'large', kind: 'box', x: 58, z: 196, turn: 8, name: 'A shoebox', word: 'SIZE 879' },
    ],
    folk: [{ id: 'seller', name: 'A shoe seller, with a long shoehorn', x: -10, z: 206, who: { shape: 'pouch', skin: '#d9a679', cloth: '#7d3f5f' }, lines: ['I ring, and I ring. She only ever holds up that lamp, as if I were late.', 'There is a broken chain by her feet. Nobody ever looks down there. One can’t see it from the ferry. She has just stepped out of it.', 'No returns if they have been worn outside.'] }],
    tasks: {
      'visit:liberty': { do: 'arrive' },
      'size:box': { do: 'pick', of: ['small', 'middle', 'large'], right: 'large', hint: 'E to read the label', wrong: 'Not hers', tell: { small: 'That would fit one of her eyelashes', middle: 'That might fit her nose. Her nose is four and a half feet long' }, says: ['A pair of sandals, size 879. The left one alone took two men and a crane.', 'There is a note in the box: “To be worn while walking.”'] },
      'size:color': { do: 'talk', to: 'seller', lines: ['You found them! Now the color. The form only says “to match”. I have looked at her for years, and she is green. I have green.', 'But the order is from 1886. What did she look like then?'], options: ['Green. She has always been green', 'Brown, like a new penny. She is made of copper', 'What about gold?'], right: 1, replies: ['They look into the box, and up at her, and into the box. “No,” they say. “The man who wrote this said that she shone.”', 'They open the box. Copper brown, as new. “I thought that they had sent me the wrong ones,” they say. “For a hundred years.”', '“Only the lamp,” they say. “The rest of her is for wearing every day.”'] },
    },
  },
  {
    on: { mark: 'towerbridge' }, quest: 'gap', name: 'London: Tower Bridge', say: 'Please wait for the light',
    land: [-150, 600], look: [0, 0], door: [-190, 590, 0],
    props: [{ id: 'cab', kind: 'desk', x: -118, z: 570, name: 'The front of a bus, for practice' }],
    folk: [{ id: 'conductor', name: 'Somebody at a bus stop', x: -136, z: 574, who: 41, lines: ['The 78 still goes over it. It has never been as interesting again.', 'There was meant to be a man with a bell, and a gate. That evening there was neither.', 'He was asked later why he didn’t brake. He said that it would have gone in the river. I think about that when I brake.'] }],
    tasks: {
      'visit:towerbridge': { do: 'arrive' },
      'gap:ask': { do: 'talk', to: 'conductor', lines: ['Are you here for the 78? It is late. It has been a bit careful since 1952.', 'It was on the bridge, in the dark, with twenty people on it. And the road in front of it went up. No bell, no light.', 'He had about as long as I need to say this. One can stop, and roll back, and hope. Or one can go. Have a try: that is the front of one.'] },
      'gap:jump': { do: 'beat', at: 'cab', every: 2.1, within: 0.2, hint: 'E when the needle is up at zero' },
    },
  },
  {
    on: { mark: 'goldengate' }, quest: 'paint', name: 'San Francisco: the Golden Gate', say: 'Mind the railing, it is still wet',
    land: [190, 4660], look: [0, 0], door: [226, 4676, 0],
    props: [
      ...([['stripes', '#1d1c22 #f2c02e', 'Black, with yellow stripes'], ['candy', '#f4f1ea #c8332b', 'White, with red stripes'], ['gray', '#8c929b', 'Gray'], ['right', '#c0432b', 'An orange, or nearly red'], ['gold', '#e3b341', 'Gold']] as const).map(([id, word, name], i): Prop => ({ id, kind: 'patch', x: 150 + i * 13, z: 4622 + Math.abs(i - 2) * 3, turn: (2 - i) * -9, name, word })),
    ],
    folk: [{ id: 'painter', name: 'Somebody with a brush', x: 168, z: 4644, who: 12, lines: ['It isn’t orange. It is International Orange. It has papers.', 'The fog eats the paint, and then I put it back. We get along.', 'I touch up what needs it, and by then something else needs it. People say, how sad. I say, how do you do your dishes?'] }],
    tasks: {
      'visit:goldengate': { do: 'arrive' },
      'paint:ask': { do: 'talk', to: 'painter', lines: ['Don’t lean on that. Or on that.', 'Everybody had an idea for it. The Navy wanted to see it in the fog, so they said stripes. The Army wanted to see it from the air, so they said other stripes. Most people said gray, because most bridges are.', 'I have all the samples here. One of them is what it is. I can’t tell any more. I see it when I close my eyes. Would you?'] },
      'paint:pick': { do: 'pick', of: ['stripes', 'candy', 'gray', 'right', 'gold'], right: 'right', hint: 'E to hold it up against the bridge', wrong: 'No', tell: { stripes: 'That was the Navy. It would have looked like a very long wasp', candy: 'That was the Army. It would have looked like a barber', gray: 'That was nearly everybody. On most days nobody would have found it', gold: 'It says so on the sign. The sign is about the water' } },
    },
  },
  {
    on: { site: 'apollo16' }, quest: 'photo', name: 'Descartes Highlands', say: 'Four people, in a plastic bag',
    props: [
      { id: 'photo', kind: 'page', x: -20, z: -30, turn: 24, name: 'A photo, in a plastic bag' },
      ...([[-25, -27], [-16, -35], [-15, -26]].map(([x, z], i): Prop => ({ id: `shade${i}`, kind: 'here', x, z, name: 'Room for a stone' }))),
    ], folk: [],
    tasks: {
      'photo:read': { do: 'touch', of: ['photo'], hint: 'E to turn it over', sound: 'click', tell: { photo: ['The front is white. If one tilts it, there may be four people on it, and a garden bench.', 'On the back it says, in pen: this is the family of an astronaut from planet Earth, who landed on the moon in April 1972. All four have signed it.', 'You put it back exactly as it was.'] } },
      'photo:stone': { do: 'touch', of: ['shade0', 'shade1', 'shade2'], hint: 'E to put a stone there', sound: 'click' },
    },
  },
  {
    on: { site: 'apollo15' }, quest: 'drop', name: 'Hadley Rille', say: 'Which one lands first?',
    props: [{ id: 'pair', kind: 'pair', x: -16, z: -26, turn: 12, name: 'A hammer and a feather' }], folk: [],
    tasks: { 'drop:both': { do: 'drop', at: 'pair', secs: 1.4, hint: 'E to let go of both' } },
  },
  {
    on: { site: 'gale' }, quest: 'birthday', name: 'Gale Crater', say: 'It knows one song, and it isn’t allowed to',
    props: [{ id: 'hum', kind: 'chimes', x: 20, z: -30, turn: -14, name: 'What it hums with, and four pipes to help' }],
    folk: [{ id: 'guest', name: 'Somebody with a paper hat', x: 6, z: -36, who: { shape: 'bowl', skin: '#e0a070', cloth: '#4f7fc0' }, lines: ['I brought cake. It doesn’t eat. I ate the cake.', 'It says “selfie” in its papers. It takes one, and leaves its own arm out of the picture. Out of manners.'] }],
    tasks: {
      'birthday:ask': { do: 'talk', to: 'guest', lines: ['Oh! I thought that I would be the only one again.', 'It landed on the sixth of August. A year later somebody back home had an idea, and it shook its sand shaker in just the right way, and sang. To itself. The whole planet was very quiet.', 'And then never again. They said that it was no use to science. So I come by, and we do it by hand. Do you sing?'] },
      'birthday:song': { do: 'song', at: 'hum', notes: [0, 0, 1, 0, 3, 2], hint: 'E to listen' },
    },
  },
  {
    on: { mark: 'chair' }, quest: 'nice', name: 'Nice', say: 'There is a chair',
    land: [26, 66], look: [0, 0], door: [58, 40, 0],
    props: [{ id: 'seat', kind: 'here', x: 0, z: 12, name: 'A chair' }], folk: [],
    tasks: {
      'visit:chair': { do: 'arrive' },
      'nice:sit': { do: 'touch', of: ['seat'], hint: 'E to sit down', sound: 'chime', tell: { seat: ['You sit down.', 'Your feet don’t touch the ground. When was that last the case?', 'The sea comes in, and goes out again. Nobody here wants you to fetch anything.', 'That is all of it.'] } },
    },
  },
]
