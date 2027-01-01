# Seasons

A few days of the year on which the world is dressed for something. Asked for by the user on 2026-12-29: *"the upcoming one is new years, but we would've had a christmas one too - So that the maps get cool items on them, or big objects get seasonal upgrades"*. Which ones, when, and what there is in them are our proposals.

| Season | When | Landmarks wear | Lamps | One finds | To keep |
| --- | --- | --- | --- | --- | --- |
| **New Year** | December 28 to January 3 | a party hat | a star | fireworks in a bottle, to light | after 3 the glasses with the year on them, after 10 a mirror ball for the head |
| **April 1** | April 1 | loose eyes | eyes | cushions, to sit down on | after 3 a pair of loose eyes, after 8 a mustache |
| **Midwinter** | December 10 to 27 | a knitted hat | a wreath | presents that Gus has dropped | after 3 antlers, after 10 a hat of snow |

## How it goes

- **It is the real date,** where somebody is: the server's clock, and the time zone of the place. Nobody can choose a season. The server counts a find only while it is that day somewhere on earth.
- **Things lie about** on streets and paths all over the earth, three to a square of the world, and each pays $40. Eight a day count. The compass shows the nearest, for whoever asks it to.
- **Landmarks** get a hat for free: it looks for the highest corner and how wide it is there (`headOf` in `scene/season/dress.ts`). A long needle or an arm held up needs a line of its own (`SLIPS`, `ARMS`).
- **Where people pray, or remember somebody, nothing is hung on anything.** Only what is in the list `GAME` wears something.
- **The sky goes off** at New Year at seven and at nine every evening, and for 40 minutes from ten to midnight on the 31st, by the clocks there. The bang takes its time, like a real one.
- **Homes** have lights along the roof while it lasts.
- **It is a quest like any other,** at the end of the list, for as long as it lasts: how far one is, until when, and a button that shows the nearest find on the compass (`Seasonal` in `ui/hud/Belt.tsx`). Nothing of it shows up by itself.
- **What one keeps, one keeps.**

## How to add one

1. An entry in `SEASONS` in `web/play/src/rules/season/calendar.ts`: name, a line, first and last day, what landmarks, lamps and finds are, and the gifts. It may go over the end of a year.
2. Its gifts in `BOUTIQUE` with the store `season` (`rules/things/boutiques.ts`), and what they look like in `scene/things/wares.ts`.
3. If it wears something new: a drawing in `hats` or `hung` (`scene/season/dress.ts`), and a find in `DRAW` (`scene/season/finds.ts`).
4. `make content`, then `make test`: the server reads the same list.
5. Look at it: on a server with `EXOVERSE_DEV=true` a driven browser can stage one with `season` in `localStorage['house:wishes']`. What one finds then counts for nothing.
