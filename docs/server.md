# The server

One program in Go, `cmd/exoverse`, made of modules in `internal/`. By itself it is a whole game: it answers the client, holds the lines of everyone who plays, asks the map services, and hands out the client. It can also be one of several that share the work.

## Running it

For a server of your own, for friends, [the guide](guide/hosting.md) goes through it step by step. This is the rest of it.

**One container.** Everything is in it, a Postgres too, and everything it remembers is in `/data`:

```sh
docker compose -f .deploy/compose/compose.yml up -d --build    # in the top folder; DATA=/mnt/user/appdata/exoverse on Unraid
docker logs exoverse                 # the first link in
docker exec exoverse exoverse pair    # another one, later
```

A container doesn't know its own address, so say `PUBLIC_URL` if it is anything but `http://localhost:3000`. Put it behind HTTPS for use away from home.

**With a database of your own.** `DATABASE_URL` names a Postgres 18, and the one in the container stays off. `/data` then only holds the map and what was sent from phones.

**Homes to begin with.** `make seeds` takes every home in `.private/seeds/`, which Git ignores, to the game that runs on port 3000. `home.json` becomes the home of the first `DEV_ACCOUNT`, and the others stand on the lots in their `address`, built by Exoverse and free for whoever lives there. Done again, the new files take the place of the old ones. `make seeds OVER=1` begins the game of that account anew as well, and only the places it kept stay (`web/play/tools/seeds.ts`).

**Split up.** The same image, started several times. All of them need the same `DATABASE_URL`, and each other:

