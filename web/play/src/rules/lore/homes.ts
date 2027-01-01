/**
 * Where they come from: worlds that are always there, each with one place worth the trip. Every star out there is made up from its
 * number, and these are too, but what matters about them is written down here: see systems.ts. Their row of numbers comes after all
 * the others, so nobody's finds move. New stars go at the end, and new worlds at the end of their star.
 * Nothing here may import more than types, since systems.ts reads it.
 */
import type { SortId } from '../space/deep'
import type { V3 } from '../space/planets'
import type { Kind } from '../space/systems'

export type RegionId = 'lamplight' | 'tidewater' | 'removes' | 'overland' | 'counterside' | 'property' | 'annex'
export type Region = { id: RegionId; name: string; line: string; say: string }
export const REGIONS: Region[] = [
  { id: 'lamplight', name: 'Lamplight', line: 'The old line between Loam and Scoria', say: 'Forests, hills and one warm rock. They share a winter that they don’t talk about, and there is a lamp in every window.' },
  { id: 'tidewater', name: 'Tidewater', line: 'Damp, and proud of it', say: 'Seas, shores, flats and reading rooms where it drips. Nobody here has ever owned a dry sock, and most of them have sued somebody.' },
  { id: 'removes', name: 'Nine Removes', line: 'Nine peoples, one bedtime song', say: 'They all lived on Tilt, until it leaned. Then it was carried away, house by house, and put down here. The cups came along.' },
  { id: 'overland', name: 'Overland', line: 'Where one still walks', say: 'Plains, bridges and stations along the old paths. Bring shoes. Letters go with the wind.' },
  { id: 'counterside', name: 'Counterside', line: 'Next, please', say: 'Offices, markets, works and canteens. If something out there has a form, it was printed here.' },
  { id: 'property', name: 'Lost Property', line: 'As described on the form', say: 'Whole villages ran away at night, from an army, and turned up at the Lost and Found without papers. A clerk wrote down what they looked like. It has stood in their passports ever since.' },
  { id: 'annex', name: 'Annex', line: 'They were made, and got up', say: 'Things that were left behind in the war, with orders and nobody to give them new ones. After a hundred years they made up their own minds, and then they wanted somewhere to live.' },
]

/** at: in light years about the middle of the galaxy, as in galaxy.ts. We are at about 26,670 on the first axis. */
export type Star = { id: string; name: string; region: RegionId; at: V3; sort: SortId; say: string }
export type Home = {
  id: string; name: string; star: string; kind: Kind
  /** Goes around the world before it that isn't a moon. */ moon?: true
  /** Kilometers. */ radius: number; rings?: true; /** How much grows there, from 0 to 1. */ green: number
  /** The ground, and the sky over it. None is a black one. */ ground: string; sky: string | null
  /** What kind of a place it is, in a line. */ say: string
  /** What one sees who looks up. */ over: string
  /** The one place there that is worth the trip. None on a world that one can't stand on. */
  spot?: { name: string; say: string; lat: number; lon: number }
}

