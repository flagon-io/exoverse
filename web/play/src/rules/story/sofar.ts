/**
 * The story so far, told to somebody who has just sat down: one plain sentence or two for each thing that matters, once it has happened, and
 * what one is after right now. It says nothing that the player hasn't seen, and explains what the quests only show.
 */
import { past, type Story } from './story'

export type Beat = { after: string; say: string }
export const BEATS: Beat[] = [
  { after: 'dryer', say: 'Your dryer gave back one sock more than you put in. It has three heels.' },
  { after: 'blower', say: 'Tilda, who lives nearby, stepped out of the air next to your house. She used to work for a secret office of the government, the Office of Short Distances. She has the only portal gun there is, and nobody is to know.' },
  { after: 'bench', say: 'The Office searches her place, so she gave you her lab. You get there through a hatch that you can put anywhere. In the back stands something under a tarpaulin that says NOT YET.' },
  { after: 'bureau', say: 'The Office lends out its own portals at the Visitors’ Bureau, under every gas station. They are blue, and bolted to the floor. The clerk there never takes the sunglasses off.' },
  { after: 'lost', say: 'Behind the clerk’s closet is where lost things go. You followed your sock there, and found the other one. Two that belong together find each other through any wall.' },
  { after: 'gun', say: 'So do two halves of blue glass. Tilda broke hers in two, and built you a portal gun of your own. It goes to every gate that has stamped your hand.' },
  { after: 'fed', say: 'You found three thin spots near your home, and hooked the machine under the tarpaulin up to them. Nobody has turned it on yet.' },
  { after: 'capital', say: 'There are signs on the blue glass in Tilda’s gun that nobody can read. She asked you to find out what they say.' },
  { after: 'office', say: 'Head office is under a castle in Washington. They have the first gate in their cellar, and nobody there knows how it works. You have Tilda in your ear now. She promised to tell you everything from now on. Somebody there once saw the same signs on a slip of paper.' },
  { after: 'hall', say: 'The slip was behind the Declaration of Independence: four lines of signs, torn down one side. It is the youngest of nine copies, and it says HELD FOR YOU. You brought it back, and kept a tracing.' },
  { after: 'tower', say: 'The tower in Paris hears all nine copies hum, so you know where they are. Tilda came up to have lunch with you, and told you why she left the Office: eleven soldiers went through that first gate, into the hallway of somebody’s house.' },
  { after: 'borrowed', say: 'You have brought up copy four from the harbor in Alexandria. It isn’t quite the same as yours: somebody has copied it wrong. Six others have written to you. Each has the only original, a law, a prayer, a ticket, and none of them lets go of it.' },
  { after: 'hands', say: 'Number one is on the wall of a cave, and fifty thousand years old. Somebody who wasn’t from here had been a guest there. All the others were copied from that wall, each with another mistake, and since then water has taken half of it.' },
  { after: 'orange', say: 'The smudge in the middle of the slip is a drawing of something round, with a mark on it. Two copies aren’t enough to see what it is.' },
  { after: 'concern', say: 'All nine on top of each other, over a lamp, are right where each of them is wrong: it is the moon, with a cross on it, and PLEASE CALL FOR IT HERE. Nine places that don’t trust each other put up a table in Antarctica for that. Gus, who brings your mail, says that somebody out there has been listening for a long time.' },
  { after: 'launch', say: 'You rode along on somebody else’s rocket. At the pin on the map there was nothing to pick up, only an old ship.' },
  { after: 'ship', say: 'Tilda pulled the ship home through her portal, and the two of you fixed it with things from around the house. It flies on sunlight.' },
  { after: 'stones', say: 'Blue portals run on blue stones, in two halves: what goes into one comes out of the other. You found two halves on the moon, and they woke up the gate between it and your house. You also found a whole one, and that one goes wherever it is pointed.' },
  { after: 'mother', say: 'You keep a jar called Mother. She is alive, she eats leaves, and what comes out of her is yellow. It isn’t a door. Tilda thinks it is what a door is missing.' },
  { after: 'far', say: 'You followed prints of street shoes across the moon. Whoever wears them listens to the sky up there, and used to own your ship. What nobody picks up, they said, goes to a counter.' },
  { after: 'layover', say: 'The counter is at the Layover, a rest stop behind the moon, and nobody in it is from earth. They have had blue portals for nine million years, and fought a war over who may open one. Since then only their government may. They watch us, because people do war as well. The clerk is one of them.' },
  { after: 'claim', say: 'The nine copies are half of a claim ticket, and the signs mean NOT PICKED UP. Fifty thousand years ago a child from out there left a sock to dry. You have it in your pocket now. The child is still out somewhere, with one shoe on.' },
  { after: 'gone', say: 'Tilda is gone. Two people in long coats took her away in the night, and you saw it from your window. Her hat was on your fence, and under it her notebook, for you.' },
  { after: 'ring', say: 'You took off the tarpaulin, and turned on the machine. Behind it was a gate that she never dared to finish. You finished it, with the third blue stone. It goes to the moon.' },
  { after: 'dust', say: 'You went out to ask around, for Tilda and for the child. On Mars you found an old inn with its lamp lit and the soup on, and nobody in.' },
  { after: 'downstairs', say: 'You put something that you loved into blue, and it turned red. Red goes down, to a very polite hell. So blue isn’t the only color. Nobody out there knows that.' },
  { after: 'blend', say: 'Colors can be mixed. Red and yellow make orange, red and blue make purple, and a little of the old makes it true. All three make a mess.' },
  { after: 'watch', say: 'A guard on the sun writes down all that goes by. The child walked on, outward. And a ship with three guards took somebody in a hat of kitchen foil the same way. So wherever Tilda is now, it isn’t with the Office. The ones who watch us have her.' },
  { after: 'census', say: 'There are small prints in the snow on Pluto, going out: a shoe, a bare foot.' },
  { after: 'hello', say: 'Somebody from the Layover asked you, politely, to stop looking. Tilda is well, they said, and has soup. You went on, and found a line in the dust on Voyager: next stop Proxima, and the soup is bad.' },
  { after: 'fold', say: 'You folded space, and got to another star. A bridge used to go from world to world, in six colors, and people walked on it. What hangs over the inns is all that is left.' },
  { after: 'sisters', say: 'Wherever the bridge came down there was an inn. A lamp in the window means that somebody is home, and you can come in. The soup is free. Then everybody wanted a door of their own, every door took a bit of the bridge’s blue, and it fell.' },
  { after: 'door', say: 'Blue, yellow and a spoonful of Mother are green. Every other door needs a second end. A green one goes wherever you point it, and nobody has ever had one but you.' },
  { after: 'slow', say: 'At the diner by the black hole they had seen the child: half an hour ago there, a few months ago for everybody else. The child took the long way. Tilda and her guards had been in for coffee.' },
  { after: 'edge', say: 'There is a fence around everything, and whoever flies at it is turned around. The ship with the three guards got through, and so did one small bare foot. They are both on the other side. It would take another color.' },
  { after: 'chair', say: 'On Fallow, where the war stopped, you put your table next to theirs, and sat down on the empty chair. Next time they meet, it is about earth. They have put out a chair for Tilda.' },
]

