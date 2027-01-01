/** Checks a layout that comes in over the network. Kept apart so that the page doesn't have to load the checking. */
import { z } from '../base/zod'
import { known } from './furniture'

const key = z.string().regex(/^[\w.-]{1,80}$/)
const at = z.number().min(-200).max(200)
const place = { layer: z.enum(['base', 'main', 'up']), x: at, y: z.number().min(-10).max(40), z: at, turn: z.number().min(-3600).max(3600), look: z.number().int().min(0).max(40).optional() }
const size = z.number().min(0.01).max(40)
const part = z.number().min(-0.5).max(0.5)

export const LAYOUT = z.strictObject({
  moved: z.record(key, z.strictObject({ ...place, w: size.optional(), d: size.optional(), h: size.optional() })),
  removed: z.array(key).max(2000),
  added: z.array(z.strictObject({ ...place, key, name: z.string().max(80).optional(), kind: z.string().max(700).refine(known, 'unknown furniture'), w: size, d: size, h: size, shape: z.array(z.tuple([part, part])).min(3).max(60).optional() })).max(2000),
})
