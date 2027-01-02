/**
 * How it begins, and what there is to do after that: an ordinary day at home, a stranger who steps out of the air next to one's workbench, and a
 * lab at home that everything else grows out of. Rules only. What it looks like is in chores.ts, lab.ts and Story.tsx.
 */
import type { OnPack } from '../things/pack'
import type { Ship } from '../space/calling'
import type { Pet } from '../people/pets'
import { type Fluid, TANK } from '../things/fluids'
import { count, covers, fits, type Good, GOODS, lacking, type Load, plus } from '../things/goods'
import type { Grounds } from '../things/garden'
import type { Mother } from '../lab/mother'
import type { Tap, Thin } from './taps'
import { dice } from '../base/dice'
import { type Ride, RIDES } from '../things/vehicles'
import type { ENGINES } from '../space/warp'
import type { Bought, Homely } from '../things/boutiques'
import { ASIDE } from './aside'
import { chair, type Seat, tune } from './assembly'
import { ENCORE } from './encore'
import { lamp, neighbors } from './sameroom'
import { BEYOND, BELOW, BUILT, CLERK, CLOSER, FARTHER, GIANTS, LAUNCH, MOON, NOTEBOOK, OUTSIDE, PLANETS, WARD, WORLD } from './journey'
import type { Decor, Parcel, Trinket } from '../things/shop'
import type { ArticleId } from '../things/stock'

// ---------- the cutter, the portal gun, and what one screws onto them ----------
/** The first evening she lends one the cutter, which takes things apart. The gun, which opens doors, she builds for one in the lab, once somebody has brought something back. Hers she keeps. */
export type Part = 'cutter' | 'portalgun' | 'blaster' | 'blade' | 'ears' | 'reach' | 'door' | 'coil' | 'lens' | 'near' | 'mid' | OnPack | Rocket | Gadget | Gear
/** What can be made, at one's own bench or by Tilda. The rest one is given. The gun takes any fluid from the start: 'door' is no part of it, but that one knows how to mix true green, the first color that makes a door by itself. */
export type Made = Exclude<Part, 'cutter' | 'portalgun' | 'blaster' | 'door'>
/** What gets taped onto the engine of the ship, one after the other: see warp.ts for what each of them does. */
export type Rocket = (typeof ENGINES)[number]
/** Made at the bench too, and packed in the ship: what one builds with off the earth. */
export type Gear = 'starter' | 'camp' | 'crate'
export const GEAR: Gear[] = ['starter', 'camp', 'crate']
/** Made at the bench as well, but one holds them in the hand by themselves. */
export type Gadget = 'moonjar' | 'tuesday'
export const GADGETS: Record<Gadget, { /** Seconds it works, and until it can be used again. */ lasts: number; wait: number }> = { moonjar: { lasts: 20, wait: 45 }, tuesday: { lasts: 10, wait: 60 } }
export const PARTS: Record<Made, { name: string; say: string; cost: Load; /** What one has to have first. */ after?: Part; /** Tilda makes it, and only while a quest asks for it. */ hers?: true; /** The quest that has to have come up before anybody would think of it. */ quest?: string; /** Not to be had yet. */ soon?: true }> = {
  starter: { name: 'Ship’s starter', say: 'Tilda makes them, and nobody else can. There is a bit of last Thursday in it', cost: { rock: 30, fiber: 20, metal: 12 }, hers: true, quest: 'ship' },
  blade: { name: 'Diamond blade', say: 'Cuts more than twice as fast', cost: { metal: 10, crystal: 4 }, after: 'starter' },
  reach: { name: 'Long arm', say: 'Cuts from twice as far away', cost: { metal: 14, goo: 8 }, after: 'starter' },
  ears: { name: 'Bigger ears', say: 'The scanner (C) hears twice as far, and finds the large stones as well', cost: { fiber: 20, crystal: 6 }, after: 'starter' },
  coil: { name: 'Cold coil', say: 'Keeps purple fluid from boiling off: any star in the galaxy', cost: { metal: 30, crystal: 14, ice: 16 }, after: 'door' },
  burner: { name: 'Second burner', say: 'For the ship. A smaller trash can, inside of the first. It burns moon metal: everything around our own sun', cost: { metal: 28, crystal: 6 }, after: 'starter', quest: 'burner' },
  fold: { name: 'Ironing press', say: 'For the ship. It folds space, and leaves a crease. It runs on frostfire: every star in our galaxy', cost: { metal: 40, crystal: 16, ice: 14, ember: 14 }, after: 'burner', quest: 'fold' },
  throat: { name: 'Bottomless funnel', say: 'For the ship. Whatever you pour in comes out somewhere else, and so do you. It takes oddium: other galaxies', cost: { crystal: 30, ember: 24, oddium: 3 }, after: 'fold', quest: 'throat' },
  camp: { name: 'Folding base', say: 'A home out there, in a suitcase: domes, panels, tanks and lamps. K on any world', cost: { metal: 24, fiber: 30, crystal: 6 }, after: 'starter' },
  crate: { name: 'Heavy crate', say: 'For whoever stays: drills, greenhouses, dishes and rovers', cost: { metal: 50, crystal: 16, goo: 20 }, after: 'camp' },
  lens: { name: 'Oddium lens', say: 'Bends what should not bend. Green goes anywhere with it: other galaxies, and stranger places', cost: { crystal: 24, ember: 20, oddium: 3 }, after: 'coil' },
  flame: { name: 'Longer flame', say: 'For the jetpack. 300 feet over whatever is below you, instead of 80. Most roofs are lower than that', cost: { metal: 12, crystal: 4 }, after: 'starter', quest: 'tinker' },
  torch: { name: 'Very long flame', say: 'For the jetpack. 1,000 feet. Birds will want a word with you', cost: { metal: 20, crystal: 10, ember: 8 }, after: 'flame', quest: 'tinker' },
  fins: { name: 'Fins off a bath toy', say: 'For the jetpack. 45 miles an hour, instead of 30', cost: { metal: 10, fiber: 16 }, after: 'starter', quest: 'tinker' },
  vanes: { name: 'Proper wings, folded', say: 'For the jetpack. 70 miles an hour. Keep your mouth shut', cost: { metal: 18, crystal: 8, ice: 10 }, after: 'fins', quest: 'tinker' },
  near: { name: 'Ember eye', say: 'Sees near infrared (Z in space). Dust gets thin, and the stars inside it come out', cost: { crystal: 8, ember: 6 }, after: 'starter' },
  mid: { name: 'Frost eye', say: 'Sees mid infrared (Z in space). Has to be colder than anything it looks at. Dust glows', cost: { crystal: 14, ice: 20, metal: 10 }, after: 'near' },
  moonjar: { name: 'Jar of moon', say: 'Open it, and everything about you weighs a sixth for a while. Mind the ceiling', cost: { rock: 24, metal: 8 }, after: 'starter' },
  tuesday: { name: 'Tuesday button', say: 'Everybody else on the street stops for ten seconds, as if it were a Tuesday', cost: { metal: 8, goo: 6, crystal: 3 }, after: 'starter' },
}
// ---------- the lab ----------
/** The lab is there with all that belongs in it, see docs/lab.md. The only thing one can have more of is room: another row in the wall of drawers. */
export const DRAWERS = { cost: { rock: 24, fiber: 20 } as Load, most: 20 }

