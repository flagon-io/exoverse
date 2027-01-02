# Worlds

How one gets from a kitchen to another universe, and how to add a place to go.

## Scales

| Where one is | Drawn by | Measured in |
|---|---|---|
| In a house, on a street, in the air | `play.ts`, `neighborhood.ts`, with squares further off (`squares.ts`) and a painted map (`quilt.ts`) | feet, from a middle that moves along |
| Between planets, stars and galaxies | `voyage.ts`, with `globe.ts`, `galaxy.ts`, `deep.ts`, `hole.ts`, `universes.ts` | kilometers, from whatever is closest |
| On the ground of something else | `voyage.ts`, with `surface.ts` | feet, from the landing site |

The ship climbs out of the first into the second, and comes down into the first or the third. The two pictures are swapped at a height where they
look the same. What is far away is never moved in feet, and what is close never in light years; that is what keeps things from shaking.

- `src/rules/space/planets.ts` knows the sun, the planets and the moon, and where they really are at any moment.
- `src/rules/space/beyond.ts` knows the stars, worlds and galaxies past them, as far and as large as they were measured, and the other universes, which nobody
  has measured. Those lie past the edge of what can be seen.
- The way there: point at something and press `E`. The ship plots a course around whatever is in between, and warps when it is far and has the engine for it. What its fuel doesn't reach is a point of light, and no course is set for it ([the rings](progression.md#how-far-the-ship-goes-and-on-what), `src/rules/space/range.ts`).
- Falling into a black hole lets one out in some other universe.

### The black hole

Every universe has black holes, and Sagittarius A* with its diner is one of ours. Outside of all universes there is exactly one: *the* black hole, never *a* black hole. They named it **Phillip** (the user, 2026-12-30). It is a hole and not somebody: it doesn't speak, want or look at anything. Nobody remembers who picked the name. The site shows it at the end of the last fuel. In the game there is only the dark between the universes so far ([to be built](../ROADMAP.md)).

## What is true, and what is ours

Most worlds out there are a dot of light and three numbers. We fill in the rest, and we say so. `sure()` in `planets.ts` puts every place in one of three:

| | What it is | What we may make up | What the game says |
|---|---|---|---|
| **seen** | The solar system | Nothing about the place itself: its size, days, gravity, famous sites and light are as they were measured. Only small stones and the details between two pictures are made | Nothing. It is simply so |
| **measured** | Real stars, and the worlds found around them | Everything that nobody can see yet: ground, weather, colors, life. What was measured stays as it is | "Really out there. Nobody has seen its ground, so this is our guess" |
| **made** | All other stars, their worlds, and the other universes | All of it | "Nobody knows what is out here. This is one way it could be" |

What was measured is a fence and not a hint: a world as hot as an oven has no lakes, and one with a tenth of our air has no birds. Inside that fence, take liberties. A guess
that is worth flying to beats a careful gray ball. The line under the name of a place shows on its ground, on arrival and on the star chart, so nobody goes home with a wrong fact.

When something new is measured, the numbers in `beyond.ts` change, and so may the place. Story places therefore only stand on *seen* and *made* ground.

## Universes from outside

Past the edge of everything one sees the few universes that touch ours (`src/rules/universes/culdesac.ts` knows where they are, how wide, and which of them takes hold of a ship). Each is
a thing and not a ball with a color: ours is the threads that all galaxies hang on, Zorbo Plaza a tower that bends around until it stands on its own roof, Sugarfall a sweet with a
bite out of it, The First Draft a sheet that somebody is still drawing on, and Exo a seam of light that opens the closer one gets.

**They come in very different sizes, and the game says so** (the user, 2026-12-30: *"it should be clear that there are universes of different sizes, which is why some are basically just planets rather than the vastness of our universe"*). Ours is one of the vast ones. Sugarfall is one world with a sky and nothing behind it, the First Draft is as large as its paper, Zorbo Plaza is one building, and Exo one city. So whoever lands there and finds a single world hasn't come to a poor copy of ours: that is all of it. The lore has it as [an entry of its own](../content/lore/thing/size.md), the first episode of *Next door* shows it.

