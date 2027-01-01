/**
 * Stand-ins: a real hotel, church or school becomes one of ours. For every kind there are a few that differ in shape, each of them one
 * line: what it is for, what it is called, what is built onto the plain house (PARTS in scene/homes/standin.ts), and where it fits. Which
 * one a building gets follows from what the map knows, and then from its number, so it is the same one for everybody and always; and never
 * the same as the closest other one of its kind, if there is a choice.
 *
 * To add one: a line. Nothing here has a name or an emblem of anybody, and what people believe in is no joke.
 */
import { dice } from '../base/rough'
import type { Building } from './tile'
import type { Town } from '../home/townhouse'

export type Part =
  /** Over the door: a canopy with lamps, a plain slab, columns with a gable, steps up to it. */ | 'canopy' | 'slab' | 'portico' | 'steps'
  /** On the roof or beside it. */ | 'clock' | 'steeple' | 'campanile' | 'dome' | 'domes' | 'minaret' | 'gable' | 'eaves' | 'tiers' | 'sawtooth' | 'vault' | 'lantern' | 'battlements' | 'turrets' | 'flags' | 'helipad'
  /** On its front. */ | 'marquee' | 'gallery' | 'bays' | 'arches' | 'glass' | 'decks' | 'rose' | 'gate' | 'blade' | 'letters' | 'pole'
export type Standin = { of: string[]; id: string; parts: Part[]; /** What it says on it, if it says anything. */ says?: string; when?: { floors?: [least: number, most: number]; size?: [least: number, most: number]; looks?: string[] } }
const TOWN = ['rome', 'paris', 'london', 'central', 'south', 'dutch', 'newyork']
const FAR = Infinity
export const STANDINS: Standin[] = [
  // ---------- hotels, which have a name of ours: see OURS and names.ts ----------
  { of: ['hotel'], id: 'grand', parts: ['canopy', 'flags', 'letters'], when: { floors: [3, 30] } },
  { of: ['hotel'], id: 'business', parts: ['glass', 'slab', 'letters'], when: { floors: [4, FAR] } },
  { of: ['hotel'], id: 'motel', parts: ['gallery', 'pole'], when: { floors: [1, 2], looks: ['american', ''] } },
  { of: ['hotel'], id: 'roadside', parts: ['portico', 'pole'], when: { floors: [1, 4], looks: ['american', ''] } },
  { of: ['hotel'], id: 'guesthouse', parts: ['gable', 'blade'], when: { floors: [1, 4], size: [0, 3500] } },
  { of: ['hotel'], id: 'hostel', parts: ['slab', 'blade', 'flags'], when: { floors: [2, 7] } },
  // ---------- worship ----------
  { of: ['church'], id: 'steeple', parts: ['gable', 'steeple', 'rose'], when: { looks: ['london', 'newyork', 'american', 'dutch', 'central', ''] } },
  { of: ['church'], id: 'campanile', parts: ['gable', 'campanile', 'rose'], when: { looks: ['rome', 'south', 'paris'] } },
  { of: ['church'], id: 'domed', parts: ['portico', 'dome', 'lantern'], when: { size: [6000, FAR] } },
  { of: ['church'], id: 'chapel', parts: ['gable', 'arches'], when: { size: [0, 9000] } },
  { of: ['mosque'], id: 'one dome', parts: ['dome', 'minaret', 'arches'] }, { of: ['mosque'], id: 'many domes', parts: ['domes', 'minaret', 'portico'], when: { size: [5000, FAR] } },
  { of: ['synagogue'], id: 'arched', parts: ['arches', 'gable'] }, { of: ['synagogue'], id: 'domed', parts: ['dome', 'arches', 'steps'] },
  { of: ['temple', 'shrine'], id: 'wide eaves', parts: ['eaves', 'steps'] }, { of: ['temple', 'shrine'], id: 'two roofs', parts: ['tiers', 'steps'] },
  // ---------- everybody's ----------
  { of: ['civic'], id: 'town hall', parts: ['clock', 'arches', 'flags'] }, { of: ['civic'], id: 'columns', parts: ['portico', 'steps', 'flags'] }, { of: ['civic'], id: 'counter', parts: ['slab', 'glass'], when: { floors: [2, FAR] } },
  { of: ['school'], id: 'old school', parts: ['lantern', 'gable', 'steps'], when: { floors: [1, 6] } }, { of: ['school'], id: 'long school', parts: ['slab', 'flags', 'arches'] }, { of: ['school'], id: 'sawtooth school', parts: ['sawtooth', 'slab'], when: { floors: [1, 2] } },
  { of: ['university'], id: 'columns', parts: ['portico', 'steps', 'dome'] }, { of: ['university'], id: 'clock tower', parts: ['clock', 'arches'] },
  { of: ['hospital'], id: 'ward', parts: ['slab', 'letters', 'helipad'], says: 'HOSPITAL', when: { floors: [3, FAR] } }, { of: ['hospital'], id: 'clinic', parts: ['canopy', 'letters'], says: 'HOSPITAL' }, { of: ['hospital'], id: 'glass clinic', parts: ['glass', 'slab', 'letters'], says: 'HOSPITAL' },
  { of: ['museum'], id: 'temple of things', parts: ['portico', 'steps', 'lantern'] }, { of: ['museum'], id: 'the vault', parts: ['vault', 'glass'] }, { of: ['museum'], id: 'palace', parts: ['arches', 'flags', 'dome'] },
  { of: ['theater'], id: 'marquee', parts: ['marquee', 'blade'] }, { of: ['theater'], id: 'playhouse', parts: ['portico', 'marquee'] }, { of: ['theater'], id: 'the shell', parts: ['vault', 'marquee'], when: { size: [8000, FAR] } },
  { of: ['station'], id: 'train shed', parts: ['vault', 'clock'] }, { of: ['station'], id: 'arches', parts: ['arches', 'clock', 'slab'] }, { of: ['station'], id: 'halt', parts: ['eaves', 'slab'], when: { size: [0, 8000] } },
  // ---------- work ----------
  { of: ['office'], id: 'glass office', parts: ['glass', 'slab'], when: { floors: [3, FAR] } }, { of: ['office'], id: 'old firm', parts: ['steps', 'arches'], when: { looks: TOWN } }, { of: ['office'], id: 'plain office', parts: ['slab'] },
  { of: ['mall'], id: 'atrium', parts: ['vault', 'glass'] }, { of: ['mall'], id: 'big box', parts: ['portico', 'glass'] },
  { of: ['warehouse', 'factory', 'hangar'], id: 'sawtooth', parts: ['sawtooth', 'bays'] }, { of: ['warehouse', 'factory', 'hangar'], id: 'loading docks', parts: ['bays', 'slab'] }, { of: ['warehouse', 'factory', 'hangar'], id: 'long vault', parts: ['vault', 'bays'] },
  { of: ['parking'], id: 'open decks', parts: ['decks', 'letters'], says: 'PARKING' }, { of: ['parking'], id: 'behind bars', parts: ['decks', 'blade'], says: 'PARK' },
  // ---------- old ----------
  { of: ['castle', 'fort'], id: 'four towers', parts: ['battlements', 'turrets', 'gate'] }, { of: ['castle', 'fort'], id: 'walls', parts: ['battlements', 'gate'], when: { size: [0, 6000] } }, { of: ['tower'], id: 'tower', parts: ['battlements'] },
]
/** The kinds that are of cut stone, or of metal, whatever the houses next to them are of. */
export const STONY = new Set(['church', 'castle', 'fort', 'tower', 'museum', 'university', 'civic', 'synagogue', 'mosque', 'monument', 'theater'])

