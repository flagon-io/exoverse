/**
 * The way outward: the quests that lead from the town where one lives around the world, to the moon, from planet to planet, and on to other
 * suns. Rules and words only. Where each of them happens, and what one does there, is in stops.ts and passing.ts.
 */
import { concern, type Hall, TILDA_HEARS } from './assembly'
import { hunt } from './hunt'
import { OFFICE } from './office'
import type { Quest } from './story'
import { holders, MESS, type Place, PLACE_OF } from './trail'

/** Who speaks when it isn't Tilda. She is off, and onto something. */
export const CLERK = 'The clerk'
/** What she has left behind, from the morning on that she isn’t at the fence. */
export const NOTEBOOK = 'Tilda’s notebook'
/**
 * What is written here and waits for its place to be made. Turning one on puts it into the story: then `make content`, and both sides have it.
 * arena: the way into the Colosseum, up to a seat, over the sand and down below it. launch: the rocket that takes one to the moon the first time.
 * ward: the one green portal that doesn’t ask where to (ward.ts).
 * concern and fallow: the two assemblies, and headset: that nobody out there is understood before it is tuned (assembly.ts, tongues.ts).
 * The others are the places on the trail of the nine copies that are not made yet: their quests are in trail.ts.
 */
export const BUILT: { arena: boolean; launch: boolean; ward: boolean } & Record<Place | Hall, boolean> = { concern: true, fallow: true, headset: true, salisbury: false, eighty: true, bridge: false, alexandria: true, uruk: false, cave: true, arena: true, launch: true, ward: false }

const HOLDERS = holders(CLERK)
/** What is behind the door with LII over it, in the lab. It hangs on the side: whoever stays out of it misses nothing that the story needs. */
const BLACK: Quest[] = BUILT.eighty ? [{ ...HOLDERS.opening, after: ['row'] }, MESS] : []
/** One of the holders who have written (mail.ts). One may go and look, in any order or not at all: what each of them knows is in the letter as well. */
const visit = (after: string, q: Omit<Quest, 'after' | 'spare'>): Quest => ({ ...q, after: [after], spare: true })
/**
 * The other eight. The slip behind the letter of 1776 is copy nine, and everybody who has one is sure that it began with them. The tower in Paris
 * hears where they are. The one that nobody keeps is fetched first, from the bottom of a harbor, and two of them side by side show that somebody
 * has copied something wrong. Then the keepers write, each of them with the original, and whoever likes goes to see them. All eight were copied
 * from number one, each by itself, so each has another mistake in it: that is why all nine have to lie on top of each other, and why there is a
 * meeting in Antarctica. Those whose places are not made are left out here, and have only written.
 */