They are real shapes in flat paint, not pictures: `src/universes/universes.ts` puts each where it is, 6,500 units for as much as ours is wide, so that distances, what is in front
of what and the ink are all true. From close by there is a hole in everything around the eyes, with a bright rim, and it grows on the way in: that is how one gets through without
a pop. `universes/void.ts` is the dark in between, with motes that show how fast one goes. Our own comes together around whoever leaves it, from about a fiftieth of the way out.

To add one:

1. Its world goes into `beyond.ts`, with a `sky` and an `at`. The cul-de-sac takes it from there; its test says whether there is room.
2. `src/universes/universes/<name>.ts` has a `build` that gives back `{ root, tick, dispose }`, one long from its middle. `kit.ts` has what it is made with: `Mold` pours many
   things into one, `solid` paints it, `dots` are specks, `hull` is the glow it stands in. Lines and dots thinner than a pixel get paler by themselves.
3. Give it a silhouette that none of the others has, something slow that moves, and something small to find. At most 60,000 triangles, or 100,000 where it is worth it, in as few pieces as possible.
4. A line in `MAKE`, and one in `TURNS` if it has a best side. A shot in `tools/film/universes.ts` to look at it from.

## Stars nobody looked at closely

Every star that is drawn can be flown to. `src/rules/space/systems.ts` makes a star and its worlds from its number: `x12` is a star, `x12b` a world,
`x12c1` a moon. Nothing about them is stored, so the rules in that file must not change without a reason: every world would become another one, with the
outposts on it. `body()` and `siteNamed()` know them like any other body. `voyage.ts` has only those there that somebody is at or on the way to (`bring`, `forsake`),
and paints one of their globes a frame.

- `src/rules/space/species.ts` says what lives on them, what there is to find and what a find pays. `wildlife.ts` draws it and lets it walk around.
- `G` opens the chart (`StarChart.tsx`), and `E` sets course for any star the nose points at. `C` is the scanner. The first one to see something is kept on the
  server in `finds`.

## The stars that nobody counted

The 42,000 stars with a number are the bright ones. Between them, and in every other galaxy, `src/rules/space/deep.ts` makes the rest from where they are. Nothing is stored and nothing is listed: whoever asks
for a spot gets what is there, and everybody gets the same. `internal/space/deep.go` does it again for the server, which checks every id by making the star.

**How.** A galaxy is a few plain shapes added up: a core, arms, a disc, a ring (`SHAPES`, `thickness`). It is cut into cubes, 16 light years wide in ours. How thick it is in the middle of a cube says how many
stars are in there, and a hash of the cube and a number says where each of them stands and how bright it is. The brightest have the lowest numbers, so whoever looks from afar only asks for the first few.
Galaxies come the same way out of cubes of 25 million light years, with noise for the threads, the clusters and the empty places between.

| Id | What it is |
|---|---|
| `x12`, `x12c1` | One of the 42,000, and a moon of it |
| `x4ujcghz-1`, `x4ujcghz-1b` | In our galaxy: seven characters for the cube, then which star in it; and a world |
| `xbuhepdc00` | A whole galaxy: seven characters for its cube, two for which one in there |
| `xbuhemhz00flogl7h-130b1` | The galaxy, the cube, the star, its world and its moon. 24 characters at most |

Anything else is no star: no capitals, no zeros in front, no cube outside, no number that the cube doesn't have. `deep.test.ts` and `deep_test.go` try them.

**How many.** Counted by asking cubes at random, not worked out from what was meant to come out:

| | |
|---|---|
| Stars in our galaxy | 1.20 × 10¹¹, give or take 0.03 |
| Worlds around one | 3.5 planets and 1.2 moons. One can stand on 4.4 of them |
| Galaxies | 1.11 × 10¹² |
| Stars in all of them | about 1 × 10²³ |
| Planets | about 3 × 10²³. No Man's Sky says 1.8 × 10¹⁹ |

**What stays.** Around the sun, the real stars and the hole in the middle there is room that nothing is made up in (`QUIET`), and real galaxies have theirs (`TAKEN`). Both go to the server with `make content`.

**What differs from one galaxy to the next:** its shape (spiral, barred, egg, lens, ring, ragged), how large and how full it is, how it lies, how its arms are wound, the tint of its young and old stars, how names sound there,
and which kind of world is more common than elsewhere (`customOf` in `systems.ts`).

