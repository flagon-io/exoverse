# Buildings people bring

Players bring models of real buildings in Explore ([how, for players](guide/bring-a-building.md)), and an admin lets them in, in [the console](sudo.md). That is built ([`internal/world/brought.go`](../internal/world/brought.go), [`Bring.tsx`](../web/play/src/ui/pages/Bring.tsx)). [Packs](#packs), which pass cities from server to server, and reading by tile are still a plan. It is about buildings anybody can look at from the street: homes [have their own way](bring-your-home.md), and [our own drawn buildings](real-buildings.md) stay what they are.

[Bringing one](#bringing-one) · [What has to be said about it](#what-has-to-be-said-about-it) · [The gate](#the-gate) · [Letting it in](#letting-it-in) · [The letter](#the-letter) · [What is kept](#what-is-kept) · [Packs](#packs) · [What it costs](#what-it-costs) · [What comes next](#what-comes-next) · [Still open](#still-open)

## Bringing one

In Explore, on the card of a building: *Bring a model of it*.

1. **Pick the building** on the map. Its outline and height are there already. Homes, claimed lots and what has a model can't be picked.
2. **Choose a `.glb`.** The browser cuts it down by itself, as the Editor does with homes: fewer faces, flat colors, no pictures on it. The original never leaves the computer.
3. **Put it in place:** it stands in its street at once, as high as the map says, and what the map has there makes room as it will later (`rules/earth/site.ts`, `vacate` in `scene/earth/neighborhood.ts`, `trial` in `scene/earth/monuments.ts`). One turns, moves and scales it.
4. **Say whose it is,** and send it. Until it is let in nobody sees it in the world, they themselves neither. It is in their list, *Buildings you brought*, where they can take it back.

What an admin brings this way goes straight in. A connected AI gets the same steps as tools later.

## What has to be said about it

Nothing can be sent before this is filled in, also if one made it oneself. [The same goes for homes](bring-your-home.md#whose-work-it-is).

| Field | |
| --- | --- |
| Its name | What people call it. The map knows none, and the sign of a shop there is one of ours |
| *My own* or *somebody else's* | Decides what else is asked |
| Author | Always. For one's own: the name one wants to stand there |
| What it is called, and where it is from | The address of its page. Only for somebody else's, and then always |
| License | CC0, public domain, CC BY or CC BY-SA, as its page says |
| Made with | The programs, and an AI if there was one |
| What was changed | Only for somebody else's, and filled in already |

Not taken: "no commercial use" and "no changes" licenses, "royalty free" from a shop, "found it online", and anything out of Google, Apple or Bing, whatever license it claims.

**At the building,** the card in Explore says it the way it does for a claimed lot: who brought it and when, then the original author, the source and the license, and what was changed. The author stays there whatever we do to the model: ours is only the change.

**Share alike (CC BY-SA)** is taken. Naming the author isn't enough for it: what we make of such a model has to stay under the same license, in that version or a later one. So a cut-down model keeps the license of its original, in its record, on the card and in packs, and everybody may take it from us under it. It stays a file of its own and is never melted into one with models under another license. The game around it stays under MIT, which never covers the models.

## The gate

The browser is not trusted. The server opens what arrives and refuses what it doesn't know, with a sentence that says what to do about it.

- Only what our own tool writes: flat faces with one color each. No pictures, scripts, movement or addresses (`hull.Check`).
- At most 1.4 MB, 20,000 triangles and 2,800 feet.
- Not where the map has homes, nor on a lot that somebody has, nor where something else of ours stands.
- At most five waiting for each player, and twenty sent in an hour. Whoever is banned can't send any.

## Letting it in

**Only admins do,** for now. Later perhaps people for a city, once there is too much for that.

*Buildings*, in [the console](sudo.md), shows each in 3D with everything that was said about it, and how many of the same player were let in and sent back before. Two buttons: **Let it in**, and **Send it back**, with a sentence if there is anything to say. The player finds the answer in Explore.

Afterwards it is one of [our models](sudo.md#our-own-models), and can be replaced or taken away there. Whoever brought it stays named. What was sent back is forgotten after 60 days. If a model is removed for its license, its fingerprint is remembered, so it doesn't come back.

A player who deletes their account takes with them what was waiting. What was let in stays, as the license allows, under the author's name.

## The letter

Every admin with a confirmed address gets one when something arrives: a picture of the model, where it is, the author, the page it is from, the license and the size, and a button to the console (`SUDO_URL`).

- **The server draws the picture** from the model itself (`sketch.Model`). A picture from the player could show something else.
- **The picture is in the letter,** and not fetched from us when it is opened.
- **Nothing can be let in from the letter:** mail programs open links by themselves.
- **What the player wrote is only text.** Of the address it is from, the letter names the site alone, and it is no link.
- **No letter names a player or a home.** A model that somebody put around their home is only counted in it. Not its place, and no name.
- **No flood:** the first comes at once, what follows within the hour comes together in one.

## What is kept

- **The record is in Postgres** (`world.brought`): what it is called, where it stands and how it is turned, what was said about it, who sent it, its state, who decided and when. The file is there too, under the fingerprint of what is in it (SHA-256, `world.models`), so that the same one is kept once.
- **They go into object storage** once there are many: Tigris on Fly, [a folder](bring-your-home.md#where-things-are-kept) without one. They never change, so every cache may keep them for good.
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

## What comes next

1. Buildings are read by tile, from a store that is a folder or a bucket.
2. Plainer versions for afar, and an allowance for each tile.
3. Letting one in without the console, for whoever hosts their own server and doesn't run it.
4. Packs: writing one, then adding one. Our own landmarks and buildings become the first, so there is one way and not two.

## Still open

| | What I would do |
| --- | --- |
| Things that are no building: bridges, statues, fountains | Yes, as soon as buildings work. They are placed at a spot instead of an outline |
| Does one get something for it? | Their name at the building, and a page in the notebook. No money: that brings in junk |
