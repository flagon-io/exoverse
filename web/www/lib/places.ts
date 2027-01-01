/** Where one can go. Each has a still in public/film, and those with a film move. The invented ones have a page of their own: PAGES. The one past the last door isn't here, on purpose. */
export type Place = { id: string; name: string; how: string; words: string; film?: true; /** A picture out of a comic, where the film has none. */ pic?: string }
/** safe: what it is called and what is said about it until somebody asks, and in which chapter one knows better (lib/safe.ts has the same for each place). */
export const REGIONS: { name: string; words: string; safe: { name?: string; words: string; chapter: number }; places: Place[] }[] = [
  { name: 'Down here', words: 'The earth, all of it, from open maps. A blue door takes you to the Colosseum, to the pyramids, down to what is left of a lighthouse on the floor of a harbor, and to a room in Antarctica that comes in crates.', safe: { words: 'The earth, all of it, from open maps, by the same clock and in the same weather as outside. You can go there by car. Most people find something quicker.', chapter: 2 }, places: [
    { id: 'street', name: 'Your street', how: 'On foot', words: 'Your own address in the United States, or any other lot there that no player has claimed. The rest of the world is next.', film: true },
    { id: 'harbor', name: 'New York', how: 'By car, if you have the weekend', words: 'The harbor, the skyline and the lady with the torch.', film: true },
    { id: 'capitol', name: 'Two hundred capitals', how: 'Through a blue door', words: 'One for every state and nearly every country.' },
    { id: 'chrysler', name: 'Midtown', how: 'By jetpack', words: 'You can stand on the eagles. We checked.' },
  ] },
  { name: 'Up there', words: 'Every planet at its real size, in its real place, turning at its real speed. You see the moon first from somebody else’s rocket, and the others from a ship of your own.', safe: { words: 'Every planet at its real size, in its real place, turning at its real speed. The moon comes first.', chapter: 3 }, places: [
    { id: 'saturn', name: 'Saturn', how: 'Through the rings', words: 'The one with the rings. You can fly through those.', film: true },
    { id: 'apollo', name: 'Tranquility Base', how: '238,900 miles', words: 'The first footprints. Please walk around them.', film: true },
    { id: 'jupiter', name: 'Jupiter', how: 'Look, don’t land', words: 'Nothing to stand on, all the way down.' },
    { id: 'tycho', name: 'Tycho', how: 'On the moon, to the south', words: 'The brightest crater there is, and a door that leads nowhere.' },
    { id: 'neptune', name: 'Neptune', how: 'With a better engine', words: 'Blue, and very windy.' },
    { id: 'umbra', name: 'Umbra', how: 'On the sun', words: 'A walled town on a sunspot. It is only 6,300 degrees there, so they close the gate at noon.', film: true },
  ] },
  { name: 'Out there', words: 'Some 120 billion suns in our galaxy, about a trillion galaxies, and an engine that folds the way between them. Science knows some of these worlds. The rest is our version, and the game says so.', safe: { words: 'Some 120 billion suns in our galaxy, about a trillion galaxies, and an engine that folds the way between them. Science knows some of these worlds. The rest is our version, and the game says so.', chapter: 5 }, places: [
    { id: 'layover', name: 'The Layover', how: 'Around the moon, behind it', words: 'A rest stop. Coffee, repairs, no questions. Open since before there were people.', film: true },
    { id: 'trappiste', name: 'TRAPPIST-1e', how: '40 light years', words: 'Its sisters pass by in the sky, larger than our moon. The inn is open, and so is the bridge, for about forty feet.', film: true },
    { id: 'dunes', name: 'Twin Dunes', how: 'Two suns to the left', words: 'Two suns, two shadows, one tea house.', film: true },
    { id: 'thursday', name: 'Next Thursday', how: '6 light years, any evening', words: 'The end is tonight, as it is every week. Bring something to give away.', film: true },
    { id: 'laststop', name: 'The Last Stop', how: '26,000 light years, then breakfast', words: 'A diner by the black hole in the middle of our galaxy. Table four has the view.', film: true },
    { id: 'vesper', pic: 'scarf-1', name: 'Vesper', how: 'Follow the lamps', words: 'One evening here lasts forty years. Everybody goes down to the water for the morning.' },
  ] },
  { name: 'Next door', words: 'Ours is one universe out of a handful that touch, and they come in all sizes. Some are as vast as ours. Some are one small world with a sky around it, and that is all of it. They are closer than Saturn, if you have the right door.', safe: { name: 'And then some', words: 'You would think that a trillion galaxies are enough. So did we.', chapter: 6 }, places: [
    { id: 'plaza', name: 'Zorbo Plaza', how: 'Universe two, exit left', words: 'Every universe has a mall. This is the mall of all of them.', film: true },
    { id: 'draft', name: 'The First Draft', how: 'Follow the pencil lines', words: 'A city of pencil and paper. A note says where the sky goes.', film: true },
    { id: 'sugarfall', name: 'Sugarfall', how: 'Bring a toothbrush', words: 'Everything here is candy. The neighbors too, so mind your manners.', film: true },
    { id: 'lostfound', name: 'The Lost and Found', how: 'Behind the dryer', words: 'Everything ends up here that was ever lost. Take a number.', film: true },
    { id: 'downstairs', name: 'Downstairs', how: 'Through the floor, and red', words: 'Everybody has heard of it. Nobody mentioned the waiting room.', film: true },
  ] },
]
export const PLACES = REGIONS.flatMap((r) => r.places)
export const placeNamed = (id: string) => PLACES.find((p) => p.id === id)!

