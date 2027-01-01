/**
 * What keeps a thin spot shut: one little puzzle for each kind. They are made from the number of the spot, so everybody finds the same
 * one there, and each can be worked out by looking at it. Time is in seconds. Rules only; what they look like is in taps.ts of the components.
 */
import { dice } from '../base/rough'
import type { Thin } from './taps'

/** What just happened, for whoever makes the sparks and says the words. */
export type Said = 'right' | 'wrong' | 'wait' | 'swim' | 'late' | 'open' | null

const mixed = <V>(all: V[], roll: () => number) => {
  const out = [...all]
  for (let i = out.length - 1; i > 0; i--) { const j = Math.floor(roll() * (i + 1)); [out[i], out[j]] = [out[j], out[i]] }
  return out
}
/** Always the same for the same spot, and something new for every try after it. */
const rolls = (spot: string, more = 0) => dice([...spot].reduce((n, c) => (n * 31 + c.charCodeAt(0)) % 1e9, 7 + more * 977))

// ---------- the loud spot ----------
export const STRANDS = 5
/** Five loose strands on the left, five sockets on the right. One of the strands is on the phone, and would like to go last. */
export type Loud = { kind: 'loud'; /** The color of every strand, from the top. */ left: number[]; /** And of every socket. */ right: number[]; talks: number; held: number | null; /** By color. */ done: number[]; open: boolean }
// ---------- the wet spot ----------
export const VALVES = 3
export const TURNS = 4
/** How long the needle has to stay where it belongs. */
export const HOLD = 6
/** Three valves that each do something else to one needle, and something in the pipe that does as it likes. */
export type Wet = { kind: 'wet'; set: number[]; weight: number[]; base: number; /** The middle of the green part, from 0 to 1. */ green: number; needle: number; /** How much the thing in the pipe adds. */ push: number; swum: boolean; held: number; open: boolean }
export const GREEN = 0.075
// ---------- the hot spot ----------
export const BREAKERS = 5
export const HURRY = 24
/** Five breakers that hum. The quietest goes first, and the others change their tune each time. */
export type Hot = { kind: 'hot'; hum: number[]; down: boolean[]; left: number; tries: number; spot: string; open: boolean }
export type Puzzle = Loud | Wet | Hot

const steady = (w: { base: number; set: number[]; weight: number[] }, push = 0) => Math.max(0, Math.min(1, w.base + w.set.reduce((n, s, i) => n + s * w.weight[i], 0) + push))
const combos = Array.from({ length: TURNS ** VALVES }, (_, n) => [n % TURNS, Math.floor(n / TURNS) % TURNS, Math.floor(n / TURNS ** 2)])
/** Loudness from 1 to 5, all different. Those that are off already are quiet for good. */
function tune(h: { spot: string; tries: number; down: boolean[] }) {
  const all = mixed([1, 2, 3, 4, 5], rolls(h.spot, 1 + h.tries * 10 + h.down.filter(Boolean).length))
  // from one side to the other would look like a staircase, and not like a question
  if ([1, -1].some((k) => all.every((n, i) => !i || n - all[i - 1] === k))) [all[1], all[4]] = [all[4], all[1]]
  return all.map((n, i) => (h.down[i] ? 0 : n))
}

