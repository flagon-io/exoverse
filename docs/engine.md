# The engine

What draws and runs the game in the browser: three.js for the graphics card, and everything else our own. This says what goes where, who owns what, and what a picture may cost.

## Layers

`web/play/src` is six folders, and each may only use those above it. `tests/layers.test.ts` checks that.

| Folder | What is in it | Knows about |
|---|---|---|
| `rules/` | What is so: homes, the earth, space, the story, prices, how one walks. Runs without a screen, and most of it exists on the server as well | nothing else |
| `engine/` | How anything gets on the screen, into the speakers and out of the keys: `render`, `paint`, `sound`, `input`, `base` | rules |
| `state/` | What this browser knows right now: who is playing, the story so far, the line to the server | rules, engine |
| `scene/` | What things look like and how they move: `people`, `homes`, `things`, `earth`, `space`, `vehicles`, `light`, `kit` | rules, engine, state |
| `game/`, `universes/` | What happens: walking, flying, building, quests, the places one goes to. A universe is a folder with its ground (`inside.ts`) and its shape from afar (`outside.ts`) | all of the above |
| `ui/`, `app/` | Everything made of HTML, and the only place for `.tsx`. `app/` has the pages | all of it |

- A file that draws ends in `.ts` when it draws in 3D and in `.tsx` when it draws in HTML, and the two never share a folder.
- A test lies next to what it tests. One about several folders lies in `tests/`.
- 19 files still reach up a layer. They are listed in `tests/layers.owed.json`, which may only get shorter.
- **It is `rules` and not `world`,** as there are many worlds. What is true in all universes is in `rules/`; what is only true in one belongs in the folder of that universe.

## Who owns what

There is one of each of these, and whoever needs it asks for it.

| What | Where | Note |
|---|---|---|
| The renderer, two cameras (from outside, and through the eyes) | `ui/Stack.tsx` | Should move to `engine/render`: it isn't about HTML |
| Light: the sun and its shadow, three sides, the sky, the torch | `ui/Stack.tsx`; its color and hour from `scene/light/daylight.ts` | The hour comes from the server. No thing brings a light of its own: lamps are paint that shines, and `lamplight.ts` |
| Ink, dots and the last pass | `engine/render/pen.ts` | |
| How much of a picture there is | `engine/render/quality.ts`, moved by `pace.ts` | Everybody reads it, nobody else writes it |
| Shaders, and when they are ready | `engine/render/programs.ts` | |
| Sound | `engine/sound` | One `AudioContext` |
| Keys, controller, touch | `engine/input` | All three end up as the same keys |

## One picture

1. **Time.** How long since the last one, at most a tenth of a second.
2. **Input,** then **the player** and whatever they ride.
3. **The world around them:** what has to be loaded or let go of, doors, people, cars, weather.
4. **The camera,** which comes after everybody has moved, or things would tremble.
5. **Light,** and the shadow where something moved.
6. **The picture:** `pen.ts` draws the scene, notes which way every surface faces, finds the lines, prints the page, and smooths it.

## What it may cost

The game has to run well on a laptop without a graphics card of its own. We measure on Intel's UHD 770, which is about what is in one, at 1424 by 805:

| | Before | Now |
|---|---|---|
| In front of the house | 16 pictures a second | 35 |
| In a park in the middle of a city | 13 | 42 |
| Walking there | 14 | 40 |

These are what it does by itself, after a few seconds. What helped, in order of how much (2026-12-29):

| What | Saved, of 76 ms |
|---|---|
| Neighbors' furniture is no longer drawn from where nobody can see through a window | 18 ms |
| Four looks at each dot given up, as the last pass smooths edges as well (only on slow machines) | 13 ms |
| Which way a surface faces is written down once instead of worked out 15 times for each dot, and the ink is three small programs instead of a large one, which this chip runs at half the speed | 6 ms |
| Towns are plainer far away; corners that are the same are sent once; strips on the ground go where they are thinner than a dot | 1 to 5 ms, by the place |

On January 1, 2027, in Central Park, where this chip draws three million triangles for a picture. Each step as it chose by itself, before and after, at the same spot:

