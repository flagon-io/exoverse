/**
 * Which key does what. Everything in the game knows a deed by its usual key; whoever wants another one swaps the two, and from then on
 * their key counts as the usual one. So no key ever does two things, and nothing is left without one.
 */
/** Usual key to the one that has taken its place. Only what was changed is in here. */
export type Binds = Record<string, string>
export type Act = { key: string; does: string }
export const ACTS: { name: string; acts: Act[] }[] = [
  { name: 'Getting around', acts: [
    { key: 'KeyW', does: 'Forward' }, { key: 'KeyS', does: 'Back, or brake' }, { key: 'KeyA', does: 'Left' }, { key: 'KeyD', does: 'Right' },
    { key: 'Space', does: 'Jump, or handbrake. In the air, up' }, { key: 'ShiftLeft', does: 'Run. In the air, with the jetpack as well, down' }, { key: 'KeyV', does: 'From outside, or through your own eyes' },
  ] },
  { name: 'Hands', acts: [
    { key: 'KeyE', does: 'Use, pick up, pet, talk, get into a car' }, { key: 'KeyQ', does: 'The other thing one can do with it' }, { key: 'KeyX', does: 'Get up, get out, put away' }, { key: 'KeyR', does: 'Turn what you place. In a car, the radio' }, { key: 'KeyZ', does: 'Something else to place. In the ship, another eye' },
    { key: 'KeyF', does: 'Flashlight, or headlights' }, { key: 'KeyT', does: 'Throw the ball. In the ship, far out, how fast time goes' }, { key: 'KeyH', does: 'Horn. On foot, whistle for the dog' }, { key: 'KeyJ', does: 'Jetpack, once you have one' }, { key: 'KeyK', does: 'Put up something in the lab, or on other ground' }, { key: 'KeyU', does: 'Call your ship, or send it back' },
  ] },
  { name: 'Pages', acts: [
    { key: 'KeyM', does: 'Map, from your street to the stars' }, { key: 'KeyL', does: 'Quest log' }, { key: 'KeyB', does: 'Bag' }, { key: 'KeyC', does: 'Your character. Off the earth, the scanner' }, { key: 'KeyN', does: 'Notebook' }, { key: 'KeyG', does: 'Garage' }, { key: 'KeyY', does: 'Jobs' }, { key: 'KeyI', does: 'On the earth, where you are on Google Maps, in a new tab' }, { key: 'KeyO', does: 'Friends. In the ship, a place as Webb saw it' }, { key: 'KeyP', does: 'Lots in colors' },
  ] },
]
const ALL = ACTS.flatMap((g) => g.acts)
/** Keys that stay what they are: the way out of everything, the row of numbers, and what the browser wants for itself. */
const TAKEN = /^(Escape|Digit\d|Meta|Context|F\d|Tab$|CapsLock|NumLock|ScrollLock|Pause|PrintScreen|Alt|Unidentified$|$)/
export const keyFor = (b: Binds, usual: string) => b[usual] ?? usual
export const whyNot = (code: string) => (TAKEN.test(code) ? 'That one is taken for good. Another key, please' : '')
/** Gives something another key. Whatever had that key gets the old one. */
export function bind(b: Binds, usual: string, code: string): Binds {
  if (whyNot(code)) return b
  const was = keyFor(b, usual)
  const other = ALL.find((a) => a.key !== usual && keyFor(b, a.key) === code)
  const next = { ...b, [usual]: code, ...(other ? { [other.key]: was } : {}) }
  return Object.fromEntries(Object.entries(next).filter(([k, v]) => k !== v))
}
/** Whatever else is done with a key now. */
export const alsoOn = (b: Binds, usual: string, code: string) => ALL.find((a) => a.key !== usual && keyFor(b, a.key) === code) ?? null
/** The usual key that somebody meant with theirs; null for one that has been given away and does nothing now. */
export function meant(b: Binds, code: string): string | null {
  const usual = Object.keys(b).find((k) => b[k] === code)
  return usual ?? (b[code] ? null : code)
}
const NAMES: Record<string, string> = { ShiftLeft: 'Shift', ShiftRight: 'Right shift', ControlLeft: 'Ctrl', ControlRight: 'Right ctrl', Space: 'Space', ArrowUp: '↑', ArrowDown: '↓', ArrowLeft: '←', ArrowRight: '→', Minus: '-', Equal: '=', BracketLeft: '[', BracketRight: ']', Semicolon: ';', Quote: "'", Comma: ',', Period: '.', Slash: '/', Backslash: '\\', Backquote: '`' }
/** What is printed on a key. */
export const capOf = (code: string) => NAMES[code] ?? code.replace(/^Key/, '').replace(/^Numpad/, 'Num ')
/** A letter in a hint that is a key, by what comes after it. A sentence may begin with A or I and mean nothing of the kind. */
export const LETTER = String.raw`(?:[A-Z](?=$|[,:]| (?:to|or|and|for|twice|again|on)\b)|[B-HJ-Z](?= (?:takes|turns|puts|opens|shows|makes|changes|gets|when|at home|in the basement)\b))`
const KEYS = new RegExp(String.raw`(?<![\p{L}\d’'$])${LETTER}`, 'gu')
/** A line that names keys, with the names of the keys that somebody uses instead. */
export const keyed = (b: Binds, text: string) => (Object.keys(b).length ? text.replace(KEYS, (c) => capOf(keyFor(b, `Key${c}`))) : text)
