/**
 * The controller that is plugged in, if there is one. It is asked once per picture, and only while there is one. What its buttons do is told to
 * the game as the usual keys and the buttons of the mouse, and to the menus as the focus and a click, so nothing else has to know about it.
 * Only what goes by degrees is asked for: walking, gas, looking around.
 */
import { useSyncExternalStore } from 'react'
import { afoot, again, BACK, type Box, does, DOWN, EAST, type Hold, type Kind, kindOf, LB, LEFT, LS, LT, type Mode, moved, NOTES, type Raw, RB, type Read, readPad, RIGHT, RT, SOUTH, START, towards, UP, type Way, WEST, wired, type Wires } from '@/rules/base/pad'
import { hud, note, playing, setHud, voyaging } from '@/state/game'
import { load, save } from '@/engine/base/storage'
import { wishes } from '@/engine/base/wishes'

export type PadWishes = { /** How fast it looks around; 1 is usual. */ look: number; upside: boolean; /** How much of a stick is nothing. */ dead: number; rumble: boolean; /** By what the controller calls itself. */ wires: Record<string, Wires> }
const USUAL: PadWishes = { look: 1, upside: false, dead: 0.15, rumble: true, wires: {} }
const KEY = 'house:pad'
/** kind: what is plugged in. on: it was the last thing used, so the hints speak of its buttons. */
type State = { kind: Kind | null; id: string; known: boolean; on: boolean; mode: Mode; wishes: PadWishes }
const NONE: State = { kind: null, id: '', known: true, on: false, mode: 'foot', wishes: USUAL }
let state: State = typeof window === 'undefined' ? NONE : { ...NONE, wishes: { ...USUAL, ...load<Partial<PadWishes>>(KEY, localStorage) } }
const listeners = new Set<() => void>()
function put(change: Partial<State>) {
  if ((Object.keys(change) as (keyof State)[]).every((k) => state[k] === change[k])) return
  state = { ...state, ...change }
  if ('on' in change) { if (state.on) document.documentElement.dataset.pad = ''; else delete document.documentElement.dataset.pad }
  setHud({ pad: state.on })
  listeners.forEach((l) => l())
}
export const usePad = () => useSyncExternalStore((l) => (listeners.add(l), () => void listeners.delete(l)), () => state, () => NONE)
export function wishPad(change: Partial<PadWishes>) {
  const next = { ...state.wishes, ...change }
  save(KEY, next, localStorage)
  put({ wishes: next })
}
/** Whether somebody plays with it right now. A mouse that is not caught is no reason to wait then. */
export const padded = () => state.on

// ---------- in the game ----------
const STILL = { right: 0, forward: 0, look: [0, 0] as [number, number] }
/** What one stands at may want a number: one of four, or any. */
export type Takes = 'notes' | 'code' | null
/** What a game that runs has asked for last. */
let ask: { mode: Mode; canvas: HTMLElement; takes: Takes; at: number } | null = null
let now: Read | null = null
let waits = true
/**
 * For a game, once per picture: how one walks or drives, and how far to look around, in radians before the wish for the mouse.
 * takes: whether what one stands at wants a number.
 */
export function stick(mode: Mode, canvas: HTMLElement, seconds: number, takes: Takes | undefined = null): typeof STILL {
  if (!state.kind) return STILL
  ask = { mode, canvas, takes: takes ?? null, at: performance.now() }
  if (!now || waits || !state.on) return STILL
  const { look, upside } = state.wishes
  const { mouse, upside: other } = wishes()
  const rate = (2.6 * seconds * look) / Math.max(0.1, mouse)
  const pedal = afoot(mode) ? 0 : now.buttons[RT] - now.buttons[LT]
  return { right: now.left[0], forward: Math.max(-1, Math.min(1, mode === 'car' ? pedal : pedal - now.left[1])), look: [now.right[0] * rate, now.right[1] * rate * (upside === other ? 1 : -1)] }
}

// ---------- telling the rest ----------
const NAMES: Record<string, string> = { Escape: 'Escape', Space: ' ', ShiftLeft: 'Shift' }
const strike = (type: 'keydown' | 'keyup', code: string, on: EventTarget = window) =>
  void on.dispatchEvent(new KeyboardEvent(type, { code, key: NAMES[code] ?? code.replace(/^Key|^Digit/, '').toLowerCase(), bubbles: true, cancelable: true }))
