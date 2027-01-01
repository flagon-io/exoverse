/** The others who are off the earth as well: ships between the planets, and people on the same ground. */
import * as T from 'three'
import type { OutAt } from '@/rules/base/here'
import { nameTag } from '@/scene/people/bubble'
import { gapOut, PARTY } from '@/rules/play/party'
import { plate, watchPeople } from '@/state/people'
import { fellow, tellOffs, watchParty } from '@/state/party'
import { ageOf, type Company, type Other, sitter } from './company'
import { along, type Glide, glide, heardAnew } from './glide'
import { still } from '@/scene/earth/land'
import { type Arm, arm } from '@/game/hands/guns/armed'
import { BOWL, buildPerson, type Person } from '@/scene/people/person'
import { buildShip, hullOf, REACH, SEATS, type Ship, STANDS } from '@/scene/vehicles/ship'

type One = { who: string; ship: Ship | null; person: Person | null; arm?: Arm | null; seated: Person | null; slip: T.Sprite | null; tag: ReturnType<typeof nameTag> | null; /** What color their name is written on. */ on: string; was: T.Vector3; /** On foot. */ way: Glide | null; yaw: number; heard: number }
export type Spot = { at: T.Vector3; /** How much smaller it is drawn. */ size: number; turn: T.Quaternion }

