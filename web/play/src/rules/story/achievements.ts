/**
 * Achievements: what one has done, seen and got into, apart from the story and next to it. All of it is data over what the server keeps anyway,
 * and the server works them out by the same list (internal/story/achievements.go). Nothing here pays money on the word of a browser: see
 * COUNTED. What is behind it is in docs/progression.md, under "The long tail".
 */
import type { Seat } from '../base/answers'
import { LANDMARKS } from '../earth/landmarks'
import { FAREWELL, FAREWELLS } from '../places/thursday'
import { KEPT, markOf } from '../things/palette'
import { SITES } from '../space/planets'
import type { Trinket } from '../things/shop'
import { ACTS, questsOf } from './episodes'
import { knows, past, QUESTS, type Story } from './story'

export const GROUPS = { story: 'Story', here: 'Down here', up: 'Up there', doors: 'Doors', people: 'People', home: 'Home', money: 'Money', odd: 'Odd feats' } as const
export type Group = keyof typeof GROUPS
export type Reward = { cash?: number; /** For home, in a box. */ things?: Trinket[]; /** What one may call oneself from then on. */ title?: string }
export type Achievement = {
  id: string
  name: string
  /** What to do for it. */
  say: string
  group: Group
  /** One of the pictures in ui/icons.tsx. */
  icon: string
  /**
   * What counts, all of it together. `quest:x` is a quest that is over, `been:x` a place, `lore:x` something found out, `tally:x` how often, and so
   * on: see `fact`. A star at the end stands for everything that begins like that, and a | between two for either of them.
   */
  of: string[]
  /** How many of that it takes, each a step of its own. Never one of something that everybody does every day: whoever is praised for opening a letter stops listening. */
  steps: number[]
  /** What there is for each step, if anything. */
  pays?: (Reward | null)[]
  /** The quest that has to have come up before anybody hears what this is. */
  until?: string
}
const quests = (...ids: string[]) => ids.map((id) => `quest:${id}`)
const seen = (...ids: string[]) => ids.map((id) => `been:seen:${id}`)
const land = (...ids: string[]) => ids.map((id) => `been:land:${id}`)
const cash = (...all: number[]): Reward[] => all.map((n) => ({ cash: n }))

/** Ways that are worth going on foot: a few spots along each of them, in any order. */
export const WALKS: { id: string; name: string; spots: [name: string, lat: number, lon: number][] }[] = [
  { id: 'mall', name: 'The National Mall', spots: [['Below the Capitol', 38.8899, -77.0131], ['The Washington Monument', 38.8895, -77.0341], ['The Lincoln Memorial', 38.8893, -77.0492]] },
  { id: 'broadway', name: 'Broadway, Midtown', spots: [['Herald Square', 40.7497, -73.9879], ['Times Square', 40.758, -73.9855], ['Columbus Circle', 40.7681, -73.9819]] },
  { id: 'champs', name: 'The Champs-Élysées', spots: [['Place de la Concorde', 48.8656, 2.3212], ['The round point', 48.869, 2.3097], ['The arch', 48.8736, 2.2964]] },
  { id: 'river', name: 'From the castle to Saint Peter’s', spots: [['The castle', 41.9025, 12.4662], ['Halfway', 41.9024, 12.4615], ['The square', 41.9022, 12.4575]] },
  { id: 'mile', name: 'The Royal Mile', spots: [['The castle', 55.9487, -3.1958], ['Saint Giles', 55.9497, -3.1907], ['The palace', 55.9525, -3.1735]] },
  { id: 'rambla', name: 'La Rambla', spots: [['Plaça de Catalunya', 41.3863, 2.1698], ['The market', 41.3815, 2.1731], ['Columbus on his column', 41.3764, 2.1776]] },
]
/** Places that only the story leads to, which are on no list before that. */
const QUIET = ['concern', 'launchpad', 'maros']
export const WONDERS = LANDMARKS.filter((l) => !QUIET.includes(l.id))
/** Everything that is written down when somebody has been there. A capital goes by its region: see CAPITAL. */
export const MARKS: string[] = [...WONDERS.map((l) => `seen:${l.id}`), ...SITES.map((s) => `land:${s.id}`), ...WALKS.flatMap((w) => w.spots.map((_, i) => `way:${w.id}/${i}`)), ...KEPT.map(markOf), ...FAREWELLS]
export const CAPITAL = /^capital:[A-Z]{2}(-[A-Z0-9]{1,3})?$/
/** How many of them are kept. */
export const BEEN = 600

