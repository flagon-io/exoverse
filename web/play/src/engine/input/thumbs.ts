/** Whether this is played with thumbs, and which buttons the hints on the screen ask for right now. */
import { useSyncExternalStore } from 'react'
import { type Knob, stands, type Way } from '@/rules/base/thumb'
import { useHud } from '@/state/game'

const only = typeof window === 'undefined' ? null : matchMedia('(hover: none)')
export const useThumbs = () => useSyncExternalStore((l) => (only?.addEventListener('change', l), () => only?.removeEventListener('change', l)), () => !!only?.matches, () => false)
export const useWay = (): Way => { const { driving, space, lift } = useHud(); return lift ? 'air' : space ? 'space' : driving !== null ? 'car' : 'foot' }

const asked = new Set<Knob[]>()
const none: Knob[] = []
let all = none
const listeners = new Set<() => void>()
const tell = () => { all = [...new Map([...asked].flat().map((k) => [k.code, k])).values()]; listeners.forEach((l) => l()) }
/** Has these at hand for as long as a hint names them. Returns how to put them away again. */
export function asksFor(knobs: Knob[]) {
  asked.add(knobs)
  tell()
  return () => { asked.delete(knobs); tell() }
}
/** Those that are not there anyway. */
export const useAsked = (way: Way) => useSyncExternalStore((l) => (listeners.add(l), () => void listeners.delete(l)), () => all, () => none).filter((k) => !stands(k.code, way))