/** label: a name that stays as large however far off it is. */
export function startFellows(company: Company, paper: string, label: (text: string, color?: string) => T.Sprite) {
  const all = new Map<string, One>()
  const drop = (o: One, what: 'ship' | 'person' | 'seated' | 'slip' | 'tag') => {
    const it = o[what]
    if (!it) return
    if (what === 'person') o.arm?.dispose(), (o.arm = null)
    if (it instanceof T.Sprite) {
      it.removeFromParent()
      it.material.map?.dispose()
      it.material.dispose()
    } else {
      if ('root' in it) it.root.removeFromParent()
      it.dispose()
    }
    o[what] = null
  }
  const clear = (o: One) => (['ship', 'person', 'seated', 'slip', 'tag'] as const).forEach((w) => drop(o, w))
  // somebody came into one's party, left it, or became an admin: their name is written anew
  const signs = () => { for (const o of all.values()) if (o.on !== plate(o.who)) drop(o, 'slip'), drop(o, 'tag'), (o.on = plate(o.who)) }
  const offs = [watchParty(signs), watchPeople(signs)]
  /** Everyone out here, with what is drawn of them; whoever left is taken away. */
  function each() {
    const now = company.all().filter((o) => o.here.out)
    for (const [id, o] of all) if (!now.some((n) => n.id === id)) clear(o), all.delete(id)
    return now.map((o) => {
      const one = all.get(o.id) ?? { who: o.who, ship: null, person: null, seated: null, slip: null, tag: null, on: plate(o.who), was: new T.Vector3(NaN), way: null, yaw: 0, heard: 0 }
      all.set(o.id, one)
      return { o, one, out: o.here.out! }
    })
  }
  /** Whoever sits in a ship, in the one it is. hull: one's own, or the one that one rides along in. */
  function sit(o: Other, one: One, hull: T.Group | null, mine: string) {
    const pilot = o.here.with ?? o.id
    const lead = company.lead()?.id ?? mine
    const inside = pilot === lead ? hull : (all.get(pilot)?.ship?.root ?? null)
    if (!inside) return drop(one, 'seated')
    one.seated ??= sitter(paper, company.looksOf(o))
    if (one.seated.root.parent !== inside) inside.add(one.seated.root)
    one.seated.root.position.set(...SEATS[Math.min(3, company.seatOf(o))])
  }
  const shipOf = (one: One, scene: T.Scene) => {
    one.ship ??= buildShip(hullOf(one.who))
    if (one.ship.root.parent !== scene) scene.add(one.ship.root)
    return one.ship
  }
  return {
    /** Between the planets. place: where something is drawn, or nothing where it can't be seen. */
    space(scene: T.Scene, seconds: number, eyes: T.Object3D, hull: T.Group | null, place: (out: OutAt, age: number) => Spot | null) {
      const now = each()
      for (const { o, one, out } of now) {
        drop(one, 'person')
        drop(one, 'tag')
        // of whoever walks around down there one sees no more than the name, and only of one's own party
        const spot = o.here.with || (out.site && !fellow(o.who)) || o.id === company.lead()?.id ? null : place(out, ageOf(o))
        if (!spot) drop(one, 'ship'), drop(one, 'slip')
        else {
          const to = spot.at.clone().sub(eyes.position)
          const far = to.length()
          if (!out.site && (16 * spot.size) / far > 0.0012) {
            const ship = shipOf(one, scene)
            ship.root.position.copy(spot.at)
            ship.root.scale.setScalar(spot.size)
            ship.root.quaternion.slerp(spot.turn, 1 - Math.exp(-9 * seconds))
            ship.tick(seconds, { power: out.power, legs: false, on: true, fuel: out.fuel })
          } else drop(one, 'ship')
          if (!one.slip) scene.add((one.slip = label(o.name, fellow(o.who) ? PARTY : undefined)))
          one.slip.position.copy(eyes.position).add(to.setLength(100)).add(new T.Vector3(0, Math.min(30, (700 * spot.size) / far) + 2.4, 0).applyQuaternion(eyes.quaternion))
        }
      }
      for (const { o, one } of now) sit(o, one, hull, company.me())
    },
    /** On the ground of the same place. */
    ground(scene: T.Scene, seconds: number, eyes: T.Object3D, hull: T.Group | null, site: string, height: (x: number, z: number) => number) {
      const now = each()
      for (const { o, one, out } of now) {
        drop(one, 'slip')
        const s = out.site
        if (!s || s.id !== site || o.here.with) {
          for (const w of ['ship', 'person', 'tag'] as const) drop(one, w)
          continue
        }
        const k = 1 - Math.exp(-9 * seconds)
        const age = ageOf(o)
        const to = new T.Vector3(...(s.aboard && s.craft ? (s.craft.slice(0, 3) as [number, number, number]) : s.at)).addScaledVector(new T.Vector3(...out.pace), age)
        let speed = 0
        if (!s.aboard) {
          // at an even pace from one word to the next, as on the earth
          one.way ??= glide([...s.at, s.yaw])
          if (one.heard !== o.heard) heardAnew(one.way, one.heard ? [...one.was.toArray(), one.yaw] : [...s.at, s.yaw], (o.heard - one.heard) / 1000)
          one.heard = o.heard
          const { at, speed: pace } = along(one.way, [...s.at, s.yaw], seconds)
          one.was.set(at[0], at[1], at[2])
          one.yaw = at[3]
          speed = pace
        } else if (!(one.was.distanceTo(to) < 900)) one.was.copy(to)
        else one.was.lerp(to, k)
        if (s.aboard) one.way = null, one.heard = 0
        if (s.craft && o.id !== company.lead()?.id) {
          const ship = shipOf(one, scene)
          ship.root.scale.setScalar(1)
          if (s.aboard) ship.root.position.copy(one.was)
          else ship.root.position.set(s.craft[0], s.craft[1], s.craft[2])
          const gap = ship.root.position.y - height(ship.root.position.x, ship.root.position.z) - STANDS
          const e = new T.Euler().setFromQuaternion(new T.Quaternion(...out.turn), 'YXZ')
          ship.root.quaternion.slerp(new T.Quaternion().setFromEuler(new T.Euler(s.aboard && gap > 3 ? e.x * 0.55 : 0, s.craft[3], 0, 'YXZ')), k)
          ship.tick(seconds, { power: s.aboard ? out.power : 0, legs: gap < 60, on: s.aboard, fuel: out.fuel })
        } else drop(one, 'ship')
        if (s.aboard) drop(one, 'person')
        else {
          if (!one.person) {
            one.person = buildPerson(paper, company.looksOf(o))
            one.person.root.traverse((m) => { if (m instanceof T.Mesh || m instanceof T.LineSegments) for (const x of [m.material].flat() as T.Material[]) still(x) })
            one.person.head.add(bowl())
            scene.add(one.person.root)
          }
          if (one.person.root.parent !== scene) scene.add(one.person.root)
          one.person.root.position.copy(one.was)
          one.person.root.rotation.y = one.yaw
          one.person.stride(seconds, Math.min(20, speed), one.was.y - height(one.was.x, one.was.z) < 0.6)
          ;(one.arm ??= arm(one.person)).tick(o.here.holds, seconds, speed)
        }
        if (!one.tag) {
          one.tag = nameTag(o.name, plate(o.who), '#0d0a1c')
          still(one.tag.o.material)
        }
        if (one.tag.o.parent !== scene) scene.add(one.tag.o)
        one.tag.o.position.copy(one.was).y += s.aboard ? 5.5 : 6.8
        one.tag.fit(one.was.distanceTo(eyes.position))
      }
      for (const { o, one, out } of now) if (out.site?.aboard || o.here.with) sit(o, one, hull, company.me())
        else drop(one, 'seated')
    },
    /** How far off one's party is. out: where one is oneself. */
    tell(out: OutAt) {
      const ship = company.lead()?.id ?? company.me()
      tellOffs(new Map(company.all().flatMap((o) => {
        if (!o.here.out || !fellow(o.who)) return []
        const off = o.id === ship || o.here.with === ship ? 'aboard' : gapOut(out, o.here.out)
        return off === null ? [] : [[o.who, off] as const]
      })))
    },
    /** A ship to get into, close to where one stands. */
    near: (x: number, z: number) => company.all().find((o) => { const c = o.here.out?.site?.craft; return !!c && all.get(o.id)?.ship && Math.hypot(c[0] - x, c[2] - z) < REACH + 6 }) ?? null,
    dispose() {
      for (const off of offs) off()
      tellOffs(new Map())
      all.forEach(clear)
      all.clear()
    },
  }
}
/** What keeps the air in, out there. */
const bowl = () => new T.Mesh(new T.SphereGeometry(BOWL, 24, 16), still(new T.MeshBasicMaterial({ color: '#bfefff', transparent: true, opacity: 0.22, depthWrite: false })))
