# Run your own server

Exoverse has one official server, and it needs that one for nothing. A server of yours has the whole game in it, hands it to whoever opens its address, and keeps its own accounts, homes and stories. If ours ever goes, yours goes on.

You need no knowledge of the code. How the server works inside is in [server.md](../server.md).

## What you need

- A computer that stays on: a small PC, a NAS, a rented server. 1 GB of memory does for a few friends. Building takes more, and some 5 GB of disk for a while. Leave 10 GB for the game, as it remembers the map of wherever people go.
- [Docker](https://docs.docker.com/get-docker/) with Compose, and Git.
- The internet, for the map. Players need nothing but a browser that draws in 3D.

The commands are for a terminal on Linux or a Mac. On Windows use the one in WSL.

### An old computer, or a rented one

**An old computer at home** costs you its electricity. Friends in the same house can play right away. For those elsewhere your router has to let them in, and [that takes a name and https](#on-the-internet). Turn off its sleep mode, and use a cable rather than Wi-Fi if you can.

**A rented one,** a small virtual machine with Linux from any hosting company, has an address that everybody can reach, and doesn't mind when your power goes out. You pay for it every month. Log in with `ssh`, install Docker and Git there, and go on below. Everybody can knock at it, so set up [https](#on-the-internet) before you ask anybody in.

If the rented one has too little memory to build, build on your own computer and send it over. Both need the same kind of processor.

```sh
docker save exoverse | ssh you@your-server docker load
```

Then start it there as below, but without `--build`.

## Start it

```sh
git clone https://github.com/flagon-io/exoverse
cd exoverse
```

Write your settings into a file called `.env.server` in that folder. Git leaves it alone. To begin with, two lines do:

```sh
EXOVERSE_NAME=Our basement
PUBLIC_URL=http://192.168.1.20:3000
```

`PUBLIC_URL` is the address your friends will type, here that of the computer in your home network. Links and QR codes are made from it. Only for yourself, leave it out and use `http://localhost:3000`.

```sh
docker compose --env-file .env.server -f .deploy/compose/compose.yml up -d --build
docker logs exoverse
```

The first start builds everything and takes some minutes. Then make your account, the one that runs the server:

```sh
docker exec exoverse exoverse account <your name> --email <your address> --host
```

It prints a password. Open your address, sign in with it, and choose your own. Forgot that one later? The same line gives you another, and everything else stays.

After changing `.env.server`, run the first of the two commands again.

## Settings

All of them are optional. [The whole list](settings.md) has more, for which you would add a line to `.deploy/compose/compose.yml`.

| | |
| --- | --- |
| `EXOVERSE_NAME` | What the server calls itself in the list of others, 40 letters at most |
| `PUBLIC_URL` | The address that players use, with `https://` or `http://` |
| `EXOVERSE_MAX_PLAYERS` | How many can play at once. Without it, as many as come. Whoever is one too many still walks around, but they and the others don't see each other. You and your admins always have a place |
| `OPEN` | `true` lets anybody who has the address make an account. Without it they need an invitation |
| `HOMES_IN` | `us`, or `anywhere` for homes all over the earth |
| `PORT` | `3000`. `127.0.0.1:3000` lets only this computer reach it, for when something stands in front |
| `DATA` | A folder for everything it remembers, instead of a volume of Docker's. It has to belong to `99:100` |
| `ADMIN_EMAIL` | The address of whoever is to run it, if you would rather sign up than use the terminal |
| `SMTP_URL`, `MAIL_FROM` | [Mail](#mail) |
| `CLIENT_IP_HEADER` | [Behind a proxy](#on-the-internet), the header that says who asks |
| `SITE_URL` | Where the logo at the door leads: `https://exoverse.io`, or a page of yours, or `none` |

## Who runs it

The host is whoever you [made so in the terminal](settings.md#in-the-terminal). Or name an address with `ADMIN_EMAIL`, and whoever makes an account with it and opens the letter is the host. Without [mail](#mail), that letter is in `docker logs exoverse`.

The host makes others admins, by typing in the chat of the game: `/op name`, and `/deop name` to take it back. Admins can `/kick` and `/ban`, and read `/reports`. [All of the commands](settings.md#commands).

## Letting friends in

Sign-ups are closed until you say `OPEN=true`. Friends come in by invitation:

- **From the game:** *Social* in the menu (`/social`) makes a link, under *Not playing yet?*. It works once, for a day. Everybody who plays can make one, not only you.
- **From the terminal:** `docker exec exoverse exoverse pair friend`. It works once, for 15 minutes.

Whoever has an account opens your address and signs in. From another server they get to yours with *Change* above the sign-in, or *Servers* in the menu: they add the address, see its name and how many play, and join. It stays in the list of that browser. **Nothing comes along:** an account, a home and a story belong to the server they were made on.

A page over https can't ask a server without it how it is. The browser forbids that. The list then says so, and going there still works.

### In your home network

Give friends the address in `PUBLIC_URL`. If it doesn't open on another device, the firewall of the server's computer is most likely in the way of port 3000. Have your router always give that computer the same address.

Two servers on one computer sign players out of each other, since a browser doesn't tell ports apart when it comes to signing in. Give them different names, or put them on two computers.

### On the internet

Use https. Without it, anybody in between can read passwords. It takes:

1. **A name,** like `play.example.com`, that leads to your address.
2. **Ports 80 and 443** of your router, sent on to the computer. Not 3000.
3. **A web server in front** that gets a certificate and passes everything on to `127.0.0.1:3000`. Caddy, nginx, Traefik and the tunnels that some companies offer can all do that.

What stands in front has to:

- let WebSockets through (`/api/play`), and not hold back or cut off an answer that never ends (`/api/stream`),
- pass on the `Host` it was asked for, and say `X-Forwarded-Proto: https`,
- write who asks into a header of its own, every time, whatever the visitor sent. Name that one in `CLIENT_IP_HEADER`. Without it, all players count as one when somebody tries passwords too often, and all of them wait.

Then, in `.env.server`:

```sh
PUBLIC_URL=https://play.example.com
PORT=127.0.0.1:3000
CLIENT_IP_HEADER=X-Real-IP
```

Leave `OPEN` off unless you want strangers, and to look after them. Everybody who knows the address can read the server's name, its version, how many play and whether sign-ups are open (`/api/server`). Names of players are never in it.

## Backups

**Everything,** with passwords, photos and the map. The server has to stop for it:

```sh
docker stop exoverse
docker run --rm --user 0 --volumes-from exoverse -v "$PWD:/backup" --entrypoint tar exoverse -czf /backup/exoverse.tgz -C /data .
docker start exoverse
```

**Bringing it back.** This replaces what is there, so start from an empty place: `down -v` deletes everything the server remembers. (With `DATA`, empty that folder yourself.)

```sh
docker compose --env-file .env.server -f .deploy/compose/compose.yml down -v
docker compose --env-file .env.server -f .deploy/compose/compose.yml up --no-start
docker run --rm --user 0 --volumes-from exoverse -v "$PWD:/backup" --entrypoint tar exoverse -xzf /backup/exoverse.tgz -C /data
docker start exoverse
```

**Only the world,** in one file that can be read, while people play:

```sh
docker exec exoverse exoverse world save /data/world.json
docker cp exoverse:/data/world.json .
docker exec exoverse rm /data/world.json
```

It has players, land, homes and stories, but no emails and no passwords. Loaded into the server it came from, everybody signs in as before. Loaded into a new one, only you get in, with `docker exec exoverse exoverse pair`. So it is no way to move a server.

```sh
docker cp world.json exoverse:/tmp/world.json
docker exec exoverse exoverse world load /tmp/world.json
```

Both files say where people live. Keep them where nobody else gets at them, and try once whether you can bring one back.

## Updating

Make a backup of everything first. Then:

```sh
git pull
docker compose --env-file .env.server -f .deploy/compose/compose.yml up -d --build
```

Players load the page again, and have the new version. There is nothing for them to install.

**Until the first release, an update can need an empty database.** We still change how things are kept, and write nothing to carry old data over. If the server doesn't work after an update, go back: `git checkout` the version you had, build it, and bring the backup back.

## Mail

Not needed. Without it everything works except that nobody can get a new password or confirm an address by themselves: those letters end up in `docker logs exoverse`, where you can read the link and hand it on.

With an account at any mail service:

```sh
SMTP_URL=smtp://name:password@mail.example.com:587
MAIL_FROM=Our basement <game@example.com>
```

Without `MAIL_FROM` they come from `noreply` at the host of `PUBLIC_URL`, which most mail services only let through if that domain is yours.

## Who gets to know what

**You** hold what your players entrust to you: their email address, where their home stands, what they chat. Passwords are only kept as hashes, but a server could be changed to read them, which is why the game tells people to use one of its own.

**We** hear nothing. Your server never talks to ours, and there is no telemetry unless you give it an address of yours.

**The map services** are asked by your server, never by the players' browsers. They see its address on the internet and which squares of the map it wants, and never who plays or the spot of a home. While somebody looks for their address, the search service gets the street and town they typed.

| What | From |
| --- | --- |
| Streets and houses | Overture Maps, and Overpass and OpenFreeMap when that fails |
| Hills | Terrain Tiles on AWS, and the U.S. Geological Survey |
| Colors of roofs | The National Map of the U.S. Geological Survey |
| Trees | Canopy Height Maps by Meta, on AWS |
| Lot lines | The open data of some US states |
| Addresses | Nominatim by OpenStreetMap |
| Weather | Open-Meteo |
| Satellites, pictures of space | CelesTrak, and ESA/Webb |

They are free, and meant for modest use. For more than a few friends, name others or your own: [`OVERPASS_URL` and the rest](settings.md#where-the-map-comes-from). What was fetched is kept, so places that people have been to stay there when a service is gone. New ones need one that answers.

## Moving

To another computer: make a backup of everything, install as above on the new one, bring the backup back there, and take `.env.server` along. Both need the same kind of processor, as a database from an Intel or AMD computer doesn't open on an ARM one, or the other way round. If the address stays the same, nobody notices. If it changes, change `PUBLIC_URL` and tell your friends.

## If we are gone

It may happen that we can't keep the lights on for our own server. So this is what we promise:

- **The repository stays open.** We never close it, hide it or take it down, and what is under the MIT License stays under it.
- **We keep it working.** What the game is built on goes on getting its updates, security first. Small ones are tested and merged by themselves, every week, whether anybody is at home or not. Large ones are looked at by a person.
- **We say so early,** at least 30 days before our server is switched off, as far as that is up to us.

Your server doesn't need any of that while it runs: it asks nothing of ours. And if you would rather not depend on a promise, keep what you have:

- The folder you cloned is the whole source, under the [MIT License](../../LICENSE). You may change it and pass it on.
- `docker save exoverse -o exoverse-image.tar` puts the built game into a file, and `docker load -i exoverse-image.tar` brings it back anywhere. That needs no building, and nobody's servers. Building again fetches packages from Docker Hub, npm, Google (Go and the fonts) and Debian.
- Set `SITE_URL=none`, or the logo at the door leads to a site that isn't there.