| | `EXOVERSE_ROLES` | What it does | How many |
|---|---|---|---|
| api | `api` | Everything one asks, the client, the maps, `/mcp` | One, or several that share [a bucket](#what-servers-share) |
| gateway | `gateway` | The lines that stay open: `/api/play` and `/api/stream` | As many as players need |
| worker | `worker` | What happens by itself | One |

```sh
EXOVERSE_CLUSTER_PORT=6222                       # where the others reach it; keep it off the internet
EXOVERSE_CLUSTER_ROUTES=api:6222,gateway:6222    # some of the others, itself included if that is easier. A name stands for every address it has
EXOVERSE_CLUSTER_SECRET=...                      # at least 24 characters, the same for all
```

Whatever stands in front sends `/api/play` and `/api/stream` to a gateway, and the rest to an api. Or everything goes to the api, which passes the lines on if `GATEWAY_URL` says where. Two that both do `all` work as well ([two behind one address](#two-behind-one-address)). By domain it can be split further ([taking it apart](#taking-it-apart)).

**Fly.io.** Two apps: the game on one machine or several, none of which keeps anything, and the site on a small one that sleeps while nobody looks. We have a third, for [the console](sudo.md#putting-it-online), which nobody else needs. Ours are `exoverse` (`play.exoverse.io`, `mcp.exoverse.io`) and `exoverse-www` (`exoverse.io`), and their addresses stand in the two `fly.toml`: a server of somebody else's changes them there. From the top folder:

```sh
fly apps create exoverse && fly apps create exoverse-www        # names are taken worldwide: change app in both fly.toml if need be
fly secrets set --stage -a exoverse DATABASE_URL=... DATABASE_DIRECT_URL=...     # see below
fly secrets set --stage -a exoverse EXOVERSE_CLUSTER_SECRET=$(openssl rand -hex 24)
fly storage create -a exoverse                                  # a private bucket, and the five secrets for it
fly deploy --ha=false --config .deploy/fly/play/fly.toml
fly secrets set -a exoverse-www CONTACT_EMAIL=...
fly deploy --ha=false --config .deploy/fly/www/fly.toml
```

`--ha=false` starts one of each, and not two. Then make yourself the host: `fly ssh console -a exoverse -C "exoverse account <name> --email <address> --host"` prints a password, and whoever signs in with it chooses their own before anything else ([more](#a-new-password-first)). Or, with a mail server, open `/signup` with the address in `ADMIN_EMAIL`. Nobody else gets in without an invitation.

*Cloudflare* stands in front of all four names, with its proxy on and SSL/TLS set to Full (strict). Fly can't see then that a name is ours, so each has a TXT record `_fly-ownership.<name>`, and those below the domain a CNAME `_acme-challenge.<name>`, never proxied, for the certificate; `fly certs setup <name>` says what goes in them. Lines that stay open say something every 20 seconds, and Cloudflare hangs up after 100 of silence. Whatever keeps robots out there has to let `mcp.` alone, as everybody who asks there is one.

***Ours deploys itself.*** What is pushed to `main` goes online once CI has passed, each of the three apps only if something of it changed (`deploy` in [`ci.yml`](../.github/workflows/ci.yml)). That includes small updates that Dependabot merges. Each app has an environment at GitHub (`play`, `www`, `sudo`) that only `main` may use, with one secret, `FLY_API_TOKEN`: `fly tokens create deploy -a exoverse --name github`. In a fork the job does nothing. By hand it still works as above.

***Every deploy throws away everybody and everything, but for the host and the admins,*** for as long as sign-ups are closed. The tables still change in place, so `release_command` is `migrate --afresh`: it drops our own schemas, makes them anew, and leaves alone whatever else is in that database. What belongs to the host and the admins is set aside first, in the same go, and put back once the new tables are there: accounts with passwords and browsers, homes with their versions, lots, furniture, the story and the money, friends and keys among them, and connected apps ([`aside.go`](../internal/database/aside.go)). A column that is gone is left out. If it can't be put back, the deploy fails and `public.kept_aside` still has all of it; the next one tries again. It refuses once `OPEN` is `true`. On the day of the release it becomes `migrate`, and from then on migrations are added and never edited.

*Mail* goes out through Cloudflare, which speaks SMTP on port 465 only. Once, in its dashboard:

1. *Compute*, *Email Service*, *Email Sending*, *Onboard Domain*, `exoverse.io`. It adds records under `cf-bounce` and a `_dmarc` of its own, and leaves the rest alone.
2. A Workers Paid plan. On the free one it only sends to addresses that are verified in the account, so nobody else could reset a password.
3. *Manage account*, *Account API tokens*: a token that can do nothing but *Email Sending: Edit*.
4. `fly secrets import --stage -a exoverse`, then type `SMTP_URL=smtps://api_token:<token>@smtp.mx.cloudflare.net:465` and end the input. Typed there it isn't kept in the history of the shell, and with `--stage` it waits for the next deploy.

Letters to us go to `hello@flagon.io` (`CONTACT_EMAIL` in the `fly.toml` of the site), since the game is a product of Flagon. `exoverse.io` receives none.

A new account at Cloudflare may only send so much a day, and it doesn't say how much. Look at that before `OPEN` becomes `true`.

*Only the site, to begin with.* It needs nothing of the game: the two lines with `exoverse-www`, without `PLAY_URL`. Then no page has a button that leads nowhere, and it says that the game isn't open yet. Add `PLAY_URL` once the game is up, and set `OPEN` to `true` in both `fly.toml` on the day that strangers may come in. Its links to GitHub need the repository to be there first: the license, the guide for capitals, the button for security reports.

***More machines*** when one is full: `fly scale count 2 -a exoverse`, and back with `1`. Nobody notices but those on a machine that goes, who are back within seconds. They find each other by the name `exoverse.internal`, which has the address of each machine that runs, and look it up every five seconds (`internal/bus/others.go`). `EXOVERSE_DATABASE_MAX_CONNS` is `12` there, so that four machines and a migration fit into the 50 connections of the plan; more than four take a lower number or a larger plan. `EXOVERSE_MAX_PLAYERS` counts for all of them together, so raise it as well. Machines start and stop only when told to, as nothing is to grow by itself.

*The database* is Fly's Managed Postgres, plan Basic, in the region of the game: version 18 (`fly mpg create --pg-major-version 18`: without a word about it Fly makes a 17, and a cluster can't be brought up to a newer version in place), as the server uses what 17 doesn't have yet. Two addresses of it are secrets, `fly secrets set -a exoverse DATABASE_URL=... DATABASE_DIRECT_URL=...`: the first by way of its PgBouncer (`pgbouncer.…flympg.net`), for the server, the second past it (`direct.…flympg.net`), for migrations, which hold a lock for as long as they are connected. The PgBouncer should say Transaction, under Settings in the dashboard: with Session a server keeps its connections for as long as it runs, and nothing is shared. The server does with either. In development, in the tests and in CI there is one in transaction mode in between, as strict as Fly's can be, so what would fail there fails here first: nothing may lean on what an earlier question left behind, like a statement with a name, a `SET`, `LISTEN` or a lock that outlives its transaction. Basic lets 50 connections through, and one server takes 20 at most (`EXOVERSE_DATABASE_MAX_CONNS`).

*What it may cost* is $100 a month. Fly has no limit that stops a bill, only a letter when an amount is reached, so the limit is that nothing grows by itself: as many machines as we say, no autoscaler, and `EXOVERSE_MAX_PLAYERS`. Prices of December 30, 2026, a month:

| | To begin with | At most |
| --- | --- | --- |
| Game, a machine with 2 shared CPUs and 1 GB | One: $7.39 | Four: $29.56 |
| Bucket (Tigris), $0.02 per GB, and what is asked of it | 5 GB: $0.10 | 50 GB: $2 |
| Postgres with PgBouncer, a replica and backups | Basic: $38 | $38 |
| What is in it, $0.28 per GB | $0.28 | 5 GB: $1.40 |
| Site | $2.19 | $2.19 |
| The way to the console | $2.02 | $2.02 |
| Our own copy of the map | | $10.60 |
| Traffic, $0.02 per GB | 50 GB: $1 | 300 GB: $6 |
| **Together** | **about $51** | **about $92** |

**Is it well?** `/healthz` says that it runs, `/readyz` that it reaches its database, and `exoverse healthcheck` asks the latter. While nobody was here since the last time, `/readyz` repeats its last yes and leaves the database alone.

### Donations

`/donate` on the site makes a checkout page at Stripe for the amount that somebody chose, and sends them there. No card, name or address ever reaches our server. Two settings of the site:

| | |
|---|---|
| `STRIPE_KEY` | A [restricted key](https://docs.stripe.com/keys/restricted-api-keys) that may write Checkout Sessions and nothing else. A test key is right for working on it. Without one the page says that donations open soon |
| `DONATE_MANAGE` | The login link of Stripe's customer portal, where somebody changes or stops a monthly donation. Without it only one-time donations are offered: whoever can start has to be able to stop |

They are secrets of the site's app: `fly secrets set -a exoverse-www STRIPE_KEY=... DONATE_MANAGE=https://billing.stripe.com/...`. For working on it they go into `web/www/.env.local`, which Git ignores.

### While nobody plays

A machine or a database that is paid by the minute can sleep, so nothing asks the database by the clock alone (`internal/server/awake.go`, and `TestNobodyPlaysAndTheDatabaseIsLeftAlone` holds it to that). Everything that comes back by itself:

| What | When |
| --- | --- |
| Throwing away what has run out, and looking for what a server that is gone still owed | As it starts, then once an hour, and only if somebody was here since |
| Calls that are [owed](#taking-it-apart) | As it starts, right after one failed, then after 2 seconds, 4, 8 and so on up to an hour, for as long as one is left. A purchase that costs something has it look once more, two minutes later |
| Thermostats | Every 8 seconds while somebody plays. What they missed they make up for when somebody comes back |
| Whether a player is still let in | Every 20 to 25 seconds for each open line. **So a page that somebody forgot to close keeps the database awake** |
| Views from above of the places of the story | Once, as it starts. That asks the map services and not the database |

What else wakes it: whoever comes with a cookie or a key, and, where `ADMIN_EMAIL` is set and sign-ups are closed, anybody who opens `/login` or `/signup`. Connections that nobody uses are closed after five minutes. A server with a Postgres of its own has it on the same machine, so there only the machine can sleep. `fly.toml` keeps that running; that is a setting, and nothing here needs it.

## Settings

Everything is an environment variable, read once and checked when it starts (`internal/config`).

| | |
|---|---|
| `EXOVERSE_ADDR` | `:3000` |
| `EXOVERSE_NAME` | What this server calls itself to [other servers' players](#what-a-server-says-about-itself): `Exoverse`, 40 letters at most |
| `EXOVERSE_MAX_PLAYERS` | How many can play at once, on all servers of a cluster together. `0`, the default, is as many as come. The host and admins always get in. One too many is told so, walks around alone, and is let in once somebody leaves |
| `EXOVERSE_CROWD` | How many see each other in one place before there is [another copy of it](#when-a-place-is-full): `60`, 2 at least. `0` never splits. Parties are always together, and friends get in when it is full |
| `PUBLIC_URL` | The address in links and QR codes, and the one that [apps](#apps) are bound to. Set it on every server that others reach: without it the server believes the address it was asked at |
| `MCP_URL` | An address of their own for [apps](#apps), like `https://mcp.exoverse.io`, with nothing after the host. It leads to the same server, next to `PUBLIC_URL`. An app connects right there, a browser gets the page about it, and `/mcp` and everything else lead on to where they belong. Without it apps use `PUBLIC_URL` with `/mcp` at its end |
| `SITE_URL` | The website about the game, `https://exoverse.io`. The logo at the door leads there, by way of `/site`. `none` if there is none |
| `DATABASE_URL` | A Postgres. Without it, one of its own in `DATA_DIR/postgres` |
| `DATABASE_DIRECT_URL` | The same Postgres past its PgBouncer, for migrations. Only needed if `DATABASE_URL` goes by way of one |
| `DATA_DIR` | The map, the media and that database: `data` at the root. With a bucket only copies of the map |
| `BUCKET_NAME`, `AWS_ENDPOINT_URL_S3`, `AWS_ACCESS_KEY_ID`, `AWS_SECRET_ACCESS_KEY`, `AWS_REGION` | An object storage that speaks S3, for [what servers share](#what-servers-share). The names are those that `fly storage create` sets. Without `BUCKET_NAME` all of it is in `DATA_DIR` |
| `EXOVERSE_CLIENT` | The folder the client was built into, `web/play/out`, or the address of its development server |
| `OPEN` | `true` lets strangers make an account without an invitation. Without it sign-ups are closed for everybody but whoever `ADMIN_EMAIL` names |
| `ADMIN_EMAIL` | Who runs this world. Whoever makes an account with this address becomes the host once they open the letter in the browser they are signed in with, or choose a new password by mail. Without it the host is made at the terminal: `exoverse account <name> --email <address> --host`. Nobody is the host by being the first. The host is always [an admin](#admins) |
| `HOMES_IN` | Where homes may stand: `us`, the default, or `anywhere`. Homes that stand already stay, and everybody may travel everywhere ([the rule](homes.md#where-homes-may-stand)) |
| `SMTP_URL`, `MAIL_FROM` | `smtp://name:password@host:587`, and who letters are from: without a word about it, `noreply` at the host of `PUBLIC_URL`. Without a mail server they are printed where the server runs |
| `CLIENT_IP_HEADER` | Where the proxy in front says who asks, like `Fly-Client-IP`. Only one that the proxy always writes itself. Cloudflare in front of it needs no setting: what comes from its addresses is counted by who it says asked (`internal/web/cloudflare.go`) |
| `DEV_ACCOUNT` | `name:email:password`, with commas in between: accounts that are always there, and never asked when they were born. The first is the host. Only with `EXOVERSE_DEV`, and refused with `PUBLIC_URL` |
| `EXOVERSE_DEV` | `true` lets everybody use `/god`, and shows every quest with its steps on the page of quests. Only for working on the game |
| `EXOVERSE_ROLES`, `EXOVERSE_CLUSTER_*` | See above. `EXOVERSE_CLUSTER_HOST` is the address the servers talk to each other on; `127.0.0.1` keeps it to one computer |
| `SUDO_URL` | The address that admins open [the console](sudo.md) at, for the button in the letters they get. Without one there is no button |
| `SUDO_ADDR`, `SUDO_ACCESS_TEAM`, `SUDO_ACCESS_AUDIENCE`, `SUDO_CLIENT` | For the role `sudo`, which `all` doesn't bring: [the console](sudo.md). Where it listens (`:3100`), the address of the team at Cloudflare Access, what Access calls the application, and the folder of its pages (`web/sudo/out`) |
| `ACCOUNTS_URL`, `APPS_URL`, `HOMES_URL`, `IDEAS_URL`, `SPACE_URL`, `STORY_URL` | Where a domain is that runs in another program ([taking it apart](#taking-it-apart)). Without one it is in this one |
| `GATEWAY_URL` | Where the lines that stay open are, if this one is an `api` without them |
| `EXOVERSE_INTERNAL_ADDR` | Where the other programs ask the domains in this one, like `:3001`. Keep it off the internet. Nothing listens there unless it is set |
| `EXOVERSE_DATABASE_MAX_CONNS`, `EXOVERSE_DATABASE_PORT` | `20`; `15433`, for its own |
| `EXOVERSE_POSTGRES_BIN`, `EXOVERSE_POSTGRES_SUPERVISOR` | A Postgres that is installed, and the program that looks after it. The container has both; elsewhere they are downloaded once |
| `OVERPASS_URL`, `VECTOR_URL`, `TERRAIN_URL`, `LIDAR_URL`, `FLIGHTS_URL`, `CANOPY_URL`, `PARCELS_URL`, `WEATHER_URL`, `ORBITS_URL`, `PICTURES_URL`, `SEARCH_URL` | Other sources. The public ones are free services: for more than a few friends, run your own. `OVERPASS_URL` can be several, with commas between them: whoever doesn't answer is passed over for ten minutes. Without an answer from any, traffic lights and stop signs are worked out from the streets (`internal/world/signs.go`) |
| `MAP_DISK_GB` | How much of the map is [kept](#what-is-kept-of-the-map) on the disk of a server, in gigabytes: 5 |
| `OVERTURE_URL` | [The great map](#where-the-map-comes-from): PMTiles by theme, with `{release}` and `{theme}` in the address, or only `{theme}` for files of one's own. `none` turns it off. Without a word about it, a server with its own `OVERPASS_URL` has none |
| `CONTENT_DIR` | Capitals from a folder instead of those built in, while adding some |
| `EXOVERSE_LOG_FORMAT`, `EXOVERSE_LOG_LEVEL`, `EXOVERSE_SHUTDOWN_TIMEOUT` | `text` or `json`; `info`; `15s` |
| `OTEL_EXPORTER_OTLP_ENDPOINT` | Where [telemetry](#how-it-is-doing) goes, like `http://localhost:4318`. Without it there is none |

## How it is doing

The server can say how it is doing, with [OpenTelemetry](https://opentelemetry.io) (`internal/telemetry`). It is off, sends nothing and costs nothing until it has an address: `OTEL_EXPORTER_OTLP_ENDPOINT=http://localhost:4318`. Anything that takes OTLP over HTTP will do (`http/protobuf`; not gRPC). `OTEL_EXPORTER_OTLP_HEADERS`, `OTEL_RESOURCE_ATTRIBUTES`, `OTEL_SERVICE_NAME`, `OTEL_TRACES_SAMPLER` and `OTEL_SDK_DISABLED` do what they do everywhere. Only `serve` sends anything, not the other commands.

**Traces.** Each request is one, with the calls between domains and the questions to the database in it, and so is each debt that is made good. With the server in parts, it is still one: over HTTP the `traceparent` goes along, and over the bus as a header of the message. Only servers that sign what they send can name a trace; one that a browser sends along is not taken. `exoverse.request` is the number that the logs have for it.

| Number | What |
| --- | --- |
| `http.server.request.duration` | Requests, by method, route and status, so errors as well. Not `/healthz`, `/readyz` and the lines that stay open. In parts, one that was passed on is counted on both sides: `exoverse.passed` is true where it arrived |
| `exoverse.players`, `exoverse.pages` | Who walks around and which pages are open, on this server. Add up all of them |
| `exoverse.work.duration` | What the server does by itself: the beat of the game (`sweep`) and of the house (`warm`), saving and loading a world, debts |
| `exoverse.call.duration` | What domains ask each other, by call and result |
| `db.client.operation.duration` | Questions to the database, by verb and table |
| `exoverse.map.tiles` | Land and heights, by where they came from: `memory`, `disk` or `outside`. Land comes from outside a block at a time |
| `exoverse.map.outside.duration` | Questions to the map services, by service and result |

**Nobody is in it:** no username, id, email, IP, place, chat or path, and no text of a query or an error. A route is its pattern (`/api/people/{id}`), an error its kind (`web.Kind`). A test sends all of those in and looks for them in everything that comes out, the log included. Whoever adds something to a span: use words that are in the code, and nothing that came in.

**Looking at it** while working on the game takes one container with everything in it, Grafana's `otel-lgtm`. It is some 970 MB to download, `make up` leaves it alone, and only this computer can reach it:

```sh
docker compose --profile observe up -d observe       # http://localhost:13300, no password
OTEL_EXPORTER_OTLP_ENDPOINT=http://localhost:14318 make dev
docker compose --profile observe rm -sf observe      # stop it; it keeps nothing
```

The dashboard *Exoverse* (`.deploy/observe/dashboards`) has requests, errors, players, tiles and the beats. Traces are under *Explore*, *Tempo*. Numbers come once a minute, so the first picture takes two.

**An idle server stays idle.** Numbers come from memory, never from the database, and a report without anything new isn't sent. If nobody takes what is sent, the server goes on, and says so in the log every ten minutes at most.

## Coming in

| Page | What |
| --- | --- |
| `/login` | Where everybody ends up who isn't signed in. `?return_to=/account/apps` leads there afterwards; only to pages of this server |
| `/signup` | A new account. It asks [when somebody was born](#how-old-somebody-is) before anything else. Without `OPEN` it says that sign-ups are closed, unless the address has an invitation: `/signup#invite=…`. Until the host has an account it has "I run this world" as well: a name and the address in `ADMIN_EMAIL` get a letter, and the password is chosen with that. Every address gets the same answer, and typing somebody else's leads nowhere |
| `/pair/…` | Where links and QR codes lead. One into a home goes on to `/signup#invite=…`, which says whose home it is and nothing about where; whoever is signed in is asked in the game. It works once, for a day, and also while sign-ups are closed ([living together](homes.md#living-together)) |
| `/account`, `/account/apps`, `/settings/sound`, `/editor`, `/explore`, `/social` … | What opens over the title, for whoever is signed in; everybody else comes by way of `/login`. All of them: `web/play/src/ui/panels.ts` |
| `/password_reset`, `/password_reset/new#code=…` | A letter with a link, and what it leads to. Whoever is signed in gets to `/account/password` instead of the first. The new password ends every session, device and connected app of the account |
| `/confirm_email#code=…` | What the letter for a new address leads to |
| `/oauth/authorize` | Where an app sends somebody who connects it. Whoever isn't signed in goes by way of `/login` or `/signup` and comes back with everything the app asked |
| `/mcp`, `/llms.txt` | For a browser, how to connect an AI, and the same as text. Apps use `/mcp` too. With `MCP_URL` it is that address instead |
| `/credits` | Who made what. Open to everybody |

A username is 2 to 24 letters, digits, `-` and `_`, with a letter or digit first. It is what everybody sees, what one signs in with, and what a command in the chat will take. Upper and lower case count as the same.

Codes stand behind the `#`, which no browser sends along, so they are in no log. Whoever is signed in and opens `/login` or `/signup` goes straight on, so the site links to those two. A letter tells somebody when their password or their email was changed.
Each page is written out whole when the client is built, with its form in it, and the scripts take over from there.
A link to any page of the game, an invitation too, shows a card with a picture where it is sent. It says nothing about who sent it or where they live. Those cards want whole addresses, so the server writes its own into these pages: `PUBLIC_URL`, or the one it was asked at.

### How old somebody is

Accounts are for people of 13 and older (`internal/accounts/age.go`, `internal/server/age_test.go`).

- **The question comes first,** and says nothing about what the answer is for. The server looks at the date, at `POST /api/signup/age` and again at `POST /api/signup`, with an invitation as well as without. Its day is the one where it comes last on earth.
- **Under 13 there is no account.** The answer is that we can't make one, and not why. Nothing typed is kept or logged. A cookie that only says `1` stays in that browser for a day, and until then no other date is taken there. Another browser doesn't have it: nobody can hold that up without keeping something about a child.
- **The date of birth is kept nowhere.** An account has `aged`, that somebody answered, and for whoever is under 18 `minor_until`: the first of the month after their 18th birthday, so that the birthday can't be read from it. Once it has passed it is emptied.
- **Nobody else is told.** Only `GET /api/me` and one's own data file say it. It is not on a player's page, not in the console and not in a saved world.
- **Whoever had an account before this** is asked once, before they can do anything else, admins too. Until then the server answers nothing but that question, signing out, one's own data and deleting the account, and the game's line and apps stay shut. Somebody under 13 is deleted at once, with everything in the account. The host's account can't be, as the world is theirs: it is signed out everywhere, and is asked again.
- **Whoever is under 18 types no address.** The server picks a street for them, around a capital ([how](homes.md#somebody-under-18)).
- **A mistyped date** can't be changed yet, not by the host either. So the game reads it back before it counts.

This is what the game does, and not a statement on what any law asks for.

### A new password first

A password can stop counting: because it was made at the terminal, or because others may know it (`internal/accounts/renew.go`, `internal/server/renew_test.go`). Until somebody has chosen another, the server answers nothing but that, signing out, and their name. It goes before the question about their age.

- **At the terminal:** `exoverse account <name> --email <address>` makes an account, with `--host` or `--admin` for who looks after the world, and prints a password once. If there is one by that name it gets a new password and keeps everything else, which is also the way back in for a host without mail. There is only ever one host, so `--host` takes it from whoever was.
- **In [the console](sudo.md#what-is-in-it):** for one player, or for everybody after something went wrong. It signs them out of every browser and app. An admin can ask it of players, and only the host of admins and of everybody.
- **Whoever knows the old password must not be the one who chooses.** Where an address is confirmed and there is a mail server, signing in with the old one opens nothing and has a letter go to that address, whose link leads to a new one. Only without that one chooses right after signing in. The same password isn't taken again.
- **Whoever only came by a link** has no password, and stays in.

### What a server says about itself

`GET /api/server` is for whoever looks for a server to join, on any site and without an account (`internal/server/about.go`):

```json
{"game":"exoverse","name":"Our basement","version":"0.0.1","players":3,"room":20,"open":false}
```

`version` is the one in `web/play/package.json`, which the menus show too (`ui/Edition.tsx`); a test compares it with the server's (`internal/server/about.go`). The first is 0.0.1. `room` is `null` where nobody counts, and `open` is `OPEN`. Numbers only, and nothing about who plays. It is the one answer that pages of other origins may read (`Access-Control-Allow-Origin: *`, never with cookies). It asks no database, so it wakes none, and each address may ask once a second, or twenty times at once.

The list of servers, a window over the door, reads it from each server in it (`ui/door/Servers.tsx`, `state/servers.ts`, `rules/base/servers.ts`). The browser asks, without a cookie and without saying from which page; ours never does, or anybody could have it look around in the network it stands in. The other server sees the visitor's IP, and the address of the server they are on, which browsers always send along (`Origin`). Joining is a link to the other address: each server hands out its own client. The list is kept in the browser and nowhere else.

### Admins

The host is whoever was [made so at the terminal](#a-new-password-first), or whoever `ADMIN_EMAIL` names, always an admin, and nobody can take that away. Admins make others admins, and are checked on every command, never by what the browser says (`internal/accounts/admins.go`, `internal/social/commands.go`).

| In the chat | What |
| --- | --- |
| `/op`, `/deop` | Makes somebody an admin, or takes it back |
| `/god` | God mode, for oneself: `on`, `off`, or the other way round |
| `/kick` | Signs somebody out everywhere. They can sign in again |
| `/ban`, `/unban` | `/ban name 2h why`: `30m`, `2h`, `7d` or `forever`. Signing in then says until when |
| `/episode`, `/chapter` | `/episode Ann start 12` puts the story of somebody at the beginning of an episode: all before it is done, nothing after it is. `done` puts it behind them with whatever it needs, `undone` opens it again and leaves the others alone. By number or by name; without a username it is one's own. Money, parts, goods and things come and go with it (`internal/story/jump.go`). The hatch to the lab and the drawn doors are still placed by the player |
| `/story` | Where somebody is in the story |
| `/reports`, `/log` | What was reported, and what admins did |

In the chat an admin's name has a gold frame with *Admin* on it, and the name over their head is on gold. The server says who is one, in every line (`admin`), and gold is used for nothing else there. Names that sound like an admin (`admin`, `moderator`, `Exoverse` and such) can only be had by one, and nobody can take a name that reads like that of an admin, as `Ann-1` or `AnnI` for `Annl` (`posing` in `internal/accounts/accounts.go`).

In *Explore* an admin can put a home on a lot that nobody has. It says that Exoverse built it, and the lot stays free ([how](bring-your-home.md#homes-for-other-people)).

Admins need no key to walk into a home, whoever it belongs to. Drafts in the Editor stay private, but for one thing: to help somebody, an admin can copy a home or a draft of theirs, and put a home on their land. Both go into the log ([how](bring-your-home.md#homes-for-other-people)).

The log is `accounts.log`. The database refuses to change or empty it, so no command can. The host can't be kicked or banned, and another admin only after `/deop`.

### Apps

An AI comes in with OAuth 2.1, the way MCP asks for it (`internal/agent`, and [what the player sees](bring-your-home.md#building-with-an-ai)). Most apps want `https`, or `localhost` on the same computer; many refuse plain `http` at home.

- **What there is:** `/.well-known/oauth-protected-resource`, `/.well-known/oauth-authorization-server`, `/oauth/register`, `/oauth/token`, `/oauth/revoke`. Whatever stands in front has to let all of them through to an api.
- **How long it lasts:** a code a minute and once, an access token an hour, a refresh token 60 days and once. A code or a refresh token that is used again ends the whole connection, as somebody else may have it. So does a new password by mail; changing it in the settings doesn't.
- **What is kept:** hashes of codes and tokens, never the words themselves (`agent.codes`, `agent.tokens`). Each request looks its token up, so whoever is disconnected is out at once.
- **Clients** are public ones, without a secret. One that is known by the address of its metadata has it fetched from there: `https` only, never from a private address, also after DNS, without following redirects, 10 kB and 5 seconds at most. The name of one that registers itself is its own word, and the page says so.
- **Where a browser is sent back to** has to be written exactly as the client gave it. Only the port may differ, on the player's own computer.

## Where the map comes from

Three sources, asked in this order for a block of 4 by 4 tiles. Only ever for whole tiles, never for a spot, and without a word about who plays.

1. **Overture Maps**, themes buildings, base, transportation and [places](#places): OpenStreetMap, with houses that Microsoft and Google saw from the air where nobody has drawn them. Each of the first three is one file of 135 to 193 GB, and places one of 22, that nobody downloads: PMTiles has a list of its tiles, and the server asks for a few hundred kB of it at a time (`internal/maps/pmtiles.go`, `overture.go`). Buildings from OpenStreetMap keep their number, so a claimed lot and the look of a house stay. The newest release is asked for twice a day: the list of the files themselves first, then Overture's catalog, then the last one that worked (`release.txt` in `DATA_DIR`), then the one named in `release.go`. One that is gone, or not all there yet, makes way for the next for a day.
2. **Overpass**, when that fails. It knows a little more (lanes, ruins, the street of an address), and is often too busy to answer.
3. **OpenFreeMap**, when both fail. It leaves out most tags, and houses where a tile is full. It also has the shops, lakes and the sea, always.

`internal/land/what.go`, and `what.ts` in the client, is the one place that says what a thing is: a house, a church, a wall, a tank; and how sure that is, from 3, the map says so, to 1, a guess by its shape. Where nobody can know it stays a plain building. `exoverse map <lat> <lon>` writes down what is at a public spot, how sure that is and what isn't drawn as the map has it (`exoverse map -- -33.86 151.21` south or west of zero).

### Places

OpenStreetMap has every shop where somebody drew it, and in many towns nobody did. Overture's list of places has far more, and is careless: every company with an address, many of them twice, some long gone. So it only adds to the map, and only what is very sure (`internal/maps/spots.go` reads it, `found.go` sorts it):

- **Left out:** whatever closed for good, comes from a register of companies, is upstairs, or has no trade we know; and whoever gives their home as the address of their business. A shop on a lot where the map has a house only counts with two others there, or where the building itself is a shop's. How sure the list is has to be 0.95 at least; 0.9 does where the map has fewer than six shops within 330 feet and none in that building.
- **Never twice:** the same name within 330 feet of a shop on the map is that shop, in any script the map knows, and so is anything within 26 feet of one. The map's own dot stays. Two of the list with the same name or phone within 200 feet are one, and so are two bowling alleys, rinks and the like, whatever they are called.
- **Closed for good** takes a shop off the map if the names match within 165 feet and no open one of that name is near.
- **What a building is:** a hotel, school, hospital, mall, factory or many offices in it say so, together with its height and size. That only counts where the map itself says nothing.

A block is read once its map is there, in the background and one at a time, as the tile of a large city is 43 MB unpacked. Nobody waits for it: whoever comes first may see a street without these shops, and the next visit has them. Kept in `DATA_DIR/found` are the spot, the trade, a chain of ours, and a number. Names, phones and addresses only serve to compare, and are never written down.

In six test areas that made 782 more shops in Midtown Manhattan, 70 in Naperville, 180 in Rome, 23 in Rothenburg, 632 in Shibuya and 51 in Bishop, California.

**A new version of the rules.** A tile is kept with the number of the rules it was asked for by (`rules` in `atlas.go`). One from before is still served, and asked for again in the background; whoever comes back finds the new one. There is nothing to do by hand and nothing to delete. What has the same number and stands within five feet of where it was keeps its old, finer outline, so no wall moves. A claimed lot stays as it was claimed, also where the new map would draw another. If the new map can't be had, the old tile stays. Raise `rules` whenever more is asked for.

### How high houses are

In the United States the real shape of a house comes out of the laser scans of the USGS (3DEP, public domain): how high it is, where a tower steps back, and whether a roof is flat, gabled or hipped (`internal/maps/scans.go`). We host none of it.

1. A list of all surveys with their outlines (8.8 MB, kept as a small file, asked for again after 60 days) says who flew over a tile. The newest that can be read wins.
2. Each survey is a tree of small files. Those over the tile are fetched, down to a point for about each three feet: some 14 MB and three seconds for a tile (measured on December 30, 2026 in Salt Lake City, New York, Chicago, San Francisco, Denver, Seattle and Dallas).
3. `internal/laz` unpacks them, `internal/roofs` reads the steps, and some kilobytes of numbers stay in `roofs/`. The scan itself is never written to the disk.

Nobody waits for it. The street stands as the map has it, and when the browser asks for the tile again, the houses have their shape. Three tiles are read at a time, none takes more than about 24 MB, and all of them together no more than 4 GB from midnight to midnight. After four months a tile looks for a newer flight. If the scan and the map disagree by a lot, the house was built or torn down since the flight, and the map wins.

### What is kept of the map

Everything is asked for once and kept in `DATA_DIR`, or in [the bucket](#what-servers-share) if there is one, by squares of some six miles (`internal/maps/keep.go`):

- **For good:** the squares around everybody's home, those of the places the story goes to, and what the earth looks like from far up.
- **For 30 days after the last visit:** everywhere else. Whoever comes back later waits a few seconds, as the first time.
- **No more than `MAP_DISK_GB`,** 5 without a word about it. In a bucket 50, and `MAP_DISK_GB` is for the copies of each server. When there is more, the squares go first that nobody has been to the longest, never one with a home and never one somebody is in today.

Measured on 2026-12-30: a large city that was walked and flown over from end to end is some 100 to 170 MB in a square before packing, a small town far less, and all of the earth from far up 0.8 GB. The text of the map is packed (zstd), which makes a sixth of it. Real buildings will add next to nothing: they come with the server or as a [pack](real-buildings.md#where-they-are-kept), and of a laser scan only the roofs are kept that were read out of it.

A tile waits at most 1.5 seconds for its trees and lots and 0.9 for its signs (`internal/world/tile.go`), and says so when something is still missing. The browser asks for it again 8 seconds later, and changes the whole tile at once.

**Before there are many players.** Overture hands out these tiles for looking at its data, says not to build on them, and keeps only the last two releases. That is fine for a few friends. A real server should have its own files:

- Either copy the four themes of a release into our object storage and set `OVERTURE_URL`: about 530 GB, which at some $0.02 per GB and month is $11 a month. Nothing has to be computed. With zooms below 14 (13 for base) cut off, which nobody here asks for, it is less.
- Or cut our own out of OpenStreetMap with [planetiler](https://github.com/onthegomap/planetiler): the planet is a download of about 85 GB, and it takes a machine with 64 GB of memory and 500 GB of disk for some hours, once a month. With only the tags in `groundKeys` the result should be 100 to 180 GB, $2 to $4 a month. It would have the lanes and ruins that Overture leaves out, and none of the houses seen from the air. The sizes are estimates: nobody has run it yet, and the server would need the names of its layers.

Recommended: the first, as it works with the code as it is.

## Keeping it safe

`exoverse world save <file>` writes players, who lives with whom, land, houses, furniture, bases and progress into one file, and `world load` brings them back, on any server. It has no emails and no passwords: on the same server everybody keeps theirs, and on a new one only the host gets in, with `exoverse pair`. For everything, follow-ups and Bureaus included, back up the database (`pg_dump`) and `DATA_DIR/media`. The rest of `DATA_DIR` is the map, which is fetched again if it is gone. All of it holds the place of every home, so treat it as private.

### Not too often

Two things count, and neither needs a Redis:

- **The gate** (`internal/server/gate.go`) stands in front of everything and stops floods, by address, in memory. It asks nobody, so a flood wakes no database. After a burst, an address gets 40 answers a second, 10 changes a second, and one costly thing every two seconds: a new draft, a search for an address, an account, a letter. Whoever is over it reads `429` and when to come back. A whole /64 of IPv6 counts as one address. Private addresses go through, since that is somebody's own network, or a proxy that `CLIENT_IP_HEADER` doesn't name.
- **What an account may do** is counted exactly, where it is done: 10 wrong passwords in 10 minutes, 4 letters an hour, 10 reports an hour, some ideas a day. That is in `accounts.tries`, an unlogged table. It is a few rows, only written once the gate let somebody through, and still right after a restart.

What an app of a player asks is counted for that app (`internal/agent`), and servers that share the work tell each other over the line they have anyway. If there are ever several at the front, the gate can do the same. The site counts its only form, the donation, by itself (`web/www/lib/pace.ts`).

Cloudflare in front takes what is too big for one machine.

### Leaving, and taking everything along

Under Account in the menu everybody can download what there is about them, and delete their account (`internal/accounts/leaving.go`, `internal/server/leaving.go`).

**The file** (`GET /api/me/data`) is one JSON. Each domain hands in its part (`whole` in `internal/clients/leaving`), so it is the same when they run apart. In it: the account with its email and browsers, friends and whoever was blocked by username, what they wrote in the last day, what they reported, apps, land, who lives with them, story and payments, bases, ideas, and each home as a file in [the open format](homes.md) (or as its plan, as long as its walls were never changed) with its earlier versions, its furniture and where it stands. Not in it: passwords, cookies, codes, tokens or a hash of any of them, the words and addresses of others, and that somebody reported them. A new table with something about players goes into the `whole` of its domain, and into its `forget`.

Whoever is under 18 finds in it until when that is so.

**Deleting** (`POST /api/me/leave`) asks for the password again. Every browser, link and app ends at once, and a letter says until when it can be taken back: for seven days, by signing in. Until then all of it stands as it was, the lot included. After that it goes: on that day, or the next time that somebody plays, as no clock wakes the server for it. Whoever never had a password types their username, and it is over right away, since they could not come back in. The host stays, and so does whoever has confirmed the address in `ADMIN_EMAIL`.

| What | When somebody has gone for good |
| --- | --- |
| Account, sign-ins, story, money, bases, finds, ideas, apps, keys, friends, drafts | Gone. Their lots are free |
| A home that others live in | Goes to whoever has lived there longest, with its lot and its furniture. A house they had themselves goes into their Editor, and its lot is free. It no longer says who built it |
| Messages they wrote | Gone for whoever received them as well. They are kept for a day anyway |
| Messages others wrote | What was whispered to them goes. The rest stays for those who heard it |
| A report nobody has looked into yet | Stays until an admin has, then it goes. One about them keeps what they said in it, as whoever reported it counts on that; one by them loses their name |
| Reports that were dealt with | Gone |
| The admins' log | Stays, with their username as it was. It can only grow, and only admins read it |
| A saved world or a backup from before | Still has them. Whoever loads one brings them back, so don't keep those for longer than you need |

`internal/server/leaving_test.go` looks through every column of every table for somebody who is gone.

### What a page may run

The server sends a Content-Security-Policy with every page of the game (`internal/server/client.go`): scripts, styles, fonts, workers and lines only from the server itself, and no function made out of text. No other address is in it, as the map, the textures and the sky come through the server as well. Only `/login` and `/signup` may ask others as well, and there nothing but `/api/server`, so every link between those and the rest loads the page anew. Pictures and films that somebody is about to send are shown from a blob. Next writes about twenty scripts into every page: each is allowed by its hash, taken from the page as it goes out. Nothing in it asks for https, so it works in a home network too.

- **A script of our own in a page** goes through `Early.tsx`. `src/rules/tests/policy.test.ts` finds any other in the source, and `make build` looks through the pages it built for one that isn't known.
- **Zod** comes from `src/rules/base/zod.ts`, which keeps it from writing functions.
- **With the development server** inline scripts and `eval` are allowed, because Next needs them there. Whatever is about the policy is tried in a build.
- **Everything else** the server sends, like what `/api` answers, may load nothing at all.

## How it is made

| `internal/` | |
|---|---|
| `server` | Puts the modules together. The only one that knows all of them |
| `accounts` | Players, the browsers they are in with, their keys, and what they carry |
| `social` | Friends, parties, blocks, chat with its commands, reports. What it needs to know of the others is handed to it by `server` |
| `story` | The rules of the story, and how far everybody is. It holds everybody's money too: other domains take and give it with `Pay` and a receipt, never by themselves |
| `world` | Tiles, lots, claims, houses, who lives in them (`world.housemates`, `world.asked`; `/api/household`), Bureaus, thin spots, errands |
| `space` | Bases on other worlds, and who found what |
| `ideas` | What people put into the mailboxes of the [universes under construction](worlds.md#under-construction) (`/api/ideas`). Only the host reads it |
| `house` | Furniture, what each player changed in their lab, devices, follow-ups, webhooks. Kept under whoever the home belongs to: `world` says who that is |
| `play` | Who is where, for those who are near |
| `live` | Tells every page that something changed |
| `agent` | A player's own AI, over MCP, and how apps are let in |
| `saves` | The world as a file |
| `maps` | Asks the services, and keeps what they say |
| `land`, `geo`, `craft`, `content` | Rules without a server: reading maps, geometry, compiling houses, what the client and we agree on |
| `clients` | How one domain asks another: a package for each, with its calls, their types, and whoever answers them |
| `calls`, `owed` | How a call travels, and what is still to be done elsewhere ([taking it apart](#taking-it-apart)) |
| `database`, `store`, `bus`, `web`, `config`, `secret` | What the others stand on |

- **Each module owns its tables,** in a schema with its name. Nobody reads another one's; they ask its client. `internal/domains_test.go` refuses SQL that names a table of another domain, and any import from one domain into another.
- **What has to reach other servers goes over the bus** (NATS, built in). Nothing on it is kept: who misses something asks, or hears it again within seconds.
- **Transactions travel in the context** (`db.Do`), so the packages of one domain can take part in what another one began. They end at the edge of the domain: a call that changes something elsewhere is refused within one. `db.After` has something done once it has gone through.
- **Current Go.** The newest standard library goes first: `encoding/json/v2` and `jsontext`, never the old `encoding/json`; `slices`, `maps`, `cmp`, `errors.AsType`. After a change, `go fix ./...`.
  With json/v2 names count as they are written, so every field that comes from outside or goes there has a tag. What may be left out is `omitzero`, and `omitempty` for lists. An empty list is `[]`; where "nobody knows" has to be `null`, the field is a pointer.
- **The rules exist twice,** in `web/play/src/rules` and here. `make content` writes down what the TypeScript makes of made up towns, houses and stories, and `go test` holds the Go to it. The shapes of the answers are in `web/play/src/rules/base/answers.ts`.
- **The tables are in `internal/database/migrations`.** Until the first release there is one file, and it is edited in place: whoever has a database from before it begins a new one. A server refuses to start on tables that were made from another version of a file than its own, and says so (`internal/database/same.go`; the table `migration_files` has a sum of each, without comments). Whoever has changed the tables by hand to match says so with `DELETE FROM migration_files`.
- **From the first release on, nothing that breaks is deployed.** The server from before runs on the new tables for a moment, and for good if a deploy is taken back, so each change has to do for both. A server starts on tables that are newer than it. What would break is taken apart into deploys of their own ([the pattern](https://www.syntaqx.com/docs/database/zero-downtime-migrations)): add the new next to the old; write both; copy what is there, as a job and in batches; read the new; stop writing the old; and drop it last and alone, one deploy later at least. Never rename or change a type in one step. `exoverse migrate` brings up the tables and ends, and Fly runs it before it replaces the machine. A change that waits more than 5 seconds for a table gives up. An index on a table with something in it is made `CONCURRENTLY`, in a file with `-- +goose NO TRANSACTION`. From then on a file that has been used is never touched again, and a change is another file.
- **What we name ourselves is a `uuid`,** in Go a string from `secret.ID()` (UUIDv7, so an index grows at its end). What others name is `text`: lots, tiles, sites, apps, devices on a plan. Nobody is `NULL`, never an empty string. An id in an address that is none gets a 404.

### Who hears of whom

A username that shows up in front of a house says who lives there. So the server decides who hears of whom (`internal/play/hears.go`), and everything that says who is near goes by it: where somebody is, that they are gone, how many are near, their ship, riding along, the chat near by, and `/who`.

| Where they are | Who hears of them, if close enough |
| --- | --- |
| Anywhere on the earth, on foot, at the wheel or in the air | Whoever they live with, and whoever has a key to their home |
| In front of something public | Everybody who stands in front of it as well |
| On the ground of a home that is not theirs | Besides, whoever is there too, may know that home, and is a friend or in the same party |
| In a ship that is under way | Besides, everybody who sits in it |
| Off the earth | Everybody off the earth |

- **Friends and a party are strangers here.** If they saw somebody everywhere but at home, the gap would say where that is. So a friend without a key sees them where strangers do. What it costs: two friends can't walk down an ordinary street together unless they gave each other a key.
- **It goes one way.** A key shows its owner to whoever has it, and says nothing about the home of whoever has it.
- **Public is** what stands within 40 feet of the ground of a landmark or capitol. A gas station isn't, since everybody has their own close by; whoever goes down into the Visitors' Bureau under it is in a place of its own, with whoever else is in the same one. A lot wins over it, whether somebody lives there or only could. The server knows all of it by itself (`internal/world/meeting.go`), and what a page says about itself changes nothing. As long as the map or the lots of a tile aren't there, nothing on it is public.
- **No looser rule in the air.** Whoever has a key hears of a ship from 40 tiles off; for strangers it is five, and both have to be over something public.
- **It is over at once.** Whoever steps away from a landmark is gone for those who have no key, and the last they heard is from in front of it. So is whoever takes a key back.
- **A ship that stands somewhere** is left out for those who may not know of that spot, and so is one that comes flying when it is called.
- **Off the earth** nobody is told where somebody was on it.

**The lists say as much as the game does** (`around` in `internal/server/me.go`, `Present` in `internal/play/play.go`). `GET /api/people` gives a home and a spot to whoever lives there or has a key, and to nobody else:

| Where they are | What a friend without a key reads |
| --- | --- |
| At a landmark or capitol | Its name, and where on it they stand |
| In a Visitors' Bureau | That it is one. Not which one, since each town has its own |
| On the ground of their own home | *At home* |
| Anywhere else on the earth, somebody else's home included | *Playing* |
| Off the earth | What they are close to |

- ***At home* only changes every ten minutes,** for everybody at the same moments (`marks`). At once it would be a stopwatch: a landmark, a walk of four minutes, and a house.
- **Strangers read nothing of it,** not even that somebody plays. That somebody lives with somebody else is told to whoever may know both homes.
- **A lot says whose it is, and since when, to the same people.** For everybody else it is taken, and that is all. A player's page gives the month they came and the days of their achievements, as a minute could be held next to what happened on a street.
- **A key shows a housemate too,** if they are a friend of whoever has it. Otherwise nobody learns from it who else lives there.
- **A seat is given by the server too.** One gets in next to a ship whose pilot one hears of. When it comes down where one may not know of the pilot, one is on one's own.
- **What is said near by** is heard by those who see each other. Nobody listens in unseen.
- **If nobody can say who belongs to whom,** because a part of the server is away, they belong to nobody until it is back.

What it doesn't do is in [the decision](progression.md#decided).

### When a place is full

A browser copes with a crowd by itself ([how](engine.md#a-crowd)), but it still hears of everybody near, and so does everybody else: a hundred in one spot are a hundred thousand words a second when all of them walk. So a place that gets too full is split into copies (`internal/play/copies.go`).

- **A copy is of a place, not of the world.** Homes, the map, the story and what one owns are the same in all of them. Only whom one sees and hears differs. There are only copies where strangers can meet: nowhere else is there a crowd to split.
- **`EXOVERSE_CROWD` is how many fit into one,** 60 if nothing else is said, and `0` never splits. A place is what one hears of: five squares of the map in each direction. Whoever comes goes into the first copy with room.
- **A party is always together.** Where strangers can meet, they see and hear each other in whichever copy they are, and everybody in it goes to where its lead is, also into a full one.
- **Friends and housemates come next.** Whoever arrives goes to where theirs are, even if it is full, up to twice the number. Strangers stop at the number itself.
- **Nobody ends up alone.** People who are in one copy and walk together into a full place may overfill it. At one and a half times the number, those who came last go on into another copy, half the number of them at once.
- **They grow together again** once two of them fit into one.
- **Nobody is torn out of something.** Whoever bowls stays where they are, and whoever sits in a ship goes with its pilot. Who changes copies fades out and in, as those do who walk out of sight.
- **One server decides, for all of them.** Whichever looks first tells the others who goes where, so two servers never move people in two ways.
- **One can tell.** A friend who is close by but in another copy is on the map and the friends page, which say so. Getting into one party is how to meet.
- **Two who have blocked each other** don't see each other in any copy, and can't be in one party.

What it costs the server, by `go test ./internal/play -run XXX -bench Playing`: work for each second of play, when everybody walks and says so ten times a second. On a fast desktop, December 31, 2026:

| Players | In one copy | Split at 60 |
|---|---|---|
| 60 in one spot | 46 ms | the same |
| 200 in one spot | 430 to 650 ms | 180 ms |
| 500 in one spot | 2.3 to 3.1 s, which is too slow to keep up | 490 ms |
| 1,000 in one spot | not measured | 1.04 s, spread over the processors |
| 1,000 in 100 places | 160 to 230 ms | the same |
| 2,000 in 200 places | 430 to 660 ms | the same |
| 2,000, each alone | 310 ms | the same |

Each player in a full copy hears some 590 words a second of 150 bytes each, about 90 KB. That is what one pays for, and more than the work is: 60 in one spot who all walk are 5.4 MB a second, some 19 GB an hour. Whoever pays for traffic takes a lower `EXOVERSE_CROWD`. The server finds who is near by square, copy, party and ship, and never goes through everybody.

### A party

Up to five who play together (`internal/social/party.go`, in the tables `social.parties`, `members` and `bids`). Anybody can be asked, friend or not, and everybody in a party may ask.

- **An invitation stands for ten minutes,** and goes when whoever sent it goes. Saying no isn't told. Nobody hears of one from somebody they blocked, and whoever sent it isn't told that either.
- **Whoever leads it** is who began it, then who has been in it the longest. Only they can take somebody out.
- **Everybody in it reads what a friend reads** ([the table](#who-hears-of-whom)): *At home*, a landmark, or that somebody plays. There is no spot and no distance but at a landmark, and so no dot on the map either. `GET /api/party` says it, and a page asks every 8 seconds for as long as it is in one. Somebody with a key to one's home sees more, in a party or not.
- **Whoever blocks somebody in it is out of it.** So is, within the hour, whoever hasn't played for 30 minutes, so that nobody is told for good what somebody is up to whom they met once.

### A world full of homes

A home is a file of 20 to 140 KB, and a street of them has to cost no more than a street. So nothing that is asked for all the time opens one:

- **What a street has to know** of a home, its outline, door, fences and driveway, is the column `street` of `world.blueprints`. Postgres makes it out of the file itself whenever that changes (`world.street` in the tables), so it is never out of date. Whatever a tile needs of a home goes in there, and nobody reads `data` for a list.
- **One question for a tile,** and not one for each of the nine around it, or for each home (`lotsOf` in `internal/world/blueprints.go`).
- **What takes a while to work out is kept,** by the version of its row: plans, and homes as they look from outside, 1000 of each (`shelf.go`).
- **A browser keeps the homes it has seen.** Each lot on a tile has a mark, made of the version of its row and the build of the server (`release` in `blueprints.go`). As long as that is the same, nobody asks for the home again ([what is kept](engine.md#a-street-full-of-homes)).
- **Lists only hold what belongs to whoever asks,** and never the whole world.

`go test ./internal/world -run XXX -bench ManyHomes` measures it with 8,000 homes, 20 on each tile, which is a full neighborhood. On a fast desktop, December 31, 2026:

| | Before | Now |
| --- | --- | --- |
| The homes on a tile and around it | 125 ms | 2 ms |
| One home from outside | 8.4 ms | 0.6 ms |
| The former, from many at once over 12 connections | | 3,100 a second |

A whole tile, with its map, lots and streets, is some 20 to 30 ms on the same computer, and one browser that asks for nothing else gets 190 a second. Most of that is arithmetic on the map (`internal/land`), so it grows with processors and not with homes.

## Taking it apart

One program runs everything, and that is the cheapest and simplest way for a long time. What matters is that it *could* be several: that a part which gets busy, or needs people of its own, can move out in a day.

Two ways to split, and they don't exclude each other:

- **By role** is there: `EXOVERSE_ROLES` runs only the API, the gateway or the workers of the same program.
- **By domain** is what the rest of this is about. A domain is what would move out together:

| Domain | Packages | Keeps |
| --- | --- | --- |
| Accounts | `accounts`, `social` | who somebody is, sign-ins, letters, admins and their log, friends, chat, reports |
| Apps | `agent` | apps that were let in, and their keys |
| Homes | `world`, `house`, `form`, `craft`, `sketch` | lots, homes, drafts, who lives where, furniture |
| Story | `story`, `comics` | how far everybody is, and their money |
| Space | `space` | bases and finds |
| Maps | `maps` | nothing that can't be asked for again |
| Play | `play`, `live` | nothing: who is where, right now |
| Ideas | `ideas` | the mailboxes |

**How one asks another** (`internal/clients`, `internal/calls`). Each domain has a client with a type for every question and answer. It travels in one of two ways, and whoever asks can't tell which:

- *In the same program,* which is the default, it is a call of a function: about a microsecond, no JSON and no network.
- *Over the network,* once the address of the domain is set (`STORY_URL` and so on), it is an HTTP request to the `EXOVERSE_INTERNAL_ADDR` of the program that has it.

Both ways do the same, so that nothing works in the one and breaks in the other:

- Who is asking crosses over, the number of the request for the logs, and [the trace](#how-it-is-doing) it belongs to. Nothing else of the context does.
- A call has a time by which it has to be done: 5 seconds for most.
- What changes something is refused within a transaction. Reading is fine there, and uses the same connection.
- A no comes back as the same no. Of what broke, only that it did: the reason is in the log over there, under the same number.

Only the network tries again: up to three times, and only what may be repeated (`calls.Reading`, `calls.Again`; never `calls.Once`, unless nobody was there to hear it). After five failures in a row it says no at once for two seconds. Players hear a 503 then.

**Nobody outside can call.** The calls have an address of their own, and the one for players doesn't know them. Each is signed with a key made from `EXOVERSE_CLUSTER_SECRET`, over the name of the call, who asks, the time, and what is in it, and is good for 30 seconds. The signature doesn't hide anything, so keep these addresses on a private network, or give them HTTPS. Logs have the name of a call and never what was in it. That goes for every log line: of an error it has the kind (`web.Kind`: a status, a number of the mail server or the database, a timeout), not the text, which can repeat an address, a username or a tile. `internal/logs_test.go` looks for lines that forget it.

**One address for players** (`internal/server/front.go`, `internal/calls/passage.go`). The program with the role `api` stands in front. It hands out the client, and passes on what belongs to a domain that is elsewhere, uploads and open lines included, to the same internal address as the calls. That is signed as well, with where the player asks from, which the other one has to know for its limits. It adds no rights: who somebody is, their cookie says. Which path belongs to whom is a list, and a test compares it with the ways in that the domains really have. So a new way in goes on that list, or the test fails.

**What is owed** (`internal/owed`). Domains share no transaction. Whoever changes something of their own and wants something done elsewhere because of it writes that down in the same transaction (`accounts.owed`, `world.owed`, `space.owed`). It is done right after, before the answer goes out; if that fails, the program that has the domain does it later, with longer and longer waits, up to an hour ([and never without a reason](#while-nobody-plays)). Debts about the same player are settled in order. So something can be asked for twice, and has to mean the same the second time.

**Money** has a receipt for each payment (`story.receipts`), by an id from whoever asks. The same id is paid once, and gets the same answer again. To buy something (`owed.Buy`):

1. The thing is handed over in a transaction. If it is free, that was all.
2. If it costs something, nothing happens yet. First it is written down that this payment is to be undone in two minutes; then it is paid.
3. The thing is handed over, and the line about undoing crossed out in the same transaction.

Whatever stops halfway, somebody has either the thing or their money. Undoing a payment that never came makes sure that it never will. Money that somebody gets, for a find or for a dome they took down, is simply owed. Receipts are kept for 90 days.

**The way there,** each step useful by itself:

1. **The list** of links, held by a test. *There.* One is left: homes have the maps in their own program. Maps keep nothing that can't be asked for again, so that costs memory and nothing else.
2. **Receipts instead of shared transactions.** *There.*
3. **A client for each domain,** in the program or over the network. *There,* for all but maps. `EXOVERSE_ROLES` can name domains in the place of `api`: `story,space,worker` answers players for those two.
4. **The server tests run in every shape.** *There:* `make test-shapes` ([tests](#tests)).
5. **`compose.split.yml`** starts them apart, to try it out. *There:* eight programs and a database, and only the front can be reached from outside:

   ```sh
   EXOVERSE_CLUSTER_SECRET=$(openssl rand -hex 24) docker compose -f .deploy/compose/compose.split.yml up -d --build
   ```

What needs everything in one program: `exoverse world save` and `load`, `/api/save`, and the other commands. They say so.

**What it costs players** in one program: at most half a millisecond when they look at something, and some 11 more when they pay for a lot, for the receipt (a median of 21 before and 32 after, with a Postgres in Docker on a Windows computer, where each question to it takes about one). `make bench PROGRAMS=old.exe,here` compares any two builds.

### Two behind one address

Two whole servers, or more, with one database, one bucket and one cluster make no difference to players, whichever of them a request ends up at. Nothing that counts is on a server: any of them can go at any time, and another can come. All tests of the server run that way too, each with a folder of its own, and with every request going to the other one than the last did.

| | |
| --- | --- |
| Chat, friends, blocks, `/kick`, `/ban` | Work. What is said goes over the bus to the pages on every server, and is kept in the database for a day |
| Who is there, and who is near | Works. Every server hears where everybody is. Whoever loses their line and comes back to the other server within 15 seconds was never gone. If a server dies, those who don't come back stand around for up to a minute |
| Limits on signing in, letters and chat | Count together, in the database |
| Looking for an address | They take turns, by a lock in the database: the search service is asked once a second by all of them together. The other map services are asked by each server for itself. So two that need the same new tile in the same seconds both ask |
| The limit for each connected AI | Counts together, over the bus. A moment late, so a few more may get through |
| Sign-ins, apps, drafts, buying | Work: all of it is in the database |
| Files: the map, photos and videos | Work, in [the bucket](#what-servers-share). Without one they need one `DATA_DIR` for all, and the server says so as it starts |

#### What servers share

Homes, players and all they do are in the database. Files are in a bucket (`internal/store`): photos and videos only there, and the map with copies on the disk of each server.

- **Whoever writes a file of the map tells the others,** over the bus, and they drop their copy and what they had read of it. So two players on two servers see the same street. If a word gets lost, a copy is compared with the bucket once it is an hour old.
- **If the bucket doesn't answer,** a server goes on with its copies and asks the map services itself. Only photos and videos are away meanwhile. A bucket that isn't there, or a wrong key, stops it from starting, so Fly keeps the machine from before.
- **What comes with the server,** the places of the story, is read out of the program where there is nothing newer.
- **One of them tidies up** for all, every six hours. When somebody was last in a square is in the database (`world.visits`), without who.
- **Each has to itself** what it has read or worked out, all of which can be had again; who is on a line to it; and how often an address asked something that costs nothing but work (`internal/server/gate.go`), so several let through several times as much.

In development `make up` starts a RustFS, and `.env.example` has the five lines for it. The tests have a made up one, or a real one that `TEST_BUCKET_URL` names: `http://exoverse:exoverse-files@127.0.0.1:19000`.

**When to do it for real:** when numbers say so. A second program costs a second machine, so it never makes the bill smaller. Maps would go first, since they keep nothing and need the most memory; then play, by square of the earth.

## Tests

```sh
go vet ./... && go test ./...
```

Those of the whole server need a Postgres that may create databases. Without `TEST_DATABASE_URL` they are left out, and in CI they fail:

```sh
docker compose --profile test up -d --wait test-db test-pgbouncer
TEST_DATABASE_URL="postgres://postgres:test@127.0.0.1:15499/postgres?sslmode=disable" TEST_DATABASE_POOLER=127.0.0.1:15498 go test ./...
```

With `TEST_DATABASE_POOLER` the servers in the tests go by way of a PgBouncer, as they do on Fly. CI insists on it.

`EXOVERSE_TEST_SHAPE` has all tests of `internal/server` run against another shape than one program. `make test-shapes` runs `parts` and `twice`, and so does CI:

| | |
| --- | --- |
| `far` | One program, and every call from one domain to another goes over HTTP |
| `parts` | A server for each domain, one for the lines that stay open, and one in front |
| `twice` | Two whole servers behind one address, that take turns with every request |

The tests of `internal/server` start whole servers, and up to six run at a time: a new one calls `aside(t)` first, unless it measures time or changes something that all share. All of it takes a minute or two.

Databases that a run left behind (`test_…`) are dropped by a later one, once they are a day old.
