/**
 * What it says over the door of a shop that is nobody's chain. Each trade has a few names written by hand, and many more out of two words:
 * one of FIRST and one of its own. No two trades share a second word, so no name comes up in two of them. Which shop has which is in whose.ts.
 *
 * To add names, write them in `hand`, or a word in `nouns`: every word makes as many names as FIRST is long. Before one goes in, look
 * it up: nobody who really has a shop should find their sign in here.
 */
import type { Trade } from './brands'

type Hex = `#${string}`
type Names = { /** Name, and what they say about themselves. */ hand: [name: string, say: string][]; nouns: string; /** What the others say. */ says: string[]; /** The board, and the letters on it. */ paint: [band: Hex, ink: Hex][]; /** "The" before all of them. */ the?: true }
export const FIRST = 'Polite Crooked Third Borrowed Quiet Reluctant Sudden Leftover Honest Damp Spare Patient Tilted Unlikely Second-Best Other Modest Late Nervous Wobbly Sleepy Missing Ordinary Lopsided Cautious Upstairs Stubborn Accidental Humble Early Forgetful Grumpy Unfinished Hopeful Narrow Wandering Blunt Surprised Folding Portable Suspicious Tired Unsupervised Punctual Slightly-Used Overdue Backup Regional'.split(' ')

const RED: [Hex, Hex] = ['#9c3328', '#ffe9b8']
const GREEN: [Hex, Hex] = ['#2f5d43', '#f6e6b4']
const NAVY: [Hex, Hex] = ['#23395b', '#f4e3c1']
const BLACK: [Hex, Hex] = ['#2a2a31', '#f0c96a']
const CREAM: [Hex, Hex] = ['#efe2c4', '#7a2f28']
const TEAL: [Hex, Hex] = ['#1f6468', '#ffe7c2']
const WINE: [Hex, Hex] = ['#6b2438', '#f7dcb0']
const MUSTARD: [Hex, Hex] = ['#c98a24', '#fff6dc']
const SKY: [Hex, Hex] = ['#7fb4cc', '#22384a']
const ROSE: [Hex, Hex] = ['#d98a94', '#fff6ee']
const OLIVE: [Hex, Hex] = ['#6d7238', '#fff3cf']
const PLUM: [Hex, Hex] = ['#553a6b', '#ffe2f0']
const BROWN: [Hex, Hex] = ['#5c3d2a', '#ffe2b4']
const WHITE: [Hex, Hex] = ['#f5f1e6', '#2c4b6e']

