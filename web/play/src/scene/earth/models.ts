/** The landmarks that are models: content/landmarks/<id>/, made by tools/landmark.ts. Each is fetched only by whoever comes near it. */
import { type Part, readGlb } from '@/rules/base/glb'
import type { Mark } from '@/rules/earth/landmarks'
import type { Added, Work } from '@/rules/earth/modeled'
import chrysler from '../../../../../content/landmarks/chrysler/landmark.json'
import liberty from '../../../../../content/landmarks/liberty/landmark.json'

/** ink: at how many degrees between two faces there is a line. Without it there are none, as on a figure that is all folds. */
const MODELS: Partial<Record<Mark, { at: URL; ink?: number; is: { added: Added; credit: Work } }>> = {
  chrysler: { at: new URL('../../../../../content/landmarks/chrysler/model.glb', import.meta.url), ink: chrysler.ink, is: chrysler },
  liberty: { at: new URL('../../../../../content/landmarks/liberty/model.glb', import.meta.url), is: liberty },
}
const known = new Map<Mark, Promise<Part[]>>()

/** Who made the model of a landmark, and who brought it here. */
export const madeBy = (id: Mark) => MODELS[id]?.is

export async function modelOf(id: Mark): Promise<{ parts: Part[]; ink?: number } | null> {
  const model = MODELS[id]
  if (!model) return null
  let parts = known.get(id)
  if (!parts) {
    parts = fetch(model.at).then(async (r) => {
      if (!r.ok) throw new Error(`the model of ${id} answered ${r.status}`)
      return readGlb(new Uint8Array(await r.arrayBuffer()))
    })
    known.set(id, parts)
    // whoever asks again gets another try
    parts.catch(() => known.delete(id))
  }
  return { parts: await parts, ink: model.ink }
}
