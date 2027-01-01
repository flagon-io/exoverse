'use client'
/** The outposts everybody has off the earth, as the server knows them, and how one changes one's own. */
import { type Module, type Outpost } from '@/rules/space/outposts'
import type { BodyId } from '@/rules/space/planets'
import { useSyncExternalStore } from 'react'
import { note } from './game'
import { call, onChanged } from './live'
import { recount, settled } from './story'

let state: Outpost[] = []
const listeners = new Set<() => void>()
/** What was changed here and is not on the server yet. */
const waiting = new Map<string, { modules: Module[]; timer: ReturnType<typeof setTimeout> | null }>()
const set = (next: Outpost[]) => {
  state = next.map((o) => { const w = waiting.get(o.site); return w ? { ...o, modules: w.modules } : o })
  listeners.forEach((l) => l())
}
const load = () => call<Outpost[]>('GET', '/api/outposts').then(set, (e: Error) => console.warn('No outposts:', e.message))
let users = 0
let stop = () => {}
function subscribe(l: () => void) {
  listeners.add(l)
  if (!users++) {
    void load()
    stop = onChanged('outposts', () => void load())
  }
  return () => {
    listeners.delete(l)
    if (!--users) stop()
  }
}
export const watchOutposts = subscribe
export const outposts = () => state
const NONE: Outpost[] = []
export const useOutposts = () => useSyncExternalStore(subscribe, outposts, () => NONE)
export const outpostAt = (site: string) => state.find((o) => o.site === site) ?? null

const url = (site: string) => `/api/outposts/${encodeURIComponent(site)}`
export async function claimSite(on: BodyId, lat: number, lon: number, spot: { x: number; z: number }) {
  await settled()
  const made = await call<Outpost>('POST', '/api/outposts', { on, lat, lon, spot })
  set([...state.filter((o) => o.site !== made.site), made])
  return made
}
/** Shows a change at once, and sends it when there has been no other one for a moment. */
export function rebuild(site: string, modules: Module[]) {
  const old = waiting.get(site)
  if (old?.timer) clearTimeout(old.timer)
  const mine = { modules, timer: null as ReturnType<typeof setTimeout> | null }
  waiting.set(site, mine)
  mine.timer = setTimeout(() => {
    mine.timer = null
    // what fails is shown as it was, so that nobody builds on something that isn't there
    // the server takes what it costs, and pays for what it digs up
    void settled().then(() => call('PATCH', url(site), { modules })).then(recount).catch((e: Error) => note(`Not saved: ${e.message}`, 'space')).then(() => {
      if (waiting.get(site) === mine) waiting.delete(site)
      return load()
    })
  }, 500)
  set(state)
}
export const rename = (site: string, name: string) => call('PATCH', url(site), { name })
export const giveBack = (site: string) => call('DELETE', url(site))

const COLORS = ['#35d0c4', '#ff7a45', '#a56bff', '#ffd23f', '#ff5d8f', '#58c14a', '#4f8dff', '#f2f0e6']
/** The color of somebody's flags: always the same, and the first one for whoever hosts the world. */
export const colorOf = (who: string, host: boolean) => (host ? COLORS[0] : COLORS[1 + ([...who].reduce((a, c) => (a * 31 + c.charCodeAt(0)) % 9973, 7) % (COLORS.length - 1))])