export const STARS: Star[] = [
  { id: 'candlemas', name: 'Candlemas', region: 'lamplight', at: [22_900, 130, 4100], sort: 'orange', say: 'Low, orange and always about to set' },
  { id: 'sulk', name: 'Sulk', region: 'lamplight', at: [21_300, 60, 6900], sort: 'yellow', say: 'Went dull once, for eleven years. It has been very bright since, as if to make up for it' },
  { id: 'verrin', name: 'Verrin', region: 'lamplight', at: [24_100, -80, 5600], sort: 'white', say: 'Good for the leaves' },
  { id: 'perrin', name: 'Perrin', region: 'tidewater', at: [30_100, -140, -5900], sort: 'white', say: 'Pulls at every sea it has, and there are several' },
  { id: 'drizzle', name: 'Drizzle', region: 'tidewater', at: [31_700, 90, -7600], sort: 'yellow', say: 'Behind something, most of the time' },
  { id: 'saltmarket', name: 'Saltmarket', region: 'tidewater', at: [29_200, -40, -8200], sort: 'orange', say: 'Has dried out one sea, and is working on the next' },
  { id: 'kettle', name: 'Kettle', region: 'removes', at: [18_800, 70, -9100], sort: 'orange', say: 'The first light they carried anything under' },
  { id: 'saucer', name: 'Saucer', region: 'removes', at: [17_600, 30, -10_300], sort: 'yellow', say: 'Goes with Kettle, and always has to be mentioned second' },
  { id: 'doorstop', name: 'Doorstop', region: 'removes', at: [18_100, 160, -11_200], sort: 'red', say: 'Small, heavy, and where somebody put it' },
  { id: 'slant', name: 'Slant', region: 'removes', at: [16_400, 110, -8800], sort: 'giant', say: 'It looks lower on one side. That is not the star' },
  { id: 'milepost', name: 'Milepost', region: 'overland', at: [8300, 150, 20_900], sort: 'yellow', say: 'One counts from here. Nobody remembers to where' },
  { id: 'tarry', name: 'Tarry', region: 'overland', at: [9700, 90, 22_600], sort: 'orange', say: 'Sets late, and then stands in the door a while' },
  { id: 'sexton', name: 'Sexton', region: 'overland', at: [7100, 180, 23_700], sort: 'dwarf', say: 'Quite small, very white, and in charge of the end of the road' },
  { id: 'ledger', name: 'Ledger', region: 'counterside', at: [12_900, -70, -3300], sort: 'white', say: 'Bright enough to read the small print by' },
  { id: 'gong', name: 'Gong', region: 'counterside', at: [11_800, -30, -4700], sort: 'giant', say: 'Large, brass colored, and it means lunch' },
  { id: 'squint', name: 'Squint', region: 'counterside', at: [13_700, -120, -4400], sort: 'blue', say: 'Don’t look into it. They did' },
  { id: 'brolly', name: 'Brolly', region: 'property', at: [-15_200, 210, 16_800], sort: 'red', say: 'Somebody left it on a train' },
  { id: 'mitten', name: 'Mitten', region: 'property', at: [-16_900, 140, 17_900], sort: 'orange', say: 'There was another one, once' },
  { id: 'monocle', name: 'Monocle', region: 'property', at: [-15_800, 260, 19_100], sort: 'white', say: 'One round light, looking at you' },
  { id: 'teaspoon', name: 'Teaspoon', region: 'property', at: [-17_600, 190, 16_100], sort: 'yellow', say: 'They went back in for it' },
  { id: 'afterthought', name: 'Afterthought', region: 'annex', at: [-8900, -110, -23_600], sort: 'yellow', say: 'Was put in when everything else was finished' },
  { id: 'mantel', name: 'Mantel', region: 'annex', at: [-9900, -60, -25_200], sort: 'orange', say: 'Warm on one side. People put pictures of themselves near it' },
  { id: 'gable', name: 'Gable', region: 'annex', at: [-7800, -150, -24_900], sort: 'white', say: 'What is left when the house is gone' },
  { id: 'postscript', name: 'Postscript', region: 'annex', at: [-10_600, -90, -22_800], sort: 'yellow', say: 'P.S.: it is still shining' },
]

type More = Pick<Home, 'moon' | 'rings'>
const w = (id: string, name: string, star: string, kind: Kind, radius: number, green: number, [ground, sky]: [string, string | null], say: string, over: string, [title, about, lat, lon]: [string, string, number, number] | [], more: More = {}): Home =>
  ({ id, name, star, kind, radius, green, ground, sky, say, over, ...(title && { spot: { name: title, say: about!, lat: lat!, lon: lon! } }), ...more })

