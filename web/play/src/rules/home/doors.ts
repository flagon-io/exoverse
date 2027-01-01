/** Which doors of the house stand open. Moved by hand, so no hub knows about them: see devices.ts for the things that are smart. How the doors of other houses were left is remembered. */
import { DOORS, type House } from './house'

type Open = Readonly<Record<string, boolean>>
const asDrawn = (doors: House['DOORS']): Open => Object.fromEntries(doors.map((d) => [d.id, !d.shut]))
/**
 * One for the whole page, whatever loads this file again: when the code is changed while somebody plays, the house that stands there
 * already and the hand that opens its doors would otherwise each have doors of their own. At home everything starts shut.
 */
const state = ((globalThis as { houseDoors?: { open: Open; listeners: Set<() => void> } }).houseDoors ??= { open: Object.fromEntries(DOORS.map((d) => [d.id, false])), listeners: new Set() })
const LEFT = 'house:insides'
const left = (): Record<string, boolean> => {
  try {
    return JSON.parse(localStorage.getItem(LEFT) ?? '{}')
  } catch {
    return {}
  }
}

export const openDoors = () => state.open
/** Those that don't open, and when somebody last tried. */
const stuck = new Map<string, number>(DOORS.filter((d) => d.jammed).map((d) => [d.id, -Infinity]))
export const jammed = (id: string) => stuck.has(id)
/** How far a jammed door gives right now, from -1 to 1: it rattles in its frame for a moment. */
export function rattle(id: string, now = performance.now()) {
  const t = (now - (stuck.get(id) ?? -Infinity)) / 450
  return t < 1 ? Math.sin(t * 22) * (1 - t) : 0
}
/** What the doors of other houses are called. */
const names = new Map<string, string>()
export const doorCalled = (id: string) => names.get(id) ?? id.split('door.').at(-1)!
/** The doors of one more house. */
export const addDoors = (house: House) => void (house.DOORS.forEach((d) => { names.set(d.id, d.name); if (d.jammed) stuck.set(d.id, -Infinity) }), state.open = { ...asDrawn(house.DOORS), ...Object.fromEntries(Object.entries(left()).filter(([id]) => house.DOORS.some((d) => d.id === id && !d.jammed))), ...state.open })
export const isDoor = (id: string) => id in state.open
export function watchDoors(changed: () => void) {
  state.listeners.add(changed)
  return () => {
    state.listeners.delete(changed)
  }
}
export function swing(id: string) {
  if (stuck.has(id)) return void stuck.set(id, performance.now())
  state.open = { ...state.open, [id]: !state.open[id] }
  if (id.startsWith('in ')) {
    // the last few hundred will do
    const { [id]: _, ...rest } = left()
    try { localStorage.setItem(LEFT, JSON.stringify(Object.fromEntries([...Object.entries(rest), [id, state.open[id]]].slice(-400)))) } catch { /* then it is only for now */ }
  }
  state.listeners.forEach((l) => l())
}
