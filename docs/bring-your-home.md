# Homes people bring: the plan

What is built says so, and is described in [homes](homes.md). The rest is a draft.

**The rule everything follows from:** a home has one form. The file somebody uploads, what the editor changes and what an AI writes are the same thing, so whatever one of them can make, the others can change. No house is special, the host's included.

## What is wrong today

- **There is a first house.** The server lays the world out from one home (`EXOVERSE_HOME`, gone since), shows it to everybody while the game starts, sends its whole plan to every player, and settles newcomers next to it.
- **There were two forms.** `house-blueprint` can hold any house, but nobody can edit it: walls, floors, gables and railings are separate lists of numbers that have to agree. `craft` can be edited, but knows only straight walls, one flight of stairs, fixed floor heights and four roofs. Now there is [one that both turn into](homes.md#the-form); the first tools still write a `craft` until the wall editor takes their place.
- **Any player can download any blueprint,** also one that stands nowhere.

## Starting a game

1. **Where do you live?** One types an address, or says *somewhere else* and looks around on the map. The map shows the lots found; one clicks one's own and confirms it.
2. **Is there a home on it already?** If it was made for you, or you made it, you get that one.
3. **Otherwise, three ways:**
   - **Take a starter,** out of four, one of them 16 feet wide for small lots. It is laid on the lot and turned to the street.
   - **Upload a file,** right at the first step as well. With an `address` in it there is nothing to search. It is checked, shown on the lot, and can be moved and turned.
   - **Build it with your AI,** beginning with the outline of the house on the map. The page says how to connect, and shows the house as it grows.
4. **What the story needs** is looked for: mailbox, kitchen, washer and dryer, desk, router, a bare wall in a workspace. The hatch needs nothing: the player puts it on any floor, lawn or wall ([how](homes.md#the-way-to-the-lab)), and the lab isn't in the house. But a neighbor comes and goes through the yard, so one floor of a building is refused. What is missing is said in red and offered, and never forced into the plan ([how](homes.md#what-the-story-needs)).
5. **You wake up in it.** What goes up while the game loads is your own home, or a starter as long as you have none.

**The address stays private.** House numbers never leave the server: it asks for the street and the town only, then finds the number on the map tiles it has. Where those have no number, a map service is asked for all the numbers of that street at once. What one types isn't kept, only which lot it was. The one in [a file](#the-file) is, for whoever brought it. Without a match, one clicks the house.

## The file

`*.home.json`, one home each. The form and what builds a house from it [are there](homes.md#the-form); the Editor takes no other file, and *Export* writes it for every home, with its furniture, and that is how one goes to another server. The JSON Schema is made from the code (`make content`) and published at `exoverse.io/schemas/home/1.json`, and [the page for whoever writes one](guide/home-file.md) is on the site, so that editors and assistants can check a file without us. Files and schema are free to use by anybody.

[An example](guide/home-file.md#an-example) is on that page.

What makes it easy to edit, and easy to write:

- **Walls share corners,** which belong to one level. Whoever moves a corner moves every wall that ends there, the rooms between them, and the roof above.
- **Doors and windows belong to a wall,** with their middle at a distance along its path, and go along with it.
- **A room is a spot with a name.** Its shape is whatever the walls around it make of it. It can have its own floor and ceiling height, which is all that a split level or a sunken room is.
- **A roof is a kind and a pitch,** and follows the walls. For one that no kind describes, its faces can be given one by one.
- **What is in front of a door belongs to that door.** `porch` on an opening is a step, a stoop, a porch or a deck, with sizes, steps, rails and a roof if they aren't as usual. `trim` on a building is the boards around its windows, at its corners, between its floors and along its foot. Leave both out and nothing is there.
- **Each side of a wall can have a paint of its own.** `left` and `right` on a wall, as seen along its path, hold a `color`, what it is `made` of, or both. Leave them out and the side looks like its room, or like the rest of the house outside.
- **A shed or a garage is one more building,** made of the same parts, on the same lot.
- **As many levels, stairs and buildings as a house has;** walls at any angle, arches and bays. Whatever a real home needs and the form can't say gets a field, never a list of loose solids.
- **An address is optional,** and nobody but its owner sees it (asked for by the user on December 31, 2026). `address` at the top says which lot a home is meant for. It is kept next to the home, never in what others are sent, in a copy for somebody else, or in what *Export* writes, and an AI isn't told it. It is only for finding the lot: whoever is new brings the file and is there, *Explore* lists the homes that have one and goes to their lots, and the AI of an admin can leave out where a draft goes.
- **`accuracy`** is `invented`, `outline` (from above), `estimated`, `measured` or `checked`. Kept with [whose work it is](#whose-work-it-is), and shown nowhere yet.

What the game draws (`house-blueprint`) is what a home is compiled into, and nobody writes it by hand. The starters are kept as that, and turn into a form when somebody changes one. They have to come out the same: every wall, opening, step and roof within half an inch. They do, and so does an invented crooked house. For homes that are private, [whoever has one checks it](homes.md#the-form).

## The drawing board

What was *Furnish my house* on the menu becomes the drawing board: closer to the map editor of a strategy game than to moving a sofa. Decided on December 28, 2026.

- **It is called the Editor** on the menu, and it is the one place for everything about homes. *Furnish my house* goes.
- **Homes come in here:** upload a file, start from a starter home, copy one of one's own, or begin with an empty lot. An upload is a draft like any other, and changes nothing in the world.
- **One of them is where one lives.** *Make this my home* on any home that fits one's lot. The house that stood there goes back into the Editor. To live somewhere else one moves there, with that house or another one, and the old lot is free for others ([one lot each](homes.md#one-lot-each)). The others stay what they are, to work on, keep or share. Going back is the same button on the old one. Living with somebody, one can still work on homes of one's own; the shared one is changed by whom it belongs to, and furnished by all who live there.
- **Homes belong to an account,** as many as one likes: a real one, a silly one, one for a small lot. None of them needs land. They are what an account is worth holding on to.
- **A draft is not the house.** One works on a draft, and nothing of it is in the world until one says *Put it on my land*. It is saved on the server all along. A browser finishes only 64 KB once a page is left, and a big home is more: what the server has not confirmed by then stays in that browser and is sent when the game or the settings are opened there again, never over something newer ([`unsent.ts`](../web/play/src/state/unsent.ts)).
- **Versions.** Each time a home is put on the land, that version is kept. One can tear everything down, build something else, and go back.
- **Taking things off:** the fences, the shed, the beds, the outline of the lot, each by itself or all of the yard at once. So one home fits on different lots.
- **It says if it fits** on the land one has, while one works, and refuses with the reason if it doesn't ([the rules](homes.md)).
- **Furniture goes with its home,** and not with the account: another house has other rooms. What was carried in from the story, like the parts and the lab, moves along into the new one and is never lost.
- **Follow-ups,** the list of what is still wrong with a home, are part of it, and no page of their own.

**What is there** (December 28, 2026): everything above but the follow-ups. The list is [`Editor.tsx`](../web/play/src/ui/editor/Editor.tsx), the board it is drawn on [`drafting.ts`](../web/play/src/game/build/drafting.ts), the rules of the server [`drafts.go`](../internal/world/drafts.go).

- What is changed about the house one lives in waits as well, until *Put it on my land*. Its furniture doesn't: that is the same for everybody who lives there, at once.
- Every save names the revision it is based on. If another window was first, the server refuses, and the Editor shows what there is now.
- Up to 40 drafts, and the last 20 versions of each. One is kept by itself when a home comes off the land, and before one goes back to another.
- Settings and the question what stands on one's lot lead to the same list.
- Homes from a file can be furnished, and their yard taken off. Walls, corners, rooms and openings can be changed in every home, from a file or not ([what there is](#the-editor)).
- **What can't be turned into the form stays the way it was drawn,** and the Editor lists it, until somebody replaces it. What has to be put right before anybody can live there is listed as well.

## The editor

It should be the best part of the game after the doors. Anybody can rebuild any real home with it, from nothing, with no file and no code. The test is just that: one person builds a home they know, by hand, and it matches the measured one.

- **Take hold of anything:** a wall, a corner, a window, a whole room, the pitch of the roof. What is attached follows. Nothing has to be torn down to be moved.
- **From above, from outside or on foot,** and back again without leaving. On foot one points at a wall and pushes it.
- **Exact when it matters:** every length is shown and can be typed, `12' 6"` or `3.8 m`. It snaps to corners, walls and round numbers, and holding a key turns that off.
- **Trace it:** put a floor plan or a view from above under the walls, and set its scale with one known length. [How that works](#tracing).
- **Undo without an end,** older versions to go back to, copies of rooms, mirroring, and a color picker for everything.
- **It never breaks:** a wall that would leave a room open or a stair hanging says so where it happens, and can be left like that while one works. Only moving in needs a sound house.

**One list of operations** stands behind the Editor: `add_wall`, `move_corner`, `add_opening`, `set_roof`, `place` and so on. The editor sends them, the server checks them, and an AI has the same ones as tools. That is also what undo, versions and two people building together are made of.

**What is there** (December 28, 2026), in the tab *Build*:

- **The operations** are in [`building.ts`](../web/play/src/rules/home/building.ts), plain functions from one form to the next: `add_wall`, `add_room`, `move_wall`, `move_corner`, `move_room`, `split_wall`, `set_wall`, `remove_wall`, `paint_wall`, `add_opening`, `move_opening`, `set_opening`, `remove_opening`, `set_porch`, `set_trim`, `set_room`, `remove_room`, `set_colors`, `set_roof`, `copy_room`, `mirror_room`, `copy_building`, `mirror_building`, `add_`, `set_` and `remove_` for `fence`, `gate`, `plant` and `bed`, and those for [walks](#walks). The browser runs them; the server gets the form that comes out, checks it and builds the house from it again.
- **While something is dragged** the house is made anew for every picture, from where the drag began. So what is attached goes along in the same moment, and nothing adds up on the way. The house one sees meanwhile is [`mockup.ts`](../web/play/src/scene/homes/mockup.ts), the hand [`builder.ts`](../web/play/src/game/build/builder.ts), the panel [`Walls.tsx`](../web/play/src/ui/editor/Walls.tsx).
- **What follows a wall:** walls that end in it, at their own angle; rooms; doors and windows; the same outer wall on the other floors; furniture and switches that lean on it, what stands in its way, and what that would be pushed into; lamps; stairs; the floor covering of a room; steps, porches, fences and plants outside, with the bed or the chair that a step would run into; the roof. A door that had stones to it keeps them, however far the wall goes. A window makes room for a wall that comes to stand there.
- **An empty lot opens in *Build*,** with the tool *Room* in hand. *First tools* is only there for homes that were built with them. What the catalogue of *Furnish* adds stands with its back to a wall and in front of no door, and what belongs on a table goes on one ([`backed.ts`](../web/play/src/rules/home/backed.ts)).
- **A roof without corners of its own follows the walls,** whatever their outline is. If one can't be worked out, the last good one stays and the Editor says so. One that was drawn by hand stays as it is until one asks for one that follows.
- **Furniture that somebody rearranged** in *Furnish* stays where it was put when walls move. Only what belongs to the drawing of the home goes along.
- **Roofs** ([`roofs.ts`](../web/play/src/rules/home/roofs.ts)): gable, hip, lean-to, flat or none, over any outline of right angles, and a kind of its own for a part of the house. Take hold of the pitch, the overhang and the ridge; put dormers and skylights on it; pick what it is covered with. Roofs that meet are laid together, and no wall, gable or room comes out through one: a test looks at many random houses on both sides. The camera takes the roof off while one works inside.
- **Floors** ([`storeys.ts`](../web/play/src/rules/home/storeys.ts)): a basement and up to two storeys, each with its own height, added with the walls of the one below, copied or taken away. **Stairs** are placed like a door, turned a quarter at a time, and cut their own opening, with a railing around it. They can go around a corner to the left or right, with a landing after as many steps as one likes ([`landings.ts`](../web/play/src/rules/home/landings.ts), [`landings.go`](../internal/form/landings.go)); a mirror turns them the other way. Those have no others right above or below them, and are closed underneath. Right above other stairs the railing leaves their foot free. A basement cuts its own pit in the ground.
- **More buildings** on the lot: a garage with its door, a shed, a small house. Drag and turn them; where something stands already they go back, and say so. Garden walls and fences of the map stop at each of them ([`paths.go`](../internal/world/paths.go)).
- **What is in front of a door** ([`porches.ts`](../web/play/src/rules/home/porches.ts)): a step, a stoop, a porch or a deck, picked with the door. Take hold of an edge to make it deeper or wider, or of its floor to slide it along the wall. It goes along with door and wall, finds its own steps, rails, posts and roof, and the walk to the street begins at its foot. The hammer takes it and leaves the door. A porch roof is gabled and runs into the slope behind it, or leans on the wall below a storey.
- **Boards on the outside:** around windows and doors, with or without shutters, at the corners, between the floors, and a foot of stone.
- **Paint for one side of a wall** ([`skins.ts`](../web/play/src/rules/home/skins.ts)): key `P`, then point at a wall. It shows before one clicks, in any color, and as paint, plaster, wallpaper, boards, planks, shingles, brick, stone, tile or concrete. It covers the side one sees from corner to corner; with Shift, the whole room or all of the outside. For less than that, divide the wall. The panel of a picked wall has both of its sides as well.
- **A new house gets porch and boards by itself:** the first room drawn on an empty lot comes with a front door in the middle of its street side, a porch if that wall is 16 feet or longer and a step if not, and the boards. It has windows, too: one on each side of the door where the wall has room, one in every other outside wall, and two from 18 feet. All of it is one step to undo, and each window can be deleted like any other. Every other door to the outside gets a step. A home that was there before stays as it was.
- **Copying and mirroring** ([`copies.ts`](../web/play/src/rules/base/copies.ts)): pick a room or a building, then `C` to copy it, `M` to swap left and right, `Shift+M` to swap front and back. While a copy is carried, `R` turns it and `M` flips it. Doors with their swing, windows, paint, stairs, porches, furniture and switches go along, and each is one step to undo. A room put against another shares its wall. What doesn't fit on the lot, or runs into something, says so and isn't put down.
- **What a copy leaves behind:** a house comes without its basement, its path, its postbox and what was drawn by hand. A house with parts drawn by hand can't be mirrored, nor a room whose walls aren't the same on both sides; the Editor says why. Doors to other rooms stay where they are when a room is mirrored, and what then stands in front of one is named. A sofa with a corner is turned, not mirrored. What was moved in *Furnish* stays where it was put.
- **Fences and hedges** ([`fencing.ts`](../web/play/src/rules/home/fencing.ts), [`yard.ts`](../web/play/src/rules/home/yard.ts)): key `F`, then corner by corner, or with one click around the back or along the whole lot. Pickets, privacy panels, boards, split rails, iron or a hedge, in any height from 2 to 8 feet and any color. Push a stretch, pull a corner, hold Shift to bend it. A fence stays on the lot and out of buildings, leaves doors free, gets a gate where a walk crosses it and a gap at a drive. `G` hangs one more gate, or leaves a gap; `R` lets it open the other way. The line of the lot is red, and only known to whoever the draft belongs to; without land there is none, and the two buttons say so.
- **Trees, bushes and beds:** a tree, a spruce, a bush, a juniper, a flower bed or a raised bed, put down one after another, dragged, and beds pulled at their sides. They keep out of buildings, drives, walks and the way to a door. A raised bed is one the garden quests can use, a flower bed isn't. What is mirrored or copied is the building alone: the yard stays, the gate at a walk goes along with it, and a copy or a door that would stand in a fence says so.
- **Fences of the map** give way to drawn ones, but only the stretches that one runs along: within 5 feet and in about the same direction. Whoever draws a fence at the front keeps what the map has at the back. Made-up fences stay away from any lot that somebody's home stands on. On a lot that is too tight, what has no room of a drawn fence or the plants is left out by itself, and named, before one moves in ([`spared.go`](../internal/world/spared.go)). Where no lot is known, that goes for what would be on a street or a sidewalk. The pictures of moving in and of the swap show only what will stand (`plan` in the answers). All of it follows the ground, and is drawn together with the house, so that only gates are pieces of their own.
- **Before it goes on one's land** the Editor shows both houses, and the lot from above with the garages and sheds of both.
- **What the story needs** is over the picture for as long as something is missing ([more](homes.md#what-the-story-needs)).
- **Not there yet:** a third storey, stairs that run at a slant, wind around or turn twice, moving the first house on its lot, a roof of its own for a part of a house with slanted walls, daylight from a skylight on the ceiling around it, balconies, decks that hang on no door, a porch around a corner, boards around arched windows, taking hold of the single fence lines of an older file (they can only be left off as a whole). What a home has of these is kept and goes along.

What is one's own home is free to correct. Extending it beyond what is really there costs what building costs.

### Tracing

A picture lies on the floor one works on, under the walls: a floor plan, a screenshot of a map from above, a photo of a drawing. Each floor has its own. It gets out of sight with the roof on, and can be hidden or made fainter.

1. **Its size:** drag the two ends of a line along something whose length is known, and type that length. The line stays where it is, and the picture grows or shrinks to fit. The same line can straighten a picture that lies askew.
2. **Its place:** drag it, move it with the arrows, or type its width and how far it is turned. Each step can be taken back. That is apart from Undo, which is about the home.

**It never leaves the browser.** It is kept in IndexedDB under the account, the home and the floor, and there is no call of the server that could take it. What is kept is a copy, redrawn at 2,400 dots at most, so where and when a photo was taken is not in it. It is not part of the file, of a version or of a copy, so nobody gets it along with the home, and it isn't on one's other computers. Signing out deletes all of them, deleting a home its own, and the Editor throws out those of homes that are gone. PNG, JPEG and whatever else the browser reads as a picture will do; a PDF has to become a screenshot first.

In the code: `rules/home/tracing.ts` reckons, `game/build/tracer.ts` draws it and has the hand, `state/tracings.ts` keeps it, `ui/editor/Trace.tsx` is what one reads and types.

### Walks

Asked for on December 28, 2026: one can draw the walk to one's house, it goes with that house, and it is very nice. Built; what isn't there yet is at the end.

- **A walk belongs to the home,** and is in its file: a line with corners or curves, a width, what it is made of (poured concrete with joints and a broom finish, brick in two bonds, flagstone, pavers, gravel with an edging, stepping stones in grass), its edging, and what it connects: a door, the garage, a gate, the driveway, the street. It hangs on those. Move the door or the house, and the walk follows.
- **A good one by itself.** A home without a drawn one gets one from its front door, with step and landing, to the sidewalk or the street: the shortest natural way around porch, trees and driveway, under the piece of walk that some houses have at their door and on from there, wider where it meets the walk, flush with it, and with a cut in the curb where it reaches the road. Other doors and the garage get theirs. The style of the house says what it is made of.
- **Drawing:** drag from a door. Corners round off by themselves; one takes hold of a corner, or of the edge for the width. It snaps to right angles and to the middle of the door, and shows its length. Undo as everywhere.
- **Up close:** joints follow the curve, corners are mitered, edges have ink, grass meets it crisply, and there are steps with a small landing where the ground climbs. Snow and rain as on other ground. Nothing flickers from afar. Judged by eye at walking height, by day and at night.
- **On the lot of a home the footpaths of the map that run into the house or under it give way.** Sidewalks along the street stay.
- **Both sides know it,** and so does the check of an upload.

**How it is made.** [`rules/home/walks.ts`](../web/play/src/rules/home/walks.ts) says where walks run, what they hang on and what shape they have: the way a home finds by itself, the curves, the mitered corners, the wider end that lies along the kerb. [`scene/homes/walks.ts`](../web/play/src/scene/homes/walks.ts) draws them. Joints, bricks and stones are worked out by the graphics card from how far along and across the walk a spot is, so they follow every curve at their true size. In the Editor it is tool 7: drag from a door; take a walk anywhere to bend it, by its edge for the width, by its end to hang it on something else. The operations are `add_walk`, `set_walk`, `remove_walk` and `usual_walks`. The footpaths of the map are cut by [`paths.go`](../internal/world/paths.go).

- **A home that says nothing about walks** gets its own: no field, no walk in the drawn yard, and a street within 260 feet. An empty list means that somebody wants none.
- **The Editor only assumes a street,** 26 feet in front of the house, unless the home has a sidewalk drawn. In the game a walk is cut at the real one, or goes on until it gets there.
- **The driveway:** a home says where it is paved with `site.apron`, with a `walk`, `road` or `joint` in `site.ground`, or with a walk from or to `drive`. If it says none of that, it gets one by itself: concrete from each garage door straight out to the road, over the sidewalk, or one car wide around what is in the way (`usualDrives` in `walks.ts`). None without a garage, further than 130 feet, or with an empty list of walks.
- **The yards of others** are painted as their files say (`rules/home/paved.ts`), on foot and in Explore.
- **Houses that nobody has drawn** get a guess as well: a drive from their garage, and a walk from their door to it or to the street, unless another building or a driveway that the map does have is there (`pavedBefore` in `rules/base/rough.ts`).
- **Not there yet:** a walk that follows a garage door, and walks to sliding doors.

## Building with an AI

It has to be clear to somebody who has never heard of MCP.

**What is there** (December 28, 2026):

- **One address:** `https://mcp.exoverse.io` for the official server, and for any other that of the game with `/mcp` at its end (`MCP_URL`, `internal/server/apps.go`). In Claude Code, `claude mcp add --scope user --transport http exoverse <address>`, then `claude mcp login exoverse`. Whoever would rather paste than read gives their AI a few lines (`paste` in `connect.json`): it reads `/llms.txt`, which begins with what it has to do itself, and stops at signing in. In other apps it is pasted where connectors are added. No key to copy: `/settings/apps` has the address with a *Copy* button, and the steps for each app.
- **Signing in is a page of the game,** `/oauth/authorize`: which app is asking and who vouches for it, which player it will act as, what it may do, what it never can, and where the browser goes back to. *Look at your homes* comes with being connected; *build and design* and *buy furniture* are ticked separately. An app isn't shown a tool that it may not use. The settings list who has access and when they were last there, and disconnecting works at once.
- **OAuth 2.1 the way MCP asks for it** (version 2026-07-28): protected resource metadata (RFC 9728), server metadata (RFC 8414), PKCE with S256 only, tokens bound to this one server (RFC 8707), and clients known by the address of their metadata. Registering clients by themselves (RFC 7591) is deprecated there, and stays on for those that need it, like Cursor. How long things last and what ends them is in [the server](server.md#apps).
- **Our own code, not a library** (`internal/agent/oauth.go`, `clients.go`). What there is for Go is made for whole OpenID servers with a store of their own, and knows neither clients by address nor tokens bound to a server. We need one kind of grant for one kind of client. MCP itself, and the check of the token header, is the official Go SDK.
- **One file says what an app may do,** in which words, and how each app is connected: [`content/connect.json`](../content/connect.json). The server lets tools through by it, and the page at the door, the settings, the page for people and `/llms.txt` are made of it. A test compares it with the tools that there are.
- **It builds, and doesn't play.** `my_homes`, `building_guide`, `get_home`, `look_at_plot`, `see_home` and `shop` to look; `save_home`, `change_home` and `ready` to build; `buy_furniture` with the player's money. A large home is read and changed in parts, by the names in it (`internal/agent/patch.go`).
- **It can hold its work against a photo.** `see_home` draws the house as it was saved (`internal/sketch`, no browser needed): from above with north up, as on a satellite photo; one storey cut open; from each side; or from where somebody stood with a camera. The answer says how many dots a foot is. The photos come from the player or from what the AI finds, and we never see them. The lot is a shape in feet with an angle to north, never an address or coordinates.
- **It does the research first** (asked for by the user on December 31, 2026, after building their own house this way). An address is enough: it looks up records, lot, listings, plans and views, in the player's browser if it can, builds a first version, says what it found and guessed, and only then asks what looks wrong and what is missing. **It gets the pictures itself:** close ones of the porch, the windows, the stone and the trim. Photos from the player are for corrections. It sets the house by the lot, knows that roofs lean in pictures from above and that surveys can be older than the house, and goes through the front feature by feature against a photo. Stone, boards and wide frames (`facings`, `trims`, `framed`) are in the guide and in what `see_home` draws, so it can check them. The guide in `internal/agent/agent.go` says where to look. The address stays between the player and their AI: we neither give it out nor take it.
- **It works while its player plays.** All of it goes into the draft in the Editor. What it changes about the home somebody lives in waits there, its furniture included. With `ready` the game shows a card: *Look at it in the Editor* opens the draft and answers nothing, *Walk around in it* puts it on the lot, *Not now* leaves everything. It can't call for that while something is wrong, doesn't fit or isn't paid for. How the home was before its first change is a version in the Editor.
- **A home that nobody ever changed a wall of** is only a plan, and just the browser can take one apart. So the server asks the game of the player to do it, and says so if none is open.

**Not there yet:**

- Buttons that open an app with the address filled in.
- Only Claude Code has been tried by us. The steps for Claude, Cursor and VS Code follow what those say about themselves.

An AI that works for a player uses the player's own subscription. We pay for none, and see none of the photos.

### The page for people

At the same address. For somebody who has a house to build, and may never have connected anything. In this order:

1. **What it is,** in one sentence, over a house that goes up wall by wall: *Let your AI build your house*.
2. **Connect:** pick your app, and see only its steps. One command or address with a *Copy* button, later a button that opens the app. Claude, Claude Code, Cursor, VS Code, and *anything else that speaks MCP*.
3. **Sign in:** what the page of the game will ask, with a picture of it, and what each permission allows. No player yet? A link to start a game, which leads back here.
4. **Say this:** three things to paste. "Build my house from these photos." "Here is my floor plan. Make it match." "Move the kitchen wall two feet back."
5. **What it can and can't do,** out of the list of tools itself, so that the page is never behind. It can't play for you, and it sees no address.
6. **When it doesn't work:** the three likely reasons, and how to end its access.

- **One address for people and AIs.** An AI sends `POST`, and that is all MCP needs of us, since we keep no sessions. A browser sends `GET` and asks for HTML, and gets the page. Any other `GET` gets a 405, which is what clients expect. An AI that isn't signed in gets a 401 that says where to sign in. Where both share a host the game is at `/`, so this is at `/mcp`.
- **The same in plain text** at `/llms.txt`, so that an AI can be given that address and work out the rest.
- **The server hands it out,** so that whoever runs a server of their own has the page too, with their own address in the commands. The public site links to it and has no copy.
- It looks like the game, and works without scripts, but for the *Copy* buttons.

## Homes for other people

An admin puts a home on any lot that nobody has, for a street or for friends (asked for by the user on December 31, 2026). *Built*, in [`unclaimed.go`](../internal/world/unclaimed.go): in *Explore*, a click on the lot, and then *Build here as Exoverse* with one of their own drafts.

- **The lot stays unclaimed,** and anybody can still move there. Whoever does finds it without the house. The admin's draft stays where it is.
- **It says *Built by Exoverse*,** and never which admin it was, as there may be more of them one day. Who did it is in [the admins' log](server.md#admins). Work of somebody else keeps the credit it came with.
- **The house, with or without what is outside.** A home file keeps the two apart: `buildings` is the house, `site` the yard. What of a drawn fence, a plant or a bed has no room on a lot is left out there by itself. *Only the house, no yard* (`house_only`) leaves all of it behind: fences, plants, beds, the drive and the lot outline. It is still in the home, and back on the next lot where it is wanted ([`spared.go`](../internal/world/spared.go)). Asked for by the user on December 31, 2026. For the home one lives in, the same is under *What stands outside* in the Editor.
- **An AI can do it as well** (asked for by the user on December 31, 2026), so that an admin can send one to work on a street. When an app connects, admins are asked about one thing more, *Build a street*, which is not ticked by itself; nobody else hears of it. It has `find_address`, `look_at_street`, `see_street`, `put_on_lot` and `take_off_lot` ([`agent.go`](../internal/agent/agent.go), [`neighbors.go`](../internal/world/neighbors.go)), and drafts are built with the same tools as always. `look_at_street` gives the lots, the buildings of the map and all fences on the plan of the home one works on, so that a fence two lots share is drawn once. It says which lots are claimed, never by whom. The world asks at every call whether that is still an admin.
- **Made to be done again and again:** the next version takes the place of the last one, at the same spot and turned the same way. *Turn it* and *Take it away* are on the same card.
- **Two lots side by side** can be worked on at once, to see whether a fence between them is right. One on the line belongs into one of the two homes: if both have it, both are drawn.
- Everybody sees the outside. Only admins get the plan with the rooms, and can walk in.

**Helping somebody with theirs** (asked for by the user on December 31, 2026, for admins only). *Built*, in [`help.go`](../internal/world/help.go): in *Explore*, a click on a lot that somebody lives on, and then *Help with this home*.

- **Copy it:** any home of theirs, drafts and changes that still wait included, goes into the admin's own drafts. From there it is a draft like any other, for the Editor and for an AI.
- **Put it on their land:** it changes at once, for everybody, and they aren't asked. A version of the home they have takes its place, with their name for it, and *Before an admin changed it* is among its versions. Another house is laid on their lot, and the one they had goes into their Editor.
- **It stays their work,** if it began with a copy of theirs. What an admin built says *Exoverse*. Such a copy can't be put on a free lot.
- **Nothing is given away:** what costs money has to be theirs already, or have come with the home.
- **Both are in [the admins' log](server.md#admins),** with whose it was. No app can do either, not even that of an admin: it works on the copy, and the admin puts it there.

Still to come: telling whoever it was that an admin changed their home, a folder of files at once, and handing a home over to whoever lives there:

- What is made from above is an outline, a roof and a guess at the rest. It says so (`"accuracy": "outline"`), and its rooms are made up, as in every other house on the street.
- It **waits for whoever lives there.** They get a link, and with it the home, the lot, and the right to change it or have it taken away.
- Someone who isn't on the server is never named. A house that nobody has claimed is shown as nobody's.
- Anybody can ask for a house to be taken away, and it then goes back to what the map says.

## Who sees what

| | The outside | The inside | The file |
|---|---|---|---|
| You, and your AI | yes | yes | yes |
| Whoever [lives with you](homes.md#living-together) | yes | yes | no button for it, though their browser has to know the house to draw it |
| A friend with [a key](homes.md#living-together) | yes | yes | no button for it, as above |
| Everybody else | yes, without whose it is | no: its doors stay shut, and its windows are blank | no |
| An admin | yes | yes, of every home that stands somewhere. Of a draft only once they [copy it](#homes-for-other-people), which is in the log | as a copy, the same way |

The inside of a real home is only sent to those who may see it, so there is nothing to find in the network traffic. A home that comes with a license to share can be opened to everybody by whoever owns it.

## Whose work it is

Built for homes, and not yet for buildings. Decided on December 31, 2026: **nothing comes in without credit,** neither a home nor [a building](bring-a-building.md), also if one made it oneself. Not everybody builds their own house. Some live in a castle that somebody else drew.

| How it came | What it says | Who fills it in |
| --- | --- | --- |
| Built in the game: a starter, the Editor, the lab | *Built in Exoverse*. Once somebody changed its walls, *Built by* them, *in Exoverse* | Nobody has to |
| Built by a connected AI | *Built by* the player *with Claude*, or ChatGPT, or whatever it is | The server. It knows which app is signed in, so the AI can't forget it or name another. If it worked after somebody's plan or model, it has to name that, and `save_home` refuses a new home without an answer |
| A file, one's own work | Author, license, and what it was made with | A form, before it becomes a draft |
| A file, somebody else's work | Author, what it is called, the address it is from, license, and what was changed | The same form, with the same licenses as [for buildings](bring-a-building.md#what-has-to-be-said-about-it) |

- **It is in the file** (`credit`), so it goes along to other servers. A file that has it all is only asked to be confirmed. One that lacks something is asked for it, and the server refuses it without.
- **It stays with the home:** copied, moved, taken apart or lived in by somebody else. Whoever changes it is added, and the author stays. A license that asks for the same license keeps it.
- **It is shown** on the card in Explore, under the name of whoever claimed the lot and when, in the Editor, on the map and to whoever lives there. Always in two short lines: who, and below it how. A long name or title is cut, and all of it shows when one points at it. The name of somebody else's work and its author are no secret, but who lives there still is, for whoever neither lives there nor has a key.
- **A home of a real address** never names its source by an address that says where it is. The form says so.

## Who looks at it

Decided on December 31, 2026: **nobody has to let a home in.** A building of the city does wait for [an admin](bring-a-building.md#letting-it-in). The difference is what can be in it, and where it stands:

| What | Where | Who sees it at once |
| --- | --- | --- |
| A home file | One's own lot | Everybody. It holds walls, roofs and furniture that the game draws itself, and no picture or shape from outside. The server checks every one |
| A model as the outside of a home | One's own lot | Whoever lives there or has a key. Everybody else sees the drawn walls until an admin had a look |
| A model of a real building | The city, for everybody | Nobody, until an admin lets it in |

- **Nobody waits to play.** One moves in at once, model or not.
- **Once is enough.** After the first model that was fine, those of the same player are shown to everybody right away. If one is taken out, theirs wait again.
- **Everybody can report a home,** and an admin [takes it off the street](sudo.md#a-home-that-cant-stay): a starter stands there, and its owner is told why. *Done.* Words in a file (its name, the author, what the work is called) go through the same filter as names.

## Where things are kept

- **Homes are in Postgres,** with their versions: small, changed together with lots and money, and searched.
- **Files are in an object storage** that speaks S3: photos, videos, and the map that is remembered (2.5 GB on one computer by now), so that [several servers share it](server.md#what-servers-share). Pictures to trace are none of them: [they stay in the browser](#tracing). On Fly that is **Tigris**, under the names that `fly storage create` sets; for development **RustFS** in `compose.yml`. Without either it is a folder in `/data`, so one container still needs nothing else. Buckets are private.

## In which order

Each step is playable and useful by itself.

1. **No first house: everybody has their own.** The game already does the most for the house that the world is laid out from: its devices, its furniture, the whole story. So the world is laid out from *yours*, for each player. The server knows places by where they are on earth, and says them to each player as steps and feet from their own home. The host's becomes a home like any other, a plan goes only to those who may see it, and `EXOVERSE_HOME` is gone. *Before anybody else is let in.*
2. **The drawing board:** the list of homes, drafts, uploads, versions, *Make this my home*. *Done.* Claims that run out and records of who built what come later.
3. **The form:** schema, checks and compiler in both languages, and the round trip for old files. *Done.* What can't be turned into it stays as it is, and the Editor says so.
4. **The editor,** on one list of operations, moved up on December 28, 2026: it isn't done until a whole house can be built and rebuilt in it. Walls, corners, rooms, openings, roofs that follow and typed lengths and [walks to the street](#walks) are *done*, and so are levels, stairs, roofs, more buildings, porches, boards, paint per side, copying and mirroring, fences and plants, and stairs around a corner, and [tracing](#tracing); then driveways.
5. **Starting:** address, lot, starter or upload, played through as somebody new. With it the three starter homes that have everything the story needs.
6. **Homes by an admin** are *done*, one at a time; next claiming a home that was made for you.
7. **Connecting an AI:** signing in with OAuth and the page for people are *done*; next the operations as tools, and the pictures.

## Decided

On December 28, 2026.

- **The street and town of an address may go to a search service,** never the number, asked by our server without saying for whom. Nominatim's public service, at one request a second and with a cache, forbids search while typing, so there is a *Search* button. Later one of our own.
- **Strangers see the outside of a real home,** with a key or without. The server takes the rooms, the furniture and the name out before it sends it (`internal/world/outside.go`), so the inside only exists for those who are let in. The owner can open it to everybody.

## Still open

| | What I would do |
|---|---|
| Has somebody to prove that they live there? | Not at first: a lot goes to whoever moves there first, and a home that was made for somebody only to their link. If two want one lot, an admin decides |
| The name of the form | `exoverse-home`, in files called `*.home.json` |

## Not only homes

People should be able to build out the whole world with real models (asked for on December 28, 2026). How that goes has its own plan: [buildings people bring](bring-a-building.md). Homes stay out of it: only who lives there, or an admin, changes a home, and nobody models the home of somebody else by address.
