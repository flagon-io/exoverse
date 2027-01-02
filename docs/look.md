# The look

Between a wacky cartoon, hand-painted fantasy, a comic book and plain 3D. All of it is made by `src/engine/render/pen.ts`, the last pass over every picture, and by a few habits of
whoever builds things.

| From | What it gives |
|---|---|
| Cartoon | Ink around everything, fatter the closer it is; round trees, fat clouds, large eyes |
| Hand-painted fantasy | Clean painted colors, warm in the light and cool in the shade; shapes one can tell from far away |
| Comic books | Shade printed in dots, a sky in dots, captions in yellow boxes, and letters for noises (`word()` in `effects.ts`) |
| 3D | Real measurements, real sun, crisp shadows in a deeper shade of the same color |

## Characters

People are made in `person.ts`, everybody else in `species/`, and all of them out of the same clay (`clay.ts`). They are one family, wherever they are from (decided December 2026).

1. **The outline first.** Fill it in black: whoever can't be told from the next one that way is not done. A person is a grown-up of about five heads, a bit crooked: a head that is taller than wide and has a jaw of its own, sloping shoulders, a stoop or a stomach here and there, thin but solid arms and legs in real sleeves and trousers, and hands with fingers. Never a round head on a child's body, and nobody is cute.
2. **One thing too large.** A nose, a moustache, a scarf that took all winter. One, not three.
3. **The face is drawn on.** People have two plain round whites close together with a small dot in each, brows of one stroke, a nose that isn't in the middle and a mouth that isn't straight. The others have eyes with a fat line around them, however many and wherever. No half of a face is like the other.
   **Everybody is awake:** there is white over the dot, and they look at something. Ask of each what they are thinking about. Heavy lids are for the few whom they suit, and one passer-by in ten: more of them, and the whole street looks stoned.
4. **Clothes have a thickness,** and a line of ink at every hem. Hair is one mass with a few fat locks, not strands.
5. **Everybody has something to do:** Gus sorts his letters, Tilda throws a can in the air, the cook stirs. For people that is a habit (`habits.ts`), for the others a thing in their hand (`species/wardrobe.ts`), and who has what is in `species/named.ts`.
6. **They live:** they blink, look at whoever is there and now and then past them, and give way when they land.
7. **Somebody from elsewhere is not a person with another head.** A plan of their own, a way to get about of their own, and an ordinary day: a job, a bag, a bad tie. Something with two legs, two arms and a head goes back, unless it is a body that could have grown somewhere (12).
8. **Expressions** are in `rules/people/faces.ts`: neutral, happy, bored, suspicious, annoyed, surprised, worried, smug, tired, curious and busy, larger than life, so that they read from across a street. Everybody has one for when nothing happens, always the same (`restingFace(id)`, or `face` in `named.ts`). `feel(what, seconds?)` makes another, `look(at)` turns the eyes to a place in the world, and both ease in by themselves. A face is one mesh whose corners move (`face.ts`), so a change costs no drawing.
9. **People with a name** are in `cast.ts`, each with a shape on top of what everybody is made of: Tilda has a leaning tower of hair, a sales coat, her rope and an oven mitt, and Gus a hat, whiskers and a stomach. One has to know them from 100 feet away. `buildPerson(paper, TILDA)`.
10. **Size is part of who they are.** Big is 9 to 14 feet and ducks at doors, huge is 25 to 50 and stands next to buildings, vast is 100 and up and is part of the horizon until it blinks. A large one is not a small one scaled up: legs like columns, eyes that are small for it, slow, and always late with its own weight. A foot stays where it was put. And it does something small and ordinary.
11. **Our own. The lesson from a show is fine, its characters are not.
12. **Living aliens lead, objects and robots are welcome as the minority, and silhouettes must differ in body plan** (decided December 28, 2026). Of twenty strangers about nine are *nearly people*, with one thing off, and elves, goblins and the like of our own; six are *grown*: animals, insects, plants, on their hind legs and with a job; three are *chaos*, alive, and nobody knows how that happened; two are *things* that got up. A new body has to be told from all others filled in black: another number of legs, another place for the head, another way to get about. Joking about them is done in the words, not with a cone on the head.
   **On earth nobody looks alien before the ship flies.** Streets, stores, bars and the Visitors' Bureau are people. Who comes out of `stranger()` or `buildAlien()` belongs off earth, or behind `knows` in `src/rules/story/story.ts`.