const walk = (id: string, name: string, say: string): Achievement => ({ id: `walk-${id}`, name, say, group: 'here', icon: 'pin', of: [`been:way:${id}/*`], steps: [WALKS.find((w) => w.id === id)!.spots.length] })
/** All of a chapter of the story, as far as it is written. */
function chapter(act: string, name: string, icon: string, pays?: Reward): Achievement {
  const all = ACTS.find((a) => a.name === act)!.episodes.flatMap(questsOf).filter((q) => !q.soon && !q.hush).map((q) => q.id)
  return { id: `act-${act.toLowerCase().replace(/\W+/g, '-')}`, name, say: `Finish every quest of “${act}”`, group: 'story', icon, of: quests(...all), steps: [all.length], ...(pays && { pays: [pays] }), ...(act !== 'Home' && { until: all[0] }) }
}
/** Nothing here is for one quest: a quest pays for itself. It takes a great many of them, or something that no quest asks for. */
export const ACHIEVEMENTS: Achievement[] = [
  // ---------- story: never one quest by itself. Whoever has done it knows that they have ----------
  { id: 'morning', name: 'Functional adult', say: 'Get up, and see to the dishes, the plant, the laundry and the trash', group: 'story', icon: 'home', of: quests('up', 'dishes', 'plant', 'laundry', 'trash'), steps: [5], pays: [{ title: 'Functional adult' }] },
  chapter('Home', 'There goes the neighborhood', 'home'),
  chapter('The world', 'Been there, stamped that', 'earth'),
  chapter('The moon', 'Local up there', 'moon', { title: 'Shipwright, technically' }),
  chapter('The neighbors', 'Good fences, eight planets', 'ball'),
  chapter('The stars', 'Seen it, from close by', 'stars'),
  // it only has one quest so far, and an achievement is never for one
  ...[chapter('Next door', 'Any other business', 'door', { title: 'On behalf of Earth' })].filter((a) => a.of.length > 1),
  chapter('On the side', 'Sidetracked', 'cup'),
  { id: 'copies', name: 'Four opinions, one signature', say: 'See the business with the very old letter through', group: 'story', icon: 'story', of: quests('burglary', 'shadow', 'lenses', 'hall'), steps: [4], pays: [{ things: ['globe'] }], until: 'burglary' },
  { id: 'errandtour', name: 'Around the world by closet', say: 'Do what the tour asks of you, in Paris, London, Stonehenge, Tokyo, Giza and Sydney', group: 'story', icon: 'earth', of: quests('tower', 'seconds', 'henge', 'copy', 'souvenir', 'orange'), steps: [3, 6], pays: [null, { title: 'Frequent stepper' }], until: 'tower' },
  { id: 'caretaker', name: 'Caretaker of the moon', say: 'Fix the fender, finish the golf, dust the mirror, and be quiet on the far side', group: 'story', icon: 'moon', of: quests('tape', 'par', 'lost1', 'far'), steps: [2, 4], pays: [null, { things: ['rock'] }], until: 'tape' },
  { id: 'chapters', name: 'Page turner', say: 'Finish quests, any of them', group: 'story', icon: 'story', of: ['quests'], steps: [10, 25, 50, 69], pays: [null, { things: ['clock'] }, { title: 'Main character' }, { title: 'Nice' }] },

  // ---------- down here ----------
  { id: 'wonders', name: 'The great and the good', say: 'Stand in front of the famous places of the earth', group: 'here', icon: 'earth', of: ['been:seen:*'], steps: [5, 15, 25], pays: [null, { things: ['globe'] }, { title: 'World famous, in some places' }] },
  { id: 'capitals', name: 'Capital idea', say: 'See the capital of a state or a country', group: 'here', icon: 'map', of: ['been:capital:*'], steps: [5, 25], pays: [null, { title: 'Head of several states' }] },
  { id: 'stamps', name: 'It does not wash off', say: 'Get a stamp in different Visitors’ Bureaus', group: 'here', icon: 'hand', of: ['stamps'], steps: [5, 25, 100], pays: [null, { title: 'Regular visitor' }, { things: ['throne'] }] },
  { id: 'newyork', name: 'Look up', say: 'See the Statue of Liberty, the Empire State Building and the Chrysler Building', group: 'here', icon: 'pin', of: seen('liberty', 'empire', 'chrysler'), steps: [3] },
  { id: 'hills', name: 'Mostly uphill', say: 'See the Golden Gate Bridge, Coit Tower and the Transamerica Pyramid', group: 'here', icon: 'pin', of: seen('goldengate', 'coit', 'transamerica'), steps: [3] },
  { id: 'london', name: 'Mind the drizzle', say: 'See Big Ben, the London Eye and Tower Bridge', group: 'here', icon: 'rain', of: seen('bigben', 'wheel', 'towerbridge'), steps: [3] },
  { id: 'italy', name: 'The long way to lunch', say: 'See the Colosseum, Saint Peter’s, Castel Sant’Angelo, Milan and Florence', group: 'here', icon: 'pin', of: seen('colosseum', 'peters', 'angelo', 'milan', 'florence'), steps: [3, 5], pays: [null, { title: 'Grand tourist' }] },
  { id: 'sydney', name: 'Upside down', say: 'See both sides of the harbor in Sydney: the opera and the bridge', group: 'here', icon: 'turn', of: seen('opera', 'harbour'), steps: [2] },
  { id: 'rio', name: 'Open arms', say: 'Get to the top of the hill in Rio, and look where he looks', group: 'here', icon: 'pin', of: seen('christ'), steps: [1] },
  walk('mall', 'Monumental', 'Walk the National Mall in Washington, from the Capitol to Lincoln'),
  walk('broadway', 'Off Broadway', 'Walk up Broadway from Herald Square to Columbus Circle'),
  walk('champs', 'Window shopping', 'Walk the Champs-Élysées in Paris, from the square to the arch'),
  walk('river', 'The short pilgrimage', 'Walk from the castle in Rome to Saint Peter’s'),
  walk('mile', 'A mile and a bit', 'Walk the Royal Mile in Edinburgh, from the castle to the palace'),
  walk('rambla', 'Against the current', 'Walk La Rambla in Barcelona, down to the harbor'),
  { id: 'pedestrian', name: 'Pedestrian', say: 'Finish all six of the great walks', group: 'here', icon: 'full', of: ['been:way:*'], steps: [WALKS.reduce((sum, w) => sum + w.spots.length, 0)], pays: [{ title: 'Pedestrian' }] },

  // ---------- up there ----------
  { id: 'apollo', name: 'One small step, six times', say: 'Stand where each of the six landings on the moon was', group: 'up', icon: 'moon', of: land('apollo11', 'apollo12', 'apollo14', 'apollo15', 'apollo16', 'apollo17'), steps: [6], pays: [{ title: 'Moonwalker' }] },
  { id: 'robots', name: 'They would have written', say: 'Look in on the machines we left on the moon, Mars and Venus', group: 'up', icon: 'junk', of: land('lunokhod1', 'vonkarman', 'venera13', 'viking1', 'aresvallis', 'meridiani', 'gale', 'jezero'), steps: [3, 8], pays: [null, { things: ['disco'] }] },
  { id: 'grounds', name: 'Down to earth, elsewhere', say: 'Set foot on Mercury, Venus, Mars and Pluto', group: 'up', icon: 'ball', of: ['been:land:mercury', 'been:land:venus|been:land:venera13', 'been:land:jezero|been:land:gale|been:land:meridiani|been:land:utopia|been:land:viking1|been:land:aresvallis', 'been:land:pluto'], steps: [2, 4], pays: [null, { title: 'Planet person' }] },
  { id: 'tycho', name: 'Hole in one', say: 'Stand in Tycho, the crater with the rays', group: 'up', icon: 'moon', of: land('tycho'), steps: [1] },
  { id: 'nextsun', name: 'Different sun', say: 'Set foot on a world of another star', group: 'up', icon: 'sun', of: land('proximab', 'trappiste', 'dunes', 'thursday'), steps: [3], pays: [{ things: ['lamp'] }] },
  { id: 'pictures', name: 'The right side of the picture', say: 'Get to three things the telescopes have seen, and look at them from there', group: 'up', icon: 'eye', of: quests('pillars', 'shell', 'wheel'), steps: [3], until: 'pillars' },
  { id: 'launches', name: 'Commuter', say: 'Take your own ship off the earth', group: 'up', icon: 'ship', of: ['tally:launched'], steps: [10, 50], pays: cash(150, 500), until: 'ship' },
  { id: 'mine', name: 'Under new management', say: 'Repair the old mine on the moon', group: 'up', icon: 'hammer', of: ['mine'], steps: [4], pays: cash(250), until: 'mine' },
  { id: 'crates', name: 'Night shift', say: 'Empty the crate of the mine', group: 'up', icon: 'box', of: ['tally:emptied'], steps: [25], pays: cash(400), until: 'mine' },

  { id: 'farewell', name: 'Still here', say: 'Be at a farewell on Next Thursday: give something away, be forgiven, dance with somebody, look up at midnight, and find out what everybody there is too polite to mention', group: 'up', icon: 'stars', of: FAREWELLS.map((f) => `been:${f}`), steps: [1, FAREWELL.length], pays: [null, { title: 'Survivor of several Thursdays' }], until: 'fold' },
  { id: 'soups', name: 'Another bowl', say: 'Have the soup at an inn where the old bridge came down', group: 'up', icon: 'bowl', of: ['lore:soup/*'], steps: [4, 7], pays: [null, { title: 'Regular' }], until: 'layover' },
  { id: 'lamps', name: 'Leave a light on', say: 'Light the lamp of an inn that nobody comes to any more', group: 'up', icon: 'light', of: ['lore:lamp/*'], steps: [3], pays: [{ title: 'Keeper of lamps' }], until: 'layover' },

  // ---------- doors ----------
  { id: 'opened', name: 'Revolving door', say: 'Open portals of your own', group: 'doors', icon: 'portal', of: ['tally:opened'], steps: [25, 100], pays: cash(200, 600), until: 'gun' },
  { id: 'brewed', name: 'Do not drink', say: 'Brew something for your portal gun', group: 'doors', icon: 'water', of: ['tally:brewed'], steps: [50, 250], pays: cash(200, 600), until: 'ship' },
  { id: 'chalked', name: 'Drawing on the walls', say: 'Draw a door with chalk', group: 'doors', icon: 'chalk', of: ['tally:drawn'], steps: [10], pays: cash(100), until: 'stub' },
  { id: 'bluedoors', name: 'By blue door', say: 'Go through the blue door of a Bureau', group: 'doors', icon: 'door', of: ['tally:doors'], steps: [10, 50], pays: cash(100, 400), until: 'capital' },
  { id: 'colors', name: 'Full set of crayons', say: 'Go through a door in every color: blue, white, black, red, and a green one of your own', group: 'doors', icon: 'palette', of: quests('capital', 'lost', 'opening', 'downstairs', 'door'), steps: [5], pays: [{ title: 'Doorperson' }], until: 'door' },
  { id: 'gun', name: 'No longer a leaf blower', say: 'Make parts at the workbench in your lab', group: 'doors', icon: 'cutter', of: ['parts'], steps: [5, 12], pays: cash(200, 800), until: 'tinker' },

  // ---------- people ----------
  { id: 'errands', name: 'What neighbors are for', say: 'Run errands for Tilda', group: 'people', icon: 'basket', of: ['errands'], steps: [5, 20], pays: cash(150, 500) },
  { id: 'letters', name: 'Mail person’s friend', say: 'Read what is in your mailbox', group: 'people', icon: 'story', of: ['read'], steps: [5, 10], pays: cash(50, 100) },
  { id: 'ideas', name: 'Red string', say: 'Put two pages of the notebook together, and be right', group: 'people', icon: 'light', of: ['ideas'], steps: [3, 8], pays: cash(100, 300), until: 'pages' },
  { id: 'met', name: 'Works well with others', say: 'Meet somebody from a people you have never met', group: 'people', icon: 'friend', of: ['lore:people/*'], steps: [5, 20, 50], pays: [null, null, { title: 'Friend of everybody' }], until: 'layover' },
  { id: 'known', name: 'The usual table', say: 'Get to know a people well: talk to three of them', group: 'people', icon: 'friend', of: ['well:people/*'], steps: [1, 10], pays: [null, { things: ['vase'] }], until: 'layover' },
  { id: 'readings', name: 'Reads the small print', say: 'Read what is written on the walls out there', group: 'people', icon: 'glasses', of: ['lore:note/*'], steps: [3, 15, 40], until: 'layover' },
  { id: 'places', name: 'From somewhere else', say: 'Get to the places that somebody out there calls home', group: 'people', icon: 'home', of: ['lore:place/*'], steps: [3, 10, 30], pays: [null, null, { title: 'Not from around here' }], until: 'layover' },
  { id: 'tellers', name: 'Good listener', say: 'Have somebody tell you a story of theirs', group: 'people', icon: 'comics', of: ['lore:who/*'], steps: [4], until: 'layover' },

  // ---------- home ----------
  { id: 'harvest', name: 'Salad days', say: 'Pick what you have grown', group: 'home', icon: 'trowel', of: ['tally:picked'], steps: [25, 100], pays: cash(100, 400) },
  { id: 'crops', name: 'Mixed greens', say: 'Pick different kinds of vegetables and herbs', group: 'home', icon: 'basket', of: ['crops'], steps: [5, 12, 21], pays: cash(50, 150, 500) },
  { id: 'pets', name: 'Outnumbered', say: 'Give an animal a home', group: 'home', icon: 'friend', of: ['pets'], steps: [1, 2], pays: cash(50, 100) },
  { id: 'parcels', name: 'Sign here', say: 'Unpack a parcel from the Heap', group: 'home', icon: 'box', of: ['tally:unpacked'], steps: [10, 40], pays: cash(100, 300) },
  { id: 'decor', name: 'It really ties the room together', say: 'Put up things at home', group: 'home', icon: 'sofa', of: ['decor'], steps: [10, 30], pays: cash(100, 300) },
  { id: 'lab', name: 'It takes up less room than it should', say: 'Add rows to the wall of drawers in your lab', group: 'home', icon: 'bench', of: ['drawers'], steps: [4, 10], pays: cash(100, 300), until: 'bench' },
  { id: 'taps', name: 'Utility company', say: 'Tap the loud, the wet and the hot spot near home', group: 'home', icon: 'water', of: ['taps'], steps: [3], pays: cash(150), until: 'loud' },
  { id: 'fulltaps', name: 'Under pressure', say: 'Get your taps as good as they get', group: 'home', icon: 'water', of: ['taps:top'], steps: [1, 3], pays: cash(150, 500), until: 'loud' },
  { id: 'drained', name: 'It adds up', say: 'Bring home what your lines have gathered', group: 'home', icon: 'full', of: ['tally:drained'], steps: [50, 500], pays: cash(100, 400), until: 'loud' },
  { id: 'fed', name: 'Mother knows', say: 'Feed what lives in the jar', group: 'home', icon: 'mug', of: ['tally:fed'], steps: [15], pays: cash(200), until: 'mother' },
  { id: 'cars', name: 'Two car garage', say: 'Buy something with wheels', group: 'home', icon: 'garage', of: ['rides'], steps: [3, 8], pays: cash(200, 1000) },
  { id: 'lanes', name: 'League night', say: 'Finish games of bowling', group: 'home', icon: 'ball', of: ['tally:games'], steps: [10, 50], pays: [null, { title: 'Rented shoes' }] },

  // ---------- money ----------
  { id: 'sold', name: 'Slightly used', say: 'Sell what you find to a Bureau', group: 'money', icon: 'coin', of: ['tally:sold'], steps: [500, 2500], pays: cash(250, 1000) },
  { id: 'orders', name: 'Customer service', say: 'Fill orders from the board in a Bureau', group: 'money', icon: 'jobs', of: ['tally:orders'], steps: [10, 50], pays: cash(150, 600) },
  { id: 'savings', name: 'Under the mattress', say: 'Have that much money at once', group: 'money', icon: 'coin', of: ['cash'], steps: [1000, 10_000, 100_000], pays: [null, { things: ['fish'] }, { title: 'Comfortable' }] },
  { id: 'jetpack', name: 'Exactly your size', say: 'Find a jetpack', group: 'up', icon: 'jetpack', of: ['jetpack'], steps: [1], pays: cash(100), until: 'ship' },
  { id: 'boutiques', name: 'Nobody needs this', say: 'Buy things that nobody needs', group: 'money', icon: 'bag', of: ['bought'], steps: [10, 30], pays: cash(300, 1500) },
  { id: 'wages', name: 'Honest work', say: 'Earn that much with jobs', group: 'money', icon: 'jobs', of: ['tally:earned'], steps: [250, 2500, 10_000], pays: [null, null, { title: 'Employee of the month' }] },

  // ---------- odd feats ----------
  { id: 'score', name: 'Pin money', say: 'Bowl a game of that many points', group: 'odd', icon: 'ball', of: ['tally:best'], steps: [100, 200, 300], pays: [null, { title: 'Good shoes' }, { title: 'Three hundred' }] },
  { id: 'gutter', name: 'Twenty times nothing', say: 'Finish a game of bowling without hitting a single pin', group: 'odd', icon: 'ball', of: ['tally:gutter'], steps: [1], pays: [{ title: 'Pacifist' }] },
  { id: 'snacks', name: 'Snack drawer', say: 'Use up what you have bought in a shop', group: 'odd', icon: 'bag', of: ['tally:used'], steps: [25, 100], pays: [null, { title: 'Snack enthusiast' }] },
  { id: 'seasons', name: 'Tourist season', say: 'Find what a season has left lying around', group: 'odd', icon: 'cup', of: ['tally:finds'], steps: [10, 40], pays: [null, { title: 'Out of season' }] },
  { id: 'skulks', name: 'Presumed extinct', say: 'Look somebody in the eye who isn’t there', group: 'odd', icon: 'eye', of: ['tally:skulks'], steps: [1, 10, 40], pays: [null, { cash: 200 }, { title: 'Peripheral' }] },
  { id: 'palette', name: 'Primary school', say: 'Mix a color that you have not mixed before', group: 'odd', icon: 'portal', of: ['been:mix:*'], steps: [3, 8, KEPT.length], pays: [null, { title: 'Finger painter' }, { title: 'Full spectrum' }], until: 'ring' },
  { id: 'called', name: 'Hail a ship', say: 'Call your ship, and have it come', group: 'odd', icon: 'taxi', of: ['tally:called'], steps: [25], until: 'ship' },
  { id: 'nightowl', name: 'Out late', say: 'Set foot in ten different places off the earth', group: 'odd', icon: 'night', of: ['been:land:*'], steps: [10, 20], until: 'ship' },
  { id: 'whole', name: 'Nothing left to dust', say: 'Get that many percent of all the other achievements', group: 'odd', icon: 'cup', of: ['share'], steps: [50, 100], pays: [{ title: 'Halfway there' }, { title: 'One hundred percent' }] },
]