// ---------- quests ----------
export type Step = { say: string; /** What to do instead while the mail for it has not come yet, or while what it needs is in a parcel. */ wait?: string; /** Any of these counts. */ on: string[]; many?: number; /** What one notices once it is done. */ then?: string }
export type Quest = {
  id: string
  name: string
  chapter: string
  /** What it is about, for whoever looks it up. */
  say: string
  steps: Step[]
  after?: string[]
  /** Whoever has any of these behind them doesn't come across it any more, since somebody who is in it is gone. Once begun it stays. */
  until?: string[]
  /** Nobody needs it to go on: nothing waits for it, and it can be done at any time, also after the end. */
  spare?: true
  /** Not finished yet, and left out until it is. */
  soon?: true
  /** It can't be seen coming: nobody finds it anywhere before it has begun, and nothing waits for it. */
  hush?: true
  pays?: { cash?: number; goods?: Load; part?: Part; /** The jetpack, which is no part of anything. */ pack?: true; /** What doors run on. */ tank?: Partial<Record<Fluid, number>>; /** For home, in a box. */ things?: Trinket[] }
  /** What Tilda says as it begins, or somebody else. */
  hello?: string[]
  from?: string
}
/** What to do next, by whether there is mail in the box, and whether what it takes has been ordered. */
export const askOf = (s: Story, t: Step, post: boolean) => {
  const buys = t.on.find((o) => o.startsWith('bought:'))?.slice(7)
  return ((buys ? s.parcels.some((p) => p.what === buys) : !post) && t.wait) || t.say
}
export const TILDA = 'Tilda'
/** Where the first door leads: green, light on one's feet, and full of animals that like people. */
export const FIRST = { space: 'x25b', site: 'x25b 10 20' } as const
/** And where it leads after that: next to her ship, or what is left of it. */
export const WRECK = { space: 'moon', site: 'wreck' } as const
/** Behind the closet of every Bureau: everything ends up there that was ever lost. Whoever has found something there has its stamp on their hand, and the gun goes there as well. */
export const LOST = { space: 'lost', site: 'lostfound' } as const
/** The rest stop around the moon, and what hangs at its third gate. */
export const LAYOVER = { space: 'stopover', site: 'layover' } as const
export const WEEKEND = { space: 'adrift', site: 'weekend' } as const
/** What is under one's own lawn, and the only address that was on the ring down there. */
export const UNDER = { space: 'under', site: 'lab' } as const
export const FLAG = { space: 'moon', site: 'apollo11' } as const
/** What the ship is put together from, in the order it goes on: first what fell off it on the moon, and then what a house has lying around to make up for the rest. */
export const PIECES = [{ id: 'boiler', name: 'The boiler' }, { id: 'wing', name: 'A wing' }, { id: 'fin', name: 'The tail fin' }, { id: 'glass', name: 'The windscreen' }, { id: 'can', name: 'The trash can' }, { id: 'hose', name: 'The dryer hose' }, { id: 'board', name: 'The ironing board' }, { id: 'odds', name: 'Lamps, and a lot of tape' }] as const
/** How many of them lie on the moon. */
export const FALLEN = 4
export type Piece = (typeof PIECES)[number]['id']
export const QUESTS: Quest[] = [
  { id: 'up', chapter: 'An ordinary day', name: 'Out of bed', say: 'Nothing you have to do today, except all of it.', steps: [{ say: 'Find breakfast in the fridge', on: ['use:fridge', 'use:pantry', 'use:range', 'use:sink', 'use:faucet'], then: 'That counts as breakfast. There are mugs everywhere, though' }], pays: { cash: 5 } },
  { id: 'dishes', chapter: 'An ordinary day', name: 'The dishes', spare: true, say: 'They are everywhere. You live alone. Nobody knows how.', after: ['up'], steps: [{ say: 'Pick up dirty dishes', on: ['dish'], many: 3 }, { say: 'Start the dishwasher, or wash them in a sink', on: ['use:dishwasher', 'use:sink', 'use:faucet', 'use:vanity'], then: 'Clean. And now that the dishes are gone, you notice the smell' }], pays: { cash: 20 } },
  { id: 'plant', chapter: 'An ordinary day', name: 'It is dying again', spare: true, say: 'It is a fern. It has been one for three years, against all odds.', after: ['up'], steps: [{ say: 'Water the plant in the kitchen', on: ['plant'], then: 'It perks up at once. All of its leaves point the same way, and it is not at the window' }], pays: { cash: 10 } },
  { id: 'laundry', chapter: 'An ordinary day', name: 'The pile', say: 'It has been next to the bed since last week.', after: ['up'], steps: [{ say: 'Pick up the laundry', on: ['laundry'] }, { say: 'Put it in the washer, or do it by hand in a sink', on: ['use:washer', 'use:sink', 'use:faucet', 'use:vanity', 'use:tub'] }], pays: { cash: 20 } },
  { id: 'trash', chapter: 'An ordinary day', name: 'That smell', spare: true, say: 'It is coming from the kitchen, and it is not dinner.', after: ['dishes'], steps: [{ say: 'Take the bag out of the kitchen', on: ['trash'] }, { say: 'Put it in the bin outside', on: ['bin'], then: 'Much better. Somebody is coming up the street with a bag of his own' }], pays: { cash: 20 } },
  { id: 'mail', chapter: 'An ordinary day', name: 'The mail', spare: true, say: 'Gus has never missed a day. Not even the ones without mail.', after: ['trash'], steps: [{ say: 'Gus was here. Read what is in your mailbox', wait: 'Gus is coming up the street. Wait for him at your mailbox', on: ['mail'] }], pays: { cash: 10 } },
  // the house begins to act up
  { id: 'dryer', chapter: 'Unstable connection', name: 'The pile, part two', say: 'It is wet now. That is as far as most people get.', after: ['laundry'], steps: [{ say: 'Take the laundry out of the washer', on: ['wet'], then: 'One sock too many. It is warm, and it has three heels' }, { say: 'Put it in the dryer, or anywhere warm', on: ['use:dryer', 'use:fireplace', 'use:range', 'use:tub'] }], pays: { cash: 20 } },
  { id: 'wifi', chapter: 'Unstable connection', name: 'No bars', say: 'Nothing loads. You have checked twice, on two devices, like a scientist.', after: ['dryer'], steps: [{ say: 'Sit down at a computer', on: ['desk', 'use:monitor'], then: 'No internet. It is always the router' }, { say: 'Turn the router off, and on again', on: ['router'], many: 2, then: 'It is back. For a second the little screen said HELLO. Routers do not say hello' }], pays: { cash: 30 } },
  { id: 'hum', chapter: 'Unstable connection', name: 'Back online', say: 'The router is back. Nothing else in the house has noticed yet.', after: ['wifi'], steps: [{ say: 'Get something in the house back on the internet', on: ['online'], then: 'Every screen in the house says the same now. Nobody typed that' }, { say: 'Every screen in the house says LOOK OUTSIDE. So go outside, and look', on: ['listen'], then: 'A blue door, up in the air. It coughed, left all of that on your lawn, and popped. None of those leaves is from your street' }], pays: { cash: 40 } },
  { id: 'leaves', chapter: 'The leaf blower', name: 'Fresh air', say: 'Something opened in the air, and emptied itself onto your lawn. You still have to rake it.', after: ['hum'], steps: [{ say: 'Get the rake. It is where you keep your tools', on: ['rake'], then: 'One rake. Never put it down with the teeth up' }, { say: 'Rake up leaves in front of the house', on: ['leaves'], many: 5, then: 'Five down, about four hundred to go' }, { say: 'Hang the rake back up where you got it', on: ['rack'], then: 'Teeth to the wall. Next to it hangs something with an engine. You own a leaf blower' }], pays: { cash: 40 } },
  { id: 'blower', chapter: 'The leaf blower', name: 'A hair flat', say: 'You own a leaf blower. It has hung there since fall, and you have a lawn full of leaves.', after: ['leaves'], steps: [{ say: 'Start the leaf blower', on: ['look'], then: 'It runs, on the first pull. But it hums a hair flat. Nobody would notice' }, { say: 'It hums a hair flat. You could leave it. Or open it up, and turn the screw until the note is right', on: ['fix'], many: 3, then: 'There. That is the note. And outside, something else hums it as well' }, { say: 'What was that? Have a look outside', on: ['met'] }], pays: { part: 'cutter' } },
  { id: 'plug', chapter: 'The leaf blower', name: 'While you are at it', spare: true, say: 'The plug in your leaf blower is older than the house. It won’t see another fall.', after: ['blower'], steps: [{ say: 'Buy a spark plug. A shop has them, or order one on a computer', wait: 'Gus brings the spark plug. Open the parcel at your front door', on: ['bought:plug'], then: 'One spark plug. The box says FITS EVERYTHING, and underneath: mostly' }, { say: 'Put it into the leaf blower', on: ['plugged'], then: 'It fits, mostly. It still hums the right note, and a little louder' }], pays: { cash: 110 } },
  { id: 'bench', chapter: 'The leaf blower', name: 'It has to go somewhere', say: 'Tilda is giving away a lab. She says that there is no catch, and then she says it again.', after: ['blower'], hello: ['LOOK OUTSIDE, on all of your screens? That was me. I got in through your router. It hums back at me, and nobody else’s does. Sorry about the TV. And about the leaves. There was meant to be a note in there.', 'So. I have a lab. And I can’t keep it. The Office comes by my place every other Tuesday, and looks into everything but the teapot.', 'Nobody has ever looked at yours. Here. It’s yours now. All of it, and the kettle.', 'The round thing is the way in. It goes wherever you like: the shed, the lawn, a wall in the kitchen. What is behind it isn’t under your house. And if you change your mind, move it. It doesn’t mind.'], steps: [{ say: 'Put the hatch wherever you like, at home: press K', on: ['hatch:place'], then: 'Shut, it passes for a drain cover' }, { say: 'Open the hatch, and step in', on: [`land:${UNDER.site}`], then: 'The lights go on, row by row, as if somebody had been expected. It is larger than your house' }, { say: 'Have a look at the workbench, in the middle of the lab', on: ['bench:look'], then: 'It warms up, and finds your cutter at once. It has ideas, and none of them are for today' }], pays: { cash: 50 } },
  { id: 'bureau', chapter: 'Tourist information', name: 'Tourist information', say: 'Every gas station has a door behind the coolers that says STAFF ONLY. Nobody has ever asked what the staff does in there.', after: ['bench'], hello: ['Good bench. Now you should see how it’s done with permission. The Office has a counter for the public, so that nobody asks where the rest of it is.', 'It’s called the Visitors’ Bureau. There is one under every gas station. Door behind the coolers, STAFF ONLY, and down the stairs. I worked for them for years, and nobody ever told me whose visitors.', 'And take that sock along, the one with the three heels. I don’t know whose it is either. But they have a form for everything, so they have one for that.', 'Take the car, and be polite. And not a word about the gun. They have gates, and those are bolted to the floor. They don’t know that one can carry one.', 'If you ever see a black door: no. We don’t do black. It isn’t even a door, it is damp, and I still have the receipt. And wash that hand afterwards.'], steps: [{ say: 'Go to a gas station. Behind the coolers is a door that says STAFF ONLY, and below it the Visitors’ Bureau', on: ['stamp'], then: 'The clerk stamps your hand with their left one, while the right one waves. Sunglasses, indoors. You wait for them to blink' }, { say: 'Ask at the counter about the sock', on: ['bureau:ask'], then: 'The closet behind the counter isn’t locked any more. It hums' }], pays: { cash: 40, tank: { charge: 1 } } },
  { id: 'lost', chapter: 'Lost and Found', name: 'The other one', say: 'A sock with three heels came out of your dryer. Socks come in twos.', after: ['bureau'], steps: [{ say: 'Go through the closet, behind the counter', on: [`land:${LOST.site}`], then: 'A blue door, bolted to the floor, next to a mop. And behind it: shelves, up to where it gets dark' }, { say: 'Ask for the other sock at the counter', on: ['lost:ask'], then: 'They hold the form with one hand, the pen with another, and wave you on with a third. You count again. It is two. And the sock in your hand pulls at something' }, { say: 'Follow your sock. It pulls toward the other one', on: ['sock'], many: 3, then: 'They have let go of you, and hold on to each other' }, { say: 'Show the pair at the counter', on: ['lost:sign'], then: 'Two that belong together find each other, even through a wall. LOST AND FOUND, says the sign over the counter, and it lights up. It has been dark since the day it was hung up' }], pays: { cash: 120 } },
  { id: 'gun', chapter: 'Two of a kind', name: 'Two of a kind', say: 'You have both socks. Tilda knows it already, and she has been at your workbench since lunch.', after: ['lost'], steps: [{ say: 'Go home, and down to your lab. Tilda wants to see both of them', on: ['gun:take'], then: 'It is new, it is warm, and it hums the same note as hers. Two of a kind conduct' }], pays: { part: 'portalgun' } },
  { id: 'shot', chapter: 'Two of a kind', name: 'Not the kettle', say: 'It goes home, and to any gate that has stamped your hand. That is two places so far, and one of them has shelves.', after: ['gun'], steps: [{ say: 'Shoot a blue door onto a wall, walk in, and pick a place that has stamped your hand', on: ['blue'], then: 'No closet, no counter, and nobody to ask. It closes behind you by itself. You could get used to this' }], pays: { cash: 40 } },
  // what the lab can do, and what is under its tarpaulin. That is hungry in three ways. It begins with what other people have noticed, and one has to put that together oneself
  { id: 'yard', chapter: 'Thin spots', name: 'Somebody else’s backyard', say: 'Tilda stands next to a door that wasn’t there this morning, and it is open. It would be rude not to look.', after: ['shot'], hello: ['Good shot. You have a lab and a cutter, and nothing in any of the drawers. That makes the arm nervous.', 'I have a door open outside your house. At the other end stands one of the Office’s gates. A test range. Nevada, they told me. Stones, plants, nobody at home. They never stamp anybody there, so your gun won’t find it.', 'Point the cutter, and hold the trigger. Twelve stones, eight plants, then come back the way you came. And don’t pet anything.'], steps: [{ say: 'Go through the door outside. Tilda is beside it', on: [`land:${FIRST.site}`], then: 'There are two moons up there. Nevada has one. You have looked it up' }, { say: 'Cut rock: aim at stones, and hold the mouse button', on: ['cut:rock'], many: 12 }, { say: 'Cut fiber from plants', on: ['cut:fiber'], many: 8 }, { say: 'Go home. The door is still open behind you', on: ['home'], then: 'Tilda counts your fingers, twice, and looks up and down the street. Nobody has seen anything' }, { say: 'Put away what you have brought, in the wall of drawers in your lab', on: ['store'], then: 'An arm comes along on its rail, takes all of it, and counts it twice. Clerks buy such things, by the way, and they never ask' }], pays: { cash: 100 } },
  { id: 'pages', chapter: 'Thin spots', name: 'Everybody is onto something', say: 'Gus, the clerk, the keeper, Tilda: each of them has noticed something, and each has an explanation for it that is a little too easy.', after: ['yard'], hello: ['The tarpaulin, in the back of your lab? That stays on, please. I’m not hiding it from you. I’m hiding it from me.', 'The lab runs on what little it has. What is under there is large, and needs lines of its own: power, water, and one out. None of that can come from your meter. Somebody would ask.', 'The hat? Kitchen foil. I looked in at a window once, and somebody looked back. I bought the foil the same day. It also keeps the hum out.', 'You talk to people. Do you write any of it down? Get out your notebook, and look for two pages that belong together. I would do it, but I am already right about everything.'], steps: [{ say: 'Open your notebook: L', on: ['notebook'] }, { say: 'Something in your lab hums. Pin that page to the one that explains it', on: ['idea:hungry'], then: 'It is the gate that you came in by. That one needs nothing. The machine under the tarpaulin needs all of it, and the question is from where' }, { say: 'Something comes through, somewhere around here. Two people have noticed where', on: ['idea:spots'], then: 'Three of them, all on Gus’s route. They are on your map now' }, { say: 'How would one get it home, without a mile of hose? Two pages know', on: ['idea:line'], then: 'One end there, one end here, and nothing in between. The sock has known it all along' }], pays: { cash: 60 } },
  { id: 'loud', chapter: 'Thin spots', name: 'More internet', say: 'The machine under the tarpaulin needs three things: a line out, water, and power. This is the line out.', after: ['pages'], hello: ['Thin spots! I knew it. I mean, I knew something, and it could have been this.', 'Begin with the loud one, it is the closest. They hid it in a gray box, with bolts that have five sides. You have a cutter. It has never heard of bolts.', 'It needs a tap, and that takes a few things from a stone and a plant. Do not listen to what the strands say. It is mostly passwords.'], steps: [{ say: 'Find the loud spot near your home, and open it', on: ['thin:loud'] }, { say: 'Splice the strands, and put a tap on it', on: ['tap:loud'], then: 'In your lab, a third of the light around the large machine comes on. It sounds interested' }], pays: { cash: 60 } },
  { id: 'wet', chapter: 'Thin spots', name: 'Something to drink', say: 'The second line: water. Whatever is under that tarpaulin runs hot. It would like something cool, and a lot of it.', after: ['loud'], steps: [{ say: 'Find the wet spot, and open it', on: ['thin:wet'] }, { say: 'Hold the pressure, and put a tap on it', on: ['tap:wet'], then: 'Something swam into the line. It seems to like it in there' }], pays: { cash: 60 } },
  { id: 'hot', chapter: 'Thin spots', name: 'A longer cord', say: 'The third line: power. A cord comes out from under the tarpaulin, and there is no socket on earth that fits.', after: ['loud'], steps: [{ say: 'Find the hot spot, and open it', on: ['thin:hot'] }, { say: 'Throw the breakers, and put a tap on it', on: ['tap:hot'], then: 'Your lights flicker once, politely' }], pays: { cash: 60 } },
  { id: 'fed', chapter: 'Thin spots', name: 'Not yet, but almost', say: 'Three lines, and a large machine that has all it needs.', after: ['wet', 'hot'], hello: ['All three? Then it has power, it has a drink, and it has somebody to talk to. That is more than I have.', 'Go and see what it looks like. And take what the lines bring along, they leave a little for you every day. They have manners.', 'Oh, and the lab makes room when it likes somebody. I never found out where it gets it from.'], steps: [{ say: 'Step into your lab', on: [`land:${UNDER.site}`], then: 'The three pipes next to the large machine are lit now, all the way down. The tarpaulin still says NOT YET' }, { say: 'Take what the lines have brought, from the three pipes next to the large machine', on: ['drained'], then: 'Somewhere along the wall, something clears its throat. There is nothing there but wall' }], pays: { cash: 150 } },
  // around the world
  { id: 'capital', chapter: 'The good buildings', name: 'The capital', say: 'There are tiny signs on Tilda’s blue glass, and nobody will tell her what they say. You have a stamp on your hand, so you may ask. Every blue door leads to the capital first.', after: ['shot'], hello: ['Before you put that away, look at the grip. The blue glass. There are signs on it, very small.', 'All my years at the Office I asked what they say. “Not your department.” They told me that they built that gate themselves. So who wrote on it, in letters that nobody can read?', 'I can’t ask at a counter, my picture hangs behind every one. But you have a stamp on your hand, and whoever has a stamp may ask. Begin in the capital. If they send you on, go on. I have time.'], steps: [{ say: 'Take the blue door to your capital. The Office pays', on: ['capital'] }, { say: 'Ask at the counter there', on: ['capital:ask'], then: '“Signs like that? Not our department,” says the counter. “We are only the state. Ask head office. Washington, the red castle on the Mall. They are closed, so go in.” And the way back never costs anything. That is the law, they say. They do not say whose. On the wall is a photo of the opening, in 1951, and you know the clerk in it. Behind you somebody goes by with a wheel on a stick. TOCK, it goes. TOCK. When you turn around, the door is still swinging' }], pays: { cash: 60, tank: { charge: 1 } } },
  ...WORLD,
  // the moon, and the first time one goes there somebody else drives
  ...(BUILT.launch ? [LAUNCH] : []),
  { id: 'wreck', chapter: 'The ship', name: 'Finders, keepers', say: 'There is a ship on the moon, and it is nobody’s. At least nobody has asked for it.', after: [BUILT.launch ? 'launch' : 'pin'], hello: [...(BUILT.launch ? ['It hums! I can see your boots. So you have found the plug. I may have buried it a little. And nothing to call for, at the pin? Then somebody has put it away. Ask around up there, later. Other people have been on that moon.', 'And you have seen the ship. It has been lying there since before I came by, and nobody has been back for it. I would have heard.'] : ['I have turned my door around. It leads to the moon now. Do not hold your breath, or do, I forget which.', 'There is a ship up there. It isn’t ours, and nobody has been back for it.']), 'So take it. The Office doesn’t know, and I would like to keep it that way. If anybody asks, it is a bathtub.', 'Bring home whatever fell off, and tie my rope to the rest. I will pull.'], steps: [{ say: 'Go through Tilda’s door, outside your house. It leads to the moon now', on: ['land:wreck'] }, { say: 'Pick up what fell off the ship', on: ['wreck'], many: 4, then: 'That is all there is. One wing, no engine to speak of, and the rest looks like a bathtub' }, { say: 'Tie Tilda’s rope to the hull', on: ['rope'], then: 'Very far away, something large lands on a lawn' }, { say: BUILT.launch ? 'Go home, through the door that you plugged in' : 'Go home. The door is still open behind you', on: ['home'] }], pays: { cash: 60 } },
  // the moon keeps some of it, and the house makes up for that
  { id: 'scrap', chapter: 'The ship', name: 'Close enough', say: 'Half of the ship is still missing. The other half of your house is not.', after: ['wreck'], hello: ['There. It fits in your yard as if somebody had measured it. Somebody did.', 'One wing, no engine, no lamps. Whoever put it down up there was in a hurry.', 'I looked for a plate that says who made it. There is one. I couldn’t read it, and I had it the right way up.', 'So there are no spare parts. But you have two trash cans, a dryer and an ironing board, and I have fixed worse with less.', 'And bring something that runs on sun. Nobody down here sells what it used to burn, and the sun is still on.'], steps: [{ say: 'Find things around the house that could be a ship', on: ['junk'], many: 4, then: 'One of your two trash cans, a hose, an ironing board, and an old solar panel with every roll of tape you own. NASA started with less. Not much less' }], pays: { cash: 60 } },
  // nobody leaves the earth by themselves before this is done
  { id: 'ship', chapter: 'The ship', name: 'Some assembly required', say: 'You have a hull, a trash can, and no manual.', after: ['scrap'], hello: ['Beautiful. My mother would cry, and she never cried.', 'Putting it together you can do yourself. The starter you can’t. It takes parts that nobody sells, and I know where they fell off.', 'I will make you one. I need three hubcaps from your own street, rock and fiber, and metal from the moon.', 'Hubcaps, yes. It has to spin, and nobody will miss three.', 'My door goes to the moon, and to where you first cut stones. If it shows you the wrong one, give it a push: it turns. I am not a monster.'], steps: [{ say: 'Put the ship back together, in your yard', on: ['ship:part'], many: PIECES.length, then: 'The panel on the back begins to glow. From far away, in bad light, that is a ship' }, { say: 'Find hubcaps along your street', on: ['hubcap'], many: 3, then: 'Three hubcaps, from three cars that never met' }, { say: 'Bring Tilda rock and fiber, and metal from the moon. She waits at her door', on: ['made:starter'], then: 'It is small, it is warm, and it wants to be somewhere else' }, { say: 'Put the starter into the ship', on: ['ship:fix'], many: 3, then: 'It runs. WELCOME BACK, it says behind the seat, and then a name that isn’t yours. Whoever that is, they have been up there in street shoes. Below it hangs a jetpack, in exactly your size' }], pays: { cash: 100, tank: { charge: 3 }, pack: true } },
  { id: 'tinker', chapter: 'The ship', name: 'Sharper', say: 'Metal is in the stones on the moon and on Mars. Crystal is in the large ones, almost anywhere.', after: ['ship'], hello: ['That cutter still belongs to the Office, strictly speaking. I dropped it on the first day. Then I dropped it again, from higher up.', 'It cuts. That is all it does. It could do that better.', 'Take the ship, bring metal and crystal to your bench, and put a better blade on it. The moon is full of metal, and nobody is using it.'], steps: [{ say: 'Take the ship up, and off the earth. It runs on sunlight, so toward the sun it goes faster', on: ['launch'], then: 'It hums. A small gold fire comes out of the trash can, as from a stove, and nobody has asked you for money' }, { say: 'Make a part at the workbench in your lab, for the cutter or for the jetpack', on: ['made'] }], pays: { cash: 150 } },
  // sunlight is enough for Mars and for nothing behind it. This is what burns in the next engine
  { id: 'mine', chapter: 'The ship', name: 'Something that burns', say: 'Sunlight takes the ship as far as Mars, and not much past it. Somewhere on the moon is a mine for what goes farther.', after: ['tinker'], hello: ['Sunlight is lovely, and it is free. But fly past Mars once, and you will get overtaken by a pigeon.', 'For anything farther out the ship has to burn something. Moon metal is best, pressed into charges. The Office had a mine for that up there, not far from the ship, and I was the one to get it going. A drill, a cart, a press, and I gave up on the press.', 'Follow the old rails from the skid mark. Everything it needs lies around up there, inside of stones.'], steps: [{ say: 'Follow the rails from the skid mark on the moon', on: ['rails'], then: 'A pit, a tower, and a crate with nothing in it. It has your name on it. It has everybody’s name on it' }, { say: 'Repair the drill. Metal and rock are in the stones around it', on: ['mine:drill'], then: 'It turns. You feel it in your teeth, since there is no air to hear it in' }, { say: 'Take what is in the crate', on: ['mine:empty'], then: 'From now on it fills by itself, whether you are here or not' }, { say: 'Repair the cart', on: ['mine:cart'], then: 'It goes back and forth. It seems happier than most of us' }, { say: 'Repair the press. Crystal is in the large stones', on: ['mine:press'], then: 'You kicked it in the same place as Tilda. It only needed a second opinion' }, { say: 'Hook up the line home', on: ['mine:line'], then: 'In your lab, under the tarpaulin, something begins to gurgle. You will never count charges again. The ship could live on this, if it had something to burn it in' }], pays: { cash: 300 } },
  // a portal out of a gun is runny. One with a stone in it holds
  { id: 'stones', chapter: 'The ship', name: 'Two halves of a blue one', say: 'Tilda’s door to the moon keeps falling shut. She has propped it open with a brick, and the brick is not happy.', after: ['tinker'], hello: ['It has done it again. My door to the moon falls shut whenever I look away. I have propped it with a brick all week. A brick!', 'It is the gate up there. The Office put a stone into it the size of a pea, and now it is worn out. A gate needs a proper stone, a blue one. Mine is in the gun, all of it, and it is runny.', 'But your ship has scraped a quarter mile of moon open. If there are any up there, that is where they lie. Everybody who goes there looks up.', 'They break in two as soon as one looks at them. Whatever goes into one half comes out of the other, and that is all there is to a blue door. So keep the halves together. And do not lick them. I know how you are.'], steps: [{ say: 'Go along the skid mark on the moon, and look for something blue', on: ['stone:blue'], many: 3, then: 'Three of them, and they are warm. Two hum when they get close to each other, and fit, edge on edge: two halves of one. The third is whole. It has never been broken, and it hums at everything' }, { say: 'Put one half into the gate on the moon, at the top, between the claws', on: ['stone:there'], then: 'The old one falls out, and it really is a pea. The claws close. Far away on your lawn, something begins to hum the same note' }, { say: 'Put the other half into Tilda’s door, outside your house. She has bent something for it', on: ['door:stone'], then: 'A gate, out of a garden hose and good will. It clicks, the blue goes still, and it stays open until somebody shuts it. “It needs no brick,” says Tilda. “Look at it. It needs no brick!” The whole one you keep. “Don’t break it,” says Tilda. “A half knows one way. That one hasn’t made up its mind yet”' }], pays: { cash: 150 } },
  // half of a door is alive, and that half has to be grown. It takes a while, and there is a mine to look after meanwhile
  { id: 'garden', chapter: 'Something alive', name: 'Something with leaves', say: 'Everything in your lab is dead. Tilda says that this is the problem.', after: ['stones'], hello: ['It stays open, and it goes to the moon. And tomorrow it will go to the moon. They all do that. A stone has one other half, and wants nothing else.', 'I have always thought that a door ought to be curious. For that, something in it would have to be alive, and nobody sells that half. One has to grow it. I can’t. My cactus left me.', 'Begin small: something with leaves, out of the ground. Your lab has made a room for it, I saw the light. A bed in your garden will do as well. Do not talk to it yet. It is too early for that.'], steps: [{ say: 'Sow leaves in a raised bed, in the greenhouse of your lab or in the garden: lettuce, spinach, chard, kale, basil or parsley', on: ['grow:sown'], then: 'There. Now it only needs water, light, and to be left alone. You know the feeling' }, { say: 'Water them. Rain counts', on: ['grow:wet'], then: 'It takes a few minutes. The moon is right there, if you need something to do' }, { say: 'Pick them when they are ripe', on: ['grow:picked'], then: 'It smells like July. You keep a handful in the kitchen' }], pays: { cash: 60 } },
  { id: 'mother', chapter: 'Something alive', name: 'A jar that wants to be fed', say: 'Bakers keep a jar of sourdough, feed it every day, and call it the mother. This is that, but for doors.', after: ['garden'], hello: ['Leaves! From the ground! You have no idea how few people get this far.', 'Do you know how bakers keep a jar of sourdough, and feed it, and it lives longer than they do? They call it the mother. You need one of those. Not for bread.', 'Here is the jar. There is a shelf for it in your lab, with a lamp, as of this morning. Put in a handful of leaves. That is how a mother begins. No, not mine. Mine lives in Ohio.', 'And bring me a spoonful of whatever comes up. I have wondered for nine years what it does. Be nice to her. She may be useful one day, and she will remember.'], steps: [{ say: 'Set the jar down on its shelf, in your lab', on: ['mother:shelf'], then: 'The lamp over it turns around, and looks at the jar' }, { say: 'Put a handful of leaves into the jar', on: ['mother:green'], then: 'One bubble. She thinks about it. Then another one, and it is yellow' }, { say: 'Bring Tilda a spoonful of it. She waits at her door, outside your house', on: ['door:spoon'], then: 'She tries it on the brick. It goes yellow, slowly, like a lamp that has all evening. And it stays. It stays when she pulls, and when she kicks it. “It isn’t a door,” says Tilda, very pleased. “It is what one of them is missing.” The brick is still there. You take the rest home in a bottle' }], pays: { cash: 150 } },
  // the crew would like it back, though nobody has said so
  ...MOON,
  ...(BUILT.launch ? [{ id: 'valet', chapter: 'The ship', name: 'Stolen by nobody', say: 'There is a rover on the moon that isn’t yours. It stands next to where the ship was, and it was new.', until: ['weekend'], after: ['far'], hello: ['The Altitude Administration is missing a rover. They have a form for that. Under “stolen by” it says: nobody.', 'I am not saying anything. I am only saying that it stands on the moon next to my door, and that the key is in it.'], steps: [{ say: 'Drive the rover back to the crew’s site on the moon', on: ['valet'], then: 'They are happy to see it. Nobody asks. Somebody hands you a coffee' }], pays: { cash: 80 } }] : []),
  // the first place out there where somebody is home, and the first where somebody minds
  ...(BUILT.headset ? [tune(['mine', 'mother', 'fed', 'far'], BUILT.concern)] : []),
  { id: 'layover', chapter: 'The Layover', name: 'Room for one more', say: 'There is a rest stop around the moon. It is older than people are, and it hasn’t always been here.', after: ['mine', 'mother', 'fed', 'far'], hello: ['There is something in orbit around the moon, with the lights on. I saw it through the window, the first time I was up there, and who was sitting in it. Then I went home and bought the foil.', 'I never told anybody. They would have asked how many eyes.', 'I would like to be wrong about it. Would you go and look? Ask for the mechanic, there is always a mechanic. And if somebody asks what you are, say “tourist”.'], steps: [{ say: 'Take the ship to the Layover, around the moon, and dock', on: [`land:${LAYOVER.site}`], then: 'Nobody here is wearing sunglasses. Somebody with three eyes moves over, to make room for you. On their jacket is a name tag, and you know it: VISITORS’ BUREAU, STAFF' }, { say: 'Find the mechanic', on: ['mechanic'], then: 'Blue doors? Everybody has had those, for nine million years. Yours dug up an old one in 1951, says the mechanic, and somebody from out here has stood at your counter ever since, to see what you do with it. “You do war,” says the mechanic, not unkindly. “We had that once, over doors. Half of us wanted them all open, and half wanted them all shut. It took nine thousand years. Now only the government may have any.” And at gate 3 there is a cruise ship, and nobody ever got off' }, { say: 'Go through gate 3, to the ship that never checked out', on: [`land:${WEEKEND.site}`], then: 'The lights are on. Something hums, and it is not happy music' }, { say: 'Look in the purser’s desk', on: ['purser'], then: 'A blaster, and it is still warm. PROPERTY OF THE OFFICE. That has been crossed out, and under it, in pencil, it says TILDA. She must have dropped it on the moon, and somebody handed it in' }], pays: { cash: 80, part: 'blaster' } },
  { id: 'claim', chapter: 'The Layover', name: 'Call for it', say: 'You have a slip that nine people got wrong, and there is a counter for information. The sign says that somebody will be back in five minutes.', after: ['layover', 'pin'], from: CLERK, hello: ['So now you know. I have wanted to say it since 1951, and there is no form for it.', 'I am not here for the view. But it is a nice view, and I have grown used to the fries.', 'And you have the slip, all nine sheets of it. There is an information counter at the Layover for that. Somebody will be back in five minutes. They always will.', 'Whatever it is, sign for it. In triplicate, if they let you.'], steps: [{ say: 'Lay the nine tracings on the information counter, edge on edge', on: ['claim:slip'], then: 'Somebody small and neat looks at the torn edge, goes very still, and reaches under the counter. Out comes the other half of it. It fits. “We were about to put it with the umbrellas,” says Ferren. “The map? That is for parking. The little gray one is where you leave the ship. We were on Mars then, and moved here in 1976. Your robots kept looking in at the window”' }, { say: 'Ask what the number says. It is on your portal gun as well', on: ['claim:number'], then: 'So that is what the signs say. It is not a number. It is NOT PICKED UP. It is on the suitcase in Rome, and on the blue glass in your portal gun. Tilda broke that off an old gate, and the gate had been lying in the ground for as long as there have been people. Somebody left it there, and nobody ever came to get it' }, { say: 'Take what was held for you', on: ['claim:take'], then: 'One sock, with three heels, and much smaller than your two. ONE OF THREE: a family of three stopped here, and this was the smallest one’s. All of history has kept the paper for it, and somewhere a child is still walking around with one cold foot. On the other half of the slip it says: OWNER STILL OUT. The sock goes into your pocket. Somebody ought to ask around' }], pays: { cash: 160, goods: { oddium: 1 } } },
  { id: 'weekend', chapter: 'The Layover', name: 'The Long Weekend', say: 'The trip was over long ago. Nobody has told the cleaners.', after: ['layover'], hello: ['Three eyes. So I was right. All these years, and I was right. I thought I would enjoy it more.', 'Nine million years, they’ve had those doors. And I thought that we had built the first one. I got it to work, and I was so proud of it.', 'And you found my blaster! It gets hot, so take your time. Aim for the eye, they only have the one. Or prove that you are a guest. Then they bring you a towel.', 'I’m coming up. No, I want to see it. And listen: they have gates out there. They don’t have what is on your belt. Nobody does. Keep your jacket over it.'], steps: [{ say: 'Get past the cleaners: take them apart, or find something that says you are a guest', on: ['calm'], many: 3, then: 'The cleaners have stopped. It smells of lemon' }, { say: 'Ring the bell on the bridge, so that the trip is over', on: ['bell'], then: 'All over the ship, very small motors sigh. On the lamp over the chart hangs a bent spoon, with a tag: 412, LAST STOP. And a note: “Gone ashore to ask the way. Q.” The spoon goes into your other pocket' }, { say: 'Bring the logbook to the mechanic at the Layover', on: ['logbook'], then: 'The last page says: STILL NOT THERE. ALL WELL. STILL NOT THERE' }, { say: 'Tilda has come up for the evening, and there is a party. There aren’t enough chairs. Ask Ferren, next to the information', on: ['chairs:ask'], then: 'A key, with a tag on it in very small writing: KITCHEN. PLEASE WIPE YOUR FEET' }, { say: 'Take the four chairs from the kitchen. The door is at the end of the baggage belt', on: ['chairs:take'], many: 4, then: 'Four chairs, and one cup in the sink. It isn’t the kitchen of the Layover. Somebody lives here' }, { say: 'There is a fifth one behind the refrigerator. Get it out', on: ['chairs:fifth'], then: 'No. It has been back there for longer than the refrigerator. You leave it where it is' }, { say: 'Take the chairs to Tilda', on: ['chairs:put'], then: 'Tilda has the time of her life. She wears a paper crown over the foil, and somebody with a shell is teaching her a song that stops in the middle' }, { say: 'It is late. The guard at gate one would like a word with you. Tilda is there as well', on: ['guard'], then: '“Mine,” says Tilda, and steps in front of you. The guard writes that down. All the way home she talks about the soup' }], pays: { cash: 300, tank: { charge: 3 } } },
  // they came for whoever said that it was hers
  { id: 'gone', chapter: 'The lab', name: 'Nobody of that name', say: 'It was a long way home, and she talked about the soup. Now it is late, whatever the clock says.', after: ['weekend'], steps: [{ say: 'You have been up for a very long time. Lie down', on: ['gone:night'], then: 'In the morning the street is empty' }, { say: 'Go out to the front of your house. Something shiny hangs on the fence', on: ['gone:hat'], then: 'Her hat. She never took it off, not even for photos. On the street are the marks of heavy tires, and they begin and end right here' }, { say: 'Somebody from the government is standing on the sidewalk. Ask where she is', on: ['gone:ask'], then: '“Nobody of that name has ever lived here,” he says. For once that is true. You never found out which house was hers. She had seen to that' }, { say: 'He has gone. Look under the hat', on: ['gone:book'], then: 'Her notebook. On the cover it says NOT FOR THEM, and under that, smaller: for you. So that was what she straightened' }], pays: { cash: 60 } },
  // what is behind the tarpaulin waits until all that it is fed with has come home, and one has seen what is out there
  { id: 'hatch', chapter: 'The lab', name: 'Now', say: 'The tarpaulin has always said NOT YET. The first page of her notebook says something else.', after: ['mine', 'mother', 'fed', 'gone'], from: NOTEBOOK, hello: ['Page 1. “If you are reading this, I’m not at the fence. Don’t look for my house, you won’t find it. If they wore long coats, that is the Office, and I know how to talk to them. They mean well, and they write everything down. And don’t come after me with that gun. It isn’t good enough yet. Make it better.”', '“The tarpaulin. I have never dared to finish what is behind it. But you bring things back. So: NOW.”', '“Take a jacket. And pull at the left corner, there is a nail in the right one.”'], steps: [{ say: 'Step into your lab', on: [`land:${UNDER.site}`], then: 'NOT YET, says the tarpaulin. NOW, says the notebook. It is the same handwriting, and the notebook is newer' }, { say: 'Pull the tarpaulin off', on: ['tarp'], then: 'A copper machine as large as a car, six empty tubes as high as a house, and between them two thirds of a ring. She has stood in front of that for years, and has gone home again' }, { say: 'There is a note on the machine in the middle. Read it', on: ['still:note'], then: 'DO NOT DESCALE. It is your handwriting. You have never been back here' }, { say: 'Connect the three lines: plug in the line out, open the water, throw the switch for the power', on: ['still:valve'], many: 3, then: 'It shakes itself, like a dog. Then it runs, and it sounds as if it had only been waiting to be asked' }], pays: { cash: 250 } },
  { id: 'ring', chapter: 'The lab', name: 'It has a dial', say: 'Behind the machine stands two thirds of a ring. The rest of it is a shopping list.', after: ['hatch'], from: NOTEBOOK, hello: ['Page 4. “A gate is a ring, and a dial, and something that hums. It takes metal, and a lot of it. If you ever find one that isn’t finished: finish it.”', 'Page 5. “It needs something at the other end. The first people on the moon left a mirror there. A mirror is something one can aim at.”', 'In the margin: “They told me it was for the mail. I believed that for six years.”'], steps: [{ say: 'Close the left side of the ring in the lab', on: ['ring:left'], then: 'It fits. Whoever cut the other half measured twice' }, { say: 'Close the right side of the ring', on: ['ring:right'], then: 'It is round now, and it knows it' }, { say: 'Put the dial in', on: ['ring:face'], then: 'Seven signs on it. Six are scratched out. The last one is a circle with a flag in it. On the back is a table: FROM, TO, DAYS. The last column has been cut out, with a ruler. At the very top one can still read: SOLD TO' }, { say: 'It opens, and falls shut again. You know this one. At the top is a housing with two claws, and nothing in it', on: ['ring:stone'], then: 'The third stone, the whole one. It has been in your pocket since the moon. A half only ever opens on its other half. A whole one opens wherever somebody points it, and that is what the dial is for. The whole ring hums, all the way around, and blue has never been so large' }, { say: 'Dial the moon', on: ['ring:dial'], then: 'It opens, and it stays open. The ones at the Bureau shut behind you, since somebody counts the charges. Nobody counts here. This one is yours' }, { say: 'Step through', on: [`land:${FLAG.site}`], then: 'A very old flag, and boots that were left standing. You came without a rocket' }, { say: 'There are footprints next to the boots, and those aren’t from 1969. Have a look', on: ['look:prints'], then: 'One small shoe. One small bare foot, with three heels. They stood here, side by side, and looked at the flag. Then they went on. You follow them with your eyes, and they go up' }, { say: 'Back to the lab. The door is still open. It said it would be', on: [`land:${UNDER.site}`], then: 'There and back, in socks' }], pays: { cash: 300, goods: { oddium: 2 } } },
  { id: 'pour', chapter: 'The lab', name: 'One at a time', say: 'Melted glass does something long before it is a door. There is a range in your lab, and there are five things in it that have done nothing to deserve this.', after: ['ring'], from: NOTEBOOK, hello: ['“It isn’t good enough yet,” she wrote about your gun. So that is where one begins. Page 9. “Before it is a door it is a puddle. A puddle does things as well. Pour a little, and stand well back. I lost a good chair that way.”', '“Blue is very neat. I have never had another one to compare it with.”', 'You have. There are six tubes next to the ring now, two of them full, a tap for each, and nobody who says no. And your gun spits out whatever it can’t make a door of. It turns out that one can aim it.'], steps: [{ say: 'At the taps next to the ring: turn on the blue, and fill your portal gun at the round glass. Then go to the range, and shoot it at the five on the stage', on: ['mix:blue'], then: 'They have lined up by height. The teapot is at the end of it, and takes it personally. Blue can’t help it' }, { say: 'Back to the taps: now yellow, and nothing else. Fill your gun, and shoot it at them, or see what the ring does with it', on: ['mix:yellow'], then: 'Nothing moves. That is what it does. The boot has been meaning to leave, and can’t, and it glows about it' }, { say: 'And both taps at once', on: ['mix:nearly', 'mix:true-green'], then: 'It turned green, for a moment. Everything got up, took three steps, and forgot what it wanted. Something was missing in there. You write that down, and underline it. Then you leave the gun loaded: nobody has said that this has to stay in the range. The key of the gun turns it back to doors' }], pays: { cash: 80 } },
  // planet by planet, as the ship gets faster
  ...PLANETS,
  // one's own first color, right after the oven: early, on purpose, and nobody sees it coming
  ...BELOW,
  // sunlight ends behind Mars, and everything from here on lies past that, or too close to the sun for a panel that is held by tape
  { id: 'burner', chapter: 'A smaller trash can', name: 'Two burners', say: 'Whoever has gone past Mars went outward, and your ship can’t follow. It lives on sunlight, and out there isn’t any to speak of.', after: ['mine', 'oven'], from: NOTEBOOK, hello: ['Page 12. “The sun is a fine engine, and it stops at Mars. I sat out there for a day once. I could see Jupiter, and it could see me.”', 'Page 13. “There is room in that trash can for a smaller trash can. Two burners, and moon metal in both. I never tried it, and that is why I still have eyebrows.”', 'Below it is a drawing. It is quite good, and there are tape marks on it.'], steps: [{ say: 'Fly past Mars, away from the sun, until the ship has had enough', on: ['leash'], then: 'The panel is as dark as a slate. The ship turned around by itself, and it was quite firm about it' }, { say: 'Make a second burner at the workbench in your lab. It burns moon metal', on: ['made:burner'], then: 'It says “household waste only” on the lid. The line from the mine fits, as if somebody had measured it' }, { say: 'First trip: fly to Jupiter', on: ['near:jupiter'], then: 'It could see you, and now you can see it. It burned blue all the way. Something fell off, and it does not seem to have been important' }], pays: { cash: 200, tank: { charge: 2 } } },
  ...CLOSER,
  ...GIANTS,
  // other suns
  { id: 'fold', chapter: 'Creases', name: 'Something to iron space with', say: 'The next star is four light years off. The trick is not to go there, but to have it come here.', after: ['burner', 'hello', 'downstairs'], from: NOTEBOOK, hello: ['Page 20. “You know how a map gets short when you fold it? No? Fold a map.”', 'Page 21. “What it needs is an ironing press, and something that is very cold and very hot at once. Ice from Pluto, embers from Mercury. They can’t stand each other. That is what pushes.”', 'And below, underlined twice: “Do not put your hand in.”'], steps: [{ say: 'Bring ice from Pluto and embers from Mercury to the workbench in your lab, and make an ironing press. Pour both in, and stand back', on: ['made:fold'], then: 'It hisses, and it doesn’t stop. That is frostfire: the ice wants out, and so do the embers. Your yard is a little shorter now' }, { say: 'First trip: fly to another star. Proxima is the closest', on: ['out:star'], then: 'One flame is orange and one is blue, and they went around each other the whole way. Behind you is a star that is nobody’s but yours, and it is quite small' }, { say: 'Somebody has a light on down there. Land on Proxima b, and knock', on: ['land:proximab'], then: 'Round steps go up to nothing, and next to them stands an inn. “You’ve walked!” somebody calls from the kitchen, and there is soup before you can say that you haven’t. “That over the roof is the bridge,” says Wick. “What is left of it. It went from world to world, in six colors, and one walked. The gap is where the blue was”' }], pays: { cash: 300 } },
  ...BEYOND,
  // a door that opens anywhere, as soon as one has been to another star
  { id: 'awake', chapter: 'Your own green', name: 'Something green', say: 'Blue only goes where somebody has put the other end. Blue and yellow are nearly something better. What is missing sits on a shelf, and burps.', after: ['ring', 'downstairs', 'sisters', 'blend'], from: NOTEBOOK, hello: ['“Blue only goes where somebody has put the other end. Wherever they would take me, nobody has.”', 'After that an empty page, with one line at the top: “What does one do with two colors? One stirs.”', '“I only ever had the one. If you have more, I am jealous.”', 'You have three, and what they make. The others all came out right. Only the green one gets up, and forgets what it wanted. Under that you have once written: something is missing.'], steps: [{ say: 'Go to the taps in your lab, to the round glass. Blue and yellow, once more, and slowly', on: ['mix:two'], then: 'Nearly green, again. The yellow out of the tube is asleep. On the shelf Mother burps, and she isn’t' }, { say: 'The glass is clean, and there is blue. What is there, in this lab, that is yellow and awake? Try it', on: ['mix:three'], then: 'That was missing: somebody. The machine coughs, and so does Mother. What stands in the glass is green, true green, and it is looking for a way out' }], pays: { part: 'door', cash: 100 } },
  { id: 'door', chapter: 'Your own green', name: 'Wherever you point it', say: 'Your portal gun takes whatever one pours in. So far only blue has made a door.', after: ['awake'], steps: [{ say: 'Fill it up at the workbench in your lab: green fluid', on: ['brew:green'], then: 'It is warm. You look for something to rinse the glass with, and there is the note again: DO NOT DESCALE. You leave the glass as it is' }, { say: 'Take a portal: M, pick a place, and walk through what your portal gun shoots', on: ['opened'], then: 'It holds, with nothing at the other end. There has never been one like it, and nobody knows but you. When you come home, somebody has been at your front door, and has wiped one small foot on the mat. Only the one. It didn’t wait' }], pays: { cash: 500 } },
  { id: 'between', chapter: 'Your own green', name: 'What lies between', say: 'All six tubes in your lab are full now, or nearly. Two colors that stand next to each other do both of theirs at once.', after: ['door'], from: NOTEBOOK, hello: ['The empty page isn’t empty any more. You have drawn a wheel on it, with six colors around it.', 'Opposites make mud. You have seen that, and so has your shirt. Neighbors get along. Nobody has ever looked at what is between them.', 'Nobody knows what it will take to get to where she is. So you had better know all of them.'], steps: [{ say: 'At the taps: green, with the yellow next to it. Let the ring have it, or shoot it at something', on: ['mix:lime'], then: 'It wanted to go, and it had to stay. So it danced. It wasn’t bad' }, { say: 'Green, with the blue on its other side', on: ['mix:teal'], then: 'A guided tour, once around the puddle. The gnome was in front, and explained things' }, { say: 'Red, with one that stands next to it. Orange or purple', on: ['mix:vermilion', 'mix:magenta'], then: 'You had to laugh. You wrote that down as well' }, { say: 'And one more that you have not had yet: orange and yellow, or purple and blue', on: ['mix:amber', 'mix:indigo'], then: 'The page is full. Tilda will want to see that. You put it at the front, where she looks first' }], pays: { cash: 200 } },
  { id: 'camp', chapter: 'A second front door', name: 'Somewhere to come back to', say: 'You have been a tourist for long enough. And when you find her, there should be somewhere to bring her.', after: ['sisters'], from: NOTEBOOK, hello: ['Page 24. “Whoever flies that far and goes home every evening is a pigeon.”', '“So: a home in a suitcase. I packed one, in case I ever had to leave in a hurry. It still smells of soup.” Below is a drawing of a dome, with a kettle in it.', 'The suitcase is still under the workbench, with only the kettle in it. So she never got to leave. You will have to make the rest.'], steps: [{ say: 'Make a folding base at the workbench in your lab', on: ['made:camp'], then: 'A tag is sewn into it: LEAVE THE LIGHT ON. It is your handwriting again. You would remember that' }, { say: 'Put up a dome on a world you like: K', on: ['built:dome'], then: 'It is yours. You can put up a flag now, if you must. Or a gnome' }], pays: { cash: 600 } },
  { id: 'house', soon: true, chapter: 'A second front door', name: 'A place out there', say: 'Any world will do. K puts up a house, no paperwork.', after: ['camp'], from: NOTEBOOK, hello: ['Page 25. “What is wrong with most houses is that they are only on one planet.”', '“Whatever one hasn’t cut oneself gets delivered. They charge for that.”'], steps: [{ say: 'Put up a house on another world', on: ['built:home'] }, { say: 'Put up other things around it', on: ['built'], many: 3 }], pays: { goods: { crystal: 6, oddium: 1 }, cash: 200 } },
  { id: 'gate', soon: true, chapter: 'A second front door', name: 'The short way', say: 'Large stones have a little oddium in them now and then. It hums.', after: ['house'], from: NOTEBOOK, hello: ['Page 26. “Two houses, and a long way between them. That is what one calls a commute.”', '“Give the lab a second gate. Then one just walks.”'], steps: [{ say: 'Open the second gate in your lab', on: ['gate:open'] }, { say: 'Walk through it', on: ['gated'] }], pays: { goods: { oddium: 1 }, cash: 200 } },
  ...FARTHER,
  // the ship goes everywhere from here on
  ...OUTSIDE,
  // once, and nobody is told before
  ...(BUILT.ward ? [WARD] : []),
  ...(BUILT.fallow ? [chair(['door', 'gone']), ...ENCORE, lamp(['river']), neighbors] : []),
  // and what nothing waits for, always last
  ...ASIDE,
]
export type Story = {
  /** Whether the opening was begun, or left out. */
  begun: boolean
  done: string[]
  /** How far along each quest is, by its steps. */
  at: Record<string, number[]>
  kit: Part[]
  /** What one carries about. */
  goods: Load
  /** Portals left in the gun, by what they are made with. */
  tank: Partial<Record<Fluid, number>>
  /** What lies in the bins at home. */
  stash: Load
  /** The letters that were read. */
  read: string[]
  /** How many rows the wall of drawers in the lab has, beyond those that it came with. */
  drawers: number
  /** The Visitors' Bureaus one has been to. */
  stamps: string[]
  /** How many errands are done, after all the rest. */
  errands: number
  cash: number
  /** What was bought, and stays: see money.ts. */
  rides: Ride[]
  jetpack: boolean
  /** When the hour began that is counted now, and what small jobs paid in it. */
  hour: { since: number; sum: number }
  /** What the clerks have seen a lot of lately: how many, and when that was. */
  worn: Partial<Record<Good, [number, number]>>
  /** Which orders of a day are done. */
  orders: { day: number; done: number[] }
  /** The games of bowling that were paid for on a day, by what they came to: see bowling.ts. */
  bowled: { day: number; done: number[] }
  /** What was found in the season that it was last: how much in all, and where on that day. See season/found.ts. */
  season: { of: string; all: number; day: number; spots: string[] }
  /** Where a Skulk was seen, on the last day that one was: see people/skulks.ts. */
  spied: { day: number; spots: string[] }
  /** How much of the moon mine is repaired, and when its crate was last emptied: see mine.ts. */
  mine: { built: number; at: number }
  /** How much of the ring in the lab is closed: see ring.ts. */
  ring: number
  /** What grows in the beds, and how many handfuls of each crop are in the kitchen: see garden.ts. */
  garden: Grounds
  basket: Record<string, number>
  /** Who lives in the jar in the lab: see mother.ts. */
  mother: Mother
  /** Where the way down is in each home of theirs, by its lot: see dig.ts. */
  hatch: Record<string, Placed>
  /** What one has worked out from the pages of the notebook: see notebook.ts. */
  ideas: string[]
  /** The lines to the thin spots around home: see taps.ts. */
  taps: Partial<Record<Thin, Tap>>
  /** From the Heap: what is on its way or at the door, what is still in its box, and what stands at home. See shop.ts. */
  parcels: Parcel[]
  /** The animals that live with them. */
  pets: Pet[]
  things: Partial<Record<Trinket | Homely, number>>
  /** From the shops on the earth: what they carry about, to be used later. See stock.ts. */
  bag: Partial<Record<ArticleId, number>>
  decor: Decor[]
  /** From the stores on Exo: what is theirs, and what of it is on now. See boutiques.ts. */
  bought: Bought[]
  on: Bought[]
  /** Where one's own ship stands or flies, and nothing for one that has never been anywhere: it stands at home. */
  ship: Ship | null
  /** What of theirs stands on the shelf Downstairs, for good, and nothing as long as nobody has asked for it: see leaving.ts. */
  left: string
  /** What is written on the chair on Fallow: EARTH, nothing, or nobody has been asked yet. See assembly.ts. */
  seat: Seat
  /** What one has found out about everybody else, once there is an everybody else: see lore/learnt.ts. */
  lore: Record<string, number>
  /** When they first opened a green door, in seconds, and 0 for whoever has not. */
  green: number
  /** Where somebody has been, apart from the Bureaus; how often they did what is only counted; and what came of it: when each step of an achievement was reached, in seconds. See achievements.ts. */
  been: string[]
  tally: Record<string, number>
  won: Record<string, number[]>
  /** What they call themselves, out of those they have earned. */
  title: string
}
export type Drawn = { x: number; y: number; z: number; turn: number }
/** The hatch: flat on a floor, or up on a wall. x and z are on the wall then, y is the floor in front of it, and it faces where turn says. */
export type Placed = Drawn & { up?: true }
/** What everybody begins with. */
export const START_CASH = 200
export const NEW: Story = { been: [], tally: {}, won: {}, title: '', green: 0, left: '', seat: '', lore: {}, begun: false, done: [], at: {}, kit: [], goods: {}, tank: {}, stash: {}, read: [], drawers: 0, stamps: [], errands: 0, ship: null, cash: START_CASH, rides: [], pets: [], jetpack: false, hour: { since: 0, sum: 0 }, worn: {}, orders: { day: 0, done: [] }, bowled: { day: 0, done: [] }, season: { of: '', all: 0, day: 0, spots: [] }, spied: { day: 0, spots: [] }, mine: { built: 0, at: 0 }, garden: {}, basket: {}, mother: { here: false, given: [], ate: '', at: 0 }, hatch: {}, ideas: [], taps: {}, ring: 0, parcels: [], things: {}, bag: {}, decor: [], bought: [], on: [] }
/** How many repairs it takes until the mine runs by itself. */
export const MINED = 4
/** How much fits into one's pockets. */
export const POCKETS = 120
/** How much fits into the storage at home: in every locker and in the wall of drawers of the lab, which are the same. */
export const [ROOM, BINS] = [400, 300]
export const roomAtHome = (s: Story) => ROOM + BINS * s.drawers
/** Everything one has at home, for whoever stands at the bench. */
export const owned = (s: Story) => plus(s.goods, s.stash)
/** Uses something up: first what is in the pockets, then what is in the bins. */
export function spend(s: Story, cost: Load): Story {
  const left = Object.fromEntries((Object.keys(cost) as Good[]).map((g) => [g, Math.max(0, (cost[g] ?? 0) - (s.goods[g] ?? 0))])) as Load
  return { ...s, goods: plus(s.goods, cost, -1), stash: plus(s.stash, left, -1) }
}
/** Puts something into the bins, or takes it out of them, as much of it as there is room for. */
export function move(s: Story, what: Load, to: 'stash' | 'goods'): Story {
  const from = to === 'stash' ? 'goods' : 'stash'
  const there = Object.fromEntries((Object.keys(what) as Good[]).map((g) => [g, Math.min(what[g] ?? 0, s[from][g] ?? 0)])) as Load
  const some = fits(there, (to === 'stash' ? roomAtHome(s) : POCKETS) - count(s[to]))
  return count(some) ? { ...s, [from]: plus(s[from], some, -1), [to]: plus(s[to], some) } : s
}
export const ERRANDS: [Good, number, string][] = [
  ['metal', 16, 'The ceiling of the Bureau is leaking. It is leaking unleaded'], ['goo', 14, 'Do not ask. It is for a cake'], ['ice', 14, 'A volcano owes me a favor, and I am about to call it in'],
  ['ember', 10, 'My tea went cold in 1974'], ['crystal', 8, 'I sat on my glasses'], ['fiber', 30, 'I am knitting a bridge'], ['rock', 50, 'I miss my pet. It was a rock'], ['oddium', 2, 'It is humming the wrong song. I need a second opinion'],
]
/** What the clerk wants next, once the story has nothing left to ask. */
export function errand(n: number): Quest {
  const roll = dice(n * 77 + 5)
  roll()
  const [good, many, why] = ERRANDS[Math.floor(roll() * ERRANDS.length)]
  const more = Math.round(many * (1 + Math.min(2, n * 0.08)))
  return { id: `errand${n}`, chapter: 'Errands for the clerk', name: `${more} ${GOODS[good].name.toLowerCase()}`, say: `${why}.`, steps: [{ say: `Bring ${more} ${GOODS[good].name.toLowerCase()} to the workbench in your lab`, on: ['errand'] }], pays: { cash: Math.round(more * GOODS[good].worth * 2.2) + 80 } }
}
export const errandNeeds = (n: number): Load => { const q = errand(n); const good = (Object.keys(GOODS) as Good[]).find((g) => q.name.endsWith(` ${GOODS[g].name.toLowerCase()}`))!; return { [good]: parseInt(q.name, 10) } }

