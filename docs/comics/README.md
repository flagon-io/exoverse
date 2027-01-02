# Comics

Nine issues tell one story, from the first portal to the day on which Tilda builds you a portal gun. What it is about stands in [the story](../story.md), and where anything here disagrees with that page, that page wins. What happens on each page is in [the nine, as one story](the-nine.md). What is said, and where on the page, is in `content/comics/<issue>/issue.json`, and how the pictures are made is in `web/play/tools/film`.

| No. | Issue | Folder | Who has it in the game |
|---|---|---|---|
| 1 | [Sit Down First](sit-down-first.md) | `sit-down-first` | Whoever has been to the end of the road, after quest `edge`. Until then the shelf shows a number and nothing else |
| 2 | [Hello, Next Door](hello-next-door.md) | `hello-next-door` | Everybody. It is on the site |
| 3 | [A Quick Way Home](the-nine.md#3-a-quick-way-home) | `a-quick-way-home` | Everybody. It is on the site |
| 4 | [Nine Lamps, Out](the-nine.md#4-nine-lamps-out) | `nine-lamps-out` | Sill Vane, on Vesper |
| 5 | [Scenery](the-nine.md#5-scenery) | `scenery` | Fourth Car, on Hum |
| 6 | [Half a Scarf](the-nine.md#6-half-a-scarf) | `half-a-scarf` | Everybody. It is on the site |
| 7 | [The Last Portal](the-nine.md#7-the-last-portal) | `after-you` | Orlind on Linger, and then Merrit on Hollin |
| 8 | [Anybody Home?](the-nine.md#8-anybody-home) | `anybody-home` | Tilda's notebook, after quest 29. Drawn, whole |
| 9 | [I Like the Walk](the-nine.md#9-i-like-the-walk) | `i-like-the-walk` | Whoever knocks on [the last evening](../progression.md#when-they-come-home). Nobody hears of it before that |

**Beside them,** in a series of their own, *More from out there*: [Still Lit](still-lit.md), [Table Four](table-four.md) and [Directions](directions.md). Nobody needs them to understand anything. Kept for later: [Teaspoon](teaspoon.md).

**Reading them all without playing:** `make dev-www`, then <http://localhost:4322/proofs>. Only the development server has that page: a built site answers 404 there and for the pictures.

## Why they were redone

On 2026-12-29 the user read them and said: *"I really don't get this story at all, the comics are making like no sense"*, and *"zoom out so you're not fixated on a particular bit and ensure we're telling a cohesive story."* Each issue had been told by somebody else, in riddles, and each explained too little. So now:

- **One voice tells all of them.** It says plainly what is going on: who that is, what they want, and why it matters. One may leave something out, but never what a reader needs for the next page.
- **Each cover opens with the story so far,** in two or three sentences.
- **Every page is the reason for the next one.** "And then" is not a reason.
- **One gets it at the first reading.** What a second reading finds is a present, and no page depends on it.

## Rules for all of them

Asked for by the user on 2026-12-28: *"immaculate, a little heart wrenching, … make sure it's truly good."*

- One turn a page. No line names a feeling.
- Jokes come before the thing that hurts, never next to it.
- Nobody is chosen, and nobody gives a speech.
- **Nobody comes to harm.** Nobody is hurt or killed, on the page or between two of them. No blood, no weapon in use, no body, and nothing that looks like one: a doll on its back among boot marks did, so now it is a boot. The Muster takes people and makes them march, and that is all it does; in the end they walk home. The user, 2026-12-29: *"Make sure we're not having any harm in any of the comics or story."*
- **What is broken makes sense.** One sees what it was, where it broke, and where the piece is. The clapper of a bell is inside it.
- **Crowds, and the tracks they leave, are irregular:** each of them walks for themselves, at their own pace, with their own shoes.
- **Nobody holds one straight arm up.** Whoever cheers uses both, and whoever waves bends the elbow.
- **People who are kind sound kind.** No order with an exclamation mark from somebody who is helping.
- **Worlds hang in the sky.** No land behind them. The bridge comes down on top of a world, at its inn, and never cuts into one or passes in front of one. `faults` in `tools/film/sound.ts` measures it. A house on a world is a real model, small, and stands on the curve.
- A Pell is small, round and cute (the user, 2026-12-29), and never shown whole: hands, a back, a shadow, a coat on a hook. Their skin is violet (`SKIN` in `quick.ts`), so that nobody takes them for people of the earth (the user, 2026-12-29: *"they should be distinct"*). Never feet without shoes. On the site's cast page they look over a bowl: *there is one picture, and the soup is in the way* (`web/play/tools/film/pells.ts`).
- None makes anybody feel bad about using a portal today.
- That the hum is the Pells is said in No. 9 and nowhere else: not on the site, not in a quest.
- **Hands are drawn after photos,** at least two, and not called done before they have been held next to them. The user: *"don't just call it done until you've compared it to a real photo."*
- **Lorrimer Fairway is charming every time.** He is never angry, never lies, and always waits to be asked. What he does is in the last column of his book.
- **It opens like a book:** a cover, then two pages side by side, and what is large goes across both. A phone shows one long page at a time.
- **One sees what a carrier carries.** Posy has the parcel under her arm. If she needs both hands it is tied on top of her bag, or it stands on her cap (the user, 2026-12-29: *"ensure that reads well that they have their shit"*).
- Every page is looked at on a large screen and on a phone, with its words on it.

## The spoon

One spoon goes through nearly all of them: plain, of tin, as long as a hand, with the dents of a dog's four teeth on the side of the thumb, so deep that one sees them from the side. In No. 3 somebody in Nethering lends it to Sessaly, *"bring it back"*, and she does, when there is nobody left to give it to. In No. 4 it measures oil. In No. 6 it gets a hook. In *Directions* it is lent to a machine, as a goodbye, and in *Table Four* Dolores lends it to a captain so that he has to come back. It has had three new handles and two new bowls by then, and whoever mended it put the dots back in. **Nobody has to notice.**

## One for later, loud

Only a plan (2026-12-28). Both outside readers wanted to read about the afternoon of the peace most of all. The second one also said about the six: "by the sixth I could feel it coming." They are all quiet, and all of them close softly. **They stay as they are. This one is not to be like them.**

**Working title "Nine Years After Lunch".** The Slow Room, where a day takes a minute. Two hundred people go in after lunch and argue for nine years. Outside the coffee gets cold.

- **Two people.** One has four million alive at home, because of a portal. The other has an empty box from the Nine Lanterns that was handed down, and has carried it into the room. Each is right, each knows it of the other, and neither can stand it.
- **It is lettered to be loud:** balloons over balloons, over the edges, torn. People interrupt each other in the middle of a word. No page is without words, and nobody is wise. Somebody throws a chair. Somebody's child is born in there, and learns to talk from shouting.
- **What it must not do:** no speech that turns everybody around, no handshake, no understanding. They don't make peace because they have forgiven each other. They are tired, and hoarse, and have run out of paper.
- **The end isn't graceful.** They come out, and the coffee is still warm. One of them holds out a hand. The other one looks at it and says something that one can't take back, and goes. The door slams, and that is the last picture. Whoever reads it should be angry at one of them, and not the same one as whoever reads it next.
- **What it leaves out:** [page nine](../lore.md#mysteries), who wrote it, and who cleared away the cups. Somebody clears away the cups.