| | Before | Now |
|---|---|---|
| Pictures a second | 33, at 0.72 of the sharpness | 43 to 50, at 0.85 |
| Walls and things | 8.6 ms | 4.4 ms |
| Houses far away | 3.2 ms | 1.0 ms |
| The ground | 2.2 ms | 1.4 ms |
| The title, in pictures a second | 21 | 58 |

What held it up there was corners and not dots: drawn four dots wide, a picture took nearly as long. So a plainer step of the ladder was little help, and these were:

- **Which corner says what is flat over a triangle** (`engine/render/lead.ts`). WebGL takes the last one and Direct3D the first, and on Windows a browser makes up for that with one more program for every triangle. Asked for the first one, it has nothing to make up for. Every renderer that draws something `flat` has to be told.
- **A far house has 10 corners instead of 42** (`raise` in `square.ts`). Each of its walls has a shade of its own, and that is now said by one corner for the whole triangle, so that two walls and the roof can share the rest.
- **What lies on the ground comes in squares** (`engine/paint/squares.ts`), and those out of sight are not drawn. They are stretches of one list, which `programs.ts` picks from in every picture. With a mesh for each there were 900 calls instead of 600, and the processor lost what the chip had won: 43 pictures a second instead of 50.
- **The ground only works out rock where there is some** (`ground.ts`). What goes by its neighbors, such as how wide a line may be, has to be known before that: a dot can't ask them where not all of them come by.
- **The title uses the ladder as well.** It looked at each dot four times on every machine. What it finds out is not kept, as there is far less in it than in the game.

The last of the six passes of a picture sometimes seems to take 5 ms on a timer. That is the chip waiting for the screen.

**A block of houses behind other houses is left out** (`engine/render/skyline.ts`, `hideBehind` in `neighborhood.ts`). In every picture the walls within 900 ft are put up around the eyes, the closest first, in 1024 slices of the view, and a block whose box ends below them isn't drawn. Its shadow still is. It only errs by drawing too much: a shop one can walk into, a landmark, a ruin and a house that isn't there yet hide nothing, and a tower only hides with its lowest 60 ft. In a street of San Francisco, New York or Chicago that leaves out 60 to 150 calls and saves some 2 ms of 25 on this chip. To check it, hidden blocks were drawn last and the chip asked whether any dot of them would have been seen: never in 580,000 times, walking and turning in seven places. That is how to check it again after a change. A screenshot misses what only shows while the houses are still coming in.

**So are squares of the ground behind houses.** What is painted on the ground (streets, lawns, paths) already came in squares, and each is now asked about among the blocks (`Square.behind`). In a street of Chicago or San Francisco that is a third fewer triangles, and 1.5 to 3 ms less for a picture. Asked of the chip as above, 5.9 million times in eight places, a square would have been seen six times, each for one picture and from more than 1,500 ft. Whoever asks again has to turn off `polygonOffset` for it: paint is pulled towards the eyes, by several feet that far away, and comes through walls when it is drawn after them. In the game it is drawn before them.

**The ink only looks where something bends** (`SPOTS` in `pen.ts`). It goes by 16 spots around a dot, and most of a picture is a wall, a street or the sky. One over the distance runs across any flat face at the same slope from dot to dot, however it is turned. So a pass of an eighth of the size notes for each 8 by 8 dots whether that changes anywhere, and everything that isn't next to such a square has no ink. That leaves 8 to 45% of a picture to look at and saves 1.5 to 3 ms on this chip. Drawn both ways for 128 pictures in four places, not one dot was different. The limits have to stay below those in `LINES`: whoever changes one changes both.

**Thin strips fade before they fall apart** (`FADES` in `neighborhood.ts`). The dark edge of a path is 0.12 ft wide. Seen across, that is less than a dot from some 30 ft on, and it came and went from dot to dot. Edges, joints and curbs now get fainter with the distance and are gone by 50 to 200 ft, and squares of them that lie further off aren't drawn. The line on a curb lies a hair below its top on the side of the street. Along the very edge it was whole from the street and in dashes from behind. The fine pen for windows and furniture (`finePen`) fades the same way.

**Shadows are drawn without a color** (`programs.ts`). three.js needs a picture next to the depth, and for each of its 16 million dots one was written that nobody reads. Without that a picture of the shadows takes 4 ms instead of 11 on this chip. As one is made for every fourth picture, that was also what made the pace uneven.

