/**
 * Players on other devices, walking, driving and flying in the same world. One can ride along in the ship of another. However many there are,
 * only the closest are drawn with all they have: rules/play/crowd.ts.
 */
import * as T from 'three'
import { parked } from '@/rules/play/drive'
import type { Here } from '@/rules/base/here'
import { inBalloon, reading } from '@/rules/base/chat'
import { type Around, crowd, CROWD, FEWER, type Much, thinned } from '@/rules/play/crowd'
import { SMALL } from '@/engine/base/machine'
import { onQuality, quality } from '@/engine/render/quality'
import { type Fading, fading } from '@/engine/render/fade'
import { asSeen, type Balloon, balloon, nameTag } from '@/scene/people/bubble'
import { onSaid } from '@/state/live'
import { along, glide, type Glide, heardAnew } from './glide'
import { lift, still } from '@/scene/earth/land'
import { startLine } from '@/state/line'
import { note } from '@/state/game'
import type { Neighborhood, Rig } from '@/scene/earth/neighborhood'
import { me } from '@/state/me'
import { close, face, plate, watchPeople } from '@/state/people'
import { watchParty } from '@/state/party'
import { type Arm, arm } from '@/game/hands/guns/armed'
import { buildPerson, type Person } from '@/scene/people/person'
import { type Yard, shipyard } from '@/scene/vehicles/distant'
import { buildShip, hullOf, REACH, SEATS, type Ship, STANDS } from '@/scene/vehicles/ship'

/** heard: when the last word of them came, to work out where they have got to since. */
export type Other = { id: string; who: string; name: string; here: Here; heard: number }
type Drawn = Other & {
  /** The color of the ship that is drawn for them in full. */
  hull?: string
  /** What they say to whoever is near, and for how much longer. */
  says?: { is: Balloon; left: number; age: number }
  /** What is in their hand. */
  arm?: { is: Arm }
  tag: ReturnType<typeof nameTag> | null
  /** What their name is written on. */
  on: string
  /** What they had on when they were drawn. */
  worn: string
  x: number; y: number; z: number; yaw: number; way: Glide
  /** Their figure, and how much of it there is: from one moment to the next it can be less than is wanted. */
  person: Person | null; much: Much; want: Much; /** Whoever comes gets there by degrees. */ fade: Fading | null
  seated: Person | null
  rig: Rig | null; size: string
  ship: Ship | null; /** In place of it, from further off. */ afar: T.Group | null; wantShip: Much
  at: { x: number; y: number; z: number; yaw: number; pitch: number; roll: number } | null
}
/** How long new figures may take from one picture, in milliseconds. At least one of them is always made. */
const A_WHILE = 2
/** How long somebody takes to come, and to go, in seconds. */
const [COMES, GOES] = [0.7, 0.45]
/** How often it is looked at who is close, in seconds. */
const OFTEN = 0.2
/** What nobody drew yet is not worth a guess at how it moves on for longer than this, in seconds. */
export const ageOf = (o: Other) => Math.min(1, (performance.now() - o.heard) / 1000)
/** A figure that sits in something, which goes where that goes and not where the land lies. */
export function sitter(paper: string, looks: Parameters<typeof buildPerson>[1]) {
  const p = buildPerson(paper, looks)
  p.root.traverse((o) => { if (o instanceof T.Mesh || o instanceof T.LineSegments) for (const m of [o.material].flat() as T.Material[]) still(m) })
  p.root.scale.setScalar(1)
  p.sit()
  return p
}