export const HOMES: Home[] = [
  // ---- Lamplight
  w('vesper', 'Vesper', 'candlemas', 'lush', 5200, 0.7, ['#6f7f8e', '#e8a06a'], 'It is evening here for forty years at a time', 'Orange below, violet above, and one star that has been about to come out since before you were born.', ['Lampwharf', 'Where the lamps come home to be cleaned. Nine of them are never lit', 12, 34]),
  w('tuffet', 'Tuffet', 'candlemas', 'lush', 4100, 0.95, ['#8dbf62', '#bfe0e8'], 'All of its hills are homemade', 'Small round clouds, over small round hills. It is hard to say who began.', ['Goodbeam', 'A hill with four hundred rooms, and a quarrel in every corridor', 31, -18]),
  w('scoria', 'Scoria', 'sulk', 'desert', 6100, 0.2, ['#c9764a', '#f4c987'], 'A warm rock with a cold night', 'White at noon, and red by five. At night there are so many stars that people take it personally.', ['Warm Terrace', 'Where all of Scoria gets warm. There is a stone for everybody, and one for you', 8, 52]),
  w('karst', 'Karst', 'sulk', 'barren', 1700, 0.05, ['#a79a8c', null], 'A moon with more inside than outside', 'Black, with Scoria in it, as large as a barn door and twice as warm.', ['Woodgate', 'The frame of a portal, taller than the hill it stands on. It has been shut for 300,000 years', -14, 9], { moon: true }),
  w('loam', 'Loam', 'verrin', 'lush', 6800, 1, ['#7d8a4a', '#c8d9b0'], 'One forest, and only one', 'Leaves, mostly. Where there is a gap, somebody has lain down in it to look at the clouds.', ['Clearing', 'Where eleven years of wood were cut. Nothing has been planted there, on purpose', 22, 70]),
  w('hollin', 'Hollin', 'verrin', 'lush', 5600, 0.9, ['#9fae6a', '#9fb4c4'], 'It has a side with rain, and a side with opinions about rain', 'Gray and moving. The sun comes by for a minute every hour, and everybody turns around for it.', ['Sitting Hill', 'Everybody who ever sat down here is still sitting. It is a very good view', 40, -61]),
  // ---- Tidewater
  w('brack', 'Brack', 'perrin', 'ocean', 6900, 0.5, ['#d9b48c', '#a8d4dc'], 'Below the tide, and above the law', 'Pale, wide and salty. Oriel hangs in it, and pulls the sea up over the courthouse twice a day.', ['Lowcourt', 'Court is in session while the tide is out. One learns to be brief', -9, 28]),
  w('oriel', 'Oriel', 'perrin', 'ocean', 2300, 0.6, ['#e0a8a0', '#d8a8d0'], 'A warm moon with a trench around the middle', 'Pink, and the sea has the same thought a moment later.', ['Huff Steps', 'The stairs they walked out of the sea on. The first one has a dent, from stamping', 4, -40], { moon: true }),
  w('sump', 'Sump', 'drizzle', 'lush', 5900, 0.95, ['#6f9460', '#b8c8a0'], 'A world that is mostly shore', 'Low clouds with something singing under them.', ['Jarhouse', 'Nine thousand jars on a shelf, and somebody in most of them', -26, 15]),
  w('brine', 'Brine', 'drizzle', 'ocean', 4700, 0.35, ['#7f98a0', '#a9b7c0'], 'Reading rooms, where it drips', 'The color of a wet page. It is about to say something, and then it rains.', ['Damp Stacks', 'Everybody who ever lived is in here twice, and both copies have run', 51, 6]),
  w('cochlea', 'Cochlea', 'drizzle', 'crystal', 3900, 0.35, ['#5aa39a', '#f0c4b4'], 'Down the winding road', 'It winds as well. The clouds go around one spot, as if somebody had pulled a plug.', ['Listening Stair', 'It goes around seven times. At the bottom one hears what was said at the top last week', -33, 77]),
  w('mere', 'Mere', 'saltmarket', 'ocean', 6300, 0.3, ['#e9e2d6', '#f3c9c4'], 'Ankle deep in every direction', 'There are two of them, and one is the ground. On a still day nobody can say where to stop.', ['Firstdance', 'The flat where every couple has danced once. The scratches in the salt are all of them', 2, 60]),
  w('nadir', 'Nadir', 'saltmarket', 'ocean', 7200, 0.4, ['#2f3d5a', '#16203c'], 'Eleven miles under anybody else', 'Dark, all the way up. Now and then a light goes by, and that is a neighbor.', ['Lampless Bay', 'The only shore they have. They come up once a year, to complain about the brightness', -48, -12]),
  // ---- Nine Removes
  w('lugsend', 'Lug’s End', 'kettle', 'lush', 6400, 0.8, ['#a8b868', '#f2dca0'], 'The furniture is somewhere else every spring', 'Kind, yellow and dusty, as over a road that somebody has just gone down with a wardrobe.', ['Last House', 'The last one to be carried out of Tilt. The table is still laid, and the teaspoon is under glass', 17, 21]),
  w('drape', 'Drape', 'kettle', 'desert', 5100, 0.35, ['#cbb8a8', '#dfe4ea'], 'Mild, and one size', 'White and loosely folded. When there is a wind it needs a moment to follow.', ['Long Line', 'Two miles of washing line, with everybody’s afternoon on it', -7, 44]),
  w('mull', 'Mull', 'kettle', 'lush', 4600, 0.6, ['#93a894', '#c4c4d4'], 'Quiet, with very wide doors', 'Gray, folded, and with a storm in it that has been thinking about breaking out since spring.', ['Afterward', 'A library of what one should have said. Open late', 38, -30]),
  w('dovecote', 'Dovecote', 'saucer', 'crystal', 5400, 0.4, ['#b88a94', '#f0d4c8'], 'There is only an upper half, they say', 'Rose and gold, and they had it moved twice to get it that way.', ['Nine Sharp', 'A dining hall with a view, and one bill in the letter box that nobody mentions', 29, 13]),
  w('gulletrow', 'Gullet Row', 'saucer', 'desert', 4300, 0.3, ['#d8b04a', '#c08cb0'], 'A street with rooms on both sides', 'Plum colored, and one hears somebody clear their throat behind it.', ['No Vacancy', 'A sign as tall as a house, and it has said so since it was put up', -19, 88]),
  w('heft', 'Heft', 'saucer', 'lush', 6000, 0.7, ['#8a9a5a', '#cdb0dc'], 'It leans, but only a little, and it is used to it', 'Lilac, with bells in it.', ['Big Quiet', 'The largest bell there is. It was rung once', 11, -55]),
  w('mandible', 'Port Mandible', 'doorstop', 'toxic', 7000, 0.3, ['#7c8a4c', '#d8c070'], 'Everything is either coming or going', 'Yellow, with cranes. The sun looks like something that was unloaded and not signed for.', ['Quay Eleven', 'Everything that was never picked up. One may look, and one may not take the cat', -3, 36]),
  w('tingle', 'Tingle', 'doorstop', 'desert', 3700, 0.15, ['#b89ad0', '#e8e0a0'], 'Dry, little, and with a lot of carpet', 'It crackles. One’s hair knows about the weather before anybody else does.', ['Quiet Room', 'Rubber all around, and nothing in it. People travel for years to sit there', 25, -72]),
  w('antipode', 'Antipode', 'doorstop', 'barren', 1500, 0.2, ['#c8c86a', '#8ab0d8'], 'The underside of a perfectly normal moon', 'It is under you. One gets used to that by the second day.', ['Rainwell', 'It rains upward here, on Tuesdays. They built a roof for it, and it is a floor', -80, 0], { moon: true }),
  w('tilt', 'Tilt', 'slant', 'lush', 8200, 0.75, ['#98a870', '#e8c8a8'], 'Large, plain and friendly. Nobody lives here any more', 'It is crooked. That is the ground’s fault.', ['Leaning Street', 'Nine kinds of front door and no houses behind them. The street lamps are on', 6, 19]),
  // ---- Overland
  w('orrery', 'Orrery', 'milepost', 'lush', 7900, 0.85, ['#c8b45c', '#a8d0ec'], 'Plains that take a year to cross, and are crossed every year', 'All of it. There is nothing in the way.', ['Front Stone', 'Where the line begins and where it ends. It passes here once a year, and there is cake', 14, 48]),
  w('lee', 'Lee', 'milepost', 'desert', 5700, 0.4, ['#e0b87c', '#7cc4dc'], 'It blows from the left', 'Very clean, very blue, and full of letters.', ['Dead Letter Dune', 'All the mail for the west. Somebody reads to it in the evenings', -11, -84]),
  w('withy', 'Withy', 'tarry', 'lush', 5000, 0.8, ['#7a9a6c', '#b0a0c4'], 'Old bridges, and mostly the underside of them', 'In strips, between one bridge and the next.', ['Underbridge', 'It is upside down, and so is the tea', 36, 27]),
  w('halt', 'Halt', 'tarry', 'desert', 4400, 0.25, ['#b0846c', '#dcd0c0'], 'A station with a town attached', 'Steam colored. It is announced every morning, and sometimes canceled.', ['Platform Four', 'The train from Nethering is late. They announce it every evening', -5, 63]),
  w('mortmain', 'Mortmain', 'sexton', 'barren', 3300, 0.3, ['#8e8a9c', '#d4d0e4'], 'First left after the end of the road', 'White and very still, with exactly one bird.', ['Everybody’s Garden', 'Nobody is buried here. It is for those who weren’t found', 44, 4]),
  w('ansel', 'Ansel', 'sexton', 'lush', 5300, 0.9, ['#a4b85a', '#dcecc0'], 'Reeds. Whatever moves first is lunch', 'Pale green. It is waiting for something, and does it very well.', ['After You', 'A gate that nobody has gone through first in six hundred years', -21, -35]),
  // ---- Counterside
  w('linger', 'Linger', 'ledger', 'crystal', 6600, 0.45, ['#8cb09c', '#d8e4d4'], 'A country that is one long corridor', 'There is a window at the end of the corridor. It is said to be nice out.', ['Corridor End', 'A window, a chair, and four hundred years of waiting list', 9, 17]),
  w('pinch', 'Pinch', 'ledger', 'desert', 3600, 0.15, ['#b8945c', '#e8b45c'], 'A market where the exit was swapped for a second entrance', 'Awnings, no two of which match. They used to hang somewhere else.', ['Second Entrance', 'Eleven hundred stalls, and a hat over the door that has belonged to everybody', -16, 31]),
  w('hexham', 'Hexham Six', 'gong', 'lava', 5800, 0.05, ['#8a5c48', '#e89c4c'], 'A works that never stops, and hums', 'Amber, with chimneys. It changes at six.', ['Shift Change', 'Twice a day forty thousand people say good morning to forty thousand others', 27, -9]),
  w('tuck', 'Tuck', 'gong', 'lush', 6200, 0.8, ['#a0b870', '#f4d8b0'], 'One long table, seating nine hundred', 'It smells of onions. The clouds have been compared to dumplings, and they liked that.', ['Seat Nine Hundred', 'The end of the table. There is a chair that nobody takes, and a clean bowl', -12, 56]),
  w('focus', 'Focus', 'squint', 'barren', 4900, 0.25, ['#a8b488', '#a4c8f0'], 'On the far side, but one can see it from here', 'Extremely clear. Nobody knows how far up it goes, and most have bumped into it.', ['Jumper Point', 'A tower to wave from. The mothers can see it from anywhere, and do', 58, 40]),
  w('bellow', 'Bellow', 'squint', 'gas', 48_000, 0, ['#d89ac0', '#e8b8d8'], 'An upper air without a floor', 'Up, down and to the sides. There is nothing else.', [], { rings: true }),
  w('tether', 'Tether', 'squint', 'ice', 2100, 0.2, ['#c8d0e8', '#e4a8cc'], 'What Bellow is tied to', 'All Bellow, from one side to the other, with small round people in front of it.', ['Letting Go', 'The post where strings are let go of. One brings a sandwich, and stays until they are out of sight', 18, 2], { moon: true }),
  // ---- Lost Property
  w('rookery', 'Rookery', 'brolly', 'crystal', 3800, 0.35, ['#8c8ca0', '#c8c4cc'], 'A nest, and over it another one', 'Four grays, all of them approved.', ['Upper Management', 'A nest on a nest on a nest. The memo goes up, and an egg comes down', 33, -22]),
  w('drip', 'Drip', 'brolly', 'toxic', 4500, 0.75, ['#8cb060', '#a8c8a4'], 'It started as a leak', 'Low, warm, and it lands in one’s collar.', ['Stopcock', 'It is the size of a church. It has been turned both ways', -8, 73]),
  w('lint', 'Lint', 'brolly', 'desert', 3100, 0.3, ['#b8a898', '#6c5c74'], 'Under everything, and rather snug', 'Boards, a long way up, with light between them. Now and then somebody large sits down.', ['Crumb Bank', 'What has been put by for a bad year. There has not been one bad enough', 20, 11]),
  w('sidelong', 'Sidelong', 'mitten', 'ocean', 5500, 0.45, ['#e4c498', '#90c8c0'], 'To the left of it', 'It is over there. No, further left.', ['Ten Till Four', 'A beach of shells, all of them shut. Come back later, and don’t knock', -29, -47]),
  w('tailback', 'Tailback', 'mitten', 'lush', 6700, 0.65, ['#a8a870', '#d8d0b8'], 'One road, and everybody is on it', 'It hasn’t moved for a while either.', ['Nearly There', 'A signpost with one arm. It has been carried along with the queue for eight hundred years', 7, 29]),
  w('ditto', 'Ditto', 'mitten', 'lush', 4200, 0.6, ['#c49ab0', '#a8c4a0'], 'A world with two of everything, and they don’t agree', 'Pink on one side and green on the other. There is a line, and it has been moved.', ['Halves', 'One house, two doors, and a wall that was built by both of them, twice', -37, 8]),
  w('matinee', 'Matinee', 'monocle', 'desert', 5000, 0.2, ['#8c5c6c', '#3c2c50'], 'Behind you, in the cinema', 'Dark, with one beam across it, and dust in the beam.', ['Row Twelve', 'A picture house without a roof. Everybody is behind somebody tall', 15, -66]),
  w('rung', 'Rung', 'monocle', 'barren', 4000, 0.3, ['#a0a87c', '#d0c8e8'], 'Everything is on the top shelf', 'Close. They have hung things on it.', ['Top Shelf', 'Shelves as high as a cliff. The good plates are up there, and so is lunch', -23, 50]),
  w('hoop', 'Hoop', 'monocle', 'ice', 5200, 0.25, ['#b4d8c0', '#88b8b0'], 'It goes around something', 'There are rings in it, and one feels watched through them.', ['Look Through', 'A hoop of stone, with a view of the other side of the same hoop', 1, 1], { rings: true }),
  w('basin', 'Basin', 'teaspoon', 'toxic', 6500, 0.5, ['#d8b878', '#f0c8a0'], 'The bottom of a very large bowl', 'Round, with a rim. Somebody has left a spoon in it.', ['Second Helping', 'A pot that has been on since it was handed back. It has never been the same soup', -2, 42]),
  w('tierce', 'Tierce', 'teaspoon', 'ice', 5900, 0.2, ['#c4dce8', '#b0b8dc'], 'It has an old border, and was decided two to one', 'Ice blue, by a majority.', ['Two to One', 'Three benches that face each other. The motion on the table is 1,502 years old', 47, -14]),
  w('ledge', 'Ledge', 'teaspoon', 'barren', 6100, 0.1, ['#9c948c', '#d4c4b4'], 'A quarry with a payroll', 'Dusty. It adds up.', ['Seven Stones', 'They moved 152 years ago. People still talk about where they were when it happened', -41, 25]),
  // ---- Annex
  w('hum', 'Hum', 'afterthought', 'crystal', 4800, 0.1, ['#9c9cb8', '#b4d4d8'], 'A corridor with a light that buzzes', 'Strip lights, in rows. One of them is going to be seen to.', ['Shaft Nought', 'The lift goes up as far as anybody has asked for. Nobody has asked for the top', 10, 10]),
  w('crate', 'Crate', 'afterthought', 'desert', 3500, 0.15, ['#c8a470', '#e8d8b8'], 'It came in several boxes', 'Cardboard. There is an arrow on it, and it points down.', ['This Way Up', 'A mountain of boxes. The instructions are in one of them', -17, -28]),
  w('outtray', 'Outtray', 'afterthought', 'ice', 4100, 0.1, ['#f0ece0', '#ccd4dc'], 'White, flat and slightly creased', 'Ruled, with a margin on the left. No clouds, as they are afraid of rain.', ['Overleaf', 'A sheet as large as a field, folded once. It says something on the back', 35, 65]),
  w('sill', 'Sill', 'mantel', 'lush', 4900, 1, ['#90c060', '#fce8b0'], 'It faces south, all of it', 'In four panes. Everybody is looking at the same one.', ['South Window', 'A frame a hundred feet high, with nothing in it but the morning', 28, -3]),
  w('divan', 'Divan', 'mantel', 'desert', 5300, 0.25, ['#b87878', '#e8ccb0'], 'Soft underfoot, and one sinks in', 'Upholstered, with buttons.', ['Seat Taken', 'A chair for somebody forty times your size. The cushion is still warm', -13, 39]),
  w('drawer', 'Drawer', 'mantel', 'barren', 2900, 0.1, ['#5c5468', '#2c2438'], 'Dark, and there is string in it', 'A long thin gap with light in it. Sometimes it gets wider, and a hand comes in.', ['Night Shift', 'Eight candles, as tall as towers. One of them is always missing', 52, -58]),
  w('porthole', 'Porthole', 'mantel', 'ocean', 4600, 0.6, ['#dcc8a0', '#80ccd8'], 'It is round, wet, and has a castle', 'Bent. There is glass up there, and sometimes a very large eye.', ['Friday Water', 'A plastic castle, four floors, one bedroom', -31, 20]),
  w('westerly', 'Westerly', 'gable', 'lush', 5700, 0.6, ['#88b088', '#94a8bc'], 'Whatever comes, comes from there', 'Busy. It is a waiting room, up there, and they go in one at a time.', ['String End', 'Nine thousand strings go up from here, and nobody holds them', 5, -91]),
  w('incline', 'Incline', 'gable', 'desert', 6300, 0.3, ['#c89860', '#a8dce0'], 'It has a top. Everything else is downhill', 'It goes past.', ['Brake Test', 'Eleven miles, straight down, with a bend at the end that nobody has seen slowly', 24, 80]),
  w('halloway', 'Halloway', 'gable', 'lush', 5000, 0.65, ['#7c9a70', '#d0b8a4'], 'A lawn, and a drive, and no house', 'As it was at half past four on the last good afternoon.', ['Front Door', 'It is polished daily. There has been no house behind it for three hundred years', 39, 12]),
  w('fallow', 'Fallow', 'postscript', 'lush', 6600, 1, ['#9cc060', '#a0d0f0'], 'A battlefield, until everybody sat down', 'High and blue, with larks in it, and one stovepipe with a cat next to it.', ['Sitting Line', 'Four hundred machines of war in a row, in flowers up to the knee', 13, 37]),
  w('whereabouts', 'Whereabouts', 'postscript', 'barren', 4400, 0.15, ['#b4b0a8', '#dcdcd4'], 'Nowhere in particular', 'There is one, apparently.', ['Hat Stand', 'One hat stand, on a plain. The hats change', 0, 0]),
]