**Drawing.** `scene/space/deep.ts` shows the stars that can be seen from where one is, up to 220 light years, and the galaxies up to 800 million. A new lot is gathered a millisecond or two at a time and swapped in
when it is complete, before one gets to where the last one ends. A galaxy that is close is painted out of 24,000 of its own stars, each of which can be flown to.

**Numbers that large.** At the end of the universe a kilometer in a double is off by about as much as the earth is from the sun. So a galaxy and a star are where they are, off or not, and whatever is
around them is measured from them (`zero` in `voyage.ts`).

Like the rules for the 42,000, these must not change: a snapshot in `deep.test.ts` says so when they do.

## The ground out there

`landOf()` in `surface.ts` makes hills and craters from a seed, so a spot is the same for everybody. `LOOKS` holds the colors, the sky and how rough it is.
The ground lies in rings of squares, larger further out. A ring is laid out anew once somebody is some cells off its middle, and always reaches under the
next one; a test walks a long way to make sure that no gap opens.

A site is a famous one from `SITES`, or anywhere else, named by its body and its place to a tenth of a degree.

## The ground of the earth

What is steep, what a street does to it, and what stands on it. All of it runs without a screen (`grading.ts`, `stairs.ts`), with tests.

**How well it is known decides what we make of it.** In the United States the heights are a survey of the bare ground. Elsewhere they come from space, a
hundred feet from point to point, with roofs and trees among them. The server takes the towers out, lays the ground of a town smooth and keeps its real hills
(`internal/maps/bare.go`); the client knows such a piece by `guess`. There nobody builds a retaining wall that isn't on the map, banks are long and gentle, and
everything has to be steeper and longer before it counts.

**Heights come in pieces** of four by four tiles, some late, some never, and two neighbors may be from two surveys. `rules/earth/joined.ts` makes one land of them: two pieces meet halfway in a strip
of 0.15 tiles, and where a piece is missing the coarse land of the far map runs on, moved up or down to the edges that are known. So a missing piece is never a cliff. The streets are kept as how far
they are above or below the land, and come along when it is measured better, until they are worked out again.

- **Steep ground** is bare earth from `EARTHY` on and rock from `ROCKY` on, in the color of the country (`stoneAt`: granite, sandstone, chalk). Lawns, woods, sand and
  parking lots give way there (`yields`), and nothing grows, stands or is parked on it (`holds`). The far map goes by the same.
- **A street has a profile of its own:** smooth along it, no steeper than its kind may be, level across, one height where streets meet. The land is cut or filled for it, and
  curbs, lamps, signs and cars stand on what comes out. Out in the country a road without lanes on the map is 24 feet wide.
- **What is built is rigid** unless it says otherwise (`Solid.follow()`), and stands on the height under its foot. What lies on the land says so. A landmark keeps the height
  it stood at when one flies away. Landmarks don't get a height by hand (`peak`), except on top of a mountain: with one, the Colosseum lay in a pit of its own.

**Steep walkways are stairs** (`climbOf`). What the map says wins: steps are steps, with their number, width, handrail and ramp; what is for bicycles, wheelchairs or cars never is, nor a sidewalk, which
is as steep as its street. For all others the ground decides, along a stretch of 15 feet and 3 feet of rise at least:

| How steep | In town | In the country, in a park, on gravel |
|---|---|---|
| under 12 % | a walkway | a path |
| 12 to 20 % | a walkway with a handrail | a path |
| over 20 % | stairs | a path; over 30 % with a beam across it for every foot |
| over 100 % | the edge of a terrace, and no stairs | the same |

Where the heights are from space it takes 1.45 times as much (1.3 for a trail), 40 feet and 8 feet of rise. It is decided once, when the good heights are there (`early`). Steps are six and a half inches, with
a landing after 14 of them at most and at every turn, of stone in old towns and concrete elsewhere, and railings from the fifth on. They lie on the higher side of the ground, never in it, and their walls go down to the lower one.
`scene/homes/stairs.ts` is the only one that draws them; steps on level ground are lines on the walkway.

## Finding a place, and getting there