/** What the server counts itself, and does not take anybody's word for. Only what rests on nothing else pays money. */
export const COUNTED = /^(tally:(?!games|best|gutter)|parts$|errands$|read$|ideas$|pets$|rides$|jetpack$|bought$|decor$|drawers$|taps|mine$|crops$)/

// ---------- getting there ----------
const FOOT = 364_567
const feet = (a: { lat: number; lon: number }, b: { lat: number; lon: number }) => Math.hypot((a.lat - b.lat) * FOOT, (a.lon - b.lon) * FOOT * Math.cos((a.lat * Math.PI) / 180))
/** From how close one has seen a landmark, in feet: from right next to what belongs to it. A bridge counts from its middle. */
const REACH = new Map(WONDERS.map((l) => [l.id, l.span && l.span[2] > 400 && !l.clear.length ? 1200 : Math.min(900, Math.max(350, ...l.clear.map(([x, z, r]) => Math.hypot(x, z) + r)) + 60)]))
/** And from how close one has passed a spot on one of the walks, which only count on foot. */
const BY = 170
/** What is written down for whoever stands there. */
export const passing = (at: { lat: number; lon: number }, afoot: boolean, seats: readonly Seat[] = []): string[] => [
  ...WONDERS.filter((l) => feet(at, l) < REACH.get(l.id)!).map((l) => `seen:${l.id}`),
  ...seats.filter((c) => feet(at, c) < Math.max(350, c.wide / 2 + 200)).map((c) => `capital:${c.region}`),
  ...(afoot ? WALKS.flatMap((w) => w.spots.flatMap(([, lat, lon], i) => (feet(at, { lat, lon }) < BY ? [`way:${w.id}/${i}`] : []))) : []),
]

