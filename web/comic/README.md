# comic

One format and one reader of comics, `@exoverse/comic`, for [the site](../www/README.md) and for [the game](../play/README.md). It knows nothing of either: whoever uses it hands over the pages, says where the pictures are, and what stands on the last one.

```tsx
import { Comic, Script, type Leaf } from '@exoverse/comic'
import '@exoverse/comic/comic.css'

<Comic name="Half a Scarf" leaves={PROLOGUE} end={<p>To be continued</p>} link />
<Script leaves={PROLOGUE} />
```

| | |
|---|---|
| `src/format.ts` | What an issue is made of: pages, corners, words, and what can be seen, for whoever can't |
| `src/check.ts` | What is wrong with an issue, in words. A test runs it over every issue there is |
| `src/Comic.tsx` | The reader: arrows, arrow keys, a swipe, a click, a controller. Nothing turns by itself. `link`: the address says which page is open. `pad={false}`: the host's menus have the controller |
| `src/Page.tsx`, `letters.ts` | One page as it is drawn, with both of its layouts, and the cut letters of sounds and titles. `Front` is an issue on a shelf: its cover, or its number |
| `src/Script.tsx` | The same story as text |
| `src/Film.tsx`, `noise.ts` | A picture that moves while it is seen, and what a place sounds like once somebody asks |
| `comic.css` | How it looks. Colors and letters are the host's: `--comic-ink`, `--comic-key`, `--comic-on`, `--comic-dim`, `--comic-line`, `--comic-hand`, `--comic-loud`, and `--comic-room` for what the page has to leave free of the screen's height |

A leaf is what one sees at once. On a wide screen that is two facing pages, `wide`, 144 by 90, with the fold at 72; a cover is a single one of 100 by 125. On a phone the same panels stand below each other, `tall`, 100 wide and as high as they need. Corners of panels are in those measures, and so words have a place in each: `at` and `tall`, in hundredths of the panel.

Instead of pages that somebody doesn't have, a host hands over `{ gap: 3, say: 'Go to Vesper.' }`: one blank sheet that counts as three pages. A panel without `pic` is a frame around bare paper.

Words have a `voice` if somebody doesn't sound like everybody else: `square` is flat and out of a machine, `left` and `right` are the two halves of one mouth, and `card` is told on a postcard with a stamp.

Until a picture is there, its panel stands in the picture's own color, its `tint`. The film studio writes it, and `node tools/tints.ts` in `web/play` does for all of them.

Pictures are `<pics><name>.avif`, films `.webm` and `.mp4`, all from [the film studio](../play/tools/film.ts). `pics` is `/film/` unless somebody says otherwise.