type Named = Building & { is?: string; look?: string }
/** What it stands in for: what the map says, or a whole building that is one hotel. */
export const kindOf = (b: Named) => (b.trade === 'hotel' && b.kind !== 'roof' ? 'hotel' : b.is)
/** The stand-in of every building on a tile that has one, by the number of the building. */
export function standins(buildings: Named[], towns: (Town | undefined)[], size: (b: Building) => number): Map<number, Standin> {
  const out = new Map<number, Standin>()
  const seen: { kind: string; at: readonly [number, number]; id: string; no: number }[] = []
  // by their numbers, so that nothing hangs on the order they came in
  const all = buildings.map((b, i) => ({ b, town: towns[i] })).filter((o) => o.town).sort((p, q) => p.b.id - q.b.id)
  for (const { b, town } of all) {
    const kind = kindOf(b)
    if (!kind) continue
    const [floors, feet] = [town!.floors, size(b)]
    const fits = STANDINS.filter(({ of, when: w }) => of.includes(kind) && (!w?.floors || (floors >= w.floors[0] && floors <= w.floors[1])) && (!w?.size || (feet >= w.size[0] && feet < w.size[1])) && (!w?.looks || w.looks.includes(town!.look)))
    const any = fits.length ? fits : STANDINS.filter(({ of, when }) => of.includes(kind) && !when)
    if (!any.length) continue
    // the shops at the foot of a tower are all in the same tower: see units in tile.ts
    const same = seen.find((o) => Math.floor(o.no / 8) === Math.floor(b.id / 8) && o.kind === kind)
    const again = same && any.find((o) => o.id === same.id)
    if (again) { out.set(b.id, again); continue }
    const at = b.outline[0]
    const [close] = seen.filter((o) => o.kind === kind).map((o) => ({ ...o, far: Math.hypot(o.at[0] - at[0], o.at[1] - at[1]) })).sort((p, q) => p.far - q.far)
    const left = close && close.far < 900 && any.length > 1 ? any.filter((o) => o.id !== close.id) : any
    const mine = left[Math.floor(dice(b.id + 29)() * left.length)]
    out.set(b.id, mine)
    seen.push({ kind, at, id: mine.id, no: b.id })
  }
  return out
}