const TRAIL: Quest[] = [
  { id: 'tower', chapter: 'The tower that stayed', name: 'Temporary', after: ['hall'], from: CLERK,
    say: 'Whatever has those signs on it hums, and the Eiffel Tower hears everything. It was also only allowed to stay for twenty years, and somebody has come with a wrench.',
    hello: ['Stamped! Then you are here, officially, and you may go. Everywhere. We are all very excited about it. This is how I look when I am.', 'Nine of nine! So there are eight more. Nobody has ever asked where. Head office would like to know, and would like it to be somebody else who goes.', 'Whatever has those signs on it hums, as the blue glass does. Very low. And there is a tower in Paris that hears everything. That is the only reason why it is still there.', 'So please be quick. In our leaflet it says “temporary, remove by 1909”. Somebody has read the leaflet, and has gone there with a wrench.'],
    steps: [
      { say: 'Take the tour to Paris', on: ['visit:eiffel'], then: 'You have seen it a thousand times. You have never seen it' },
      { say: 'Tilda has a question. It isn’t about the tower', on: ['tower:lunch'], then: 'You hear her write it down' },
      { say: 'Pull the tags off its four feet: TO BE REMOVED', on: ['tower:tag'], many: 4, then: 'Four tags, all signed the same: L. F., and a small wheel, drawn with one line. The one with the wrench counts them, twice' },
      { say: 'Tell the one with the wrench why it was allowed to stay', on: ['tower:reason'], then: '“Useful,” they write down. “It is not only beautiful. It is useful.” It seems to be a relief. You may have the hoist. It hangs in the middle. It was for taking things out' },
      { say: 'The receiver is upstairs. Take the hoist to the second platform', on: ['tower:up'], then: 'Three hundred and seventy-seven feet, and all of it is holes. Paris lies down there as if somebody had combed it' },
      { say: 'Turn the old receiver until you hear what the tower hears', on: ['tower:tune'], then: 'One note, very low. You know it: it is the one that blue doors hum. And behind it, much softer, eight more. London. Tokyo. Rome. Peru, high up. Giza. A desert in Iraq. An island in Indonesia. And one from the bottom of a harbor. You write it all down' },
      { say: 'Your ear has clicked', on: ['tower:company'], then: 'She has asked, and she has waited for the answer. It is a small thing. You notice it all the same' },
      { say: 'Wait for her. There is a bench, on the side with the river', on: ['tower:wait'], then: 'She has two sandwiches with her, and no breath' },
      { say: 'Have lunch with Tilda, whatever time it is', on: ['tower:why'], then: 'It is a very good sandwich. Somewhere below, somebody is tightening a screw again' },
      { say: 'She has put her sandwich down. Listen to her', on: ['tower:told'], then: 'You stay until there is nothing left to eat, and then for a while longer. “That’s all of it,” says Tilda. “That’s why I left. You’re the first one I’ve told.” And then the whole tower begins to glitter. It does that on the hour. It isn’t the hour' },
    ], pays: { cash: 120 } },
  HOLDERS.borrowed,
  visit('borrowed', { id: 'seconds', chapter: 'Two stolen seconds', name: 'A pinch of pennies', from: 'The clerk in London',
    say: 'Copy eight is in England, and it is a law. They would show it to you, but Big Ben is two seconds slow, and somebody has the pennies.',
    steps: [
      { say: 'Take the tour to London', on: ['visit:bigben'], then: 'Ben is the bell. The clock has no name, and has never complained' },
      { say: 'Set the clock right: it loses two seconds a day, and each penny gives some back', on: ['clock:right'], then: 'Five pennies, two seconds. That is how they do it to this day. Nobody has found anything better. The mechanic gives you an envelope from the clerk: one photograph of number eight, and “a poor one, on purpose”' },
      { say: 'Ask the one with the empty tray where the pennies went', on: ['clock:ask'], then: 'They took them to an older clock, out in the fields. That one needs no pennies. It has the best light in England, though, and you have a very poor photograph' },
    ], pays: { cash: 80 } }),
  ...(BUILT.salisbury ? [visit('seconds', HOLDERS.charter)] : []),
  visit(BUILT.salisbury ? 'charter' : 'seconds', { id: 'henge', chapter: 'Two stolen seconds', name: 'The older clock',
    say: 'Out in the fields stands a clock with one tick a year. Somebody left five pennies in it, and it has the best reading light in England.',
    steps: [
      { say: 'Take the tour to Stonehenge', on: ['visit:henge'], then: 'Some of these stones came from Wales. That is 150 miles, on foot, with a stone' },
      { say: 'Stand in the middle, and look to where the sun comes up on the longest day', on: ['henge:face'], then: 'Right there, over the lone stone. It has been on time for 4,500 years' },
      { say: 'Pick up what lies where you are looking', on: ['henge:penny'], then: 'Five old pennies, warm from the sun. You hold the photograph up, and now one sees it: COPY EIGHT. Four lines, a crooked edge, a smudge. Under the second line somebody has written, in 1215, what they were sure that it says: THERE IS A CHARGE. They read that as a law, and built a country on it' },
    ], pays: { cash: 100 } }),
  visit('borrowed', { id: 'copy', chapter: 'The copy', name: 'See Paris', from: 'The clerk from Tokyo',
    say: 'Copy seven is in Tokyo, in a box in a box. In the leaflet, all it says about the tower there is “see Paris”. The clerk has not slept since.',
    steps: [
      { say: 'Take the tour to Tokyo', on: ['visit:tokyo'], then: 'It is orange and white so that no airplane can say it did not see it' },
      { say: 'Apologize to the clerk', on: ['copy:sorry'], then: '“Ten feet taller,” they say. “And lighter. A third of it was tanks once.” They have practiced this. Then they open a box, and the box in it. It was traced in the eighth century, hair by hair. “It is a copy,” they say. “It is the only one that knows”' },
      { say: 'The tower sings when the wind is right. Sing it back, so that it knows it was heard', on: ['copy:song'], then: 'Paris hums one note, and Tokyo the next. Under the third line of number seven it says, in red: ONE OF THREE. And next to the smudge: “This was already so. We have copied the hole as well.” “I have never told anybody,” says the clerk. “But I don’t think that it is a law. I think that it is a receipt”' },
    ], pays: { cash: 120 } }),
  visit('borrowed', { id: 'row', chapter: 'Gate fifty-two', name: 'Still in line', from: 'Somebody in line in Rome',
    say: 'Copy six is in Rome, and somebody is holding it. They have been standing in line at the Colosseum since the year 80, they say. It gets hot there, and people say things.',
    steps: [
      { say: 'Take the tour to Rome', on: ['visit:colosseum'], then: 'Fifty thousand people went in and out of here, and each of them had a number' },
      { say: 'Talk to whoever is still in line', on: ['row:ticket'], then: 'It is a piece of a pot. On the front it says gate LII, which is fifty-two. On the back are the signs, scratched in, and the crooked edge: COPY SIX, and under the last line BRING THIS WITH YOU. In Rome they thought that it was a ticket. Nobody has ever let them in with it' },
      { say: 'Find gate LII. The numbers are over the arches, on the tall side', on: ['row:gate'], then: 'There it is. The number has been over that arch for almost two thousand years, in case somebody comes late' },
      ...(BUILT.arena ? [
        { say: 'Go in through gate LII, and find the seat on the ticket: block VII, lowest row', on: ['row:seat'], then: 'Cold stone, with a number cut into it. It is a very good seat. One sees everything from here, and that is what is wrong with it' },
        { say: 'Go down to the arena. A part of its floor has been laid again. Stand on it, and look back at the gate you came in by', on: ['row:sand'], then: 'Fifty thousand seats, and all of them look at you. Nobody who stood here had bought a ticket' },
        { say: 'Under the floor there are eighty lifts, and one of them has a new rope. Take the stairs down, and find it', on: ['row:lift'], then: 'It runs without a sound. Somebody has oiled it this week' },
        { say: 'Something has been left next to it. Read the tag', on: ['row:case'], then: 'A suitcase, handed in and never picked up. The number on the tag is in no alphabet that you know. You do know it, though: it is on the blue glass in Tilda’s portal gun' },
      ] : []),
      { say: 'Go back, and tell them about the show', on: ['row:tell'], then: 'They have had a second ticket all along, for the seat next to theirs, with nothing on the back. They press it into your hand. It can’t be returned, they say. They have asked. Then they ask where one gets ice cream' },
    ], pays: { cash: 140 } }),
  ...(BUILT.bridge ? [visit('borrowed', HOLDERS.knots)] : []),
  visit('borrowed', { id: 'souvenir', chapter: 'The souvenir', name: 'It does not fit in the suitcase', from: 'The guard from Giza',
    say: 'Copy three belongs to somebody who is asleep in Giza, and a piece of it is missing. A visitor took a stone home once, has been ashamed of it for a very long time, and would like to put it back.',
    steps: [
      { say: 'Take the tour to Giza', on: ['visit:pyramids'], then: 'It is larger than that. Whatever you are thinking of, it is larger' },
      { say: 'Take the stone from the visitor. Look at its shape', on: ['stone:take'], then: 'Long and flat, with one corner gone. Underneath, where the crews painted their names, somebody has painted the signs as well: COPY THREE' },
      { say: 'Find the gap at the foot of the pyramid that it came out of', on: ['stone:fit'], then: 'It slides in as if it had only been out for lunch. For a moment nobody says anything, and that is right' },
      { say: 'Correct the leaflet: who built them?', on: ['stone:book'], then: 'It is signed at the bottom, L. F., with a small wheel. You cross that out as well. People. With ropes, bread, beer, and days off. Their own graves are right next to it, and that was an honor. The guard tells you what they have always read there, over the smudge: CALL FOR IT. They took it for a prayer, and were very careful with it' },
    ], pays: { cash: 140 } }),
  ...(BUILT.uruk ? [visit('borrowed', HOLDERS.receipt)] : []),
  HOLDERS.hands,
  { id: 'orange', chapter: 'One orange', name: 'Peel', after: ['hands'], from: CLERK,
    say: 'In the middle of each of the nine is a gray smudge, and no two of them are alike. Somebody in Sydney knows about round things that somebody has made flat.',
    hello: ['Eight people stood in front of one wall, at different times, and every one of them took it home with a mistake in it. I have read your report three times. I have laminated it.', 'So the smudge in the middle is no smudge. It is something that nobody could draw. I have asked the other counters whether anybody knows that kind of trouble. Sydney does.', 'They once had a roof that nobody could build. Then somebody saw that all the pieces were cut out of one ball. There is somebody down there who has been trying it with an orange since. Take your two tracings along.'],
    steps: [
      { say: 'Take the tour to Sydney', on: ['visit:opera'], then: 'Somebody drew that before anybody knew how to build it. They began anyway' },
      { say: 'Somebody has been trying it with an orange. Pick up the peel', on: ['peel'], many: 5, then: 'Five pieces, none like the other, and it smells wonderful' },
      { say: 'Put the pieces together, on the table by the water', on: ['peel:whole'], then: 'One orange. Flat it was a mess, and round it is an orange. You look at the smudge in the middle of number nine, and then at the one in number four. Somebody has drawn a ball there, and everybody has taken it for a stain. It is gray, with spots on it, and something is marked on it. Number nine has the left half of that, and number four doesn’t agree' },
    ], pays: { cash: 140 } },
  ...(BUILT.concern ? [concern(CLERK)] : []),
  { id: 'pin', chapter: 'The last pin', name: 'Hold at nine minutes', after: [BUILT.concern ? 'concern' : 'orange'], from: CLERK,
    say: 'There is one more pin on the leaflet, and it is not on the map. It is pinned to the table next to the map. That is about where the moon would be.',
    hello: ['The MOON? For fifty thousand years they have kept a picture of the moon. In a safe, in a box in a box, behind a law. And it was overhead the whole time. Nobody looked up.', 'There is a pin on our leaflet that is not on the map. It is next to the map. I always thought somebody had missed.', 'Ask in Florida. They know how one leaves the paper.'],
    steps: [
      { say: 'Take the tour to Florida, to the Space Shuttle', on: ['visit:shuttle'], then: 'It went up like a building, and came down like a brick with wings. A hundred and thirty-five times' },
      { say: 'Somebody has been holding the countdown since 2011. Finish it with them: press when the needle is at zero', on: ['pin:go'], many: 3, then: '“Go,” they say, very quietly. “Go, go, go.” They have waited a long time to say that' },
      { say: 'Look at the leaflet against the light', on: ['pin:map'], then: `${BUILT.concern ? 'The pin sits where the moon would be. So that is HERE' : 'The pin sits where the moon would be, and with the light behind it one can read the last line of all nine: PLEASE CALL FOR IT HERE'}. It is the same spot as on the parking ticket from the Bureau. ${BUILT.launch ? 'And across the water, somebody is putting fuel into a rocket' : 'And in your house, something has turned around'}` },
    ], pays: { cash: 300, tank: { charge: 2 } } },
].filter((q) => !(q.id in PLACE_OF) || BUILT[PLACE_OF[q.id]])
export const WORLD: Quest[] = [
  OFFICE,
  // the hunt for the letter: burglary, shadow, lenses, hall
  ...hunt(CLERK),
  ...TRAIL.flatMap((q) => [q, ...(q.id === 'row' ? BLACK : [])]),
]