/** The finger that isn't there. A browser only lets something hold on to a finger that it knows, so this one is kept track of here. */
const FINGER = 9001
let caughtBy: Element | null = null
let patched = false
function patch() {
  if (patched) return
  patched = true
  const { setPointerCapture: set, releasePointerCapture: release, hasPointerCapture: has } = Element.prototype
  Element.prototype.setPointerCapture = function (id) { if (id === FINGER) caughtBy = this; else set.call(this, id) }
  Element.prototype.releasePointerCapture = function (id) { if (id === FINGER) caughtBy = null; else release.call(this, id) }
  Element.prototype.hasPointerCapture = function (id) { return id === FINGER ? caughtBy === this : has.call(this, id) }
}
/** Buttons of the mouse that are held by one of the controller, as a browser counts them. */
let mouse = 0
function touch(type: 'pointerdown' | 'pointerup' | 'pointermove', on: Element, x: number, y: number, button = 0, by: [number, number] = [0, 0]) {
  const bit = button === 2 ? 2 : 1
  if (type === 'pointerdown') mouse |= bit
  if (type === 'pointerup') mouse &= ~bit
  const what = { bubbles: true, cancelable: true, composed: true, clientX: x, clientY: y, button: type === 'pointermove' ? -1 : button, buttons: mouse, movementX: by[0], movementY: by[1], view: window }
  const to = caughtBy?.isConnected ? caughtBy : on
  to.dispatchEvent(new PointerEvent(type, { ...what, pointerId: FINGER, pointerType: 'mouse', isPrimary: true }))
  if (type === 'pointerup') caughtBy = null
}
const wheel = (on: Element, x: number, y: number, by: number) => void on.dispatchEvent(new WheelEvent('wheel', { deltaY: by, clientX: x, clientY: y, bubbles: true, cancelable: true }))

/** A short shake, where the controller can. strong: from 0 to 1. */
let shook = 0
export function rumble(strong: number, ms = 120) {
  if (!state.on || !state.wishes.rumble || performance.now() - shook < 150) return
  shook = performance.now()
  const g = pads().find((p) => p.id === state.id) as (Gamepad & { vibrationActuator?: { playEffect?: (type: string, how: object) => Promise<unknown> } }) | undefined
  const s = Math.max(0, Math.min(1, strong))
  try { void g?.vibrationActuator?.playEffect?.('dual-rumble', { duration: Math.min(400, ms), strongMagnitude: s, weakMagnitude: s * 0.6 })?.catch(() => {}) } catch { /* not every controller shakes */ }
}

// ---------- once per picture ----------
/** Over plain http some browsers have none of this, and a page may be told it can't. */
const pads = (): Gamepad[] => { try { return [...(navigator.getGamepads?.() ?? [])].filter((g): g is Gamepad => !!g?.connected) } catch { return [] } }
let before: boolean[] = []
/** What each button has set off, so that letting go ends the same thing, whatever has changed since. */
const doing = new Map<number, string>()
let rush = false
let runs = false
let frame = 0
/** The number that is offered to a lock. */
let digit = 0
let last = 0
let picking: { stick: boolean; then: (wire: string) => void; rest: number[] | null } | null = null
/** The next thing moved on the controller goes there and does nothing else. Returns how to stop waiting for it. */
export function pickWire(isStick: boolean, then: (wire: string) => void) {
  const mine = (picking = { stick: isStick, then, rest: null as number[] | null })
  return () => { if (picking === mine) picking = null }
}
export const wire = (part: string, to: string) => wishPad({ wires: { ...state.wishes.wires, [state.id]: wired(state.wishes.wires[state.id] ?? {}, part, to) } })
export const usualWires = () => { const { [state.id]: _, ...rest } = state.wishes.wires; wishPad({ wires: rest }) }

