/** Guns in the hands of others: whoever plays along, and Tilda. What it is goes over the line as a few words, and only ever says how it looks. */
import * as T from 'three'
import { BODIES, type Body, ON_CUTTER, ON_GUN } from '@/rules/things/guns'
import type { ArticleId } from '@/rules/things/stock'
import type { Part } from '@/rules/story/story'
import { buildClub, shoulder } from '@/scene/things/club'
import { buildGun, type Shown, shown } from '@/scene/things/guns/gun'
import { type Vessel, dish, drinkOf } from '@/scene/things/articles'
import { EATEN } from '@/game/hands/eating'
import { gripped } from '@/game/hands/holding'
import { still } from '@/scene/earth/land'
import { onLand } from '@/game/hands/perks'
import { beside } from '@/game/work/serving'
import type { Grasp, Person } from '@/scene/people/person'
import { pen } from '@/engine/paint/solid'
import { buildBlaster } from './blaster'
import { buildCutter, type CutterShown } from './cutter'

const X = new T.Vector3(1, 0, 0)
/** Whether something is drawn on the land as that lies, like whoever stands there, or goes along with one's own eyes. */
export function lie(o: T.Object3D, lies: boolean) {
  o.traverse((c) => {
    if (!(c instanceof T.Mesh || c instanceof T.LineSegments)) return
    const m = c.material as T.Material
    if (!!m.userData.still === !lies) return
    m.userData.still = !lies
    m.needsUpdate = true
  })
}
/** Whether that is how somebody is drawn. */
export const lies = (who: Person) => { let on = true; who.root.traverse((o) => { if (o instanceof T.Mesh && (o.material as T.Material).userData?.still) on = false }); return on }

