/** The light of the hour: where the sun and the moon stand over the place one is at, and what they make of the sky and of everything under it. */
import * as T from 'three'
import { serverNow } from '@/rules/base/clock'
import { basis } from '@/rules/space/flight'
import { type Hours, moment, sunHour, windowsLit } from '@/rules/base/hours'
import { daysAt, moonlit, wayTo } from '@/rules/space/planets'
import { AFTER_DARK } from '@/scene/earth/land'
import { mix } from '@/engine/paint/solid'

const C = (s: string) => new T.Color(s)
/** By how many degrees the sun is over the horizon. low, mid, top: the sky from the haze up; flare: around the sun; key: the sun's own light; dome and foot: what comes from the sky and off the ground; all: from everywhere; side: what tells one wall from another. */
type Hue = { up: number; low: T.Color; mid: T.Color; top: T.Color; flare: T.Color; much: number; key: T.Color; dome: T.Color; domeFoot: T.Color; domePower: number; all: T.Color; allPower: number; side: T.Color }
const hue = (up: number, low: string, mid: string, top: string, flare: string, much: number, key: string, dome: string, domeFoot: string, domePower: number, all: string, allPower: number, side: string): Hue => ({ up, low: C(low), mid: C(mid), top: C(top), flare: C(flare), much, key: C(key), dome: C(dome), domeFoot: C(domeFoot), domePower, all: C(all), allPower, side: C(side) })
const HUES: Hue[] = [
  hue(-16, '#3f2f7a', '#241a5c', '#0a0726', '#5a3f94', 0, '#ff8f52', '#7d8fc4', '#38364e', 0.26, '#8f93b8', 0.08, '#9aa4d8'),
  hue(-9, '#5a3f94', '#33267a', '#120c3a', '#b8568e', 0.35, '#ff8f52', '#8a90cc', '#443f5c', 0.27, '#9a93bc', 0.09, '#a5a6d8'),
  hue(-4, '#a8608f', '#5a4699', '#262062', '#ff8a5c', 0.8, '#ff8f52', '#a596cf', '#6a566a', 0.34, '#c09ab4', 0.1, '#c8a9cf'),
  hue(0, '#eb9a86', '#8f78b8', '#43489c', '#ffb25a', 1, '#ff9a58', '#c3a6cf', '#a08478', 0.42, '#e8b7a8', 0.11, '#efbfae'),
  hue(5, '#ffd0a0', '#a5b4d8', '#4f82c8', '#ffd27a', 0.95, '#ffb877', '#d0bfdc', '#c4a894', 0.48, '#ffd8b8', 0.12, '#ffd9ba'),
  hue(13, '#e6e6d6', '#8cc8ea', '#449adc', '#ffe9b0', 0.6, '#ffd9a4', '#d3cdea', '#cbbfac', 0.51, '#ffe4c8', 0.13, '#ffe6ca'),
  hue(24, '#c4eef6', '#7accf2', '#3f9ee2', '#fff3cc', 0.35, '#ffe9c4', '#d3d2f0', '#cbc4b4', 0.52, '#ffe9d2', 0.13, '#ffeeda'),
]
const ease = (v: number, a: number, b: number) => { const k = Math.max(0, Math.min(1, (v - a) / (b - a))); return k * k * (3 - 2 * k) }
const MOONLIGHT = C('#b3c4ee')

