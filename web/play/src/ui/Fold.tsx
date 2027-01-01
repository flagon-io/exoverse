/** Lists that fold, for the maps: a head with a sign, a color and how many there are, and what is in it. What is open, turned off or sorted is remembered. */
import { type ReactNode, useSyncExternalStore } from 'react'
import type { Glyph, Show, Sort } from '@/rules/earth/atlas'
import { Dot } from './glyphs'
import { once } from '@/engine/base/once'
import { load, save } from '@/engine/base/storage'
import { Icon } from './icons'

type Ways = { open: string[]; off: string[]; sort: Sort; show: Show }
const KEY = 'house:atlas'
/** What isn't there for fun is only a click away, and off until then. */
const USUAL: Ways = { open: ['quests', 'yours', 'todo', 'beyond:led', 'beyond:been', 'stars:led', 'stars:sun'], off: ['service'], sort: 'near', show: 'places' }
const own = once('folds', () => ({ ways: null as Ways | null, listeners: new Set<() => void>() }))
export const ways = (): Ways => (own.ways ??= { ...USUAL, ...load<Partial<Ways>>(KEY, localStorage) })
const set = (change: Partial<Ways>) => { own.ways = { ...ways(), ...change }; save(KEY, own.ways, localStorage); own.listeners.forEach((l) => l()) }
export const useWays = () => useSyncExternalStore((l) => (own.listeners.add(l), () => void own.listeners.delete(l)), ways, () => USUAL)
const flip = (all: string[], id: string) => (all.includes(id) ? all.filter((o) => o !== id) : [...all, id])
export const sortBy = (sort: Sort) => set({ sort })
export const showOnly = (show: Show) => set({ show })
export const toggle = (what: 'open' | 'off', id: string) => set({ [what]: flip(ways()[what], id) })

/** hides: that it can be taken off the map. forced: it is open for now, whatever somebody has chosen, like while they look for something. */
export function Fold({ id, name, glyph, color, count, note, hides, forced, small, children }: { id: string; name: string; glyph?: Glyph; color: string; count?: number; /** Said behind the name, like how far the closest one is. */ note?: string; hides?: boolean; forced?: boolean; small?: boolean; children: ReactNode }) {
  const { open, off } = useWays()
  const [on, gone] = [forced || open.includes(id), off.includes(id)]
  return (
    <section className="fold" data-small={small || undefined} data-off={gone || undefined}>
      <div>
        <button className="head" aria-expanded={on} onClick={() => toggle('open', id)}>
          {glyph ? <Dot of={glyph} color={gone ? '#8f8aad' : color} size={small ? 22 : 26} /> : <i style={{ background: color }} />}
          <b>{name}</b>
          {note && <em>{note}</em>}
          {count !== undefined && <small>{count}</small>}
        </button>
        {hides && <button className="see" aria-pressed={!gone} aria-label={`${name} on the map`} title={gone ? 'Show on the map' : 'Take off the map'} onClick={() => toggle('off', id)}><Icon of="eye" size={20} /></button>}
      </div>
      {on && children}
    </section>
  )
}
/** The one line there is for whatever somebody hasn't come across. */
export const Unfound = ({ many, why }: { many: number; why?: string }) => (many > 0 ? <p className="unfound">{many.toLocaleString('en-US')} more to find{why ? `, ${why}` : ''}</p> : null)