export function puzzleOf(kind: Thin, spot: string): Puzzle {
  const roll = rolls(spot)
  const all = [...Array(STRANDS).keys()]
  if (kind === 'loud') {
    const left = mixed(all, roll)
    let right = mixed(all, roll)
    // nobody should be able to do it with their eyes shut
    while (right.every((c, i) => c === left[i])) right = mixed(all, roll)
    return { kind, left, right, talks: left[1 + Math.floor(roll() * 3)], held: null, done: [], open: false }
  }
  if (kind === 'hot') {
    const h = { spot, tries: 0, down: Array(BREAKERS).fill(false) as boolean[] }
    return { kind, ...h, hum: tune(h), left: HURRY, open: false }
  }
  const weight = mixed([0.07, 0.13, -0.09], roll)
  const base = 0.34
  // the green part is somewhere that takes all of them, both before the thing in the pipe and after it
  const goals = combos.filter((set) => set.every((n) => n > 0)).map((set) => steady({ base, set, weight })).filter((v) => v > 0.45 && v < 0.85)
  return { kind, set: [0, 0, 0], weight, base, green: goals[Math.floor(roll() * goals.length)], needle: 0, push: 0, swum: false, held: 0, open: false }
}
/** The same, for whoever is through with it. */
export function solved(kind: Thin, spot: string): Puzzle {
  const p = puzzleOf(kind, spot)
  if (p.kind === 'loud') return { ...p, done: p.left, open: true }
  if (p.kind === 'hot') return { ...p, down: p.down.map(() => true), hum: p.hum.map(() => 0), open: true }
  const set = combos.find((c) => c.every((n) => n > 0) && settled(p, c))!
  return { ...p, set, needle: steady({ ...p, set }), swum: true, held: HOLD, open: true }
}
/** Whether the needle would come to rest in the green part. */
export const settled = (w: Wet, set = w.set) => Math.abs(steady({ ...w, set }, w.push) - w.green) < GREEN
/** Whether it is in there right now. */
export const inGreen = (w: Wet) => Math.abs(w.needle - w.green) < GREEN

/** Somebody touches a part of it. For the strands the parts are 0 to 4 for the strands and 5 to 9 for the sockets. */
export function touch(p: Puzzle, part: number): { p: Puzzle; said: Said } {
  if (p.open) return { p, said: null }
  if (p.kind === 'loud') {
    if (part < STRANDS) {
      const c = p.left[part]
      if (p.done.includes(c)) return { p, said: null }
      if (c === p.talks && p.done.length < STRANDS - 1) return { p, said: 'wait' }
      return { p: { ...p, held: p.held === c ? null : c }, said: null }
    }
    if (p.held === null) return { p, said: null }
    if (p.right[part - STRANDS] !== p.held) return { p: { ...p, held: null }, said: 'wrong' }
    const done = [...p.done, p.held]
    const open = done.length === STRANDS
    return { p: { ...p, done, held: null, open }, said: open ? 'open' : 'right' }
  }
  if (p.kind === 'wet') return { p: { ...p, set: p.set.map((n, i) => (i === part ? (n + 1) % TURNS : n)) }, said: null }
  if (p.down[part]) return { p, said: null }
  if (p.hum[part] !== Math.min(...p.hum.filter((_, i) => !p.down[i]))) return { p: tripped(p), said: 'wrong' }
  const down = p.down.map((d, i) => d || i === part)
  const open = down.every(Boolean)
  // the clock begins with the first one
  return { p: { ...p, down, open, hum: tune({ ...p, down }) }, said: open ? 'open' : 'right' }
}
function tripped(h: Hot): Hot {
  const next = { ...h, tries: h.tries + 1, down: h.down.map(() => false), left: HURRY }
  return { ...next, hum: tune(next) }
}
/** Time goes by in front of it. */
export function wait(p: Puzzle, seconds: number): { p: Puzzle; said: Said } {
  if (p.open || p.kind === 'loud') return { p, said: null }
  if (p.kind === 'hot') {
    if (!p.down.some(Boolean)) return { p, said: null }
    const left = p.left - seconds
    return left > 0 ? { p: { ...p, left }, said: null } : { p: tripped(p), said: 'late' }
  }
  const needle = p.needle + (steady(p, p.push) - p.needle) * (1 - Math.exp(-2.2 * seconds))
  const w = { ...p, needle }
  if (!inGreen(w)) return { p: { ...w, held: 0 }, said: null }
  w.held += seconds
  // halfway there something swims by, and all of it was for nothing. Only as far as there is a way back
  if (!w.swum && w.held > HOLD / 2) {
    const push = [0.2, -0.2, 0.16, -0.16, 0.24].find((n) => !settled({ ...w, push: n }) && combos.some((set) => settled({ ...w, push: n }, set)))
    return { p: { ...w, swum: true, push: push ?? 0 }, said: 'swim' }
  }
  return w.held > HOLD ? { p: { ...w, open: true }, said: 'open' } : { p: w, said: null }
}