/** Whether the rest of the world is still out of reach: until Tilda has lent somebody the cutter, there is only home. */
export const shut = (s: Pick<Story, 'kit'>) => !s.kit.includes('cutter')
/** Whether a quest is behind somebody. */
export const past = (s: Pick<Story, 'done'>, id: string) => s.done.includes(id)
/** Whether somebody may put the hatch down, and move it: from the moment Tilda gives them the lab. */
export const digs = (s: Story) => past(s, 'bench') || open(s).some((q) => q.id === 'bench')
/** Whether they are about to see the lab for the first time. Ask before the story hears of it. */
export const arrives = (s: Story) => wants(s, `land:${UNDER.site}`) && !!s.at.bench
/** What has to be done at home before the keys to anything on wheels turn up: they are in the pile. The rest of it can wait for as long as one likes. */
export const CHORES = ['laundry']
/** The chores between somebody and their car, by name. */
export const choresLeft = (s: Story) => CHORES.filter((id) => !past(s, id))
/** Whether they have seen who the Office belongs to, which is at the Layover. Until then nobody on earth looks like anything but a person, and everything odd has some other explanation. */
export const knows = (s: Story) => past(s, 'layover') || !!s.at.layover?.[0]
/** Whether one's own ship runs. Riding along with somebody is always possible. */
export const flies = (s: Story) => past(s, 'ship')
/** What there is to do now, in the order it is written down in, and an errand once there is nothing else. */
export function open(s: Story): Quest[] {
  if (!s.begun) return []
  // what can't be seen coming is only there once it has begun, and nothing waits for it
  const left = QUESTS.filter((q) => !q.soon && !past(s, q.id) && (!!s.at[q.id] || !(q.hush || q.until?.some((id) => past(s, id)))))
  return left.length ? left.filter((q) => q.hush || (q.after ?? []).every((id) => past(s, id))) : [errand(s.errands)]
}
/** The step a quest is at, and how much of it is done. */
export function stepOf(s: Story, q: Quest) {
  const at = s.at[q.id] ?? []
  const i = q.steps.findIndex((t, n) => (at[n] ?? 0) < (t.many ?? 1))
  return { i, step: q.steps[i] ?? null, now: at[i] ?? 0, many: q.steps[i]?.many ?? 1 }
}
/** What one has picked up around the house and still has to bring somewhere. It follows from how far the quests are, so it is never lost and never doubled. */
export type Thing = 'dish' | 'laundry' | 'wet' | 'trash' | 'piece' | 'junk' | 'hubcap'
export const THINGS: Record<Thing, { name: string; say: string; quest: string; /** Which step picks it up; the next one puts it away. */ step: number }> = {
  dish: { name: 'Dirty dishes', say: 'Bring them to the dishwasher, or any sink', quest: 'dishes', step: 0 },
  laundry: { name: 'Laundry', say: 'Bring it to the washer', quest: 'laundry', step: 0 },
  wet: { name: 'Wet laundry', say: 'Bring it to the dryer, quickly', quest: 'dryer', step: 0 },
  trash: { name: 'Bag of trash', say: 'Bring it to the bin outside. Do not sniff', quest: 'trash', step: 0 },
  piece: { name: 'Piece of a ship', say: 'Bring it to the ship in your yard. It is lighter than it looks, and larger', quest: 'wreck', step: 1 },
  junk: { name: 'Something for the ship', say: 'It was a household item this morning. Bring it to the ship in your yard', quest: 'scrap', step: 0 },
  hubcap: { name: 'Hubcap', say: 'Bring it to Tilda. Do not ask what for', quest: 'ship', step: 1 },
}
export function carried(s: Story) {
  const all = open(s)
  const many = (kind: Thing) => {
    const { quest, step } = THINGS[kind]
    const q = all.find((o) => o.id === quest)
    // whatever fell off the ship is carried on into the next quest, until it is back on it
    const ship = all.some((o) => o.id === 'ship')
    if (kind === 'piece' && !q) return past(s, 'wreck') && (ship || all.some((o) => o.id === 'scrap')) ? Math.max(0, FALLEN - (built(s) ?? 0)) : 0
    if (kind === 'junk' && !q) return ship ? Math.min(PIECES.length - FALLEN, PIECES.length - (built(s) ?? 0)) : 0
    return !q || (kind === 'hubcap' && stepOf(s, q).i > step + 1) ? 0 : (s.at[quest]?.[step] ?? 0)
  }
  return (Object.keys(THINGS) as Thing[]).map((kind) => ({ kind, many: many(kind) })).filter((t) => t.many > 0)
}