/** What the others are told, and the way back. Whatever makes no sense is nothing. */
export const wordFor = (tool: string, s: Shown) => (tool === 'blaster' || tool === 'club' ? tool : tool === 'cutter' ? `cutter ${ON_CUTTER.filter((p) => s.kit.includes(p)).join() || '-'}` : tool === 'portalgun' ? [s.body, ON_GUN.filter((p) => s.kit.includes(p)).join() || '-', s.pour?.color ?? '-', Math.round(s.pour?.left ?? 0)].join(' ') : undefined)
type Cup = { cup: Vessel | 'paper'; color: string } | { food: ArticleId }
export function heardOf(word: string | undefined): (() => Shown) | 'blaster' | 'club' | { cutter: CutterShown } | Cup | null {
  if (!word) return null
  if (word === 'blaster' || word === 'club') return word
  const cup = /^cup (mug|short|stem|tall|paper) (#[0-9a-f]{6})$/i.exec(word)
  if (cup) return { cup: cup[1] as Vessel | 'paper', color: cup[2] }
  const food = /^food ([a-z]+)$/.exec(word)?.[1] as ArticleId | undefined
  if (food) return Object.hasOwn(EATEN, food) ? { food } : null
  const [body, kit, color, left] = word.split(' ')
  const parts = (of: readonly string[]) => (kit ?? '').split(',').filter((p) => of.includes(p)) as Part[]
  if (body === 'cutter') return { cutter: { kit: parts(ON_CUTTER) } }
  if (!BODIES.includes(body as Body)) return null
  return shown(body as Body, parts(ON_GUN), /^#[0-9a-f]{6}$/i.test(color) ? color : undefined, Math.max(0, Math.min(99, Number(left) || 0)))
}

/** Puts it into somebody's hand, and keeps it there. Call tick after they have taken their stride. */
export function arm(who: Person) {
  let [is, now]: [string | undefined, { root: T.Object3D; club?: boolean; cup?: boolean; how: Grasp; tick: (seconds: number, moving: number) => void; dispose: () => void } | null] = [undefined, null]
  const drop = () => { if (now) who.carry(null), now.dispose(); now = null }
  return {
    tick(word: string | undefined, seconds: number, moving = 0, pitch = 0) {
      if (word !== is) {
        is = word
        drop()
        const what = heardOf(word)
        if (what === 'club') {
          const paints = [new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide }), pen(0.9)] as const
          const on = lies(who)
          if (!on) paints.forEach(still)
          const root = buildClub(...paints)
          now = { root, club: true, how: 'two', tick: () => {}, dispose: () => { root.removeFromParent(); root.traverse((c) => { if (c instanceof T.Mesh || c instanceof T.LineSegments) c.geometry.dispose() }); paints.forEach((p) => p.dispose()) } }
        } else if (what && typeof what === 'object' && 'food' in what) {
          const [d, eaten] = [dish(what.food), EATEN[what.food]!]
          const cup = gripped(d, { grip: eaten.grip, eaten })
          const top = new T.Box3().setFromObject(cup).max.y
          if (lies(who)) onLand(cup)
          who.root.add(cup)
          const [at, side, turn] = [new T.Vector3(), new T.Vector3(), new T.Quaternion()]
          const two = eaten.way === 'tray' || !!eaten.both
          let time = 0
          // a bite every now and then. A plate stays where it is
          const tick = (s: number) => {
            time += s
            const k = eaten.way === 'tray' ? 0 : Math.max(0, Math.sin(time * 0.7) * 4 - 3)
            const up = k * k * (3 - 2 * k)
            cup.position.set(two ? 0.03 : 0.42, two && !eaten.both ? 3.25 : 3.55, -1.05).lerp(side.set(0.1, 4.85 - Math.min(1.2, top), -1), up)
            const [ox, oz] = eaten.way === 'tray' ? [eaten.r * 0.96, 0.1] : beside(eaten.r, 1)
            turn.setFromAxisAngle(X, up * 0.3)
            if (two) who.hand(0, side.copy(cup.position).add(at.set(-ox, 0, oz)), turn)
            who.hand(1, at.copy(cup.position).add(side.set(ox, 0, oz)), turn)
            cup.quaternion.copy(turn)
            cup.position.set(at.x - ox, at.y, at.z - oz)
          }
          now = { root: cup, cup: true, how: 'palm', tick, dispose: () => { for (const i of [0, 1] as const) who.hand(i, null); d.dispose(); cup.removeFromParent() } }
        } else if (what && typeof what === 'object' && 'cup' in what) {
          const d = what.cup === 'paper' ? dish('coffee') : drinkOf(what.color, what.cup)
          const cup = new T.Group().add(d.root)
          d.root.position.y = what.cup === 'stem' ? -0.2 : -0.26
          d.root.rotation.y = Math.PI
          if (lies(who)) onLand(cup)
          who.root.add(cup)
          let time = 0
          const at = new T.Vector3()
          // a sip every now and then
          const tick = (s: number) => {
            time += s
            const k = Math.max(0, Math.sin(time * 0.7) * 4 - 3)
            const up = k * k * (3 - 2 * k)
            cup.position.set(0.42 - up * 0.3, 3.55 + up * 1.17, -1.02 + up * 0.04)
            const [ox, oz] = beside(what.cup === 'stem' ? 0.04 : 0.17, 1)
            at.copy(cup.position)
            at.x += ox
            at.z += oz
            who.hand(1, at, cup.quaternion.setFromAxisAngle(X, up * 0.6))
            cup.position.set(at.x - ox, at.y, at.z - oz)
          }
          now = { root: cup, cup: true, how: 'palm', tick, dispose: () => { who.hand(1, null); d.dispose(); cup.removeFromParent() } }
        } else if (what) {
          const paints = [new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide }), pen(0.9)] as const
          const on = lies(who)
          if (!on) paints.forEach(still)
          const it = what === 'blaster' ? buildBlaster(...paints) : typeof what === 'object' ? buildCutter(...paints, () => what.cutter) : buildGun(...paints, what)
          const tick = (s: number, m: number) => (it.tick as (s: number, m: number, o?: object) => void)(s, m, { calm: matchMedia('(prefers-reduced-motion: reduce)').matches })
          tick(0.01, 0)
          lie(it.root, on)
          now = { root: it.root, how: typeof what === 'object' ? 'bar' : 'two' in it && it.two() ? 'two' : 'grip', tick, dispose: () => { it.dispose(); paints.forEach((p) => p.dispose()) } }
        }
      }
      if (!now) return
      if (now.cup) return now.tick(seconds, moving)
      if (now.club) return shoulder(who, now.root)
      who.carry(now.root, now.how)
      who.hold(pitch)
      now.tick(seconds, moving)
    },
    dispose: drop,
  }
}
export type Arm = ReturnType<typeof arm>