function begin(what: string, canvas: HTMLElement) {
  const box = canvas.getBoundingClientRect()
  const [x, y] = [box.x + box.width / 2, box.y + box.height / 2]
  if (what === 'Next' || what === 'Last') wheel(canvas, x, y, what === 'Next' ? 100 : -100)
  else if (what.startsWith('Mouse')) touch('pointerdown', canvas, x, y, +what[5])
  else strike('keydown', what)
}
function end(what: string, canvas?: HTMLElement) {
  if (what.startsWith('Mouse')) { if (canvas) touch('pointerup', canvas, 0, 0, +what[5]); else mouse = 0 }
  else if (what !== 'Next' && what !== 'Last') strike('keyup', what)
}
/** Lets go of all of it. */
function drop() {
  for (const [, what] of doing) end(what, ask?.canvas)
  doing.clear()
  if (runs) strike('keyup', 'ShiftLeft')
  if (rush) strike('keyup', 'KeyW')
  rush = runs = false
  if (dragging) touch('pointerup', dragging, at[0], at[1])
  dragging = null
}
function play(r: Read, down: boolean[], { mode, canvas, takes }: NonNullable<typeof ask>) {
  for (let b = 0; b < down.length; b++) {
    if (down[b] === !!before[b]) continue
    const was = doing.get(b)
    if (!down[b]) {
      // whoever starts to run goes on until the stick is let go, or it would take three hands
      if (was === 'ShiftLeft' && b === LS && mode === 'foot') runs = true
      else if (was) end(was, canvas)
      doing.delete(b)
      continue
    }
    if (takes === 'code' && NOTES.includes(b)) { if (!down[LB]) { if (b === RIGHT) { strike('keydown', `Digit${digit}`); strike('keyup', `Digit${digit}`) } else { digit = b === LEFT ? 0 : (digit + (b === UP ? 1 : 9)) % 10; note(`${digit}. To the right on the cross puts it in`, 'pad') } } continue }
    const note_ = takes ? NOTES.indexOf(b) : -1
    const what = note_ >= 0 ? `Digit${note_ + 1}` : does(mode, b, down[LB] && b !== LB)
    if (!what || (!afoot(mode) && (b === RT || b === LT))) continue
    doing.set(b, what)
    if (what === 'ShiftLeft' && runs) strike('keyup', what), (runs = false)
    begin(what, canvas)
  }
  if (runs && Math.hypot(...r.left) < 0.35) strike('keyup', 'ShiftLeft'), (runs = false)
  // all the way down is what W twice is
  const full = mode === 'ship' && r.buttons[RT] > (rush ? 0.75 : 0.97)
  if (full && !rush) strike('keydown', 'KeyW'), strike('keyup', 'KeyW'), strike('keydown', 'KeyW')
  if (!full && rush) strike('keyup', 'KeyW')
  rush = full
}

