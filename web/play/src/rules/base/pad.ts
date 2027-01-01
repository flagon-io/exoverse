/**
 * A controller, as far as it can be worked out without one: what its buttons mean, how a stick is read, where the focus of a menu goes,
 * and what a hint looks like to somebody who has no keys. Every button ends up as a usual key of binds.ts, or as a button of the mouse,
 * so there is only one set of rules. What talks to the browser is in engine/input/pad.ts.
 */
import { LETTER } from './binds'

/** The buttons by where they are, in the order of the standard mapping of browsers. */
export const [SOUTH, EAST, WEST, NORTH, LB, RB, LT, RT, BACK, START, LS, RS, UP, DOWN, LEFT, RIGHT] = Array.from({ length: 16 }, (_, i) => i)
export const BUTTONS = 16

// ---------- sticks ----------
/** A stick with its rest taken out, in a circle, and with a curve: a little of it is less than a little. */
export function eased(x: number, y: number, dead = 0.15, power = 1.6): [number, number] {
  if (!Number.isFinite(x) || !Number.isFinite(y)) return [0, 0]
  const l = Math.hypot(x, y)
  if (l <= dead) return [0, 0]
  const out = Math.min(1, (l - dead) / (0.95 - dead)) ** power
  return [(x / l) * out, (y / l) * out]
}
/** The same for a trigger, which has only one way to go. */
export const pulled = (v: number, dead = 0.06) => (Number.isFinite(v) && v > dead ? Math.min(1, (v - dead) / (0.97 - dead)) : 0)

// ---------- what somebody has plugged in ----------
export type Raw = { id: string; mapping: string; axes: readonly number[]; buttons: readonly { pressed: boolean; value: number }[] }
/** Which signs are printed on the buttons. Most of what is neither of the first three has the letters of the first. */
export type Kind = 'letters' | 'shapes' | 'swapped'
export function kindOf(id: string): Kind {
  if (/054c|playstation|dualshock|dualsense|wireless controller/i.test(id)) return 'shapes'
  return /057e|nintendo|switch|joy-?con|pro controller/i.test(id) ? 'swapped' : 'letters'
}
/** What another part of the controller does the work of a button or a stick, by what is usual. b3 is a button; a5+ and a5- are half an axis, a5~ all of one that rests at its end; a3 and a3! are a stick, the second one the other way around. */
export type Wires = Record<string, string>
export const STICKS = ['lx', 'ly', 'rx', 'ry'] as const
export type Stick = (typeof STICKS)[number]
const usual = (part: string) => (STICKS.includes(part as Stick) ? `a${STICKS.indexOf(part as Stick)}` : part)
export const wireOf = (w: Wires, part: string) => w[part] ?? usual(part)
/** How far something is pressed, from 0 to 1, or from -1 to 1 for a stick. */
export function readWire(p: Raw, wire: string): number {
  const n = parseInt(wire.slice(1), 10)
  if (wire[0] === 'b') { const b = p.buttons[n]; return b ? Math.max(b.value, +b.pressed) : 0 }
  const v = p.axes[n]
  if (!Number.isFinite(v)) return 0
  const how = wire.slice(String(n).length + 1)
  return how === '~' ? Math.max(0, Math.min(1, (v + 1) / 2)) : how === '+' ? Math.max(0, v) : how === '-' ? Math.max(0, -v) : how === '!' ? -v : v
}
/** Old controllers tell their cross as one axis, in eight steps around from the top, and something past 1 for nothing. */
export function crossed(v: number | undefined): [up: boolean, right: boolean, down: boolean, left: boolean] {
  const n = v === undefined || !(v >= -1.01 && v <= 1.01) ? -1 : Math.round(((v + 1) * 7) / 2)
  return [[7, 0, 1].includes(n), [1, 2, 3].includes(n), [3, 4, 5].includes(n), [5, 6, 7].includes(n)]
}
export type Read = { left: [number, number]; right: [number, number]; /** From 0 to 1 each. */ buttons: number[] }
/** All of a controller, in the order that everybody else knows. */
export function readPad(p: Raw, w: Wires = {}, dead = 0.15): Read {
  const buttons = Array.from({ length: BUTTONS }, (_, i) => { const v = readWire(p, wireOf(w, `b${i}`)); return i === LT || i === RT || w[`b${i}`]?.[0] === 'a' ? pulled(v) : v })
  // the cross of whatever the browser doesn't know, unless somebody has said where theirs is
  if (p.mapping !== 'standard' && p.axes.length > 9) crossed(p.axes[9]).forEach((on, i) => { const b = [UP, RIGHT, DOWN, LEFT][i]; if (on && !w[`b${b}`]) buttons[b] = 1 })
  const [lx, ly, rx, ry] = STICKS.map((s) => readWire(p, wireOf(w, s)))
  return { left: eased(lx, ly, dead), right: eased(rx, ry, dead), buttons }
}
/** Gives a button or a stick another part of the controller. Whatever had that part gets the old one, so nothing is lost. */
export function wired(w: Wires, part: string, to: string): Wires {
  const was = wireOf(w, part)
  const all = [...Array.from({ length: BUTTONS }, (_, i) => `b${i}`), ...STICKS]
  const other = all.find((o) => o !== part && wireOf(w, o) === to)
  const next: Wires = { ...w, [part]: to, ...(other ? { [other]: was } : {}) }
  return Object.fromEntries(Object.entries(next).filter(([k, v]) => v !== usual(k)))
}
/** What has moved since somebody was asked to press something. rest: how it was then. */
export function moved(p: Raw, rest: readonly number[], stick: boolean): string | null {
  if (!stick) { const b = p.buttons.findIndex((o) => o.pressed || o.value > 0.6); if (b >= 0) return `b${b}` }
  for (const [i, v] of p.axes.entries()) {
    const from = rest[i] ?? 0
    // a cross on one axis rests outside of everything
    if (Math.abs(from) > 1.01 || Math.abs(v - from) < 0.6) continue
    if (stick) return v > from ? `a${i}` : `a${i}!`
    return from < -0.6 ? `a${i}~` : v > from ? `a${i}+` : `a${i}-`
  }
  return null
}

