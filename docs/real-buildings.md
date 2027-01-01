# Real buildings

The plan for cities that look like themselves, so that one can find out what there is in one's own. **Three steps are built:** in the United States every house has the height and the steps that a laser measured ([how](server.md#how-high-houses-are)), its roof has [its real color](#the-color-of-a-roof), and a building can be [a file](#a-building-as-a-file) with its real fronts. The first 18 stand in downtown Salt Lake City. Every other front is still a sketch on blank paper.

## Where the idea is from

[Utah Transit](https://utahtransit.app/) by Brian Sweeting, a hobby project: over 900 buildings and landmarks of Utah, [modeled by an AI](https://x.com/briansweeting/status/2138331378769088902) from laser scans of the USGS and photos under Creative Commons. What we learned from looking at it:

- **The shape comes from the scan, the face from a photo.** That is why they are right: a roof has its real height and pitch, and not a guess.
- **Plain colors are enough.** No textures at all. Windows, bands, columns, a sign and a flag, each a flat shape, and one knows the building at once. That is how we draw already.
- **Rows, not single windows.** A front is a rule (so many bays, so many floors, this far apart) with a few exceptions.
- **The rest stays plain.** Whatever nobody has made is a gray box, thousands of them at once, and only what was made has detail. We do the same with sketches.
- **A tour.** One button flies from one to the next, with its name on top.

His models are code, and all of them come in one file of 4.8 MB. Ours have to be data that comes with the tile, or it ends at one state. We take the idea and the method, and none of his models or code.

[Oh My Heck!](https://ohmyheck.net/) lets one walk and drive through all of Provo. What makes it work, from walking down Center Street:

- **The street sign is the place.** One street and the next cross street, as a green sign in the corner, and one knows where one is without a map.
- **Crossings say "city".** Signals on arms over the road with the street's name on them, stop lines, turn arrows and worn zebra stripes do more for it than the houses do. The map knows most of them.
- **The skyline is the real one.** The mountain at the end of the street stands where it stands.
- **It is the day it is:** the real hour, the real weather with its temperature, snow on every wall and hedge, and people who talk about it.
- **Finding places is counted:** "5 of 43 places found", with stars on the map, a search, and buttons for food, parks and emergency.
- **Pictures from the air say what the map doesn't:** the color of each roof, where the trees stand, where there is a driveway or a parking lot. That is the cheapest step from a sketch to one's own street, and nobody has to model anything.
- **It says how old its data is,** and what is missing. A shop front that nobody has a record of has no sign, instead of a made-up one.

And what not to take: one walks right through hedges, gets stuck behind walls, and branches hang in the picture. **Moving about has to be right first.** A city of ours is only done when a test has sent a walker and a car down its streets, and neither got stuck.

## What there is to work from

| What | From | License |
| --- | --- | --- |
| Heights of roofs and ground, to a hand's width | USGS 3DEP laser scans, [open on AWS](https://registry.opendata.aws/usgs-lidar/) as a tree of small files, so that one building needs only a few of them | Public domain |
| Outline, name, kind, floors, material and color | OpenStreetMap and Overture, which we have | ODbL and others, credited |
| Colors of roofs, trees, driveways, parking | Pictures from the air of the USGS National Map (NAIP), by whole tiles | Public domain |
| Shops of Utah | The Open Source Places of the [Utah Geospatial Resource Center](https://gis.utah.gov/). To be compared with Overture, which we have | To be checked |
| Fronts | Wikimedia Commons and other photos under CC0, CC BY or CC BY-SA, and photos that people took themselves | As each says, credited at the building |

Not from Google, Apple or Bing: their pictures and models may not be used for this. The scans don't cover all of the country, and some are ten years old: what was built since then falls back to the map.

## In this order

1. **Real roofs for everybody.** Built on December 30, 2026, for every place the USGS has flown over. Still to come:
   - A tree where there is one, from the pictures from the air. Roofs have [their color](#the-color-of-a-roof) from them since December 31, 2026.
   - The painted map further off should have the same steps. It has the plain outline and the height of the map until then.
   - Domes, spires and slanted tops of towers, which come out as a few steps now.
   - Surveys that are packed in the newer way (kinds of points 6 to 8). Of the seven cities tried none needed it.
2. **A building as a file.** Built on December 30, 2026: see [below](#a-building-as-a-file).
3. **An AI makes the draft:** scan and outline first, then the photos, then it compares its picture with the photo, side by side, and corrects itself. A person looks at it before anybody else sees it. This is a [work](bring-your-home.md#not-only-homes), with the same review.
4. **One city, whole, as the measure:** Salt Lake City, some 50 buildings downtown, of which 18 are done. Then the 50 capitals, then wherever people play.
5. **Finding out what there is.** A building that has been made has its real name, a year and two true sentences. The map marks it, and walking up to it puts it into the notebook. The tour flies there from the map.

## The color of a roof

The first time somebody comes to a place in the United States, the server asks the USGS for the pictures of it from the air: 16 small tiles for a square of about a mile, some 400 KB. It lays the outlines of the map over them, takes the middle color of each roof, and keeps which of our own eleven comes closest (`ROOFING` in `web/play/src/rules/earth/roofing.ts`). The pictures are thrown away at once.

- **One answer for near and far.** It is kept as a grid of 512 cells along the square, a few kilobytes in `data/aerial/`. The houses in the street, the blocks behind them and the painted map all read it, so a roof can't have two colors.
- **What the map says comes first,** where it names the color of a roof. Modeled buildings and homes keep their own.
- **Paper where one can't tell:** under trees, in the shade, or far from all of our colors.
- **Nobody waits for it.** A new place is paper until the answer is there, and then turns to color once. The map further off never has more than 18 squares in line, so whoever stands in the street has their turn soon.
- **Never too much:** 7,000 squares a day for a server, asked for again after a year. `AERIAL_URL=none` turns it off.

## A building as a file

One file for each, `content/buildings/<state>/<name>.json`: [how to add one](../content/README.md#add-a-real-building). It holds numbers and no picture, in feet from the middle of the building's outline on the map.

- **Fronts** are rules: a wall, its glass, how wide a bay is and how high a floor, how much of it is window, ribs, bands, a cornice.
- **Pieces** are the shape: a box, an outline or a circle, from which height to which, with one of the fronts on each side and a roof on top.
- **Things** are the few exceptions: a mast, a spire, a ball, columns, a clock, a word in plain letters. A `screen` is a curved wall of piers and beams with nothing in between, or glass, as high at each spot as one says: the City Library has one.

The format is `web/play/src/rules/earth/modeled.ts`, `scene/earth/faced.ts` draws it, and the server hands it out with the tile (`internal/maps/modeled.go`). A file that is wrong is left out with a warning, and its building stays a sketch. In Explore one clicks a building for its name, its year, a true sentence or two, and whose photo it was made after.

What is in one's way are the pieces (`solidsOf` in `faced.ts`), and of a screen only its piers and what is above the first opening. The server takes our own shop out of a building that has a file (`modeled` in `internal/world/tile.go`): its room would stand behind a front that has no door of ours.

## How it loads

What somebody downloads goes by where they are, and never by how many buildings there are in all.

- **A building travels with its tile,** as 1 to 3.5 kB of numbers. Nobody gets a list of all of them, and there are no models to wait for.
- **It is drawn where it is seen,** by the worker that draws the rest of the street, into the same few meshes. It costs no draw calls of its own, and goes when its tile goes.
- **On the server** they are all in memory, which is some 40 MB for 10,000. That is enough for the hubs and Utah. For the whole planet it has to read them tile by tile from the disk and let go of what nobody visits, as it does with the map. That comes with the packs.
- **From above 7,500 feet** the city is the painted map, whose blocks don't know them yet. A tower should keep its height and its main color up there.
- **Other worlds:** nothing in the format is about the earth, but a file is found by a building of the map. A world would name the spot itself. Places like Umbra are code of their own, fetched when somebody goes there.

## Where they are kept

The game is open source, so its repository must not grow with every city, and whoever runs a server of their own has no use for all of them.

- **The repository has the hubs and Utah:** the capitals a new player can start in, the places of the story, and Salt Lake City as the first whole one. They come with the server, as `content/places` does.
- **Every other city is a pack,** a file for each, which is no part of the repository. Whoever runs a server picks a city, and it downloads the pack; ours has all of them. `exoverse` gets a command for that.
- **A pack has only what was made:** a building is some kilobytes of numbers, so 50 of them are smaller than one photo. The photos they were made from stay with whoever makes them. Neither the repository nor any server has them, only the credit and where they are from.
- **Roofs are read when somebody comes** (decided December 30, 2026). A server doesn't download the country. When somebody goes where nobody has been, it asks for the pieces of the scan over that tile, in the background, and the street stands as a sketch until then. It reads the roofs out of them, keeps those few numbers, and throws the scan away at once.
- **With a limit on everything:** how much for a tile, how many tiles at a time, how much in a day. What was read counts into `MAP_DISK_GB` and goes with the rest of a place that nobody has been to for 30 days. A newer flight over the same place replaces an older one. Where there is no scan, the sketch stays.
- **Nothing of ours is hosted at Amazon.** The USGS puts its scans into a bucket there that is open to everybody, and we only read from it.
- **The map itself is never in a pack.** A server asks for it when somebody goes there, and lets go of it again ([what is kept](server.md#what-is-kept-of-the-map)).

## Rules

- **No homes.** Where people live, only the roof's shape and color are taken, as for everybody. Records about homes (age, worth, owner) stay out, even where they are public. Nobody models somebody's home but whoever lives there.
- **Whole tiles only** are asked for, as everywhere, by the server and never by the browser.
- **Names in plain letters.** The library is called what it is called. Logos stay out, and shops keep the brands that we make up.
- **It has to run.** A building has a limit, and so has a tile. From afar it is its outline, its height and its main color.
- **Credit** for each photo and scan stands at the building, and under `/credits`.