// ---------- menus ----------
const CAN = 'button, a[href], input, select, textarea, summary, [role=slider], [tabindex]:not([tabindex="-1"])'
/** What nobody means who has only just come to a page. */
const ASIDE = 'header, .credit, .thanks, .zoom, .zooms'
const seen = (e: Element) => { const b = e.getBoundingClientRect(); return b.width > 1 && b.height > 1 && (e as HTMLElement).checkVisibility?.({ visibilityProperty: true }) !== false }
/** What there is to go through: the page on top, a question, or all of what is there. Nothing while a game runs. */
function front(): HTMLElement | null {
  const open = [...document.querySelectorAll<HTMLElement>('[role=dialog]:not(.talk)')].filter(seen)
  if (open.length) return open[open.length - 1]
  // whoever writes doesn't walk
  if (hud().typing) { const form = document.querySelector<HTMLElement>('.chat form'); if (form) return form }
  if (ask && performance.now() - ask.at < 400 && !hud().over) return document.querySelector<HTMLElement>('.talk:has(.answers)')
  return document.body
}
const list = (root: HTMLElement) => [...root.querySelectorAll<HTMLElement>(CAN)].filter((e) => !(e as HTMLButtonElement).disabled && !e.closest('[inert], [aria-hidden=true]') && seen(e))
const boxOf = (e: Element) => { const { x, y, width: w, height: h } = e.getBoundingClientRect(); return { x, y, w, h } }
/** Where the focus was. A button that goes away, or can't be pressed for a moment, takes it along, and the next step starts from there. */
let stood: { on: HTMLElement; box: Box } | null = null
function focus(e: HTMLElement) {
  e.focus({ preventScroll: true })
  e.scrollIntoView({ block: 'nearest', inline: 'nearest' })
  stood = { on: e, box: boxOf(e) }
}
/** Sets what a field says the way a hand would, so that whoever listens hears of it. */
function fill(e: HTMLInputElement | HTMLSelectElement, value: string) {
  Object.getOwnPropertyDescriptor(Object.getPrototypeOf(e), 'value')?.set?.call(e, value)
  e.dispatchEvent(new Event('input', { bubbles: true }))
  e.dispatchEvent(new Event('change', { bubbles: true }))
}
function go(root: HTMLElement, way: Way) {
  const on = document.activeElement
  const all = list(root)
  const side = way === 'left' ? -1 : way === 'right' ? 1 : 0
  if (side && on instanceof HTMLInputElement && on.type === 'range') return fill(on, String(+on.value + side * Math.max(+on.step || 1, (+on.max - +on.min) / 20)))
  if (side && on instanceof HTMLSelectElement) { const o = on.options[on.selectedIndex + side]; return o && fill(on, o.value) }
  if (!(on instanceof HTMLElement) || !all.includes(on)) { const next = stood && all[towards(stood.on.isConnected && seen(stood.on) ? boxOf(stood.on) : stood.box, all.map(boxOf), way)]; if (next) return focus(next); const first = all.find((e) => !e.closest(ASIDE)) ?? all[0]; return first && focus(first) }
  const others = all.filter((e) => e !== on && !on.contains(e))
  const to = others[towards(boxOf(on), others.map(boxOf), way)]
  if (to) focus(to)
}
/** What scrolls around something, or in it. */
function roller(root: HTMLElement): Element | null {
  const rolls = (e: Element) => e.scrollHeight > e.clientHeight + 4 && /auto|scroll/.test(getComputedStyle(e).overflowY)
  for (let e: Element | null = document.activeElement; e && root.contains(e); e = e.parentElement) if (rolls(e)) return e
  return [root, ...root.querySelectorAll('*')].find((e) => rolls(e) && seen(e)) ?? (root === document.body ? document.scrollingElement : null)
}
const holds: Record<Way, Hold> = { up: { down: false, next: 0 }, down: { down: false, next: 0 }, left: { down: false, next: 0 }, right: { down: false, next: 0 } }
/** The spot on a map or a plan that the left stick moves about; pointing: whether it was the last thing used. */
let at: [number, number] = [0, 0]
let pointing = false
let dragging: Element | null = null
let dot: HTMLElement | null = null
/** Something that is pointed at, as a map is: the one in this page. */
const surface = (root: HTMLElement) => [...root.querySelectorAll<HTMLElement>('[data-point]')].find(seen) ?? null
function show(on: boolean) {
  if (!on) { dot?.remove(); return void (dot = null) }
  if (!dot) { dot = document.createElement('i'); dot.className = 'padpoint'; dot.ariaHidden = 'true' }
  // a page on top of everything has a layer of its own, so it goes into the last one
  if (!dot.isConnected) document.body.append(dot)
  dot.style.translate = `${at[0]}px ${at[1]}px`
}
const under = () => { const e = document.elementFromPoint(...at); return e && e !== dot ? e : document.body }
let was: HTMLElement | null = null
let glass: HTMLElement | null = null
function menu(root: HTMLElement, r: Read, fresh: (b: number) => boolean, down: boolean[], seconds: number) {
  const map = surface(root)
  if (root !== was || map !== glass) {
    was = root
    stood = null
    glass = map
    pointing = !!map
    if (map) { const b = map.getBoundingClientRect(); at = [Math.max(0, b.x) + Math.min(innerWidth, b.width) / 2, Math.max(0, b.y) + Math.min(innerHeight, b.height) / 2] }
    if (!root.contains(document.activeElement) || document.activeElement === root || document.activeElement === document.body) { const f = !map && list(root).find((e) => !e.closest(ASIDE)); if (f) focus(f) }
  }
  const [sx, sy] = r.left
  const press: Record<Way, boolean> = { up: down[UP] || (!map && sy < -0.4 && -sy > Math.abs(sx)), down: down[DOWN] || (!map && sy > 0.4 && sy > Math.abs(sx)), left: down[LEFT] || (!map && sx < -0.4 && -sx >= Math.abs(sy)), right: down[RIGHT] || (!map && sx > 0.4 && sx >= Math.abs(sy)) }
  for (const way of ['up', 'down', 'left', 'right'] as const) if (again(holds[way], press[way], seconds)) (pointing = false), go(root, way)
  if (map && (sx || sy)) {
    pointing = true
    const by: [number, number] = [sx * 700 * seconds, sy * 700 * seconds]
    at = [Math.max(2, Math.min(innerWidth - 2, at[0] + by[0])), Math.max(2, Math.min(innerHeight - 2, at[1] + by[1]))]
    touch('pointermove', under(), at[0], at[1], 0, by)
  }
  show(pointing && !!map)
  if (fresh(SOUTH)) {
    const on = document.activeElement
    if (pointing && map) touch('pointerdown', (dragging = under()), ...at)
    else if (on instanceof HTMLElement && root.contains(on) && on !== root) { if (!/^(SELECT|TEXTAREA)$/.test(on.tagName) && !(on instanceof HTMLInputElement && !/checkbox|radio|button|submit/.test(on.type))) on.click() }
    else go(root, 'down')
  }
  if (before[SOUTH] && !down[SOUTH] && dragging) {
    const on = dragging
    dragging = null
    touch('pointerup', under(), ...at)
    if (under() === on) on.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, clientX: at[0], clientY: at[1], view: window }))
  }
  // a page hears it on itself, and the game on the window
  if ((fresh(EAST) && !root.classList.contains('talk')) || fresh(START)) return strike('keydown', 'Escape', root === document.body ? window : hud().typing ? (root.querySelector('input') ?? root) : root)
  if (fresh(BACK) && hud().over === 'map') return strike('keydown', 'KeyM')
  if (fresh(WEST) && map) strike('keydown', 'KeyR'), strike('keyup', 'KeyR')
  if (fresh(LB) || fresh(RB)) {
    const tabs = [...root.querySelectorAll<HTMLElement>('[role=tab]')].filter(seen)
    const i = tabs.findIndex((t) => t.ariaSelected === 'true')
    const to = tabs[(i + (fresh(RB) ? 1 : -1) + tabs.length) % tabs.length]
    if (to) to.click(), focus(to)
  }
  const closer = r.buttons[RT] - r.buttons[LT]
  if (map && Math.abs(closer) > 0.05) { const [x, y] = pointing ? at : [boxOf(map).x + boxOf(map).w / 2, boxOf(map).y + boxOf(map).h / 2]; const e = document.elementFromPoint(x, y); wheel(e && map.contains(e) ? e : map, x, y, -closer * 900 * seconds) }
  if (r.right[1] || r.right[0]) roller(root)?.scrollBy(0, r.right[1] * 1100 * seconds)
}