// ---------- time ----------
export type Hold = { down: boolean; next: number }
export const FIRST = 0.42
export const THEN = 0.11
/** Whether something held goes off now: once at first, and again and again after a while. */
export function again(h: Hold, down: boolean, seconds: number): boolean {
  if (!down) return (h.down = false), false
  if (!h.down) return (h.down = true), (h.next = FIRST), true
  if ((h.next -= seconds) > 0) return false
  h.next = THEN
  return true
}

// ---------- what a button does ----------
/** air: on foot, and off the ground with a jetpack. */
export type Mode = 'foot' | 'air' | 'car' | 'ship'
export const afoot = (mode: Mode) => mode === 'foot' || mode === 'air'
/** Mouse0 and Mouse2 are its buttons, Next and Last its wheel. */
type Table = Partial<Record<number, string>>
const EVER: Table = { [BACK]: 'KeyM', [START]: 'Escape', [RS]: 'KeyV', [WEST]: 'KeyE', [NORTH]: 'KeyX', [SOUTH]: 'Space', [UP]: 'KeyF', [LEFT]: 'KeyR' }
const FOOT: Table = { ...EVER, [EAST]: 'KeyQ', [RB]: 'Next', [RT]: 'Mouse0', [LT]: 'Mouse2', [LS]: 'ShiftLeft', [DOWN]: 'KeyJ', [RIGHT]: 'KeyK' }
const PLAIN: Record<Mode, Table> = {
  foot: FOOT,
  air: { ...FOOT, [EAST]: 'ShiftLeft' },
  car: { ...EVER, [EAST]: 'KeyH' },
  ship: { ...EVER, [EAST]: 'ShiftLeft', [RB]: 'Mouse0', [DOWN]: 'KeyH', [LEFT]: 'KeyZ', [RIGHT]: 'KeyO' },
}
/** With the left shoulder held: the pages, and what one does now and then. */
const SECOND: Table = { [SOUTH]: 'KeyU', [EAST]: 'KeyT', [WEST]: 'KeyH', [NORTH]: 'KeyG', [BACK]: 'KeyY', [LS]: 'KeyZ', [UP]: 'KeyL', [RIGHT]: 'KeyB', [DOWN]: 'KeyN', [LEFT]: 'KeyC', [RB]: 'Last', [RS]: 'KeyP', [RT]: 'Enter' }
export const does = (mode: Mode, button: number, second: boolean): string | null => (second ? (mode === 'ship' && button === RB ? 'Mouse2' : SECOND[button]) : PLAIN[mode][button]) ?? null
/** Whoever stands at something that takes a number has the cross for it, and what is on it otherwise waits. */
export const NOTES = [LEFT, UP, RIGHT, DOWN]
/** What to press for a key; more than one is one after the other, held. */
export function buttonsFor(code: string, mode: Mode): number[] | null {
  if (code === 'KeyW' && !afoot(mode)) return [RT]
  if (code === 'KeyS' && !afoot(mode)) return [LT]
  for (let b = 0; b < BUTTONS; b++) if (does(mode, b, false) === code) return [b]
  for (let b = 0; b < BUTTONS; b++) if (does(mode, b, true) === code) return [LB, b]
  return null
}
/** What the buttons are for, for the page of settings. */
export const DEEDS: [button: number, does: string][] = [
  [SOUTH, 'Jump, up, handbrake. In a menu: yes'], [EAST, 'The other thing. Down in the ship or with the jetpack, horn in a car. In a menu: back'], [WEST, 'Use, pick up, talk, get in'], [NORTH, 'Get up, get out, put away'],
  [LB, 'Hold it for the second row'], [RB, 'Next thing on the belt. Portal gun of the ship'], [LT, 'Aim, other side of a tool, brake'], [RT, 'Use what is in your hand, gas'],
  [BACK, 'Map'], [START, 'Pause'], [LS, 'Run'], [RS, 'From outside, or through your own eyes'], [UP, 'Flashlight, headlights'], [DOWN, 'Jetpack'], [LEFT, 'Turn what you place, radio'], [RIGHT, 'Put something up'],
]
/** The same with the shoulder held. */
export const SECONDS: [button: number, does: string][] = [[SOUTH, 'Call your ship'], [EAST, 'Throw the ball'], [WEST, 'Whistle'], [NORTH, 'Garage'], [RB, 'Last thing on the belt'], [UP, 'Quest log'], [RIGHT, 'Bag'], [DOWN, 'Notebook'], [LEFT, 'Your character, scanner'], [BACK, 'Jobs'], [LS, 'Something else to place'], [RS, 'Color the lots'], [RT, 'Chat, on foot']]

