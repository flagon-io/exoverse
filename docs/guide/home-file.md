# The home file

A home is one file, `something.home.json`. The Editor writes one for every home (*Export*) and takes one in (*Bring a home*). You can write it by hand, make it with a tool of yours, or have an AI write it. The form is free for anybody to use, for anything.

**An address is optional.** `"address": "1 Example Street, Springfield"` at the top, next to `name`, says which lot it is meant for. Then you don't have to search for it: bring the file on your first day and your house stands on its lot, or find it under *Explore* later. Only you see it, and the server uses it for nothing but finding the lot. *Export* leaves it out, so you can pass on what the Editor wrote. Take it out of your own file before you give that to somebody.

## An example

A whole cottage, with one bedroom:

```json
{
  "format": "exoverse-home",
  "version": 1,
  "name": "Cottage",
  "units": "ft",
  "credit": { "by": "Somebody", "license": "CC BY 4.0", "with": ["Blender"], "accuracy": "invented" },
  "buildings": [
    {
      "id": "house",
      "at": [0, 0],
      "turn": 0,
      "usual": { "sill": 2.8, "head": 6.8, "door": 6.8 },
      "levels": [{ "id": "main", "name": "Main floor", "floor": 1, "height": 8 }],
      "corners": { "a": [0, 0], "b": [36, 0], "c": [36, 26], "d": [0, 26], "e": [20, 0], "f": [20, 26] },
      "walls": [
        { "id": "around", "level": "main", "path": ["a", "e", "b", "c", "f", "d", "a"], "thick": 0.5 },
        { "id": "middle", "level": "main", "path": ["e", "f"], "thick": 0.33 }
      ],
      "lines": [],
      "openings": [
        { "id": "front door", "wall": "around", "at": 82, "width": 3, "kind": "door", "doors": [{ "name": "Front door", "hinge": "start", "swing": "left" }] },
        { "id": "front window", "wall": "around", "at": 70, "width": 5, "kind": "window", "sill": 2, "head": 6 },
        { "id": "bedroom door", "wall": "middle", "at": 15.5, "width": 2.8, "kind": "door", "doors": [{ "name": "Bedroom door", "hinge": "start", "swing": "right" }] }
      ],
      "rooms": [
        { "id": "living room", "level": "main", "at": [9, 13], "name": "Living room", "finish": "oak" },
        { "id": "bedroom", "level": "main", "at": [28, 13], "name": "Bedroom", "finish": "carpet" }
      ],
      "stairs": [],
      "roofs": [{ "id": "roof", "level": "main", "kind": "gable", "corners": ["a", "b", "c", "d"], "pitch": 5, "ridge": "x", "eave": 1.5 }]
    }
  ],
  "colors": { "wall": "#f4e6ca", "roof": "#7d6455", "trim": "#fffaf0", "door": "#2f8f8c" },
  "things": [{ "level": "main", "kind": "sofa", "at": [9, 22.5], "size": [6, 3, 2.8], "turn": 180, "part": "today" }],
  "devices": [],
  "decks": [],
  "steps": [],
  "posts": [],
  "rails": [],
  "solids": [],
  "site": { "plants": [{ "kind": "tree", "at": [-8, 36], "radius": 5 }], "fences": [], "gates": [], "solids": [] },
  "start": { "at": [18, 44], "turn": 0 }
}
```

