# Homes

Every home in the game is data: one JSON file, [the form](#the-form), that holds everything known about a property. The game builds the 3D house, the walls you bump into and the doors from it. No home has code of its own, and none is special.

- **Start from:** [`cottage.json`](../content/homes/cottage.json), a one-floor house in 4 kB, or from one of the four starters that whoever brings none can pick: begin one in the Editor, and *Export* it. [`starters.ts`](../web/play/src/rules/home/starters.ts) builds [their plans](../content/homes/starters), and [a test](../web/play/src/rules/home/starters.quests.test.ts) walks through each, to see that whatever the quests at home ask for is there, in the right room and in reach. Where a chore puts its things in any home is in [`placing.ts`](../web/play/src/rules/home/placing.ts). Next to them, in `homes/shedless`, are the same without their shed: the server takes those on a lot with no room behind the house.
- **Checked by:** [`form.ts`](../web/play/src/rules/home/form.ts), in the browser and again on the server. A file that doesn't fit is refused with the reason, and one that isn't a form with one sentence.
- **Placed by:** moving in. The game lays the home over the outline on the map, with its front to the street of its address, or else to the closest one that no other house is in the way of.
- **Its front is to the street.** With streets on two sides of a house, that is a guess: the closest one it can see. A home drawn with its own `lot` needs no guess, as it stands the way that lot lies on the real one (`own` in `internal/world/homes.go`).
- **It has to fit.** All of the house on the lot and none of it in another one, or nobody moves in. It is shifted a little if that helps. A yard that is too big can stay behind, as a whole or only its fences, shed, beds or lot outline. The whole home is kept: what is taken off is written down under `gone` on each floor, so that the furniture that stays is still called the same. **A drawn fence, a plant or a bed never keeps anybody out:** the stretch, the tree or the bed that has no room there is left out on that lot, and it says which (`left` in the answers). The home itself keeps all of it, and has it again on a lot with room. The house stays strict, and so do the shed and plain fence lines (`fences`). **It keeps off the street:** where no lot is known, or that runs into the road, the house goes to the closest spot beside it, up to 45 feet away. If there is none, one can still move in, but it says so first (`road` in the answers). Where no lot is known, fences, plants and beds are left out where they would be on a street or a sidewalk. **The old spot wins:** a home that is moved back to the lot it stands on stays exactly there, also if a new one would be laid elsewhere, and also after it was changed, as long as it doesn't stick out farther than it did. One that was swapped for another comes back to its old spot under the same rule, if nobody has built there. Turning it is asking for another spot. A map of lots is never exact, so there are 2 feet of slack, 4 where the lots are only worked out, and 6 more for a fence.
- **A starter keeps to its lot,** with its porch, and with a bit of lawn in front of that if there is room (`beside` in `internal/world/homes.go`). So does any home on a lot where the map has no house. One that was drawn after the house there stays where that is, a few feet over the line or not: maps of lots are never exact.
- **It stands level,** whatever the hill does. The ground is made level under all of it, and its porch and steps, and banks back to the hill from there. Houses that nearly touch share one terrace, up to 8 feet of difference. Where it is steeper each keeps its own height, and nobody gets to tilt your home. There the ground between two of them is that of the lower one, and the higher one stands on a concrete foundation that shows, down to where the ground is. So does its shed, and no hill comes through a floor (`terraced` and `flatten` in `web/play/src/rules/earth/grading.ts`, `footing.ts`).

## The four starters

Each is drawn for somebody, so that one picture of any room tells whose it is. Its `style` (a number under `colors`) picks the wood, metal, cloth, tiles and doors that all of its furniture is of, from `STYLES` in [`fittings.ts`](../web/play/src/rules/home/fittings.ts).

- **Family house** (`style` 1). Five people, one bathroom and a dog have had this two-floor clapboard house for years, and the door is never locked. Light blue outside with white trim and a coral door; inside cream walls, warm boards, teal cabinets with wooden counters, brass handles and yellow curtains.
- **Bungalow** (`style` 2). Built a hundred years ago, and lived in by somebody retired who has more plants than names for them. Sage green with brick under tapered posts; inside dark oak panels and beams, green tiles, slatted chairs, amber lamps, and rust red for an accent.
- **Town house** (`style` 3). A brick house in a street, with tall windows and an iron stoop, and somebody in it who plays the piano late. Pale walls with raised panels, navy cabinets without a frame, white counters, brass, dark walnut and a mustard yellow sofa.
- **Narrow house** (`style` 4). Somebody who collects beetles, clocks and worlds paints whatever stands still, and has shelves up to the ceiling. Lilac and plum outside with a pink door; inside mint cabinets, copper, a red stove on a checkered floor, and striped paper.

A home without a `style` keeps its furniture in the colors of its kind.

Each has a raised bed in the yard and a plant in the kitchen, a sink under a window or on an outer wall with the dishwasher next to it, and an open way from the street to the front door. [The test](../web/play/src/rules/home/starters.quests.test.ts) checks that, and that nothing shares its room with something else, curtains included.

## How things stand

A plan says where things are, not what is under them, and many were drawn by hand. Each time a home is drawn or walked through, [`settle.ts`](../web/play/src/rules/home/settle.ts) works out the rest. The plan itself is never changed by it.

- **A sink over a `cabinet`, a `counter` or an `island`** hangs in it, and the worktop is cut open there. It doesn't matter whether it was drawn as high as the cabinet or flat on top. One that stands alone brings its own cupboard. A `faucet` next to a sink is its tap, and else it has one of its own. The water lands in the basin (`uses.ts`).
- **There are three kinds:** `sink` for a kitchen, `vanity` for a bathroom, `laundrysink` for a laundry.
- **A `television` or `monitor`** with no furniture under it and no wall behind it gets a low stand in the style of the home, with its picture where somebody on a sofa looks. To hang one on a wall, give it a height of more than 1.2 feet above the floor.
- **A `computer` at a desk without a screen** gets a monitor, a keyboard and a mouse on that desk, on the side where the chair is. A monitor, laptop, `pcshelf` or `wallpc` within 5 feet counts as its screen.

In the Editor a sink snaps into a worktop, flush with its front, or goes against a wall. Where it makes no sense, it says why. A television goes onto the furniture it is dropped on.

The houses of other people are furnished by [`indoors.ts`](../web/play/src/rules/home/indoors.ts) by the same rules: a kitchen starts with its sink, a bathroom has a toilet and a basin before it gets a tub, and no television stands in front of a window. A few rooms are too small for all that.

## The way to the lab

[The lab](lab.md) isn't in the house and isn't under it. A home needs no room for it, no workbench and no basement: only a spot where a hatch can stand, and that is any floor, lawn or wall. Tilda brings the hatch, and the player says where it goes (`K` in the game, or by moving it in the Editor). It is kept with the story, not with the plan, and can be moved at any time.

For whoever has to be shown a spot, [`hatch.ts`](../web/play/src/rules/home/hatch.ts) suggests one, the same one every time:

1. **Its own:** a thing of kind `hatch` in the plan stays where it is.
2. **The shed,** if there is one with room and a way in.
3. **The garage:** the room behind a garage door (a `cover` with a `span`, or a `garagedoor`), around a car, or with a device whose room is called garage. If the parked cars leave no room, it doesn't count.
4. **Outside,** behind the house, on its own lot.

It keeps clear of doors, furniture, fences and cars ([`dig.ts`](../web/play/src/rules/home/dig.ts), and the server checks the lot). When something is put where it stands, it moves over to the spot that is suggested, and is back where it was as soon as there is room again. After moving house it waits to be put down again. The Editor puts it on floors and lawns; one that is on a wall stays there until it is moved.

## What the story puts there

[`placing.ts`](../web/play/src/rules/home/placing.ts) finds a place for whatever a quest needs, by rules that hold for any home, and never through a wall:

- **The rake** leans next to the tools, or beside anything else in the same room. **The leaf blower** lies on a cabinet in the shed, or else on the floor there, or on a workbench.
- **A parcel** lies on the porch beside the front door, whatever steps lead up to it.
- **The mailbox** is that of the plan, or the nearest one on the street. Where the map has none within 170 feet, one is put up beside the way out of the house.
- **The cover of the loud spot** is a `fibervault` of the plan. Without one it lies next to the mailbox, and only from the moment the story has said what it is.
- **Heaps of leaves** keep 4 feet from everything that one uses, and off the way to the door. They lie on grass (`lawn.ts`): not on driveways, walks and beds, of the plan or of the map, nor on the walk that a house without one gets to the street, and not on a steep bank. Only where that leaves fewer than the five one has to rake, the rest lies elsewhere on the lot.
- **Trees of the map** keep off the walks, the steps and the porch of the home, and off the first 14 feet straight ahead of its front door ([`clearing.ts`](../web/play/src/rules/home/clearing.ts)). The rest of the yard keeps its trees. This is only done for the home one lives in, not yet for those of others.
- **Tilda's door** stands in front of the house, a few steps from the front door on the side of the driveway: at every home the same, so that one knows where to find her (`meetAt` in `rules/home/placing.ts`). Whoever comes back through it steps out of it there, and not on the front walk.
- **The storage** is a blue metal locker with STORAGE on it, and it is there from the first morning on. No plan has to have it. There is one in every place where one would look: in the shed and in the garage, whichever of them a home has. All of them hold the same things as the wall of drawers in the lab, and the mark points at the nearest. Where a room is too full for one that stands, a small one hangs on the wall. If the shed takes neither, it stands against the shed from outside, and a home with none of these places has one outside against the house, the back of it first.
- **A shed** has a counter, and nothing on it but the leaf blower, in plain sight and at the same spot for as long as it matters. The rake leans on a wall, and the rest of the floor is free. In a home that somebody has filled themselves nothing is moved or thrown out: the leaf blower takes a free piece of a top that one can stand in front of, never a corner behind another cabinet, or else a crate of its own next to it (`blowerAt` and `rakeAt` in [`rules/home/placing.ts`](../web/play/src/rules/home/placing.ts)).
- **In the Editor** both sizes are in the catalog. As soon as a plan has a locker of its own, those are the ones that count, and none comes by itself. Take the last of them away, and the usual ones are back: a home is never without.
- **A locker keeps clear** of doors, gates, windows, cars, the hatch and the front of every tool (`lockersOf` in [`rules/home/hatch.ts`](../web/play/src/rules/home/hatch.ts)). The quest and the bag name the place that this home really has.

## A home that doesn't arrive

The browser lays out its whole world from `GET /api/blueprints/home`, once, before anything else is loaded (`state/home.ts`). `204` says that somebody has no home of their own, and only then it is the starter. If there is no answer it asks four times, then says so and offers to try again: another house in the place of one's own would look like a loss, and whatever is put down in it would be in the wrong place. Nothing that a page loads by itself may import `rules/home/plan.ts`; `state/home.test.ts` follows the imports.

**Apartments can't be used.** A home needs ground of its own. A plan whose rooms are all more than 6 feet up, with no steps from the ground, is refused. A flat that is drawn on the ground can't be told from a house, so please don't bring one.

## Homes that are private

This repository is public. A real home belongs in it only if whoever lives there says so. Everything else goes into `.private/seeds/`, which Git ignores.
Those are forms like any other. Upload yours in the game, in the Editor. It is a draft that nobody else sees, until you live in it.

## Many homes, one to live in

An account can have many homes, and lives in one of them. The others are drafts in [the Editor](bring-your-home.md#the-drawing-board): they stand nowhere, and nobody but their owner can read them. *Make this my home* puts one on the lot in the place of the one that is there, if it fits. That one goes back to the drafts with its furniture. Story, money, parts and the lab have nothing to do with it and stay.

## One lot each

Decided by the owner on 2026-12-29: whoever moves gives up the lot they had, nobody has more than one, and a home stays attributed to whoever built it. The server holds to it (`internal/world/claims.go`), and so does the database, where an account is in `world.claims` once.

- **Moving** starts under Settings, or on the map: pick a lot, *Move here*. One chooses what to put there: the house one lives in, another one from the Editor, or a starter. The house comes along, or goes into the Editor with its furniture. In the same moment the lot is free, for anybody.
- **It says so first,** with the price, before anything is paid. If the price is another one by then, one is asked again.
- **What it costs:** the first lot is a present. Every other one costs $300 and $2,200 an acre, up to four acres. Nothing is paid back for the one that is left. For a day after the first lot, and after each that was paid for, another one is free, since one can click the wrong house. The day doesn't begin again with a free move. Where nobody knows of any lot there is none to pay for.
- **Going back** works for as long as nobody else has taken the old lot, and costs the same as any other. The house then stands exactly where it stood.
- **A lot that was given up tells nothing** about who lived there: no name on it, no house, and the draft is only its owner's to read. While somebody lives there, strangers see their house from the outside, and not whose it is.
- **Whoever lives with somebody** and has a house of their own keeps it and its lot, and goes back there before they can move anywhere. With no house they can claim one lot on the map.
- **If a home goes to a housemate,** because whose it was deleted their account, its lot comes along. The house they had goes into their Editor, and its lot is free.
- **Who had two lots before** kept the one that their home stands on. What stood on the other is in their Editor.

**What costs money.** The big things that nobody needs: the list is [`priced.ts`](../web/play/src/rules/home/priced.ts), and everything else is free.

- **Trying is free.** A draft can have anything in it. In the home one lives in, what isn't paid for is only seen by whoever put it there, and the rest is saved.
- **It is paid for when it becomes real:** in the home one lives in, when a draft becomes that, and when something goes into the lab. The server counts and refuses with 402 (`internal/world/goods.go`).
- **What was bought stays theirs,** by kind and number (`world.goods`), and can go into any home of theirs. One hot tub is enough for one in each.
- **What a home came with belongs to it** (`came` in `world.blueprints`): what stood in it before this was there, in a starter, or in an uploaded file. It costs nothing, goes along into copies and to whoever takes the home over, and doesn't count for another home. A file with a hot tub in it is therefore a free hot tub, in that home. For one that is built in the game only what the template had counts.
- **From another server** a home comes with its furniture (`furniture` in the file: the layout that is on). It becomes a layout of the draft, and is no part of what the home came with: what costs something is paid for on each server.
- Only the owner of a home can buy for it. Housemates see what is missing.

**Who built it.** A home remembers it (`builder` in `world.blueprints`), wherever it goes: moved, copied, or taken over by somebody who lives there. That is whoever drew or uploaded it, or whom it was made for. A starter is nobody's, until somebody changes its walls. The name is in the Editor, under *Who lives here* for whoever lives in it, and on the lot on the map for whoever has a key. Next to it is `credit`: author, title, page, license and programs, for what [came from outside](bring-your-home.md#whose-work-it-is). Strangers see the credit of somebody else's work, but of a home its owner drew only the programs and the license, since the name would say who lives there. Once that account is deleted the home is nobody's work.

## Where homes may stand

In the United States for now: the fifty states, DC and Puerto Rico. Decided on 2026-12-28, to get the streets and lots of one country right before the next. The rest of the world is meant to follow, and the game and the site say so. It is only about where one lives. Everybody travels all of the earth, and past it.

- The server decides (`internal/world/open.go`), when a lot is looked at and again when somebody moves in. The address search only looks there as well.
- A coarse outline in the code answers nearly always. Close to Canada and Mexico the map is asked which country a map tile is in, never a home. If it doesn't answer, the outline decides.
- `HOMES_IN=anywhere` lifts it, for a server of one's own. Homes that stand elsewhere already stay where they are.

### Somebody under 18

They don't say where they live, so that nobody can find it through the game (`internal/world/offers.go`).

- **The server picks a lot** with a house on it that is free, within two miles of the middle of a capital where homes may stand, and remembers which. *Another street* picks a new one, 40 times an hour. What one tries and where one moves in is checked against it, so a browser can't ask for a lot of its own choosing.
- **No search, and no lot from the map.** The address in a file they bring is dropped.
- **Whoever had a home before** they said how old they are moves before they play on. The house, the things in it and the money come along, and it costs nothing. So does whoever takes over the home they live in.
- **With a housemate they may live at a real address,** if whoever it belongs to asked them in by name or with a link.
- **At 18** all of that ends by itself. The lot stays theirs.

## Living together

Up to eight players can live in one home. It belongs to one of them, and the others live with them. **The place is everybody's, the progress is yours.**

| Everybody's, and live for everybody | Yours alone |
|---|---|
| The house, its lot, furniture and layouts, devices and lights | The story, money, what you carry and store, looks, cars, the ship, the beds you dig |

| | Whoever it belongs to | Whoever lives there |
|---|---|---|
| Use everything, furnish, rearrange, save layouts | yes | yes |
| Move house, change the building, live in another of one's homes, give the lot up | yes | no |
| Have drafts of one's own in the Editor | yes | yes |
| Ask somebody in, show somebody out | yes | no, but anybody can move out |

- **Asking somebody in:** *Social* on the menu, *Who lives here*. Either a link, which works once and for a day, or a question to somebody who plays here already. The link also lets somebody new make an account while sign-ups are closed. They skip the question where they live and wake up in the home. If it fills up at the very moment they sign up, they have their account, are told so, and look for a home of their own.
- **The address.** Whoever lives there sees where the house stands, and whoever asks is told so. Before a yes, a link or a question only says whose home it is. The plan of the house is sent to the browser of whoever lives there, or it couldn't be drawn. The button that saves it as a file is only there for whoever it belongs to.
- **Nobody loses a house.** Whoever has one keeps it: it stands empty with its lot, furniture and beds, and they can move back whenever they like. Somebody whom others live with can't move in elsewhere until those have left.
- **Moving:** everybody comes along, and is told.
- **Leaving, or being shown out:** back to one's own house, or to the question where one lives if there is none. Story and money come along. Showing somebody out ends every open link into the home.
- **If the account it belongs to is removed,** the home goes to whoever has lived there the longest, and it says so before. Their house from before stays theirs, as an ordinary one.
- **Chapter 1 is still played alone:** two who both begin share the lights and the furniture, and see each other once they have the cutter ([Alone and together](progression.md#alone-and-together)).
- **Follow-ups and webhooks** stay with the host of the server, and with the host's own home.

One function says whose home somebody lives in, `LivesWith` in [`household.go`](../internal/world/household.go), and everything that belongs to a home asks it.
**A key is something else:** it tells a friend where the home is, lets them in, and shows them where its owner is while they play. Without one a friend knows none of that. The button says so before it is given. Whoever the home belongs to gives it out in *Social*, 30 at most, and takes it back there. That works at once, and can't undo what somebody has seen. It goes along when the home moves, and is gone when the two are no longer friends ([`keys.go`](../internal/world/keys.go)). A home that is open to everybody needs none, and neither does an admin: they can walk into every home that somebody lives in, but not look into drafts. Of one that isn't, whoever has no key sees what the map says.

## Planned

Bringing a home when one starts, one form that people, the editor and AIs share, and homes added for others: [the plan](bring-your-home.md).

## The form

A home is a form, `exoverse-home`: it is what a file holds, what the Editor changes and what an AI writes. It has walls that share corners, openings that belong to a wall, rooms that are a spot between walls, levels, stairs, roofs with a pitch, and as many buildings as there are. [An example, and what each part means](guide/home-file.md).

| | In the browser (`web/play/src/rules`) | On the server (`internal/form`) |
|---|---|---|
| What a file may say | [`form.ts`](../web/play/src/rules/home/form.ts) | the schema made from it, and `form.go` |
| Form to plan | [`forming.ts`](../web/play/src/rules/home/forming.ts) | `compile.go` |
| Plan to form | [`opening.ts`](../web/play/src/rules/home/opening.ts) | |
| Are two plans the same? | [`alike.ts`](../web/play/src/rules/home/alike.ts) | |

- **Heights** of what belongs to a level count from its floor, all others from the ground. Walls, stairs and roofs are measured in the frame of their building, which can stand anywhere and turned; furniture and everything outside in that of the lot.
- **The starters, and what is built from parts, are plans.** When somebody changes the walls of one, it is opened into a form, built again right away and compared. What isn't the same within half an inch stays as it was drawn, under `kept`, and the Editor says so. A changed home keeps the version before.
- **Problems don't stop anybody from saving,** only from living there. The compiler builds the rest and says what is wrong where. Both compilers have to say the same: the tests of the browser write `internal/form/testdata/forms.json`, those of the server read it.
- **It holds more than the game builds so far.** A fourth level is kept, and left out of the house. Stairs run from side to side or from front to back. With a `bend` (`to` the `left` or `right`, `after` so many of the steps) they go around one corner, over a landing as deep as they are wide; `length` is that of both flights without it. The house gets two flights and the landing out of that ([`landings.ts`](../web/play/src/rules/home/landings.ts)); windows with a shape need a straight wall. There is one basement to a lot.
- **A roof may leave its corners out:** then it covers what its level encloses and no higher level does, and `last` remembers its faces from when that could be worked out.
- **Every building of a home counts** when the server looks whether it fits on a lot.
- **A home whose walls were changed is no starter any more:** its inside is private from then on, like that of any real one.

To check homes of your own, in `web/play`: `MORE_HOMES=<folder> SAY=1 npx vitest run src/rules/home/opening.test.ts --silent=false`. It builds each file, opens the plan again and prints how many parts came out the same, and no measurement.

### What the story needs

A quest at home asks for a thing: a fridge, a table, a computer. [`needs.ts`](../web/play/src/rules/home/needs.ts) lists each of them once: what it is, which furniture counts, how many, which quest asks for it, and what the game does by itself if there is none. A test goes through all quests and fails when a step at home has no entry, so a new quest can't be forgotten.

- **Stops the story:** nothing can stand in for it. Said in red, with the first quest that stops.
- **Better with:** the game helps itself, and it looks odd. A raised bed, a workbench or shed, a place to keep things. Said in yellow, and only by itself when nothing stops the story.
- **Never asked for** is what the game puts there itself, like the mailbox, the bin and the hatch.

It is said in the Editor (a bar over the picture, and the number on *Furnish*), before one moves in, after an upload, to an AI that saves a house, in the answer of `POST /api/drafts` as `missing`, and in the game on the card of a quest that can't go on. Nobody is kept out: one can move in anyway. *Add what's missing* puts as few things as do it at places that make sense ([`fill.ts`](../web/play/src/rules/home/fill.ts)): against a wall, near what they belong to, clear of doors, stairs and windows, the raised bed behind the house. All of it can be moved later.

The server reads the same list from `content.json` ([`needs.go`](../internal/content/needs.go)), and both count the same 50 homes in their tests.

## Measures

Everything is in feet. `x` goes right and `y` goes down the page, with the back of the house at the top and the street at the bottom. Heights
start at the ground in front of the house. Angles are in degrees: for things, 0 has their back to the top of the page, then clockwise.

## Part of the building, or just there today

Every entry in `things` ends with one of two words:

| | Means | Examples |
|---|---|---|
| `fixture` | Built in. It would be on a real floor plan. | tub, toilet, kitchen counter |
| `today` | Stands there now and could be anywhere tomorrow. | sofa, car, hot tub |

Furnishing starts from both, and saves only what differs. The home itself never changes.

**All of it is furniture,** whatever the home came with. Any piece can be picked, moved, turned, made larger or smaller, duplicated and taken out, the same as one from the catalogue. That goes for what runs on power as well: TVs, computers, servers, routers, access points, battery backups and the grill are `things`. And it goes for a worktop, which is a `counter` among the `solids` that is at least half a foot thick: it takes its cabinets and its sink along. `devices` is only for what is switched by itself or belongs to the walls: lights, switches, thermostats, locks, cameras and doors.

### Cars

A car, van or motorcycle in a plan keeps its own proportions. Its `size` is the room it may take: it is made smaller as a whole until its width and length fit, and never larger than it really is. The height squeezes nothing; for a plain `car` it helps to tell whether a sedan, a wagon or a pickup is meant.

## The plan

What the form is built into, `house-blueprint`: it is what the game draws and walks through. Nobody writes one by hand, and the Editor takes none.

| Part | Holds |
|---|---|
| `format`, `version` | `house-blueprint` and `1` |
| `id`, `name`, `window` | Name of the house, and the left, top and size of its page |
| `floors.base`, `.main`, `.up` | Per floor, see below. An unused floor has empty lists. |
| `site` | Around the house: its outline, `lot`, `sidewalk`, driveway `apron`, `mailbox`, `grounds` as `[grass, bed, road, kerb, joint or walk, outline]` with the lowest first (without any, the yard is all grass), shed with its `shed_door` from hinge to latch, fences, gates, trees and shrubs as `[x, y, radius]`, and `walks`: each with a `path`, `width`, what it is `made` of (`concrete`, `brick`, `herringbone`, `flagstone`, `pavers`, `gravel`, `stones`), its `edge` (`none`, `brick`, `stone`, `steel`), how `round` its corners are, a `color`, and what it goes `from` and `to`: a door by its name, a gate, the drive or `street`; and `fencing`, [below](#fences). Without `walks` a home [gets its own](bring-your-home.md#walks); with an empty list it has none |
| `house` | Heights: levels, rooms with floor and ceiling, stairs, roofs, gables, window defaults, rails |

| On a floor | One entry |
|---|---|
| `walls` | `[x1, y1, x2, y2, openings, windows, thickness]`, thickness in inches. Openings and windows are `[from, to]` along the wall. |
| `free` | Walls that run any way, or are only so high: as above, openings counted from the first end, and a height at the end if it isn't up to the ceiling |
| `things` | `[kind, x, y, width, depth, turn, bottom, height, "fixture" or "today"]`, with `x, y` in its middle |
| `doors` | `[name, hinge x, hinge y, width, closed, open, bottom, shut, jammed]`, angles clockwise from the right. `jammed` may be left out |
| `devices` | `id`, `kind`, `name`, `room`, `at`, `y`, `turn`; for a light with several lamps `spots`, and for a switch the ids it `works` |
| `finishes` | `[floor finish, outline]` |

| In `house` | One entry |
|---|---|
| `zones` | `[outline, floor height, ceiling height]` for each room or group of rooms at one height |
| `roofs` | `[outline, [a, b, c]]`: the height at a spot is `a + b·x + c·y` |
| `flights` | `[floor, area, from, name of that level, to, name of that level, steps]` |
| `wells` | `[outline, [a, b, c]]`: where a flight runs under another, and the slope over it |
| `sides`, `wider`, `skirts` | What closes the open side of a flight, steps that reach past it, and the boards along the wall beside it |
| `rails`, `newels` | Railings, and the posts at their ends |
| `outside`, `posts` | Decks and landings, and posts. The last entry, if there is one, says what they are made of |
| `trims` | `[floor, outline, foot, top, what it is painted like]`: boards on the outside. They are only drawn, and never in the way |
| `paint` | `[floor, outline, color, color of the board along its foot]` for a room |
| `skins` | `[floor, from, to, color, what it is made of]`: one side of a wall, the one at the left of that line. Either of the last two can be `null` |
| `facings` | `[floor, from, to, height, footing, color]`: brick along the foot of a wall outside, on the side at the left of that line, up to a height over the ground, over so much concrete. The color can be left out |
| `framed` | `[floor, from, to, color]`: a wall whose windows and doors have wide frames outside, on the side at the left. The color can be left out |
| `clipped` | How much of the upper corners of the garage doors is cut off. Left out, they are square |
| `shaped` | Windows with arches and the like: their piece of wall and their panes |
| `slider` | Which half of a glass sliding door moves: `start` or `end` |
| `colors` | `wall`, `roof`, `trim`, `door`, `cloth` for its furniture, and `style`: [which set of materials](#the-four-starters) that is made of, from 0 to 4. The color of the wall also decides [what it is made of](look.md#what-things-are-made-of) |
| `start` | Where a walk begins: `[x, y, turn]`. If the map has a tree or a fence between there and the house, it begins a few steps beside it (`inSight` in `placing.ts`) |

The comments in [`plan.ts`](../web/play/src/rules/home/plan.ts) describe the rest.

A plan has room for three floors.

### What a door is called

Every door has a name, and walks and layouts know it by that. A door that somebody puts in gets "Door 2" and so on in the file, and keeps it for good. Nobody gets to see that: [`doornames.ts`](../web/play/src/rules/home/doornames.ts) calls it after the rooms on both sides, "Bathroom door", "Back door" or "Closet", with a number only for the second of the same. A room is called what its lamps and switches say in `room`, else by what stands in it. A name that somebody wrote is shown as it is.

A leaf with `jammed` looks like any other, rattles when somebody tries it, and never opens: for a room that nobody wants to furnish. In the Editor it is a button on the door.

**Every light has a switch.** One that no `wallswitch` names in its `works` gets one each time the home is raised, beside a door of its room and on the side of the handle ([`switches.ts`](../web/play/src/rules/home/switches.ts)). It is never saved. Where no wall has room for one, the light is used by hand.

### Fences

`fencing` is a list of fences and hedges, each with an `id`, a `kind` (`picket`, `panel`, `boards`, `rails`, `iron`, `hedge`), a `path` in feet on the lot, and if one likes a height `high` (2 to 8 feet) and a `color`. `gates` hang in it: an `id`, `at` (how far along the line the middle is), a `width`, `gap` if nothing hangs there, and `swing`, `left` or `right` for somebody who walks along the line. A height counts from the ground right there, so a fence goes along with a slope. The `fences` and `gates` of a site are plain lines, as a house that is built from parts has them. Flower beds (`border`) and raised beds (`garden`) are things on the main floor.