/** Homes that were there before: places with another way in, or that no star shines on. */
export type Known = { id: string; name: string; region: RegionId; /** The place itself, in planets.ts. */ site: string; say: string; over: string; spot: { name: string; say: string } }
export const KNOWN: Known[] = [
  { id: 'downstairs', name: 'Downstairs', region: 'counterside', site: 'downstairs', say: 'It has a waiting room, and has never had a visitor', over: 'A ceiling, and it is somebody else’s floor.', spot: { name: 'Window Six', say: 'For visitors. It is dusted every day' } },
  { id: 'lostfound', name: 'Lost and Found', region: 'property', site: 'lostfound', say: 'Where lost things go', over: 'Shelves, up to where it gets dark.', spot: { name: 'Back Counter', say: 'One gets back what one can describe' } },
  { id: 'umbra', name: 'Umbra', region: 'annex', site: 'umbra', say: 'The shadow of a fortress, on a sun', over: 'Fire, on all sides, and a wall that keeps it out.', spot: { name: 'North Gate', say: 'It has been held for 300,000 years. Nobody has come' } },
  { id: 'oldmars', name: 'Old Mars', region: 'property', site: 'oldmars', say: 'The landing next door to us, from the days when people lived there', over: 'A small blue star, for an hour after sunset. There used to be a sea under it.', spot: { name: 'Old Inn', say: 'The lamp is lit, and the beds are made' } },
  { id: 'layover', name: 'Layover', region: 'property', site: 'layover', say: 'An inn on the old paths, the one with the best view', over: 'A gray moon and a blue planet. People have fought over the window seats.', spot: { name: 'Pim’s Kitchen', say: 'The ladle is on its hook. Nobody uses it' } },
]
/** Every home there is, by its id. */
export const homeOf = (id: string) => HOMES.find((h) => h.id === id) ?? KNOWN.find((h) => h.id === id)
export const regionOf = (id: string): RegionId => KNOWN.find((h) => h.id === id)?.region ?? STARS.find((s) => s.id === HOMES.find((h) => h.id === id)?.star)!.region

/** The number of the first of these stars: one past the last that there was. */
export const FIRST = 90_000
const LETTERS = 'bcdefgh'
/** The world of a home in the sky: `x90000b`, as with any other made up star. */
export function bodyIdOf(id: string): `x${string}` | null {
  const h = HOMES.find((o) => o.id === id)
  if (!h) return null
  const own = HOMES.filter((o) => o.star === h.star)
  const planet = own.slice(0, own.indexOf(h) + 1).filter((o) => !o.moon).length - 1
  return `x${FIRST + STARS.findIndex((s) => s.id === h.star)}${LETTERS[planet]}${h.moon ? '1' : ''}`
}
