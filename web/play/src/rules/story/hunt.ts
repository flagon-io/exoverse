/**
 * Episodes eight and nine, a treasure hunt with a receipt: the letter in Washington, a shadow in Philadelphia, a reading room, and a mountain.
 * Only the quests. What stands where and what one does there is in huntstops.ts, and the plans of the houses are in sites.ts.
 */
import type { Quest } from './story'

const BURGLARY = 'A very polite burglary'
export const hunt = (from: string): Quest[] => [
  { id: 'burglary', chapter: BURGLARY, name: 'Notice to leave', after: ['office'], from,
    say: 'Head office has read the Declaration of Independence. It says that you are leaving. Nobody ever filed it, so no blue door will let you out of the country.',
    hello: ['Behind the Declaration of Independence, says head office? Then you need it off the wall. That is good, because we need it as well.', 'You would like to go abroad one day. I would like that too. The door says no.', 'It is a matter of paperwork. In 1776 your people wrote to say that they are leaving. It is a very good letter. It was never filed, and nobody who hasn’t left can go abroad. So on paper you are all still in 1776.', 'We only need the original for a moment. It is in Washington, in a glass case, and tonight there is a party next to it. Here is a copy, from our machine. The machine makes the s look like an f. Nobody will notice, they did that too.', 'Every blue door has a tour on it now. Head office pays. Please be polite.'],
    steps: [
      { say: 'Take the tour from any blue door, to the National Archives in Washington', on: ['visit:archives'], then: 'It is a temple for paper, and tonight somebody has put candles in it' },
      { say: 'Go up the steps, and read what it says next to the case in the round room', on: ['case:look'], then: 'So it goes down at night. Then so do you' },
      { say: 'The lock wants the thumb of the archivist, who is at the party and never takes the gloves off. Find a reason to, and bring it to them', on: ['case:print'], then: 'One thumb, in wax. It is still warm. You put it in the pocket with nothing else in it' },
      { say: 'Get through the door that says STAFF ONLY. Talk to the guard, borrow a guide’s cap, or wait until the guard looks the other way', on: ['case:talk', 'case:guide', 'case:sneak'], then: 'Behind the door there is no marble any more. There is a lift, and a smell of soup' },
      { say: 'Take the lift down, and open the lab. It wants the thumb, and then a date', on: ['case:code'], then: 'The door is as thick as a mattress, and opens like a sigh' },
      { say: 'Press GOOD NIGHT. When the case comes down, leave the copy, and borrow the other one', on: ['case:swap'], then: 'The copy looks good. The copy looks better, to be honest: one can read it' },
      { say: 'There is something on the back, and it is shy. Try something sour: the kitchen is across the hall', on: ['case:sour'], then: 'It smells like a sandwich now. You are very sorry' },
      { say: 'And now something warm. Not hot. Warm', on: ['case:back'], then: 'It says “Original Declaration of Independence dated 4th July 1776”. That has always been there. The brown lines under it have not' },
      { say: 'The only way out goes through the gift shop. It always does', on: ['case:pay'], then: 'A receipt, for one poster. You fold it up small. One never knows' },
      { say: 'The guard at the shop door looks into every bag. So go behind the postcards, set your portal gun to a Bureau that has stamped your hand, and leave in blue. Or walk past, very slowly', on: ['case:out', 'blue'], then: 'You are out, with the most famous letter in the country, and a bag with handles. “Did you see that?” says somebody behind you. Somebody else drops a tray. By tomorrow it is going to be a rumor' },
    ], pays: { cash: 120 } },
  { id: 'shadow', chapter: BURGLARY, name: 'Once for every colony', after: ['burglary'], from,
    say: 'The back of the letter says: “Where we signed, let the clock strike once for every colony. Lift what the tower points at.”',
    hello: ['There was something on the back? There is always something on the back. That is why head office only reads the front.', '“Where we signed”: that is Philadelphia. The hall is still there. The door is outside of it, on the lawn.', 'We have a clock there. It is a company clock: if you set it, the day follows. Please set it back afterwards. Or don’t, nobody has noticed the last time.'],
    steps: [
      { say: 'Take the tour to Philadelphia, to Independence Hall', on: ['visit:independence'], then: 'It is on the back of the money. In the picture they have left out the tourists' },
      { say: 'Set the clock in the yard, and lift the stone that the tower points at', on: ['shadow:brick'], then: 'Thirteen colonies, thirteen strokes: one o’clock in the afternoon, for whoever counts from midnight. Something under the stone rattles' },
      { say: 'Look at what was under it', on: ['shadow:lens'], then: 'Glasses, with three lenses: one red, one green, one blue. They were made for somebody with three eyes. You close a different one each time' },
    ], pays: { cash: 100 } },
  { id: 'lenses', chapter: BURGLARY, name: 'Read it again', after: ['shadow'], from,
    say: 'On the frame of the glasses it says: “For use in the room with eight sides”. That is a reading room, and it is across the street from the Capitol.',
    hello: ['A room with eight sides, and quiet? That is the Library of Congress. I go there on my day off. I have had one.', 'They will let you in with anything, as long as it is old and you whisper.'],
    steps: [
      { say: 'Take the tour to the Library of Congress in Washington', on: ['visit:library'], then: 'One goes in under the stairs, as if one were a carriage' },
      { say: 'Lay the letter under three lamps, and look at it through one lens after the other', on: ['lens:look'], many: 3, then: 'Red, green, blue. Three thirds of a sentence: ASK THE ONE — WHO CARRIES THE EARTH — IN ONE HAND' },
      { say: 'Eight figures stand around the room. Find the one that is meant', on: ['lens:figure'], then: 'Science has the globe. Behind the globe there is a slip of paper: a call number, and nothing else' },
      { say: 'Take the slip to the round desk in the middle', on: ['lens:call'], then: '“Behind the last head,” says the slip, on its other side. “Mount Rushmore, South Dakota. Bring a light”' },
    ], pays: { cash: 120 } },
  { id: 'hall', chapter: 'Four opinions', name: 'Behind the last head', after: ['lenses'], from,
    say: 'There is a room behind the heads. It was cut into the rock in 1938 for papers like this one, and never finished. The heads have opinions about who goes in.',
    hello: ['You say it is the most famous letter there is. Everybody who comes in here has one of those. I have a drawer for them.', 'Behind the heads there is a hall for records. Your people began it in 1938, and stopped the next year, when the money was gone. Ours is in the back of it.', 'You have to ask the heads. They are stone, so they are never in a hurry, and never of one opinion. Three out of four is enough.'],
    steps: [
      { say: 'Take the tour to Mount Rushmore', on: ['visit:rushmore'], then: 'The mountain had a name before it had faces: Six Grandfathers, say the Lakota, whose hills these are. It has not forgotten' },
      { say: 'Talk to the heads, through the telescopes on the terrace. Three of the four have to agree', on: ['face:yes'], many: 3, then: 'Far up, stone moves a quarter of an inch. For stone, that is a landslide. Behind them, something else has moved as well' },
      { say: 'Go around the last head on the right, into the canyon behind them. There is a doorway. It is dark, and there is a torch in it', on: ['hall:torch'], then: 'One takes from the other, all the way down. Somebody has thought about how this would look' },
      { say: 'Go in', on: ['hall:in'], then: 'Drawers. All the way around, and all the way up. Nobody has ever thrown anything away, anywhere' },
      { say: 'Which counter takes a letter that says one is leaving?', on: ['hall:section'], then: 'The light over the counter goes on. It has been waiting to do that since 1939' },
      { say: 'File it', on: ['hall:file'], then: 'STAMP. Out comes a passport with your name in it. The photo is from this morning. And on the letter it now says: COPY NINE OF NINE. FOR THE ORIGINAL, SEE OLDER' },
      { say: 'Bring it back: there is a slot for RETURNS beside the round desk', on: ['hall:return'], then: 'It is back in its case before you have let go of the slot. The copy lies in the tray. FILED, it says now, 250 years late' },
    ], pays: { cash: 200, tank: { charge: 1 } } },
]
