# Roadmap

What we are still working towards, and nothing else. What is built is described in [what is in the game](docs/features.md): once something here is done, it leaves this list and moves there, in the same piece of work. Keep it true: move what turned out to be wrong.

[Right now](#right-now) · [Homes](#homes) · [The story](#the-story) · [Comics and lore](#comics-and-lore) · [The earth](#the-earth) · [Towns and shops](#towns-and-shops) · [Famous places](#famous-places) · [Space and universes](#space-and-universes) · [People](#people) · [Together](#together) · [Accounts and hosting](#accounts-and-hosting) · [Speed and quality](#speed-and-quality) · [Known to be rough](#known-to-be-rough)

## What this is meant to be

- **One world with no seams.** From a sink in a kitchen to another planet, without a loading screen. Nothing blinks, shimmers, bends or disappears while it loads; what is not there yet is hidden or comes softly.
- **The real earth.** Real streets, hills, trees, lots and weather, wherever there is open data. A portal always lets one out on ground one can stand on.
- **The look:** somewhere between a wacky TV cartoon, hand-painted fantasy, a comic book and plain 3D ([how](docs/look.md)). Flat clean colors, even ink, crisp shadows in a deeper shade of the same color with a few printed dots, fat painted clouds, round trees. Enough detail to tell what things are, and cheap to draw. Own designs only: a nod to a show is fine, its characters and props are not.
- **A home is a real home.** The one you start in has to feel like being in it, whether it is a starter or your own, uploaded ([homes](docs/homes.md)). All others may be normalized the way The Sims does it, but every one should let you in, and remember what you did there.
- **It is yours.** Land, houses and looks belong to accounts and keep working when the official server is gone. Servers are a bonus.
- **The story is one journey outward:** home, the world, the moon, the neighbors, beyond. The home it begins in turns into a lab on the way. Each step is the reason for the next one: a portal that a person can carry, what it is wanted for, a neighbor who is taken for it, and the way to her and back ([the whole journey](docs/progression.md#the-whole-journey), on one page). Out there everybody knows one color, and one finds the others by mixing. Everything it needs is in every home, not just the first.
- **The server decides.** It holds the lots, the houses, the money and what one has. The browser draws, and says what one would like to do.
- **People have a purpose:** needs, jobs at real places, plans, opinions.

### Decided, and to be kept

- **First person comes first.** On foot one sees one's own hands, so that is the view that has to be the best, and the one that films of the game show. Whatever somebody holds is held: by fingers around it, from every side.
- **Living beings lead.** Most peoples are almost people, with one thing about them taken all the way; then folk out of a fairy tale with a job, animals, and bodies that are like no other. Objects with a face stay as the one in ten that is funny because the others aren't.
- **Nobody waits for the best moments.** A place that a quest leads to comes with the server: its streets, houses, trees, water and hills lie in `content/places` (`make places`), and what is seen of it from above is fetched before anybody goes there. Such a place is made, not only drawn from the map: something to walk into, and one moment to remember.
- **The first trip to the moon is somebody else's rocket,** and until the Layover nobody has said "alien".
- **Everything one hears is made on the spot,** and nothing is a recording.
- **One game, in the browser and as [a desktop app](docs/desktop.md)** (the user, 2027-01-01). Everything is built once, in TypeScript, and both show it. The app is for playing and never runs a server: as with Minecraft, whoever wants one of their own sets it up, on an old computer or a rented one, and joins it from the list. Next for it: an installer. It gets no renderer of its own in Rust (wgpu): that was [measured](docs/desktop.md#whether-to-draw-it-without-a-browser), and our own code is what there is to win. Three.js stays until there is a compelling reason against it. [Steam](docs/desktop.md#on-steam) doesn't have to wait for that. No Electron, and no Godot, as that would be a second game

## Right now

As of December 31, 2026. Game and site are online with sign-ups closed. The code is public, as one first commit.

**Being worked on:**

- **Real buildings:** the shapes are there, out of public laser scans, for every city in the United States. Roofs have their real color, read from public pictures from the air. Next they get faces: landmark by landmark from open photos, starting with some 50 in downtown Salt Lake City (18 are done) ([the plan](docs/real-buildings.md))
- **The last chapters get more drama.** The main story is told in quests, and nothing in it may feel like an achievement: "fly there, look, tick it off" goes, or moves to the achievements. The order, chosen by the user on 2027-01-01: the ending, which is there; play through all of it from the first morning on and mend what is found, then [a chase through chapters four and five](docs/progression.md#act-four-the-neighbors), then the other universes
- **The chapters after the first.** [Chapter one](docs/progression.md#act-one-home) is played through and finished; the others can be played as far as they go, and say that they are being worked on. Then come the [five episodes in the other universes](docs/progression.md#act-six-next-door), more easter eggs (own jokes only), and little surprises between the chores of the first morning, which is the slowest part of the game
- **The game follows [the story](docs/story.md) of 2026-12-29.** Lore, site and plan do. So do the quests of the main road, to its end. What is off it may still say otherwise
- **Comics:** all eleven are redrawn to the same story, open like a book, and can be read on the site and in the game. Next: somebody who has never heard of any of it reads them
- **What each door does differently,** in the game as it is [written](docs/progression.md#what-the-colors-mean): mud spits one out of the nearest damp thing, brown until washed, with footprints
- **Gold in the ring.** The ring already runs on [what you mix](docs/progression.md#the-tubes), and asks where to as you walk in. With gold in it, it stays gold and goes to everywhere you have been.
- **Phillip, the black hole:** the only one that is outside of every universe ([what it is](docs/worlds.md#the-black-hole)). The site has it, the game not yet. It needs a dark body past the edge (`rules/space/beyond.ts`), drawn only between the universes (`game/voyage.ts` picks the nearest of the two there are), a place on the star chart, and a fall that ends somewhere else than the others
- **Things one did coming back later:** the sound left on Voyager 1 is heard again out at the edge, which needs one saved answer. And Tilda's watch showing the way to an evening
- **The last of the Ollum:** the six with a color, and Still, who has none and is left at the end to [talk about it](docs/story.md#who-made-the-bridge). With it comes a last comic: how thousands of them walked off, and where they are. Nothing says before that that they are asleep

**After that, in this order:**

1. Look at all of it in the real build, moving. Not seen there yet: the Vatican, Milan, Florence and the ruins of the Forum, the launch from start to landing, two players at once, the light theme, reduced motion, the game on a phone
2. Pictures for the site that are still missing: Rome instead of the skyscraper for "All of the earth", the rover, a lab room for the black door
3. The [speed and memory pass](#speed-and-quality), on a computer that does nothing else
4. The user walks through the site and the game; what they find comes first

**Only a person can do these:** have a lawyer read the [terms](https://flagon.io/terms) and [privacy policy](https://flagon.io/privacy), which are Flagon's for all that it makes and are kept there, and give the site an address for letters (`CONTACT_EMAIL`); make a key for donations and switch on Stripe's customer portal ([what for](docs/server.md#donations)); try a real controller; listen to the launch, the bars and the coffee machines, which nobody has heard yet; decide on our own copy of the map, some $10 a month ([why](docs/server.md#where-the-map-comes-from)).

## Homes

- [ ] **An editor that can build any real home,** in work. Far past The Sims: take hold of any wall, corner or roof, and what is attached follows. The form is there, and the starters come out of it the same ([homes](docs/homes.md#the-form)); walls, rooms, openings, walks, roofs, floors, stairs, porches, boards, paint for each side of a wall, fences, plants and more buildings can be edited, and rooms and buildings copied and mirrored, and a floor plan can lie under the drawing. Next: a third storey, balconies and decks that hang on no door, and moving the first house on its lot. File, editor and AI share one form and one list of operations, so an uploaded home can be edited whole, and anybody could build the same one by hand ([how](docs/bring-your-home.md#the-editor))
- [ ] **What walks still lack:** the driveway and garage doors to hang on, and walks for the houses next door ([more](docs/bring-your-home.md#walks))
- [ ] **Big things for the house, what is left:** the price tags and the bar to pay with are made (`ui/editor/Goods.tsx`) and go into the Editor, the lab and *Make this my home*; then one whole purchase has to be looked at. The jukebox, the record player, the fountain, the hoop and the pool table don't do anything yet, and nobody has looked at the others being used
- [ ] **What the starter homes still lack:** inner doors and window frames in the materials of the house, a glass pane in the front door, lamps on tables that light up, and stairs whose woodwork follows them in the Editor
- [ ] **Homes as something people bring** ([the plan](docs/bring-your-home.md)). Address, lot, upload, starters and the open format are there. Still to come: handing a home that an admin put on a free lot over to whoever lives there, telling somebody that an admin changed their home, and a shed of the map that is left on such a lot where the edge of a map tile runs through it (`unders` in `internal/world/tile.go` only knows the lots of its own tile)
- [ ] **Buildings people bring, what is left** ([the plan](docs/bring-a-building.md#what-comes-next)). Players bring them in Explore, and an admin lets them in. Next: reading them by tile, plainer ones for afar, letting them in on a server without the console, and packs, so that whole cities go from server to server: servers copy from them, players never talk to them
- [ ] **The console, what is left:** it shows reports, players, lots, buildings, and the models of players and of ours. Before sign-ups open it also needs what [exoverse.io/takedown](https://exoverse.io/takedown) promises: whoever finds something offensive or their own work here can have it taken down. Taking a model out and bringing it back is built; the cases and their letters are not ([how](docs/sudo.md#take-it-down)). Flagon, Inc. has to name an agent at the U.S. Copyright Office for that
- [ ] **Homes in the rest of the world,** one country after the other: its lots, how its addresses are written, houses that look like they do there
- [ ] **Lot records.** Whose a lot is and who built the house on it are known. Still open: who worked on it last and when, and how sure we are of it: guessed from the map, placed from satellite photos by an agent, or checked by a person. Credit and license for every model somebody uploads. On the sign, the card and the map
- [ ] **Claims run out.** After some months away, somebody else who asks for the lot makes the server write to its owner, who has some time to answer. After much longer they can just take it. Coming back doesn’t take it back. Needs an address for every account, and a service that sends mail
- [ ] A home that says itself what its walls and roof are of. For now that goes by its colors
- [ ] **The first house, room by room,** against the photos: meter boxes, the planter, bars in the arched windows
- [ ] Lamps inside the houses one can enter

## The story

[Progression](docs/progression.md) is the whole plan, and says what each part needs.

- [ ] **Somebody who has never seen the game plays chapter one,** and we watch the clock: it is meant to take about 25 minutes, and has to have been played on a phone as well. Played through on a keyboard on 2027-01-01
- [ ] **The episodes that are left,** 10 of 69, [in this order](docs/progression.md#what-is-missing-and-in-which-order), where it also says what each needs. The main road doesn't wait for any of them. Those marked * are finished as text:
  1. The wrong door\*
  2. Two doors that should have stayed shut\*
  3. **The other universes,** an episode each: Phillip and the dark in between, Zorbo Plaza, Sugarfall, the First Draft, and an earth without the wheel
  4. Upstairs
  5. Under the ice (Titan and Enceladus)
  6. A fair contest
- [ ] **Play the main road from end to end,** as a player and not in pieces. Each quest has been looked at by itself. To listen for: the song on the stage, the hum that stops, and how long the flight to the fence feels the second time
- [ ] [Three places that hold a copy](docs/progression.md#places-to-build-in-order-of-worth): Q'eswachaka, Salisbury, Uruk. Their quests are written (`src/rules/story/trail.ts`), and until a place stands its keeper has only written. Nothing waits for them: each would be one more visit
- [ ] **Alexandria** stands. To do: listen to it under water, and play it with a friend: each has mirrors of their own so far, and a friend under water stands upright instead of swimming
- [ ] **The cave on Sulawesi** stands. To do: listen to the drops, and let a friend in the dark room be as dark as the room is
- [ ] **Putting up the hall in Antarctica together:** so far everybody builds their own, and friends next to each other don't see the same walls ([what is planned](docs/progression.md#the-first-summit-beat-by-beat))
- [ ] [The house upstairs](docs/progression.md#the-house-upstairs): the Acropolis in Athens, as it is and as it was, and by the gods' own magic the stairs up to a universe for what people have made up; [Valhalla](docs/progression.md#valhalla), four rigged contests with Thor in a hall of giants, and a tree that shows how all universes hang together. Designed, not begun
- [ ] **[The wrong door](docs/progression.md#the-ward-written-out).** Tainted green as a chapter: a hospital for doors, the blaster, and something one needs from there. The place and its quest are in the code and switched off (`BUILT.ward` in `web/play/src/rules/story/journey.ts`). Before it goes on: its words have to follow [the story](docs/story.md), and it has to be played by controller, by touch, with reduced motion, and with a fall that begins on the earth
- [ ] **Nobody hands out the recipe for green:** [people who each know one piece](docs/progression.md#how-one-finds-things-out), and a notebook in which the player puts the pieces together
- [ ] **The doors.** What stands between the workbench and a door of one's own is there: the closet to the Lost and Found, the taps, the Layover, the lab with the Ring, and a ship to repair. What comes after it is not
- [ ] **Colors that mean something.** Mixing at the workbench is there, and so is the ring that goes where its color says: blue to the moon, red Downstairs ([what each one means](docs/progression.md#what-the-colors-mean)). Next, gold in the ring, which lets one choose. Drops that change the next door, tainted green that leads to odd places, and gold for what lies past the edge. In the code colors are still bought by recipe (`fluids.ts`)
- [ ] **Portals that others can use.** The portal gun shoots one that stays open for about a minute, whether its maker goes through or not. So far only the maker sees it; others who are around should see it, and get through
- [ ] **Mother,** a living culture, like sourdough, for the machine in the lab, out of three things one grows. The jar and the first of them (leaves) are there. Next: something pale from under a lamp, something from another world, and three feedings until she has risen
- [ ] Feeding and growing in the lab, counted by the server like the garden
- [ ] **The lab, what is still weak:** the wall behind the landing is bare, the same flags and pots come back on the shelf of finds, and its rooms are plainer than the hall. The dock has nothing to do in it but ring a bell until there is a ship in it
- [ ] **More rooms for the lab,** and choosing what a room is for: rooms that turn into what one needs, each an experiment that runs ([the plan](docs/progression.md#the-levels-under-the-lab-new-next))
- [ ] **[Side episodes](docs/progression.md#side-episodes):** small odd stories beside the main line, for money, achievements and things one can't get elsewhere. Each is a content folder. First: *The Other Cat* and *Return to Sender*
- [ ] **More [achievements](docs/progression.md#the-long-tail):** a title over your head and in the list of people (it is on your page already). Then what needs facts from other parts of the server: friends, finds, claims and outposts. Then those of the plan that nothing counts yet, such as the longest golf shot by world, and home from Pluto without steering
- [ ] **Players' pages, what is left:** what somebody wears and flies, how they did this week and not only ever, and only friends on a list of the best. Before sign-ups open, somebody may want a page that only friends can see
- [ ] [Every place of the story is made](docs/progression.md#every-place-of-the-story-is-made): map data on the server, a centerpiece, an inside, one moment
- [ ] More in the Lost and Found: what one loses turns up there, and inviting somebody in
- [ ] Rusty and wrong thin spots, and the three lines moved along when somebody moves house
- [ ] The jetpack where others can see it: friends don't see the pack on one's back or its flame yet. And a key that opens Gear
- [ ] More [seasons](docs/seasons.md): Halloween, and some that aren't ours, each with somebody who knows it. The title and the moon on April 1. Something for whoever is off earth. A switch for admins, to try one before its day

## Comics and lore

- [ ] **[The Ollum](docs/story.md#who-made-the-bridge): the first six of thousands, as large as hills, whose colors the bridge has.** One quest for each: Eventually comes first and gives purple, then Presently for yellow and By and By for orange. Soon, the blue one, is the last step of the bridge. They have to be seen from miles away and walk one step a month, by the clock of the server
- [ ] **More of the old landings:** a scrap of the bridge along the way of every quest that needs a color, an inn at the foot of Eventually, and a sixth keeper's story. What is there is in [docs/features.md](docs/features.md)
- [ ] **[Lamps as pillars of light](docs/story.md#a-lamp-across-a-planet)** over other worlds, seen through glasses of old blue glass: warm, none, or red and blinking for help
- [ ] **[The bridge between the worlds](docs/story.md#the-bridge) in the game.** The comics and the lore have it. In the game the landings and the broken stretches over them are there. It stays broken, also at the end. Missing: what is left of it in space, between the worlds.
- [ ] **More series,** as files and without code. One for each universe we have, told by somebody there: Sugarfall, the First Draft, the Long Dunes, and *Short Distances* by the Office ([ideas](docs/lore.md#which-there-are))
- [ ] A complete issue brings its cover as a poster for the wall, and a complete series a second cover. What one has opened is kept by the server, not in the browser
- [ ] **What became of Lorrimer Fairway.** His signature with a small wheel turns up on things in the game, and nobody follows it yet. One meets him in chapter five, and learns that [the gate on earth was his](docs/story.md#how-the-gate-got-here) ([what is behind it](docs/lore.md#what-became-of-lorrimer-fairway))
- [ ] **A side to lean to at the Layover** ([what it is](docs/progression.md#what-a-cold-reader-asked-for-2026-12-28))
- [ ] **Lore world by world and character by character** at `/lore` ([how it is told](docs/lore.md#how-it-is-told)). The timeline of thirteen ages, the world Vesper and Dolores are there as a first slice. Every entry in `content/lore/` is told again in plain words along the way (`make lore` checks them)
- [ ] **The Field Guide** in the game, with a page for each people and world one has met

## The earth

- [ ] Lanes to turn left, arrows, lights for people on foot, and driving on the left where they do. Street lamps still stand where we guess
- [ ] Near and far versions of the land that fade into each other: up close rock is a little warmer than on the far map, which shows on El Capitan
- [ ] **What the map knows and nobody draws yet,** most important first: ruins that are only marked by the site around them, as the great map leaves that word out and their stones look like sheds; surfaces of paths; piers that stand over the water, and not flat on it; rails on bridges; how many lanes a street has; stadiums and tanks in a shape of their own; the ice of an outdoor rink, which is only a shop next door; roofs over a sidewalk, whose posts can stand in the street, as in Shibuya; power lines; banks and cuttings; pitches with their lines

## Towns and shops

- [ ] **Shops in buildings that only bridge the ground:** their fronts go on a wall that stands on it now. Still to find is the one where it was seen, *Quintero & Oberholt Coffee*, and to look at the gift shop at the foot of a tower up close
- [ ] **Bowling, what is left** (one can play since December 2026, [how it works](docs/progression.md#bowling)):
  1. **The place:** a snack bar out of `barroom.ts`, hours of its own, and league night on one evening of the week. Your own ball can be bought, and the shoes are never quite your size
  2. **Together:** friends share a lane and take turns. It is the smallest round there is, so it is a good first test of rounds and lobbies before the universes that are games. Whoever is near sees your game already, each on a lane of their own
  3. **Off the earth:** a lane on the moon, where the pins take their time, and one at the Layover with rules that nobody explains
- [ ] **Places for cars work like it** (asked for by the user on 2026-12-28). They have fronts of their own by now, with bays and doors that roll up, but all of them are closed. What is open: to drive in; somebody in the pit, who does it while you sit in the car; a wash with brushes that one rides through. What it does for the car: clean, a new color, a horn, tires. It never breaks down or needs an oil change on its own, since that would be a chore
- [ ] **Open more shops.** Closed for now (`OPENS` in `closed.ts`): restaurants one sits down in, clothes and shoes, books, toys, flowers, furniture, phones, sports, salons, banks, hotels, gyms, and all for cars but gas and the showrooms. Each should have a room that looks like its trade before it opens. Until then a few things can't be bought on earth outside of Milan: a steak, sushi, curry, noodles, the suit of armor, the golf club
- [ ] More for the bars: a pool table one can play at
- [ ] **The map, what is left:** jobs, which have no place until one takes them; shops one has been in, which only this browser remembers
- [ ] **More to do with money.** Shops on the earth and on Exo sell things. Next: upgrades nobody needs, arcades, a casino ([the plan](docs/progression.md#money))
- [ ] **Towns, what is left:** courtyards, which are filled in; the wall colors that the map knows, which aren't used, as far and near have to match; police, fire and post, which are all "civic"; a hotel lobby, which is only tables and seats; New York's towers, which are all brick; and shops in buildings that are drawn part by part, which can't be entered
- [ ] People at the shops: walking from their cars to the door and back. Until then nobody walks in parking lots

## Famous places

- [ ] **The rest of Washington by hand:** the White House is only what the map says of it, box by box, and so is the museum next to the Library of Congress. They are on the way of the story, and everybody looks at them
- [ ] **The Mall, what is left:** the Washington Monument, the Lincoln Memorial and the Reflecting Pool are made by hand. Still to come: the elevator up to the windows of the monument, its flags moving with the wind, the pool showing whoever stands at it, ice on it in a cold winter, and the war memorials around it, which are only what the map says
- [ ] **Every sight after dark.** The world runs on real time, so half of all visits are at night: each needs floodlights, lamps along its paths and lit rooms, looked at by eye at midnight
- [ ] **Ten more wonders by hand, and then no more** (asked for by the user on 2026-12-28: "a reasonable amount", "Taj Mahal, that kinda shit"). One at a time, each to walk into, each with one thing that only it has, and each leaving parts for the kit below. The first five complete the "new seven wonders", of which the Colosseum and Christ the Redeemer are there:
  1. **Taj Mahal:** the long water with the building in it, and the light that changes over the day. Leaves domes and minarets
  2. **Petra:** the walk through the narrow canyon, until the front of the Treasury stands at the end of it. Leaves fronts cut into rock
  3. **Machu Picchu:** terraces and stairs in the clouds, by the terrain as it really is. Leaves dry stone walls
  4. **The Great Wall:** one steep stretch with its towers to walk along. The rest follows its line on the map
  5. **Chichén Itzá:** the pyramid, and the snake of shadow that comes down its stairs on two days of the year
  6. **The Acropolis:** it is also the way to the gods in [the mythology part](docs/progression.md). Leaves Greek temples
  7. **Angkor Wat:** the towers at sunrise, over the water
  8. **Hagia Sophia:** the size of the room under the dome
  9. **Easter Island:** the statues, with their backs to the sea. People made and moved them, and the leaflet that says otherwise is wrong
  10. **Lalibela, in Ethiopia:** churches cut down into the rock, so that one sees their roofs first
  Where people pray today it is quiet, and there are no jokes about faith
- [ ] **Great buildings everywhere, without making each by hand.** There are thousands worth seeing, and the user doesn't want to overdo it: after the ten above no more wonders by hand, unless the story needs one. Instead their parts (dome, glass vault, spire, buttress, colonnade, bell tower) become a kit, and where the map says cathedral, basilica, mosque, temple, palace, station or covered arcade, the kit puts up one of that kind, by its real outline and height, the same one every time
- [ ] **All fifty capitols as they really are,** and the federal buildings of Washington, since the United States are where the game can be played first. They come with the game, so they are there at once. Utah's is done from outside. Inside all of them share one hall, in their own colors ([how, and which are next](docs/progression.md#the-fifty-capitols))
- [ ] **Landmarks one can enter:** the stairs and the first floor of the Eiffel Tower next, whose hoist and second platform are there. Capitols and flags for other countries, so that Tilda's lever can reach them too
- [ ] **Better models for the big landmarks,** as with the Statue of Liberty: scans and models under CC BY (or freer), cut down and in our colors, credited under `/credits`. Eleven more are downloaded (`.private/models/`) and have to be cut down. The Colosseum is [made in code instead](docs/progression.md#the-colosseum), as one walks around inside it. The Statue of Liberty and the Chrysler Building are done; [what makes one look like ours](docs/look.md#behind-the-title) is decided, and [the tool](content/README.md#add-a-model-of-a-landmark) does most of it.
- [ ] Famous places as good as a guided tour, with the right surroundings

## Space and universes

- [ ] **The Last Stop, what is left:** the railway, the swings and the cups of its fair to ride on and not only to look at, as the wheel already is. And an edge: one can walk off its map (`rules/places/bounds.ts` has what it takes)
- [ ] **No place ends in nothing** (asked for by the user on 2027-01-02: *"if we're going to use illusions to create depth, we have to make cutoff points"*). Allhours, Zorbo Plaza, Sugarfall, the First Draft and the places under construction have [an edge](docs/worlds.md#where-a-place-ends). Twin Dunes and Next Thursday still have to be looked at for where one can walk out of the picture
- [ ] **More to see and do on every map** (asked for by the user in the same breath). The four towns above got things around them, and they are mostly to look at. Next: rides and errands in them (the train around Sugarfall, the ring road at Zorbo Plaza), then Twin Dunes, Next Thursday and the moon bases
- [ ] **Exo,** the planet past the edge: its city Allhours, [its stores and its bar](docs/progression.md#exo) and the way there are in the game. Still to come: the **Field Guide** for everything after it
- [ ] **Universes that are games of their own:** first karaoke, with public, group and invited rooms and real voices, through [real microphones](docs/worlds.md); then a hunt in the dark, one against the others, of our own design. Before them: rounds, lobbies and voice, built once for all of them. Needs friends and groups
- [ ] **Six homeworlds get a real town,** to the measure of [what a town should be](docs/worlds.md#what-a-town-should-be), in this order:
  1. *Fallow.* A town in and on four hundred war machines that sat down in the flowers and stayed. Streets run along their legs, there is a bakery in a hand, and washing between two gun barrels. The large one is Number One, who can be climbed up to the ear and talks slowly. To do: pick the daisy, get an engine to hum, carry somebody's shopping up a knee, sit through the minute of silence that has been going on for a while, mail a letter to the other side.
  2. *Tailback.* A town that is a traffic jam. Everything in it stands on wheels, shops are three cars long, and one moves house by changing lanes. The large one is a Centipal who is a street. To do: be let in, sell one's place in line, find out what is at the front, deliver soup between moving bumpers when it goes forward by one car, once an hour.
  3. *Brack.* A courthouse and its town, under water twice a day. When the tide comes in all stairs become harbors, and court is adjourned. The large one is the judge's old shells, in which people live. To do: be a witness, be sued, defend a sandwich, dive for evidence, catch the last word before the water does.
  4. *Porthole.* A town in a fish tank: one plastic castle, colored gravel as large as houses, and now and then an eye across all of the sky. To do: hide when it is feeding time or catch some, clean the glass from inside, ride the bubbles, tap back.
  5. *Hum.* A town that only goes up. Each floor of the shaft is a street of its own, and the elevators are the citizens and choose whom they take. To do: persuade one, ask for the top, sit in the waiting room of the night shift, race one down the stairs.
  6. *Tilt.* Nobody lives there. A street that leans, with the lamps on, cups on every table on the low side, and a teaspoon that somebody went back for. It is the quiet one: seven things to find, nobody to talk to, and the song out of an open window.
- [ ] **Less of the same out there.** Vast alone is worth nothing. In this order: more than nine kinds of worlds, some of them only in one kind of galaxy; two suns, pulsars and nebulas; animals and plants with a style for each galaxy; ground from more than a million seeds
- [ ] More for the Layover: a board with jobs, a shop with more for the ship, the first arcade
- [ ] The other stations: Customs and the Exchange
- [ ] Derelicts that are different on every visit, and going in together. Bolts in other colors
- [ ] The mine at its best: something to add to it later
- [ ] A deed for something that was cut should say on which world, so that the server can tell whether one could have been there
- [ ] Off the earth: houses to live in, space tech to build and bring home
- [ ] **A racing universe:** street races no longer run on our earth. What there was is kept in one piece (`game/work/racing.ts`) and waits for a world of its own; later, races at real ovals and road courses from the map, under invented names ([the plan](docs/worlds.md#racing))
- [ ] **A town in the margin:** a universe that is one small island on a sheet of paper, where one is the mayor for a term. It is [Inkline Town](https://github.com/SandroMaglione/inkline-town) as a game within ours, with its rules and our pen ([the plan](docs/worlds.md#a-town-in-the-margin)). Needs universes that load by themselves
- [ ] **A universe made of blocks,** which one takes apart and puts together again, of our own design and name ([the plan](docs/worlds.md#blocks)). Needs the same, and an engine that can draw a world that changes
- [ ] **Universes as packs,** much later: each loaded when somebody goes there, with rules, a look and games of its own ([the idea](docs/progression.md#holes-and-the-other-universes))

## People

- [ ] **People who think:** needs, goals, jobs, talk. Errands, shops and sims with a life of their own are written and tested (`src/rules/home/life.ts`, `shops.ts`, `paths.ts`), but nobody on screen follows them yet
- [ ] Faces that go with single lines, and a place in the worlds for each of the seven large ones
- [ ] Better mini games

## Together

- [ ] **Friends, further:** trade
- [ ] **Before strangers are let in:** muting somebody for everybody, short of a ban. A stranger can take one along to their home, and one is a guest there: it doesn't put the place on one's map, and a portal doesn't lead back to it
- [ ] **Chat, further:** writing with a controller, which so far only gets into the chat, picks a command and gets out; and what is said over the heads of those in space
- [ ] The same things for others to see: today only their owner sees the hats, pets, paints and door edges. And a look at all of them on the earth, in a game with a server: so far they were tried out there, on Exo and on the moon
- [ ] Housemates should see each other's pets
- [ ] **Moving together, further,** in this order: who came and went as news instead of a new list for everybody, with one query behind it; fewer and shorter words about whoever is far off; the server refuses to believe what nobody can walk, drive or fly; one clock for traffic lights. No movement worked out on the server, no guilds, no more than ten words a second
- [ ] **The server decides.** It counts money, pockets, storage, the story, bases and what grows in the garden. Still the browser's word: that a job really was done (it only has limits), and that somebody stands where they say, at a counter for example

**Written, but not tried by two people at once:**

- [ ] Riding along: on the ground, through the air, in space, and when the pilot leaves
- [ ] Holding a whole planet (five outposts), and taking it from somebody
- [ ] Signing in on another computer
- [ ] **A saved world on another server** has everybody in it, and nobody but the host can sign in: the file has no emails or passwords. The host needs a way to make a link into somebody's account, or players one to claim theirs. Until then a server moves as a whole ([how](docs/guide/hosting.md#moving))

## Accounts and hosting

- [ ] **The official address** is written into the game as `https://play.exoverse.io` (`OFFICIAL` in `web/play/src/rules/base/servers.ts`). If it goes up elsewhere, change it there.
- [ ] **Hosting,** once it is stable: `exoverse.io` for the site, `play.exoverse.io` for the game, `api.exoverse.io` with a description of the API that people can read, `mcp.exoverse.io` for AIs (a second name for the same server: `MCP_URL`, and a certificate for it)
- [ ] **Servers of others, further** ([how it works now](docs/guide/hosting.md)): images that are built already, so that nobody has to build one; updates that keep the database, from the first release on; trying `/servers` in Safari and Firefox, and from a page over https
- [ ] **On the day of the release:** `release_command` in `.deploy/fly/play/fly.toml` becomes `migrate` instead of `migrate --afresh`, which empties the world with every deploy, and `OPEN` becomes `true` in both `fly.toml`. Before that a mail server, so that somebody can choose a new password ([how it runs](docs/server.md#running-it)). And `00001_start.sql` is closed: every change to the tables is a migration of its own that [breaks nothing for the server before it](docs/server.md#how-it-is-made), with a test that brings a filled database of the version before up to the new one; and a load test, as `EXOVERSE_MAX_PLAYERS` is a guess. $100 a month is the most it may cost
- [ ] Tests that run by themselves on GitHub: the workflow is written, with a database for those that need one, and has not run yet
- [ ] **Age, further** ([how it works now](docs/server.md#how-old-somebody-is)): a lawyer looks at it before sign-ups open; a way in the console to let somebody answer again who mistyped the date
- [ ] **Signing in, further:** passkeys, a second step with an app, a letter when somebody signs in from a browser never seen before, and a list of leaked passwords that ours can't be, kept by the server since we ask nobody outside
- [ ] **Connecting an AI, further:** try it with Claude on the web, Cursor and VS Code once a server is public (Claude Code works) and buttons that open the app ([how](docs/bring-your-home.md#building-with-an-ai))
- [ ] **Our own copy of the map.** The great map comes from files that are meant for looking at. Before there are many players it needs one of ours ([how, and what it costs](docs/server.md#where-the-map-comes-from))
- [ ] **Controllers** ([how](docs/controller.md), `src/rules/base/pad.ts`, `src/engine/input/pad.ts`): any that a browser knows, for all of the game and its menus, with hints that show its buttons and a page of settings. Built and played with a made-up one; no real one has been tried. The public site says so only after that
- [ ] **Thumbs** (`src/rules/base/thumb.ts`): try all of it on a real phone. Walking, menus, shops, comics, talking and the Editor were looked at in a browser that pretends to be one, upright and on its side. On a phone on its side three quests reach down over the chat button. Right click has no button there yet, so a door of the portal gun can’t be closed

## Speed and quality

- [ ] **One engine, one of each thing** ([what is still wrong with it](docs/engine.md#what-is-still-wrong-with-it)): renderer, cameras and light out of React; one stage for the nine small windows; one loop with one order; the three giant files in pieces; the 19 files that reach up a layer
- [ ] **Universes that load by themselves,** from a list in which each says its ground, rules, sky and games. The town in the margin and the blocks wait for it
- [ ] **60 pictures a second on a laptop without a graphics card.** Now it is 57 on foot in the middle of a city, 47 in a car and 55 high above it, at 0.85 of the size and with four slow cores ([what was measured](docs/engine.md#what-it-may-cost)). Next: fewer things handed over to the chip (430 to 600 calls for a picture), which is most of what the processor does for one
- [ ] **The last hitches,** in this order. `game.mjs` and `hitches.mjs` in `desktop/street-test/measure` find them, old and new in turns:
  - **Ships,** which were never measured: close over a city, twice as fast with `W` twice, and up off the earth. `game.mjs` can't begin in one yet. A walker that is kept with `air`, as a reload in the air leaves it, starts on foot for a host who has everything (`play.ts`, where `saved?.air` is read). Find out first whether a player falls out of their ship that way too
  - **The garbage collector high over a city,** up to 20 ms now and then. `GARBAGE=1` says who asks for the memory
  - **Driving on a laptop:** still 35 to 40 pictures in ten seconds that take over 33 ms
  - What takes long by itself: new squares of the far land (4 to 9 ms), a shop that opens (6), a tile that comes from its worker (4 to 5). Each can be spread over several pictures, as slopes are
  - **Indoors other than one's home:** bars, the lab, the towers, Allhours
  - **Until all of a place is there:** 44 seconds as a laptop, where one worker draws all the tiles
- [ ] **A floor: the weakest computer it has to run on.** The UHD 770 we measure on is a desktop chip, and many laptops are slower and get hot. So a real one, used, with something like a UHD 620 and 8 GB of memory, and a steady 30 pictures a second on it after 20 minutes of play. Then a phone
  - The lowest step of [the ladder](docs/engine.md#what-it-may-cost) has to be enough there. If not, fewer dots first (now 0.6 of the screen), with everything made of HTML as sharp as ever
  - Each worker that draws tiles holds on to some 300 MB (`sketcher.ts`). A small machine has fewer of them, and it should be found out what takes so much
- [ ] **WebAssembly and WebGPU only when a profile on that laptop asks for them.** Most of what was slow so far was on the graphics card, which WebAssembly doesn't touch. Drawing map tiles was profiled on December 30, 2026, with 36 of them in New York, Paris, Tokyo and San Francisco: 0.2 to 3.4 seconds each on a fast computer, all of it arithmetic, but spread over many small functions. The largest is cutting the ground along the land (`fitted` in `sketch.ts`, 13 to 46% with what belongs to it), and the same in typed arrays only saved 2 to 17% of a tile. Asking fewer questions about buildings, plots and streets is done and saved 7 to 22% ([engine](docs/engine.md#what-it-may-cost)); what is left of `inside` and `nearestRoad` is 3 to 5%. So what is still open is `fitted` itself, and the houses that are guessed (`rough`, 4 to 18%). WebGPU is for when the processor is held up by draw calls, or for what only it can do, and means writing the ink and all other shaders again. Before that, one block of a city without ink in both, side by side
What a game that many people are in at once has to have, in this order. The ideas come from [how others do it](docs/how-others-do-it.md) and from other servers of ours.

1. **See what happens.** The server sends traces and numbers over OpenTelemetry to whoever takes them, and there is a Grafana to look at them on one's own computer ([how](docs/server.md#how-it-is-doing)). Next: where they go once a server is public, with a word to somebody when requests break; and how long jobs wait at the desks of the map
2. **Domains that can move out** ([the plan](docs/server.md#taking-it-apart)). Each can run by itself, and several whole servers can share an address, with nothing in common but [the database and a bucket](docs/server.md#what-servers-share). Next: one server asks for a new piece of the map and not each that needs it; maps as a domain by itself; the list of players in one question instead of several for each player (`/api/people`); a page that was left open and forgotten lets the database sleep
3. **A load test with bots** against a whole server on the machine it will run on, with many who drive, fly and load homes at once. What the walking costs is [measured](docs/server.md#when-a-place-is-full), on a desktop and without the network. Then: fewer words about whoever is far off or hardly seen, as a full copy of 60 who walk is some 19 GB an hour and Fly takes $0.02 for each, and a lock per square, if that says it is needed. Homes alone are [measured](docs/server.md#a-world-full-of-homes). Still open there: a model is read from the database for every browser that hasn’t had it, which keeping models in [the bucket](docs/server.md#what-servers-share) would end
4. **A ladder of quality** in the browser is there ([docs/engine.md](docs/engine.md#what-it-may-cost)), and `?perf` shows frames, draw calls, shaders and hangs in a corner. Next: a fixed tour that writes the numbers down, the slowest one in a hundred pictures as well as the average, as a steady 30 feels better than 45 with hitches; what still stops the curtain for a moment: up to 640 ms in Allhours on a busy computer; some 200 ms when play begins (`play.ts`: ship, person, clouds, grass and pets, one after the other), and 110 for the hatch (`withHatch` in `Stack.tsx`); squares of the far land in a city that take their worker less time (some 300 to 440 ms each on `z` 13 and 14, `square.ts`); what is `still` drawn by the program of what stands on land (13 programs that Rome wouldn't need), and the heights of the hills worked out off the main thread. The depth of the far sea changes its shade a zoom later for it
   What is there of the usual means, and what is worth doing next. Each of them only stays if the tour shows that it helps:
   - There: a tile and the far map are only drawn where one looks (frustum), what stands still is merged by block, clouds and rocks are instances, landmarks and people have a plainer version for far away, the far world is made of coarser and coarser squares, light in houses is worked out ahead, normals are packed small (`slim.ts`), surfaces are drawn by one shader instead of pictures, and sound and most of the world are made and not loaded
   - Next, in this order: parked cars and other things there are many of as instances; everything else that is drawn whether one sees it or not (forty files say `frustumCulled = false`, and not all of them need to); nothing outside is drawn from a room without a window, nor what stands behind a row of tall buildings (occlusion); positions of the houses around packed small as well; bubbles, puffs and drops from one store that is used again; worlds, launch and landmarks only loaded once somebody goes there, so that the first page is lighter
   - Not planned: flat pictures instead of far houses, as the far map does that already and a swap is seen; light baked into pictures, as the sun moves
   **It never grows.** Somebody may play for a whole evening, so memory is part of the tour, and a change that makes it grow is a bug:
   - `?perf` also shows shapes, pictures, shaders and the memory of the page
   - Less from the start: 1.5 GB for the page and 0.8 on the graphics card, at home in a city ([the table](docs/look.md)). Largest of what is left: 129 MB of positions of the houses around, half of which would do as whole numbers, and some 145 of their other lists that wait until the house is first seen (`neighborhood.ts`, `slim.ts`); 110 of far houses that were never in the picture (`quilt.ts`); 89 for globes that are painted as play begins, on the card and once more on the page (`globe.ts`)
   - The same round again and again: a street and back, home and out, through a door and back, up to space and down, a menu open and shut, other people coming and going. After the first two rounds, which fill what is kept on purpose, the numbers stay where they are for the next ten, and for an hour of standing still
   - Whatever makes something for the graphics card says who lets go of it: shape, material and picture. Listeners, timers, sounds and workers go with the thing they belong to
   - What is kept to be used again has a limit, and the oldest goes first
   - The server the same: an hour of bots coming and going, then the same memory and as many goroutines as before
5. **Take a module out only when the numbers say so.** The map first, once it takes most of the processor or its oldest job waits for ten seconds; the line for playing once a message takes 50 ms to reach everybody
6. **Files that don't grow any more:** a list of the largest ones, which may only get shorter

- [ ] Quality levels picked by a short benchmark, for weaker machines

## Known to be rough

- **A building that isn't in the middle of its lot.** Where the middle of a house is on no lot of the map, moving in claims none, and Explore calls the ground around one's own home an empty lot (`MoveIn` in `internal/world/homes.go`)
- Towns are the most expensive thing to draw, and most of it is close by: far buildings are a fifth at most. Next to save on: windows, the lines between sidewalk slabs, and the letters on street signs.
- For the first seconds in a new city the far map can miss squares. The cliffs in the land close by are gone (`rules/earth/joined.ts`).
- The page froze once, right after a reload and a trip to an outpost. A dozen tries didn’t bring it back.
- The ship flies through tall buildings.
- A planet seen from orbit and the ground one lands on don't match exactly, and landing costs a few slow frames.
- Canals and rivers lie level with the ground beside them, in a painted bed; the land isn't dug out for them yet.
- How wide a street is comes from the sidewalks along it, if the map has them, with a guess at the grass in between. It can change by a step where one map tile ends.
- Bridges that the map cuts into many short ways can sag where the pieces belong to different map blocks. Tunnels are left out.
- The legs of a hairpin still lean, as two roads share the same few points of the land, 16 feet apart. So do two halves of a street at different heights, as at the mouth of a tunnel.
- Water that the map draws up to a cliff climbs its foot in humps, as at Dover.
- Small clouds sometimes look like rings.
- The sky used to flash once a second at some places, when squares of the far land were fetched over and over. They aren't any more, but it was never found out why a square on its way could hide the whole sky. If it flashes again, look at `quilt.ts` first.