export const OWN: Partial<Record<Trade, Names>> = {
  // ---------- to eat ----------
  food: { hand: [['Whatever Is Hot', 'Today it is soup'], ['Sit Down', 'We will get to you'], ['No Substitutions', 'Do not ask'], ['Table for Nobody', 'It has just opened up']], nouns: 'Spoon Ladle Plate Napkin Saucepan Tablecloth Kitchen Apron Casserole Pantry', says: ['The special is what is left', 'The soup is also a sauce', 'Cash, or do the dishes'], paint: [RED, GREEN, NAVY, MUSTARD, TEAL, WINE] },
  trattoria: { hand: [['Nonna Said No', 'You will eat it anyway'], ['A Bit Past Al Dente', 'He was on the phone'], ['More Cheese', 'That was not a question'], ['The Same Uncle', 'He owns all of them'], ['Two Forks, One Plate', 'You are not that hungry']], nouns: 'Fork Meatball Tomato Artichoke Colander Ravioli Olive Basil Aubergine Carafe', says: ['His mother is in the kitchen. So is hers', 'The menu is him, talking', 'The house wine is from the other house', 'No pineapple. Do not even look at it'], paint: [RED, GREEN, CREAM, OLIVE, WINE] },
  bistro: { hand: [['Butter, Mostly', 'And then more of it'], ['The Rude Waiter', 'He is very good at it'], ['Snails Again', 'They were slow to leave'], ['Under the Awning', 'It leaks a little'], ['Three Hours for Lunch', 'You are early']], nouns: 'Snail Corkscrew Onion Cutlet Leek Decanter Mustard Radish Parasol Omelette Shallot Terrine', says: ['The menu is on a board, and the board is far away', 'The waiter has seen you. That is all', 'It comes with butter. Everything does'], paint: [WINE, BLACK, GREEN, NAVY, CREAM, RED] },
  burgers: { hand: [['Napkins Required', 'Several'], ['Too Tall to Bite', 'Good luck']], nouns: 'Bun Patty Gherkin Griddle Milkshake Ketchup', says: ['It will not hold together', 'The bun gave up. You can too'], paint: [RED, MUSTARD, BLACK] },
  pizza: { hand: [['Corner Piece', 'It is round. We know'], ['Carry It Flat', 'Not like that']], nouns: 'Crust Oven Anchovy Peel Topping Mozzarella', says: ['The roof of your mouth will be fine by Thursday', 'Folded is a way of eating, not a crime'], paint: [GREEN, RED, CREAM] },
  tacos: { hand: [['Lean Forward', 'Trust us'], ['The Green One Is Hot', 'So is the red one']], nouns: 'Tortilla Salsa Avocado Chili Lime Coriander', says: ['Lean over the plate', 'The green one is hotter'], paint: [MUSTARD, TEAL, RED] },
  noodles: { hand: [['Elbow Room', 'There is none'], ['Long Life, Short Lunch', 'The line is worth it'], ['Broth First', 'Then we talk']], nouns: 'Broth Noodle Chopstick Dumpling Wok Steamer Scallion Bowl', says: ['Nine seats, and one of them is his', 'Loud is polite', 'The broth has been going since Tuesday'], paint: [RED, BLACK, NAVY, PLUM] },
  sushi: { hand: [['Mind the Belt', 'It does not stop'], ['Yesterday, the Sea', 'We were there']], nouns: 'Mackerel Cucumber Seaweed Wasabi Tuna Urchin', says: ['The green lump is not avocado', 'It goes around again if you miss it'], paint: [NAVY, WHITE, BLACK, RED] },
  curry: { hand: [['Medium, He Said', 'He did not mean it'], ['Bring Milk', 'You will want it']], nouns: 'Cardamom Tandoor Chutney Lentil Turmeric Samosa', says: ['Mild is a matter of opinion', 'You will remember it tomorrow as well'], paint: [MUSTARD, WINE, TEAL, PLUM] },
  steak: { hand: [['Well Done, You', 'It is still pink'], ['Sharp Knives', 'Please count them']], nouns: 'Sirloin Cleaver Ember Cowbell Skewer', says: ['It comes with a side of more', 'The salad is a decoration'], paint: [BLACK, WINE, BROWN] },
  seafood: { hand: [['It Was Alive', 'We are sorry'], ['Bones in It', 'You were told']], nouns: 'Haddock Oyster Lobster Barnacle Sardine Shrimp', says: ['It was swimming this morning. It says so', 'The lemon is included'], paint: [NAVY, SKY, TEAL] },
  chicken: { hand: [['The Other Drumstick', 'Somebody has the first']], nouns: 'Drumstick Rooster Henhouse Gravy Feather', says: ['Twelve pieces. Nobody will say of how many', 'The recipe is secret. It is salt'], paint: [RED, MUSTARD] },
  kebab: { hand: [['It Turns', 'All day long'], ['Two in the Morning', 'That is when it is best']], nouns: 'Spit Pita Falafel Hummus Flatbread', says: ['With everything? With everything', 'Best eaten standing, and not in white'], paint: [RED, OLIVE, MUSTARD] },
  sandwiches: { hand: [['Something Between Bread', 'It is all we promise'], ['Crusts Cost Extra', 'So does leaving them off']], nouns: 'Pickle Baguette Mayonnaise Toastie Pastrami Rye', says: ['Cut diagonally, by professionals', 'The pickle is not optional'], paint: [GREEN, CREAM, NAVY] },
  ice: { hand: [['Two Scoops of Regret', 'One is vanilla'], ['It Is Dripping', 'On your shoe']], nouns: 'Scoop Cone Sorbet Wafer Pistachio Sprinkle', says: ['Lick from the left', 'A cup is for quitters'], paint: [SKY, ROSE, CREAM] },
  donuts: { hand: [['Eleven in a Dozen', 'We ate one']], nouns: 'Cruller Glaze Fritter Sugarcoat', says: ['The hole is free', 'Powdered sugar gets everywhere. So do we'], paint: [ROSE, MUSTARD] },
  coffee: { hand: [['Spilled Again', 'On your sleeve'], ['One Plug, Six Laptops', 'Nobody will move'], ['Before I Speak', 'Not yet'], ['Lukewarm Reception', 'It is hot, honest'], ['The Table Wobbles', 'Fold something under it']], nouns: 'Mug Teaspoon Saucer Kettle Biscuit Percolator Crumb Foam Barista', says: ['The small one is called large', 'The table wobbles. It is part of it', 'We will spell your name as we hear it', 'Milk of what?'], paint: [BROWN, CREAM, GREEN, BLACK, SKY, TEAL] },
  tea: { hand: [['Milk in First', 'Fight us'], ['Leaves on the Bottom', 'They say you will be back']], nouns: 'Teapot Teabag Doily Scone', says: ['It has to stand for four minutes. So do you', 'Pinky down, please'], paint: [GREEN, ROSE, SKY] },
  // ---------- to take home ----------
  bakery: { hand: [['Up Since Three', 'Be nice'], ['The Heel of the Loaf', 'Somebody has to'], ['Still Warm', 'Touch it. No, do not'], ['Crumbs Everywhere', 'It is how you find us']], nouns: 'Loaf Crumpet Rolling-Pin Brioche Croissant Yeast Bun-Tin', says: ['Gone by nine', 'It was dough an hour ago', 'The one you want is behind that one'], paint: [CREAM, BROWN, SKY, ROSE, MUSTARD] },
  sweets: { hand: [['One for the Road', 'You ate nine'], ['Before Dinner', 'Nobody will know']], nouns: 'Truffle Nougat Toffee Bonbon Praline Marzipan Licorice', says: ['By the ounce, or by the fistful', 'Do not chew that one'], paint: [PLUM, BROWN, ROSE] },
  butcher: { hand: [['Ask About the Sausage', 'Actually, do not'], ['The Good Knife', 'Nobody touches it']], nouns: 'Sausage Hambone Chop Meathook', says: ['A pound and a bit. It is always a bit', 'He knows what you are having'], paint: [RED, WHITE] },
  greens: { hand: [['Do Not Squeeze', 'The peaches can feel it'], ['Mostly Ripe', 'Give it a day']], nouns: 'Turnip Peach Cabbage Lettuce Pear Marrow', says: ['Ripe on Wednesday, at four', 'It is a fruit, technically'], paint: [GREEN, OLIVE, MUSTARD] },
  groceries: { hand: [['The Other Aisle', 'It is always that one'], ['The Bag Is Extra', 'So is the handle']], nouns: 'Basket Trolley Receipt Coupon Barcode', says: ['Unexpected item in every area', 'Whatever you forgot is at the back'], paint: [GREEN, RED, NAVY] },
  corner: { hand: [['Only Milk', 'You will leave with six things'], ['Open Late, Sorry', 'He lives upstairs'], ['Batteries and Bananas', 'And not much between']], nouns: 'Milk-Carton Lightbulb Matchbox Doorbell Shoelace', says: ['He has it. It is under something', 'Two of those for three. Or three for two'], paint: [GREEN, RED, MUSTARD, NAVY] },
  wine: { hand: [['Notes of Grape', 'Imagine that'], ['For Cooking', 'Yes. Of course']], nouns: 'Cork Vineyard Grape Cellar Bottleneck', says: ['It goes with everything, by the third glass', 'A good year. We forget which'], paint: [WINE, BLACK, GREEN] },
  florist: { hand: [['Sorry Again', 'We know the bunch you need'], ['Mostly Stems', 'The rest falls off by Friday'], ['She Said Tulips', 'He got lilies']], nouns: 'Tulip Petal Thistle Daffodil Vase Peony', says: ['What did you do?', 'Water them. Not you. Them'], paint: [GREEN, ROSE, PLUM, CREAM] },
  books: { hand: [['The Last Page First', 'Do not tell us'], ['Unread', 'All of them, at home'], ['No, There Is No Film', 'You could read it']], nouns: 'Bookmark Chapter Footnote Paperback Appendix Epilogue', says: ['We have it. Nobody knows where', 'You will read it on holiday. Sure', 'The cat is not for sale'], paint: [NAVY, GREEN, WINE, BLACK] },
  optician: { hand: [['One or Two', 'Or two. Or one'], ['Is That a Door', 'You are in the right place']], nouns: 'Monocle Lens Eyebrow Squint', says: ['Read this. No, this', 'They are on your head'], paint: [NAVY, WHITE, TEAL] },
  laundry: { hand: [['One Sock Short', 'We have it. We will not say'], ['It Was White', 'It is pink now']], nouns: 'Sock Clothesline Lint Peg', says: ['Coins only', 'Do not lean on number four'], paint: [SKY, WHITE] },
  hotel: { hand: [['The Lobby Smell', 'We cannot find it either'], ['Towels Are Counted', 'So are you'], ['Ice Down the Hall', 'All night long'], ['View of a Wall', 'It is a nice wall']], nouns: 'Pillow Keycard Bathrobe Elevator Wake-up-Call Minibar', says: ['The breakfast ends just before you wake up', 'The pillows are numbered', 'Somebody is always moving furniture upstairs'], paint: [NAVY, WINE, BLACK, GREEN], the: true },
  souvenirs: { hand: [['You Were Here', 'We have it on a mug'], ['Made Elsewhere', 'Look under it'], ['Magnets', 'And smaller magnets']], nouns: 'Magnet Keyring Postcard Snow-Globe Thimble', says: ['Nobody at home asked for one', 'It is a hat now', 'Small, heavy, and it breaks'], paint: [RED, MUSTARD, TEAL, SKY] },
  jewelry: { hand: [['He Panicked', 'It is the day before'], ['It Is Real', 'We checked twice']], nouns: 'Locket Cufflink Pebble Pocketwatch Brooch', says: ['If you have to ask, ask quietly', 'The clocks do not agree'], paint: [BLACK, NAVY, WINE] },
  furniture: { hand: [['It Will Not Fit', 'Measure the stairs'], ['Do Not Sit on That', 'It is the good one']], nouns: 'Footstool Lampshade Cushion Wardrobe Doorstop Rug', says: ['It is lighter than it looks. It is not', 'Goes with nothing. That is the point'], paint: [OLIVE, CREAM, BROWN, TEAL] },
  phones: { hand: [['One Per Cent', 'Hurry']], nouns: 'Charger Antenna Dial-Tone Screenshot', says: ['Have you tried it in rice', 'We can fix it. It will cost one'], paint: [NAVY, MUSTARD, RED] },
  toys: { hand: [['It Had Three Hundred Pieces', 'Had']], nouns: 'Yo-yo Kite Marble Teddy Spinning-Top', says: ['For ages three to ninety', 'It makes a sound. You will find out'], paint: [RED, SKY, MUSTARD] },
  shoes: { hand: [['They Will Stretch', 'They will not'], ['Only the Left One', 'The right one is in the back']], nouns: 'Loafer Bootstrap Slipper Insole Heel', says: ['You will wear them in. Or they you', 'We only have it in small'], paint: [BLACK, BROWN, CREAM] },
  clothes: { hand: [['It Is a Look', 'We will not say which'], ['Hold Your Breath', 'There. It fits'], ['Who Wears That', 'You, apparently'], ['Beige, but Expensive', 'It is called sand']], nouns: 'Button Collar Buttonhole Cardigan Lapel Waistcoat Zipper Mitten Hatstand Hemline Scarf', says: ['The mirror is kind. The light is not', 'It looks better on the hanger. Most things do', 'One size fits somebody'], paint: [BLACK, CREAM, ROSE, NAVY, PLUM, OLIVE, WHITE] },
  sports: { hand: [['Next Monday', 'That is when you start']], nouns: 'Whistle Shuttlecock Dumbbell Snorkel', says: ['The shoes will not run by themselves', 'You will use it twice'], paint: [GREEN, NAVY, RED] },
  bikes: { hand: [['It Was Locked', 'It was not']], nouns: 'Puncture Bicycle Spoke Handlebar', says: ['That noise is normal', 'It needs a new everything'], paint: [TEAL, RED, MUSTARD] },
  antiques: { hand: [['Older Than You', 'And in better shape'], ['Somebody’s Grandmother', 'It was hers']], nouns: 'Candlestick Gramophone Clock Porcelain Armoire', says: ['The scratch is original', 'You break it, it was already broken'], paint: [BROWN, GREEN, WINE, BLACK] },
  kiosk: { hand: [['Gum and Headlines', 'Mostly gum']], nouns: 'Headline Crossword Chewing-Gum', says: ['This is not a library', 'Exact change. Please. For once'], paint: [GREEN, NAVY, RED] },
  hardware: { hand: [['It Takes a Different Screw', 'It always does']], nouns: 'Hammer Hinge Washer Spanner Doorknob', says: ['Bring the old one with you', 'He will ask what it is for'], paint: [TEAL, RED, OLIVE] },
  stuff: { hand: [['Odds, No Ends', 'We ran out'], ['You Do Not Need It', 'That has never stopped anybody']], nouns: 'Trinket Gadget Gizmo Widget Knick-Knack Oddment', says: ['Nobody knows what that one is', 'It was cheaper yesterday'], paint: [MUSTARD, PLUM, TEAL, RED] },
  // ---------- to have something done ----------
  salon: { hand: [['He Heard Half', 'You said “just the ends”'], ['Holiday Plans', 'Or do not talk. Also fine']], nouns: 'Comb Fringe Hairpin Curl Moustache Hairdryer', says: ['Going anywhere nice?', 'It is supposed to look like that', 'Keep still. No, stiller'], paint: [PLUM, BLACK, ROSE, SKY] },
  beauty: { hand: [['Two Hours, Same Face', 'But rested'], ['Smells of Something', 'We mixed it ourselves']], nouns: 'Lotion Powder-Puff Eyelash Soapdish Perfume', says: ['Do not scratch', 'Behind the ears. Only there'], paint: [ROSE, CREAM, PLUM] },
  pharmacy: { hand: [['Probably Not Contagious', 'Stand back a little']], nouns: 'Thermometer Bandage Aspirin Cough-Drop', says: ['Is it for you, or for “a friend”?', 'Not with alcohol. Not that either'], paint: [GREEN, WHITE, TEAL] },
  bank: { hand: [['Mostly Fees', 'It is in the letter']], nouns: 'Ledger Sixpence Vault Overdraft', says: ['The pen is on a chain. So is he', 'It is closed at the one time you can come'], paint: [NAVY, GREEN, WINE] },
  office: { hand: [['Per My Last Email', 'As we said'], ['Meetings About Meetings', 'There is one at four'], ['Somebody & Somebody', 'Neither is in']], nouns: 'Stapler Paperclip Photocopier Spreadsheet Clipboard Agenda', says: ['Please hold', 'He is in a meeting', 'It is what we do. We could not say what'], paint: [NAVY, WHITE, BLACK] },
  post: { hand: [['It Is on Its Way', 'Somewhere']], nouns: 'Stamp Envelope Parcel', says: ['Number eighty-one, please', 'You were not at home. You were'], paint: [MUSTARD, RED, NAVY] },
  gym: { hand: [['See You in February', 'If at all']], nouns: 'Treadmill Kneepad Sweatband', says: ['Wipe it down', 'He is not using all three. He is'], paint: [BLACK, RED] },
  garage: { hand: [['That Will Cost You', 'He breathed in through his teeth']], nouns: 'Gasket Dipstick Hubcap Crankshaft', says: ['It is not the thing you think it is', 'We took it apart. That was easy'], paint: [NAVY, MUSTARD, BLACK] },
  wash: { hand: [['The Birds Know', 'They are waiting outside']], nouns: 'Sponge Bucket Bubble', says: ['It will rain tomorrow'], paint: [SKY, NAVY] },
  pets: { hand: [['He Never Bites', 'He bites']], nouns: 'Hamster Goldfish Parrot Tortoise', says: ['That one has chosen you', 'No, he is not dead. He is a tortoise'], paint: [TEAL, MUSTARD, NAVY] },
  cinema: { hand: [['Behind Somebody Tall', 'You can see most of it']], nouns: 'Matinee Projector Popcorn', says: ['The film starts after the other films'], paint: [WINE, NAVY] },
  theater: { hand: [['They Die at the End', 'All of them. It is a comedy']], nouns: 'Understudy Curtain Prompter', says: ['Switch it off. Now', 'The seats are from 1890. So is the air'], paint: [WINE, BLACK] },
  fuel: { hand: [['The Other Side', 'The cap is always there']], nouns: 'Jerrycan Nozzle Dashboard', says: ['Which side is it on? The other one'], paint: [RED, NAVY, GREEN] },
  // ---------- to lose at ----------
  bowling: { hand: [['The Seven Ten', 'It was never going to work'], ['Rented Shoes', 'Somebody was in them an hour ago'], ['It Curves', 'It did yesterday']], nouns: 'Gutter Bowling-Pin Bumper Split', says: ['Those are not your shoes', 'The machine has your ball. It is thinking'], paint: [NAVY, RED, TEAL] },
  pool: { hand: [['Wrong Pocket', 'It still counts, for him'], ['He Calls It', 'And then it goes in']], nouns: 'Chalk Cue-Ball Side-Pocket', says: ['No, he always wins', 'The table is level. The floor is not'], paint: [GREEN, BLACK, WINE] },
  arcade: { hand: [['The Claw Lets Go', 'Every time'], ['High Score, Mum', 'Since the summer it opened']], nouns: 'Joystick Token Pinball Claw-Machine', says: ['Forty tickets. That is one pencil', 'Do not tilt it. It knows'], paint: [PLUM, NAVY, RED] },
  lasertag: { hand: [['I Got You First', 'You did not']], nouns: 'Fog-Machine Laser-Beam Hiding-Place', says: ['No running. Everybody runs', 'The seven-year-old is very good'], paint: [BLACK, PLUM] },
  rink: { hand: [['Bend Your Knees', 'More'], ['Everybody Falls', 'Some of them twice']], nouns: 'Skate Snowplow Penguin Handrail', says: ['Always the same way around', 'The penguin is for children. Fine'], paint: [SKY, NAVY] },
  escape: { hand: [['Try the Bookshelf', 'It is never the bookshelf'], ['Fifty-Nine Minutes', 'They nearly had it']], nouns: 'Padlock Secret-Door Riddle', says: ['The door was open the whole time', 'Please do not take the lamp apart'], paint: [BROWN, BLACK, OLIVE] },
  art: { hand: [['It Is Upside Down', 'It is not'], ['Mostly White Walls', 'That one is the light switch'], ['A Nail and a Price', 'The nail is included']], nouns: 'Easel Picture-Frame Inkblot Canvas', says: ['It is about loss, or a horse', 'If there is no price, sit down first'], paint: [WHITE, BLACK] },
  // ---------- to stay too long ----------
  bar: {
    hand: [['Not My Stool', 'It is somebody’s'], ['One More Then', 'Nobody has ever left on time'], ['Nobody You Know', 'They know you, though'], ['A Quiet Word', 'It is not quiet'], ['The Second Opinion', 'The first one was water'], ['Half Past Maybe', 'Happy hour is a state of mind'], ['The Short Answer', 'Yes. With ice'], ['Fine - Stay', 'But only for a bit'], ['Ask Again Later', 'The answer will be the same'], ['Bad Idea No. 4', 'One to three are closed'], ['The Spare Coat', 'It has been on that hook since spring'], ['Mostly Ice', 'We are honest about it']],
    nouns: 'Barstool Coaster Cocktail Tumbler Ashtray Hangover Swizzle-Stick Ice-Cube', says: ['It is somebody’s birthday. It always is', 'The nuts are from last week', 'You should see it with the lights on. No, you should not'],
    paint: [['#7a2f4a', '#ffd27a'], ['#1f3f5c', '#ff8f6b'], ['#4a2c1e', '#7dffcf'], ['#3a2a5c', '#ff7ab8'], ['#14484a', '#ffd84a'], ['#5c1f24', '#9fe8ff']],
  },
  pub: {
    hand: [['The Damp Badger', 'He was like that when we got here'], ['The Tilted Crown', 'So is the floor'], ['The Reluctant Goose', 'Do not look at it'], ['The Duke of Nowhere', 'He owes us for two pies'], ['Two Left Shoes', 'If they are yours, ask'], ['The Anchor & Regret', 'Nowhere near the sea'], ['The Polite Bear', 'After you'], ['The Borrowed Ladder', 'Since 1911. Any day now'], ['The Leaking Barrel', 'There is a bucket'], ['The Goat & Committee', 'It passed by one vote'], ['The Late Vicar', 'He is only late'], ['The Loud Turnip', 'Quiz on Tuesdays. Nobody wins']],
    nouns: 'Heron Ferret Bishop Otter Haystack Blacksmith Hedgehog Admiral Ploughman Weasel', says: ['The dog was here first', 'Nobody sits by the window. Do not ask', 'It has been in the family since they found it'], the: true,
    paint: [['#1f4a3a', '#f2cf7a'], ['#6b1f28', '#f7dfa8'], ['#1c2f52', '#f2cf7a'], ['#26262e', '#e9b65a'], ['#5a3216', '#ffe6b0'], ['#0f4c52', '#ffd9a0']],
  },
  club: {
    hand: [['Thud', 'You will hear it before you see it'], ['Sorry What', 'Say it in my other ear'], ['Very Loud Room', 'It does what it says'], ['Coat Check', 'You will not get it back'], ['Basement Weather', 'Warm, with a chance of strangers'], ['Oontz', 'All night. Only that'], ['Too Late Now', 'You are already in'], ['Same Song', 'It has been on since Friday']],
    nouns: 'Bassline Earplug Smoke-Machine Cloakroom', says: ['Not in those shoes', 'You are on the list. It is another list'],
    paint: [['#2a1c52', '#ff5fc4'], ['#12313f', '#4dfff0'], ['#3b1030', '#ffd84a'], ['#1b1b2b', '#9dff4a']],
  },
  garden: {
    hand: [['Wasp Season', 'They were here first'], ['Foam & Gravel', 'In that order'], ['Partly Sunny', 'Partly benches'], ['The Long Table', 'You will sit next to somebody'], ['Splinters', 'Mind the bench'], ['Under a Tree', 'There was one'], ['Bring a Sweater', 'You did not'], ['Elbows & Pretzels', 'Both on the table']],
    nouns: 'Pretzel Picnic Bench Tankard', says: ['There is always room. Move over'],
    paint: [['#2f6b3f', '#ffe9a8'], ['#2b5a86', '#fff3d0'], ['#8a4a1f', '#ffe9a8'], ['#4d6b1f', '#fff0b8']],
  },
}
const spaced = (w: string) => w.replaceAll('-', ' ')
export const nounsOf = (trade: Trade) => (OWN[trade]?.nouns.split(' ') ?? []).map((w) => (w === 'Yo-yo' ? w : spaced(w)))
/** How many names a trade has before one has to come around again, with a number. */
export const manyOf = (trade: Trade) => (OWN[trade]?.hand.length ?? 0) + nounsOf(trade).length * FIRST.length
/** The name with some number, from 0. The ones by hand come first. The server does the same: Named in internal/land/whose.go. */
export function named(trade: Trade, n: number): { name: string; say: string; paint: [Hex, Hex] } | null {
  const o = OWN[trade]
  if (!o) return null
  const own = nounsOf(trade)
  const all = manyOf(trade)
  const [i, round] = [n % all, Math.floor(n / all)]
  const again = round ? ` No. ${round + 1}` : ''
  const paint = o.paint[(n * 7 + round) % o.paint.length]
  if (i < o.hand.length) return { name: o.hand[i][0] + again, say: o.hand[i][1], paint }
  const k = i - o.hand.length
  // both words change from one number to the next, or a street would be all of one thing
  const w = k % own.length
  const f = (Math.floor(k / own.length) + w * 11) % FIRST.length
  return { name: `${o.the ? 'The ' : ''}${spaced(FIRST[f])} ${own[w]}${again}`, say: o.says[k % o.says.length], paint }
}