/** The first way up is somebody else's, since Tilda has pulled the plug of the gate up there, and a door needs both ends. The crew lands at a site of its own, and the ship lies a rover ride away from it (moonbase.ts). It ends when that one runs: from then on Tilda's leads there and back. */
export const LAUNCH: Quest = { id: 'launch', chapter: 'Somebody else’s rocket', name: 'Standby', after: ['pin'],
  say: 'The Altitude Administration flies to the moon every few weeks. One of its seats is on nobody’s list.',
  hello: [...(BUILT.concern ? TILDA_HEARS : []), 'So something has been lying up there for fifty thousand years, and you have the paper for it. And I know the spot with the pin in it. There is a ship on it. Don’t ask me now, I will tell you on the way.', 'The Office has a gate right next to it. It is unplugged. A door needs both ends, so somebody has to go up there on foot, so to speak, and plug it back in.', 'How do I know that it is unplugged? I am good with plugs.', 'But the Altitude Administration has a rocket, and on every flight there is a crate for the Office. They think the flights are theirs. They have never asked what is in the crates.', 'There is a seat next to the crate. It is on nobody’s list. Here is my old badge, and keep your thumb on the photo.'],
  steps: [
    { say: 'Take the tour back to Florida, and look at the rocket from across the water', on: ['pad:see'], then: 'It is as high as a building, and it smokes a little, like somebody who is waiting for a bus' },
    { say: 'Get into the crew building: show the badge, carry something heavy, or ask for the restroom', on: ['pad:badge', 'pad:carry', 'pad:ask'], then: 'Nobody stops anybody who looks late' },
    { say: 'Find a suit that fits', on: ['pad:suit'], then: 'It fits in most places. The name on it is SPARE' },
    { say: 'Take the lift up the tower, and walk across the arm', on: ['pad:lift'], then: 'From up here one sees the ocean, two counties, and how far down it is' },
    { say: 'Strap yourself in. It is the seat next to the crate', on: ['pad:seat'], then: 'FOR THE OFFICE, says the crate. It hums, and you know the note' },
    { say: 'They ask everybody in turn. When it is yours, say GO', on: ['ride:go'], then: 'It shakes. Then it pushes. Then there is no word for it, and nobody who has been here has found one' },
    { say: 'Let go of what is empty, each time the light comes on', on: ['ride:stage'], many: 2, then: 'And it is quiet. A pencil has let go of its string' },
    { say: 'One switch in here is labeled in no alphabet. Have a look at it', on: ['ride:switch'], then: 'The crew call it the spare one. Nobody has ever touched it, they say. It is worn smooth' },
    { say: 'Look out of the window', on: ['ride:window'], then: 'All of it, in one window. Everybody that you have ever met is in that picture' },
    { say: 'Sit still until it has landed. The crew has a site of its own up there', on: ['land:base'], then: 'Two tents, a flag, and a coffee maker. Nobody here has ever heard of a ship' },
    { say: 'Borrow the rover, while the crew argues about where to put the flag', on: ['rover:take'] },
    { say: 'Find the ship. Tilda is on the radio, and she knows the way. More or less', on: ['land:wreck'], then: 'It is not a rocket, and it is not one of ours. Nobody has moved it in a very long time. This is where the pin is. There is nothing here to call for, only a very good parking spot' },
    { say: 'There is a door frame next to the ship. Have a look at it', on: ['door:look'] },
    { say: 'Follow the cable to the rock, and dig the plug out of the dust', on: ['door:out'], then: 'One plug. A tag hangs on it: OUT OF ORDER. T.' },
    { say: 'Push it in', on: ['door:in'], then: 'It hums. On the other side is your house, and somebody in it says “huh”' },
  ], pays: { cash: 150 } }

