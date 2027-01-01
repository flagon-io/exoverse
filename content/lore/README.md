# Lore

Everybody, every place and every old story out there is one file here. No code. It ends up in the Field Guide of whoever finds it in the game. The best of them are told in pictures on [the site](https://exoverse.io/lore).

Read [the guide for writers](../../docs/lore.md) first: the voice, the thirteen ages, what is a secret. It has spoilers.

## How to write it

These come first. An entry that breaks one of them gets rewritten, however good its jokes are.

1. **The first sentence says what it is.** "Vesper is a small world where one evening lasts forty years."
2. **The second says why it matters.** "The people who live there keep a lamp burning at every stop between the worlds."
3. **Then the story,** about somebody with a name who wants something. Jokes stand on top of clear facts, and never in place of them.
4. **"You", "they", "people", and names.** Not "one".
5. **A new name is explained where it first stands,** and there is one of them at a time. If a thing has a plain word, it gets that: a portal, not a door with a color; the paths between the worlds, with no name of their own; the night the war ended, and no word for it.
6. **Dates that anybody can place:** "300,000 years ago", not a year in a calendar that nobody has. The `year` at the top stays as it is, for sorting.
7. **The test:** somebody reads this one page and nothing else, and says in one sentence what happened. If they can't, it isn't done.
8. Nothing to tell? Then there is no page. Fewer and better.

Most of what is in here was written before these rules, and is being told again, one at a time.

## Write one

`content/lore/<kind>/<id>.md`, where the name of the file is small letters and hyphens:

```md
---
name: Teapot of Lee
line: Two neighbors on the planet Lee share one teapot.
state: rumor
found: place/lee
ties:
  place/lee: It stands on the fence between them.
  people/bones: (friend) They bring the milk.
---

They fell out four hundred years ago, over a hedge, and haven't spoken since. Whoever finds the pot empty fills it, and puts it back on the fence.
```

Then `make lore`. It says in plain words what is wrong, writes nothing down until that is fixed, and ends with a list of where there is room.

## What it can say

| | |
|---|---|
| `name`, `line` | What it is called, and one sentence. That sentence is what comes up over a link |
| `also` | Other names for it, with commas |
| `state` | `canon` (or nothing), `rumor`, or `draft`. A draft never leaves this folder |
| `shown` | `open` (or nothing), `layover`, or `game`: [who gets to see it](../../docs/lore.md#what-may-be-shown-where) |
| `year`, or `from` and `to` | Counted from the night the war ended, for sorting: `-9000` is when it began, and today is `300012`. Something from 50 years ago is `299962`. The table is [in the guide](../../docs/lore.md#the-ages) |
| `ties` | Whom it has to do with, and why. In front of the reason there may be `(friend)`, `(grudge)`, `(debt)` or `(kin)`. Both of them get it, so say it once |
| `facts` | What others may say as well, and then the same way: `nethering people: 214` |
| `found` | Where one finds it in the game: places, peoples or notes, with commas. Any of them is enough |

| Kind | What else it has |
|---|---|
| `age` | `left`. There are thirteen, and that is enough |
| `event` | `age`, `year` |
| `place` | `region`, `over` (what one sees looking up), `picture` |
| `people` | Adds to a people that [has a body](../../docs/lore.md#add-a-people) |
| `who` | `of` (a people), `home`, `born`, `died`, `does`, `says` |
| `side` | `wants`, `does`, `best`, `worst` |
| `thing` | |
| `question` | `claims`: at least two who say different things. The true answer goes into the guide, and never here |
| `tale` | `age`, `year`, `form`, `by`. 600 to 1,500 words |
| `note` | `at` (a place), `as` (`plaque`, `wall`, `page` or `slip`), `by`, and `question` if it is a clue. Up to 420 letters. It stands in the game to be read |

In the text, names turn into links by themselves. `[[who/pim|the cook]]` links something that is not a name. `*slanted*`, `**bold**`, `~~struck out~~`, and `> ` in front of what somebody else has written.

## Rules

Your own ideas only: nobody from somebody else’s universe, and no real people. Funny first. Nobody explains, everybody is right about something, and people on earth built everything there themselves.
