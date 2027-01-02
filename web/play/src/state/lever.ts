/** What the lever under a capitol is set to. It starts in the middle every time: whoever was here before has gone somewhere else. */
import { useSyncExternalStore } from 'react'
import { once } from '@/engine/base/once'

export type Aim = { region: string; city: string }
const own = once('lever', () => ({ here: null as string | null, to: null as Aim | null, listeners: new Set<() => void>() }))
const tell = () => own.listeners.forEach((l) => l())
/** Somebody has come to the machine of a region, or has left it. */
export const standsAt = (here: string | null) => (Object.assign(own, { here, to: null }), tell())
export const leverOf = () => own.here
export const leverTo = () => own.to
export const pull = (to: Aim | null) => (Object.assign(own, { to }), tell())
const hear = (l: () => void) => (own.listeners.add(l), () => void own.listeners.delete(l))
export const useLever = () => useSyncExternalStore(hear, leverTo, leverTo)