// ---------- words ----------
const KEYS = new RegExp(String.raw`(?<![\p{L}\d’'$])(?:(${LETTER}|[B-HJ-Z](?=\.))|([Tt]he space bar|Space|Shift|Esc|Escape)\b|([Rr]ight click|[Hh]old the mouse button|[Cc]lick)(?= |$|[,:.])|(1 to 4)\b)`, 'gu')
export type Bit = string | { buttons: number[] }
/** A line in pieces: what stands for a key becomes whatever `put` makes of it, and stays as it is for null. A code is a key's, Mouse0, Mouse2 or 1234. */
export function named<B extends object>(text: string, put: (code: string) => B | null): (string | B)[] {
  const out: (string | B)[] = []
  let at = 0
  for (const m of text.matchAll(KEYS)) {
    const [all, letter, word, mouse] = m
    // a sentence may end in a letter, and begin with "A"
    const bit = put(letter ? `Key${letter}` : word ? (/bar$/.test(word) ? 'Space' : word === 'Shift' ? 'ShiftLeft' : word.startsWith('Esc') ? 'Escape' : word) : mouse ? (/^r/i.test(mouse) ? 'Mouse2' : 'Mouse0') : '1234')
    if (!bit) continue
    if (m.index > at) out.push(text.slice(at, m.index))
    if (/^hold/i.test(mouse ?? '')) out.push(mouse.slice(0, 5))
    out.push(bit)
    at = m.index + all.length
  }
  if (at < text.length) out.push(text.slice(at))
  return out
}
/** A line that names keys, for somebody who has none: the names of buttons in between of the words. */
export const forPad = (text: string, mode: Mode): Bit[] =>
  named(text.replace(/\bW A S D\b/g, 'The left stick'), (code) => { const buttons = code === '1234' ? NOTES : buttonsFor(code, mode); return buttons && { buttons } })
    .map((b) => (typeof b === 'string' ? b.replace(/\bthe mouse\b/g, 'the right stick').replace(/\bthe wheel turns\b/g, 'the shoulder buttons turn') : b))
export const LETTERS: Record<Kind, string[]> = {
  letters: ['A', 'B', 'X', 'Y', 'LB', 'RB', 'LT', 'RT'], swapped: ['B', 'A', 'Y', 'X', 'L', 'R', 'ZL', 'ZR'], shapes: ['cross', 'circle', 'square', 'triangle', 'L1', 'R1', 'L2', 'R2'],
}
/** A button in words, for whoever doesn't see the picture of it. */
export function nameOf(button: number, kind: Kind): string {
  if (button < 8) return LETTERS[kind][button]
  if (button === BACK) return kind === 'swapped' ? 'minus' : kind === 'shapes' ? 'the small button on the left' : 'the left middle button'
  if (button === START) return kind === 'swapped' ? 'plus' : kind === 'shapes' ? 'the small button on the right' : 'the right middle button'
  return ['left stick, pressed', 'right stick, pressed', 'up', 'down', 'left', 'right'][button - LS]
}

// ---------- menus ----------
export type Box = { x: number; y: number; w: number; h: number }
export type Way = 'up' | 'down' | 'left' | 'right'
/** Where the focus goes from here: the closest one that way, with what is right ahead before what is off to a side. -1 for nothing there. */
export function towards(from: Box, all: readonly Box[], way: Way): number {
  const upright = way === 'up' || way === 'down'
  const sign = way === 'down' || way === 'right' ? 1 : -1
  let [best, least] = [-1, Infinity]
  for (const [i, b] of all.entries()) {
    const [a0, a1, b0, b1] = upright ? [from.y, from.y + from.h, b.y, b.y + b.h] : [from.x, from.x + from.w, b.x, b.x + b.w]
    const [c0, c1, d0, d1] = upright ? [from.x, from.x + from.w, b.x, b.x + b.w] : [from.y, from.y + from.h, b.y, b.y + b.h]
    // its middle has to lie that way, and most of it past the edge of this one
    if (((b0 + b1) / 2 - (a0 + a1) / 2) * sign < 1) continue
    const gap = sign > 0 ? b0 - a1 : a0 - b1
    if (gap < -Math.min(a1 - a0, b1 - b0) * 0.6) continue
    const aside = Math.max(0, d0 - c1, c0 - d1)
    const off = Math.abs((d0 + d1) / 2 - (c0 + c1) / 2)
    const far = Math.max(0, gap) + aside * 3 + Math.min(off, 400) * 0.12
    if (far < least) [best, least] = [i, far]
  }
  return best
}