Those three together, in pictures a second at x0.85, at one home each: a street in San Francisco went from 52 to 55, one in Chicago from 51 to 62. Two homes or two runs can't be compared, as they differ by more than that. So one browser opened the old program and the new one in turns, three times each, with the same account.

In such a street the chip works some 12 ms on a picture: 1.5 for the ink, 1 for the shadows, 3 for the ground close by, and the rest in some 20 small programs. The processor waits for it two fifths of the time. Two thirds of what it does go into the picture, most of that into handing over one thing after the other. The game itself (doors, people, weather, walking) takes a tenth. A list of numbers for a shader
that hardly ever changes is best kept in a `Float32Array`: one of vectors is packed anew for every material.

**The homes of others** (`expect` in `neighborhood.ts`) are built two at a time, the closest first, and their furniture comes in once all of them stand. Before, all began at once, each waited for one worker that joins walls, and was shown when the last lamp hung. Until one is there the house of the map stands in for it and is the bar that fills, dark and then green (`scene/homes/pending.ts`): a ring over the roof was lost from high up. Three neighbors, in seconds after the page was opened, in development, 2026-12-31:

| | Before | Now |
|---|---|---|
| The first stands | 13.4 | 6.7 |
| The last stands | 17.3 | 8.8 |
| The last is furnished | 18.9 | 10.7 |

A house itself takes 1 to 2.5 seconds. What took longer was that it only began once its street was drawn, so now it begins as soon as the map of the street is there (`begin`). The street one is going to is drawn before its neighbors, even if its map comes last. In front of a door the curtain goes up once 300 feet around it stand, and the hills come in behind. An address in another town, in seconds after the click, built for release, 2026-12-31:

| | Before | Now |
|---|---|---|
| Its house stands | 5.4 | 3.0 |
| The curtain goes up | more than 9 | 5.2 |

**Drawing a tile of a town** (`drawTile` in `sketch.ts`, in a worker) takes 0.2 to 3.4 seconds on a fast computer. It asked of every building, plot and street where it only needed those close by (`rules/base/spots.ts`). Now it asks these, and what it draws is the same to the last bit. Nine tiles each, one after the other, 2026-12-30:

| City | Before | Now | Saved |
|---|---|---|---|
| New York | 5.6 s | 5.2 s | 7% |
| Paris | 9.2 s | 8.3 s | 10% |
| San Francisco | 10.7 s | 9.5 s | 11% |
| Tokyo | 14.4 s | 11.2 s | 22% |

Most of it came from the plots around shops. The same for the street that each guessed house looks at (`rough`) was tried and saved nothing.

**Explore next to utahtransit.app**, both over the middle of Salt Lake City on this chip, in milliseconds for a picture, January 1, 2027. Theirs shows more of the city from higher up, ours has ink, shadows and trees. Explore had been left without the ladder and drew everything at its best, however long that took (`rhythm` in `game/explore.ts`). What it finds out is not kept, as a city from above is more than a street.

| | utahtransit.app | Explore before | Explore now |
|---|---|---|---|
| Standing still | 19 | 36 | 18 |
| Turning | 31 | 50 | 22 |

The far ground has half a million triangles in such a picture and takes 0.7 ms, so it isn't worth making plainer.

**A large window on a large card** was slower than a small chip with a small window, and it was neither the card nor our code. Measured on January 1, 2027, on an RTX 4090 at 3440 by 1440 on the first step of the ladder, in a dense street of San Francisco, old and new in turns, without a limit on the pictures. Milliseconds for a picture, one number for each round:

| | Before | Now |
|---|---|---|
| Standing, the usual picture | 25.5, 36.6 | 6.0, 6.2 |
| Standing, the slowest one in a hundred | 68, 136 | 10, 14 |
| Walking, the usual picture | 22.7, 34.2 | 6.3, 6.2 |
| Walking, the slowest one in a hundred | 39, 68 | 13, 13 |
| Running for 40 s, pictures of more than 33 ms | 101 of 1,944 | 1 of 5,592 |

Other programs were running, so the numbers of before differ by far more than a tenth. What is left between the two is larger than that. The last row was counted under a profiler, which makes both slower. On the UHD 770, with the 60 pictures a second that people have, the chip is still the limit at some 14 ms, and the slowest one in a hundred went from 24 to 54 ms to 19 to 36.