export const MOON: Quest[] = [
  { id: 'tape', chapter: 'Miles and miles', name: 'The fender', after: ['tinker'],
    say: 'There was nothing to call for at the pin, so somebody has put it away. Ask around who else has been up here. The last ones to leave were here in 1972. Their car had lost a fender, and they mended it with four maps, and tape.',
    steps: [
      { say: 'Fly to where Apollo 17 landed', on: ['land:apollo17'], then: 'The last people who were here left in December 1972. They said they would be back' },
      { say: 'Find four maps. The dust has blown them nowhere, there is no wind', on: ['tape:map'], many: 4, then: 'Four maps of the moon, on the moon. They are very accurate' },
      { say: 'Tape them to the car, where the fender was', on: ['tape:fix'], then: 'It held for the whole trip, back then. It will hold until somebody comes by again. And somebody has: around the car go the prints of street shoes. Nobody came to the moon in street shoes' },
    ], pays: { cash: 160, goods: { metal: 10 } } },
  { id: 'par', chapter: 'Miles and miles', name: 'Forty yards', after: ['tape'],
    say: 'The street shoes lead on, to a golf course. Somebody hit two balls here in 1971, with one hand, in a space suit. “Miles and miles,” he said. The second one went forty yards.',
    steps: [
      { say: 'Fly to where Apollo 14 landed', on: ['land:apollo14'], then: 'He had the head of the club in a sock. You have nothing but respect for that' },
      { say: 'Beat forty yards. There is still a club lying around here', on: ['ball:far'], then: 'It is still going. If anybody asks: miles and miles. The street shoes have stood here for a while as well. It looks as if they had clapped' },
    ], pays: { cash: 120 } },
  { id: 'lost1', chapter: 'The car nobody could find', name: 'Two and a half seconds', after: ['mine'],
    say: 'The street shoes have gone around this one twice. It is the first car on the moon, and it was missing for almost forty years. It has a mirror on it, and mirrors like to be asked.',
    steps: [
      { say: 'Fly to Lunokhod 1', on: ['land:lunokhod1'], then: 'It worked for ten months, and then nobody knew where it was. It knew the whole time' },
      { say: 'Wipe the dust off its mirror', on: ['mirror:dust'], then: 'Fourteen small corners of glass. Whatever comes in goes back out where it came from' },
      { say: 'Send a flash home, and press again when the answer comes', on: ['mirror:ping'], many: 2, then: 'There and back in two and a half seconds. That is how far away home is. The second one was a little late, as if somebody had had a look at it first. The street shoes go on from here, around to the back of the moon' },
    ], pays: { cash: 180, goods: { crystal: 4 } } },
  { id: 'far', chapter: 'The wrong side', name: 'The quietest place there is', after: ['lost1'],
    say: 'The street shoes lead to the far side of the moon, where the earth never comes up. Whoever wears them went there on purpose, and is on no list of who went where.',
    steps: [
      { say: 'Fly to Von Kármán, on the far side', on: ['land:vonkarman'], then: 'No earth in the sky. Two thousand miles of rock between you and every phone call' },
      { say: 'Somebody is sitting on a suitcase. Ask what they are doing here', on: ['far:ask'], then: '“Listening,” they say. “You are standing on the quiet part.” They have a coat on, sunglasses, and street shoes. They do not have a helmet on. You look twice' },
      { say: 'Turn the receiver to the channel with nothing on it', on: ['far:tune'], then: 'Nothing. And under the nothing, one note. It does not come from the earth, and it does not come from the moon. And what nobody calls for? “That goes to a counter,” they say. “Everything does.” They point straight up' },
    ], pays: { cash: 200, goods: { oddium: 1 } } },
]

