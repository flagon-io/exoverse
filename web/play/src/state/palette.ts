/** Colors: which taps are open at the ring in the lab, and what the portal gun is loaded with. A loaded gun shoots either doors or that color. */
import { useSyncExternalStore } from 'react'
import type { Drop, ShadeId } from '@/rules/things/palette'

type Load = { id: ShadeId; /** Whether a click shoots the color, or a door. */ on: boolean }
type State = { glass: readonly Drop[]; load: Load | null }
type Store = { state: State; listeners: Set<() => void> }
const fresh = (): Store => ({ state: { glass: [], load: null }, listeners: new Set() })
const store: Store = process.env.NODE_ENV === 'production' ? fresh() : ((globalThis as { palette_?: Store }).palette_ ??= fresh())
const set = (change: Partial<State>) => { store.state = { ...store.state, ...change }; store.listeners.forEach((l) => l()) }
const hear = (l: () => void) => (store.listeners.add(l), () => void store.listeners.delete(l))

/** Which taps are open, in the order in which they were. They stay open until somebody turns them off, or what they make is no door and pops. */
export const glass = () => store.state.glass
export const useGlass = () => useSyncExternalStore(hear, glass, glass)
export const fill = (next: readonly Drop[]) => set({ glass: next })
/** What is in the gun besides blue, if anything. There is always enough of it. */
export const loaded = () => store.state.load
export const useLoaded = () => useSyncExternalStore(hear, loaded, loaded)
export const load = (id: ShadeId) => set({ load: { id, on: true } })
/** The color that a click shoots right now, or nothing when it shoots doors. */
export const shade = () => (store.state.load?.on ? store.state.load.id : null)
/** From doors to the color and back. Says whether there is anything to turn to. */
export const swap = () => { const l = loaded(); if (l) set({ load: { ...l, on: !l.on } }); return !!l }
export const doors = () => { const l = loaded(); if (l?.on) set({ load: { ...l, on: false } }) }

let catches: ((id: ShadeId, x: number, z: number) => boolean) | null = null
/** The stage in the range catches what is shot at it. Returns how to stop. */
export const onSplash = (f: NonNullable<typeof catches>) => { catches = f; return () => { if (catches === f) catches = null } }
export const caught = (id: ShadeId, x: number, z: number) => !!catches?.(id, x, z)