- **The stencil is not copied** (`resolveStencilBuffer` in `pen.ts`), which was nearly all of it. A picture with four looks at each dot is made into a plain one at the end, with its depth, and three.js takes the stencil along. Going by the time it took, Chrome does that on the processor on this card: 6 ms in a small window and 32 in a large one, of a thread that no profile of the page shows. Nobody reads it afterwards. Whoever adds a target with `samples` and a stencil has to say so again.
- **The check for hidden houses asks only about what is in view** (`wedgeOf` in `skyline.ts`), measures a tile again only when the land changed, and makes no lists anew. It takes half as long. Drawn with and without it in 40 directions, not one dot was different.
- **Traffic takes a third** (`traffic.ts`). Where cars have to stop is kept until one has gone 100 ft, a driver is only told of what is near, and the arms and legs of people far away move in every second to eighth picture, by the distance.
- **Better land is worked out a few rows in a picture** (`coming` in `neighborhood.ts`) and put down when all of it is there. It took up to 140 ms at once. While one walks it is laid on every 128 ft instead of every 500, in thinner strips, and while it glides into place how steep it is, which only colors it, is worked out in every fourth picture.
- **Shops are worked out for 2 ms in a picture** (`roomOf` in `stores.ts`), and what a spot is inside of is asked of the boxes around lots and houses first (`rules/base/under.ts`).

**At home** it was the number of things that are handed to the card, some 970 in a picture, and now 700. One costs the page about a hundredth of a millisecond, whatever it is.

- **All the lamps of a floor are one shape** (`scene/homes/glows.ts`). How bright each of them is stands next to its corners, so switching one on writes a few numbers. Each had a shape, ink and a paint of its own.
- **What is smaller than a dot is left out, and so is what has nothing in it** (`engine/render/specks.ts`, asked in `land.ts`). Only the pen says from where it looks, so mirrors and screens have all of it.
- **What one points at is looked for in rows of triangles** (`engine/paint/chunks.ts`), each with a box around it. A house is one shape of many thousands, and all of them were asked: 10 ms in every sixth picture.
- **How high something stands** is asked thousands of times in a picture, and now only costs something next to a house with a foundation (`proppedAt`).
- **The hatch stays in the shed or the garage it is in** (`around.ts`). It was looked for again every six seconds, 20 to 40 ms each time, because a shed counts as built on. Out in the yard it is looked for less and less often while the same spot comes out.
- **The globe is drawn by a worker** (`dots.worker.ts`). It was a second and a half of work for the page, in the first moments of every game.
- **A new house, or a famous place, gets its own ground at once,** and the land around it follows a few rows at a time. All of it at once was 77 ms.

Measured on January 2, 2027, on the same card and screen, under a profiler, twice each and in turns, while other programs kept 4 to 6 processors busy. Before already had the rows of triangles in it. Milliseconds for a picture:

| | Before | Now |
|---|---|---|
| At home, the usual picture | 9.9, 10.3 | 8.0, 8.0 |
| At home, the slowest one in a hundred | 29, 33 | 21, 22 |
| Walking down a street, the usual one | 7.7, 7.3 | 7.1, 7.0 |
| Walking, the slowest one in a hundred | 23, 21 | 17, 16 |

**Flying** was the slowest thing of all, as the map arrives faster than it can be laid. Nothing of it is the card. What helped:

- **New squares wait in one line** (`engine/base/turns.ts`). They share 3 ms of a picture, or 12 behind the curtain and while the map shifts, however many of them arrive at once.
- **The worker says what color each lot is,** and no longer the page (`sketch.ts`).
- **Shops are passed by.** Above 90 feet a second none is planned or furnished (`PAST` in `stores.ts`). Their fronts are there, and they open up once one slows down.
- **The slopes move along with the land,** instead of being worked out again for all of it. Only the new edges are (`land.ts`).
- **Heights of the far land** are worked out when somebody asks for them.

In milliseconds, before and after, two runs each in turns, at 3440 by 1440 with the profiler on:

| | Before | After |
| --- | --- | --- |
| 150 feet a second down a street, the usual picture | 11.8, 13.0 | 10.0, 10.7 |
| The slowest one in a hundred | 39, 59 | 30, 30 |
| 1,000 feet a second over a city, the usual picture | 16.8, 15.9 | 15.1, 11.9 |
| The slowest one in a hundred | 94, 83 | 42, 31 |

