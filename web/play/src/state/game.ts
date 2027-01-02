/** What the game tells the page while someone plays, and the page the game. */
import { once } from '@/engine/base/once'
import { useSyncExternalStore } from 'react'
import type { Where } from '@/rules/base/answers'
import { heard, isLong, type Line, pagesOf, QUIET, told, without } from '@/rules/base/caption'
import type { Point } from '@/rules/home/plan'
import type { StoreId } from '@/rules/things/boutiques'
import type { Letter } from '@/rules/story/mail'
import type { Voice } from '@/rules/people/voices'
import type { BodyId, V3 } from '@/rules/space/planets'
import type { Ride } from '@/rules/things/vehicles'
import type { Gardener } from '@/game/hands/gardening'
import type { Neighborhood } from '@/scene/earth/neighborhood'
import type { Arrival, How } from '@/game/portal'
import type { Bound } from '@/game/voyage'

export type JobKind = 'parcels' | 'taxi'
export type Job = { kind: JobKind; title: string; say: string; /** Finished; what it says then is how it went. */ over?: boolean }
export type Note = { id: number; key?: string; text: string }
/** The weather as one reads it at the edge of the screen. live: the real one. */
export type Air = { say: string; sky: string; temperature: number | null; live: boolean; /** What the clocks there say. */ time: string; night: boolean }
/** Somebody says something; more: and then something else. */
export type Talk = { who: string; say: string; more: boolean; /** What one can answer, by the keys from 1 on. */ options?: string[]; /** It goes on by itself: see moments.ts. */ plays?: boolean; /** What says it, where that is no person in front of one. */ by?: Voice }
export type Tab = 'menu' | 'story' | 'notebook' | 'guide' | 'feats' | 'comics' | 'bag' | 'gear' | 'storage' | 'bench' | 'taps' | 'counter' | 'boutique' | 'departures' | 'lever' | 'flag' | 'map' | 'stars' | 'you' | 'garden' | 'jobs' | 'garage' | 'settings' | 'ideas' | 'social' | 'players'
export type Hud = { /** The street and the town one is in, and where on earth that is. */ spot: { street: string | null; /** What crosses it next. */ cross?: string | null; town: string | null; at: string } | null; /** Whether one writes something, and what one types is no key of the game. */ typing: boolean; /** Whether Gus was here with what one has to read. */ post: boolean; /** What Gus does with parcels: how many he still has that ought to be there, and whether he is at the door. */ bringing: { late: number; door: boolean } | null; talk: Talk | null; /** Something plays by itself, and how far one has held Space to skip it, from 0 to 1. */ film: number | null; /** What one can do in it, and by which key. */ asks: { code: string; name: string }[] | null; /** The letter in one's hands. */ letter: Letter | null; /** How far something is cut through, from 0 to 1. */ cut: number | null; /** In the air with the jetpack: feet over whatever is below, and how far it reaches. */ lift: { over: number; high: number } | null; /** Whether one has one's hands free for what is on the belt. */ armed: boolean; air: Air | null; /** The raised bed one kneels at, while the page 'garden' is open. */ bed: string | null;  /** The page of the pause screen that is open. */ over: Tab | null; /** Whose page is open, or who is best at what, while the page 'players' is. */ whom: string; /** Which of the stores on Exo one stands in, while the page 'boutique' is open. */ store: StoreId | null; driving: number | null; /** In the ship: feet over the ground, and miles an hour. */ flight: { high: number; fast: number } | null; /** The ship that is on its way: seconds until it is there, and feet, if those say anything. */ coming: { left: number; feet: number | null } | null; caught: boolean; job: Job | null; pin: boolean; pad: boolean; notes: Note[]; /** What is told at length: a page of it. */ caption: Note | null; /** In the middle, for a moment. */ big: string | null; /** The lot one is on. */ lot: string | null; /** Where one just got to, for a moment. */ place: { name: string; say: string } | null; /** Where the locker stands that one keeps things in, once that is known: "in your shed". */ locker: string | null; /** Something large to read is right in front of one, like a board or a card: whatever else is on the screen makes room for it. */ reading: boolean; /** Off the earth: where, and what there is to do. */ space: { title: string; say: string; /** How much sun there is, for a ship that runs on it. */ sun?: { rays: number; say: string }; /** What to know about how true it is, if anything. */ sure?: string; hint: string } | null }
const own = once('hud', () => ({ hud: { spot: null, typing: false, post: false, bringing: null, talk: null, film: null, asks: null, letter: null, cut: null, lift: null, armed: false, air: null, bed: null, over: null, whom: '', store: null, driving: null, flight: null, coming: null, caught: false, job: null, pin: false, pad: false, notes: [], caption: null, big: null, lot: null, place: null, locker: null, reading: false, space: null } as Hud, away: null as Voyage | null, game: null as Game | null, listeners: new Set<() => void>() }))
const { listeners } = own
/** Whether the page that is open was picked from the menu, which is where Escape leads back to. */
let via = false
const steps: (() => boolean)[] = []
/** A page that has pages of its own says how to get out of one. Returns how to stop saying so. */
export const onStepBack = (f: () => boolean) => (steps.push(f), () => void steps.splice(steps.indexOf(f), 1))
/** One step out of the menus. Returns false when that leads back into the game. */
export function stepBack(): boolean {
  if (steps[steps.length - 1]?.()) return true
  if (!via) return false
  setHud({ over: 'menu' })
  return true
}
export const hud = () => own.hud
export function setHud(change: Partial<Hud>) {
  if ((Object.keys(change) as (keyof Hud)[]).every((k) => own.hud[k] === change[k])) return
  if (change.over !== undefined) via = !!change.over && change.over !== 'menu' && (via || own.hud.over === 'menu')
  own.hud = { ...own.hud, ...change }
  listeners.forEach((l) => l())
}
export const subscribe = (l: () => void) => {
  listeners.add(l)
  return () => void listeners.delete(l)
}
let notes = 0
/** What is told at length, one page after the other. The clock of it stands still while there is something else to read. */
const telling = once('telling', () => ({ line: QUIET as Line, timer: undefined as ReturnType<typeof setInterval> | undefined }))
const BEAT = 100
function tells(line: Line) {
  telling.line = line
  setHud({ caption: line.all[0] ?? null })
  if (!line.all.length) telling.timer = void clearInterval(telling.timer)
  else telling.timer ??= setInterval(() => { const { talk, film, over, letter } = own.hud; if (!talk && film === null && !over && !letter) tells(heard(telling.line, BEAT)) }, BEAT)
}
/** Forgets whatever was said under those keys, or all of it. */
export function unsay(...keys: string[]) {
  tells(keys.length ? without(telling.line, keys) : QUIET)
  const notes = keys.length ? own.hud.notes.filter((n) => !n.key || !keys.includes(n.key)) : []
  if (notes.length !== own.hud.notes.length) setHud({ notes })
}
/** Says something for a moment: a few words as a note, and whatever is longer as a caption. One with the same key takes the place of the last one. */
export function note(text: string, key?: string) {
  if (isLong(text)) {
    if (key && key !== 'story') unsay(key)
    return tells(told(telling.line, ...pagesOf(text).map((p) => ({ id: ++notes, key, text: p }))))
  }
  if (key && key !== 'story') tells(without(telling.line, [key]))
  const id = ++notes
  setHud({ notes: [...own.hud.notes.filter((n) => !key || n.key !== key).slice(-3), { id, key, text }] })
  setTimeout(() => setHud({ notes: own.hud.notes.filter((n) => n.id !== id) }), Math.max(3200, text.length * 55))
}
export const useHud = () => useSyncExternalStore(subscribe, hud)

