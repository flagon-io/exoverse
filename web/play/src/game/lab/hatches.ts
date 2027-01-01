/** The hatches of housemates and of whoever gave one a key, where each of them has put theirs. Shut: a lab is for whoever it belongs to. */
import * as T from 'three'
import { turned } from '@/rules/home/house'
import type { Item } from '@/rules/home/layout'
import type { Placed } from '@/rules/story/story'
import { downOf, type Eyes } from '@/scene/homes/around'
import { buildHatch, type Hatch } from './hatchgate'
import { me } from '@/state/me'
import type { Neighborhood } from '@/scene/earth/neighborhood'
import { people, watchPeople } from '@/state/people'

const SEEN = 260 // feet: past that nobody makes out a lid in the grass
type Theirs = { name: string; is: Hatch; at: Placed }

export function startHatches(scene: T.Object3D, hood: Neighborhood, items: Item[]) {
  const all = new Map<string, Theirs>()
  let [look, near] = [0, '']
  const drop = (id: string) => { all.get(id)?.is.dispose(); all.delete(id) }
  /** Where all of them are by now: the land under them moves on as one walks. */
  function gather(eyes: Eyes) {
    const own = downOf(hood, items)
    const there = new Set<string>()
    const taken = own ? [[own.x, own.z]] : []
    for (const p of people()) {
      const h = p.home?.hatch
      if (!h || !p.home || p.id === me()?.id) continue
      const spot = p.home.first ? hood.home() : (([x, z]) => ({ x, z, turn: 0 }))(hood.scene(p.home.at))
      const [x, z] = turned(spot.x, spot.z, spot.turn, [h.x, h.z])
      // two who live together each have their own, and one lid is enough where they put them on top of each other
      if (Math.hypot(x - eyes.x, z - eyes.z) > SEEN || taken.some(([u, v]) => Math.hypot(u - x, v - z) < 4)) continue
      taken.push([x, z])
      there.add(p.id)
      let t = all.get(p.id)
      if (!t) {
        t = { name: p.name, is: buildHatch(hood), at: h }
        scene.add(t.is.root)
        all.set(p.id, t)
      }
      t.name = p.name
      t.is.put((t.at = { ...h, x, z, turn: h.turn + spot.turn }))
    }
    for (const id of [...all.keys()]) if (!there.has(id)) drop(id)
  }
  const stop = watchPeople(() => (look = 0))
  return {
    tick(eyes: Eyes, seconds: number) {
      if ((look -= seconds) > 0) return
      look = 0.5
      gather(eyes)
      near = !eyes.afoot ? '' : ([...all.values()].find((t) => Math.hypot(t.at.x - eyes.x, t.at.z - eyes.z) < 4 && Math.abs(eyes.y - t.at.y - 5) < 3)?.name ?? '')
    },
    hint: () => (near ? { say: `The hatch of ${near}`, hint: 'Only they can open it' } : null),
    shift([x, z]: readonly [number, number]) { for (const t of all.values()) t.is.put((t.at = { ...t.at, x: t.at.x - x, z: t.at.z - z })) },
    dispose() { stop(); for (const id of [...all.keys()]) drop(id) },
  }
}
