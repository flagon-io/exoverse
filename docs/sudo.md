# The console

`sudo.exoverse.io` is where the online world is run from. It is built ([`internal/sudo`](../internal/sudo/sudo.go), [`web/sudo`](../web/sudo)) and runs next to the game ([how it is set up](#putting-it-online)). The game keeps its commands (`/kick`, `/ban`, `/reports`), for whoever stands next to the trouble. What needs a list, a picture or a second look is in the console.

`make dev-sudo` shows it at <http://localhost:3101>, over your own database.

## Who gets in

Two doors, and one alone opens nothing:

1. **Cloudflare Access.** The address is behind it, and lets in one person by name, signed in, on a device of the team with WARP on. It goes through a tunnel (`cloudflared`) to a port that the server opens to nobody else, so there is no address to find behind it.
2. **The server itself.** It checks the token that Access puts on every request (`Cf-Access-Jwt-Assertion`: its signature, who it is for, until when), and finds an admin with that confirmed address. A request without one gets nothing, also if the tunnel is set up wrong.

- **A role of its own:** `EXOVERSE_ROLES=sudo`, off unless it is named, on a port of its own. The public game doesn't have its routes at all.
- **No cookie of the game counts here,** so nothing that goes wrong in the game gets anybody in.
- **Whoever hosts their own server** needs none of this. They have the commands. If they want the console, they turn on the role and put a door of their own in front.

## What is in it

Every place has an address of its own, so that a letter can link to it.

| Page | What |
| --- | --- |
| `/reports` | What players reported and nobody has looked into, the oldest first, with the last that was said |
| `/models`, `/models/{id}` | The 3D models that players put around their homes: first the queue of those that wait, then the others. One turns it around, reads who made it, under which license and who brought it, and lets it in or takes it out |
| `/lots`, `/lots/{id}` | Every lot that is taken, and every home that Exoverse put somewhere: whose, the address, the plan from above, a drawing of the house, and its model |
| `/players`, `/players/{id}` | Found by a part of their name or a whole email address. Their email, lots, models and reports. Sign out, ban for some time, let in again, send the letter for a new password |

- **Nothing asks why, and nothing is hidden.** It is for the few who run this, and they see it all. A ban can have a reason, since the player gets to read it. What the game writes down by itself (`/log`) goes on.
- **The address of a lot is the one on the map** (`AddressIn` in `internal/maps/numbers.go`). The one that somebody wrote into the file of their home is theirs, and isn't shown.
- **No link leads to a map of somebody else:** that would tell them where a player lives.
- **Taking a model out is for good,** for now ([below](#take-it-down)), so it asks once more.
- **It can't be somebody else.** No signing in as a player, no reading of passwords or private chat, beyond what was reported.
- **Models of buildings** come into the same queue once they can be sent in ([buildings](bring-a-building.md#letting-it-in)).

## Putting it online

The game's server opens port 3100 to Fly's private network alone. A small app of its own, `exoverse-sudo`, runs `cloudflared` there. It calls Cloudflare, and nothing calls it: it has no address and no open port.

1. **In Cloudflare Zero Trust,** in the account that holds the domain: a posture check of the kind *Gateway*, and a self-hosted application for `sudo.exoverse.io` with one policy, which allows the emails that may come in and requires that check. Its *AUD* tag is for the next step.
2. **On the game:** `fly secrets set --stage -a exoverse EXOVERSE_ROLES=all,sudo SUDO_ACCESS_TEAM=https://<team>.cloudflareaccess.com SUDO_ACCESS_AUDIENCE=<AUD>`, then deploy it. Port 3100 is in no `[http_service]`, so the internet can't reach it.
3. **The tunnel:** `cloudflared tunnel login`, `cloudflared tunnel create exoverse-sudo`, and its token (`cloudflared tunnel token exoverse-sudo`) into the app: `fly apps create exoverse-sudo`, `fly secrets set --stage -a exoverse-sudo TUNNEL_TOKEN=...`, `fly deploy --ha=false --config .deploy/fly/sudo/fly.toml`.
4. **The name, last of all,** when the application from step 1 stands in front of it: `cloudflared tunnel route dns exoverse-sudo sudo.exoverse.io`. Then delete `cert.pem` and the credentials that `cloudflared` left on your computer.

Whoever comes in needs an account in the game that is host or admin, with that email address confirmed.

## Take it down

Anybody may ask that a home or a model goes: because it is offensive, because whoever brought it had no right to, or because it gives away where somebody lives. It is promised at [exoverse.io/takedown](https://exoverse.io/takedown). For now the letters come to `CONTACT_EMAIL`, and an admin takes a model out in the console or on *Social*.

What the console still has to do for it:

1. **A letter becomes a case:** what kind (rights, offensive, private, against the law), who wrote, about what, and since when. The kind decides what comes first, and what is dangerous comes before everything.
2. **Find it.** By the name of the home, by player, by place, by author, by license, and by dropping the file of the author on the page. The same file is found by its fingerprint, in every home that has it.
3. **Take it out everywhere at once:** homes, drafts and versions. The home stays, without the model around it, and its player can go on playing.
4. **Keep it out.** The fingerprint stays, so the same file is refused from then on, in packs too.
5. **Say so.** Whoever brought it gets a letter with the reason and how to object. Whoever asked gets one that it is done.
6. **An objection** (a counter-notice, for copyright): it goes to whoever asked. Without a lawsuit it comes back after 10 to 14 business days, with one click. **So what was taken out has to be put aside for 60 days, where only the console reads it.** Today `decide` in `internal/world/models.go` empties it right away, and that has to change first. What may not be kept by law is the exception.
7. **Who does it again.** Three that were right within a year, and the account is shut out. The page of the player counts them.
8. **Fix the credit instead,** if that is all somebody wants.

Before sign-ups open, Flagon, Inc. has to name an agent for these letters at the U.S. Copyright Office ([dmca.copyright.gov](https://dmca.copyright.gov/osp/)). Without one the law doesn't protect a host from what its players bring. The name and address then go on the page too. A lawyer should read that page once.

## What comes next

1. Setting a model aside instead of deleting it, and [the cases](#take-it-down). Before sign-ups open.
2. Models of buildings, together with the first one that can be sent in.
