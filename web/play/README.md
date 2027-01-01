# Exoverse

A game about turning a home into a lab, on the real earth and off it. You wake up on an ordinary day in a house of your own. There are dishes. Then somebody steps out of the wall of the garage.

Outside is a real street, and past that every other street there is, built from open map data as you get to it. Behind the fence, once you have brought it home from the moon and fixed it, stands a ship that takes you from the lawn to the moon.

What is planned, and what is known to be rough, is in the [roadmap](../../ROADMAP.md).

## Start it

Needs Node 26, pnpm, and Go 1.27 or newer. At the top of the repository:

```sh
make setup
make dev
```

The first time, the server prints a link that lets your browser in, as the host. Then open <http://localhost:3000>. It keeps everything in Postgres: its own, which it downloads once, or another one that `DATABASE_URL` in `.env.local` names. `make up` starts one for that.

| | |
|---|---|
| `make dev` | Everything for development: the client and the server |
| `make dev-steady` | The same, but with a client that is built once and stays as it is, for playing while somebody else works on the code |
| `make build` | The same for real use, in `bin/` |
| `make test`, `make lint` | Checks |
| `go run ./cmd/exoverse pair` | Prints a new link for your own browser; `pair friend` one for a friend |
| `go run ./cmd/exoverse world save <file>`, `world load <file>` | Puts the whole world with everybody's land into one file, and brings it back |
| `go run ./cmd/exoverse followups` | Lists what was sent from phones, with file paths |

## Playing

The story begins with chores and ends up somewhere else. What there is to do stands at the top left.

`Esc`, then **Controls**, has every key. The ones to begin with:

| Key | What it does |
|---|---|
| `W A S D`, mouse | Go, look |
| `Shift`, `Space` | Run; jump, or the handbrake |
| `E` or click | Use what you look at: sinks, sofas, doors, cars; the garage from the car |
| `X` | Get up, or out of a car or the ship |
| `F` | Flashlight, or headlights |
| `1` to `0`, wheel | What is on your belt |
| `U` | Call the ship. It takes off wherever it stands and flies to you |
| `V` | See yourself |
| `M` | Map: walk, fly or take the portal anywhere on earth, or off it |
| `L` | The quest log |
| `P`, `K` | Build a house; put up something for the lab, in the basement |

In the ship: `W` to fly, `W` twice to rush, `Space` up, `Shift` down, `H` home. Keep climbing and you leave the earth. Creative mode, in the settings, lets you fly without it.

### Off the earth

- **Point at something and press `E`** to set a course, to a planet, another star, Andromeda, or one of the bubbles past the edge, which are other universes. The ship warps when it is far. `T` makes the planets go faster.
- **Land** with `E` once you are low enough, or by flying down yourself. `E` or `X` gets you out, `B` tees up a golf ball, `Q` leaves.
- **Real rovers** are at work where they really are: Curiosity, Perseverance and Yutu-2. Ingenuity flies, Opportunity and Zhurong are asleep. `E` next to one tells you about it.
- **Seven places have somebody to meet or something to try.** The pause screen lists where somebody lives. Sing along in Allhours and get paid for it.
- **Take land.** Away from the famous places, `K` builds: domes, greenhouses, drills, a landing pad, and a flag of your own making. The place is yours with the first thing you put up. With enough outposts the whole planet is yours.
- **Black holes** let you out somewhere else.

A gamepad works too, and so does a touch screen, with buttons for what the thumbs can't do.

## Friends

- Every player has an account, with a look, a home and the lots that are theirs. In **Settings**, *You and your friends* makes an invitation.
- Friends see each other, can visit each other's houses and ride along in each other's ship.
- An account belongs to a key that is kept in the player's browser and can be saved as a file. With it they get in on any server that has their world, so nobody's land depends on one server staying up.

## The world

- **Streets, houses and water** are [OpenStreetMap](https://www.openstreetmap.org/copyright), by way of Overpass and [OpenFreeMap](https://openfreemap.org).
- **Hills** are USGS 3DEP where there is a survey, and the Terrain Tiles on AWS elsewhere. **Trees** come from the Meta and WRI canopy height map (CC BY 4.0), **lots** from public parcel maps, without names, and the **weather** from [Open-Meteo](https://open-meteo.com).
- It comes in tiles. Close by they are models; further off they are a painted map with the houses standing on it, up to the globe one sees from space. What lies ahead is asked for early, and nothing is taken away before its better version is drawn.
- Houses nobody has drawn are made up from their outline, always the same way.
- Famous places have models of their own, made by hand or cut down from open ones. Everything by others is named under `/credits` (`src/app/credits/page.tsx`).

Everything that was fetched once is kept in `data/`, so a place one has been to is there without a network.

### What others can find out

The map services are only asked for whole tiles, never for a spot or an address. A paired browser learns which map tile the home is on, since anyone who flies up from it sees where it is; the exact spot stays on the server. Friends can see where each other's houses stand. A saved world holds the place of every home in it, so treat that file as private.

## On a server

```sh
docker compose -f .deploy/compose/compose.yml up -d --build      # at the top of the repository
docker logs exoverse               # the first link
```

[Everything else about it](../../docs/server.md): settings, a database of your own, several servers, backups.

## Your own AI

*You and your friends* in the settings makes a key for it. With that, Claude or anything else that speaks MCP can look around, make and brew, run errands, and work on your houses, within what your character could do.

## How it is built

| | |
|---|---|
| `src/rules` | Rules without a screen: walls, walking, driving, traffic, bridges, flight, planets, outposts, map tiles. Tested. |
| `src/engine` | How anything gets on the screen, into the speakers and out of the keys |
| `src/state` | What this browser knows: who is playing, the story so far, the line to the server |
| `src/scene` | What things look like, in three.js |
| `src/game`, `src/universes` | What happens, here and elsewhere |
| `src/ui`, `src/app` | Panels and pages, in React |
| `internal`, `cmd/exoverse` | [The server](../../docs/server.md): accounts, claims, layouts, blueprints, the map, and the line between players |
| `content/homes` | Homes, as data |

[How the engine fits together](../../docs/engine.md), [how the game progresses](../../docs/progression.md), [how homes are written](../../docs/homes.md), [how to add a capital](../../content/README.md), [the worlds out there and how to add one](../../docs/worlds.md), and [the look](../../docs/look.md).

**Notes from a phone:** film a room, say what is wrong with it, and `go run ./cmd/exoverse followups` lists it with stills for whoever corrects the house. Webhooks with a token can add such notes as well (`POST /api/webhooks`).