There is a [JSON Schema](https://exoverse.io/schemas/home/1.json) for it. Put it at the top as `"$schema"`, and most code editors check the file while you type. A field that the form doesn't know is an error, and never skipped in silence.

## Measures

- **Feet,** always. `12' 6"` is `12.5`.
- **Seen from above:** the first number goes right, the second goes down the page. The back of the house is at the top, the street at the bottom.
- **Turns** are in degrees, clockwise. A thing with `0` has its back to the top of the page.
- **Heights** of what belongs to a level count from its floor. Everything else counts from the ground in front of the house.
- **Each building has a frame of its own.** It stands on the lot `at` a spot, with a `turn`. Its corners, walls, stairs and roofs count from there. Furniture and everything outside count from the lot.

## What is in it

| | |
| --- | --- |
| `format`, `version`, `units` | `exoverse-home`, `1` and `ft` |
| `name` | What the home is called |
| `credit` | Whose work it is. Nothing comes in without. `by` and `license` for your own: `Not for others`, `CC0 1.0`, `CC BY 4.0` or `CC BY-SA 4.0`. For somebody else's also `what` it is called, the page it is `at`, and what was `changed`; its license is one of `CC0 1.0`, `Public domain`, `CC BY`, `CC BY-SA` (2.0 to 4.0), or `With permission`. `with` lists the programs, four at most. `accuracy` is `invented`, `outline` (from above), `estimated`, `measured` or `checked`. |
| `buildings` | The house, a garage, a shed: [each made of the same parts](#a-building) |
| `colors` | `wall`, `roof`, `trim` and `door`, as `#rrggbb` |
| `things` | Furniture, and what is built in: [things](#things) |
| `devices` | Lamps, switches, screens and whatever else can be turned on |
| `decks`, `steps`, `posts`, `rails`, `solids` | What is built on and around the house and no other part describes. Usually empty |
| `site` | The yard: `plants`, `fencing`, `walks`, and `fences`, `gates` and `solids`. Everything outside goes here and nothing of the house, as a home can be put on another lot without its yard. Write a fence into `fencing`: only that is cut by itself where a lot has no room for it |
| `furniture` | What was `moved`, `removed` and `added` since the home was drawn. The Editor writes it, so that a home comes to another server the way you left it. By hand, put furniture into `things` |
| `start` | Where a walk through it begins, and which way you look |

## A building

| | |
| --- | --- |
| `usual` | How high doors are, and where windows begin (`sill`) and end (`head`) if nothing else is said |
| `levels` | The storeys, the lowest first: the height of the `floor` over the ground in front of the house, and the `height` of the rooms. The lowest one can be a `basement` |
| `corners` | Spots with a name. Each belongs to one level |
| `walls` | From corner to corner along a `path`, so many feet `thick`. `high` is for one that doesn't reach the ceiling |
| `lines` | Where a room ends without a wall |
| `openings` | `door`, `arch`, `window`, `slider` or `garage`. `at` is how far along its wall the middle is |
| `rooms` | Any spot inside, with a name and the `finish` of its floor. The walls around it are its shape |
| `stairs` | From the middle of the lowest edge, the way they climb, with a `length`, `width` and number of `steps`. A `bend` takes them around a corner |
| `roofs` | `gable`, `hip`, `shed`, `flat` or `none`, with a `pitch` in inches up for each foot. Without `corners` it covers its level, wherever the walls go |
| `trim` | Boards at the `corners`, around `windows` (`boards` or `shutters`), between storeys (`band`) and along the `foot` |

What is attached follows. Move a corner, and every wall that ends there moves, with its doors, the rooms on both sides and the roof.

- **A door** has one or two leaves in `doors`. `hinge` is at which end of the opening it hangs, going along the wall, and `swing` is the side it opens to.
- **What is in front of a door** is its `porch`: a `step`, a `stoop`, a `porch` or a `deck`. It finds its own steps, rails and posts. Leave it out and nothing is there.
- **Each side of a wall** can have a `color` and be `made` of something else, with `left` and `right`, as seen along its path.

## Stone, boards and frames

What makes a front look like that very house is often only on the outside of its walls. It goes into `kept`, under `house`. All of it is measured on the lot, also for a building that is turned, and its heights count from the ground.

| | |
| --- | --- |
| `facings` | Stone or brick along the foot of a wall: `[floor, from, to, high, footing, color]`. It reaches up to `high`, over so many feet of bare concrete |
| `trims` | A board, a band, a beam, a shutter: `[floor, outline, low, high, tone]`. `outline` is its shape seen from above, and `tone` is `trim`, `door`, `wood`, `stone` or `brick`, the last three also with a color, as `brick:#8d7461` |
| `framed` | A wall whose windows and doors have wide frames outside: `[floor, from, to, color]` |

- `floor` is `base`, `main` or `up`.
- `from` and `to` lie on the middle of the wall. **The outside has to be at the left** for whoever walks from one to the other. Along a front that looks to the street, that is from right to left on the plan. The other way round, nothing is drawn.
- The last color of `facings` and `framed` can be left out.
- A board has to stand out from the wall, or it is hidden in it: begin at its face, about 0.3 feet from the middle, and go on for 0.1 to 0.3 more.

```json
"kept": { "house": {
  "facings": [["main", [30, 24], [0, 24], 4.5, 0.8, "#8d7461"]],
  "framed": [["up", [30, 24], [0, 24], "#fbfaf5"]],
  "trims": [["main", [[0, 24.28], [30, 24.28], [30, 24.45], [0, 24.45]], 10.2, 11, "trim"]]
} }
```

That is a front 30 feet wide with stone at its foot, white frames around the windows upstairs, and a white band between the storeys.

The game builds three levels, a basement included. More are kept in the file, and left out of the house.

## Things

Each has a `kind`, stands on a `level` `at` a spot, and has a `size`: width, depth and height. `part` says one of two:

| | |
| --- | --- |
| `fixture` | Built in, as on a real floor plan: a tub, a kitchen counter |
| `today` | Stands there now, and could be anywhere tomorrow: a sofa, a car |

A car keeps its own proportions. Its `size` is the room it may take.

A computer, a router or a grill is a thing like a sofa, and so can be moved and taken out. `devices` holds what belongs to the walls, such as lights and switches.

The story asks for a few things at home, such as a fridge, a table and a computer. If one is missing, the Editor says so, and can put it in.

## Fences and walks

A fence in `fencing` has an `id`, a `kind` (`picket`, `panel`, `boards`, `rails`, `iron` or `hedge`) and a `path` in feet on the lot. `high` and `color` can be left out. `gates` hang in it: how far along the line (`at`), how wide, and whether it swings `left` or `right`. With `gap`, nothing hangs there.

A walk in `walks` has a `path`, a `width`, and is `made` of `concrete`, `brick`, `herringbone`, `flagstone`, `pavers`, `gravel` or `stones`. Leave `walks` out, and a home gets its own, from the door to the street. An empty list is none at all.

The driveway is `apron`, an outline on the lot. Leave it out, and a home with a garage gets one of concrete from each garage door to the road. If you know how the real one runs, draw it.

## Take a home to another server

1. In the *Editor*, press *Export* on the home. You get one file with the house, the yard and all its furniture. Where you live is not in it.
2. Sign in on the other server, open its *Editor*, press *Bring a home* and pick the file.
3. It is a draft there. Make it your home, on any lot it fits.

What you bought in the shop is in the file too, and is paid for on each server. Your money, your story and your lab stay where they are. The home you exported stays as well: it is a copy that travels.

## Bring it into the game

1. On the title, open the *Editor* and press *Bring a home*.
2. Drop the file. What is wrong with it is said in plain words, and where.
3. Look at it, change what you like, and put it on your land. It has to fit there.

A mistake never stops you from saving, only from living there.

An invented home that others should have too can [go into the game](https://github.com/flagon-io/exoverse/blob/main/content/README.md#add-a-home). Never send us a real one.
