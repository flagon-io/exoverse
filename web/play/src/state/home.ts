import { found, spent } from '@/rules/base/early'

/** How long to wait before each new try, in milliseconds. A page gives up after the last one, and a worker goes on at that pace. */
export const PAUSES = [500, 1500, 4000]
/** No longer than this for one try. */
const PATIENCE = 10_000
/** The home could not be fetched. Whoever has drawn one must never get another instead: it would look lost, and what they then do would be placed by the wrong plan. */
export class Unfetched extends Error {}

/** Asks for the home. Null only if the server says that there is none. */
async function ask(): Promise<unknown> {
  const r = await fetch('/api/blueprints/home', { signal: AbortSignal.timeout(PATIENCE) })
  if (r.status === 204) return null
  const home = r.ok ? await r.json() : null
  if (!home?.site || !home.floors) throw new Error(`The server answered ${r.status}`)
  return home
}
/**
 * Brings the home that this world is laid out from, before anything reads it: rules/home/plan.ts looks for it once. Whoever has none gets the
 * starter there. Workers are worlds of their own and have to ask for themselves; ever: they ask until there is an answer.
 */
export async function bringHome(ever = false): Promise<void> {
  // somebody came here from signing in without a new page, and the plan is already read for the harbor there
  if (spent()) return location.reload(), new Promise<void>(() => {})
  for (let i = 0; ; i++) {
    try {
      return found(await ask())
    } catch (e) {
      if (i >= PAUSES.length && !ever) throw new Unfetched(String(e))
      await new Promise((r) => setTimeout(r, PAUSES[Math.min(i, PAUSES.length - 1)]))
    }
  }
}
