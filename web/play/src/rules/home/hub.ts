/**
 * What a hub is: whatever knows and switches the real devices. The server has one for the whole house (server/hub.ts), and every
 * page watches that one (state/live.ts). Without a real one, the stand-in below makes its answers up and reaches nothing.
 */
import type { Device } from './plan'
import { DEVICES } from './plan'

/** A white of some warmth in kelvin, or a color: hue in degrees, saturation in percent. */
export type Color = { kelvin: number } | { hue: number; saturation: number }
export type Mode = 'heat' | 'cool' | 'auto' | 'off'
/** Which way the cat may go. */
export type Lock = 'open' | 'in' | 'out' | 'shut'
/** Everything there is to know about a device; each kind only has some of it. Temperatures are in °F, shares in percent. */
export type State = {
  online?: boolean
  /** A light is lit, a garage door is open, a TV plays, the grill burns. */
  on?: boolean
  level?: number
  color?: Color
  temperature?: number
  humidity?: number
  target?: number
  mode?: Mode
  occupied?: boolean
  lock?: Lock
  volume?: number
  battery?: number
  load?: number
  /** Why the last request failed. Filled in by devices.ts, not by a hub. */
  problem?: string
}
export type States = Readonly<Record<string, State>>
export type Hub = {
  /** False for a stand-in, so that the page can say so. */
  readonly real: boolean
  /** Calls back with every state once, then with changes; returns the way to stop. */
  watch: (changed: (states: States) => void) => () => void
  set: (id: string, change: Partial<State>) => Promise<void>
}

/** Lights that hang in a room and aren't fans. */
export const FIXTURES = ['chandelier', 'loops', 'wire', 'bowl', 'dome', 'cans', 'tube', 'vanitybar', 'sconce'] as const
/** What the stand-in starts with. None of it is measured. */
const START: Record<string, State> = {
  light: { on: false, level: 100, color: { kelvin: 2700 } },
  bulb: { on: false, level: 100, color: { kelvin: 2700 } },
  ...Object.fromEntries(FIXTURES.map((k) => [k, { on: false, level: 100, color: { kelvin: 2700 } }])),
  cover: { on: false },
  thermostat: { temperature: 69, humidity: 38, target: 70, mode: 'heat' },
  grill: { on: false, temperature: 58, target: 225 },
  sensor: { temperature: 68, occupied: false },
  flap: { lock: 'open', battery: 80 },
  cast: { on: false, volume: 40 },
  display: { on: true, volume: 40 },
  ups: { battery: 100, load: 20 },
}
/** What is on when nobody has touched anything yet. */
const EVENING = ['light.living', 'light.hall', 'light.kitchen', 'light.bar', 'light.dining', 'light.bedrooms', 'light.front-door']
export const STANDS = { start: START, evening: EVENING }
export function standIn(): Hub {
  const states: Record<string, State> = Object.fromEntries(DEVICES.filter((d: Device) => d.kind !== 'fan').map((d) => [d.id, { online: true, ...START[d.kind], ...(EVENING.includes(d.id) && { on: true }) }]))
  let report: (states: States) => void = () => {}
  const change = (id: string, to: Partial<State>) => {
    states[id] = { ...states[id], ...to }
    report({ [id]: to })
  }
  /** The house slowly warms up or cools down to what the thermostat asks for, and the grill to what it is set to. */
  const weather = () => {
    for (const d of DEVICES) {
      const s = states[d.id]
      if (d.kind === 'grill') {
        const [now, to] = [s.temperature ?? 58, s.on ? (s.target ?? 225) : 58]
        if (now !== to) change(d.id, { temperature: now + Math.sign(to - now) * Math.min(Math.abs(to - now), s.on ? 12 : 6) })
      }
      if (d.kind !== 'thermostat' || s?.temperature === undefined) continue
      const action = running(s)
      if (action) change(d.id, { temperature: Math.round((s.temperature + (action === 'heating' ? 0.5 : -0.5)) * 10) / 10 })
    }
  }
  return {
    real: false,
    watch(changed) {
      report = changed
      changed({ ...states })
      const timer = setInterval(weather, 8000)
      return () => {
        clearInterval(timer)
        report = () => {}
      }
    },
    async set(id, to) {
      if (!states[id]) throw new Error('unknown device')
      change(id, to)
    },
  }
}

/** What a thermostat is doing about its temperature. */
export function running({ temperature, target, mode }: State): 'heating' | 'cooling' | null {
  if (temperature === undefined || target === undefined) return null
  if ((mode === 'heat' || mode === 'auto') && temperature < target - 0.5) return 'heating'
  if ((mode === 'cool' || mode === 'auto') && temperature > target + 0.5) return 'cooling'
  return null
}