- **Marks.** `src/rules/space/beacons.ts` says what is marked on a globe: one's own bases and towns with their names, every other known spot as a dot that gets its name when the nose points at it. New sites in `SITES` are marked by themselves.
- **Short ways are flown, long ones jumped.** `worthIt` and `cruise` in `src/rules/space/warp.ts`: with something within 1.5 million kilometers there is no jump, so the moon is a flight of about ten seconds.
- **What something in space weighs.** A hull that is touched pushes the ship out. The numbers of the ship are checked every picture, and it goes back to where it last was if they stop being numbers.
- **Who one talks to** is whoever one looks at, over a counter as well, up to 15 feet (`src/rules/people/attention.ts`). A thing to use wins only where it is looked at more.
- **Ships and other hulls** are as solid as they are drawn: `shellsOf` in `src/scene/homes/shell.ts` makes the outline out of the mesh.

## The sun, and Umbra

From afar it is a ball that boils: lit and shaded heaps, a darker rim, tongues of flame all around, and arcs that rise, tear and fall back (`scene/space/sunfire.ts`). The flames sink away as one comes down, and near the ground they are gone.

There is one place on the sun where one can stand: a sunspot, with a walled town in the middle (`src/game/places/umbra.ts`). It is meant to look like something one should turn back from, and to be friendly inside.

- **Every way down leads there.** Close to the sun the solar wind turns the ship toward the dark spot. A spot is as wide as a planet and the land on it a few miles, with nothing in between, so whoever flies into the dark comes out right above the land (`downOn` in `voyage.ts`), with the nose on the town.
- **The land points to the town:** tongues of fire on the slopes, rivers down to the moat, one road, towers, and giants that look outward. A beam of darkness stands over the castle and can be seen from everywhere. Its measures are in `SHADE` (`surface.ts`).
- **It ends.** Past the shore the heat pushes back and says where Umbra is, on foot, with the jetpack, in a rover or in the ship.

A place anywhere else should answer the same question: when somebody lands, what do they see that they want to walk to?

## Adding things

**A body:** an entry in `BODIES`, or in `BEYOND` when it is outside the solar system. With `gravity` one can stand on it, and then it needs a ground in `LOOKS`.
A test says so if that is missing. If it isn't real, give it a `sky` or put it into `OURS`, so that `sure()` knows.

**A place on it:** an entry in `SITES`. `left` lists what was left behind there.

**A town:** `town: true` on its site, and a maker in `towns.ts`, listed in `MAKERS`. A maker gets a stage:

| | |
|---|---|
| `put`, `wall`, `lamp` | Things, what one bumps into, and light under a roof |
| `someone` | Somebody of a shape from `aliens.ts`, with lines to say and a spot to stroll around |
| `act` | Something to do with `E`: where, how close, the hint, and what happens |
| `portal` | A ring to step through |
| `turns`, `later` | What moves, and what happens in a while |
| `sky` | What hangs so far away that it goes along with whoever looks |
| `hints` | Something to say when nothing else is close: which way a sock pulls |
| `roof` | How high it is in there, where all of it is under a roof. No jetpack goes past that |
| `shots` | Who can be hit by the blaster in there: how far off along a line, and what happens then |
| `push` | Where something ends up that moves by itself, so that it doesn't go through walls |

It also gets `eyes()`, where somebody looks from, for things in their hands, and `who`, a number that is always the same for a player, to strew things by.

**A pocket:** a place that is not out there at all, like the Lost and Found (`src/game/places/lost.ts`). Its body goes into `POCKET_BODIES` and its spot into `POCKET_SITES` in `planets.ts`, not into `BODIES` and `SITES`,
so that no map, course or random door leads there. No ship, no bases, no suit and no other players; its ground is in `surface.ts`, and leaving always means going home. A door has to lead there: the one in the closet of every Bureau does (`game/places/bureau.ts`).

**A place inside something:** also a pocket, with `out` on its body: where leaving it leads, next to something in space or into another place. Then there is no ground and no sun, the light comes from the ceiling, and stars and the moon
stand behind the windows. Its ceiling must not cast a shadow, or it is dark in there. `shared: true` makes it one place where everybody sees the others. To make a ship dock there, `port` on something in space (`src/rules/space/orbiters.ts`)
names the site. The Layover (`layover.ts`) and The Long Weekend (`weekend.ts`) are made this way.

