/** What the server answers (internal/sudo), and how to ask it. */
export type Me = { id: string; name: string; host: boolean }
export type Report = { id: string; who: string; whom: string; of: string; /** The home of theirs that it is about. */ home?: string; why: string; said: { to: string; text: string; at: number }[]; at: number; closed?: number }
export type Entry = { id: string; name: string; host?: boolean; admin?: boolean; banned?: boolean; since: number; seen?: number }
export type Person = Entry & {
  login: boolean
  email?: string
  confirmed: boolean
  browsers: number
  /** They have to choose a new password before they do anything else. */ renew?: boolean
  leaves?: number
  shut?: { why: string; until?: number; since: number }
  lots: Lot[]
  lives?: string
  models: Model[]
  reports: Report[]
}
/** Whose work something is, as its file says (internal/clients/homes/credit.go). */
export type Credit = { what?: string; by?: string; at?: string; license?: string; changed?: string; with?: string[]; accuracy?: string }
type Point = [number, number]
/** A spot that somebody has, or that Exoverse put a home on. lot and outline: in feet around `at`, with north up. */
export type Lot = {
  id: string; who?: string; name?: string; since: number; at: { lat: number; lon: number }; address?: string; town?: string; lot?: Point[]; square_feet?: number
  home?: { id: string; name: string; made: { by?: string; credit: Credit }; outline: Point[]; model?: string; state?: State }
  /** Homes of theirs that were taken off the street. */ barred?: { id: string; name: string; why?: string }[]
}
/** Nobody looked at it yet, the street sees it, or it was taken out. */
export type State = 'waiting' | 'in' | 'out'
export type Model = { id: string; state: State; who?: string; by?: string; came: number; faces: number; bytes: number; size: [number, number, number]; /** How long one that is out can come back. */ until?: number; home?: string; lot?: string; credit: Credit }
/** Something that Exoverse stands somewhere for everybody. draw: what the game draws it from, if that is a file. */
export type Work = {
  id: string; kind: 'landmark' | 'building' | 'capitol' | 'added'; name: string; near?: string; at?: { lat: number; lon: number }; turn?: number
  /** Another model stands there than ours, or nothing does. */ state?: 'new' | 'away'
  /** The story needs it as it is. */ stays?: boolean
  draw?: unknown; model?: string; faces?: number; bytes?: number; size?: [number, number, number]; credit: Credit; by?: string; since?: number
}
/** A model of a real building that a player brought for everybody. near: the town. work: what it goes by since it was let in, for as long as it stands. */
export type Building = {
  id: string; state: 'waiting' | 'in' | 'back'; who?: string; by?: string; name: string; near?: string; at: { lat: number; lon: number }; turn: number
  model?: string; faces?: number; bytes?: number; size?: [number, number, number]; credit: Credit; came: number; why?: string; work?: string
  /** How many of theirs were let in, and sent back. */ before: [number, number]
}
/** How much of a list comes at once. */
export const PAGE = 50

export async function call<T = void>(method: 'GET' | 'POST', path: string, body?: unknown): Promise<T> {
  let r: Response
  try {
    // Access sends whoever was in for too long to sign in again, and that page is no answer to anything here
    r = await fetch(path, { method, redirect: 'manual', headers: body === undefined ? undefined : { 'Content-Type': 'application/json' }, body: body === undefined ? undefined : JSON.stringify(body) })
  } catch {
    throw new Error('The server doesn’t answer. Try again in a moment')
  }
  if (r.type === 'opaqueredirect') throw new Error('Cloudflare would like you to sign in again. Load this page anew')
  if (r.status === 204) return undefined as T
  const got = await r.json().catch(() => null) as (T & { error?: string }) | null
  if (!r.ok || !got) throw new Error(got?.error ?? 'Something broke. Load this page anew')
  return got
}
