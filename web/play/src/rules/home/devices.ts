/**
 * Lights, doors and other smart things, as the views see them: they read a state and ask for a change. What a view shows changes
 * when the hub reports it, not before. Which hub that is, is up to hub.ts.
 */
import { useSyncExternalStore } from 'react'
import { type Color, FIXTURES, type Hub, type Lock, running, type State, type States } from './hub'
import { type Device, DEVICES } from './plan'

/** Lights that hang in a room and aren't fans. */
export { FIXTURES } from './hub'
export type { Color, Lock, Mode, State, States } from './hub'

/** What someone can do with each kind of device; the control card has a part for each. */
export type Control = 'power' | 'level' | 'color' | 'climate' | 'lock' | 'volume'
const CONTROLS: Record<string, Control[]> = {
  light: ['power', 'level', 'color'],
  bulb: ['power', 'level', 'color'],
  ...Object.fromEntries(FIXTURES.map((k) => [k, ['power', 'level', 'color'] as Control[]])),
  wallswitch: ['power'],
  fan: ['power', 'level', 'color'],
  cover: ['power'],
  thermostat: ['climate'],
  grill: ['power', 'climate'],
  flap: ['lock'],
  cast: ['power', 'volume'],
  display: ['volume'],
}
export const controls = (d: Device) => CONTROLS[d.kind] ?? []
export const switchable = (d: Device) => controls(d).includes('power')
/** What something works when it is pressed: the opener beside a garage door works that door. */
export const works = (id: string) => (/\bopener\./.test(id) ? DEVICES.find((d) => d.id === id.replace('opener.', 'cover.garage-'))?.id ?? id : id)

/** The bulbs of each light that has more than one. A hub only hears about bulbs; the light they make up is worked out here. */
const BULBS: Record<string, string[]> = {}
for (const d of DEVICES) if (d.group) (BULBS[d.group] ??= []).push(d.id)
export const bulbs = (id: string) => BULBS[id] ?? [id]

function together(all: States): States {
  const groups = Object.entries(BULBS).flatMap(([id, members]): [string, State][] => {
    const known = members.flatMap((m) => all[m] ?? [])
    if (!known.length) return []
    const lit = known.filter((s) => s.on)
    const of = lit.length ? lit : known
    return [[id, { online: known.some((s) => s.online !== false), on: lit.length > 0, level: Math.round(of.reduce((sum, s) => sum + (s.level ?? 100), 0) / of.length), color: of[0].color, problem: known.find((s) => s.problem)?.problem }]]
  })
  return { ...all, ...Object.fromEntries(groups) }
}

let states: States = {}
const listeners = new Set<() => void>()
const update = (changes: States) => {
  const next = { ...states }
  for (const [id, change] of Object.entries(changes)) next[id] = { ...next[id], problem: undefined, ...change }
  states = together(next)
  listeners.forEach((l) => l())
}

/** Until connect() is called there is nothing to ask. */
let hub: Hub = { real: false, watch: () => () => {}, set: () => Promise.reject(new Error('no hub')) }
let stop = hub.watch(update)
/** Changes over to another hub. */
export function connect(next: Hub) {
  stop()
  states = {}
  hub = next
  stop = hub.watch(update)
}
export const connected = () => hub.real

export const deviceStates = () => states
export function watchDevices(changed: () => void) {
  listeners.add(changed)
  return () => {
    listeners.delete(changed)
  }
}
export const useDevices = () => useSyncExternalStore(watchDevices, deviceStates)