<a id="where-a-place-ends"></a>**Where a place ends:** whatever is painted, flat or only there to be seen from afar must never be reached. A place whose view goes on has an edge, `s.bound(outline, say)`: a closed line on the ground that holds whoever walks, flies or lands, and a line to say about it (`rules/places/bounds.ts`).
An edge has a cause one can see, a fence, a railway, a road with cars, and things behind it that go on for a while. Never a wall out of nothing. `exoedge.ts`, `plazaedge.ts`, `sugaredge.ts` and `draftedge.ts` in `src/universes/` are the examples.

**Gates in a town** that lead to other places are all blue. What tells them apart is the sign, with a color and an emblem (`scene/kit/emblems.ts`).

**The two stops on the way** are the measure for a small place: one thing one sees first, and everything else leads to it. In the Layover that is the moon, which doesn't fit into the window at the end of the hall; one comes in on top of the
stairs, and three lines on the floor lead to the gates, the food and the repairs. Its floors are at 0, 14, 20 and 38 feet (`HALL`). Its hall casts no shadows, since they would end 90 feet from the player: shade under the galleries and light from the
roof are painted on the floor. At the Last Stop (`worlds/laststop.ts`) it is the hole: all light comes from there, everything leans that way, and whatever isn't on a chain leaves, the road and the coffee out of the sign included. So its back is
glass. Where the moon and that light are is in `worlds/skies.ts`; a dozen makes of ships to park anywhere are in `worlds/hulls.ts`. `worlds/stops.test.ts` walks through both, to everything one can do and everybody one can talk to:
add a new place to its list. To look at a place from many spots, and to measure it: `tools/film/views.ts`.

**A place under something:** a pocket with `under` on its body, as the lab (`under.ts`): no sky and no stars, and whoever leaves it steps out of the hatch at home.

**A place that goes down:** Downstairs, a pocket with `hollow` on its body and `low` for how deep one may fall before one is handed back. The floors, stairs, rails and the well are plain numbers in `src/rules/places/downstairs.ts`, with one height for every spot, so
that a test walks it: from the door to every ring, to everything in `DOWN`, and never over an edge. It is large (the shaft is half a mile across), so it is made in parts: `worlds/carve.ts` has the ways to cut rock, `cavern.ts` the rock, lava, falls and sky,
`sleeper.ts` who sleeps in it, `downparts.ts` the furniture, and `downstairs.ts` puts them in place. Its light comes from below: `way` and `air` in its look (`rules/space/systems.ts`) turn the light and color the distance. Its sound is `depth()` in `sound.ts`.
In the film studio it has a scene for each ring, `downstairs` to `downstairs-ice`.

**A room for a derelict:** its kind in `src/rules/places/derelict.ts`, which puts the rooms together and knows who sees whom through which door, and its colors and furniture in `LOOK` and `FURNITURE` of `weekend.ts`. Keep the middle and the doors free: a room is
32 feet wide, and the doors are in the middle of its walls.

**A machine at work:** its kind, its facts and its site in `machines.ts`. They drive, stop, look at rocks and at whoever comes close. Facts must be true: say what the
real one did.

Everything out there is our own design. A nod to a show or a game is fine, its characters, props and words are not.

## Next Thursday

The end has been announced for next Thursday, for four hundred years. Every Wednesday there is a farewell party: they give everything away, forgive everybody, and finally ask the person at the next table to dance. What comes at midnight is a comet, and it is a bus. Line 41 stops before the hall, nobody gets on, and Harold, who drives it, believes that they all come out to wave. Then everybody is a little embarrassed, carries their chair home, and the committee moves the date. Nobody is hurt and nobody has to be told: they know. The timetable stands behind a pot plant for a reason.

- **A week there has two days, and takes 13 minutes.** Nobody has to wait for a real Wednesday. It goes by the server's clock, so that everybody on the square sees the same second: chairs out (45 s), party (495 s), the last minute (60 s), Thursday (90 s, the bus stands from 20 to 69), and the morning after (90 s).
- **`rules/places/thursday.ts` knows who is where at any second:** the forty who live there, the bus on its way, and what the board says. `game/places/thursday.ts` only draws it. In development `week_ = 540` in the console moves the week on by so many seconds.
- **What the comet is stays hidden** until three seconds before midnight, and neither the site, its film nor the notebook tells.
- **Nobody is from there.** They all came for one evening, and had given away the way home by ten. The letter that Tilda gets with the postmark *Next Thursday* was mailed at the gate.
- It was asked for by somebody who had thought of an episode of a cartoon in which people celebrate the end of their world. Ours has nothing of its places, people or jokes, and that stays so.