export const PLANETS: Quest[] = [
  { id: 'dust', chapter: 'Full of robots', name: 'House calls', after: ['ring', 'claim'], from: CLERK, hello: ['We have no record of a Tilda. I have looked twice. I have looked a third time, after closing, and that isn’t allowed. Where her picture was, there is a pale square on the wall.', 'I am not supposed to be sorry about it. I am, a little.', 'Do you still have that sock? OWNER STILL OUT. That isn’t a note, that is a job, and you have signed for it.', 'So go and ask around, farther out. Somebody small, with one shoe. And whoever has seen the one may have seen the other. Mars first. Nobody lives there any more, so whoever has come by will have been noticed.'],
    say: 'Nobody lives on Mars any more, except robots. Two of them are waiting for something small. And somebody has left a light on.',
    steps: [
      { say: 'Fly to Opportunity, on Mars', on: ['land:meridiani'], then: 'It was sent for ninety days. It did not get that message' },
      { say: 'Wipe the dust off its panels', on: ['look:opportunity'], then: 'That is all it needed. One hand, eight years earlier' },
      { say: 'Fly on to Viking 1', on: ['land:viking1'], then: 'It worked for six years. Then somebody sent it an update' },
      { say: 'The update turned its dish away from the earth. Turn it back', on: ['viking:dish'], then: 'It says hello. It says it every day, and since 1982 it has been saying it to the ground. The last thing it saw before that was a window, with a lamp in it' },
      { say: 'Find the lamp in the window: fly to the old landing', on: ['land:oldmars'], then: 'An inn, on Mars, with round steps in front that go up to nothing. The lamp is lit, the soup is on, and nobody is home. A stool stands at the pot, for somebody about as high as a table. It is still warm' },
    ], pays: { cash: 250, tank: { charge: 1 } } },
  { id: 'oven', chapter: 'The oven', name: 'A hundred and twenty-seven minutes', after: ['dust'],
    say: 'Nobody on Mars has seen where the small one went, so you ask next door. Venus melts lead, on a cool day. The machine that lasted longest there lasted two hours and seven minutes.',
    steps: [
      { say: 'Fly to Venera 13, on Venus', on: ['land:venera13'], then: 'It took pictures the whole time. They are orange. Everything here is orange. There are no small prints. They had more sense' },
      { say: 'Its lens caps and two bolts lie around here. You have a hundred and twenty-seven seconds, then your boots go soft', on: ['oven:cap'], many: 4, then: 'Two caps, two bolts. A sister of it had bad luck: its arm came down on a lens cap, and measured that instead of Venus' },
    ], pays: { cash: 250, goods: { ember: 4 } } },
]
/** What is too close to the sun for a solar panel that is held by tape: it takes the second burner. */
export const CLOSER: Quest[] = [
  { id: 'evening', chapter: 'Walking with the evening', name: 'Sundown, at a walk', after: ['burner'],
    say: 'Before you follow them out, one look the other way. Mercury turns so slowly that one can walk along with the sunset, and it never ends. Whoever does that must have met somebody small.',
    steps: [
      { say: 'Fly to Mercury', on: ['land:mercury'], then: 'Two of its years are one of its days. It is always too early or too late' },
      { say: 'Somebody is out for a walk. Stay with them for a while', on: ['evening:walk'], then: '“Two miles an hour,” they say, “and it is always evening. I have not seen a morning in nine years.” Somebody small, with one shoe? “No. But I heard somebody go by once, out of step”' },
    ], pays: { cash: 250, goods: { ember: 4 } } },
  { id: 'watch', chapter: 'Still lit', name: 'None shall pass, and nobody has asked', after: ['evening'], from: 'Somebody out for a walk',
    hello: ['You are looking for two people, and nobody has seen either? Then ask somebody who does nothing but look.', 'There is a dark spot on the sun, with a wall around it, and on the wall somebody has been standing for three hundred thousand years. I can see it from here, when I walk a little too fast.', 'It is the best window there is. Ask them what they see from it. I can’t stop, you understand.'],
    say: 'On the sun is a fortress with one gate. The guard has never been relieved, and has a very good view of the earth.',
    steps: [
      { say: 'Fly to the sun, into the dark spot', on: ['land:umbra'], then: 'It is dark, and there is a town in it. Everybody on the wall looks at you, and then very quickly at something else' },
      { say: 'Ask the guard at the gate about somebody small, with one shoe', on: ['watch:ask'], then: '“Of course we have seen them,” says Sir Noon. “We see everybody. Nobody has ever asked.” It is in the log, and Dame Audley writes the log. She is at the lever' },
      { say: 'Dame Audley writes the log, and can’t look anything up as long as she has the lever. Take the watch from her, and hand it on when it is over', on: ['watch:shift'], then: 'Wick hums them back, and has the lever again. You wait until you’ve heard it. It is a very small thing, and it has been done that way for three hundred thousand years' },
      { say: 'The log is up on the wall behind the castle, and has one line for every day. Find three days that you know', on: ['watch:read'], many: 3, then: 'A hundred and nine million lines, in one hand, and nearly all of them say the same: “Small wet world. Still lit”' },
      { say: 'Look up somebody small, with one shoe', on: ['watch:line'], then: '“One visitor, small, one shoe. Came out where there was no door. Walked on.” And next to it an arrow: outward, past the big striped one. The newest line but one says: “One ship, outward. Three guards, and somebody with a hat of kitchen foil. It hasn’t come back.” The first hat hangs on your fence. She did say that she would need a second one' },
      { say: 'Read the last line. The ink is still wet', on: ['watch:last'], then: '“One of them has come up to the wall, and asked. We are not allowed to cheer.” It gets loud on the wall' },
    ], pays: { cash: 400, tank: { charge: 1 }, goods: { ember: 6 } } },
]
export const GIANTS: Quest[] = [
  { id: 'dive', chapter: 'All the way down', name: 'Fifty-eight minutes', after: ['burner', 'watch'],
    say: 'The arrow in the log goes past the big striped one, and that is Jupiter. In 1995 a probe fell into Jupiter, and told everybody about it for fifty-eight minutes. You have a trash can. It should hold.',
    steps: [
      { say: 'Fly into the clouds of Jupiter, until it presses as hard as it did on the probe', on: ['deep:jupiter'], then: 'Twenty-two times the air at home. This is where it stopped talking. There is no floor. There never was going to be one' },
      { say: 'Climb back out', on: ['clear:jupiter'], then: 'All of that sky. Everything on earth, thirteen hundred times, and it is weather. And now you are warmed up' },
      { say: 'In 2017 another probe flew between Saturn and its rings, twenty-two times, since it had nothing left to lose. Do it once', on: ['gap:saturn'], then: 'The rings are almost as wide as the way to the moon is long, and thinner than a house is tall. You have just been to the inside of them. From in here one can see very far out, to a small white dot. That is where the arrow goes on: Pluto' },
    ], pays: { cash: 450, tank: { charge: 1 } } },
  { id: 'census', chapter: 'Still a planet', name: 'Head of household', after: ['dive'], from: CLERK,
    say: 'Pluto has been sent the form again. It is the one that asks what it is.',
    hello: ['Since you are out that way: there is a form for Pluto. It has been sent back nine times.', 'Question one is “What are you?” One would think that they could answer that.', 'And you were asking about somebody small, with one shoe. Look at the snow when you get there. Everybody who leaves has to go past Pluto.'],
    steps: [
      { say: 'Fly to Pluto', on: ['land:pluto'], then: 'It has a heart on it, a thousand miles wide, made of frozen air' },
      { say: 'Somebody lives here, and has opinions. Fill in the form with them', on: ['census:form'], then: 'You sign as a witness. The form will be back at head office in about nine years. They say there is no hurry. In the snow in front of the door is a row of small prints, going out: a shoe, a bare foot, a shoe, a bare foot' },
    ], pays: { cash: 300, goods: { ice: 6 } } },
  { id: 'hello', chapter: 'Fifty-five hellos', name: 'The farthest thing', after: ['census'], from: 'Somebody from the Layover',
    hello: ['Good evening. You don’t know me. You have been asking after your neighbor, all over the place, and people talk.', 'They are well. They have a chair, and soup. Please stop looking. I am asking politely, and I was told to ask only once.', 'You are nearly out of planets anyway. There is one more thing out there, and that is one of yours.'],
    say: 'She has a chair, and soup, and you are to stop looking. Tilda has never sat on a chair for longer than a minute. So you go on. Nothing that people made is farther away than Voyager 1. It has a record on board, with hello in fifty-five languages.',
    steps: [
      { say: 'Catch up with Voyager 1', on: ['near:voyager1'], then: 'It is the size of a car. It is still switched on. Its signal takes a whole day to get home' },
      { say: 'Leave it one more sound', on: ['hello:sound'], then: 'It is on the record now. And somebody was here before you, and has written into the dust on the dish, with a finger: NEXT STOP PROXIMA. THE SOUP IS BAD. T.' },
    ], pays: { cash: 400, tank: { charge: 2 } } },
]