export type Daylight = {
  /** Milliseconds: the moment that is shown. */
  at: number
  /** The way to them from here, a unit long. */
  sun: T.Vector3
  moon: T.Vector3
  /** Degrees over the horizon. */
  up: number
  moonUp: number
  /** How much of the moon is lit. */
  full: number
  /** From 0 at night to 1. */
  day: number
  /** How dark it is out here, from 0 to 1, for lamps and headlights. */
  dark: number
  /** How many windows have a light on. */
  windows: number
  hue: Hue
  /** Where the light with shadows comes from, what color it is, and how strong. */
  key: T.Vector3
  keyColor: T.Color
  keyPower: number
  /** What the light makes of flat land, next to a bright afternoon: for whatever is drawn without lamps. */
  land: T.Color
  /** From the globe before it turns to the way things stand here, for the stars. */
  stars: T.Quaternion
}
const state: Daylight = {
  at: 0, sun: new T.Vector3(-99, 190, -72).normalize(), moon: new T.Vector3(0.6, -0.5, 0.4).normalize(), up: 60, moonUp: -30, full: 0.5, day: 1, dark: 0, windows: 0,
  hue: { ...HUES.at(-1)! }, key: new T.Vector3(-99, 190, -72).normalize(), keyColor: C('#ffe9c4'), keyPower: 0.92, land: C('#ffffff'), stars: new T.Quaternion(),
}
/** A bright afternoon, for what is shown by itself: a house on the drawing board looks the same at any hour. */
export const AFTERNOON: Readonly<Pick<Daylight, 'hue' | 'keyColor' | 'keyPower'>> = { hue: { ...HUES.at(-1)! }, keyColor: C('#ffe9c4'), keyPower: 0.92 }
/** The light there is now. It is the same object all the time. */
export const daylight = (): Readonly<Daylight> => state
let ahead = -new Date().getTimezoneOffset() * 60
/** By how many seconds the clocks are ahead of Greenwich at the place one is at, wherever the player's own computer stands. */
export const aheadHere = () => ahead
export const setClocks = (seconds: number) => { ahead = seconds }
let [ticked, stood] = [0, 0] // when somebody last stood under this sky, and what the moment was
/** Back from somewhere else, what the light was when one left says nothing any more. */
const stale = () => Date.now() - ticked > 1000
/** The moment it is there, in milliseconds. */
export const momentHere = () => (stale() ? serverNow() : stood)
/** What a clock on the wall says there. */
export const timeHere = () => {
  const minute = Math.floor((momentHere() / 1000 + ahead) / 60)
  // it is asked in every picture, and a browser takes its time over this
  if (minute !== said.minute) said = { minute, as: new Date(minute * 60_000).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', timeZone: 'UTC' }) }
  return said.as
}
let said = { minute: NaN, as: '' }

/** The same as a number, from 0 to 24. */
export const hourHere = () => (((momentHere() / 1000 + ahead) / 3600) % 24 + 24) % 24

const dateHere = () => new Date(momentHere() + ahead * 1000)
/** Which day it is there: 0 is a Sunday, and by its name. */
export const weekdayHere = () => dateHere().getUTCDay()
export const dayHere = () => dateHere().toLocaleDateString('en-US', { weekday: 'long', timeZone: 'UTC' })

let outage = 0
/** No light in any window or on any street, for that many seconds. */
export const blackout = (seconds: number) => void (outage = Date.now() + seconds * 1000)

const degrees = (r: number) => (r * 180) / Math.PI
let shown: { hours: Hours | number; at: number } | null = null
/** Works it out for a spot on the earth. hours: or the very moment, in milliseconds. f: from the way things stand there to the globe. sudden: without the hours in between going by. */
export function tickDaylight(hours: Hours | number, lat: number, lon: number, f: T.Quaternion, seconds: number, sudden: boolean) {
  const want = typeof hours === 'number' ? hours : moment(hours, serverNow(), lat, lon)
  // someone who changes the hour sees the time in between rush by, but not the days
  let at = shown?.at ?? want
  at += Math.round((want - at) / 86_400_000) * 86_400_000
  const left = want - at
  at = sudden || stale() || Math.abs(left) < 20_000 ? want : at + left * (1 - Math.exp(-2.4 * seconds))
  shown = { hours, at }
  // a clock says what it is going to be, and not what the light has caught up with
  ;[ticked, stood] = [Date.now(), want]
  return lightAt(at, lat, lon, f)
}
/** Everything that falls on the flat ground, out of doors. */
const fallen = (h: Hue, key: T.Color, power: number, steep: number) => key.clone().multiplyScalar(power * steep).add(h.dome.clone().multiplyScalar(h.domePower)).add(h.all.clone().multiplyScalar(h.allPower))
const USUAL_LAND = fallen(HUES.at(-1)!, HUES.at(-1)!.key, 0.92, 0.57)
let latest: { at: number; lat: number; lon: number; f: T.Quaternion } | null = null
/** What it would be then and there, while it stays what it is for everybody else. look: takes what it needs of it. */
export function lightThen<R>(at: number, lat: number, lon: number, f: T.Quaternion, look: (d: ReturnType<typeof lightAt>) => R): R {
  const [was, now] = [latest, shown?.at]
  const found = look(lightAt(at, lat, lon, f))
  if (was) lightAt(was.at, was.lat, was.lon, was.f)
  if (shown && now !== undefined) shown.at = now
  return found
}
/** The same for any moment, over any spot: a ship goes from one to the next faster than the hours do. */
export function lightAt(at: number, lat: number, lon: number, f: T.Quaternion) {
  if (shown) shown.at = at
  latest = { at, lat, lon, f: f.clone() }
  const days = daysAt(at)
  const back = f.clone().invert()
  state.at = at
  state.sun.set(...wayTo('sun', days, lat, lon)).applyQuaternion(back)
  state.moon.set(...wayTo('moon', days, lat, lon)).applyQuaternion(back)
  state.stars.copy(back)
  state.up = degrees(Math.asin(state.sun.y))
  state.moonUp = degrees(Math.asin(state.moon.y))
  state.full = moonlit(days)
  state.day = ease(state.up, -9, 7)
  state.dark = 1 - ease(state.up, -5, 3)
  state.windows = windowsLit(state.up, sunHour(at, lon))
  // somebody tripped it, and for a moment every light on the street is out
  const out = Date.now() < outage
  const lamps = !out && state.dark > 0.45 ? 1 : 0
  AFTER_DARK.afterDark.value.set(out ? 0 : state.windows, lamps, out ? 0 : Math.max(lamps, 0.7 * (1 - ease(state.up, 6, 30))))
  // between two hues
  const next = HUES.findIndex((h) => h.up > state.up)
  const i = Math.max(0, (next < 0 ? HUES.length : next) - 1 - +(next < 0))
  const [a, b] = [HUES[i], HUES[i + 1]]
  const k = Math.max(0, Math.min(1, (state.up - a.up) / (b.up - a.up)))
  for (const n of ['low', 'mid', 'top', 'flare', 'key', 'dome', 'domeFoot', 'all', 'side'] as const) state.hue[n] = mix(a[n], b[n], k)
  for (const n of ['much', 'domePower', 'allPower'] as const) state.hue[n] = a[n] + (b[n] - a[n]) * k
  // the sun, or the moon once that is gone; with neither there is what the stars give, from above
  const sunny = 0.92 * ease(state.up, -1.2, 11) ** 0.6
  const moony = 0.4 * (0.3 + 0.7 * state.full) * ease(state.moonUp, 1, 10) * (1 - ease(state.up, -8, -3))
  const from = state.up > -1.2 ? state.sun : moony > 0.02 ? state.moon : null
  // a light that grazes the ground leaves it black, so it comes from a little higher than it looks
  if (from) {
    const high = 15 + Math.max(0, Math.asin(Math.max(-1, Math.min(1, from.y)))) * (180 / Math.PI) * 0.84
    const flat = Math.hypot(from.x, from.z) || 1
    const [c, s] = [Math.cos((high * Math.PI) / 180), Math.sin((high * Math.PI) / 180)]
    state.key.set((from.x / flat) * c, s, (from.z / flat) * c)
  } else state.key.set(-0.42, 0.85, -0.31).normalize()
  state.keyColor.copy(state.up > -1.2 ? state.hue.key : MOONLIGHT)
  state.keyPower = state.up > -1.2 ? sunny : Math.max(moony, 0.14 * (1 - ease(state.up, -8, -1.2)))
  const land = fallen(state.hue, state.keyColor, state.keyPower, state.key.y)
  state.land.setRGB(Math.min(1.1, land.r / USUAL_LAND.r), Math.min(1.1, land.g / USUAL_LAND.g), Math.min(1.1, land.b / USUAL_LAND.b))
  return state
}
/** From the way things stand at a spot on the earth to the globe, for a plan that is turned some degrees from north. */
export function frameAt(lat: number, lon: number, turn: number) {
  const b = basis(lat, lon, turn)
  return new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(new T.Vector3(...b.right), new T.Vector3(...b.up), new T.Vector3(...b.down)))
}