function tick(time: number) {
  frame = requestAnimationFrame(tick)
  const seconds = Math.min(0.1, (time - last) / 1000)
  last = time
  const all = pads()
  // the one that was used last keeps it, and anybody who presses something takes it over
  const g: Gamepad | undefined = all.find((p) => p.id !== state.id && p.buttons.some((b) => b.pressed)) ?? all.find((p) => p.id === state.id) ?? all[0]
  if (!g || document.hidden || !document.hasFocus()) { now = null; before = before.map(() => true); return drop() }
  if (g.id !== state.id) put({ id: g.id, kind: kindOf(g.id), known: g.mapping === 'standard' })
  const raw = g as Raw
  if (picking) {
    // whoever clicked it with the controller still has that button down
    if (!picking.rest) { if (!raw.buttons.some((b) => b.pressed)) picking.rest = [...raw.axes]; return }
    const to = moved(raw, picking.rest, picking.stick)
    if (to) { const { then } = picking; picking = null; before = before.map(() => true); then(to) }
    return
  }
  const r = (now = readPad(raw, state.wishes.wires[g.id], state.wishes.dead))
  const down = r.buttons.map((v, i) => v > (before[i] ? 0.3 : 0.5))
  const fresh = (b: number) => down[b] && !before[b]
  if (!state.on && (down.some((d, i) => d && !before[i]) || Math.hypot(...r.left) > 0.5 || Math.hypot(...r.right) > 0.5)) put({ on: true })
  if (state.on) {
    const root = front()
    if (!root !== !waits || (ask && ask.mode !== state.mode)) {
      // what is still held belongs to what was there before
      if (!root !== !waits) drop()
      if (root === null) was = glass = null, show(false)
      waits = !!root
    }
    if (ask) put({ mode: ask.mode })
    if (root) menu(root, r, fresh, down, seconds)
    else if (ask) play(r, down, ask)
  }
  before = down
}
/** A hand on the keyboard or the mouse, and the hints name keys again. */
function hands(e: Event) {
  if (!e.isTrusted || !state.on) return
  if (e instanceof PointerEvent && e.type === 'pointermove' && Math.hypot(e.movementX, e.movementY) < 4) return
  drop()
  show(false)
  put({ on: false })
}
const inGame = () => !!(playing() || voyaging())
function start() {
  if (frame || !pads().length) return
  patch()
  before = Array.from({ length: 16 }, () => true)
  last = performance.now()
  frame = requestAnimationFrame(tick)
}
function came(e: GamepadEvent) {
  start()
  // a browser only tells of it once a button is pressed, so whoever is told has it in their hands
  note(e.gamepad.mapping === 'standard' ? 'Controller connected' : 'Controller connected. If a button is not where it should be: Settings, Controller', 'pad')
}
function went(e: GamepadEvent) {
  const mine = e.gamepad.id === state.id
  if (!mine) return
  const used = state.on
  drop()
  now = null
  if (!pads().length) { cancelAnimationFrame(frame); frame = 0; show(false) }
  put({ kind: null, id: '', on: false })
  if (!used) return
  note('The controller is gone', 'pad')
  if (inGame() && !hud().over) setHud({ over: 'menu' })
}
if (typeof window !== 'undefined') {
  addEventListener('gamepadconnected', came)
  addEventListener('gamepaddisconnected', went)
  for (const type of ['keydown', 'pointerdown', 'pointermove', 'wheel']) addEventListener(type, hands, { capture: true, passive: true })
  start()
}
