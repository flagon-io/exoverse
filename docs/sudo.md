# The console: the plan

Not built yet. Decided on December 31, 2026. `sudo.exoverse.io` is where the online world is run from: look into reports, take things out, ban somebody. The game keeps its commands (`/kick`, `/ban`, `/reports`), for whoever stands next to the trouble. What needs a list, a picture or a second look is in the console.

## Who gets in

Two doors, and one alone opens nothing:

1. **Cloudflare Access.** The address is behind it, and asks for WARP on a device of the team, and for the sign-in of Flagon. It goes through a tunnel (`cloudflared`) to a port that the server opens to nobody else, so there is no address to find behind it.
2. **The server itself.** It checks the token that Access puts on every request (`Cf-Access-Jwt-Assertion`: its signature, who it is for, until when), and finds an admin with that confirmed address. A request without one gets nothing, also if the tunnel is set up wrong.

- **A role of its own:** `EXOVERSE_ROLES=sudo`, off unless it is named, on a port of its own. The public game doesn't have its routes at all.
- **No cookie of the game counts here,** so nothing that goes wrong in the game gets anybody in.
- **Whoever hosts their own server** needs none of this. They have the commands. If they want the console, they turn on the role and put a door of their own in front.

## What is in it

| Page | What |
| --- | --- |
| Reports | Everything that was reported, oldest first: people, homes, models |
| To look at | Models of buildings, and the outsides of homes, with picture, place, author and license ([buildings](bring-a-building.md#letting-it-in)). Letters link here |
| Take it down | What people wrote by way of [exoverse.io/takedown](https://exoverse.io/takedown), whether they play or not: what for, about which home or model, by when ([below](#take-it-down)) |
| Players | Found by name or address. Since when, what they brought, what was reported. Kick, ban with a time and a reason, end every sign-in, send the letter for a new password |
| Homes and models | Take one out, put it back. By author and license too, for when somebody writes that a work is theirs |
| The log | What admins did, and why. Copying the home or a draft of a player (`copy`) and putting a home on their land (`rebuild`) are in it as well ([homes for other people](bring-your-home.md#homes-for-other-people)) |

- **Every action asks why,** and is in `accounts.log`, which nobody can change.
- **What is taken out is put aside, not deleted,** so that a mistake can be undone.
- **Where somebody lives is hidden** until one asks for it, and asking is in the log. The same goes for the email address.
- **It can't be somebody else.** No signing in as a player, no reading of passwords or private chat, beyond what was reported.

## Take it down

Anybody may ask that a home or a model goes: because it is offensive, because whoever brought it had no right to, or because it gives away where somebody lives. It is promised at [exoverse.io/takedown](https://exoverse.io/takedown). Until the console is there the letters come to `CONTACT_EMAIL`, and an admin takes a model out on *Social*.

What the console has to do for it:

1. **A letter becomes a case:** what kind (rights, offensive, private, against the law), who wrote, about what, and since when. The kind decides what comes first, and what is dangerous comes before everything.
2. **Find it.** By the name of the home, by player, by place, by author, by license, and by dropping the file of the author on the page. The same file is found by its fingerprint, in every home that has it.
3. **Take it out everywhere at once:** homes, drafts and versions. The home stays, without the model around it, and its player can go on playing.
4. **Keep it out.** The fingerprint stays, so the same file is refused from then on, in packs too.
5. **Say so.** Whoever brought it gets a letter with the reason and how to object. Whoever asked gets one that it is done.
6. **An objection** (a counter-notice, for copyright): it goes to whoever asked. Without a lawsuit it comes back after 10 to 14 business days, with one click. **So what was taken out has to be put aside for 60 days, where only the console reads it.** Today `decide` in `internal/world/models.go` empties it right away, and that has to change first. What may not be kept by law is the exception.
7. **Who does it again.** Three that were right within a year, and the account is shut out. The page of the player counts them.
8. **Fix the credit instead,** if that is all somebody wants.

Before sign-ups open, Flagon, Inc. has to name an agent for these letters at the U.S. Copyright Office ([dmca.copyright.gov](https://dmca.copyright.gov/osp/)). Without one the law doesn't protect a host from what its players bring. The name and address then go on the page too. A lawyer should read that page once.

## In which order

1. The role, both doors, reports, players and the log: all of it exists as commands.
2. Homes and models: taking out and putting back, with [the cases](#take-it-down).
3. *To look at*, together with the first model that can be sent in.

Before sign-ups open: the first two.