export const BEYOND: Quest[] = [
  { id: 'sisters', chapter: 'Creases', name: 'Seven sisters', after: ['fold'],
    say: 'Where a lamp is on, somebody may have seen a ship with three guards, or one small shoe. Around a small red star there are seven planets, as close together as a family at a bus stop. They keep time.',
    steps: [
      { say: 'Fold your way to TRAPPIST-1', on: ['near:trappiste'], then: 'Seven worlds. From each one the others hang in the sky, larger than the moon. Nobody has seen more than their shadows' },
      { say: 'There is a lamp on the fourth one. Land on TRAPPIST-1e', on: ['land:trappiste'], then: '“A lamp means that somebody is home, and you can come in,” says Obbin, and puts a bowl down in front of you. “The soup is free. Everybody had people of their own out there, walking. Then everybody wanted a door instead, and every door took a bit of the blue. One day the bridge didn’t hold.” Out of the window there are six other lamps. No, four' },
      { say: 'Go up again, and listen. They pass each other in a beat. Find the one that they keep', on: ['sisters:beat'], then: 'Eight, five, three, and so on, all the way out. They have kept time for seven billion years, and nobody has ever clapped' },
    ], pays: { cash: 400 } },
]
export const FARTHER: Quest[] = [
  { id: 'pillars', chapter: 'The pillars', name: 'What is in the dust', after: ['sisters'],
    say: 'Obbin did see a ship, in a hurry, and points the way with a spoon. Somebody small was here as well, had three bowls, and walked on. There are columns out there, light years high, and stars are being made in the tips of them. One only has to look with the right eye.',
    steps: [
      { say: 'Fly to the Pillars of Creation', on: ['sight:pillars'], then: 'Take your time. They have' },
      { say: 'Make an ember eye at the workbench in your lab, that sees what is warm', on: ['made:near'], then: 'It sees through dust. It also sees through curtains, so be nice' },
      { say: 'Look at the pillars with it: Z', on: ['eye:near:pillars'], then: 'The dust goes thin, and there they are: red points in the tips. Those are stars, and they are younger than people' },
      { say: 'Hold the real picture next to it: O', on: ['real:pillars'], then: 'Somebody built a mirror out of gold, folded it into a rocket, and sent it a million miles away for this. It was worth it' },
    ], pays: { cash: 400, goods: { oddium: 1 } } },
  { id: 'shell', chapter: 'The pillars', name: 'Every now and then, a ring', after: ['pillars'],
    say: 'The way goes on past a star that is done. This is what our own sun is going to look like when it is done. It is a good way to go.',
    steps: [
      { say: 'Fly to the Ring Nebula', on: ['sight:ringnebula'], then: 'That was a star like ours. The small white dot in the middle still is, in a way' },
      { say: 'Make a frost eye at the workbench in your lab, colder than what it looks at', on: ['made:mid'], then: 'You can put it in the freezer. The freezer gets warm from it' },
      { say: 'Look at the ring with it: Z', on: ['eye:mid:ringnebula'], then: 'More rings, around the ring. Very thin, and very even' },
      { say: 'Count them', on: ['shell:count'], then: 'About ten, one every three hundred years or so. Something small was going around the star while it left, and stirred' },
    ], pays: { cash: 400 } },
  { id: 'slow', chapter: 'The slow table', name: 'Until your tea is cold', after: ['shell'],
    say: 'Whoever goes that far stops for coffee, and there is only one diner. It stands in the middle of the galaxy, next to a hole as heavy as four million suns. Close to it, time takes longer.',
    steps: [
      { say: 'Fly to the middle of the galaxy', on: ['sight:hole'], then: 'It is not dark. It is the brightest thing here, around something that is not there' },
      { say: 'Go closer, until it is a day and a half at home for each of your days', on: ['slow:hole'], then: 'At home your tea has gone cold. Gus has been and gone. You have been here for a minute' },
      { say: 'At the edge of the hole is a diner, and the bent spoon in your pocket is theirs. Put down at the Last Stop', on: ['land:laststop'], then: 'The whole place hangs on chains, and so does the coffee sign. The lights are on' },
      { say: 'Put the spoon down at table four', on: ['spoon:back'], then: '“Four hundred and TWELVE!” says Clatterbox, and has to sit down. “Then they can’t be far behind,” says Dolores, and begins to lay the tables' },
      { say: 'Ask Dolores about somebody small, with one shoe', on: ['spoon:ask'], then: '“Half an hour ago, hon. Had eggs, and wanted to know which was the long way. Out there that will be a few months. Nobody grows much in here.” And three gentlemen with a lady in a foil hat had their coffee to go. She left a hubcap as a tip' },
    ], pays: { cash: 500, goods: { ember: 6 } } },
]
/** Out of the galaxy, and to the end of everything: that comes after one's own green. */
export const OUTSIDE: Quest[] = [
  { id: 'throat', chapter: 'The wheel', name: 'It hums in the wrong key', after: ['slow', 'door'], from: NOTEBOOK,
    hello: ['A page near the back, with a drawing on it. It is a funnel. She has drawn it from the side, from above, and from a direction that isn’t one.', '“Oddium,” it says. “It lies where something isn’t as it should be. Large stones, around other stars. It hums, and never the song you had in mind.”', '“Three lumps, and then never again. I had one. I mistook it for pepper.”'],
    say: 'The long way, says Dolores, is the one that leads out of the galaxy. Between the galaxies there is nothing to fold. The only thing that burns there is what shouldn’t be here in the first place.',
    steps: [
      { say: 'Find three lumps of oddium. It is in the largest stones, on the worlds of other stars', on: ['cut:oddium'], many: 3, then: 'Three lumps, and three different songs. In your pocket they agree on one' },
      { say: 'Make a bottomless funnel for the ship at the workbench in your lab', on: ['made:throat'], then: 'You pour in a cup of water. It does not come out. Somewhere, somebody says “hey”' },
      { say: 'First trip: fly out of the galaxy, and look back at it', on: ['back:galaxy'], then: 'It burns black, with every color there is around the edge. And there it is: everybody you have ever heard of, and their lunch, and you could cover it with a plate' },
    ], pays: { cash: 400 } },
  { id: 'wheel', chapter: 'The wheel', name: 'Through the middle', after: ['throat'],
    say: 'The long way goes through a wheel. One galaxy went through another, right in the middle. It made a wheel, and the wheel is still growing.',
    steps: [
      { say: 'Fly to the Cartwheel, out of the galaxy', on: ['sight:cartwheel'], then: 'Behind you is everything you have ever heard of. It fits behind your thumb' },
      { say: 'Fly through the middle of it, like the other one did', on: ['through:cartwheel'], then: 'Nothing hits you. There is that much room between stars. Two galaxies can pass through each other, and only the shape remembers' },
    ], pays: { cash: 600, goods: { oddium: 1 } } },
  { id: 'edge', chapter: 'The end of the road', name: 'Straight ahead', after: ['wheel'],
    say: 'Now there is only the end left. There is an end to everything, and nobody who set out for it has ever arrived. They all come back from the other side, with a dent. Two pages in your notebook know why.',
    steps: [
      { say: 'Two people have noticed something about the edge. Pin their pages to each other: L', on: ['idea:bends'], then: 'It isn’t the pilots. Somebody has put up a fence, all the way around' },
      { say: 'See for yourself: keep going, straight ahead, until you have passed the end', on: ['bent'], then: 'It turns you around, quite gently, and there it all is again, from the other side. Only one ship has gone through lately and hasn’t come back: the one from the log on the sun. Low down, where no pilot looks, is one small bare print, and it goes through. So they are both behind it. No gate goes there, and no ship of yours, and green doesn’t reach. You will need another color' },
    ], pays: { cash: 800, goods: { oddium: 1 } } },
]

