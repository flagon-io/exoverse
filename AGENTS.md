# Exoverse

A game on the real earth, and past it. You wake up at home on an ordinary day, and end up somewhere else. Owned by Flagon, Inc., and open source under the MIT License. The site is `exoverse.io`.

Start with [ROADMAP.md](ROADMAP.md): what it is meant to be, what we are working towards, and what is known to be rough. [docs/features.md](docs/features.md) says what is built, and where in the code. Then [docs/](docs): [progression](docs/progression.md) is the plan for the story, and quests, parts, fluids and prices follow it; [homes](docs/homes.md) and [how people will bring them](docs/bring-your-home.md), [worlds](docs/worlds.md), [the look](docs/look.md), [the engine](docs/engine.md), [the server](docs/server.md).

## Layout

| Path | What |
| --- | --- |
| `cmd/exoverse/`, `internal/` | The server, in Go: a modular monolith. One binary runs all of it, or a part (`EXOVERSE_ROLES`) |
| `web/play/` | The game in the browser: Next.js built into plain files, with three.js. The server hands it out |
| `web/www/` | The public site: Next.js, deployed by itself. Nothing of the game goes in there |
| `web/sudo/` | [The console](docs/sudo.md) for whoever runs the online world: Next.js, handed out by `internal/sudo` on a port of its own |
| `web/comic/` | One format and one reader of comics, for the site and for the game. It knows nothing of either |
| `desktop/` | [The desktop app](docs/desktop.md), in Rust: a window for the client that a server hands out |
| `content/` | What needs no code: homes and capitals ([how to add one](content/README.md)) |
| `docs/` | How it is made, and where it is going |
| `.docker/`, `.deploy/` | The images, and where they run |
| `.private/`, `data/` | Never in Git: homes that aren't ours to show, and what a server remembers |

One Go module at the root, one pnpm workspace over `web/*`. `make help` lists every task; CI runs the same ones.

## Rules

- **This repository is public. No real home goes into it,** nor its address, coordinates, street, photos or measurements: not in code, tests, docs or commits. Real homes live in `.private/seeds/` and in the database. Tests use a spot at sea. A screenshot of the game can show where somebody lives, so it stays out as well.
- **Outside services only ever get whole map tiles,** never the spot of a home, and nothing about a player. No secrets in Git, logs or answers.
- **Homes are data.** The code holds no measurement of any of them. A home is one file in [an open format](docs/homes.md), checked by `web/play/src/rules/home/blueprint.schema.ts`.
- **The server decides.** It counts what one owns; the browser draws, and says what one would like to do. The rules of the story exist twice, in `web/play/src/rules` and `internal/story`: after changing them `make content`, then `make test`, which compares the two.
- `web/play/src/rules` runs without a screen, is tested there, and knows nothing about `src/scene`.
- **The engine** has layers, and none may use what is above it: `rules`, `engine`, `state`, `scene`, then `game` and `universes`, then `ui` and `app`. It has to run well on a laptop: measure as [docs/engine.md](docs/engine.md) says.
- **The look:** flat clean colors, even ink, crisp shadows in a deeper shade of the same color, a touch of comic book. No textures from pictures, no soft shadows, nothing that shimmers or pops. Own designs only: no real brands, and nobody else's characters or props.
- **Words** are dry, short and in plain English.
- Friends may play over plain http, where a browser leaves out part of its API: `fresh()` instead of `crypto.randomUUID()`, and no clipboard or `crypto.subtle` without a way around it.
- **Go** uses the newest the language has: `encoding/json/v2`, `uuid`, `slices`, `maps`, `cmp`. An id comes from `secret.ID()`, everything that is kept goes into Postgres. Well-known libraries are welcome. From the first release on, migrations that have been used are never edited: add another.
- **Nothing is kept for what never was released.** Until then formats, names and tables change in place, and no code reads an older one.
- Whatever is decided goes into `ROADMAP.md` or `docs/progression.md` in the same piece of work, so that no session has to remember it. The roadmap only holds what is open: what gets done leaves it, and is described in `docs/features.md`.
- Before finishing: `make lint test build`. **Look at every change in the browser, moving, before calling it done.** Stop every server you started.
- Read the guide in `node_modules/next/dist/docs/` before writing code for Next.js: this version differs from what you remember.
