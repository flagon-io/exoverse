# www

The public website about Exoverse, `@exoverse/www` in Next.js. It says what the game is and links to it. It has no login, asks the game's server for nothing, and shares no code with [the client](../play/README.md) but [the reader of comics](../comic/README.md).

```sh
pnpm install
pnpm dev             # http://localhost:4322
pnpm typecheck && pnpm build
```

| | |
|---|---|
| `app/` | The pages: `/`, `/worlds`, `/guide` (doors, fuels, and hints for whoever is stuck), `/cast`, `/story`, `/make`, `/host`, `/lore`, `/donate`, `/credits` |
| `lib/` | What they say: `places.ts`, `doors.ts`, `cast.ts`, `story.ts`, `fuels.ts`, `stuck.ts` |
| `ui/spoil.tsx`, `lib/safe.ts` | **Nothing gives the game away until somebody asks.** Every text that would has a safe one, which is what the server sends and what search engines and link previews get. `Says` swaps a text and `Either` anything else, both by an id, and `Spoil` is the button. What is safe stands at the top of `lib/safe.ts`. What somebody opened stays in their browser |
| `test/` | `pnpm test` builds the site, reads every page as the server sends it, and fails on a word that belongs behind a button. With a Chrome it also presses them |
| `lib/issues.ts` | What of the comics in `content/comics` is shown here: every scene that says `public` |
| `lib/comics/ages.ts` | The pictures of the thirteen ages |
| `lib/episodes.json` | The chapters and episodes, written by `make content` out of the game's `rules/story/episodes.ts`. Never by hand. What the site says besides stands in `lib/story.ts` |
| `lib/lore.json` | What of the lore isn't a secret, written by `make lore` out of `content/lore`. Never by hand |
| `ui/` | What they are made of. `Film.tsx` plays a film only while it is seen, and shows its picture to whoever wants less movement; `Door.tsx` draws the portals; `Ages.tsx` is the timeline on `/lore`, moved by its buttons only |
| `public/film/` | Films and pictures of the game, all taken by [the film studio](../play/tools/film.ts) and never by hand: `film.site()` takes them again |
| `lib/site.ts` | Its settings |

**Nothing real is in here:** no picture, plan or place of anybody's home, and no screenshot of a real street. The houses are the starter homes.

## Settings

Read when somebody asks for the page, so one image does for every environment.

| | |
|---|---|
| `SITE_URL` | Where this site stands. Without it search engines are asked to stay away |
| `PLAY_URL` | Where the game is. Without it there is no button, and the page says that it isn't open yet |
| `OPEN` | `true` once strangers can make an account in the game. Without it no page leads to `/signup`, and instead of Play it says that the game isn't open yet, with a quiet "Sign in" for whoever has an account |
| `STRIPE_KEY`, `DONATE_MANAGE` | Donations ([what they are](../../docs/server.md#donations)). Without the first, `/donate` says that it opens soon |

## Putting it up

It is deployed by itself. At the top of the repository: `docker build -f .docker/www.Dockerfile -t exoverse-www .`, or `fly deploy` with `.deploy/fly/www/fly.toml`, in which the name and the region are yours to choose. Nothing has been deployed yet.
