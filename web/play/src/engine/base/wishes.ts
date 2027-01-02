/** How whoever plays here likes things. Kept in this browser, and the same in all of its tabs. */
import { useSyncExternalStore } from 'react'
import type { Hours } from '@/rules/base/hours'
import { load, save } from './storage'

export type Look = 'light' | 'dark' | 'auto'
export type Wishes = {
  /** The colors of the menus; auto goes with the system. */
  look: Look
  sound: boolean
  /** From 0 to 1. */
  volume: number
  music: number
  /** The radio station, or -1 for none. */
  station: number
  /** How fast the mouse and the right stick look around; 1 is usual. */
  mouse: number
  upside: boolean
  /** Degrees from the bottom to the top of the view. */
  view: number
  /** One's own height, in feet. */
  tall: number
  /** The head goes up and down a little with each step. */
  nod: boolean
  /** Lines that never quite hold still, as in a cartoon. */
  boil: boolean
  /** Shade in dots, as comic books were printed. */
  dots: boolean
  /** Flying about without a ship, and being as large as one likes. */
  god: boolean
  /** What lies where on the belt, by its key, and what was taken off it. Nothing for the way it comes. */
  belt: (string | null)[] | null
  off: string[]
  /** Where on earth one is, next to the map. It gives away where that is to whoever sees the screen. */
  spot: boolean
  metric: boolean
  /** What the season has left lying around, on the compass. */
  finds: boolean
  /** Quests that can wait, on the list at the edge of the screen and on the compass. */
  sides: boolean
  /** Fewer pixels for slower graphics. */
  sharp: boolean
}
export const USUAL: Wishes = { spot: true, look: 'auto', sound: true, volume: 0.7, music: 0.55, station: 0, mouse: 1, upside: false, view: 58, tall: 5.8, nod: false, boil: false, dots: true, god: false, belt: null, off: [], metric: false, finds: false, sides: true, sharp: true }
export const WISHES = 'house:wishes'
const read = (): Wishes => ({ ...USUAL, ...load<Partial<Wishes>>(WISHES, localStorage) })
let state = read()
const listeners = new Set<() => void>()
/** The colors of the page; without data-theme they follow the system by themselves. */
function show() {
  const page = document.documentElement
  if (state.look === 'auto') delete page.dataset.theme
  else if (page.dataset.theme !== state.look) page.dataset.theme = state.look
}
const tell = () => {
  show()
  listeners.forEach((l) => l())
}
// a page is also built where there is no browser
if (typeof document !== 'undefined') {
  show()
  addEventListener('storage', (e) => {
    if (e.key !== WISHES && e.key !== null) return
    state = read()
    tell()
  })
}
export const wishes = () => state

/** The hour and the weather are the real ones, and nobody's to choose. Only a browser that a program steers, on a server for working on the game, may ask for others, to take pictures at noon. */
export type Staged = { hours: Hours; weather: 'auto' | 'clear' | 'cloudy' | 'fog' | 'rain' | 'snow'; /** One by its id, or none, instead of what the date says. */ season?: string }
const LIVE: Staged = { hours: 'real', weather: 'auto' }
export const staged = (dev: boolean | undefined): Staged => (dev && navigator.webdriver ? { ...LIVE, ...(state as Partial<Staged>) } : LIVE)

export function wish(change: Partial<Wishes>) {
  state = { ...state, ...change }
  save(WISHES, state, localStorage)
  tell()
}
const subscribe = (l: () => void) => {
  listeners.add(l)
  return () => void listeners.delete(l)
}
export const useWishes = () => useSyncExternalStore(subscribe, wishes)
