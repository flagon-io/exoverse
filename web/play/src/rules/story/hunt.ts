/**
 * Episodes nine and ten, a treasure hunt with a receipt: a slip of paper behind the letter in Washington, a shadow in Philadelphia, a reading
 * room, and a mountain. Head office has sent one (office.ts), and Tilda is still in one's ear. The letter itself stays where it hangs.
 * Only the quests. What stands where and what one does there is in huntstops.ts, and the plans of the houses are in sites.ts.
 */
import type { Quest } from './story'

const BURGLARY = 'A very polite burglary'
/** from: who sends one to the mountain. Everything before that is Tilda's idea. */
export const hunt = (from: string): Quest[] => [
  { id: 'burglary', chapter: BURGLARY, name: 'Behind the letter', after: ['office'],
    say: 'The signs were once seen on a slip of paper, behind the Declaration of Independence. It hangs across the lawn from head office, and in all those years nobody has walked over.',
    hello: ['Did you hear that? Across the lawn! They’ve known for years, and nobody walked over. I was there for six of them, and nobody told me. I never worked Fridays.', 'So, the Archives. The letter’s in a glass case, and tonight there’s a party next to it. We don’t touch the letter. We look behind it, we borrow what isn’t on any list, and we bring it back. Very politely.', 'You can still say no. I said I’d ask.'],
    steps: [
      { say: 'Go to the National Archives in Washington. The tour from any blue door stops there', on: ['visit:archives'], then: 'It is a temple for paper, and tonight somebody has put candles in it' },
      { say: 'Go up the steps, and read what it says next to the case in the round room', on: ['case:look'], then: 'So it goes down at night. Then so do you' },
      { say: 'The lock wants the thumb of the archivist, who is at the party and never takes the gloves off. Find a reason to, and bring it to them', on: ['case:print'], then: 'One thumb, in wax. It is still warm. You put it in the pocket with nothing else in it' },
      { say: 'Get through the door that says STAFF ONLY. Talk to the guard, borrow a guide’s cap, or wait until the guard looks the other way', on: ['case:talk', 'case:guide', 'case:sneak'], then: 'Behind the door there is no marble any more. There is a lift, and a smell of soup' },
      { say: 'Take the lift down, and open the lab. It wants the thumb, and then a date', on: ['case:code'], then: 'The door is as thick as a mattress, and opens like a sigh. “August,” says Tilda in your ear. “I’d have been there in July”' },
      { say: 'Press GOOD NIGHT. When the case comes down, open the back of it. Only the back', on: ['case:swap'], then: 'The letter stays where it is. Behind it is a slip the size of your hand, torn crookedly down one side. Four lines of signs, and you know them: they are on Tilda’s blue glass. In the corner somebody has written COPY NINE' },
      { say: 'There is something on the back of the slip as well, and it is shy. Try something sour: the kitchen is across the hall', on: ['case:sour'], then: 'It smells like a sandwich now. You are very sorry' },
      { say: 'And now something warm. Not hot. Warm', on: ['case:back'], then: '“A treasure,” says Tilda. “They had one line of it, and they thought of treasure. I like them already”' },
      { say: 'The only way out goes through the gift shop. It always does', on: ['case:pay'], then: 'A receipt, for one postcard. You fold it up small. One never knows' },
      { say: 'The guard at the shop door looks into every bag. So go behind the postcards, set your portal gun to a Bureau that has stamped your hand, and leave in blue. Or walk past, very slowly', on: ['case:out', 'blue'], then: 'You are out, with the oldest thing in the building, in a small paper bag. “Did you see that?” says somebody behind you. Somebody else drops a tray. By tomorrow it is going to be a rumor' },
    ], pays: { cash: 120 } },
  { id: 'shadow', chapter: BURGLARY, name: 'Once for every colony', after: ['burglary'],
    say: 'The back of the slip says: “Where we signed, let the clock strike once for every colony. Lift what the tower points at.”',
    hello: ['“Where we signed”: that’s Philadelphia. The hall’s still there. The door is outside of it, on the lawn.', 'There’s a clock in the yard. It’s one of ours: if you set it, the day follows. That isn’t in the leaflet. Put it back afterwards. Or don’t, nobody noticed the last time.'],
    steps: [
      { say: 'Take the tour to Philadelphia, to Independence Hall', on: ['visit:independence'], then: 'It is on the back of the money. In the picture they have left out the tourists' },
      { say: 'Set the clock in the yard, and lift the stone that the tower points at', on: ['shadow:brick'], then: 'Thirteen colonies, thirteen strokes: one o’clock in the afternoon, for whoever counts from midnight. Something under the stone rattles' },
      { say: 'Look at what was under it', on: ['shadow:lens'], then: 'Glasses, with three lenses: one red, one green, one blue. They were made for somebody with three eyes. “A misprint,” says Tilda. She doesn’t sound sure. You close a different eye each time' },
    ], pays: { cash: 100 } },
  { id: 'lenses', chapter: BURGLARY, name: 'Read it again', after: ['shadow'],
    say: 'On the frame of the glasses it says: “For use in the room with eight sides”. That is a reading room, and it is across the street from the Capitol.',
    hello: ['Eight sides, and quiet? That’s the Library of Congress. I used to eat my lunch there. You’re not allowed to, so I only had soft things.', 'They’ll let you in with anything, as long as it’s old and you whisper. I’ll whisper too.'],
    steps: [
      { say: 'Take the tour to the Library of Congress in Washington', on: ['visit:library'], then: 'One goes in under the stairs, as if one were a carriage' },
      { say: 'Lay the slip under three lamps, and look at it through one lens after the other', on: ['lens:look'], many: 3, then: 'Three inks, from three different hands. Everybody who has kept this has added something. Together it says: ASK THE ONE — WHO CARRIES THE EARTH — IN ONE HAND' },
      { say: 'Eight figures stand around the room. Find the one that is meant', on: ['lens:figure'], then: 'Science has the globe. Behind the globe there is a card: a call number, and nothing else' },
      { say: 'Take the card to the round desk in the middle', on: ['lens:call'], then: '“Behind the last head,” it says on the other side of the card. “Mount Rushmore, South Dakota. Bring a light”' },
    ], pays: { cash: 120 } },
  { id: 'hall', chapter: 'Four opinions', name: 'Behind the last head', after: ['lenses'], from,
    say: 'There is a room behind the heads. It was cut into the rock in 1938 for papers that have to last, and never finished. The heads have opinions about who goes in.',
    hello: ['I hear that you have something that says COPY NINE. Then it has to be filed. I am sorry. I did not make the rule. I only enjoy it.', 'Behind the heads there is a hall for records. Your people began it in 1938, and stopped the next year, when the money was gone. Ours is in the back of it.', 'You will want to go abroad one day, too. The door asks for a purpose of travel, and you haven’t got one. They hand those out in the same place.', 'You have to ask the heads. They are stone, so they are never in a hurry, and never of one opinion. Three out of four is enough.'],
    steps: [
      { say: 'Take the tour to Mount Rushmore', on: ['visit:rushmore'], then: 'The mountain had a name before it had faces: Six Grandfathers, say the Lakota, whose hills these are. It has not forgotten' },
      { say: 'Talk to the heads, through the telescopes on the terrace. Three of the four have to agree', on: ['face:yes'], many: 3, then: 'Far up, stone moves a quarter of an inch. For stone, that is a landslide. Behind them, something else has moved as well' },
      { say: 'Go around the last head on the right, into the canyon behind them. There is a doorway. It is dark, and there is a torch in it', on: ['hall:torch'], then: 'One takes from the other, all the way down. Somebody has thought about how this would look' },
      { say: 'Go in, and find the treasure', on: ['hall:in'], then: 'Drawers. All the way around, and all the way up. Nobody has ever thrown anything away, anywhere. There is no treasure. There is a bell' },
      { say: 'Which counter takes a slip that says COPY NINE?', on: ['hall:section'], then: 'The light over the counter goes on. It has been waiting to do that since 1939' },
      { say: 'Hand it in', on: ['hall:file'], then: 'STAMP. NINE OF NINE, it says now. FOR THE OTHER EIGHT, SEE OLDER. You get it back, with a tracing to keep, and a passport with your name in it. The photo is from this morning. PURPOSE OF TRAVEL: THE OTHER EIGHT' },
      { say: 'Now bring it back: there is a slot for RETURNS beside the round desk', on: ['hall:return'], then: 'It is behind the letter again before you have let go of the slot. Somewhere in Washington, somebody straightens a frame. You have the tracing, a passport, and eight to go' },
    ], pays: { cash: 200, tank: { charge: 1 } } },
]
