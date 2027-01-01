/**
 * The model that somebody put around their home. The rooms, doors and windows are ours and stay as they are; what the model covers of the
 * house that is drawn for it (its roof, gables, gutters and boards) isn't drawn, and the model has a hole wherever a door or a window is.
 */
import * as T from 'three'
import { type Part, readGlb } from '@/rules/base/glb'
import { carved, type Drawn, type Hole, placed, room } from '@/rules/home/outer/carve'
import { type House, inside } from '@/rules/home/house'
import type { Point } from '@/rules/home/plan'
import type { Corner, Solid } from '@/engine/paint/solid'

const KEPT = 24 // more than ever stand around somebody
const known = new Map<string, Promise<Part[] | null>>()
/** The parts of a model by its fingerprint, or null if there is no such model any more: then one sees the house as it is drawn. */
export function partsOf(id: string): Promise<Part[] | null> {
  let parts = known.get(id)
  if (parts) known.delete(id)
  else {
    parts = fetch(`/api/models/${id}`).then(async (r) => {
      if (r.status === 404 || r.status === 410) return null
      if (!r.ok) throw new Error(`the model of a home answered ${r.status}`)
      return readGlb(new Uint8Array(await r.arrayBuffer()))
    }).catch((e: unknown) => {
      // whoever asks again gets another try
      known.delete(id)
      console.error(e)
      return null
    })
  }
  known.set(id, parts)
  if (known.size > KEPT) known.delete(known.keys().next().value!)
  return parts
}

/** Shows a model under a name of its own before any server has it. */
export function lay(id: string, file: Uint8Array) { known.set(id, Promise.resolve(readGlb(file))) }
export const forget = (id: string) => void known.delete(id)

export type Outer = { drawn: Drawn[]; holes: Hole[] }
/** What stays standing beside a model: a shed, and what has posts of its own. */
const APART = /^(shed|gazebo|deck|porch)/
/** The house as it is drawn inside of its model, and what is left of that. Without a model it is the house, and nothing. */
export async function dressed(house: House): Promise<{ house: House; outer: Outer | null }> {
  const { model } = house.HOUSE
  const parts = model && (await partsOf(model.id))
  return parts ? inModel(house, placed(parts, model)) : { house, outer: null }
}
export function inModel(house: House, parts: Part[]): { house: House; outer: Outer } {
  const { prisms, holes } = room(house, parts)
  const shed = house.SITE.shed
  const ROOFS = house.ROOFS.filter((r) => APART.test(r.name))
  const GABLES = house.GABLES.filter(([line]) => shed.length > 0 && line.every(([x, z]) => inside(shed, x, z) || shed.some(([u, v]) => Math.hypot(u - x, v - z) < 3)))
  const { gutters: _, pipes: _p, facings: _f, framed: _r, panes: _n, trims, ...rest } = house.HOUSE
  const porch = ROOFS.some((r) => r.name.startsWith('porch'))
  return { house: { ...house, ROOFS, GABLES, HOUSE: { ...rest, infill: [], ...(porch && { trims }) } }, outer: { drawn: carved(parts, prisms), holes } }
}

/** Draws it: its faces, its ink, and boards from each of our openings out to where the model begins. */
export function drawOuter(s: Solid, { drawn, holes }: Outer, trim: T.Color) {
  for (const { color, faces, ink } of drawn) {
    const paint = new T.Color(color)
    const corners: Corner[] = []
    for (let i = 0; i < faces.length; i += 3) corners.push([faces[i], faces[i + 1], faces[i + 2]])
    s.triangles(corners, paint)
    for (let i = 0; i < ink.length; i += 6) s.line([ink[i], ink[i + 1], ink[i + 2]], [ink[i + 3], ink[i + 4], ink[i + 5]])
  }
  for (const { a, b, out, low, high, deep } of holes) {
    if (!deep) continue
    const l = Math.hypot(b[0] - a[0], b[1] - a[1])
    const [ux, uz] = [(b[0] - a[0]) / l, (b[1] - a[1]) / l]
    const at = (u: number, v: number): Point => [a[0] + ux * u + out[0] * v, a[1] + uz * u + out[1] * v]
    const board = (u0: number, u1: number, y0: number, y1: number) => s.prism([at(u0, -0.02), at(u1, -0.02), at(u1, deep + 0.1), at(u0, deep + 0.1)], y0, y1, trim)
    const wide = 0.24
    board(-wide, 0, low, high + wide)
    board(l, l + wide, low, high + wide)
    board(0, l, high, high + wide)
    board(-wide, l + wide, low - wide, low)
  }
}