## What a town should be

The worlds in `src/universes/` (The First Draft, Exo, Zorbo Plaza, Twin Dunes, Sugarfall, Downstairs) are the measure. A new one is a file next to them.

- **One idea, and everything follows it.** A town between the ribs of something very large; a mall that goes around a planet. If it can be said in a line, one remembers it.
- **Real size.** A story is 11 to 19 feet, a street 26 to 60, and something in sight is at least 100 feet high. No model villages: from where one arrives there is a street, not a view over roofs.
- **One thing to walk to.** It stands at the end of the first look, and something in front frames it: a gate, two rows of houses, an arch. A second one shows once one is there. Backs and roofs are looked at as well.
- **Near, middle and far.** Close by there are things of a hand's width: handles, crates, signs. Further off a skyline, and behind it something large enough to close the picture.
- **Life.** 60 to 200 on their feet, in both directions, some in groups, something in the air, something that drives. Seven or more things to do, and somebody with a name every minute's walk.
- **Large ones** have a place of their own in `large.ts`: one or two for each world, off every path, busy with something ordinary. Measure the room for them first.
- **What it may cost.** About 400,000 triangles in the world, 150 draw calls in a picture, half a millisecond a tick, and two seconds to make.

| In `kit.ts` | |
|---|---|
| `Pile` | Everything that stands still, poured into a few meshes by place. `lit` for what shines by itself, `dress: vivid(0.3)` so that shade keeps its color |
| `troupe` | Everything of which there are many, moving or not: cars, birds, kites. `posed` makes one, with a second pose to flap to |
| `crowd` | Who walks a path or stands around: strangers out of `aliens.ts`, each caught in a few moments of their step |
| `atDistance` | Those with a name, as one mesh each while they are far off. After everybody has their place, before `live.build()` |
| `letter`, `loop` | Signs, and ways to go around for good |

More of the stage: `decks` are floors one can walk on and under, at any height. `floors` with a `slope` are stairs and ramps; without one they lift whoever is there, so they are for low steps only. `pushes` keep one out of whatever isn't a box.
An `act` with a `y` counts only on that floor. Somebody with `sells` says their line and opens the counter. `WIDE` in `surface.ts` is how far the ground stays level.

## Outposts

On land that isn't famous, `K` builds: domes, greenhouses, drills, a landing pad, a flag to design yourself. The first thing somebody builds makes the site theirs, and the ground is made level for it. Rules are in
`src/rules/space/outposts.ts`, what stands there in `camp.ts` and `modules.ts`. Whoever has the most outposts on a body, and at least five, far enough apart, holds it.

## Without a server

A town, a planet and the ground on it are made in the browser. Only outposts, other players and the map of the earth come from the server, and the map is kept
once it was fetched.

## Universes that are games of their own