export function startCompany(scene: T.Scene, hood: Neighborhood, paper: string) {
  const others = new Map<string, Drawn>()
  let riding: string | null = null
  let yard: Yard | null = null
  let since = OFTEN
  let most = thinned(SMALL ? FEWER : CROWD, quality.crowd)
  const unquality = onQuality(() => void (most = thinned(SMALL ? FEWER : CROWD, quality.crowd)))
  let named = new Set<string>()
  /** The figures of those who have just left. */
  let leaving: { person: Person; fade: Fading }[] = []
  const leave = (o: Drawn, softly = false) => {
    undress(o, softly)
    stand(o)
    o.tag?.dispose()
    o.says?.is.dispose()
    o.rig?.root.removeFromParent()
    sink(o)
    others.delete(o.id)
  }
  const drop = ({ person, fade }: { person: Person; fade: Fading }) => {
    fade.dispose()
    person.root.removeFromParent()
    person.dispose()
  }
  const undress = (o: Drawn, softly = false) => {
    o.arm?.is.dispose()
    if (o.person && o.fade) {
      if (softly && o.person.root.visible) leaving.push({ person: o.person, fade: o.fade })
      else drop({ person: o.person, fade: o.fade })
    }
    o.person = o.fade = null
    o.arm = undefined
    o.much = 'none'
  }
  /** Draws somebody anew, in the middle of the step they are taking. */
  const dress = (o: Drawn, much: Much) => {
    const [beat, there] = [o.person?.beat(), o.fade?.much ?? 0]
    undress(o)
    if (much === 'none') return
    o.person = buildPerson(paper, looksOf(o), undefined, undefined, { light: much === 'less' })
    if (beat) o.person.follow(beat)
    o.person.root.visible = false
    o.fade = fading(o.person.root)
    o.fade.show(there)
    o.much = much
    scene.add(o.person.root)
  }
  const stand = (o: Drawn) => {
    o.seated?.root.removeFromParent()
    o.seated?.dispose()
    o.seated = null
  }
  const park = (o: Drawn) => {
    o.ship?.root.removeFromParent()
    o.ship?.dispose()
    // what it is made of belongs to all that look like it
    o.afar?.removeFromParent()
    o.ship = o.afar = null
  }
  const sink = (o: Drawn) => {
    park(o)
    o.at = null
  }
  /** What a player looks like, as far as anyone knows yet. */
  const looksOf = (o: Pick<Other, 'who' | 'id'>) => face(o.who)?.looks ?? (parseInt(o.id.slice(0, 4), 16) % 97) / 97
  const everyone = () => {
    for (const o of [...others.values()]) leave(o)
    leaving.forEach(drop)
    leaving = []
  }
  const line = startLine((t) => {
    const known = others.get(t.id)
    if (t.kind === 'gone') return known && leave(known, true)
    const heard = performance.now()
    if (known) {
      heardAnew(known.way, [known.x, known.y, known.z, known.yaw], (heard - known.heard) / 1000)
      return void Object.assign(known, { here: t.here, heard })
    }
    const [x, z] = hood.scene(t.here.at)
    others.set(t.id, { id: t.id, who: t.who, name: t.name, tag: null, on: plate(t.who), worn: wears(t), here: t.here, heard, x, y: t.here.y, z, yaw: t.here.yaw, way: glide([x, t.here.y, z, t.here.yaw]), person: null, much: 'none', want: 'none', fade: null, seated: null, rig: null, size: '', ship: null, afar: null, wantShip: 'none', at: null })
    since = OFTEN
  }, everyone, (most) => note(`This server is full: ${most} at once. Until somebody leaves you are here, but you and the others don’t see each other`))
  // someone may change clothes while others look
  const wears = (o: Pick<Other, 'who' | 'id'>) => JSON.stringify(looksOf(o))
  // and somebody may have become an admin, or come into one's party
  const signs = () => {
    for (const o of others.values()) if (o.on !== plate(o.who)) {
      o.tag?.dispose()
      o.tag = null
      o.on = plate(o.who)
    }
  }
  const unparty = watchParty(signs)
  const stop = watchPeople(() => {
    signs()
    for (const o of others.values()) {
      const now = wears(o)
      if (now === o.worn) continue
      o.worn = now
      dress(o, o.much)
      stand(o)
    }
  })
  const deaf = onSaid((l) => {
    if (l.to !== 'near') return
    for (const o of others.values()) if (o.who === l.who) {
      o.says?.is.dispose()
      o.says = { is: balloon(inBalloon(l.text), false, '#ffffff', '#0d0a1c', asSeen()), left: reading(l.text), age: 0 }
      o.says.is.o.visible = false
      scene.add(o.says.is.o)
    }
  })
  /** Everyone who sits in a ship next to its pilot, always in the same order, whoever looks. */
  const crew = (pilot: string) => [...others.values()].filter((o) => o.here.with === pilot).map((o) => o.id).concat(riding === pilot ? line.id() : []).sort()
  /** Which seat somebody has; the pilot's is the first. */
  const seatOf = (o: Other) => (o.here.with ? 1 + crew(o.here.with).indexOf(o.id) : 0)
  const same = (a: Other, pilot: string | null) => a.id === pilot || (!!pilot && a.here.with === pilot)

  const shipOf = (o: Drawn) => (o.here.out || o.id === riding ? undefined : o.here.ship)
  /** Friends, housemates, and everybody in the ship one sits in: they are drawn before any stranger. */
  const mine = (o: Other) => same(o, riding) || o.here.with === line.id() || close(o.who, me()?.id)
  /** Who is drawn how from now on, by who is close. */
  function look(eyes: T.Vector3) {
    const [walkers, ships, names]: Around[][] = [[], [], []]
    for (const o of others.values()) {
      const far = Math.hypot(o.x - eyes.x, o.z - eyes.z)
      const ours = mine(o)
      const s = shipOf(o)
      const flying = !!o.here.with || !!o.here.ship?.up
      let away = far
      if (s) {
        const [x, z] = hood.scene(s.at)
        const gone = Math.hypot(x - eyes.x, z - eyes.z)
        if (s.up) away = gone
        ships.push({ id: o.id, far: gone, was: o.ship ? 'all' : o.afar ? 'less' : 'none', mine: ours })
      }
      if (!flying && !o.here.out && !o.here.car) walkers.push({ id: o.id, far, was: o.much, first: !!o.here.bowls, mine: ours })
      if (!o.here.out && !o.here.with && away < 900) names.push({ id: o.id, far: away, was: named.has(o.id) ? 'all' : 'none', first: !!o.says || ours })
    }
    const [people, fleet, called] = [crowd(walkers, most.people), crowd(ships, most.ships), crowd(names, { all: most.names, less: 0, near: 900, seen: 900 })]
    for (const o of others.values()) {
      o.want = people.get(o.id) ?? 'none'
      o.wantShip = fleet.get(o.id) ?? 'none'
    }
    named = new Set([...called].filter(([, how]) => how === 'all').map(([id]) => id))
  }
  /** Draws whoever isn't drawn as they are to be yet, the closest first, and no more at once than a picture has the time for. */
  function draw(eyes: T.Vector3) {
    const from = performance.now()
    const all: { far: number; do: () => void }[] = []
    for (const o of others.values()) {
      if (o.want === 'none') { if (o.person) undress(o, true) } else if (o.want !== o.much) all.push({ far: Math.hypot(o.x - eyes.x, o.z - eyes.z), do: () => dress(o, o.want) })
      const s = shipOf(o)
      if (!s || o.wantShip === 'none') { if (o.ship || o.afar) sink(o); continue }
      const hull = hullOf(o.who)
      const [is, name] = [o.ship ? 'all' : o.afar ? 'less' : 'none', (yard ??= shipyard()).name(hull, s.up, s.fuel)]
      if (is === o.wantShip && (is === 'all' ? o.hull === hull : o.afar!.name === name)) continue
      const [x, z] = hood.scene(s.at)
      all.push({ far: Math.hypot(x - eyes.x, z - eyes.z), do: () => {
        park(o)
        o.hull = hull
        scene.add(o.wantShip === 'all' ? (o.ship = buildShip(hull)).root : (o.afar = yard!.build(hull, s.up, s.fuel)))
      } })
    }
    for (const a of all.sort((p, q) => p.far - q.far)) {
      a.do()
      if (performance.now() - from > A_WHILE) break
    }
  }
  /** Their ship, where it stands or wherever it has flown to. */
  function fly(o: Drawn, seconds: number) {
    const s = shipOf(o)
    const root = o.ship?.root ?? o.afar
    if (!s || !root) return
    const [x, z] = hood.scene(s.at)
    const age = s.up ? ageOf(o) : 0
    const to = { x: x + s.pace[0] * age, y: s.up ? s.y + s.pace[1] * age : lift(x, z) + STANDS, z: z + s.pace[2] * age }
    o.at ??= { ...to, yaw: s.yaw, pitch: 0, roll: 0 }
    const a = o.at
    const k = Math.hypot(to.x - a.x, to.z - a.z) > 900 ? 1 : 1 - Math.exp(-9 * seconds)
    const turn = 1 - Math.exp(-7 * seconds)
    a.x += (to.x - a.x) * k
    a.y += (to.y - a.y) * k
    a.z += (to.z - a.z) * k
    a.yaw += Math.atan2(Math.sin(s.yaw - a.yaw), Math.cos(s.yaw - a.yaw)) * turn
    a.pitch += (s.pitch - a.pitch) * turn
    a.roll += (s.roll - a.roll) * turn
    const gap = a.y - lift(a.x, a.z) - STANDS
    const flat = Math.min(1, Math.max(0, gap / 14))
    root.position.set(a.x, a.y, a.z)
    root.rotation.set(a.pitch * 0.6 * flat, a.yaw, Math.max(-0.6, Math.min(0.6, a.roll)) * flat)
    o.ship?.tick(seconds, { power: s.power, legs: gap < 60, on: s.up, fuel: s.fuel })
  }
  /** Puts somebody into the seat they have, in whichever ship that is. */
  function sit(o: Drawn, hull: T.Group | null) {
    const pilot = o.here.with ?? o.id
    const inside = same(o, riding) || o.here.with === line.id() ? hull : (others.get(pilot)?.ship?.root ?? null)
    if (!inside) return stand(o)
    o.seated ??= sitter(paper, looksOf(o))
    if (o.seated.root.parent !== inside) inside.add(o.seated.root)
    o.seated.root.position.set(...SEATS[Math.min(3, seatOf(o))])
  }
  return {
    /** hull: the ship one sits in oneself, for whoever sits in it as well. */
    tick(now: Here, seconds: number, eyes: T.Vector3, hull: T.Group | null) {
      this.tell(now, seconds)
      if ((since += seconds) >= OFTEN) {
        since = 0
        look(eyes)
      }
      draw(eyes)
      for (const o of others.values()) fly(o, seconds)
      leaving = leaving.filter((l) => {
        l.fade.show(l.fade.much - seconds / GOES)
        l.person.stride(seconds, 0, true)
        return l.fade.much > 0 || void drop(l)
      })
      for (const o of others.values()) {
        const flying = !!o.here.with || !!o.here.ship?.up
        const hidden = flying || !!o.here.out
        if (flying && !o.here.out) sit(o, hull)
        else stand(o)
        const [x, z] = hood.scene(o.here.at)
        const { at, speed } = along(o.way, [x, o.here.y, z, o.here.yaw], seconds)
        ;[o.x, o.y, o.z, o.yaw] = at
        const size = o.here.car && !hidden ? `${o.here.kind} ${o.here.car}` : ''
        if (size !== o.size) {
          o.rig?.root.removeFromParent()
          o.rig = size ? hood.rig({ ...parked('', 0, 0, 0, 0, o.here.car!), kind: o.here.kind }) : null
          o.size = size
        }
        // nobody is seen from inside of their head
        const p = o.person
        if (p) p.root.visible = !o.here.car && !hidden && (Math.hypot(o.x - eyes.x, o.z - eyes.z) > 1.1 || Math.abs(o.y + 4 - eyes.y) > 5)
        if (o.rig && o.here.car) o.rig.pose({ ...parked('', o.x, o.y, o.z, 0, o.here.car), yaw: o.yaw, kind: o.here.kind }, seconds, speed)
        else if (!hidden && p) {
          p.root.position.set(o.x, o.y, o.z)
          p.root.rotation.y = o.yaw
          p.stride(seconds, speed, true)
          if (p.root.visible && o.fade && o.fade.much < 1) o.fade.show(o.fade.much + seconds / COMES)
          // nobody sees from there what is in a hand
          if (o.much === 'all' && (o.arm || o.fade?.much === 1)) (o.arm ??= { is: arm(p) }).is.tick(o.here.holds, seconds, speed)
        }
        // a name over whoever is on foot or at the wheel; those in the back come with the ship
        const a = o.at
        // whoever is still on their way has none yet
        const called = named.has(o.id) && (hidden || !!o.here.car || (o.fade?.much ?? 0) > 0.5)
        if (!called) {
          if (o.tag) o.tag.o.visible = false
          if (!o.says) continue
        }
        if (!o.tag) scene.add((o.tag = nameTag(o.name, o.on, '#0d0a1c')).o)
        if (flying && a) o.tag.o.position.set(a.x, a.y + 5.5 - lift(a.x, a.z), a.z)
        else o.tag.o.position.set(o.x, o.y + (o.here.car ? o.here.car[2] + 1.4 : 6.6), o.z)
        o.tag.fit(Math.hypot(o.tag.o.position.x - eyes.x, o.tag.o.position.z - eyes.z))
        if (o.here.out || o.here.with || (flying && !a) || !called) o.tag.o.visible = false
        const s = o.says
        if (!s) continue
        s.age += seconds
        if ((s.left -= seconds) <= 0) {
          s.is.dispose()
          o.says = undefined
          continue
        }
        const far = Math.hypot(o.tag.o.position.x - eyes.x, o.tag.o.position.z - eyes.z)
        s.is.o.visible = o.tag.o.visible
        s.is.grow(Math.min(1, s.age * 7))
        // from across the street it has to be larger to be read
        s.is.o.scale.multiplyScalar(Math.max(1, Math.min(8, far / 9)))
        s.is.o.position.copy(o.tag.o.position)
        s.is.o.position.y += o.tag.o.scale.y + 0.1
      }
    },
    /** Tells the others where one is, wherever that may be. */
    tell(now: Here, seconds: number) {
      if (riding && !others.has(riding)) riding = null
      line.tell(riding ? { ...now, with: riding } : now, seconds)
    },
    all: () => [...others.values()] as Other[],
    /** Whoever is at a game of bowling, and the figure of them. */
    bowlers: () => [...others.values()].flatMap((o) => (o.here.bowls && !o.here.out && !o.here.car && o.person && o.much === 'all' ? [{ id: o.id, name: o.name, bowls: o.here.bowls, person: o.person }] : [])),
    looksOf,
    seatOf,
    /** What one is called on the line. */
    me: () => line.id(),
    /** Whose ship one rides in: the pilot, for as long as they are there. */
    lead: () => (riding && others.get(riding)) || null,
    /** Which seat is one's own there. */
    seat: () => (riding ? Math.min(3, 1 + crew(riding).indexOf(line.id())) : 0),
    ride(id: string | null) { riding = id },
    /** Who rides along with oneself. */
    riders: () => [...others.values()].filter((o) => o.here.with === line.id()) as Other[],
    /** Somebody's ship to get into, where one stands. */
    nearShip(x: number, y: number, z: number) {
      return [...others.values()].find((o) => o.at && !o.here.out && Math.abs(o.at.y - lift(x, z) - STANDS - y) < 9 && Math.hypot(o.at.x - x, o.at.z - z) < REACH + 6 && crew(o.id).length < 3) ?? null
    },
    shift([x, z]: [number, number]) {
      for (const o of others.values()) for (const p of [o, o.at]) if (p) {
        p.x -= x
        p.z -= z
      }
      for (const l of leaving) { l.person.root.position.x -= x; l.person.root.position.z -= z }
      for (const o of others.values()) o.way.from = [o.way.from[0] - x, o.way.from[1], o.way.from[2] - z, o.way.from[3]]
    },
    spots: () => [...others.values()].filter((o) => !o.here.out).map((o) => { const { x, z } = o.here.ship?.up && o.at ? o.at : o; return { x, z, who: o.who } }),
    dispose() {
      line.close()
      unquality()
      stop()
      unparty()
      deaf()
      everyone()
      yard?.dispose()
    },
  }
}
export type Company = ReturnType<typeof startCompany>
