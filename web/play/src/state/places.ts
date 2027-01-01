/** Where one can go: places worth a look, and those someone kept. */
import { useSyncExternalStore } from 'react'
import type { Where } from '@/rules/base/answers'
import { load, save } from '@/engine/base/storage'

/** Hills, water and streets that are fun to drive. All of them are public and famous. */
export const FAMOUS: { name: string; say: string; lat: number; lon: number }[] = [
  { name: 'Salt Lake Temple', say: 'Six granite spires on Temple Square', lat: 40.7704, lon: -111.8919 },
  { name: 'Utah State Capitol', say: 'On its hill above downtown Salt Lake City', lat: 40.7774, lon: -111.8882 },
  { name: 'San Francisco', say: 'Crooked Lombard Street, and hills all around it', lat: 37.8021, lon: -122.4187 },
  { name: 'Manhattan', say: 'Broadway at Times Square', lat: 40.758, lon: -73.9855 },
  { name: 'Yosemite Valley', say: 'Between walls of granite', lat: 37.7456, lon: -119.5936 },
  { name: 'Grand Canyon', say: 'The village on the south rim', lat: 36.0573, lon: -112.1387 },
  { name: 'Monaco', say: 'The street circuit by the harbor', lat: 43.7347, lon: 7.4206 },
  { name: 'Paris', say: 'At the Eiffel Tower', lat: 48.8604, lon: 2.2915 },
  { name: 'Rome', say: 'Around the Colosseum', lat: 41.8902, lon: 12.4922 },
  { name: 'London', say: 'Westminster, by the river', lat: 51.5007, lon: -0.1246 },
  { name: 'Zermatt', say: 'Under the Matterhorn', lat: 46.0207, lon: 7.7491 },
  { name: 'Tokyo', say: 'The crossing at Shibuya', lat: 35.6595, lon: 139.7005 },
  { name: 'Rio de Janeiro', say: 'Along Copacabana', lat: -22.9711, lon: -43.1822 },
  { name: 'Sydney', say: 'By the opera house', lat: -33.8587, lon: 151.214 },
  { name: 'Giza', say: 'Three pyramids in the sand', lat: 29.9745, lon: 31.1385 },
  { name: 'Stonehenge', say: 'Nobody knows, and it is fine', lat: 51.1783, lon: -1.8255 },
  { name: 'Golden Gate', say: 'The bridge, from the San Francisco side', lat: 37.8083, lon: -122.4735 },
  { name: 'Liberty Island', say: 'The lady with the torch', lat: 40.6886, lon: -74.0437 },
  { name: 'Christ the Redeemer', say: 'On his mountain over Rio', lat: -22.9519, lon: -43.2098 },
  { name: 'Tokyo Tower', say: 'Red, white and 1,092 feet tall', lat: 35.6572, lon: 139.7455 },
]
export type Kept = { name: string; at: Where }
/** What another page wants to have shown on the map, for when that opens. */
let wanted: { name: string; lat: number; lon: number } | null = null
export const look = (at: typeof wanted) => void (wanted = at)
export const looked = () => { const at = wanted; wanted = null; return at }
const KEY = 'house:places'
let kept = load<Kept[]>(KEY, localStorage) ?? []
const listeners = new Set<() => void>()
const put = (all: Kept[]) => {
  kept = all
  save(KEY, kept, localStorage)
  listeners.forEach((l) => l())
}
export const keep = (name: string, at: Where) => put([...kept.filter((k) => k.name !== name), { name, at }])
export const forget = (name: string) => put(kept.filter((k) => k.name !== name))
export const usePlaces = () => useSyncExternalStore((l) => (listeners.add(l), () => void listeners.delete(l)), () => kept)
