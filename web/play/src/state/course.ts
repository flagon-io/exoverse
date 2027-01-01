/** Where somebody means to fly, picked on the chart while they still stand on some ground. The ship takes it over once it is out there. It is only a wish, so it stays in this browser. */
import { useSyncExternalStore } from 'react'
import { once } from '@/engine/base/once'
import { load, save } from '@/engine/base/storage'
import { type BodyId, bodyNamed } from '@/rules/space/planets'

const KEY = 'house:course'
const own = once('course', () => ({ id: load<BodyId>(KEY, localStorage), listeners: new Set<() => void>() }))
export const planned = () => (own.id && bodyNamed(own.id) ? own.id : null)
/** Plans a trip, or none. */
export function plan(id: BodyId | null) {
  own.id = id
  save(KEY, id, localStorage)
  own.listeners.forEach((l) => l())
}
export const usePlanned = () => useSyncExternalStore((l) => (own.listeners.add(l), () => void own.listeners.delete(l)), planned, () => null)

// ---------- from the map of the earth to the chart, and back ----------
type Spot = { lat: number; lon: number }
/** The steps past the sky: STEPS in scene/space/chart.ts. */
type Step = 'ball' | 'sun' | 'stars' | 'galaxy' | 'many'
let crossed: { to: 'sky' | 'earth'; over: Spot; step?: Step; when: number } | null = null
/** Zooming out of one goes on in the other, over the same spot of the earth. step: how far off somebody wants to be. */
export const cross = (to: 'sky' | 'earth', over: Spot, step?: Step) => void (crossed = { to, over, step, when: performance.now() })
/** The spot that somebody has just come over from, if they have. */
export const cameOver = (to: 'sky' | 'earth') => (crossed?.to === to && performance.now() - crossed.when < 1500 ? crossed : null)
