/**
 * Bette, who is six in "Scenery" and old in "Sixty-One". A Brinnock (species/near/gill.ts) in a coat of her own color: red feathers at both sides
 * of a round head, which one also knows from behind, and a straight back. Here she also has what a body says when nobody talks: how the arms are held,
 * where the head goes, and whether she sits.
 */
import * as T from 'three'
import type { Hold } from '@/scene/people/species/figure'
import { type Build, build as grow, type Species } from '@/scene/people/species/kit'
import { gill } from '@/scene/people/species/near/gill'
import type { Feeling } from '@/rules/people/faces'
import { dice } from '@/rules/base/rough'
import type { Dressed } from './hands'
import { v } from './scarf'
import type { V } from './studio'

const [COAT, CUFF] = ['#cf8a34', '#8a5424']
const SKIN = { young: '#f0927c', old: '#d99a8c' }
/** What her sleeve and hand look like from close by. */
export const HER_SLEEVE: Dressed = [SKIN.old, COAT, CUFF, '#a86a60']
export const HER_SMALL_SLEEVE: Dressed = [SKIN.young, COAT, CUFF]
export type Way = {
  feel?: Feeling; look?: V; size?: number; talk?: boolean; young?: boolean; /** How fast she runs. */ speed?: number
  /** Her arms: at the shoulder and at the elbow. x lifts it to the front, z away from the body on its own side. */
  left?: Hold; right?: Hold
  /** nod looks down, aside to her left, tilt lays the head on a shoulder. lean: with her whole back, to the front. */
  nod?: number; aside?: number; tilt?: number; lean?: number
  sit?: boolean
  /** Her arms aren't drawn: somebody else draws them, from close by. */
  armless?: boolean
}
/** Where her hips are and where the middle of her face is, from the floor she stands on, for a size of 1. */
export const HIP = { young: 1.3, old: 1.75 }
export const FACE = { young: 3.55, old: 4.6 }

export function bette(scene: T.Object3D, [x, y, z]: V, turn: number, { feel = 'neutral', look, size = 1.2, talk = false, young = false, speed = 0, left, right, nod, aside = 0, tilt = 0, lean = 0, sit = false, armless = false }: Way = {}) {
  let bend = () => {}
  const fores: T.Object3D[] = []
  const own: Species = { ...gill, make(b: Build) {
    // she has glasses and wrinkles as the old ones do, but not their back
    let asked = 0
    if (b.old) Object.defineProperty(b, 'old', { get: () => asked++ > 0 })
    const all: { g: T.Group; on: T.Object3D }[] = []
    const part = b.part
    b.part = (at, draw, on = b.body, foot) => { const g = foot === undefined ? part(at, draw, on) : part(at, draw, on, foot); all.push({ g, on }); return g }
    const move = gill.make(b)
    b.part = part
    const under = (o: T.Object3D) => all.filter((p) => p.on === o).map((p) => p.g)
    const head = all.at(-1)!.on
    const arms = under(b.body).filter((o) => o !== all[0].g && o !== head)
    const legs = under(b.ground)
    fores.push(...arms.sort((p, q) => p.position.x - q.position.x).map((o) => under(o)[0]))
    bend = () => {
      for (const o of arms) {
        o.visible = !armless
        const k = o.position.x > 0 ? 1 : -1
        const how = k < 0 ? left : right
        if (!how) continue
        const [[a, c, d], [e, f, g]] = how
        o.rotation.set(a, k * c, k * d)
        under(o)[0].rotation.set(e, k * f, k * g)
      }
      if (sit) for (const o of legs) { o.rotation.set(1.42, 0, 0); under(o)[0].rotation.set(-1.3, 0, 0) }
      if (nod !== undefined) head.rotation.set(-nod, aside, tilt, 'YXZ')
      b.body.rotation.x = -lean
    }
    return (m) => { move(m); bend() }
  } }
  const o = grow(own, { skin: young ? SKIN.young : SKIN.old, wear: COAT, roll: dice(261), rest: feel, size, kind: young ? 'child' : 'elder' })
  o.root.position.set(x, sit ? y - HIP[young ? 'young' : 'old'] * size : y, z)
  o.root.rotation.y = turn
  o.root.traverse((m) => { if (m instanceof T.Mesh) m.castShadow = m.receiveShadow = true })
  o.feel(feel)
  scene.add(o.root)
  if (look) o.look(v(look))
  for (let i = 0; i < 14; i++) o.tick(0.09, speed, false)
  return { root: o.root, /** Where her palm is: 0 is the left one. */ palm: (i: 0 | 1): V => { o.root.updateMatrixWorld(true); return fores[i].localToWorld(v([0, -1.08, 0])).toArray() as V }, high: FACE[young ? 'young' : 'old'] * size, live: { tick: (s: number) => o.tick(s, speed, talk) } }
}