/** What one is after, until something is behind one. The first that still holds counts. */
export const AIMS: { until: string; say: string }[] = [
  { until: 'dryer', say: 'It is an ordinary day. Get the laundry done.' },
  { until: 'hum', say: 'Something is odd in this house. Find out what.' },
  { until: 'blower', say: 'Something has emptied itself onto your lawn. See to it.' },
  { until: 'bench', say: 'Tilda wants to show you something. It would be rude not to look.' },
  { until: 'bureau', say: 'See how the Office does it, with permission. Its counter is under a gas station.' },
  { until: 'lost', say: 'The other sock is on a shelf somewhere, behind the clerk’s closet. Find it.' },
  { until: 'gun', say: 'Tilda is waiting at your workbench. Bring both socks.' },
  { until: 'shot', say: 'You have a portal gun. Shoot something. Not the kettle.' },
  { until: 'fed', say: 'Feed the machine under the tarpaulin: a line out, water, and power.' },
  { until: 'hall', say: 'Find out what the signs on Tilda’s blue glass say. The oldest paper that has them is the best place to ask.' },
  { until: 'tower', say: 'There are eight more copies of the slip. Find out where.' },
  { until: 'borrowed', say: 'One of the eight lies at the bottom of a harbor, and nobody has to be asked. Get it.' },
  { until: 'hands', say: 'No two copies are alike, so somebody has copied it wrong. Look at number one. The others like visitors, if you have the time.' },
  { until: 'orange', say: 'In the middle of every copy is a smudge that nobody could draw. Find out what it was.' },
  { until: 'concern', say: 'Each of the nine is wrong somewhere else. Get all of them onto one table, on top of each other.' },
  { until: 'launch', say: 'Something is waiting to be picked up, on the moon. Get up there.' },
  { until: 'ship', say: 'Get the old ship home, and make it fly.' },
  { until: 'far', say: 'Whatever was left on the moon has been put away. Find out who else was up here.' },
  { until: 'claim', say: 'Find the counter, and pick up what was left there fifty thousand years ago.' },
  { until: 'gone', say: 'Nobody at the counter has seen the child. And there is a cruise ship at gate 3 that nobody ever got off.' },
  { until: 'ring', say: 'Tilda is gone. Her notebook says: finish the machine.' },
  { until: 'watch', say: 'Find Tilda. Find the child whose sock you have, too: whoever has seen the one may have seen the other.' },
  { until: 'hello', say: 'Both of them went outward. Follow them, past Jupiter, as far as the ship goes.' },
  { until: 'fold', say: 'Next stop Proxima, she wrote. That is another star. Get the ship there.' },
  { until: 'awake', say: 'Ask wherever a lamp is lit. And Tilda’s notebook says that blue won’t get you to her.' },
  { until: 'slow', say: 'The ship with the guards went on, and so did the child. Stay behind them.' },
  { until: 'edge', say: 'Take the long way, to the end of everything.' },
  { until: 'chair', say: 'Tilda is behind the fence, and no color you have goes there. Hear what the ones out there have to say about it.' },
]
export const soFar = (s: Pick<Story, 'done'>) => BEATS.filter((b) => past(s, b.after)).map((b) => b.say)
/** Once there is nothing left to be after: what is still to come. */
export const LAST = 'Tilda is past the edge, and one color is missing. That part is still being written.'
export const aim = (s: Pick<Story, 'done'>) => AIMS.find((a) => !past(s, a.until))?.say ?? LAST