// ---------- the ship ----------
/** How many of its pieces are on one's own ship, or null for as long as it is not even there. */
export function built(s: Story): number | null {
  if (past(s, 'ship')) return PIECES.length
  const [wreck, ship] = [s.at.wreck ?? [], s.at.ship ?? []]
  return past(s, 'wreck') || (wreck[2] ?? 0) > 0 ? Math.min(PIECES.length, ship[0] ?? 0) : null
}
/** How many pieces still lie around on the moon, and whether the hull does. */
export const left = (s: Story) => ({ pieces: past(s, 'wreck') ? 0 : FALLEN - (s.at.wreck?.[1] ?? 0), hull: built(s) === null })
/** Whether the door on the moon runs, so that Tilda's leads there and back. */
export const plugged = (s: Story) => past(s, BUILT.launch ? 'launch' : 'pin')
/** Whether they have been up in somebody else's rocket, and seen all of it. */
export const rode = (s: Story) => past(s, 'launch') || !!s.at.launch?.[LAUNCH.steps.findIndex((t) => t.on.includes('ride:window'))]
/** Whether the gate in one's own lab runs. From then on it is the only portal at home: her door is shut for good, and her hat is off the fence. */
export const gated = (s: Story) => past(s, 'ring')
/** Where Tilda's door leads now: to whatever one still needs, so that nobody is ever stuck without it, and else to the moon, once it can. Null when it is shut. */
export const doorTo = (s: Story): typeof FIRST | typeof WRECK | null => doorNeeds(s) ?? (plugged(s) && !gated(s) ? WRECK : null)
/** What behind it one can't do without right now. */
export function doorNeeds(s: Story): typeof FIRST | typeof WRECK | null {
  const q = open(s).find((o) => ['yard', 'wreck', 'scrap', 'ship'].includes(o.id))
  // around the world one needs no ship, but a tap takes a few things that the world doesn't have
  if (!q && past(s, 'yard') && !flies(s)) return FIRST
  if (!q) return null
  if (q.id === 'wreck' || q.id === 'scrap') return WRECK
  if (q.id !== 'ship') return FIRST
  if (s.kit.includes('starter')) return null
  const miss = lacking(owned(s), PARTS.starter.cost)
  return miss.rock || miss.fiber ? FIRST : WRECK
}