/** The game that is on, for whoever draws a map of it. */
export type Game = {
  /** Has the ship come here, which takes as long as it takes. */
  call: () => void
  /** Whether one sits in it, or in somebody else's. */
  aboard: () => boolean
  /** Where the ship is, unless one sits in it or it is on another world; to: where it is flying to by itself. */
  ship: () => { x: number; z: number; yaw: number; to: Point | null } | null
  /** Has the ship one sits in fly there by itself. */
  flyTo: (at: Where, name: string) => void
  /** How much of the place one just came to is there. */
  arrival: () => Arrival
  /** Puts one down where there is room to stand, once the place is there. */
  /** eyes: one was asleep, and opens them now. */
  land: () => 'eyes' | void
  hood: Neighborhood
  /** The spot one points at, or stands on, for whoever wants to build there. */
  aim: () => Where
  me: () => { x: number; z: number; yaw: number; driving: boolean }
  /** Others about: cars, people, and players on other devices. */
  spots: () => { x: number; z: number; kind: 'car' | 'person' | 'player' | 'mate' | 'mine'; /** Which player, or who of one's party, a mate. */ who?: string }[]
  target: () => Point | null
  strip: () => Strip
  /** Where the story has something to do, and how high up that is, where it is known. */
  wants: () => Aim[]
  /** What one has standing about, to get back to. */
  mine: () => { name: string; x: number; z: number }[]
  pin: () => Point | null
  /** near: from how close one is there, in feet. */
  setPin: (at: Where | null, near?: number) => void
  /** The streets to the pin, in feet, as soon as they are known. */
  drive: () => number | null
  /** Where a quest wants one to go, if that is not at home. */
  errand: (quest: string) => Point | null
  way: () => Point[]
  /** Starts some work, or returns why it can't. */
  startJob: (kind: JobKind) => string | null
  stopJob: () => void
  /** Has something one owns brought to the closest street. */
  bring: (kind: Ride) => void
  /** The beds around the one that one kneels at, to be worked and to be moved. */
  garden: Gardener
  resume: () => void
}
/** What the strip of the horizon tells: which way one looks, which way north is, and what lies where. */
/** A spot, and the height of it for whoever has more than one floor. */
export type Aim = [x: number, z: number, y?: number, /** For a quest that can wait: it never leads away from the main story. */ side?: boolean]
export type Strip = { x: number; z: number; y?: number; yaw: number; north: number; marks: { at: Point; name?: string; color: string; /** Not from closer than that, in feet. */ least?: number }[] }
/** The trip through space that is on, which takes the place of the game. */
export type Voyage = { /** What the strip of the horizon shows there, if there is one. */ strip: () => Strip | null; /** Where one is, in kilometers from the sun, and where one is going. wheel: whether one has the wheel in space. */ at: () => { from: V3; on: BodyId; course: BodyId | null; wheel: boolean }; setCourse: (id: BodyId) => void; /** The ground one is on, if any. */ site: () => string | null; go: (to: Bound, how?: How) => void; goHome: () => void; /** Has one's own ship come. */ call: () => void; arrival: () => Arrival; resume: () => void }
export const voyaging = () => own.away
export const setVoyage = (v: Voyage | null) => void (own.away = v)
export const resume = () => (own.away ?? own.game)?.resume()
export const playing = () => own.game
export const setGame = (g: Game | null) => void (own.game = g)

/** Lets go of the mouse on purpose, which is not a wish for the menu. */
let meant = false
export function letGo() {
  if (!document.pointerLockElement) return
  meant = true
  document.exitPointerLock()
}
export const wasMeant = () => {
  const was = meant
  meant = false
  return was
}
/** Buttons on the screen press the keys of the keyboard. */
export const press = (code: string, down: boolean) => dispatchEvent(new KeyboardEvent(down ? 'keydown' : 'keyup', { code }))
