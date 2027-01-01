/** Homes drawn by the game's own code, as the Editor shows them. What begins with @ is the game's (web/play/src), and ~ is the console. */
import type { Plan } from '@/rules/home/plan'
import { cardOf, keptCard } from '@/scene/homes/cards'
import { forget, lay } from '@/scene/homes/outer'
import { call } from './api'

/** The plan of a home, with the model around it if it has one. The game would ask for that at an address of its own. done: the model isn't needed any more. */
export async function homeOn(id: string): Promise<{ plan: Plan; done: () => void }> {
  const plan = await call<Plan>('GET', `/api/homes/${id}/plan`)
  const model = plan.house.model?.id
  if (model) {
    const r = await fetch(`/api/models/${model}/file`, { redirect: 'manual' })
    if (r.ok) lay(model, new Uint8Array(await r.arrayBuffer()))
    else delete plan.house.model // it was taken out: then one sees the house
  }
  return { plan, done: () => { if (model) forget(model) } }
}

/** A small picture of a home, for a list. It is kept for as long as the page is open. */
export async function pictureOf(id: string): Promise<string | null> {
  const had = cardOf(id)
  if (had) return had.url
  const { plan, done } = await homeOn(id)
  try { return await keptCard(id, '', async () => plan) } finally { done() }
}
