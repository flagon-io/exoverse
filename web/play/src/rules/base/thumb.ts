/** The buttons on a screen that is played with thumbs: which ones there are, and what a hint calls them. */
import { named } from './pad'

/** How much of the screen belongs to the thumb that walks, how many pixels from the middle of its stick it walks as fast as it can, and how many are none at all. */
export const [WALKS, FULL, STILL] = [0.5, 52, 6]
/** A thumb on a stick. x, y: the middle of the stick, which is where the thumb was put down. right, forward: from -1 to 1. twice: it had only just been lifted. */
export type Thumb = { id: number; x: number; y: number; right: number; forward: number; twice: boolean }
/** How far off straight a push may be, in radians: some 14 degrees. */
const CROOKED = 0.25
export const thumbOn = (id: number, x: number, y: number, since = Infinity): Thumb => ({ id, x, y, right: 0, forward: 0, twice: since < 350 })
/** What W twice is on a keyboard: tap the stick, and push it. */
export const rushes = (t: Thumb | null) => !!t?.twice && t.forward > 0.3
/**
 * The thumb went there. Past the rim the stick comes along behind it, so that another way is always as near as the first. Thumbs draw no
 * straight lines: what is nearly ahead is ahead, and from there on it goes over into the slanted ways without a jump.
 */
export function pushed(t: Thumb, x: number, y: number) {
  const far = Math.hypot(x - t.x, y - t.y)
  if (far > FULL) {
    t.x += (x - t.x) * (1 - FULL / far)
    t.y += (y - t.y) * (1 - FULL / far)
  }
  const fast = Math.max(0, Math.min(1, (far - STILL) / (FULL - STILL)))
  const way = Math.atan2(x - t.x, t.y - y)
  const straight = Math.round(way / (Math.PI / 2)) * (Math.PI / 2)
  const [off, most] = [way - straight, Math.PI / 4]
  const a = straight + (Math.sign(off) * Math.max(0, Math.abs(off) - CROOKED) * most) / (most - CROOKED)
  t.right = Math.sin(a) * fast
  t.forward = Math.cos(a) * fast
}

export type Way = 'foot' | 'air' | 'car' | 'space'
export type Knob = { code: string; name: string }
const k = (code: string, name: string): Knob => ({ code, name })
/** Those that are always there. */
export const STANDING: Record<Way, Knob[]> = {
  foot: [k('KeyV', 'View'), k('Ride', 'Drive'), k('KeyE', 'Use'), k('KeyT', 'Throw'), k('Space', 'Jump')],
  air: [k('KeyV', 'View'), k('KeyE', 'Use'), k('Space', 'Up'), k('ShiftLeft', 'Down')],
  car: [k('KeyV', 'View'), k('KeyH', 'Horn'), k('Ride', 'Get out'), k('KeyE', 'Garage'), k('Space', 'Brake')],
  space: [k('KeyV', 'View'), k('Ride', 'In, out'), k('KeyE', 'Use'), k('Space', 'Up'), k('ShiftLeft', 'Down')],
}
/** Those that come with a hint that asks for them, and go with it. */
const COMING: Record<string, string> = {
  KeyQ: 'Other', KeyX: 'Leave', KeyR: 'Turn', KeyF: 'Light', KeyJ: 'Jetpack', KeyK: 'Put up', KeyU: 'Call', KeyG: 'Garage', KeyC: 'Scan', KeyO: 'Dial', KeyZ: 'Next', KeyH: 'Whistle', KeyT: 'Throw',
  KeyA: 'Left', KeyD: 'Right', KeyW: 'Ahead', KeyS: 'Back', KeyP: 'Lots', ShiftLeft: 'Run',
}
const SPACE: Record<string, string> = { KeyH: 'Home' }
/** What the menu holds. */
const PAGES = ['Escape', 'KeyM', 'KeyL', 'KeyB', 'KeyN', 'KeyY']
/** What to press for a key; null where a thumb has nothing for it. */
export function knobFor(code: string, way: Way): Knob | null {
  if (PAGES.includes(code)) return k('Menu', 'Menu')
  if (code === 'KeyX' && way !== 'foot' && way !== 'air') code = 'Ride'
  const standing = STANDING[way].find((b) => b.code === code)
  if (standing) return standing
  const name = (way === 'space' && SPACE[code]) || COMING[code]
  return name ? k(code, name) : null
}
export const stands = (code: string, way: Way) => code === 'Menu' || STANDING[way].some((b) => b.code === code)
export type Piece = string | { knobs: Knob[] }
/** A line that names keys, for somebody with nothing but thumbs. */
export const forThumb = (text: string, way: Way): Piece[] =>
  named(text.replace(/\bW A S D\b/g, 'The left half of the screen').replace(/\bW to fly, W twice to rush\b/g, 'Push the stick to fly, tap it first to rush').replace(/\bW twice\b/g, 'tap the stick and push it'), (code): { knobs: Knob[] } | null => {
    if (code === '1234') return { knobs: [1, 2, 3, 4].map((n) => k(`Digit${n}`, String(n))) }
    const knob = knobFor(code, way)
    return knob && { knobs: [knob] }
  }).map((b) => (typeof b === 'string' ? b.replace(/\b([Hh])old the mouse button\b/g, '$1old a finger on it').replace(/\bClick\b(?= |$|[,:.])/g, 'Tap').replace(/\bclick\b(?= |$|[,:.])/g, 'tap').replace(/\bthe mouse\b/g, 'your other thumb') : b))
