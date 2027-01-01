# Buildings people bring: the plan

Not built yet for players. An admin can already stand a model anywhere, in [the console](sudo.md#our-own-models). Players add models of real buildings to their city, an admin lets them in, and cities can be passed from server to server. Decided on December 31, 2026, after being asked for on December 28. It is about buildings anybody can look at from the street: homes [have their own way](bring-your-home.md), and [our own drawn buildings](real-buildings.md) stay what they are.

[Bringing one](#bringing-one) · [What has to be said about it](#what-has-to-be-said-about-it) · [The gate](#the-gate) · [Letting it in](#letting-it-in) · [The letter](#the-letter) · [What is kept](#what-is-kept) · [Packs](#packs) · [What it costs](#what-it-costs) · [In which order](#in-which-order) · [Still open](#still-open)

## Bringing one

In the Editor, next to *Homes*: **City**.

1. **Pick the building** on the map. Its outline, height and name are there already. Homes can't be picked.
2. **Drop a `.glb` in.** The browser cuts it down by itself, with the code of [our tool for landmarks](../content/README.md#add-a-model-of-a-landmark): fewer faces, our colors, no pictures on it. The original never leaves the computer.
3. **Put it in place:** turn, move and scale it until it fits the outline and the height, which are drawn around it. The street stands around it as it will be.
4. **Say whose it is,** and send it. Until it is let in only they see it, marked as waiting.

A connected AI gets the same steps as tools later, and the drawn kind of building (`content/buildings`) comes in through the same door.

## What has to be said about it

Nothing can be sent before this is filled in, also if one made it oneself. [The same goes for homes](bring-your-home.md#whose-work-it-is). Only what is built in the game needs none of it: that says *Built in Exoverse*. What is under *Credit* is shown at the building, under `/credits` and in every pack.

| Field | |
| --- | --- |
| Which building | From the map. The name can be corrected |
| *I made this* or *somebody else did* | Decides what else is asked |
| Author | **Credit.** Always. For one's own: the name one wants to stand there |
| What it is called, and where it is from | **Credit.** The address of its page. Only for somebody else's, and then always |
| License | **Credit.** One's own: CC BY 4.0, or CC0. Somebody else's: CC BY, CC BY-SA, CC0 or public domain, as its page says |
| Made from | Photos, plans or scans it was made after, with their licenses. *Nothing but my own eyes and photos* is an answer |
| Made with an AI | **Credit.** Yes or no, and which. A connected one is filled in by the server |
| What was changed | **Credit.** Filled in (cut down, our colors), can be added to |
| *I may pass this on* | A tick, with one sentence on what happens if that isn't true |

Not taken: "no commercial use" and "no changes" licenses, "royalty free" from a shop, "found it online", and anything out of Google, Apple or Bing, whatever license it claims.

**At the building,** the card in Explore says it the way it does for a claimed lot: *Added by* a username *on* a day, then the original author, the source and the license, and what was changed. The author stays there whatever we do to the model: ours is only the change. This is built for what is there already (`added` and `credit` in `content/buildings` and `content/landmarks`).

**Share alike (CC BY-SA)** is taken. Naming the author isn't enough for it: what we make of such a model has to stay under the same license, in that version or a later one. So a cut-down model keeps the license of its original, in its record, on the card and in packs, and everybody may take it from us under it. It stays a file of its own and is never melted into one with models under another license. The game around it stays under MIT, which never covers the models.

## The gate

The browser is not trusted. The server opens what arrives and refuses what it doesn't know, with a sentence that says what to do about it.

- Only what our own tool writes: flat faces with one color each. No pictures, scripts, movement or addresses.
- At most 300 kB and 20,000 triangles, and an allowance for each tile on top. Over it, the plainer versions are shown.
- It fits the outline and the height, with some room for a spire or a roof that sticks out.
- Not on a home. Where the map doesn't say what a building is, the admin is told so.
- At most five waiting for each player. Whoever is banned can't send any.

It then makes the plain version for afar, and the picture.

## Letting it in

**Only admins do,** for now. Later perhaps people for a city, once there is too much for that.

*To look at*, in [the console](sudo.md). On a server without it, in the menu of every admin, and `/works` in the chat. Each shows the model in its street, next to what stands there now, with everything that was said about it. Three buttons: **Let it in**, **Send it back** with a sentence why, **Refuse**. The player finds the answer in the game. Each is in the admins' log.

Afterwards everybody can report one, and an admin can take it out with one click. What was taken out for its license is remembered by its fingerprint, so it doesn't come back, in no pack either. If there are several for one building, one is shown, and an admin says which.

## The letter

Every admin with a confirmed address gets one when something arrives, unless they switch it off.

> **To look at: Walker Center, Salt Lake City**
>
> *[picture: the model from the street corner, 480 by 320]*
>
> | | |
> | --- | --- |
> | Where | Walker Center, Main Street, Salt Lake City, Utah |
> | Sent by | *username*, with 3 let in and 0 refused so far |
> | Author | Jane Doe, not the player's own |
> | From | sketchfab.com/3d-models/… |
> | License | CC BY 4.0 |
> | Made from | Two photos on Wikimedia Commons, CC BY-SA |
> | Size | 140 kB, 9,200 triangles, 4 feet lower than the map says |
>
> **Look at it**

- **The server draws the picture** from the model itself (`internal/sketch` already draws homes that way). A picture from the player could show something else.
- **The picture is in the letter,** and not fetched from us when it is opened.
- ***Look at it* opens the game** at that building, signed in. Nothing can be let in from the letter: mail programs open links by themselves.
- **What the player wrote is only text.** The address it is from is no link in the letter.
- **No letter knows a home.** Where the map doesn't say what a building is, it names only the city. The player's own address and email are never in it.
- **No flood:** the first comes at once, what follows within the hour comes together in one.
- Without a mail server there is only the number in the menu.

`internal/post` sends plain text today. It needs a second part with the layout and the picture, and keeps the text for whoever reads that.

## What is kept

- **The record is in Postgres:** which building, tile, place and turn, what was said about it, who sent it, its state, who decided and when. A building is found by its number on the map, and by its outline if a newer map gave it another.
- **The files are in object storage** under the fingerprint of what is in them (SHA-256): Tigris on Fly, [a folder](bring-your-home.md#where-things-are-kept) without one. They never change, so every cache may keep them for good.
- **The tile says what stands on it,** and the browser gets the model from the game's own server. The map's building goes only once the model is there. If it is missing or broken, nothing changes on the street.
- **By tile, and not all in memory,** as it is now with our 18. This comes first.

## Packs

Everybody can host a city, and every server can use it. A pack is a folder of plain files: a bucket, a web space or a repository on GitHub will do. No program runs there.

```text
pack.json
squares/10/193/384.json
files/3f/3fa1…c2.glb
```

`pack.json` says what it is, and which squares of the map (zoom 10, some 20 miles wide) have something:

```json
{
  "format": "exoverse-pack",
  "name": "Salt Lake City",
  "by": "Flagon, Inc.",
  "at": "https://packs.example.org/salt-lake-city/",
  "made": "2026-12-31",
  "squares": { "10/193/384": "sha256 of that file" }
}
```

A square lists its buildings:

```json
[
  {
    "building": "w33194160",
    "name": "City Library",
    "at": [40.7596, -111.8847],
    "turn": 0,
    "feet": [150, 97, 240],
    "added": { "by": "somebody", "on": "2026-12-31" },
    "model": { "sha256": "3fa1…c2", "bytes": 141200 },
    "far": { "sha256": "81be…07", "bytes": 2100 },
    "credit": {
      "what": "City Library",
      "by": "Jane Doe",
      "at": "https://…",
      "license": "CC BY 4.0",
      "from": [],
      "ai": false,
      "changed": "Fewer faces, in our colors"
    }
  }
]
```

- **An admin adds the address of a pack.** Their server reads what is in it, asks for a square when somebody goes there, and keeps a copy. Models go through the same gate as an upload. Nobody looks at each one again: whoever adds a pack trusts it.
- **Players never talk to the host of a pack.** It would learn where they are, and could show each of them something else. Only servers ask, by whole squares.
- **Nothing changes unseen.** Each file is named by its fingerprint, and the squares by theirs in `pack.json`. A newer pack is offered to the admin with what is different, or taken by itself if they say so.
- **If a host goes away,** what was copied stays.
- **What one's own server let in comes first,** then the packs in the order of the admin's list.
- **Every server can write one** of what it let in. The official one publishes its own, credits and all.
- The server only asks public addresses over https, with limits on size and time, so that a pack can't make it reach into its own network.

## What it costs

At Tigris, December 2026: $0.02 per GB and month, $5 per million writes, $0.50 per million reads, nothing for traffic.

| 200,000 buildings as | Together | A month |
| --- | --- | --- |
| Numbers, as our own (3 kB) | 0.6 GB | 1 cent |
| Models that were cut down (150 kB) | 30 GB | $0.60 |
| Originals (20 MB), which we don't keep | 4 TB | $80 |

Uploading all of them is a dollar or two, once.

## In which order

1. Buildings are read by tile, from a store that is a folder or a bucket.
2. The gate, the record and the picture, tried with the landmarks whose models are downloaded.
3. *City* in the Editor, with the form.
4. Looking at them, and the letter.
5. The official server on Tigris.
6. Packs: writing one, then adding one. Our own landmarks and buildings become the first, so there is one way and not two.

## Still open

| | What I would do |
| --- | --- |
| Things that are no building: bridges, statues, fountains | Yes, as soon as buildings work. They are placed at a spot instead of an outline |
| A player who deletes their account | What was let in stays, as the license allows, under the author's name. Who sent it goes. What was waiting goes too |
| Does one get something for it? | Their name at the building, and a page in the notebook. No money: that brings in junk |