/**
 * One’s own first color, and where it goes: what one wants, and what one gives for it. It is made in the lab (labstop.ts), the place is
 * rules/places/downstairs.ts, and what goes into the funnel for good leaving.ts.
 */
export const BELOW: Quest[] = [
  { id: 'red', chapter: 'Downstairs', name: 'Another note', after: ['oven', 'ring'], from: NOTEBOOK,
    say: 'Blue only goes where there is another blue door, and Tilda isn’t behind any of those. She once heard another note.',
    hello: ['A page that got wet once, and dried in waves. “Blue isn’t all there is. I heard another note once, very low, through the floor. Nobody believed me, so I stopped saying it.”', '“It would take blue, and something that one would rather keep. I have the funnel ready. I never had the heart.”', 'Under that she has drawn the ring in your lab, and the pipe that feeds it. Next to the pipe stands a question mark, and it is a large one.'],
    steps: [
      { say: 'Go to your lab. In the pipe that feeds the ring there is a funnel. Let some blue run into it', on: ['red:blue'], then: 'It stands in the glass and glows. It looks as if it were waiting for something' },
      { say: 'Put in something that you would rather keep. You won’t get it back', on: ['leave'], then: 'It goes in without a sound. The blue goes dark, and then it isn’t blue any more. Nobody has ever told you about a red one. It runs down the pipe, all the way to the ring, and the ring clears its throat' },
    ], pays: { cash: 200 } },
  { id: 'downstairs', chapter: 'Downstairs', name: 'Number 84', after: ['red'],
    say: 'Since the first evening something hums in your house, day and night, and nobody has ever been in charge of it. Somebody must be. It is hell. It has a waiting room, a leaflet and a welcome mat, and it has never had a visitor.',
    steps: [
      { say: 'The ring in your lab is red. Walk in', on: ['land:downstairs'], then: 'It is exactly as bad as you have always thought. There is fire, there are horns, and something very large is breathing. And there is a gate, with a welcome mat' },
      { say: 'Go down the stairs, to the gate', on: ['below:gate'], then: 'It stands wide open. Somebody has swept in front of it every morning, for whoever might come. Nobody ever has' },
      { say: 'Take a number at the machine next to the desk', on: ['below:number'], then: '84. They are serving 83, and have been for a while' },
      { say: 'Tell reception who you are', on: ['below:name'], then: 'They have a file on you, and it is the thick one. They have one on everybody, just in case. They are so pleased. No Tilda, they say. They have looked, and they are sorry about it' },
      { say: 'Get around the waiting: with 83, who stands at the head of the line, on the copier, or over the telephone in the wood', on: ['below:trade', 'below:copy', 'below:phone'], then: 'The board clicks. It has not done that since it was put up. NOW SERVING: 84' },
      { say: 'Three pages of your file have blown away, all the way down. Find them, and say something to each: the wind, the table, the meeting', on: ['below:page'], many: 3, then: 'Three pages, and nothing on them any more. It turns out that saying it is enough. They have never told anybody' },
      { say: 'Go on down: through Head Office, over the bridge, through the mouth, and into the well. Bring your complaint to the window', on: ['below:window'], then: 'They have never closed one. The stamp is loud, and you have seen who sleeps up there' },
      { say: 'It has to be paid for with something that you would rather keep. Look at the shelf', on: ['below:shelf'], then: 'What you put into the funnel got here before you did. Somebody has dusted it, and written a card. It has your name on it. They say that it counts' },
      { say: 'Stamp it yourself. Nobody else dares', on: ['below:stamp'], then: 'CLOSED. It is the loudest thing that anybody has done down here. Management turns over, and all of Downstairs holds on to something. Then it breathes out, and sleeps better than it has since the second week. At home it still hums. But it is official now' },
    ], pays: { cash: 600, things: ['coal', 'closed'] } },
  { id: 'blend', chapter: 'Downstairs', name: 'Everybody tries three', after: ['downstairs', 'pour'], from: NOTEBOOK,
    say: 'There is red left, enough for a whole tube. It stands next to the ring now, with two others, and nobody has ever turned on two taps.',
    hello: ['The funnel still smells of pennies. There was enough red in it to fill a tube, and for a few bad ideas.', 'On page 9 it says: “I only ever had blue. If there were more of them, I know exactly what I would do, and I know that I shouldn’t.”', 'You are at the taps before you have read to the end.'],
    steps: [
      { say: 'At the taps in your lab: turn on the red by itself, fill your gun, and shoot it at the five in the range', on: ['mix:red'], then: 'Everything wanted to be in the same place. So that is what it does to people, too' },
      { say: 'Red and yellow, both taps at once', on: ['mix:orange'], then: 'It is orange, and everything hopped. So colors can be mixed. Nobody out there knows that. A third tube fills up with it' },
      { say: 'Now red and blue: make some, and keep it', on: ['mix:purple'], then: 'It is purple, and everything looked as if it had left. It hadn’t. There is a tube of that now as well' },
      { say: 'Once more, and let some of the old purple in with the new. Mother is made like that', on: ['mix:true-purple'], then: 'One after the other they came closer, without coming any closer. Purple is only purple. This was true purple. It takes two colors, and one that remembers' },
      { say: 'And now all three', on: ['mix:mud'], then: 'It burped. It is brown, it is everywhere, and it is on you. Everybody tries three, once. There was a sock in it' },
    ], pays: { cash: 150 } },
]

