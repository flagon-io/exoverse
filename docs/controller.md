# Controllers

Which button does what, and what a controller can't do, is on [the page for players](guide/controllers.md). This is how it is made.

**Not yet tried with a real controller.** It was built and played with one made up in the browser ([the list](#to-try-with-a-real-one) is what is left).

## How it is built

| Where | What |
| --- | --- |
| `web/play/src/rules/base/pad.ts` | Everything that needs no browser: dead zones and the curve of a stick, which button does what, swapping them, where the focus of a menu goes, buttons in place of keys in a hint. Tested. The same helper (`named`) does it for thumbs, in `thumb.ts`, and `ui/hud/Said.tsx` picks: every hint goes through there |
| `web/play/src/engine/input/pad.ts` | The one that is plugged in. Asks it once per picture, and only while there is one |
| `web/play/src/ui/hud/Said.tsx` | The pictures of the buttons, and `<Said>` and `<Cap>`, which show a key or a button |
| `web/play/src/ui/pages/PadPage.tsx` | Settings, Controller |

- **No second set of rules.** A button is told to the game as the usual key of `rules/base/binds.ts`, or as a button of the mouse. A new key needs a place in the tables of `rules/base/pad.ts`, and a test says so when it has none. Only walking, gas and looking around are asked for by degrees, with `stick()`.
- **Hints are written with keys:** `E: get in`. Show them with `<Said>`, and a controller gets the right button, for on foot, in a car and in the ship.
- **Menus need nothing.** The focus goes to whatever can be pressed in the direction of the stick. The top `role="dialog"` counts, or the whole page. Buttons with `role="tab"` are for the shoulder buttons.
- **Something to point at,** such as a map, gets `data-point`. Then the left stick moves a pointer over it, A presses, and the triggers are the wheel.
- **Its wishes** (speed, up and down, dead zone, shaking, swapped buttons) are kept in the browser, under `house:pad`.

## To try with a real one

For each: a wired Xbox one, a PlayStation one, a Switch Pro, one of the many others, a Steam Deck. In Chrome, Firefox and Safari.

- [ ] Plugged in before the page loads, and after. The note says so
- [ ] The signs in the hints are the ones printed on it
- [ ] Nothing drifts with the sticks let go, and a small push walks slowly
- [ ] Looking around: fast enough to turn, slow enough to aim. The same in the ship
- [ ] Sign-in, character, address, lot, house: everything but the typing
- [ ] First morning: up, dishes, talking, choosing an answer
- [ ] Every page of the pause menu, a shop, the map with its pointer, a slider in the settings
- [ ] Driving with half gas. Handbrake, horn, getting out
- [ ] The ship: up, all the way out, landing, getting out, calling it
- [ ] Portal gun on foot and at the wheel. Golf: hold, and let go
- [ ] The stops where one plays notes back, and the one with the lock
- [ ] It shakes, short, when a car hits something. Off is off
- [ ] Pulled out in the middle: the game pauses. Plugged in again: it goes on
- [ ] Batteries out, computer asleep and awake, two controllers at once
- [ ] Two buttons swapped in the settings, still swapped after loading the page again
