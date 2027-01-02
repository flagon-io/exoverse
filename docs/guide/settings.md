# Settings and commands

For whoever [runs a server](hosting.md). None of it is needed to start one.

## Settings

Each is an environment variable. It is read once, when the server starts, and a wrong one is refused with a sentence that says why. With Docker Compose, those in [the first list](hosting.md#settings) go into `.env.server`. For any other, add a line under `environment` in `.deploy/compose/compose.yml`.

### Your server

| | |
| --- | --- |
| `EXOVERSE_NAME` | What it calls itself in the list of others: `Exoverse`, 40 letters at most |
| `PUBLIC_URL` | The address that players use. Links, QR codes and connected apps go by it. Without it the server believes the address it was asked at |
| `MCP_URL` | A second address for [connected apps](connect-an-ai.md) alone, like `https://mcp.example.com`. Without it they use `PUBLIC_URL` with `/mcp` at its end |
| `EXOVERSE_MAX_PLAYERS` | How many can play at once. `0` is as many as come. The host and admins always get in. One too many walks around alone, and is let in once somebody leaves |
| `EXOVERSE_CROWD` | How many see each other in one place, `60` if you don't say. What is more goes into another copy of the same place, and parties stay together. `0` has everybody see everybody, which is too much for most computers from about 200 in one spot |
| `HOMES_IN` | Where homes may stand: `us`, or `anywhere`. Homes that stand already stay, and everybody may travel everywhere |
| `SITE_URL` | Where the logo at the door leads: `https://exoverse.io`. `none` if nowhere |

### Who gets in

| | |
| --- | --- |
| `OPEN` | `true` lets anybody make an account. Without it they need an invitation |
| `ADMIN_EMAIL` | Who runs the server. Whoever makes an account with this address becomes the host once they open the letter. Without it nobody is, until you make the account [at the terminal](hosting.md) |
| `CLIENT_IP_HEADER` | The header in which your proxy says who asks, like `X-Real-IP`. Only one that the proxy always writes itself |
| `SMTP_URL`, `MAIL_FROM` | `smtp://name:password@host:587`, and who letters are from. Without a mail server they are printed in the log |

### Where things are kept

| | |
| --- | --- |
| `EXOVERSE_ADDR` | What it listens on: `:3000` |
| `DATA_DIR` | The map, photos, and the database if the server has its own |
| `DATABASE_URL` | A Postgres of yours. Without it, the server runs one in `DATA_DIR` |
| `EXOVERSE_DATABASE_MAX_CONNS` | `20` |
| `EXOVERSE_LOG_FORMAT`, `EXOVERSE_LOG_LEVEL` | `text` or `json`, and `info` |
| `EXOVERSE_SHUTDOWN_TIMEOUT` | How long it lets players finish when it stops: `15s` |
| `OTEL_EXPORTER_OTLP_ENDPOINT` | Where to send traces and numbers, like `http://localhost:4318`. Without it none are sent |

### Where the map comes from

The public ones are free services, meant for modest use. For more than a few friends, name others or your own.

| | What it gives |
| --- | --- |
| `OVERTURE_URL` | Streets and houses, as PMTiles by theme, with `{release}` and `{theme}` in the address. `none` turns it off |
| `OVERPASS_URL`, `VECTOR_URL` | The same when that fails. `OVERPASS_URL` can be several, with commas in between |
| `TERRAIN_URL`, `LIDAR_URL` | Hills |
| `FLIGHTS_URL` | The list of the laser surveys that houses in the United States get their real height and shape from. `none` turns it off, and saves some 14 MB of traffic for each new block |
| `AERIAL_URL` | The pictures from the air that roofs in the United States get their color from, as tiles with `{z}`, `{x}` and `{y}` in the address. `none` turns it off, and saves some 400 KB of traffic for each new square of about a mile |
| `CANOPY_URL` | Trees |
| `PARCELS_URL` | Lot lines |
| `SEARCH_URL` | Addresses |
| `WEATHER_URL` | Weather |
| `ORBITS_URL`, `PICTURES_URL` | Satellites, and pictures of space |

There are more for a server that is split over several programs. They are [on GitHub](../server.md#settings).

## Commands

Typed into the chat of the game. `/help` lists those that you may use. The host is always an admin, and nobody can take that away.

| For admins | What |
| --- | --- |
| `/op name`, `/deop name` | Makes somebody an admin, or takes it back |
| `/kick name` | Signs somebody out everywhere. They can sign in again |
| `/ban name 2h why`, `/unban name` | `30m`, `2h`, `7d` or `forever`. Signing in then says until when |
| `/reports` | What players have reported |
| `/log` | What admins have done. No command can change or empty it |
| `/god` | God mode, for yourself |

An admin's name is on gold, in the chat and over their head. Nothing else in the chat is. Names that sound like one, such as `admin` or `moderator`, can only be had by an admin, and nobody can take a name that looks the same as that of an admin.

Admins can walk into every home without a key. Drafts in the Editor stay private.

## In the terminal

| | |
| --- | --- |
| `docker exec exoverse exoverse account <name> --email <address> --host` | Makes the account of whoever runs the server, and prints a password for the first time. Without `--host` it is a player, with `--admin` an admin. For a name that is there already it is a new password |
| `docker exec exoverse exoverse pair` | A link in for the host, for a day |
| `docker exec exoverse exoverse pair friend` | An invitation. It works once, for 15 minutes |
| `docker exec exoverse exoverse world save <file>` | [The whole world in one file](hosting.md#backups) |
| `docker exec exoverse exoverse world load <file>` | And back |