/** One green portal, once, goes where it wants. Nobody is told before: it isn't open until it has happened. The place is rules/places/ward.ts. */
export const WARD: Quest = {
  id: 'ward', chapter: 'The wrong door', name: 'Keep warm, do not open', after: ['door'], hush: true,
  say: 'There is something red in your green. It opens anyway, and it doesn’t ask where to.',
  steps: [
    { say: 'Fall', on: ['ward:fall'], then: 'It is red at the rim, and it doesn’t wait for you to step through. It opens under you. You had just enough time to think of the store' },
    { say: 'Get out of bed', on: ['ward:up'], then: 'Your shoes stand under it, side by side. A card hangs at the foot. NAME: A DRAFT. COMPLAINT: WALKS AROUND' },
    { say: 'Get to the end of the hall. Whoever the nurses see gets tucked in again', on: ['ward:hall'], then: 'Nine hundred beds, with a blue door in every one and the blanket up to the handle. They are breathing, all together. One of them coughs, and a gull comes out' },
    { say: 'Bed 12 is blue, and cold. It has nothing left to go on. You have a charge', on: ['ward:blue'], then: 'It takes the charge and sits up straight. It says where it goes, to the inch. It hadn’t known that for weeks' },
    { say: 'Bed 40 is the only white one, and very small. It was found on a wall in Draft, and half of it has been wiped away. There is a crayon on the nightstand', on: ['ward:white'], then: 'You draw the other half. It isn’t straight, but neither was the first one. It opens a crack. “Thank you,” says somebody on the other side, and is called in to supper' },
    { say: 'The last bed is green, and has a temperature. It is yours. Keep off it what the others cough up', on: ['ward:cough'], many: 8, then: 'A dinner service, a sled, two geese and somebody’s umbrella. The door holds on to the blanket' },
    { say: 'Sit with it. There is always some of Mother on your sleeve', on: ['ward:green'], then: 'It breathes out. The red doesn’t go away. It grows over, dark and hard, as on a knee' },
    { say: 'Read the chart at the foot of the bed', on: ['ward:chart'], then: 'WHAT: RED, ONE DROP. GIVEN BY: and there is your name. HOW: SAME GLASS' },
    { say: 'Ask the doctor', on: ['ward:ask'], then: '“You didn’t rinse,” she says. You hadn’t. “They never do.” She hangs the chart back, and pulls the blanket up a little' },
    { say: 'Check yourself out. Your door is well enough to take you', on: ['ward:home'], then: 'It opens where you had wanted to go in the first place. In your pocket is what fell off when it had healed' },
  ], pays: { cash: 300, things: ['scab'] },
}
