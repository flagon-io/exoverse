# Content

Things for the game that need no code. Homes and capitals are read by the server when it starts, and checked by a test that says in plain words what is wrong. Landmarks and skylines are only looked at, so they go into the client when it is built.

## Add a place, a people or a story

The lore is in `lore/`, one short file each: [how to write one](lore/README.md). `make lore` checks it and hands it to the game and the site.

## Add a comic

Each issue is a folder in `comics/`: `issue.json`, and its pictures next to it. The site reads it when somebody asks, it is built into the server, and tests say what is wrong with it. The file has a number (`no`), a `series`, a `name` and its `scenes`:

| Field of a scene | What it is |
|---|---|
| `pages` | How many pages it has, without the cover |
| `leaves` | The pages themselves, in [the format of the reader](../web/comic/src/format.ts). Leave it out until they are drawn |
| `from` | The day it comes out, `2027-01-31`. Before that nobody hears of it, and without one it isn't out |
| `public` | `true`: the site shows it, and everybody has it in the game from the start. The site also needs a page for it: `web/www/lib/issues.ts`, and a test says so |
| `get` | Without `public`: what it asks for: `{ "quest": "claim" }`, or something from the lore, `{ "learn": "people/moth", "many": 3 }` |
| `say` | The same in words, for whoever doesn't have it. It gives nothing of the story away |

`series` is the id of one in `comics/series.json`, in the order of the shelf: `id` and `name`, and for another universe `universe`, the color of its `paper` and of the `box` that tells. A series that nobody has a page of yet isn't on the shelf.

A comic that somebody tells asks for `{ "learn": "who/dolores" }`. Who tells one, where, and from which quest on, is in `web/play/src/rules/lore/tellers.ts`: add them once their comic is drawn, then `make content`.

## Add a home

Homes are in `homes/`, one file each, like [`cottage.json`](homes/cottage.json): [a form](../docs/homes.md#the-form), which the Editor writes with *Export*. Only invented ones, or ones whose people want them here. `homes/starters` and `homes/shedless` are written by `make content`, and not by hand.

## Add or improve a capital

Every blue door in a Visitors' Bureau leads into the basement of the capitol of its state or country. Each capital is one file in `capitals/`, named after its
[ISO 3166](https://en.wikipedia.org/wiki/ISO_3166) code in small letters: `us-co.json`, `fr.json`.

```json
{
  "region": "US-CO",
  "name": "Colorado",
  "city": "Denver",
  "at": [39.73924, -104.98487],
  "building": { "name": "Colorado State Capitol", "wide": 383, "deep": 315, "turn": 90, "style": "dome", "dome": "#d9a93a" },
  "lines": ["The step out front is exactly one mile up. They measured three times, and got three steps."],
  "by": "Your name"
}
```

| Field | What it is |
|---|---|
| `at` | Latitude and longitude of the middle of the building. On openstreetmap.org: right click, *Show address* |
| `building` | Can be left out. Then there is a Bureau, but no capitol yet, and no hall or lever. The hall inside follows from the style and the colors |
| `wide`, `deep` | Feet along the front, and from the front to the back |
| `turn` | Degrees clockwise from a front that looks south: 90 looks west, -90 east, 180 north |
| `style` | `dome`, `cupola` (a small one), `drum` (a round top without a dome), `tower`, `round`, `open` (a court with columns), `hall` (steep roofs, towers at the corners), `plain` |
| `stone`, `dome` | Colors. Look at a photo, and pick one that is a little brighter |
| `high` | Feet to the very top. Left out, it follows from the style |
| `drawn` | The name of a building drawn by hand in `web/play/src/rules/earth/landmarks.ts`, which then stands there instead |
| `lines` | Up to six things the clerk says. They work there, come from far away, and are bad at hiding it |
| `by` | Whom to thank |

Then, in `web/play/`:

```sh
pnpm test capitals
pnpm dev
```

Send it as a pull request with that one file. What we look at:

- **Facts are true:** the place, the size, the front. Say where you looked them up.
- **Words are your own,** kind to the place and to the people who live there. No jokes about a disaster, a faith or a people, and no real living persons.
- **No pictures, logos or models of others.** The building is put together from our own kit.

Is a style missing that yours needs? They are a few lines each in `web/play/src/scene/earth/capitols.ts`.

## Add a real building

A real building that isn't a home can have its own front: one file in `buildings/<state>/`, like [`walker-center.json`](buildings/us-ut/walker-center.json). [What is in it](../docs/real-buildings.md#a-building-as-a-file), and every field with its limits is in `web/play/src/rules/earth/modeled.ts`.

1. Find the building on [openstreetmap.org](https://www.openstreetmap.org). Its `id` is `w` for a way or `r` for a relation, and the number.
2. Look at photos under CC0, CC BY or CC BY-SA, as on [Wikimedia Commons](https://commons.wikimedia.org), and name those you worked from in `credit`. `added` is you: `{ "by": "your name here", "on": "2026-12-30" }`. The photo itself never goes into the repository. Nothing from Google, Apple or Bing.
3. Write the pieces in feet from the middle of its outline, east and south, then the fronts on them.
4. `pnpm test modeled faced` in `web/play/` says what is wrong. Restart the server, and compare it with the photo in Explore, from all sides.

- **No homes,** and nothing that says who lives somewhere.
- **`say` has to be true,** and looked up. Leave it out if you aren't sure.
- **No logos.** A name in plain letters, if it really stands on the building.

## Add a model of a landmark

A famous thing that is on the list in `web/play/src/rules/earth/landmarks.ts` can have a model by somebody else, under CC BY or freer. It lives in `landmarks/<id>/`:

| File | What it is |
|---|---|
| `landmark.json` | `added`: `by`, your name here, and `on`, the day. `credit`: what it is called, by whom, where, under which license, and what was changed. `ink`: at how many degrees between two faces there is a line; left out, there are none. `cut`: what the tool does with it |
| `model.glb` | What the tool made: flat faces, one color for each part, in feet, front to the south. Never edited by hand |

Write `landmark.json`, download the original to somewhere outside the repository, and in `web/play/`:

```sh
node tools/landmark.ts liberty ~/Downloads/statue.glb
```

What `cut` can say stands at the top of [the tool](../web/play/tools/landmark.ts). Then name it in `web/play/src/scene/earth/models.ts`; what one bumps into is drawn by hand in `landmarks.ts` next to it. The credits page reads `credit` by itself.
Scans that look taken from somebody's map service stay out, whatever license they claim.

## Skylines

`skylines/newyork.json` is what stands behind the title: buildings from [OpenStreetMap](https://www.openstreetmap.org/copyright) (ODbL). Each is a list: height and foot in feet, then its corners as x and z in units of four feet, east and south of the Statue of Liberty.
