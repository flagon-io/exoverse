/** Building on a house with the tools of craftsman.ts, in the Editor. */
import { type Color, type Group, LineSegments, type Material, Mesh, Plane, Vector3 } from 'three'
import { type Craft, LEVELS } from '@/rules/home/craft'
import type { House } from '@/rules/home/house'
import type { Spot } from '@/rules/play/walk'
import { type Floor, LAYERS, type Plan } from '@/rules/home/plan'
import type { Tone } from '@/rules/home/furniture'
import { type Craftsman, craftsman, type Work } from './craftsman'
import type { Model } from '@/scene/homes/model'
import type { Solid } from '@/engine/paint/solid'
import type { View } from '@/ui/Stack'

/** What one looks at it with. */
export type Bench = Pick<View, 'renderer' | 'scene' | 'camera' | 'controls' | 'draw'>
/** Where the house stands, and what draws it anew. */
export type Site = {
  /** Where the house is in the scene, and how high the land is there. */
  lot: (id: string) => { spot: Spot; high: number; model: Model; house: House } | null
  /** Puts a changed house in the place of the one that stands there. */
  rebuild: (id: string, plan: Plan) => Promise<boolean>
  thing: (name: string, draw: (s: Solid, tone: (k: number) => Color) => void) => Group
  /** The color of a part of some furniture. */
  color: (tone: Tone, shade: (k: number) => Color) => Color
}

/** Above the highest floor of a storey, for cutting its walls. */
export const HEAD_HIGH = 4.3
/** How high the floors of a storey are; where it has none yet, how high they will be. */
export const floorsOf = (house: House, floor: Floor) => { const all = house.ZONES.filter((q) => q.layer === floor).map((q) => q.y); return all.length ? all : [LEVELS[floor]] }
export const EVERYTHING = Object.fromEntries(LAYERS.map((k) => [k, true]))
/** Cuts a model off along some planes, or not at all. all: only what is past every one of them. */
export const slice = (m: Model, planes: Plane[] | null, all = false) => m.root.traverse((o) => {
  if (o instanceof Mesh || o instanceof LineSegments) for (const q of [o.material].flat() as Material[]) Object.assign(q, { clippingPlanes: planes, clipIntersection: all, clipShadows: true })
})

export function workbench(view: () => Bench | null, site: () => Site | null | undefined) {
  type Job = { id: string; work: Work; man: Craftsman | null; craft: Craft; floor: Floor; cut: boolean; timer: number }
  let job: Job | null = null
  /** Shows the house that is being built up to the floor one works on, with its walls cut. */
  function reveal() {
    const v = view()
    const lot = job && site()?.lot(job.id)
    if (!job || !v || !lot) return
    const { up, floor } = { up: job.floor === 'up', floor: Math.max(...floorsOf(lot.house, job.floor)) }
    lot.model.show(job.cut ? { ground: true, base: true, main: job.floor !== 'base', up, roofs: false } : EVERYTHING)
    slice(lot.model, job.cut ? [new Plane(new Vector3(0, -1, 0), lot.high + floor + HEAD_HIGH)] : null)
    v.renderer.shadowMap.needsUpdate = true
    v.draw()
  }
  return {
    craft(id: string, work: Work) {
      const own: Job = { id, work, man: null, craft: work.craft(), floor: 'main', cut: true, timer: 0 }
      job = own
      // the tile it is on may still be on its way
      const begin = () => {
        const [v, on] = [view(), site()]
        if (!v || !on?.lot(id)) return void (own.timer = window.setTimeout(begin, 250))
        own.man = craftsman(v, on, id, work)
        own.man.face()
        own.man.changed()
        reveal()
      }
      begin()
      return () => {
        clearTimeout(own.timer)
        own.man?.stop()
        if (job === own) job = null
        const lot = site()?.lot(id)
        if (lot) {
          lot.model.show(EVERYTHING)
          slice(lot.model, null)
        }
      }
    },
    crafted({ craft, floor, cut }: { craft?: Craft; floor?: Floor; cut?: boolean }) {
      if (!job) return
      Object.assign(job, { ...(floor && { floor }), ...(cut !== undefined && { cut }) })
      const fresh = craft && craft !== job.craft
      if (craft) job.craft = craft
      job.man?.changed()
      if (fresh && job.man) void job.man.raise(craft).then((done) => done && reveal(), (e: Error) => console.error(e))
      else reveal()
    },
  }
}