/** What a place has to say for itself. pic: a still in public/film, with what is on it for whoever can't see it. */
type Part = { title: string; text: string[]; pic: string; alt: string }
export type Page = { color: string; /** What goes along with a link to it, and under its name. */ line: string; parts: [Part, Part]; /** What one can do there, all of it true. */ todo: [does: string, words: string][]; more?: [href: string, words: string] }
const PAGES: Record<string, Page> = {
  umbra: {
    color: '#4a1a14', line: 'A walled town in the middle of a sunspot. It looks like something you should turn back from. Then somebody asks whether you have eaten.',
    parts: [
      { title: 'Cooler than it looks', text: ['A sunspot is two thousand degrees cooler than the rest of the sun, and people have built on less. The town is where the dark part is darkest: a moat of lava, a drawbridge, walls as high as a church, and a gate that looks at you.', 'Around it lie hills on fire, and whoever tried to land without asking.'], pic: 'umbra-above', alt: 'A fortress with a tall black tower on red, cracked ground, with rivers of lava around it.' },
      { title: 'Which side are you on?', text: ['The guard at the gate has asked everybody that for longer than there have been people. There was a war once, and it never came in here, because somebody wanted to see its papers.', 'Behind the gate there is a market street, a square with a well, and a castle. In the castle there is somebody very large, asleep. Knock quietly.'], pic: 'umbra-wreck', alt: 'What is left of a crashed ship, in pieces and still smoking, in front of the walls of the town.' },
    ],
    todo: [['Drop something into the well', 'And listen for how long it takes.'], ['Buy a song on the square', 'One dollar. It has forty verses.'], ['Look up at the earth', 'It is over the wall for two weeks out of four.'], ['Read the log', 'Somebody has been keeping an eye on us, and writing it down.']],
  },
  layover: {
    color: '#17434a', line: 'A rest stop behind the moon. It was open before there were people, and the coffee has been on since.',
    parts: [
      { title: 'Behind the moon', text: ['From home you only ever see the one side of the moon. This is on the other, and that is no accident.', 'You come in at the top of the stairs and see all of it: a hall like a train station, a glass roof, and at its end a window as high as a church, with the moon in it and everybody who is coming or going.'], pic: 'layover-hall', alt: 'A tall hall with a glass roof, a board with departures, and travelers of all shapes in line.' },
      { title: 'Follow the line', text: ['Three colored lines on the floor lead to the gates, the food and the repairs. If you follow the wrong one you get a sandwich, so there is no wrong one.', 'At first you won’t understand a word. That can be fixed, and it is worth fixing.'], pic: 'layover-food', alt: 'A long counter with stools, a yellow and a red line on the floor, and somebody with a mane in front.' },
    ],
    todo: [['Lie down for an hour', 'Three dollars, blanket included.'], ['Water the plant', 'Somebody has to.'], ['Buy a surprise', 'Two dollars, from a machine. No refunds, or it wouldn’t be one.'], ['Take somebody’s bag', 'They all look the same. That is how most people here met.']],
  },
  dunes: {
    color: '#7a4a1e', line: 'Something very large lay down here once, and a town moved in. The market is between its ribs.',
    parts: [
      { title: 'Two of every shadow', text: ['There are two suns, so there are sails from one rib to the next. Under them you can get pots, carpets and advice, and all three are better in the shade.', 'Whoever comes through for the first time stops halfway and looks up. The traders wait for that. They have put a bench there.'], pic: 'dunes-market', alt: 'A market under the enormous ribs of a skeleton, with striped sails between them and people at the stands.' },
      { title: 'The tea house', text: ['Two soldiers walked away from a war in opposite directions, and met here. Each of them had a kettle.', 'They agreed not to say which side they had been on until they knew each other better. By then they had forgotten to. The tea is good, and comes in pairs.'], pic: 'dunes-tea', alt: 'A tea house with arches and a green dome, behind a pool between palm trees.' },
    ],
    todo: [['Order a pot of whatever is hot', 'Three dollars. You don’t get to pick.'], ['Put your feet in', 'It is what the pool is for.'], ['Ask for another song', 'It is the same song.'], ['Play the wind', 'There is a thing for it at the end of the street.']],
  },
  thursday: {
    color: '#3a2468', line: 'The end has been announced for next Thursday, for four hundred years. You are just in time for the party.',
    parts: [
      { title: 'It has always been Wednesday', text: ['Every Wednesday the town says goodbye to itself. The tables come out, the clock on the hall counts down, and people give away everything they own to whoever says that they like it.', 'It is the best evening of the week. It is meant to be the last one, and that helps.'], pic: 'thursday-table', alt: 'A square full of strangers of all colors, in front of a hall with a clock that says: the end in 6:37.' },
      { title: 'Stay until midnight', text: ['The first time it was announced by somebody who could count, and she was right to the second.', 'We are not going to tell you what comes at midnight. Neither will they, but if you ask them they become very interested in their drinks.'], pic: 'thursday-above', alt: 'The town from above: a ring of tall, crooked houses with a clock tower, and a dance floor in the middle. Fields, balloons and windmills all around.' },
    ],
    todo: [['Give something away', 'It should be something you like, or it doesn’t count.'], ['Be forgiven', 'Nan Tuppence does everybody, once a week. You don’t have to say what for.'], ['Ask Wendeline to dance', 'She has been waiting for somebody to.'], ['Look up at midnight', 'Everybody else will.']],
  },
  laststop: {
    color: '#3c1d5c', line: 'A diner at the edge of the black hole in the middle of our galaxy. Whatever isn’t on a chain leaves.',
    parts: [
      { title: 'Everything leans that way', text: ['Napkins go first, then chairs, then the road. The building is on chains, and so is everybody’s ship. The coffee on the sign has been leaving for years.', 'All the light in here comes from the hole. It is the warmest light there is, if you don’t think about it.'], pic: 'laststop-edge', alt: 'A black hole with a bright ring, and stones, a cup and a spoon drifting toward it.' },
      { title: 'Table four', text: ['It has the best view of everything going down a drain, very slowly. It is booked, for four hundred people, who are 317 years late. You can have it until they come.', 'The pancakes are the same as everywhere. After 26,000 light years that is exactly what one wants.'], pic: 'laststop-in', alt: 'The counter of the diner under red lamps, with a guest over a plate, and the black hole behind the glass.' },
    ],
    todo: [['Put a coin in the telescope', 'It points at the only thing there is to look at.'], ['Fill it up', 'Twelve dollars. It is the last pump, and it knows.'], ['Put on a record', 'It plays a little slower than you remember.'], ['Order eggs', 'It is always breakfast here.']],
    more: ['/lore/characters/dolores', 'Meet Dolores, who runs it'],
  },
  plaza: {
    color: '#3b1a78', line: 'Every universe has a mall, and this is the mall of all of them. It is round, because one of three wanted a carousel.',
    parts: [
      { title: 'It was a fork in the road', text: ['Long ago this was where people had to decide which way to go. Somebody sold them a snack while they did. Then somebody sold them a chair, and here we are.', 'There are three galleries over the ground floor now, each a step farther back, so from the gate you see all of it at once. Allow a moment.'], pic: 'plaza-court', alt: 'The ground floor of an enormous round mall, with something bright green falling into a basin in the middle.' },
      { title: 'Where did you park?', text: ['Something green falls from somewhere into a basin. Over that hangs a planet. There used to be a sign that explained both.', 'There is a map on every floor. The pin is in four places.'], pic: 'plaza-above', alt: 'The mall from above: three round galleries full of shops, with a planet with rings hanging in the middle.' },
    ],
    todo: [['Ask how much a moon is', 'You can’t afford it. They will still show you a few.'], ['Reach into a coat pocket', 'It goes farther down than the coat does.'], ['Ask about the other you', 'Five dollars, and you may not like it.'], ['Read the small print', 'Bring something to sit on.']],
  },
  draft: {
    color: '#4d4a44', line: 'A city on a sheet of paper that somebody meant to finish. The pencil is still at it.',
    parts: [
      { title: 'Down to the cats', text: ['Along the avenue everything is there: cars, trees, balconies, somebody’s washing. A few streets on there are only outlines. Then come the blue lines that one draws first, and then paper.', 'Up in one corner it says “sky goes here”.'], pic: 'draft-street', alt: 'A street drawn in ink on cream paper, with a parked car, trees, and one house that has been colored in.' },
      { title: 'Never happy with it', text: ['At the end of the avenue stands a pencil as tall as a church. It draws, and stops, and thinks, and draws the same line again.', 'The people here are folded out of paper. When it rains, everybody stays in. Visitors ask them who drew all this, and when it will be finished, and they find that an odd question. Who drew yours?'], pic: 'draft-square', alt: 'A yellow pencil as tall as the houses, drawing at the end of a square.' },
    ],
    todo: [['Rub something out', 'A small mistake. It may have been somebody’s lunch.'], ['Sign it', 'Then it is yours, and so is the blame.'], ['Read the timetable', 'Next train: yes.'], ['Walk to where it ends', 'There is no edge. There is only less.']],
  },
  sugarfall: {
    color: '#8a2a5c', line: 'Everything here is candy: the hills, the houses, and everybody who lives in them. Please don’t lick anybody before you have been introduced.',
    parts: [
      { title: 'One road, all of it sweet', text: ['It goes under a doughnut, over a square, and up a street of gingerbread to a lake. Soda has been coming down there, off a cliff of cake, for longer than anybody can remember.', 'To the right of it they built a castle, out of what was left over.'], pic: 'sugarfall-street', alt: 'A street of gingerbread houses, with a sign that says “not a shop”, and a blue waterfall of soda behind it.' },
      { title: 'One more place at the table', text: ['No path ever led here. So for as long as they can remember they had it to themselves, and always laid one more place at dinner, to be polite. They always had to eat that one as well.', 'When somebody finally came through a door they were thrilled. They still are. You are not getting out of dinner.'], pic: 'sugarfall-above', alt: 'Hills of cake and ice cream, with a pink castle and a town of gingerbread houses between them.' },
    ],
    todo: [['Lick it', 'There is one thing you may. It says so on it.'], ['Have a look taken', 'The dentist had retired. Then you came along.'], ['Buy one grain of salt', 'Seven dollars. It is a luxury here.'], ['Ring the bell', 'You can eat the clapper, but then who would ring it?']],
  },
  lostfound: {
    color: '#123b46', line: 'An island in the middle of nothing, where everything turns up that was ever lost. Yours is in here somewhere.',
    parts: [
      { title: 'Hills of socks', text: ['There are hills of single socks, a wood of umbrellas, and a lake of earrings without the other one. Somebody has drawn a sky over it, with chalk, so that it looks less like a warehouse.', 'A small train runs through it all day. It is lost too, but it doesn’t mind.'], pic: 'lostfound-lake', alt: 'A lake of gold earrings, a wood of umbrellas and shelves full of boxes, under a dark sky with clouds drawn in chalk.' },
      { title: 'Can you describe it?', text: ['Behind the counter there is somebody who wants a description, and a form with a box for it. What doesn’t fit in the box is left out.', 'Everybody who comes here finds a different heap, because everybody has lost something else. Nobody has ever got here on purpose, either.'], pic: 'lostfound-wood', alt: 'A hill of colorful socks, a tall stack of flower pots, and a large desk that says: lost and found.' },
    ],
    todo: [['Take a number', 'They are up to a different one.'], ['Reach into the lake', 'One pearl. It asks about its sister.'], ['Flip the switch', 'Somewhere, in a house without this wall, a light goes out.'], ['Try a lid', 'One of these fits something in your kitchen.']],
  },
  downstairs: {
    color: '#4c0f14', line: 'The one everybody has heard of. It has been reorganized, and there is a form for that.',
    parts: [
      { title: 'Now serving: 83', text: ['You take a number at Reception. The board has been at 83 for a while. The seats are comfortable enough that you can’t complain, and there is a form if you want to.', 'You don’t end up here for anything big. You do for saying that you would call back.'], pic: 'downstairs-queue', alt: 'A dark hall of rock with a machine that says “take a number”, and a few who wait in front of it.' },
      { title: 'It goes down from there', text: ['Callback Wood. Exact Change. Open Plan. All You Can Eat. Head Office. Each of them goes around the same enormous shaft, one below the other, and the stairs always have one more step than you thought.', 'Nobody here is mean to you. They would love to help. They only need one more signature.'], pic: 'downstairs-wood', alt: 'A long dark hall with bare trees, and falls of glowing lava behind them.' },
    ],
    todo: [['Take a number', 'Keep it. It will come up, in a manner of speaking.'], ['Answer the phone', 'Somebody has to, and they have been told that it is you.'], ['Take the ferry', 'Hands inside of the boat.'], ['Go home', 'It is a long way up. There is a lift, for the first part.']],
  },
}
export const pageOf = (id: string): Page | true | undefined => (id === 'vesper' ? true : PAGES[id])
/** Those that app/places/[id] draws. Vesper has one that is made by hand. */
export const TOLD = Object.keys(PAGES)
export const PAGED = PLACES.filter((p) => pageOf(p.id)).map((p) => p.id)
export const told = (id: string) => (TOLD.includes(id) ? PAGES[id] : undefined)
/** What one can walk into, and what is a hole in the ground with a sign. */
export const BUILDING = [
  { name: 'Offkey', words: 'A universe for karaoke. The stage is done, and the curtain is on its way.' },
  { name: 'Late Checkout', words: 'A hotel whose corridors move. The electrician is still in.' },
  { name: 'Earth, on Foot', words: 'Our earth, except that nobody invented the wheel.' },
  { name: 'Your Idea Here', words: 'An empty lot, and a mailbox. They do read it.' },
]
