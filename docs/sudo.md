# The console

`sudo.exoverse.io` is where the online world is run from. It is built ([`internal/sudo`](../internal/sudo/sudo.go), [`web/sudo`](../web/sudo)) and runs next to the game ([how it is set up](#putting-it-online)). The game keeps its commands (`/kick`, `/ban`, `/reports`), for whoever stands next to the trouble. What needs a list, a picture or a second look is in the console.

`make dev-sudo` shows it at <http://localhost:3101>, over your own database.

## Who gets in

Two doors, and one alone opens nothing:

1. **Cloudflare Access.** The address is behind it, and lets in one person by name, once they have signed in. It can ask for WARP on their device as well, and should once more than one person looks after this world. It goes through a tunnel (`cloudflared`) to a port that the server opens to nobody else, so there is no address to find behind it.
2. **The server itself.** It checks the token that Access puts on every request (`Cf-Access-Jwt-Assertion`: its signature, who it is for, until when), and finds an admin with that confirmed address. A request without one gets nothing, also if the tunnel is set up wrong.

- **A role of its own:** `EXOVERSE_ROLES=sudo`, off unless it is named, on a port of its own. The public game doesn't have its routes at all.
- **No cookie of the game counts here,** so nothing that goes wrong in the game gets anybody in.
- **Whoever hosts their own server** needs none of this. They have the commands. If they want the console, they turn on the role and put a door of their own in front.

## What is in it

Every place has an address of its own, so that a letter can link to it.

| Page | What |
| --- | --- |
| `/reports` | What players reported and nobody has looked into, the oldest first, with the last that was said. One can be about a home, and leads to its lot |
| `/models`, `/models/{id}` | The 3D models that players put around their homes: the pending ones first, then those that were approved, and those that were removed. One turns it around, reads who made it, under which license and who brought it, and approves, removes or brings it back |
| `/buildings`, `/buildings/{id}` | [Models of real buildings](bring-a-building.md#letting-it-in) that players brought for everybody: in 3D, whose work it is, where, and how many of theirs were let in and sent back before. *Let it in*, or *Send it back* with a word to them |
| `/works`, `/works/{id}` | [Our own models](#our-own-models): landmarks, capitols, drawn buildings, and what was added since. Each can be put away, most can be replaced, and `/works/new` adds one |
| `/lots`, `/lots/{id}` | Every lot that is taken, and every home that Exoverse put somewhere: whose, the address, and the house as the Editor shows it, to turn around and to look into floor by floor. A home that somebody lives in can be [taken off the street](#a-home-that-cant-stay) |
| `/players`, `/players/{id}` | Found by a part of their name or a whole email address. Their email, lots, models and reports. Sign out, ban for some time, let in again, send the letter for a new password, or [make them change it](server.md#a-new-password-first). The host can ask that of everybody at once, for when passwords got out |

- **Nothing asks why, and nothing is hidden.** It is for the few who run this, and they see it all. A ban can have a reason, since the player gets to read it. What the game writes down by itself (`/log`) goes on.
- **The address of a lot is the one on the map** (`AddressIn` in `internal/maps/numbers.go`). The one that somebody wrote into the file of their home is theirs, and isn't shown.
- **No link leads to a map of somebody else:** that would tell them where a player lives.
- **What was removed is kept for 60 days** (`decide` in [`internal/world/models.go`](../internal/world/models.go)). Only the console has the file by then. *Bring it back* puts it around every home again that it was taken from, also in drafts and versions, but for those that have another model since. What stood in the world for everybody has to be added again. After 60 days, or at once with *Delete the file*, only the fingerprint is left, so that nobody can bring it again.
- **It can't be somebody else.** No signing in as a player, no reading of passwords or private chat, beyond what was reported.
- **Admins get a letter** when something waits, with a picture of it and a button to its page here. For that the game has to know the address of the console: `SUDO_URL`.

## A home that can't stay

Nobody has to let a home in, but everybody can report one: *Report this home*, on its card in Explore. Whoever does that isn't told whose it is, and the report says so to admins alone. On the page of its lot, *Take it off the street* ([`internal/world/bar.go`](../internal/world/bar.go)) does this:

- The first starter home that fits stands there from then on. Its owner keeps the lot, their things and the story.
- Theirs goes into their Editor, with the reason next to it if there was one. They hear of it at once, or when they come back.
- Nobody can live in it or in a copy of it until *Allow it again*. To make it right, they build another one, or ask.

Your own home can't be taken off the street: change it in the Editor.

## Our own models

What stands in the world for everybody comes with the release, and `/works` changes it without one ([`internal/world/works.go`](../internal/world/works.go)). Only what differs from the release is written down (`world.works`), and a deploy keeps what an admin brought.

- **Add:** a `.glb`, a name, a spot (latitude and longitude, as every map has it to copy), and whose work it is. The browser makes it into one of ours, as the Editor does with homes, up to 20,000 triangles, 1.4 MB and 2,800 feet. What it consists of is listed, to leave out a lawn or a wall. The server refuses a spot where somebody lives, where a bureau is, or where something else of ours stands.
- **Replace:** the same for a landmark or a capitol. It stays the same place with the same name, so quests still find it. *Back to ours* undoes it.
- **Put away:** nothing of ours stands there, and the map's own building comes back. What was added is deleted for good, and so is a model that nothing uses any more.
- **What stays:** the landmarks the story goes inside of, and bridges that carry a road (`stays` in `rules/earth/landmarks.ts`).
- **A drawn building** can be put away, and a model added on its spot. To change the drawing itself takes a release ([how](real-buildings.md)).

Whoever comes there from then on sees it, without a new build. One that is brought has walls where its faces reach the ground (`rules/earth/walls.ts`), and its card says who made it. There are no stairs or rooms in it.

## Putting it online

The game's server opens port 3100 to Fly's private network alone. A small app of its own, `exoverse-sudo`, runs `cloudflared` there. It calls Cloudflare, and nothing calls it: it has no address and no open port.

1. **In Cloudflare Zero Trust,** in the account that holds the domain: a self-hosted application for `sudo.exoverse.io` with one policy, which allows the emails that may come in. To ask for WARP too, add a posture check of the kind *Gateway* and have the policy require it. Whoever has WARP off is then refused before they can sign in. Its *AUD* tag is for the next step.
2. **On the game:** `fly secrets set --stage -a exoverse EXOVERSE_ROLES=all,sudo SUDO_ACCESS_TEAM=https://<team>.cloudflareaccess.com SUDO_ACCESS_AUDIENCE=<AUD>`, then deploy it. `SUDO_URL` stands in its `fly.toml`. Port 3100 is in no `[http_service]`, so the internet can't reach it.
3. **The tunnel:** `cloudflared tunnel login`, `cloudflared tunnel create exoverse-sudo`, and its token (`cloudflared tunnel token exoverse-sudo`) into the app: `fly apps create exoverse-sudo`, `fly secrets set --stage -a exoverse-sudo TUNNEL_TOKEN=...`, `fly deploy --ha=false --config .deploy/fly/sudo/fly.toml`.
4. **The name, last of all,** when the application from step 1 stands in front of it: `cloudflared tunnel route dns exoverse-sudo sudo.exoverse.io`. Then delete `cert.pem` and the credentials that `cloudflared` left on your computer.

Whoever comes in needs an account in the game that is host or admin, with that email address confirmed (`/account` says so, and sends the letter). Otherwise Access lets them through and the server says "Nothing to see here".

## Take it down

Anybody may ask that a home or a model goes: because it is offensive, because whoever brought it had no right to, or because it gives away where somebody lives. It is promised at [exoverse.io/takedown](https://exoverse.io/takedown). For now the letters come to `CONTACT_EMAIL`, and an admin takes a model out in the console or on *Social*.

What the console still has to do for it:

1. **A letter becomes a case:** what kind (rights, offensive, private, against the law), who wrote, about what, and since when. The kind decides what comes first, and what is dangerous comes before everything.
2. **Find it.** By the name of the home, by player, by place, by author, by license, and by dropping the file of the author on the page. The same file is found by its fingerprint, in every home that has it.
3. **Take it out everywhere at once:** homes, drafts and versions. The home stays, without the model around it, and its player can go on playing.
4. **Keep it out.** The fingerprint stays, so the same file is refused from then on, in packs too.
5. **Say so.** Whoever brought it gets a letter with the reason and how to object. Whoever asked gets one that it is done.
6. **An objection** (a counter-notice, for copyright): it goes to whoever asked. Without a lawsuit it comes back after 10 to 14 business days, with one click. What was taken out is already [put aside for that](#what-is-in-it). What may not be kept by law is the exception, and can be deleted at once.
7. **Who does it again.** Three that were right within a year, and the account is shut out. The page of the player counts them.
8. **Fix the credit instead,** if that is all somebody wants.

Before sign-ups open, Flagon, Inc. has to name an agent for these letters at the U.S. Copyright Office ([dmca.copyright.gov](https://dmca.copyright.gov/osp/)). Without one the law doesn't protect a host from what its players bring. The name and address then go on the page too. A lawyer should read that page once.

## What comes next

[The cases](#take-it-down). Before sign-ups open.
