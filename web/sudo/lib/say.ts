import type { Credit, Lot, Model, State } from './api'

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
export const measures = ({ size: [w, h, d] }: Model) => `${Math.round(w)} × ${Math.round(d)} ft, ${Math.round(h)} ft high`
export const faces = (m: Model) => `${whole(m.faces)} triangles`
export const STATE: Record<State, string> = { waiting: 'Waiting', in: 'Let in', out: 'Taken out' }
/** Whose work it is, by what its file says. by: who built it in the game. */
export const author = (c: Credit, by?: string) => c.by || by || 'Exoverse'

/** What is open, by the address: every place has one of its own, and the server hands out the same page for all of them (internal/sudo). */
export const PLACES = ['reports', 'models', 'lots', 'players'] as const
export type Place = { at: typeof PLACES[number]; id?: string }
export function placeOf(path: string): Place {
  const [, first, id] = path.split('/')
  const at = PLACES.find((p) => p === first) ?? 'reports'
  // nothing but an id ever gets into an address that the server is asked by
  return id && at !== 'reports' && /^[0-9a-f-]{1,64}$/.test(id) ? { at, id } : { at }
}