/** Puts a quest behind somebody, with all that it pays. */
function close(s: Story, q: Quest): Story {
  const { [q.id]: _, ...at } = s.at
  const story: Story = { ...s, at }
  if (q.id.startsWith('errand')) story.errands++
  else story.done = [...story.done, q.id]
  story.cash += q.pays?.cash ?? 0
  if (q.pays?.goods) story.goods = plus(story.goods, q.pays.goods)
  for (const [f, n] of Object.entries(q.pays?.tank ?? {}) as [Fluid, number][]) story.tank = { ...story.tank, [f]: Math.min(TANK, (story.tank[f] ?? 0) + n) }
  for (const t of q.pays?.things ?? []) story.things = { ...story.things, [t]: (story.things[t] ?? 0) + 1 }
  if (q.pays?.pack) story.jetpack = true
  if (q.pays?.part && !story.kit.includes(q.pays.part)) story.kit = [...story.kit, q.pays.part]
  return story
}
/** Something happened. Returns how the story goes on, and what is finished by it. */
/** What begins without anybody having seen it coming: with its own first step, once it can. */
const sudden = (s: Story, what: string) => QUESTS.filter((q) => s.begun && q.hush && !q.soon && !s.at[q.id] && !past(s, q.id) && q.steps[0].on.includes(what) && (q.after ?? []).every((id) => past(s, id)))
export function tell(s: Story, what: string, many = 1): { story: Story; moved: boolean; finished: Quest[]; begun: Quest[]; /** What there is to say about it. */ said: string[] } {
  const before = open(s)
  let moved = false
  const at = { ...s.at }
  const finished: Quest[] = []
  const said: string[] = []
  for (const q of [...before, ...sudden(s, what)]) {
    const { i, step } = stepOf(s, q)
    if (!step?.on.includes(what)) continue
    const now = [...(at[q.id] ?? [])]
    now[i] = Math.min(step.many ?? 1, (now[i] ?? 0) + many)
    for (let n = 0; n < i; n++) now[n] ??= q.steps[n].many ?? 1
    at[q.id] = now
    moved = true
    if (step.then && now[i] >= (step.many ?? 1)) said.push(step.then)
    if (i === q.steps.length - 1 && now[i] >= (step.many ?? 1)) finished.push(q)
  }
  if (!moved) return { story: s, moved, finished, begun: [], said }
  const story = finished.reduce(close, { ...s, at })
  return { story, moved, finished, begun: open(story).filter((q) => !before.some((b) => b.id === q.id)), said }
}
/** Everything at once, for whoever builds the game or looks after a world: nothing of it is ever kept. */
export const GODLY: Story = { ...NEW, begun: true, cash: 1_000_000, jetpack: true, rides: (Object.keys(RIDES) as Ride[]).filter((r) => RIDES[r].price), ring: 4, been: ['mix:orange', 'mix:purple'], mine: { built: MINED, at: 0 }, mother: { here: true, given: ['green'], ate: 'l', at: 0 }, ideas: ['hungry', 'spots', 'line', 'nowhere', 'bends'], basket: { l: 9, h: 9, t: 9, x: 9 }, done: QUESTS.map((q) => q.id), kit: ['cutter', 'portalgun', 'blaster', 'door', ...(Object.keys(PARTS) as Made[]).filter((k) => !PARTS[k].soon)], tank: { charge: 24, green: 24, purple: 24 }, stash: { rock: 200, fiber: 200, metal: 200, goo: 100, ice: 100, ember: 100, crystal: 100, oddium: 20 } }
/** Whether anybody would think of making a part yet. */
export const thought = (s: Story, part: Made) => { const id = PARTS[part].quest; return !id || past(s, id) || open(s).some((q) => q.id === id) }
/** Makes a part, if there is enough for it. */
export function make(s: Story, part: Made): Story | null {
  const { cost, after, hers, soon } = PARTS[part]
  if (shut(s) || soon || !thought(s, part) || s.kit.includes(part) || (after && !s.kit.includes(after)) || !covers(owned(s), cost)) return null
  if (hers && !wants(s, `made:${part}`)) return null
  return spend({ ...s, kit: [...s.kit, part] }, cost)
}
/** How long somebody has had their green before it takes them somewhere by itself, in seconds. */
export const SETTLED = 86_400
/** Whether the next green door may be the wrong one: once, and never on the first day. What the moment has to be like is up to whoever sees it, see game/fall.ts. */
export function falls(s: Story, now: number): Quest | null {
  const q = QUESTS.find((o) => o.id === 'ward')
  return q && !q.soon && s.begun && !past(s, q.id) && !s.at[q.id] && (q.after ?? []).every((id) => past(s, id)) && s.green > 0 && now - s.green >= SETTLED && s.kit.includes('door') && (s.tank.green ?? 0) > 0 ? q : null
}
/** Whether something is what a quest is waiting for right now. */
export const wants = (s: Story, what: string) => open(s).some((q) => stepOf(s, q).step?.on.includes(what))
