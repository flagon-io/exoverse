# Your lab

Asked for by the user on 2026-12-29: *"I think the whole bit here, is that Tilda is giving us her lab, and it's not as much a ladder down to it, but a type of portal you can place."* It comes *"preequipped"*: *"every player has their seeded lab from the beginning rather than trying to move the desk or storage"* in the game. *"One shared lab across any house I'm in, and editing the lab is its own thing"*, in the Editor. As much of a wonder as a room that has whatever one needs, and *"actually fancy scifi"*. *"Once she gives it to us, it's no longer Tilda's lab."*

What isn't in quotation marks is our proposal, and may be overruled. This replaces the ladder, the bare hall and the workbench that one put up at home.

## What it is

1. **It was Tilda's, and she gives it away.** The Office looks into everything she has, every other Tuesday. Nobody has ever looked at yours. She hands you the way in, and from that sentence on it is **the lab**, or **your lab**. No sign, label, quest or map calls it hers. She is a guest there, and knocks.
2. **It is one place, and it is yours.** One lab for each player, whichever home they live in. It isn't under the house, and no house has to make room for it. It is as large as it likes to be.
3. **One gets in through a portal that one places: the hatch.** A round frame, a good stride across, with an iris that is shut. Shut, it passes for a drain cover. Open, it is full of blue. It goes flat on any floor or lawn, or upright on a wall. One steps into it, and out of the gate in the lab: no ladder, and no climbing. Whoever goes home from the lab comes out beside it, through the gate or through a portal, and never in bed. It can be put somewhere else at any time, for nothing, and it is the only thing that one places in the game itself.
4. **It is there from the first visit, finished and equipped.** The bench, the storage, the racks and the seats stand in it. Nobody has to buy, build, carry or put up anything for it to work.
5. **Changing it is done in the Editor and nowhere else.** There is an entry *Your lab* next to the homes, with the same tools for moving, turning and coloring. In the game itself there is no key for putting up or moving things in the lab.

## What it looks like

A laboratory out of a better future, that somebody has lived in: clean machines, warm lamps, and a mug on the most expensive one. Our own look: flat colors, even ink, crisp shadows.

- **The gate** stands on a round landing, a few steps above the floor. From there one sees all of it at once, and that is the picture to get right.
- **The main room** is round and high, under a ribbed dome, with a gallery around it. In its middle is an island: the workbench, lit from below, with tools that hang over it on arms.
- **The storage** is a wall of drawers. An arm on a rail fetches what one asks for, and puts away what one brings. Its post stands beside the drawer and a boom reaches around to the handle, so nothing goes through anything. It never works in front of anybody: it gets a drawer beside them, goes past above their head, and puts one back that they walk up to.
- **The window at the top** shows the sky of the last place one has been to.
- **The shelves of finds** fill up by themselves with a thing from each journey, each in its glass.
- **Things that move:** something in a tank that turns around to look, a robot that sweeps and is proud of it, cables that breathe, a kettle.
- **The big machine** at the back is under a tarpaulin, and on it stands NOT YET, until `hatch`. To its left three lines come down the wall, and each looks like what it is: the line out is strands on a reel, with a plug; water is a pipe with a gauge, and a valve; power is a thick cable on insulators, with a switch (`game/lab/lines.ts`). What they bring from the thin spots is taken out of the cabinet under them. To its right stand [the six tubes](progression.md#the-tubes).

**It makes room for what you need.** When the story brings something new, there is a door in the wall that wasn't there yesterday, and it knows what it is for: a greenhouse for the first seed, a shelf with a lamp for Mother, a dock for the ship's parts, a range for the blaster. It opens in front of one's eyes, once, and stays. These are [black doors](progression.md#black), and one sees it on their frames. One of them has LII over it and goes to [a seat in the year 80](progression.md#2-rome-in-the-year-80-through-a-black-door). That one is gone once everybody has shaken hands on it. Later one may choose what a room is for ([the rooms](progression.md#the-levels-under-the-lab-new-next)).

**Nobody needs an engineer's degree:** each station says what it does, and what a quest asks for has a light on it.

## When

| Quest | What happens |
| --- | --- |
| `yard` | One comes back from the stones and plants with full pockets |
| `bench`, *It has to go somewhere* | **Tilda gives you the lab.** Place the hatch (`hatch:place`), step through (`land:lab`), and see it wake up, row by row. Put away what you have brought (`store`) |
| `gun` | The portal gun, two quests after the Lost and Found. `dig` is gone: what it did happens in `bench`. What she says about the tarpaulin comes with `pages` |
| `loud`, `wet`, `hot`, `fed` | The lab runs on what little it has. The three lines are for what comes next: the lines light the ring around the big machine, one third each, and a room opens |
| `garden`, `mother` | The greenhouse, and the shelf with the lamp. Mother is set down on it with `E`: nothing is put up |
| `hatch`, `ring` | NOW. The tarpaulin comes off |

## What stays at home

A shed holds the leaf blower, the rake and a locker. A garage holds the car, a bench to look at and a locker. **All lockers and the wall of drawers are the same storage.**

## Rules

- **Saved with the account,** not with a home: a plan of kind `lab` in the format of [homes](homes.md), seeded for everybody. What isn't changed isn't saved, so a better seed reaches everybody. What is tried out in the Editor are layouts like those of a home, under the name `lab`; the one that was put into the lab is in `house.labs` (`GET` and `PUT /api/lab`). `web/play/src/rules/lab/labwork.ts` and `internal/content/lab.go` check it alike, and compare notes in a test.
- **The story's own things can be moved, but not removed:** gate, bench, storage, the big machine, the shelf for Mother. The Editor says why. Nothing may end up where one can't reach it.
- **The server decides** where a hatch may stand (on one's own lot), and that there is one of it for each home.
- **Friends may come in** with whoever it belongs to. Only the owner presses anything.
- Moving house: the hatch comes along folded up, and one says again where it goes.
