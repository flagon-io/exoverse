/** What grows and walks on the worlds nobody has been to, and what there is to be found: each with a name, a look and a price for whoever sees it first. */
import type { Body } from './planets'
import { hex, isMade, madeBody } from './systems'
import { wide } from './deep'
import { dice } from '../base/rough'

export const PLANTS = ['cap', 'frond', 'bulb', 'spike', 'fan', 'coil'] as const
export type Plant = { id: string; name: string; form: (typeof PLANTS)[number]; stem: string; leaf: string; spot: string; /** Feet. */ tall: number; /** How much of it there is, from 0 to 1. */ many: number }
export type Beast = { id: string; name: string; skin: string; belly: string; spot: string; legs: 2 | 4 | 6; /** Feet at the shoulder. */ tall: number; neck: number; horns: 0 | 1 | 2; ears: boolean; /** Runs from people, or up to them. */ shy: boolean; pace: number }
const [KIND_OF, FORMS] = [
  ['Wobble', 'Moon', 'Sugar', 'Thunder', 'Velvet', 'Lazy', 'Midnight', 'Copper', 'Giggle', 'Glass', 'Old', 'Humming', 'Peppered', 'Sleepy', 'Royal', 'Crooked'],
  { cap: ['cap', 'button', 'parasol'], frond: ['palm', 'plume', 'broom'], bulb: ['bulb', 'lantern', 'berry'], spike: ['spike', 'thorn', 'needle'], fan: ['fan', 'shell', 'sail'], coil: ['coil', 'curl', 'spring'] },
]
const BEASTS = ['hopper', 'strider', 'snuffler', 'nibbler', 'loper', 'trundler', 'gawker', 'moocher']
const pick = <V>(all: readonly V[], roll: number) => all[Math.min(all.length - 1, Math.floor(roll * all.length))]

const kept = new Map<string, { plants: Plant[]; beasts: Beast[] }>()
/** All that lives on a body. Always the same. */
export function lifeOf(b: Body): { plants: Plant[]; beasts: Beast[] } {
  if (!b.world?.green || !isMade(b.id)) return { plants: [], beasts: [] }
  const old = kept.get(b.id)
  if (old) return old
  const { green, kind } = b.world
  const seed = (by: number) => [...b.id].reduce((a, c) => (a * by + c.charCodeAt(0)) % 2_147_483_647, 5)
  // there are more worlds with an address than one number can tell apart
  const roll = b.id.includes('-') ? wide(seed(131), seed(137), seed(139), 5) : dice(seed(131))
  const hue = roll() * 360
  const forms = [...PLANTS].map((f) => [f, roll() + (kind === 'crystal' && f === 'spike' ? -1 : 0) + (kind === 'desert' && f === 'bulb' ? -0.5 : 0)] as const).sort((p, q) => p[1] - q[1]).map(([f]) => f)
  const plants = forms.slice(0, green > 0.6 ? 4 : green > 0.2 ? 3 : green > 0.06 ? 1 : 0).map((form, i): Plant => {
    const h = hue + i * 95 + roll() * 40
    return { id: `${b.id}/p${i}`, name: `${pick(KIND_OF, roll())}${pick(FORMS[form], roll())}`, form, stem: hex(h + 150, 0.3, 0.42 + roll() * 0.3), leaf: hex(h, 0.62, 0.5 + roll() * 0.16), spot: hex(h + 40, 0.75, 0.78), tall: i ? 1.6 + roll() * 5 : 9 + roll() * 19, many: green * (i ? 0.5 + roll() * 0.5 : 0.35) }
  })
  const beasts = Array.from({ length: green > 0.6 ? 2 + +(roll() < 0.4) : green > 0.25 ? 1 : 0 }, (_, i): Beast => {
    const h = roll() * 360
    return { id: `${b.id}/b${i}`, name: `${pick(KIND_OF, roll())} ${pick(BEASTS, roll())}`, skin: hex(h, 0.5, 0.48 + roll() * 0.2), belly: hex(h + 25, 0.5, 0.82), spot: hex(h + 170, 0.6, 0.5), legs: pick([2, 4, 4, 6] as const, roll()), tall: 1.4 + roll() ** 2 * 7, neck: roll() < 0.3 ? 1.2 + roll() * 1.4 : 0.3 + roll() * 0.4, horns: pick([0, 0, 1, 2] as const, roll()), ears: roll() < 0.6, shy: roll() < 0.55, pace: 5 + roll() * 9 }
  })
  const life = { plants, beasts }
  if (kept.size > 60) kept.clear()
  kept.set(b.id, life)
  return life
}

export type Find = { id: string; name: string; what: 'world' | 'plant' | 'beast'; worth: number }
/** Everything there is to find on a body, itself first. */
export const findsOn = (b: Body): Find[] => {
  const { plants, beasts } = lifeOf(b)
  return [{ id: b.id, name: b.name, what: 'world', worth: 150 }, ...plants.map((p) => ({ id: p.id, name: p.name, what: 'plant' as const, worth: 40 })), ...beasts.map((p) => ({ id: p.id, name: p.name, what: 'beast' as const, worth: 120 }))]
}
/** Something to find by its id, if there is such a thing. Stars are no find by themselves: one has to go down somewhere. */
export function findOf(id: string): Find | null {
  const b = madeBody(id.split('/')[0])
  return b?.world ? (findsOn(b).find((f) => f.id === id) ?? null) : null
}
/** Extra for whoever has found the last thing on a world. */
export const ALL_OF_IT = 400