Asked for by the user on 2026-12-28. What is built is the four places [under construction](#under-construction); no game in them is.

**The idea.** A universe may have rules of its own. Behind some doors there is no story and nothing to collect: there is a game, with its own way to win, and one leaves when one likes. So the Exoverse can grow for as long as anybody has ideas, and every new one is a door that was shut the day before.

**Not all of them are games.** The user on the same day: some can be novel, some alternative realities, and "maybe we get sponsors". So there are four kinds, and the star chart shows which one a door leads to:

| Kind | What one goes there for | For example |
|---|---|---|
| **Sights** | To see something that can't be, and stand in it | A world without a down; one the size of a room, seen by an ant |
| **Other earths** | Home, with one thing different, all the way down to one's own street | It rained once and never stopped; nobody invented the wheel; cats won |
| **Games** | To win, or lose loudly | Below |
| **Guests** | Somebody else's world, made with them | Only with a signed license, marked as such at the door, and switched off when that ends. Nothing in our story, our things or our look may depend on one. Until then no names, characters or lookalikes of anybody |

Other earths are the cheapest: our own map with other rules, so each covers the whole planet from the first day.

**Under construction.** A few universes can be visited before they are done, and say so. Four to begin with: the two games below, an earth on foot, and an empty lot. When one opens, the signs come down and the crew moves on to the next ([how they are made](#under-construction)).

**1. Karaoke.** A whole world of it: a street of karaoke houses, a big stage on a square, machines that take themselves very seriously.

- **Rooms:** public (whoever walks in), for one's group, or only for those one invites. The door says which, and how many are inside. Whoever opened the room decides who comes in, can mute and can show somebody out.
- **Singing:** the words run along with the music, the one with the microphone stands on the stage, the others sit, clap, wave lights, and sign up for the next song. Points only if the room wants them, and never mean ones.
- **The voice** goes from browser to browser within a room, or over a relay for large ones. It needs a page over https and a yes to the microphone; without one, one can still be the audience. Nothing is recorded. Whoever sings hears the music on their own computer, and the others get voice and beat together, or it never fits.
- **Real microphones** (wanted by the user on 2026-12-28, not to be built yet): a karaoke microphone or an audio interface, not only the one in a headset.
  - **Which one:** a list of every microphone plugged in, a meter to see that it hears something, and the choice is remembered. Plugging one in during a song offers it.
  - **Two on one sofa:** two microphones, or both sides of one receiver, are two singers with a level each, for duets on one computer.
  - **As it is:** what browsers do to voices for calls (echo, noise, loudness) ruins singing, so it is off for whoever wears headphones. With loudspeakers the echo filter stays on, or the room hears the song twice.
  - **Hearing oneself:** through the game with a little echo, if the way there and back is short enough, which is measured once with a clap. If it isn't, we say so and advise the monitor of the microphone itself.
  - **In time:** the voice is sent with the place in the song it belongs to, so that a slow microphone, such as one over Bluetooth, still fits the beat for everybody else.
  - **Two singers in two places** never hear each other at the same moment. They take turns by line, and for lines together each sings to the music alone and the audience hears both in time.
  - **Points** are worked out on the singer's own computer, and only the number leaves it.
- **Songs:** only what we may use: our own, songs whose rights have run out, and free ones with their credit. Hit songs and their words need licenses that we don't have. A song is a content folder: the music without the voice, the words with their times, the license.
- **Strangers with microphones** need care from the first day: mute and report on every head, public rooms can be switched off in the settings, and nobody's voice is heard by strangers before they have opened a public door themselves.

**2. A hunt in the dark.** One hunts, four or so hide, and there is something to get done before one can leave. Our own place, creature, rules and names, and nothing taken from *Dead by Daylight* or its like: here it could be a night porter who only wants everybody out of the building, in a hotel whose corridors move. Frightening and funny, no gore. It needs what the other games will need too: a round with a beginning and an end, sides, a lobby, somebody to fill in for whoever leaves, and a server that decides who saw whom.

<a id="racing"></a>**3. Racing.** Decided by the user on 2026-12-29: races leave our earth and get a universe of their own. What works on day one there is what ran in our streets: a start, a ring of gates laid along real roads, opponents who drive, a countdown, a place at the end (`game/work/racing.ts`, which nothing loads until then, and `rules/play/race.ts`, whose gates the training trails use as well). To do: its ground and its look, a round on the server that keeps the time and pays, a garage of cars that are all alike, and the sign. No money from it counts on our earth until the server measures the race itself.

- **Real courses, later:** ovals and road courses that are on the map already (`highway=raceway`), raced where they really are. Under invented names, with stands and boards of our own: no brands, no leagues, no logos, no real names of tracks or drivers.

**What to build once, for all of them:** a *round* on the server (who is in it, which part each plays, what counts, when it ends, one goroutine for each, no story rules inside), a *lobby* at the door (public, group, invited), voice as a part of its own, and a universe as a folder with its world, its rules and its sign. Then the third game costs a fraction of the first. A race track and hide and seek are the smallest ones to try it with.

### A town in the margin

Somebody in the First Draft had room left at the edge of the sheet and drew an island there. It wants a mayor. One lays roads, houses settlers, sees that there is bread and planks, and after a
term is told how it went. This is [Inkline Town](https://github.com/SandroMaglione/inkline-town) by Sandro Maglione, as a game inside ours. "The Margin" is a working title.

- **What is theirs:** the rules, in `src/game` over there. They run without a page: a town is founded with a charter, takes edits ("a road from here to here"), goes on by a fixed step and gives
  back a snapshot. That is all we need, so we keep it as it is, in a folder of its own, and take over what they improve.
- **What is ours:** everything one sees and touches. Its buildings are made again as our shapes with our ink, and it is played with our keys, our controller and our menus. Its own drawing (PixiJS)
  and its own pages stay out: a second renderer next to ours would cost a laptop more than the town does.
- **How one plays it:** the island lies on a table as large as a house. From the edge of the sheet one walks up to it and leans over, and the view goes to that of a mayor. Straightening up leaves the
  town running. One can also shrink and walk its streets, which only we can do.
- **Together:** the server runs the rules of a shared town, as it decides everything. The rules are TypeScript and our server is Go, so to begin with a town belongs to one player and
  only what it earned goes to the server, with a limit on how much. Friends can come and watch. Shared towns come after that.
- **What it owes:** the code is under Apache 2.0, and what it runs on (Ritmo, Effect) under MIT. We keep its LICENSE and NOTICE in that folder, say in each file we changed that we did, and name it on
  `/credits`. The name and logo of Typeonce are not ours to use, and the universe gets a name of its own. It would be polite to write to its author before it goes online.
- **In this order:** its rules in a worker with a test that plays a whole term; the island and its streets; the 24 buildings; people and carts; the mayor's menus; the way in from the First Draft.

### Blocks

A world of cubes that one digs up and builds with, of our own name and look: paint and ink as everywhere else, and nothing that looks like the game everybody thinks of. What it asks of the engine:
pieces of 16 or 32 cubes a side, turned into faces by workers, with neighbors of the same paint joined into one; a piece is only made anew when something in it changed; far pieces are plainer. The server keeps
what was changed and not the world itself, which comes out of its number as our stars do.

## Under construction

| Universe | What is coming | What one can do there today |
|---|---|---|
| **Offkey** (`offkey`) | Karaoke | Test the microphone on the big stage |
| **Late Checkout** (`checkout`) | A hunt in the dark | Touch the switch: the light goes, and the corridor leads to another door |
| **Earth, on Foot** (`onfoot`) | Our earth, without the wheel | Whistle for a car. The next one that walks by sits down next to you |
| **Your Idea Here** (`yours`) | Nobody knows | Pull the lever, and see one idea after another in cardboard |

They come after the Layover, need no quest and give nothing. One gets there as to any other universe, with what opens a door to those. In each there is a door home, and a white service door to the next one. A ship comes down outside of the painted sky, wherever it was headed, and the stage door leads in.

**The mailbox** takes 3 to 400 letters, five a day from everybody. Only the host reads them, in any of the mailboxes, and no other player ever does. The numbers are in `IDEA` in `works.ts` and in `internal/ideas`: change both.

**To add one:**

1. `web/play/src/rules/universes/works.ts`: its id, name, sign, dates and `ready: false`. Until that is `true` it is in no menu, on no chart and unknown to the server. To see it anyway, open the game or the film studio at `worlds.localhost`.
2. `beyond.ts`: a body with `works: true`, far enough from the others. `culdesac.ts`: its color. `surface.ts` (`LOOKS`) and `globe.ts`: its ground, from close by and from orbit.
3. `universes/<id>/inside.ts`, listed in `MAKERS` in `towns.ts`. It begins with `set(...)` from [`site.ts`](../web/play/src/game/places/site.ts) and ends with `done()`. That gives the painted sky, the painter, the sign, cones that stand and cones that float off, the crew and its lunch, the mailbox and all the doors. The rest is yours: something that works, and something that doesn't yet.
4. `universes/outside/works.ts` (`OWN`): what its finished half looks like from outside.
5. Its id in `stops.test.ts`, which walks up to everything. Then `make content` and `make test`.
6. Look at it, moving, from inside and outside, and then set `ready: true`.

**Limits:** 150 draw calls and 400,000 triangles in there, and 13,000 from outside. Whatever moves by itself stays out of whatever else does: [`stroll.ts`](../web/play/src/universes/onfoot/stroll.ts) is an example, without a screen, so that a test can watch it for ten minutes.
