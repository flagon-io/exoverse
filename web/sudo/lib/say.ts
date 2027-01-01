import type { Building, Credit, Lot, State, Work } from './api'

/** Everything here in words. Times are those of whoever reads them. */
export const when = (at: number) => new Date(at).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' })
export const day = (at: number) => new Date(at).toLocaleDateString(undefined, { dateStyle: 'medium' })

const STEPS = [[60, 'minute'], [24, 'hour'], [30, 'day'], [12, 'month'], [Infinity, 'year']] as const
/** How long ago that was, roughly. */
export function ago(at: number, now = Date.now()): string {
  let n = Math.floor((now - at) / 60_000)
  if (n < 1) return 'just now'
  for (const [most, name] of STEPS) {
    if (n < most) return `${n} ${name}${n > 1 ? 's' : ''} ago`
    n = Math.floor(n / most)
  }
  return ''
}

const whole = (n: number) => Math.round(n).toLocaleString('en-US')
export const spot = ({ at }: Lot) => `${at.lat.toFixed(5)}, ${at.lon.toFixed(5)}`
/** What a lot is called: its address, or else where it is. */
export const called = (l: Lot) => l.address || spot(l)
export const land = (feet: number) => `${whole(feet)} sq ft${feet >= 4356 ? `, ${(feet / 43_560).toFixed(2)} acres` : ''}`
export const weight = (bytes: number) => (bytes < 1e6 ? `${Math.max(1, Math.round(bytes / 1000))} KB` : `${(bytes / 1e6).toFixed(1)} MB`)
export const measures = ([w, h, d]: [number, number, number]) => `${Math.round(w)} × ${Math.round(d)} ft, ${Math.round(h)} ft high`
export const faces = (n: number) => `${whole(n)} triangles`
export const STATE: Record<State, string> = { waiting: 'Pending', in: 'Approved', out: 'Removed' }
export const ANSWER: Record<Building['state'], string> = { waiting: 'Waiting', in: 'Let in', back: 'Sent back' }
/** Whose work it is, by what its file says. by: who built it in the game. */
export const author = (c: Credit, by?: string) => c.by || by || 'Exoverse'

const TURNS = ['south', 'southwest', 'west', 'northwest', 'north', 'northeast', 'east', 'southeast']
/** Which way its front looks. turn: clockwise from one that looks south. */
export const facing = (turn = 0) => TURNS[Math.round((((turn % 360) + 360) % 360) / 45) % 8]
export const KIND: Record<Work['kind'], string> = { added: 'Added', landmark: 'Landmark', building: 'Building', capitol: 'Capitol' }
/** Its address in here. That of a capitol has a space in it, which looks bad in one. */
export const workAt = (id: string) => `/works/${id.replaceAll(' ', '_')}`
/** "40.7516, -73.9754", as every map has it to copy. */
export function spotIn(text: string): { lat: number; lon: number } | null {
  const m = /^\s*(-?\d{1,2}(?:\.\d+)?)\s*[, ]\s*(-?\d{1,3}(?:\.\d+)?)\s*$/.exec(text)
  const [lat, lon] = [Number(m?.[1]), Number(m?.[2])]
  return m && Math.abs(lat) <= 84 && Math.abs(lon) <= 180 ? { lat, lon } : null
}

/** What is open, by the address: every place has one of its own, and the server hands out the same page for all of them (internal/sudo). */
export const PLACES = ['reports', 'models', 'buildings', 'works', 'lots', 'players'] as const
export type Place = { at: typeof PLACES[number]; id?: string }
export function placeOf(path: string): Place {
  const [, first, id] = path.split('/')
  const at = PLACES.find((p) => p === first) ?? 'reports'
  // nothing but an id ever gets into an address that the server is asked by
  return id && at !== 'reports' && /^[\w-]{1,64}$/.test(id) ? { at, id } : { at }
}
