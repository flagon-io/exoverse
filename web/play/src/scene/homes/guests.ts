/**
 * Houses one can go into. From down the street a house is a sketch; whoever comes close to one gets all of it, with the rooms that
 * indoors.ts works out for it, in the same place and the same paint. The sketch steps aside for as long as somebody is near.
 */
import * as T from 'three'
import { compile } from '@/rules/home/craft'
import { addDoors } from '@/rules/home/doors'
import { type House, raise, turned } from '@/rules/home/house'
import { indoorsOf } from '@/rules/home/indoors'
import { original } from '@/rules/home/layout'
import type { Point } from '@/rules/home/plan'
import { dice, rough } from '@/rules/base/rough'
import type { Building, Road } from '@/rules/earth/tile'
import type { Spot } from '@/rules/play/walk'
import { buildModel, type Model } from './model'
import type { Share } from '@/scene/earth/sketch'
import type { Theme } from '@/engine/paint/solid'
import { CLOTHS, FRONTS, HOUSE, type Paints, pick } from '@/engine/paint/tints'

export type Guest = { house: House; model: Model; spot: Spot; /** Where the sketch of it stands on the land, which it keeps to. */ foot: Point; half: number; deep: number }

/** The inside and outside of a house on the map, or null for one that has no room in it. */
export async function guestOf(b: Building, roads: Road[], theme: Theme, { wall, roof }: Paints): Promise<Guest | null> {
  const r = rough(b, roads)
  // three or four colors that a household has settled on
  const roll = dice(b.id + 5)
  const cloth = Array.from({ length: 4 }, () => CLOTHS[Math.floor(roll() * CLOTHS.length)])
  const inside = indoorsOf(b, r, { wall, roof, trim: HOUSE.trim, door: pick(FRONTS, b.id + 2), cloth })
  if (!inside) return null
  const house = raise(compile(inside.craft), `in ${b.id}.`)
  const model = await buildModel(house, theme, {})
  addDoors(house)
  await model.moveIn(original(house.plan))
  await model.light()
  model.within(true)
  model.spread(0)
  const { x, z } = r.garage ?? r.door!
  return { house, model, spot: inside.spot, foot: [x, z], half: inside.half, deep: inside.deep }
}

/** Takes the sketch of one house out of the mesh it shares with its neighbors, or puts it back. */
export function hide(share: Share, [mesh, ink]: T.Object3D[], on: boolean) {
  for (const [o, [from, to]] of [[mesh, share.faces], [ink, share.lines]] as [T.Mesh, [number, number]][]) {
    const at = o.geometry.getAttribute('position') as T.BufferAttribute
    const kept: Map<number, Float32Array> = (o.userData.kept ??= new Map())
    const all = at.array as Float32Array
    const was = kept.get(from)
    if (on === !!was) continue
    if (on) {
      kept.set(from, all.slice(from, to))
      all.fill(0, from, to) // all of its corners in one spot, which nothing is drawn of
    } else {
      all.set(was!, from)
      kept.delete(from)
    }
    at.addUpdateRange(from, to - from)
    at.needsUpdate = true
  }
}
/** How far a spot is from a house, on the plan of its tile. */
export const farFrom = (g: Pick<Guest, 'spot' | 'half' | 'deep'>, x: number, z: number) => {
  const [u, v] = turned(0, 0, -g.spot.turn, [x - g.spot.x, z - g.spot.z])
  return Math.hypot(Math.max(0, Math.abs(u) - g.half), Math.max(0, Math.abs(v) - g.deep))
}
