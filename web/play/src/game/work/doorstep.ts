/** What the Heap has sent, in front of one's own door: a pile of boxes, which open one after another. Gus brings them (delivery.ts). */
import * as T from 'three'
import type { Point } from '@/rules/home/plan'
import { atDoor, callOf, SHELF, type Trinket } from '@/rules/things/shop'
import { PILE } from '@/rules/home/errandway'
import { shopping } from '@/rules/story/money'
import { doorstep } from '@/rules/home/placing'
import type { Open } from '@/rules/play/walk'
import { type Eyes, frontOf, lookedAt } from '@/scene/homes/around'
import { startCaller } from '@/scene/people/caller'
import { unbox } from '@/scene/things/decor'
import { startDelivery } from './delivery'
import { note } from '@/state/game'
import type { Neighborhood } from '@/scene/earth/neighborhood'
import type { startSound } from '@/engine/sound/sound'
import { deed, moment, story } from '@/state/story'
import { PARCEL } from '@/scene/things/trinkets'

/** From where one stands in front of the house to the front of it, and a step to the side, so that nobody has to climb over it. */
export function stepOf(hood: Neighborhood): { x: number; y: number; z: number; turn: number; /** Away from the door, for the rest of the pile. */ side: number } {
  const { at, turn } = frontOf(hood)
  return { ...doorstep(at, turn), turn }
}

export function startDoorstep(scene: T.Scene, hood: Neighborhood, sound: ReturnType<typeof startSound>, /** Whether something is in one's hands that has to go somewhere first. */ busy: () => boolean, isOpen: Open, { paper, ink }: { paper: string; ink: string }) {
  const root = new T.Group()
  scene.add(root)
  const boxes = PILE.map(([, y, v, a]) => { const o = hood.thing('parcel', PARCEL); o.position.set(0, y, v); o.rotation.y = a; root.add(o); return o })
  let at: ReturnType<typeof stepOf> | null = null
  const caller = startCaller(scene, sound, hood)
  const gus = startDelivery(scene, hood, sound, isOpen, paper, ink)
  let [look, had, aim, owed] = [0, -1, false, 0]
  /** What stands there: whatever Gus still has in his hands doesn't, whenever it should have been there. */
  const here = () => { const all = atDoor(story(), Math.floor(moment())); return all.slice(0, Math.max(0, all.length - gus.owes())) }
  /** Whether what a quest waits for is in the pile. */
  const wanted = () => { const what = shopping(story()); return !!what && here().some((p) => p.what === what) }
  const step = () => (had > 0 && at ? at : stepOf(hood))
  return {
    where: (): Point[] => (at && wanted() ? [[at.x, at.z]] : []),
    key(code: string): boolean {
      if (caller.key(code) || (!aim && gus.key(code))) return true
      if (code !== 'KeyE' || !aim) return false
      const first = here()[0]
      if (!first || !deed({ do: 'unpack' })) return true
      sound.thump(5)
      aim = false
      if (first.what in SHELF) { unbox(first.what as Trinket); note(`${callOf(first.what)}. ${SHELF[first.what as Trinket].say}`, 'door') }
      else note(`${callOf(first.what)}, in a box for something ten times its size`, 'door')
      look = 0
      return true
    },
    hint(): { say: string; hint: string } | null {
      const said = caller.hint()
      if (said) return said
      const n = here().length
      return aim && n ? { say: n > 1 ? `${n} parcels from the Heap` : 'A parcel from the Heap', hint: `E to open ${n > 1 ? 'one' : 'it'}` } : gus.hint()
    },
    tick(eyes: Eyes, seconds: number) {
      const brought = owed
      gus.tick(eyes, seconds, Math.max(0, had), step)
      owed = gus.owes()
      // the moment it leaves his hands it is one of the pile
      if ((look -= seconds) < 0 || owed < brought) {
        look = 0.5
        const n = here().length
        if (n && (had <= 0 || !at)) at = stepOf(hood)
        // he says so himself, if he was here
        if (had >= 0 && n > had && !gus.here()) { note(n > 1 ? `${n} parcels are at your front door` : 'A parcel is at your front door', 'door'); if (at && Math.hypot(at.x - eyes.x, at.z - eyes.z) < 90) sound.thump(6) }
        had = n
        boxes.forEach((o, i) => { o.visible = i < n; o.position.x = PILE[i][0] * (at?.side ?? 1) })
        if (at) { root.position.set(at.x, at.y, at.z); root.rotation.y = (-at.turn * Math.PI) / 180 }
      }
      caller.tick(eyes, seconds, () => stepOf(hood))
      root.visible = had > 0 && !!at
      aim = root.visible && !busy() && !!lookedAt(eyes, [{ x: at!.x, y: at!.y, z: at!.z, mid: 0.8 }], 8, undefined, 0.86)
    },
    shift([x, z]: readonly [number, number]) { caller.shift([x, z]); gus.shift([x, z]); if (at) { at = { ...at, x: at.x - x, z: at.z - z }; root.position.set(at.x, at.y, at.z) } },
    dispose() { caller.dispose(); gus.dispose(); root.removeFromParent() },
  }
}