/** Asks for a change; for a light with several bulbs, of every bulb. */
export function ask(id: string, change: Partial<State>) {
  for (const b of bulbs(id))
    if (states[b])
      hub.set(b, change).catch((e: unknown) => {
        console.error(`${b} didn't respond`, e)
        update({ [b]: { problem: "didn't respond" } })
      })
}
/** Flips a light, a garage door, a TV or the grill. A switch on the wall turns off whatever it works if any of it is on. */
export function toggle(id: string) {
  const worked = DEVICES.find((d) => d.id === id)?.works
  if (worked) return worked.forEach((w) => ask(w, { on: !worked.some((o) => states[o]?.on) }))
  if (states[id]?.on !== undefined) ask(id, { on: !states[id].on })
}
const between = (v: number, low: number, high: number) => Math.max(low, Math.min(high, Math.round(v)))
/** Sets how bright a light is and turns it on. */
export const dim = (id: string, level: number) => ask(id, { on: true, level: between(level, 1, 100) })
export const tint = (id: string, color: Color) => ask(id, { on: true, color })
/** What something that heats can be set to, and how far one press goes. */
const RANGE: Record<string, [low: number, high: number, step: number]> = { thermostat: [45, 90, 1], grill: [165, 500, 5] }
export const range = (id: string) => RANGE[DEVICES.find((d) => d.id === id)?.kind ?? ''] ?? RANGE.thermostat
export const warm = (id: string, target: number) => ask(id, { target: between(target, range(id)[0], range(id)[1]) })

const WHITES: [kelvin: number, rgb: [number, number, number]][] = [[2000, [255, 178, 102]], [2700, [255, 223, 174]], [4000, [255, 240, 220]], [6500, [226, 236, 255]]]
/** A light's color for a screen, in a form that both CSS and three.js read. */
export function css(color: Color = { kelvin: 2700 }) {
  if ('hue' in color) return `hsl(${Math.round(color.hue)}, 100%, ${Math.round(100 - color.saturation / 2)}%)`
  const k = Math.max(2000, Math.min(6500, color.kelvin))
  const i = Math.min(WHITES.length - 2, WHITES.findLastIndex(([w]) => w <= k))
  const [[a, p], [b, q]] = [WHITES[i], WHITES[i + 1]]
  return `rgb(${p.map((v, n) => Math.round(v + ((q[n] - v) * (k - a)) / (b - a))).join(', ')})`
}

export const LOCKS: Record<Lock, string> = { open: 'Both ways', in: 'In only', out: 'Out only', shut: 'Locked' }
export const degrees = (t?: number) => (t === undefined ? '–' : `${Math.round(t)}°`)

/** What a device is doing, in a few words. */
export function status(d: Device, s?: State): string {
  if (d.works) return d.works.some((w) => states[w]?.on) ? 'on' : 'off'
  if (!s) return ''
  if (s.problem) return s.problem
  if (s.online === false) return 'offline'
  switch (d.kind) {
    case 'cover':
      return s.on ? 'open' : 'closed'
    case 'thermostat':
      return `${degrees(s.temperature)}, ${s.mode === 'off' ? 'off' : `${running(s) ? `${running(s)} to` : 'holding'} ${degrees(s.target)}`}`
    case 'grill':
      return s.on ? `${degrees(s.temperature)}, set to ${degrees(s.target)}` : `off, ${degrees(s.temperature)}`
    case 'sensor':
      return `${degrees(s.temperature)}, ${s.occupied ? 'someone is there' : 'nobody there'}`
    case 'flap':
      return LOCKS[s.lock ?? 'open'].toLowerCase()
    case 'ups':
      return `${s.battery}% charged, ${s.load}% loaded`
    case 'chandelier':
    case 'loops':
    case 'wire':
    case 'bowl':
    case 'dome':
    case 'cans':
    case 'tube':
    case 'vanitybar':
    case 'sconce':
    case 'light':
    case 'bulb':
    case 'fan': {
      const lit = BULBS[d.id]?.filter((b) => states[b]?.on).length
      const some = lit && lit < BULBS[d.id].length ? `${lit} of ${BULBS[d.id].length} on` : 'on'
      return s.on ? some + ((s.level ?? 100) < 100 ? `, ${s.level}%` : '') : 'off'
    }
  }
  return s.on === undefined ? '' : s.on ? 'on' : 'off'
}
export function describe(d: Device, s?: State) {
  if (d.works) return `${d.works.length > 1 ? `${d.room === 'Garage' ? 'Outside' : d.room} lights` : (DEVICES.find((o) => o.id === d.works![0])?.name ?? d.name)}: ${status(d)}`
  const now = status(d, s) || d.note
  return now ? `${d.name}: ${now}` : d.name
}
