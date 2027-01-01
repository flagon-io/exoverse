/** What stands in the bookcases. All of it is made up for this house. A page holds some 170 letters. */
export type Book = { title: string; by: string; color: string; pages: string[] }
export const BOOKS: Book[] = [
  { title: 'The Lawn Also Rises', by: 'Dale Fescue', color: '#3f7a55', pages: [
    'Every spring Dale promised himself one thing: this year, the edges would be straight.',
    'By May he had bought a second mower. By June he had named it. The neighbors began to wave from farther away.',
    'In July the sprinklers failed. Dale stood out there with a cup, in his robe, one square foot at a time.',
    'A dandelion came up by the mailbox. It was yellow, and perfectly round, and in no hurry at all.',
    'He looked at it for a long while. Then he went inside and got a second chair.',
    'The edges are not straight this year either. You should see the dandelions.' ] },
  { title: 'Cable Management', by: 'R. J. Fortyfive', color: '#2f5d8c', pages: [
    'Chapter one. There are two kinds of racks: those that are tidy, and those that are finished.',
    'Label both ends. You will think you do not need to. You are thinking of the you of today.',
    'Chapter two. The cable you need is one foot too short. It has always been one foot too short.',
    'Never throw away a power brick. The day after, something will turn up that has no power brick.',
    'Chapter three. If it blinks, leave it. If it does not blink, leave it, but write that down.',
    'Appendix. A drawing of the author’s own rack was removed at the request of the author.' ] },
  { title: 'A Cat Explains the House', by: 'As told to the household', color: '#cf6a3a', pages: [
    'The house has eleven doors. All of them are wrong. A door should be open, and I should be on the other side.',
    'There is a flap. It is mine. It counts how often I use it, so I use it a great deal.',
    'The tall one has a warm box with a fan in it. I have sat on it. It stopped. I regret nothing.',
    'At four in the morning the hallway is exactly as long as it needs to be.',
    'They bought me a tree. It is a good tree. I sleep on the couch.',
    'In summary: the food is late, the sun moves, and I would not live anywhere else.' ] },
  { title: 'Mostly Harmless Orbits', by: 'Ines Apogee', color: '#7a4a86', pages: [
    'To go faster, slow down. To catch what is ahead of you, drop below it. Nobody believes this the first time.',
    'Space is not far. If your car could drive straight up, you would be there in an hour, and out of gas.',
    'The hard part is not going up. The hard part is going sideways so fast that you keep missing the ground.',
    'From the Moon you can hide the whole Earth behind your thumb. Several people have. All of them took it away again.',
    'Bring a sandwich. Eat it before it gets away from you.',
    'And look back once. It is the only blue thing out there.' ] },
  { title: 'One Pan, No Regrets', by: 'Auntie Skillet', color: '#b23a34', pages: [
    'Heat the pan. No, hotter. When you begin to worry, wait one more minute.',
    'Onions first. If a recipe does not begin with onions, ask yourself what it is hiding.',
    'Salt is not a step. Salt is a conversation you have with dinner the whole way through.',
    'The smoke alarm is not a timer. My second husband never learned this.',
    'Garlic: take the number of cloves in the recipe and be honest with yourself.',
    'Do not wash the pan. Wipe it, thank it, and tell nobody.' ] },
  { title: 'The Portal in the Garage', by: 'M. Wormwell', color: '#d9a441', pages: [
    'It was behind the bikes. It hummed a little, like a fridge that knows something.',
    'The first thing we sent through was a rake. It came back clean, and very slightly older.',
    'On the other side it was Tuesday as well, which was a relief, but the sky had been put on upside down.',
    'They have dogs there. The dogs are the same. We found that comforting and also a bit suspicious.',
    'We agreed on some rules. Knock first. Bring snacks. Nobody goes alone, and nobody goes on trash day.',
    'If you are reading this and the garage hums: the rake is ours. We would like it back.' ] },
  { title: 'How to Sit Still', by: 'Olive Quiet', color: '#5a88a8', pages: [
    'Sit down. You have done that already. Good. This is going very well.',
    'Notice your shoulders. There they are, up by your ears. Let them come home.',
    'You will think of something you forgot. It will still be forgotten in ten minutes. Leave it there.',
    'Listen for the farthest thing you can hear. Then the nearest. The nearest is probably you.',
    'This page is short on purpose.',
    'You can get up now. Or not. There is no next chapter.' ] },
]
/** The two pages that lie open. */
export const spread = (b: Book, n: number): [string, string] => [b.pages[n * 2] ?? '', b.pages[n * 2 + 1] ?? '']
export const spreads = (b: Book) => Math.ceil(b.pages.length / 2)
