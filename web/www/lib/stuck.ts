/**
 * For whoever is stuck: a question for each spot where people are, and what helps, a little more with each line. The first is a nudge, the last is the answer.
 * The episodes have the names that they have in the game, and a test over there sees to it (web/play/src/rules/tests/stuck.test.ts).
 *
 * docs/story.md says what the site must never tell. A hint is about how to do something, and not about what it means: whoever reads one still has the scene before them.
 */
export type Stuck = { ask: string; hints: string[] }
export const HELP: { act: string; episodes: { name: string; all: Stuck[] }[] }[] = [
  { act: 'Home', episodes: [
    { name: 'An ordinary day', all: [
      { ask: 'I can’t find the last dish, or the last sock', hints: ['Look where people sit, and not where things belong: next to the sofa, the bed, the desk.', 'Press M. What you are after is marked on the map.'] },
      { ask: 'Where does the trash go?', hints: ['Not into another room.', 'Take the bag out of the kitchen. The bin is outside, in front of the house.'] },
    ] },
    { name: 'Unstable connection', all: [
      { ask: 'The router does nothing', hints: ['It wants what every router wants.', 'Turn it off, and then on again. So use it twice.'] },
      { ask: 'What else is supposed to be online?', hints: ['Everything in a house has an opinion these days.', 'Use anything that has a plug or a screen. One of them is enough. Then do what they all say.'] },
    ] },
    { name: 'The leaf blower', all: [
      { ask: 'Where is my rake?', hints: ['Where you keep your tools. Some people have a garage for that, some a shed, and some a corner.', 'Press M. It is marked. And hang it up again afterwards.'] },
      { ask: 'The leaf blower runs, and now what?', hints: ['It does. Listen to it: it hums a hair flat.', 'Open it up, and turn the screw three times: too far, back a little, and then a hair more.'] },
      { ask: 'Where do I put the hatch?', hints: ['Wherever you like. It goes with you when you move.', 'At home, press K, point at a free bit of floor or lawn, and click.'] },
    ] },
    { name: 'Tourist information', all: [
      { ask: 'I can’t find the Bureau', hints: ['You have driven past it. It is under something everybody drives past.', 'Go into any gas station. The door behind the coolers says STAFF ONLY, and now it opens. The stairs go down.'] },
      { ask: 'What does the clerk want from me?', hints: ['Nothing. You want something from the clerk.', 'Ask for the other sock. Then have a look at what is behind the counter.'] },
    ] },
    { name: 'Lost and Found', all: [
      { ask: 'I have asked about the sock. And now?', hints: ['There is a door for that, and it is open now.', 'In the Bureau, behind the counter: go through the closet with the mop, into the blue one.'] },
      { ask: 'I am in there, and where is my sock?', hints: ['You have one of the two. It knows more than you do.', 'Hold the sock, and go where it pulls. It pulls harder as you get closer. Do that three times.'] },
    ] },
    { name: 'Two of a kind', all: [
      { ask: 'Where is Tilda?', hints: ['Where one makes things.', 'Down in your lab, at the workbench.'] },
      { ask: 'My portal gun doesn’t go anywhere', hints: ['It only knows places that know you.', 'A gate has to have stamped your hand. The Bureau under your gas station has. Press M, pick it, and shoot at a wall.'] },
    ] },
  ] },
  { act: 'The world', episodes: [
    { name: 'Thin spots', all: [
      { ask: 'What do I do with the notebook?', hints: ['Everybody noticed something true, and explained it wrong. Look for two pages about the same thing.', 'Two of them are about the same sound. Two are about odd things that happen in odd places. Two are about being connected without anything in between.', 'Your page about the large machine goes with Tilda’s about blue doors. Gus and the warm mail go with the keeper. The clerk’s “two ends and no middle” goes with your two socks.'] },
      { ask: 'The loud spot: the strands', hints: ['Join each strand to the socket of its own color.', 'One of the strands is on the phone. Let it finish, and do that one last.'] },
      { ask: 'The wet spot: the needle', hints: ['Each valve moves the needle by a different amount. Try them one at a time, and remember.', 'Get the needle into the green, and leave it there for six seconds. When something swims through the pipe, wait. Don’t chase it.'] },
      { ask: 'The hot spot: the breakers', hints: ['They hum, and not equally loud.', 'Always throw the quietest one. After each, all the others change, so listen again. You have 24 seconds.'] },
    ] },
    { name: 'The good buildings', all: [
      { ask: 'How do I get to the capital?', hints: ['You have seen the way already. It was behind somebody.', 'Go through the blue door behind the counter at your Bureau.'] },
      { ask: 'The red castle: where is the Office?', hints: ['One of the sheets in the great hall is not there for the dust.', 'Nobody goes near wet paint. Look at the far end of the hall.'] },
      { ask: 'The guard in the corridor sees me', hints: ['The guard walks up and down, and only looks ahead.', 'Let the guard go by, and get to the closet door while you see their back.'] },
      { ask: 'Who knows how the gate works?', hints: ['Nobody. The point is to let each of them notice.', 'Ask Openings whether Glass ever told them, Glass whether they have seen the diagrams, and tell Stones that you have just been to Openings.'] },
    ] },
    { name: 'A very polite burglary', all: [
      { ask: 'The archivist won’t take the gloves off', hints: ['They would, if the gloves were about to be ruined.', 'Something at the party melts.', 'Bring the red candle. It makes fine sealing wax.'] },
      { ask: 'The guard doesn’t let me through', hints: ['There are three ways: talk, dress up, or wait.', 'Tell the guard the truth: that there is something behind it, and that you will bring it back. Or put on the guide’s cap. Or slip through while the guard is looking at the shrimp.'] },
      { ask: 'The door wants a date', hints: ['Not the one that everybody knows. Read the plaque next to the case.', 'On the fourth of July they only agreed on the words. When did they sign? Month first, then day.', '0802.'] },
      { ask: 'There is something on the back of the slip, and I can’t see it', hints: ['Something sour. The kitchen is across the hall.', 'Pickles or lemons. After that it has to be warm, and warm isn’t hot.', 'The plate warmer. Not the oven.'] },
      { ask: 'How do I get out of the gift shop?', hints: ['What does one do in a shop?', 'Pay for it. Then go behind the postcards and shoot a blue door home, or walk past the guard, very slowly.'] },
      { ask: 'Philadelphia: which stone?', hints: ['Let the clock strike once for every colony.', 'Turn it on, hour by hour, until it strikes thirteen. Then lift the stone that the tip of the shadow touches.'] },
      { ask: 'The library: which figure?', hints: ['Lay the slip under all three lamps, and read the three lines one after the other.', 'Ask the one who carries the earth in one hand.', 'Science. And at the round desk: stone. A mountain doesn’t burn.'] },
    ] },
    { name: 'Four opinions', all: [
      { ask: 'What do the heads want to hear?', hints: ['Each of them was somebody. Answer that one, and not all four. Three are enough.', 'The first cares about giving things back, the second about whether it is finished, the third about adventure, and the last about whom it is for.', 'You left the big one where it was, and will bring the small one back. It isn’t finished, it says “all”. Nobody got hurt, and there were stairs. It is for the people who come after.'] },
      { ask: 'Which counter takes the slip?', hints: ['It says what it is, in the corner.', 'COPY NINE. So: Copies.'] },
    ] },
    { name: 'The tower that stayed', all: [
      { ask: 'Why was it allowed to stay?', hints: ['Being pretty wasn’t enough.', 'It was useful. It is a very good antenna.'] },
      { ask: 'How do I get up there?', hints: ['Not by the stairs, unless you want to. Somebody has hung up something of their own.', 'In the middle, between the four feet, hangs a hoist. Pull its lever. It goes once you have told them why the tower may stay.'] },
      { ask: 'The receiver only crackles', hints: ['Turn it one step at a time. It tells you when there is something behind the crackle.', 'It is a bit past the middle.'] },
      { ask: 'And now?', hints: ['Somebody would like to know whether you want company. There is no wrong answer, and no hurry.', 'Sit down on the bench by the rail, on the side with the river.'] },
    ] },
    { name: 'The bottom of the harbor', all: [
      { ask: 'The mirrors', hints: ['One after the other, from the light inward. Turn the first until the next one lights up.', 'The third one sends it through the door in the rock. Then read the jar that the light falls on.'] },
      { ask: 'What is wrong with it?', hints: ['You have two now. Hold one next to the other.', 'Show both of them to the librarian. They don’t say the same.'] },
    ] },
    { name: 'Two stolen seconds', all: [
      { ask: 'How many pennies?', hints: ['Each one gives back two fifths of a second, and two seconds are missing.', 'Five.'] },
      { ask: 'Stonehenge: where do I look?', hints: ['Stand in the middle, and look for where the sun comes up on the longest day.', 'One stone stands by itself, outside the ring, past the way in. Look at that one.'] },
    ] },
    { name: 'The copy', all: [
      { ask: 'The clerk in Tokyo is offended', hints: ['With reason. Don’t explain it, and don’t say copy.', 'Say that you are sorry, that it is a tower of its own, and that you should have come and looked.'] },
      { ask: 'I can’t sing it back', hints: ['Listen to all of it first. It repeats as often as you like.', 'It has five notes. Start on the third pipe from the left: 3, 1, 4, 2, 3.'] },
    ] },
    { name: 'Gate fifty-two', all: [
      { ask: 'Which arch is it?', hints: ['L is fifty, X is ten, V is five, I is one.', 'LII. It is on the tall side, and it wasn’t written as LI plus anything fancy.'] },
      { ask: 'And block seven?', hints: ['V, and two more.', 'VII, in the lowest row.'] },
    ] },
    { name: 'The souvenir', all: [
      { ask: 'Where does the stone go?', hints: ['It is long and flat, and it is missing a corner. So somewhere there is a corner without a stone.', 'The gap on the right, seen from the visitor: long, flat, and one corner of it is full.'] },
      { ask: 'Who built them?', hints: ['Not lasers.', 'People, who were paid in bread and beer.'] },
    ] },
    { name: 'Hands', all: [
      { ask: 'It is too dark, or too bright', hints: ['They were painted by a very small light.', 'Turn off all of yours but the smallest one. Then go close to the wall.'] },
      { ask: 'Who else has been here?', hints: ['Look at the picture first. Then look under it.', 'Eight small marks, in a row. One of them is a year.'] },
    ] },
    { name: 'One orange', all: [
      { ask: 'The pieces don’t fit', hints: ['You are trying it flat.', 'All of them are cut from the same ball. Put them together round.'] },
    ] },
    { name: 'To whom it may concern', all: [
      { ask: 'The table always falls over', hints: ['Nobody can go first.', 'So everybody goes at once. Count to three.'] },
      { ask: 'Where is the last screw?', hints: ['Somebody small has it, and doesn’t like to be chased.', 'Sit down on the crate, and wait.'] },
      { ask: 'What goes into the three gaps?', hints: ['Everybody has to be able to say yes, also those who aren’t sure that theirs is the original.', 'Nobody lends an original for good, and nobody wants to go first.', '“We lend what we have, all at the same moment, until lunch.”'] },
      { ask: 'The headset', hints: ['The card explains eleven channels.', 'Turn it to twelve.'] },
    ] },
    { name: 'The last pin', all: [
      { ask: 'The countdown starts over every time', hints: ['Don’t follow the needle with your finger. Count along with it.', 'Press just as it points straight up. Three times in a row.'] },
    ] },
  ] },
  { act: 'The moon', episodes: [
    { name: 'Somebody else’s rocket', all: [
      { ask: 'I am not on the list', hints: ['Nobody checks somebody who is in trouble, or who carries something heavy.', 'Ask for the restroom. If you end up in the suits, you have gone too far.'] },
      { ask: 'None of the suits fit', hints: ['Try all of them on. It says inside what is wrong with each.', 'The third one from the left.'] },
      { ask: 'When do I let go of a stage?', hints: ['Not before the light.', 'As soon as the light comes on. Too early does no harm.'] },
      { ask: 'The door frame on the moon is dead', hints: ['Is it plugged in?', 'Follow the cable to the rock, dig the plug out of the dust, and push it back in.'] },
    ] },
    { name: 'The ship', all: [
      { ask: 'Things that could be a ship?', hints: ['Look at the outside of the house as well. What is round, hollow or shiny?', 'The trash can is one of them. The map marks the others.'] },
      { ask: 'Where are hubcaps?', hints: ['Where they always are.', 'Along your street, at the curb.'] },
      { ask: 'The door to the moon keeps falling shut', hints: ['The gate up there has worn out its stone. A ship has just dug up the ground for you.', 'Three blue ones lie along the skid mark. One half goes to the top of the gate on the moon, the other into Tilda’s door, outside your house.'] },
      { ask: 'The mine doesn’t run', hints: ['Follow the rails. They begin at the skid mark that the ship left.', 'Drill, cart and press, in that order. Metal and rock are in the stones around it, crystal is in the large ones. Then hook up the line home.'] },
    ] },
    { name: 'Something alive', all: [
      { ask: 'What counts as leaves?', hints: ['What you would put into a salad.', 'Lettuce, spinach, chard, kale, basil or parsley. Water them, and come back in a few minutes.'] },
      { ask: 'What is she good for?', hints: ['Not for a door. Not by herself.', 'Feed her, be nice to her, and go on with the story. There will be a glass.'] },
    ] },
    { name: 'Miles and miles', all: [
      { ask: 'I can’t find all the maps', hints: ['There is no wind up there. They can’t have gone far.', 'Walk around the car in a widening circle. There are four.'] },
      { ask: 'My ball only goes a few yards', hints: ['There is very little up there that would hold it back. Aim higher than you would at home.', 'About halfway up, and hold the swing longer.'] },
    ] },
    { name: 'The car nobody could find', all: [
      { ask: 'The flash never comes back', hints: ['It does, but the way is long. Dust the mirror off first.', 'Send it, count two and a half seconds, and press again.'] },
    ] },
    { name: 'The wrong side', all: [
      { ask: 'Every channel has something on it', hints: ['You aren’t looking for a sound.', 'Turn it on until it gets quieter, and keep going the same way. It is well past the middle.'] },
    ] },
    { name: 'The Layover', all: [
      { ask: 'I don’t understand a word', hints: ['You have brought something for that.', 'Ring the bell at the counter under the large board, and hold out your headset.'] },
      { ask: 'The cleaners won’t let me pass', hints: ['They only throw out who isn’t a guest.', 'Find something on board that says you are one. Or aim for the eye. They only have the one.'] },
    ] },
    { name: 'The lab', all: [
      { ask: 'Where do I even start?', hints: ['Go out to the front of your house, and look at the fence.', 'Something shiny hangs there. Take it down, and look under it.'] },
      { ask: 'It opens, and falls shut again', hints: ['You had a door like that before.', 'Up there are two claws, and nothing between them. You found three blue stones on the moon, and one of them is still whole.'] },
      { ask: 'The range: blue and yellow don’t do much', hints: ['That is right. It isn’t your fault.', 'It is only nearly green. Something is missing, and you will know it when you have it. Go on with the story.'] },
    ] },
  ] },
  { act: 'The neighbors', episodes: [
    { name: 'Full of robots', all: [
      { ask: 'The dish: where is the earth?', hints: ['It looks at the ground. Turn it a little at a time, and listen.', 'When it crackles you are nearly there. It is a bit past the middle.'] },
    ] },
    { name: 'The oven', all: [
      { ask: 'I am too slow', hints: ['Look first, and run second. The ship is a good place to look from.', 'Four things lie around the lander. Go around it once, in a circle, and don’t come back for any.'] },
    ] },
    { name: 'Downstairs', all: [
      { ask: 'What do I put into the funnel?', hints: ['It doesn’t want something expensive.', 'Something that you would rather keep. Whatever it is, you won’t get it back.'] },
      { ask: 'My number never comes up', hints: ['There are three ways around a line.', 'Swap numbers with whoever is next. Or copy the 83 off the board. Or answer the telephone in the wood, and say that you are calling back.'] },
      { ask: 'The pages of my file argue with me', hints: ['Don’t argue. It is all true.', 'It was you. You took it, and it goes back. And you wanted to know what was behind them.'] },
      { ask: 'What does the window want?', hints: ['Nobody there dares to do it.', 'Offer to stamp it yourself.'] },
      { ask: 'What is a true purple?', hints: ['Make a plain one first, and keep some.', 'Red, blue, and some of the old purple: three taps at once. That is how sourdough works.'] },
    ] },
    { name: 'A smaller trash can', all: [
      { ask: 'The ship turns around behind Mars', hints: ['It has had enough. That was the point of trying.', 'It needs a second burner. [All about the fuels](/guide/fuels).'] },
    ] },
    { name: 'Walking with the evening', all: [
      { ask: 'I keep losing them', hints: ['They can’t stop. You can’t either.', 'Walk next to them, not behind them, for most of a minute.'] },
    ] },
    { name: 'Still lit', all: [
      { ask: 'A hundred and nine million lines?', hints: ['You only need days that you know.', 'Find three of them, then look for somebody small. The newest line is at the very end.'] },
    ] },
    { name: 'All the way down', all: [
      { ask: 'How deep is deep enough?', hints: ['Until something stops you. There is no floor.', 'Point the ship straight down, and stay with it until the panel says so. Then climb out again. After that Saturn: between the planet and its rings, not through them.'] },
    ] },
    { name: 'Still a planet', all: [
      { ask: 'Neither of the two boxes is right', hints: ['Who says that there are only two?', 'Draw a third box, and write PLUTO.'] },
    ] },
    { name: 'Fifty-five hellos', all: [
      { ask: 'I can’t catch it', hints: ['It has been on its way since 1977.', 'Pick Voyager 1 on your map, set a course, and let the ship do it.'] },
    ] },
  ] },
  { act: 'The stars', episodes: [
    { name: 'Creases', all: [
      { ask: 'What makes the next star come closer?', hints: ['Something very cold, and something very hot.', 'Ice from Pluto and embers from Mercury. [All about the fuels](/guide/fuels).'] },
      { ask: 'The seven worlds: how often?', hints: ['Listen to the first two. While the one goes around eight times, the other is a little slower.', 'Five times.'] },
    ] },
    { name: 'Your own green', all: [
      { ask: 'Blue and yellow are still only nearly green', hints: ['What is there in your lab that is yellow, and awake?', 'A clean glass, some blue, and then a spoonful of Mother.'] },
      { ask: 'The other shades', hints: ['Neighbors on the rainbow go together. Opposites make mud.', 'Green and yellow. Green and blue. Red with orange or purple. Then orange with yellow, or purple with blue.'] },
    ] },
    { name: 'A second front door', all: [
      { ask: 'I can’t put the dome up', hints: ['Not everything out there has a floor.', 'Make the folding base at your workbench, land on a world with some flat ground, and press K.'] },
    ] },
    { name: 'The pillars', all: [
      { ask: 'I only see dust', hints: ['You are looking with the wrong eye.', 'Make the ember eye at your workbench, and press Z when you are there. O shows you the real picture.'] },
      { ask: 'How many rings are there?', hints: ['More than you see at first. They are thin.', 'About ten.'] },
    ] },
    { name: 'The slow table', all: [
      { ask: 'What do I do at the hole?', hints: ['Get closer than feels right. The clock tells you how you are doing.', 'Until a day of yours is a day and a half at home. Then put down at the diner. You have something of theirs in your pocket, and it goes on table four.'] },
    ] },
    { name: 'The wheel', all: [
      { ask: 'I can’t find any oddium', hints: ['It lies in large stones, and never around our own sun.', 'Turn your scanner on, on a world of another star. [All about the fuels](/guide/fuels).'] },
    ] },
    { name: 'The end of the road', all: [
      { ask: 'I just keep flying', hints: ['So has everybody else. Two people in your notebook have noticed.', 'Pin the mechanic’s page to the captain’s. Then fly straight on, and don’t turn, whatever you see.'] },
    ] },
  ] },
  { act: 'Next door', episodes: [
    { name: 'Next, please', all: [
      { ask: 'Three gaps again', hints: ['You have written that sentence before.', 'Only the beginning is another one. Not who began it, and not that you are sorry. What does one say when one owes something?'] },
    ] },
    { name: 'Do not descale', all: [
      { ask: 'The tubes never stay where I leave them', hints: ['No two of them run alike. The note on each tap says how.', 'Shut the orange one a little late, as it climbs back up, and the green one a little early. Look at the yellow one, or it stops.', 'The purple one boils off by itself. Do it last. And whoever took too much gets it back.'] },
      { ask: 'Which one do I let out?', hints: ['One of them wants to be more than the others. Look into the round window.', 'It is red. It usually is.'] },
    ] },
    { name: 'Allhours', all: [
      { ask: 'The fence still turns me around', hints: ['You don’t have to fly through it. Something in your gun has stopped rattling.', 'Fly at it as before. When the ship stops in front of it, press E.'] },
    ] },
    { name: 'Everybody knows this one', all: [
      { ask: 'Whom do I ask?', hints: ['Not three people in the same street. They all know the same.', 'The city has three hours: midnight, morning, and the end of August. One in each.'] },
      { ask: 'Two notes, and nobody says which', hints: ['You have hummed them before, at a gate that somebody had been watching for a very long time.', 'The first one is high, and the second is low. They are the first two of the song.'] },
    ] },
    { name: 'After you', all: [
      { ask: 'The handle doesn’t turn', hints: ['It is an old handle, and there is somebody on the other side of it.', 'Press E, and wait until it has come to rest before you do it again. Whoever hurries gives somebody a fright.'] },
      { ask: 'Can one knock?', hints: ['One can say so.', 'It comes to the same. It isn’t your door.'] },
    ] },
    { name: 'The same room', all: [
      { ask: 'Everybody is talking, and nothing happens', hints: ['It is your turn. Somebody is looking at you.', 'Sit down at the table. Your chair is the free one, and most of it goes on from there.'] },
      { ask: 'The stove isn’t happy with my salt', hints: ['There is more than one kind in your pockets. Keep emptying them.', 'The plainest one, last.'] },
      { ask: 'There is still a small lamp on', hints: ['There are four: on both tables, and at two walls.', 'The large one in the window isn’t one of them. Leave that.'] },
    ] },
  ] },
  { act: 'On the side', episodes: [
    { name: 'The pointy bit', all: [
      { ask: 'Somebody always sees me at the winch', hints: ['They walk up and down. They can’t look both ways.', 'Turn it while they walk away from you, and stop as soon as they come back.'] },
    ] },
    { name: 'Size 879', all: [
      { ask: 'What color goes with her?', hints: ['Not what she looks like today. What is she made of?', 'Copper. So as brown as a new penny.'] },
    ] },
    { name: 'Bus number 78', all: [
      { ask: 'I never make it across', hints: ['Too early is as bad as too late. Watch the needle go around once.', 'Press just as it is up at zero.'] },
    ] },
    { name: 'Still wet', all: [
      { ask: 'Which sample is it?', hints: ['It isn’t gold, whatever the name says. Look at the bridge.', 'The orange that is nearly red.'] },
    ] },
    { name: 'The family photo', all: [
      { ask: 'Where do the stones go?', hints: ['Around what you have found, so that it has some shade.', 'Three spots, a few steps from the photo.'] },
    ] },
    { name: 'At the same time', all: [
      { ask: 'What am I waiting for?', hints: ['Nothing. Let go of both, and watch.', 'They land together. That is all of it, and it is still good.'] },
    ] },
    { name: 'Many happy returns', all: [
      { ask: 'I can’t get the tune right', hints: ['It only has four notes, and one of them comes three times at the start.', 'Listen as often as you like. Low, low, a bit higher, low again, the highest, and the one below that.'] },
    ] },
    { name: 'Sorry again', all: [
      { ask: 'What should I be forgiven for?', hints: ['It doesn’t matter. They are very generous.', 'Look for somebody who is saying sorry to somebody else, and get in line.'] },
    ] },
    { name: 'Nice', all: [
      { ask: 'What do I do with the chair?', hints: ['What one does with a chair.', 'Sit down.'] },
    ] },
  ] },
]