**Driving and walking** hitched for what comes along with a new piece of a town. Now it comes a piece at a time:

- **The land** is laid, colored and put under the houses in rows, a millisecond or so of each picture (`neighborhood.ts`, `land.ts`). What only moves on is moved, not built again.
- **Strangers, finds and what the season brings** come one in a picture. The next walker is cut out ahead of time (`traffic.ts`, `person.ts`).
- **A car is drawn once** for all its colors, and painted after that (`coated` in `solid.ts`).
- **The sound wakes behind the curtain,** if somebody has clicked by then.

| | Before | After |
| --- | --- | --- |
| Driving at 50 miles an hour, the usual picture | 10.1, 10.0, 10.1 | 6.7, 9.7, 10.8 |
| The slowest one in a hundred | 23, 23, 23 | 14, 17, 22 |
| Walking, the usual picture | 8.9, 8.0 | 7.0 |
| The slowest one in a hundred | 23, 20 | 15 |

**Nothing is thrown away in what runs thousands of times a picture.** `const [x, z] = [a, b]` makes a pair, and here the browser really does make it. Twelve seconds of driving or of flying high made 6 GB of that, and now 2.2. So in `joined.ts`, `skyline.ts`, `walk.ts` and the like each number has a name of its own; anywhere else a pair is fine. `GARBAGE=1` with `game.mjs`, and then `garbage.mjs`, says who makes it. One run each on a busy computer, the usual picture: walking 6.9 before and 5.6 after, driving 7.7 and 6.4, high over a city 12.5 and 10.9.

**High over a city** two things were done over and over:

- **How steep the land is** was looked at anew for all of it on every move, and every fourth picture while some of it settled. Now only what has changed waits in one line, which gets a millisecond of a picture (`due` in `land.ts`).
- **A tile comes from its worker ready for the graphics card:** its normals and colors packed, its triangles sorted, its size measured (`prepare` in `solid.ts`, `tile.worker.ts`). Putting tiles up took the page 684 ms of a ten second flight, and now 106.

1,000 feet a second, before and after, three runs each in turns: the usual picture 11.1, 10.6, 11.2 and 7.3, 7.8, 7.9; the slowest one in a hundred 27, 27, 31 and 24, 21, 23. Walking and driving are as they were.

**As a laptop,** before all of this work and after it, on January 2, 2027: the UHD 770, four slow cores for all of Chrome, and a screen that asks for 60 pictures a second. Two rounds of ten seconds each, in turns:

| | Pictures a second | Slowest one in a hundred, ms | Over 33 ms |
| --- | --- | --- | --- |
| Running down a street | 48, 26 → 58, 57 | 45, 159 → 32, 34 | 24, 140 → 2, 7 |
| Driving | 37, 29 → 46, 48 | 66, 83 → 52, 52 | 38, 130 → 40, 35 |
| High over a city | 15, 17 → 52, 58 | 720, 579 → 48, 32 | 94, 88 → 35, 4 |

Other programs kept 9 to 30 cores busy meanwhile, hence the spread. **Without a screen to wait for, the small chip falls behind:** the page is quicker than it is, and waits 80 to 100 ms at once now and then. At 60 a second that is gone, so measure a laptop with `HERTZ=60`.

**Until all of a place is there** takes 10 to 30% less than before: 9 s and not 13 on a large computer, 44 and not 47 as a laptop. The page takes about a third less memory on the large one, and as much as before on the laptop.

**A shop that one stops at:** above 90 feet a second none is opened. Whoever stops dead from 150 has the three around them open within half a second, about 200 feet away.

**What still takes long:** the garbage collector high over a city (up to 20 ms, now and then), receiving a tile from its worker (4 to 5), new squares of the far land (4 to 9), and a shop (6). Ships and other indoors have not been measured.