// ---------- working it out ----------
/** Steps of quests that are done by getting somewhere. Whoever has done one has been there. */
const THERE = /^(visit|land):(.+)$/
export function beenTo(s: Story): Set<string> {
  const all = new Set(s.been)
  for (const q of QUESTS) {
    const behind = past(s, q.id)
    q.steps.forEach((t, i) => {
      const [, how, to] = THERE.exec(t.on[0]) ?? []
      const mark = how === 'visit' ? `seen:${to}` : `land:${to}`
      if (to && MARKS.includes(mark) && (behind || (s.at[q.id]?.[i] ?? 0) >= (t.many ?? 1))) all.add(mark)
    })
  }
  return all
}
const like = (what: string, id: string) => (what.endsWith('*') ? id.startsWith(what.slice(0, -1)) : id === what)
function fact(s: Story, been: Set<string>, what: string): number {
  if (what.includes('|')) return what.split('|').some((w) => fact(s, been, w) > 0) ? 1 : 0
  const cut = what.indexOf(':')
  const [kind, id] = cut < 0 ? [what, ''] : [what.slice(0, cut), what.slice(cut + 1)]
  const lore = (least: number) => Object.keys(s.lore).filter((k) => like(id, k) && s.lore[k] >= least).length
  switch (kind) {
    case 'quest': return past(s, id) ? 1 : 0
    case 'quests': return QUESTS.filter((q) => !q.soon && past(s, q.id)).length
    case 'been': return [...been].filter((b) => like(id, b)).length
    case 'lore': return lore(1)
    case 'well': return lore(3)
    case 'tally': return s.tally[id] ?? 0
    case 'taps': return Object.values(s.taps).filter((t) => t && (id !== 'top' || t.level >= 3)).length
    case 'parts': return s.kit.filter((k) => !GIVEN.includes(k)).length
    case 'stamps': return s.stamps.length
    case 'errands': return s.errands
    case 'read': return s.read.length
    case 'ideas': return s.ideas.length
    case 'pets': return s.pets.length
    case 'rides': return s.rides.length
    case 'bought': return s.bought.length
    case 'decor': return s.decor.length
    case 'drawers': return s.drawers
    case 'mine': return s.mine.built
    case 'crops': return Object.keys(s.basket).length
    case 'cash': return s.cash
    case 'jetpack': return s.jetpack ? 1 : 0
    case 'steps': return tallyOf(s)[0]
    case 'share': { const [has, all] = tallyOf(s, ACHIEVEMENTS.filter((a) => a.id !== 'whole')); return Math.floor((has * 100) / all) }
  }
  throw new Error(`Nobody keeps ${what}`)
}
/** What one is handed, and does not make. */
export const GIVEN: string[] = ['cutter', 'portalgun', 'chalk', 'blaster', 'door', 'starter']
export const sumOf = (s: Story, been: Set<string>, of: string[]) => of.reduce((sum, f) => sum + fact(s, been, f), 0)
/** How far somebody is with each of them. */
export function progress(s: Story): Map<string, number> {
  const been = beenTo(s)
  return new Map(ACHIEVEMENTS.map((a) => [a.id, sumOf(s, been, a.of)]))
}
export type Reached = { of: Achievement; /** Which of its steps, from 0. */ step: number }
/** What has been reached, and is not written down yet. */
export function due(s: Story): Reached[] {
  const now = progress(s)
  return ACHIEVEMENTS.flatMap((of) => of.steps.flatMap((n, step) => (step >= (s.won[of.id]?.length ?? 0) && now.get(of.id)! >= n ? [{ of, step }] : [])))
}
/** Writes down what is new, with its time, and hands over what there is for it. What was reached once stays, whatever becomes of the rest. */
export function award(s: Story, now: number): Story | null {
  const all = due(s)
  if (!all.length) return null
  const next = { ...s, won: { ...s.won }, things: { ...s.things } }
  for (const { of, step } of all) {
    next.won[of.id] = [...(next.won[of.id] ?? []), now]
    const pays = of.pays?.[step]
    next.cash += pays?.cash ?? 0
    for (const t of pays?.things ?? []) next.things[t] = (next.things[t] ?? 0) + 1
  }
  return next
}
export const titles = (s: Story) => ACHIEVEMENTS.flatMap((a) => a.steps.flatMap((_, i) => (i < (s.won[a.id]?.length ?? 0) && a.pays?.[i]?.title ? [a.pays[i].title] : [])))
/** Whether the story is behind somebody, as far as it is written. From then on nothing on the list is hidden, and all that is left is all the rest. */
export const finished = (s: Story) => QUESTS.every((q) => q.soon || q.hush || past(s, q.id))
/** Whether somebody may hear of what only comes up with a quest. */
export const heard = (s: Story, until: string | undefined, open: { id: string }[]) => !until || finished(s) || past(s, until) || (until === 'layover' ? knows(s) : open.some((q) => q.id === until))
/** Whether somebody may know what it is. The rest is there as something they have yet to come across. */
export const told = (s: Story, a: Achievement, open: { id: string }[]) => !!s.won[a.id] || heard(s, a.until, open)
/** How many steps there are, and how many of them somebody has. */
export const tallyOf = (s: Pick<Story, 'won'>, of = ACHIEVEMENTS): [has: number, all: number] => [of.reduce((n, a) => n + Math.min(a.steps.length, s.won[a.id]?.length ?? 0), 0), of.reduce((n, a) => n + a.steps.length, 0)]
/** One more of something, for whatever only counts how often. */
export const more = (s: Story, what: string, by = 1): Story => ({ ...s, tally: { ...s.tally, [what]: (s.tally[what] ?? 0) + by } })
/** What the server has to know. */
export const achievements = () => ({ list: ACHIEVEMENTS, marks: MARKS, capital: CAPITAL.source, been: BEEN, given: GIVEN })
