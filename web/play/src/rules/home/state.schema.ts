/** Checks what devices are said to do, and what other systems send. */
import { z } from '../base/zod'
import { DEVICES } from './plan'

export const STATE = z.strictObject({
  online: z.boolean(),
  on: z.boolean(),
  level: z.number().min(0).max(100),
  color: z.union([z.strictObject({ kelvin: z.number().min(1000).max(12000) }), z.strictObject({ hue: z.number().min(0).max(360), saturation: z.number().min(0).max(100) })]),
  temperature: z.number(),
  humidity: z.number().min(0).max(100),
  target: z.number(),
  mode: z.enum(['heat', 'cool', 'auto', 'off']),
  occupied: z.boolean(),
  lock: z.enum(['open', 'in', 'out', 'shut']),
  volume: z.number().min(0).max(100),
  battery: z.number().min(0).max(100),
  load: z.number().min(0).max(1000),
}).partial()
/** What a page may ask for; the rest of a state is only ever reported. */
export const WANTED = STATE.pick({ on: true, level: true, color: true, target: true, mode: true, lock: true, volume: true })
export const deviceId = z.string().refine((id) => DEVICES.some((d) => d.id === id), 'unknown device')

export const INCOMING = z.strictObject({
  /** What happened, in a word: ring, motion, delivery. */
  type: z.string().min(1).max(60),
  text: z.string().max(500).optional(),
  /** The sender's own id for it, so that sending it twice does nothing twice. */
  id: z.string().min(1).max(200).optional(),
  /** What some devices are doing now. This reports; it switches nothing. */
  devices: z.record(deviceId, STATE).optional(),
  /** Something to do about it. */
  followup: z.strictObject({ text: z.string().min(1).max(4000), room: z.string().max(60).optional() }).optional(),
})
