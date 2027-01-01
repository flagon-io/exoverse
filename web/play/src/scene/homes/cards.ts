/**
 * The little pictures of homes, for a list of them. One takes about a twentieth of a second, so they are drawn right here, one after the other
 * with a breath in between. Workers were slower: starting one took longer than all of the drawing.
 */
import { raise } from '@/rules/home/house'
import type { Plan } from '@/rules/home/plan'
import { littleCard } from './little'

const BREATH = 120 // ms of drawing, before the page gets a turn
let last: Promise<void> = Promise.resolve()
let since = -Infinity
/** The picture of a home, as something an img can show. Whoever asked lets go of it. */
export const card = (plan: Plan) => new Promise<string | null>((done, no) => {
  last = last.then(async () => {
    const now = performance.now()
    if (now - since > BREATH) { await new Promise((r) => setTimeout(r)); since = performance.now() }
    try { littleCard(raise(plan, 'draft.')).then(done, no) } catch (e) { no(e as Error) }
  })
})

const drawn = new Map<string, { of: string; url: string | null }>()
/** The one that was drawn already, since the page was opened, of whatever version. */
export const cardOf = (id: string) => drawn.get(id)
/** Draws one and keeps it. Another version of the same home takes its place. */
export async function keptCard(id: string, of: string, plan: () => Promise<Plan>) {
  const url = await card(await plan())
  const old = drawn.get(id)?.url
  if (old) URL.revokeObjectURL(old)
  drawn.set(id, { of, url })
  return url
}