To look for the next one: `HITCHES=40` with `game.mjs` in `desktop/street-test/measure`, and `hitches.mjs`, which says what the slowest pictures were busy with. Where the page waits and the chip is idle, `TRACE=1` shows the other threads of Chrome. `AT_HOME=1` begins at home, and `FLY=150,14` goes 150 feet a second, 14 feet up, which only a host may do. `DRIVE=22` goes by car, 22 feet to the left of the line. `LAPTOP=1` gives all of Chrome four slow cores, and `HERTZ=60` a screen that asks for so many pictures. `FILL=60` says how long it takes until a place is all there, and how much memory that takes. `HOURS=night` is for lamps. `FILM=0.25` takes a picture of the page every quarter of a second instead, to look at. Each run says how many processors other programs kept busy (`others`) and how long the same sum took before and after it (`yard`): with more than 7 of them busy, a picture takes a quarter longer and more. What a call of WebGL costs there can be had with `getError` before and after it, as that waits for all that was asked before.

**The ladder.** `LADDER` in `quality.ts` has six steps. A machine that is slow goes down one or two at a time until it is quick enough, remembers where that was, and tries the next one up now and then. Where nothing on it
helps, the picture is not what is slow, and it goes back up. What goes first is what one sees least. Ink, paint and doors are on every step, and so are people, only fewer strangers of a crowd on the last three ([a crowd](#a-crowd)).

**How something gets plainer with the distance.** Whoever draws a piece of a town with a `Solid` can say `near(() => …)` for what nobody can tell from far away, and `far(() => …)` for what stands in for it. What is thinner than half a
foot is left out by itself. Both are in the same list of corners, sorted so that either is one stretch of it, so nothing is loaded or swapped when one gets closer.

**When adding something:**

- Measure on the small chip before saying it is quick: Chrome started with `--force_low_power_gpu` uses it on a computer that has two. A timer on the graphics card (`EXT_disjoint_timer_query_webgl2`) says what a pass costs. Pictures a second only say what the slowest part is.
- Compare in one go, switching back and forth. Two runs differ by a fifth, as the chip changes its speed.
- A shader that grows can suddenly take twice as long. Two passes are often quicker than one.
- Anything that can be seen from more than a few hundred feet needs a plainer self, and anything indoors has to go when nobody can look in.

### A street full of homes

- **A home is there in full only from close by.** From 440 feet on it is its outside alone: the same walls, windows, roof and plants, made by the same code, but without rooms, and poured into at most four shapes instead of sixty (`scene/homes/afar.ts`). It is built in full again within 300 feet. What is there stays until the other one is done, so nothing pops (`change` in `neighborhood.ts`).
- **Joining walls** (`rules/base/weld.ts`) takes a fourth of the time it did, with the same result to the last digit.
- **The browser keeps the plans of the homes it has seen** (`state/seen.ts`), so a street one knows is there without asking for any of them. The map gives each home a mark that changes whenever the home does, or the server. There is room for 500. When it is full, those farthest from one's own home and from where one is go first, and what is around one's own home counts as four times closer (`rules/earth/keeping.ts`). Whoever signs out takes all of it along.
- **When somebody changes clothes,** only they are drawn again, and not everybody around.

Forty homes around one's own, outdoors, in a browser of its own, December 31, 2026:

| | Before | Now |
|---|---|---|
| The last one stands | 25 s | 9 to 14 s |
| Pictures a second on a large card | 58 at 0.60 of the sharpness | 84 to 115 at full sharpness |
| Draw calls | 744 | about 430 |
| Memory | 755 MB | about 420 MB |
| Homes asked for on a second visit | 40 | 0 |

### A crowd

The server has no more than 60 or so strangers in one spot ([copies](server.md#when-a-place-is-full)), or as many as its owner allows. However many players stand around, a browser draws no more than it can (`rules/play/crowd.ts`, `game/company.ts`):

| | On most computers | On a small one |
|---|---|---|
| People with all they have | the closest 12, within 150 feet | 5, within 90 |
| People as one plain shape | 120 more | 50 more |
| Ships in full, and from afar | 6 and 80 | 2 and 30 |
| Names | 30 | 15 |

- **One's own people come first:** friends, housemates, one's party and whoever shares one's ship. They count as half as far away, none of them is left out for a stranger, and they always have their name.
- **A computer that can't keep up draws fewer strangers.** The last three steps of the ladder take 0.8, 0.55 and 0.35 of these numbers (`crowd` in `quality.ts`).
- **Nobody flickers between two ways of being drawn.** Whoever is drawn in full counts as a little closer than they are.
- **Whoever comes fades in,** in 0.7 seconds, and fades out as they leave (`engine/render/fade.ts`). A figure first fills in its depth and then its paint, so one never looks through a shirt at an arm. Their ink gets fainter along with them, and the name comes once half of them is there.
- **New figures are made for 2 ms a picture,** the closest first, so that a hundred who come at once don't stop the game.
- **Ships of the same kind share one shape from afar** (`scene/vehicles/distant.ts`).

A hundred made-up players around one, half of them with a ship, December 31, 2026:

| | Before | Now |
|---|---|---|
| Pictures a second on a large card | 13 to 18, at 0.60 of the sharpness | 70 to 83, at full sharpness, and 47 for the first seconds |
| On the small chip | 11 to 16 | 40 to 43 |
| Draw calls on a large card | 1991 to 3143 | 839 to 1194 |
| Longest stop as they come | 657 ms, on the small chip 1084 | 73 ms, on the small chip 68 |

**A small computer** is one with four threads or 4 GB, or less (`engine/base/machine.ts`). It starts fewer workers for the map, the far land and the walls, and homes are there in full from 200 feet on instead of 300. A browser never says more than 8 GB, and some don't say at all: then the threads decide.

### Until the title is there

The server answers within a fraction of a second; the rest is the browser's work, one thing after the other. So the title only waits for what it shows. The house is closed there, so its furniture and the light of its lamps are worked out once the street stands, or under the curtain for whoever plays at once (`ui/Stack.tsx`). The first hills are laid out once for all of their pieces and not once for each. One's own street, from opening the page to the menu, went from 5.9 to 2.7 seconds on a fast desktop. A browser that was there before shows its last picture of the street after a tenth of a second.

What could begin at the same time used to wait in line: who plays, then their home, then the program, then the map, then those who draw it. Now (`ui/bring.ts`):

- **Who plays and their home are asked for at once,** and their street as soon as it is known where it is (`state/ahead.ts`). The program is still on its way then, and finds the answers when it gets there.
- **Two of those who draw tiles are hired right away** (`getReady` in `sketcher.ts`), so that they have read their program before there is something to draw.
- **Every page names the whole program** (`tools/pack.ts`, after each build). By itself it loads the next part once the one before it has run.
- **Scripts are packed when the game is built** and not when somebody asks, which makes them a seventh smaller. Over plain http a browser doesn't take that and gets them as before.
- **The land goes over in steps of a thirty-second of a foot** (`rules/earth/hills.ts`): 70 to 80 kB for a piece instead of 264.

Somebody's own street in San Francisco, in seconds from opening the page to the menu, with 40 Mbit and 50 ms to the server, on a fast desktop, 2027-01-01:

| | Before | Now |
| --- | --- | --- |
| The first time | 4.6 | 3.6 |
| After that | 2.8 | 2.6 |
| Downloaded the first time | 4.9 MB | 3.3 MB |

What is left is work: drawing the tile (1.4 seconds), running the program (1 second) and the first pictures, for which every shader has to be made.

## The map in Explore

- **Great squares first.** The far map (`scene/earth/quilt.ts`) asks for the coarse square before the fine ones, keeps the whole globe in memory, and lets the small squares stand until the great one is there. Nothing is taken away before what replaces it is drawn.
- **What is no longer in view is no longer fetched.** Panning cancels the squares, hills and streets that were on their way.
- **A block of streets appears as a whole,** once everything on it stands, and the far map dissolves off it.
- **The camera slides along walls** close to the ground and is lifted over roofs further up (`rules/base/push.ts`, `game/explore.ts`). In the places next door it also keeps to where there is something to see.
- **The title and Explore share one stage and one camera.** Whatever the title does to the camera late, it must not do while Explore is open: that once switched off turning for a whole visit.
- **A shop's glass door is shut** until its room is set up behind it.

## What is still wrong with it

- The renderer, cameras and light live in a React component.
- Nine small windows (drafts, the wardrobe, the shop, previews) make a renderer of their own and copy the light. They should share one stage.
- About ten files write to the camera, and some 45 ask for pictures by themselves. There should be one loop with the order above.
- `game/voyage.ts`, `game/play.ts` and `scene/homes/model.ts` are far too long.
- Every universe is in the first download. They should load when somebody goes there, from a list where each says its name, its ground, its rules, its sky and its games. That comes first, as [the town in the margin and the blocks](worlds.md#a-town-in-the-margin) need it.