13. **The people is the unit, not the person.** A crowd of one people looks like a people: colors, patterns, sizes, builds, ages, castes and wear differ, the plan doesn't. How much differs is up to the people: some may all look the same, if that is what they are like (decided December 28, 2026). The site doesn't make a point of it either way. A species that is one person over and over says `alike: true`, as the hive does.
14. **Arms have air.** At rest, walking, waving and talking, there is daylight between an arm and the body, whatever the body wears. In `person.ts` the angle comes from the outline (`hanging()`), and `person.test.ts` measures it. An arm that has nothing to do hangs a little bent, and is never forgotten in a pose.
15. **Nobody hobbles.** A foot that is down stays where it is until it is lifted, steps are as long as the legs allow, the hips are as high as the legs reach, left and right do the same, and whoever stops ends up on both feet. What has no legs hops, rolls, drifts or slides, and that is a motion of its own, not a walk without feet. See [how they walk](#how-they-walk).

### The peoples

`src/rules/people/peoples.ts` has an entry for every species, in plain data: id, name, where they come from, how they live, one thing they say, what varies, and their `kinds` (child, worker, elder, husband, and how many of them there are and how large). It is the source for the Field Guide, and the site has a copy of it made by hand. The body with the same id is in `src/scene/people/species/index/`: `near/`, `folk/`, `odd/` and `robots/`, and the older ones next to them.

**A people has a name of its own:** made up, one and many (Haggelin, Haggelins), never "The" something, and not one that a game, a show or a brand has. What they do all day is the name of a kind (`kinds`), not of the people. The id never changes, since saves may hold it; an id that nobody knows must do no harm.

`stranger(seed)` deals them out as in rule 12. A place that is home to somebody asks for them:

```ts
stranger(seed, { species: 'moth' })              // one people, in the mix of kinds it has
stranger(seed, { species: 'moth', kind: 'child' })
stranger(seed, { species: 'near' })              // or 'grown', 'natural' (both of them), 'chaos', 'things'
stranger(seed, { species: ['toad', 'cuttle'] })  // a town of two
crowd(stage, troupe, { home: 'lizard', homely: 0.35 }) // a third of the crowd lives there
```

Whoever stands in a crowd is made with fewer sides (`crudely` in `clay.ts`) and is whole all the same, eyes included. `await l.stills()` in the film studio shows them all, as they are drawn there.

### Add a species

One file in `src/scene/people/species/index/` (`near/` for one who is nearly a person, on the body in `figure.ts`; `folk/` for an animal, with `kin.ts` for its feelers, eyes and hands), its name in the list in `index.ts`, and its entry in `src/rules/people/peoples.ts`: a test compares the two. From then on it walks about, since `stranger(seed)` deals out every kind there is.

```ts
export const bun: Species = {
  name: 'Bun', high: 2, wide: 1, skins: ['#e8b86a', '#c98b6a'],
  make(b) {
    const top = b.part([0, 0.4, 0], (c) => { c.add(egg({ w: 0.9, h: 0.7, d: 0.8, y: 0.7 }).solid(), b.skin).eye([0, 0.9, -0.8], 0.5, 0.5, { lid: 0.3 }).mouth([0, 0.4, -0.78], 0.4) })
    const legs = [-0.3, 0.3].map((x) => b.part([x, 0.5, 0], (c) => { c.shoe([0, -0.2, 0], 0.8, b.wear) }, b.ground))
    b.spots.hat = { on: top, at: [0, 1.35, 0], wide: 0.5 }
    return (m) => { step(legs, m); top.rotation.z = Math.sin(m.phase) * 0.1 * m.going }
  },
}
```

- In feet, the front is -z, and the feet are at 0. `b.part` is one lump that moves by itself: as few as it needs, since each is drawn by itself. A few thousand triangles for all of it.
- `b.some` and `b.one` roll the dice, within what their people looks like. `b.skin`, `b.wear` and `b.trim` are the colors one is given.
- `b.kind`, `b.young` and `b.old` say who of them it is. A child is not a small adult: larger eyes, less on it, no job. `cloths` and `things` are what this people wears and carries, in place of the hats and bags for everybody.
- `b.spots` says where a hat and a bag go. Leave them out where there is no place for them.
- `m` is how it moves right now: `phase` goes on with every step, `going` and `say` are from 0 to 1. `ride` is how high the hips are, `lean` which side the weight is on.
- Legs go through `step(legs, m)`, and feet are made with `c.shoe`, `toes` or `c.sole`, so that they can stay flat on the ground. Whatever hops asks `hop(m)`.
- Then look at it next to everybody: open the film studio, and in its console `const l = await import('/lineup.ts')`, `await l.species('walk')`, `l.past(['moth'])` from the side over a floor with lines, `l.shadows()` for the outlines, `await l.folk('moth')` for sixteen of one people, `await l.seeds()`, `l.crowd(40)`. It has to hold its own next to the best person there is. If not, it goes back.

### How they walk

`src/scene/people/species/gait.ts`, for people and everybody else. How long a step is and how often comes from the speed and the length of the legs. Each foot is on the ground for some 60 % of its step (less when running), and stays on its spot there; then the heel comes up, it swings past with a bent knee, and lands on the heel. Thigh and shin are worked out from where the foot is. Many legs go in an order that such legs have: `TRIPOD` for six, `AROUND` and `CROSS` for four. Whoever turns on the spot takes small steps.

`gait.test.ts` walks every people at three speeds, and measures how far a foot slides or sinks, how long it is down, and whether left and right are the same (`SAY=1` prints it). In the studio: `l.past(['person', 'elf'], { speed: 14 })`, and `{ speed: 0, turns: 2 }`. Sixty of them take a bit more than a millisecond a frame.

### Add a large one

An entry in `LARGE` in `species/large.ts`, made with the same kit. Its feet go through `b.walk`, which leaves them where they were put, and it says what is in the way (`b.blocks`, with `low` for what one can walk under) and what one can stand on (`b.decks`). Whoever places it calls `giant(kind)`: the top of `giants.ts` says how. In the studio: `await l.large()` for each next to a person, `l.giants()` for all of them together.

### Look at them

In the console of the film studio, after `const l = await import('/lineup.ts')`: `await l.people()`, `await l.feelings()`, `await l.role(GUS)` for somebody with a name, `l.company()` for them between others, `await l.cast()` for everybody that the site shows. `await l.kins(['moth', 'toad'])` shows groups the way `film.kin(id)` takes them for the site: six of one people, with nothing behind them, into `kin-<id>.webp` (who stands there is in `tools/film/kin.ts`). A portrait shows another face with `feel` in `CAST` (`shots.ts`). For far away, `buildPerson(…, { light: true })` is one of five pieces, without ink.

## Guns

Real ones, and our own: no household things, no prop from a show or another game (decided December 2026). They are in `src/game/hands/guns/`, and which one somebody has is in `src/rules/things/guns.ts`.

1. **What makes a portal gun ours:** two jaws at the front, between which the door comes out; a tank along the middle, where one sees what color is left and it sloshes; a dial that turns; and a small screen that says where to.
2. **Every part from the workbench is seen on it,** in its own place, on every body.
3. **Tilda's old one** is scuffed, mended and nearly empty. One's own is clean. The others differ in outline, not only in color: one has to tell them apart filled in black. They are looks and give no power.
4. **Somebody holds it.** Palm on the handle, fingers around it, a thumb on the other side, and the second hand on a large one. It hangs in the hand (`Person.carry`, `Person.hold`) and is never placed next to it. Nothing goes through a sleeve, a chest or a nose, up, down, running and on every build.
5. **First person comes first.** A hand and a sleeve of one's own on the same handle, the tank and the screen readable, the middle of the picture free, also in a narrow window (`tools.ts`).
6. **It has weight:** it comes up, trails behind a turn, nods with the steps and kicks. All of that stands still for whoever wants less motion.
7. Plates with a bevel and one line of ink around them, no hairlines on top. What glows is flat and bright.

Look at them in the film studio: `const g = await import('/guns.ts')`, then `await g.sides('own')`, `await g.steps()`, `await g.held(g.around('haul', 'run'))`.

## Vehicles

As large as real ones of their kind, and none of them a real one (decided December 2026). Sizes and wheelbases are in `RIDES` and `STREET` in `src/rules/things/vehicles.ts`, shapes in `src/rules/things/cars.ts`, and `src/rules/things/bodies.ts` makes a body of a page of measurements. In feet, mirrors not counted; the windshield is in degrees from flat, hood and roof as long as they are along the middle:

| | Wide × long × high | Wheelbase | Tire | Off the ground | Windshield | Hood | Roof |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Car, and the sedan of the streets | 6.1 × 15.4 × 4.8 | 9.15 | 2.1 | 0.56 | 32 | 4.3 | 3.5 |
| Perennial, an old small sedan | 5.6 × 14.9 × 4.8 | 8.6 | 2.0 | 0.6 | 37 | 4.0 | 3.8 |
| Detour, a long coupe with four doors | 6.0 × 16.0 × 4.75 | 9.5 | 2.2 | 0.54 | 32 | 5.2 | 2.8 |
| Sports car, engine in the middle | 6.5 × 14.6 × 3.95 | 8.7 | 2.2 | 0.4 | 23 | 3.7 | 1.7 |
| Delivery van, and the shuttle with seats | 6.8 × 19.0 × 8.4 | 11.9 | 2.3 | 0.74 | 55 | 2.4 | 13.2 |
| Monster truck | 10.4 × 18.0 × 10.4 | 11.2 | 5.5 | 5.4 | 42 | 5.3 | 2.4 |
| Hatchback | 6.0 × 14.2 × 4.85 | 8.7 | 2.1 | 0.58 | 34 | 3.6 | 6.6 |
| Wagon | 6.0 × 15.8 × 4.95 | 9.2 | 2.1 | 0.56 | 35 | 4.2 | 7.3 |
| Crossover | 6.2 × 15.0 × 5.5 | 8.85 | 2.4 | 0.72 | 39 | 3.7 | 6.7 |
| Family car with three rows | 6.5 × 16.4 × 5.85 | 9.6 | 2.6 | 0.76 | 47 | 4.2 | 9.0 |
| Pickup | 6.3 × 17.6 × 5.9 | 10.6 | 2.6 | 0.92 | 43 | 4.5 | 4.2 |
| Golf cart | 4.0 × 8.0 × 6.0 | 5.5 | 1.5 | | | | |
| Fuse, a sport bike | 2.5 × 6.8 × 3.75 | 4.8 | 2.0 | | | | |
| Sunday, a cruiser | 2.8 × 7.3 × 3.7 | 5.15 | 2.0 | | | | |
| Motorbike, a scrambler | 2.6 × 7.0 × 4.0 | 4.85 | 2.1 | | | | |

1. **Glass all around,** in front, behind and at the sides, dark and clean, with one glint that has a hard edge. A van has windows in its rear doors.
2. **Wheels stand in open arches** and stay in them however far they turn. Never a disc on a wall.
3. **Every one has** pillars, door seams, handles, mirrors, wipers, a mouth, bumpers, sills, rims, and a plate without any text. Lamps are plain by day, lit after dark, and brighter behind when it brakes.
4. **Told apart filled in black.** A new one gets an outline of its own, and no badge or face that somebody could name.
5. **Two of each:** some 3,000 triangles close by, and up to 600 from 170 feet on, with the same outline and the same glass. Fine lines are gone before that, so nothing is seen to change (`PLAIN` in `neighborhood.ts`). Motorcycles have only the first.
6. **Never squeezed.** A car in a plan keeps its own proportions, whatever size the plan gives it ([homes](homes.md#cars)).

`cars.test.ts` holds all of that against real measurements of each class. Look at them in the film studio: `const v = await import('/vehicles.ts')`, then `await v.sheet()`, `await v.sheet(['Delivery van'], { close: 1.7 })`, `await v.swap()` for close by and far next to each other, `v.cost()`.

## How the pen works

1. The scene is drawn with flat colors. Creases are hairlines that only leave a mark in the picture's alpha.
2. The pen swells those marks into strokes and finds outlines from the depth, by how far things are and which way they face. Where a thing is too thin to say which way it faces, as at the tip of a leaf, it draws nothing rather than a guess: guesses are black dots that crawl.
   Seen at a slant, ground in front of ground gets no line unless there is a long way behind it: one row of the picture is many feet of lawn there, and every swell of a foot would be a dash. That takes the graphics card 0.02 to 0.03 ms more for each picture at 1264 by 705 (0.09 to 0.10 on the lawn, 0.07 to 0.10 on Fifth Avenue) and 0.15 at 3840 by 2160 (0.73 to 0.88): nobody sees it in the frame rate (December 2026).
3. **What one uses has a border of its own** (`rim.ts`). The pen finds an outline only where there are some inches of air behind a thing, so a rake on a wall or a mug on a table had none and went under. Everything in `yardware.ts`, and the rake in one's hands, is drawn once more in black behind itself, wider by one stroke of the pen. Whatever is new to pick up or to carry goes through `rimmed()` as well.
4. Dots go where paint is in the shade. They lie on the things, not on the screen, so they stay where they are when someone walks by. Their size goes
   in steps by distance, two steps mixed. Dark paint and full light have none, and neither has what is seen at a slant.
5. Colors are graded, and slanted edges smoothed.

Players can turn off the dots and turn on lines that wobble.

## What things are made of

Simple shapes with rich surfaces. A wall stays one flat piece; the bricks on it are drawn by the graphics card, the way an inker does a brick wall: not all of them, but clusters, a few in another shade, some joints broken, more of it at the foot. No picture is loaded for any of this. It lives in `src/engine/paint/finishes.ts`, and the comment at its top is the manual.

`made('ashlar', '#a8937c', { size: 1.5, wear: 2, moss: true })` is a color that also says what it is on. It goes wherever a color goes: into a `Solid`, through the welder, out of a worker.

| For | Take |
|---|---|
| Wallpaper | `paper`: stars, sprigs, stripes or fans |
| Walls of a house | `brick`, `clapboard`, `planks`, `plaster` (from wear 1 on there is brick under it) |
| Walls that somebody had cut | `ashlar`; `rubble` for whoever could not pay for that |
| Roofs | `shingles`, `scales` (slate, towers), `tiles` (warm countries, old towns), `thatch`, `corrugated` |
| Floors | `planks` with `turn: 90`, `tile`, `hex` where it gets wet, `checker`, `concrete`; `cobbles` in a street |
| Ships, machines, bases | `plates`, `corrugated` |
| Anything of wood that is one piece | `wood`: its grain follows the long side by itself |
| What nobody made | `strata`, `bark` |

- **Real sizes.** A brick is eight inches wide. Use `size` for what is seen from far away: 2 or 3 for a tower, 5 for a colossus. Whatever is only ever a mile away stays plain.
- **Wear says how old it is:** 0 new, 1 lived in, 2 old, 3 six hundred years. Most of a street is 1.
- **Not everything.** Trim, frames, cornices and columns stay plain, so that the eye finds the edges. Two busy surfaces next to each other are one too many.
- **What a mason adds** is real geometry, in `src/engine/paint/masonry.ts`: wedges around an arch, cut stones at corners, corbels, soot over a torch.
- **A color that is mixed or cloned forgets its finish.** Give it back with `Object.assign(color, { of: finishOf(…) })`.
- **It never flickers.** A joint is as dark as the part of the pixel that it covers, and what is too small to see turns into its average. Whoever adds a finish measures it: `proof.flicker('finishes')` in the console of the film studio, `proof.plain(…)` to compare with the same scene without any, `proof.cost(…)` for what it takes. The shots `finishes` and `worn` show all of them.
- **A mesh without finishes costs nothing:** it carries no more than before and runs the same program.
- **A shader says what it uses.** `famous/roomy.test.ts` puts the sources of the great buildings together without a screen, in every variant, and looks for names that nobody has declared. A new variant of `roomy()`, `hazier()` or `shaded()` goes into its list.
- **A finish belongs to a family** (`FAMILIES` in `finishes.ts`), at most five to each, and a mesh is drawn once for each family on it. Windows takes four times as long for a shader that is twice as large: all twenty in one took over three seconds, a family takes half of one. What differs from one material to the next is a uniform (`stands` in `land.ts`) and not a `#define`, or each would be a program of its own. `programs.test.ts` and `MOST` in `programs.ts` hold how large it may get: 110 programs for one place, 160 for all one has been to, 72,000 letters each.
- **What that brought** (December 2026, one Windows computer that others were using as well, a home in a park). The longest a page stood still for a shader went from 3.7 seconds to none, and all of them together from 17 to 29 seconds to less than a tenth of one. The first visit after a new build takes 8 to 10.5 seconds instead of 19 to 25, later ones mostly 7 to 10 instead of 14. While others kept the computer busy it was 15 at times, for both. The largest shader went from 82,600 letters to 65,800. There are more programs than before, 84 for a home instead of 65, as they are small and made at the same time. The year 80 adds 33. `sure` in the pen costs 5% more instructions, 2,680 instead of 2,550, and no more time to make ready.
- **What takes long is laid out in steps.** A place is a `Maker` that may be a generator (`towns.ts`) and stops at each `yield`; `voyage.ts` goes on with it for 14 ms of each picture behind the curtain, and a home does the same (`moveIn` in `model.ts`). Whoever writes a new place puts a `yield` between its parts, and `yield* live.ready()` before a crowd is built. The longest standstill of the curtain, before and after, in ms: Rome in the year 80 2345 → 60; Allhours 5000 → 290; Twin Dunes 2720 → 93; Sugarfall 1700, The First Draft 1650, The Last Stop 1480 → 100 or less; home on a cold load 743 → 191. That was a quiet run: with others using the computer the same places stood still for up to 215, and Allhours once for 640. Crease lines come from `edgesOf` in `solid.ts`, which draws the same as three's own and needs no texts for it.
- **The horizon** is there when the curtain opens, or a few seconds later on a busy computer; before, 43 % of it was, and the rest took over half a minute. What held it up was that one square or one block of houses went to the graphics card per picture: now it goes by size, and whoever has fewer pictures gets more in each (`quilt.ts`). A square takes its worker 70 ms instead of 250 outside of towns, and some 300 to 440 instead of 700 in a city. Workers who draw are sent home after a few idle seconds.
- **Memory from the start**, at home in a city, half a minute after the curtain, in MB (December 2026; what the page holds is what Windows counts for it, before a clean-up and after):

  | | Before | After |
  | --- | --- | --- |
  | The page | 1,950, then 1,422 | 1,467, then 1,158 |
  | The graphics process | 2,859 | 1,491 |
  | On the graphics card, of what the game asks for | 2,166 | 828 |
  | - pictures of the far land, and its lights at night | 1,435 | 356 |
  | - corners of houses and everything else | 498 | 208 |
  | - the shadow, and the color next to it that nobody sees | 128 | 80 |
  | - globes, all other pictures, and what is drawn into | 105 | 184: that run had a sharper picture, and more of the globes painted |
  | On the graphics card while flying over the city | 2,291 | 1,005 |

  Four things did it. The far land is packed by its workers the way graphics cards read pictures, at one byte a dot (`bc7.ts`), flat paint exactly as it was. Phones and newer Macs read another kind (ASTC) of the same size, and get that. A card that reads neither gets the pictures as they are, which look the same and take 1.1 GB more on the card. Corners of its houses are whole numbers, 16 bytes instead of 31. The shadow has the thinnest color there is next to it (`shade.ts`). And the yard is only painted, four thousand dots wide, where a sheet of it is laid (`model.ts`). A function that three.js calls after an upload (`onUpdate`) holds on to whatever it mentions, for as long as the picture lives: it takes itself off.
- **While it loads** the page holds the most, in MB, at home in a city (December 2026, 32 processors, so as many workers as there can be; two runs before, five after):

  | | Before | After |
  | --- | --- | --- |
  | The most it ever holds | 3,500 to 3,550 | 2,340 to 2,450 |
  | 15 seconds after it was opened | 3,330 to 3,360 | 1,980 to 2,220 |
  | 20 seconds | 3,160 to 3,430 | 2,040 to 2,400 |
  | On the lawn of a park, the most, one run each | 3,420 | 2,650 |
  | Until the curtain opens, seconds, the mean of seven runs each | 11.9 (8.0 to 14.5) | 10.9 (8.5 to 12.3) |

  Most of it was workers, which are in the same process: each has 100 to 150 MB for its own script and up to 170 MB of lists nobody reads any more. The three that draw the streets were done before the curtain opened and stayed for good (900 MB), as did two for the map and the one that welds. Now everybody goes home after 2 to 5 idle seconds, and whoever needs one hires another: the paper map up to four, since with one it stayed blurred for ten seconds after every step out. The rest is what lay around: a worker reads only the layers of the map it draws, writes over the same sheets for each square, and gives large lists back at once instead of when the browser tidies up (`free` in `slim.ts`). What is left at the top is mostly the six that draw the far land, some 110 MB each, and 650 to 780 MB of lists in the page itself.
- **Downstairs** opens in 5 to 6 seconds the first time, instead of 7 to 8. Two shaders took over four seconds, for one sheet of ink on the river: a shape with a fourth number to its colors was taken for one with finishes, of a kind nobody had said, and so it knew all of them. Now only what says its family gets any (`land.ts`).
- **The ground of other worlds** lies in five squares, each with larger facets than the one inside it. From high up one saw the small ones as a patch with a straight edge. Now each lies down on the next one, corner by corner, with the distance and the height, and is left out once the two are the same (`settling` in `surface.ts`).
- **Lit windows far away** go by the window, then by nine, then by a hundred and forty-four, and then all have the same light, each before it could flicker (`quilt.ts`).
- **Loading the page again** costs nothing extra. A browser keeps the pages one has left, in the same process as the next one: going to `/credits` and back added 3 GB each time (3.3, 3.7, 6.6 and 9.8 GB, and
  0.9 to 2.7 GB on the card). `Shelved.tsx` takes the game down on the way out and has the browser throw it away. Over ten rounds it now stays at 3.3 to 4.4 GB, and 0.9 to 1.0 on the card (December 2026).
  That is more than in the table above only because it was read 4 seconds after the curtain, while the city still comes in: the same page has 3.3 GB then, 2.2 after 20 seconds and 1.5 after 30.
  What there is to save is written down and sent before the game is taken down, and after that nothing is written any more (`hush` in `storage.ts`).
  A draft or furniture that the server hasn't confirmed by then stays in the browser for the next time (`unsent.ts`).
- **Coming down in one's own ship** has no curtain, so what lies below is laid out on the way there, 5 ms of each picture from eight times as high as the ground takes over (`nears` in `voyage.ts`). It is mostly there several seconds early; else the ship goes on over the globe for a moment. Whoever turns away leaves it to `tidy`, which clears it up in small steps. The longest standstill went from 588 to 169 ms on Mercury, and from 181 to less than 70 on Sugarfall.
- **Going in and out does not grow.** Three rounds of the city and eight worlds: buffers 841, 852, 853 MB, JS heap 88, 96, 98 MB, 160 programs, some 840 pictures and 400 listeners each time. Three rounds of Rome, the title, the Editor and the wardrobe: 954 MB from the first to the last.
- **A room with its lamps on is lit as a whole** (`litRoom()` in `land.ts`, five at once): the walls by their paint, `roomPaint`, and whoever and whatever is in there by where it stands, so that people, hands and food look the same as the wall behind them. The lamps are on after dark, and most of the way while the sun is low. The streets under the glass in Milan are two of these, as wide as the shops on both sides. What lies flat outside is `grounded()`, or a slope would come up through the floor.
- **To compare a change in the shaders**, draw the same shots of the film studio with the old files and the new ones, and count the pixels that differ. A shader that doesn't compile leaves out what it draws and says so only in the console: that is how the ink of a whole temple was gone for an hour.

A house doesn't say what it is made of: `cladding()` in `tints.ts` goes by the color of its walls. Reds are brick, browns are planks, sand and cream are plaster, and the rest is clapboard.

## Towns and their shops

A town looks like that town, and no two neighbors are the same shop. All of it is data in `src/rules`, one line per thing, and the server knows the part it needs through `make content`. Run that after any change here.

| To add | Where |
|---|---|
| A chain of ours, or real ones that become it | A line in `OURS`, `brands.ts`. Every trade with many chains has more than one |
| Names for single shops | `names.ts`: a form for the trade (`{S} & Sons Garage`), or a name in one of the pools, which makes one more for every form that begins with it. Surnames are rare or made up: nobody who has a real shop should find their sign. A joke by hand goes in `hand` |
| A trade | `TRADES` and `SHOP` or `AMENITY` in `brands.ts`, names in `names.ts`, a picture in `ICONS` (`scene/earth/signs.ts`), its front in `FRONTS`, and what is on its shelves in `stores.ts` |
| A shop front | A line in `FRONTS`, `fronts.ts`: what lies in the window, what stands outside, what keeps the rain off. How each is drawn is in `scene/earth/shopfront.ts` |
| A style of building | `LOOKS` and a box of degrees in `regions.ts`, a line in `STYLES` and one in `PAINTS` (`styles.ts`), and what people cook there in `LOCAL` (`brands.ts`) |
| A stand-in | A line in `STANDINS`, `standins.ts`: what for, a name, what is built onto the plain house, and where it fits. A new part is drawn in `scene/homes/standin.ts` |

- **A chain stays a chain,** one of ours for each real one. Everything else is a single shop with a name of its own, and none comes twice within 700 feet (`whose.ts`). The same shop has the same name for everybody, always.
- **The sign is serious, the joke is in what they say.** "Fairly Good Auto. It was fine before, you say." One shop in ten or so has a name that is a joke all through, and among bars it is more. Ordinary shops are never alien, and no name or sign is anybody's.
- **Only a real chain becomes a chain of ours.** A word like "donuts" or "motel" in a name doesn't make it one, or every such shop in the world would have the same sign.
- **Styles there are:** New York, American, Dutch, London, Rome, central Europe, Paris, the south, Tokyo, and a plain one for the rest. A few good ones beat many weak ones.
- **A building looks the same from afar as up close:** both take their paint from `PAINTS`.
- **What people believe in is no joke.** A place of worship has a shape, and no sign and no emblem.
- **Ruins** are broken walls and stumps along the real outline, without a roof, a door or a window.

### Stand-ins

Real hotels, churches, schools and the like become one of these. Which one follows from the size, the floors and the country, then from the number of the building. The closest other one of its kind within 900 feet is a different one, if there is a choice.

| For | There are (and what they are made of) |
|---|---|
| hotel | grand (canopy, flags, letters); business (glass, slab, letters); motel (gallery, pole); roadside (portico, pole); guesthouse (gable, blade); hostel (slab, blade, flags) |
| church | steeple (gable, steeple, rose); campanile (gable, campanile, rose); domed (portico, dome, lantern); chapel (gable, arches) |
| mosque | one dome (dome, minaret, arches); many domes (domes, minaret, portico) |
| synagogue | arched (arches, gable); domed (dome, arches, steps) |
| temple, shrine | wide eaves (eaves, steps); two roofs (tiers, steps) |
| civic | town hall (clock, arches, flags); columns (portico, steps, flags); counter (slab, glass) |
| school | old school (lantern, gable, steps); long school (slab, flags, arches); sawtooth school (sawtooth, slab) |
| university | columns (portico, steps, dome); clock tower (clock, arches) |
| hospital | ward (slab, letters, helipad); clinic (canopy, letters); glass clinic (glass, slab, letters) |
| museum | temple of things (portico, steps, lantern); the vault (vault, glass); palace (arches, flags, dome) |
| theater | marquee (marquee, blade); playhouse (portico, marquee); the shell (vault, marquee) |
| station | train shed (vault, clock); arches (arches, clock, slab); halt (eaves, slab) |
| office | glass office (glass, slab); old firm (steps, arches); plain office (slab) |
| mall | atrium (vault, glass); big box (portico, glass) |
| warehouse, factory, hangar | sawtooth (sawtooth, bays); loading docks (bays, slab); long vault (vault, bays) |
| parking | open decks (decks, letters); behind bars (decks, blade) |
| castle, fort | four towers (battlements, turrets, gate); walls (battlements, gate) |
| tower | tower (battlements) |

## Habits

- No textures from pictures (surfaces are drawn by code, [see above](#what-things-are-made-of)), no soft shadows, nothing that shimmers or pops. A building seen up close stands exactly where the plain one stood from afar, as tall as it was: nothing grows out of the ground.
- Nothing fades: things pop up, swell and are gone.
- Two faces in one plane fight over who is in front. Move one, or weld them.
- A sprite that has to be on top uses `depthFunc: AlwaysDepth`. With `depthTest: false` the pen doesn't know it is there, and draws lines through it.
- The way to anywhere is a glowing swirl of goo (`goo.ts`), and the rings in the towns turn the same way.

## Near and far

Explore goes from one street to the whole earth, and three different things draw it: houses with their ink, plain blocks, and a painted map. It must look like one drawing (decided December 30, 2026, after they were seen side by side):

- **Whatever nobody has modeled has walls of blank paper,** near and far: homes, shops, hotels, stadiums (`onPaper` in `rules/earth/styles.ts`). A shop keeps its front and its sign, on a paper house. Its roof has the nearest of our colors to the real one, where that is known ([how](real-buildings.md#the-color-of-a-roof)), and is paper too where it isn't. The palette is `rules/earth/roofing.ts`, for all of them, and near and far read it from the same numbers. A place that nobody has been to may turn from paper to color once, slowly. Only a claimed home and a modeled building have colored walls.
- **A far block has the tone that a near house comes to** once the sun is on it: the paint in `raise()` of `scene/earth/square.ts` is measured from pictures of the near ones, side by side.
- **At night windows light up one by one near by,** and far off there is only a dim glow over the streets, never brighter than the windows.
- **The haze ends behind what one looks at,** never in front of it, and always begins before it ends.
- **What a map calls water can be ground:** a basin that only takes the rain of a street is grass, and between rails lies gravel.
- **Streets have the same slate color** at every height, and far trees no rim.

## Behind the title

New York, one scene (`sightseeing.ts`): our landmark in the harbor, and 1,301 buildings from OpenStreetMap behind it (`content/skylines/newyork.json`: height, foot, and corners in units of 4 feet east and south of the statue). The page itself has a picture of its first moment, `harbor.webp`, so there is something to see at once, and the scene takes over where the picture stood.
After changing the scene, take the picture again: `pnpm build`, `node tools/harbor.ts` in `web/play`, open the address it says, and build once more.

A model by somebody else has to be under CC BY or freer. It is cut down to flat faces, gets our colors and ink, and lives in `content/landmarks/<id>/` with a note of where it comes from and what was changed, which `/credits` reads ([how to add one](../content/README.md#add-a-model-of-a-landmark)). The Statue of Liberty and the Chrysler Building are the first.

What makes a model by somebody else look like ours (decided December 2026):

1. **Planes, not facets.** Our things are a few clean planes with one tone each. A scan is thousands of little faces with a tone each, which reads as noise. `draw` in `landmark.json` irons it out, sorts its faces into planes and lights each as one (`web/play/tools/planes.ts`).
2. **Ink where it matters.** Only edges that are sharp and long get a line. More than that clots into black from a distance.
3. **Our colors.** One or two for each material, brighter than the real thing, with folds in a deeper shade of the same. No textures from pictures.
4. **What everybody knows it by is drawn by hand,** a little larger than life: the rays of the crown and the flame, not the folds of the cloth. Thin things don't survive the ironing anyway.
5. **Judged from where one sees it:** from far off first, then from its foot.

## Rock

Rock lies in beds that run around a hill at one height, with a pen's edge where it begins, joints from bed to bed, and a band of bare earth and loose stones between it and the green (`ground.ts`). All of it is painted by where it is, so nothing swims, and each line goes before it gets finer than the screen.

## Water

One shader for all of it (`water.ts`): flat tones with clean edges that wander, gusts, and thin strokes of light where the wind blows. The layers have a pace of their own, and none of it ever repeats. Rings follow whoever goes through it, and the pointer on the title. It falls still with *reduce motion*, and each layer is gone before it could flicker.

## Space

Space is never black. It lies in broad washes of violet, with teal where they are thickest, as if a wide brush had gone over it, and here and there a star has a color and four points (`scene/space/heaven.ts`). All of it stays dim, so that whatever floats in front stands out. Whatever turns its back to the sun keeps a thin cool edge of light (`COOL`), or it would sink into the sky. Depth comes from light and from how far things are apart, and never from fog that is gray.

## From where one looks

On foot one looks out of one's own eyes, at home and everywhere else (decided December 2026). Cars, rovers and the ship are seen from outside. `V` turns it around until one gets in or out of something, or arrives somewhere.
Where a camera does stand behind somebody, it never goes through a wall or a ceiling: `follow` in `play.ts` at home, `clear` in `towns.ts` in places off the earth, which knows whatever a place has told `wall` and `roof`.

## From one place to another

`travel()` in `src/game/portal.ts` covers every way somewhere, and says what it is that one goes through: `goo` for portals, in the color of the fluid or the door; `hatch` for docks and stations; `jar` for waiting while the world loads, which goes nowhere: fluid that fills the picture like a jar and then runs out, with no hole and nothing that turns, so that nobody takes it for a portal; `ink` for everything else. The house that unfolds belongs to the start from the menu, and to nothing else.

## Films and pictures of it

Everything that moves on [the website](../web/www/README.md) was taken from the game's own code, in the film studio: `node tools/film.ts` in `web/play`, then `film.site()` in the console of the page that opens, or `film.site(['umbra'])` for one of them. It draws one frame after the other, however long each takes, and writes them to `web/www/public/film`. The shots are in `tools/film/shots.ts`.

- **No real street in them,** and nobody's home: the street is made of the starter homes.
- **Take them again when what they show changes.** The site promises what the films show.
- **A picture of worlds is measured before it is taken:** `film.faults('hello-2')` says where land stands behind a world, or the bridge cuts into one.
- **Say only what is so.** Numbers and claims on the site are checked against the code: how many stars, which planets, what loads.

## Pictures, posters and keepsakes

What hangs on a wall or stands on a shelf comes from our own world: a travel poster for somewhere that isn't here, a key that fits no door in the house, a sock with three heels in a frame. Nothing in it is taken from a game, film, series or brand, and nothing hints at one either: no sword, mask, shield or creature that somebody would name at once. That goes for real homes as well: whoever has a poster of a game on their wall at home gets one of ours in its place (decided December 2026).
