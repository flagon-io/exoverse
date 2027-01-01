/**
 * The ship on this side of the sky: parked behind the fence, in the air over town, and up to where the blue ends. From some height on
 * the world is seen as a map that lies on the ball of the earth; closer by it stands up out of that map, house by house.
 */
import * as T from 'three'
import { daylight, frameAt } from '@/scene/light/daylight'
import { carve, earthAt, leans, LEAVES, pull, speedAt, stepsAt, turning, TURNS, wheel as newWheel } from '@/rules/space/flight'
import { upAt } from '@/rules/base/ball'
import { onTheWay, outOfTheSky, SKY } from '@/rules/space/called'
import { apart, type Berth, type Ship, underWay } from '@/rules/space/calling'
import { PIECES } from '@/rules/story/story'
import { HOME, inside, turned } from '@/rules/home/house'
import type { Point } from '@/rules/home/plan'
import { shipyard } from '@/rules/home/shipyard'
import { fromGlobe } from '@/rules/space/planets'
import type { Where } from '@/rules/base/answers'
import { buildAir } from '@/scene/earth/air'
import { LOW, PADS, sink } from '@/rules/space/landing'
import { lift, rise } from '@/scene/earth/land'
import type { Neighborhood } from '@/scene/earth/neighborhood'
import { me, nest } from '@/state/me'
import { sitter } from './company'
import type { OutAt, ShipAt } from '@/rules/base/here'
import { travelling } from './portal'
import { theQuilt } from '@/scene/earth/quilt'
import { placed } from '@/scene/homes/shell'
import { buildShip, hullOf, REACH, SEATS, STANDS } from '@/scene/vehicles/ship'
import { berthOn, spotOf } from '@/state/moored'
import { deed, moment, running, shipThere, story } from '@/state/story'
import { engineOf } from '@/rules/space/warp'
import { note } from '@/state/game'
import type { View } from '@/ui/Stack'
import type { Sailing } from './voyage'

/** Which way it looks there. */
const BERTH = Math.PI * 0.86
/** Every so many seconds whoever is at the wheel says where that is. */
const BEAT = 60
const STREAM = 7000 // feet up, from where nobody sees single houses any more
/** settle: finds the spot to come down on, once the place is there. */
export type Goal = { at: Where; name: string; yaw?: number; settle?: () => { at: Where; yaw: number } | null }
/** Whoever flies the ship one sits in: where it is, and how many seconds ago that was. */
export type Lead = { ship?: ShipAt; out?: OutAt; age: number }
export type Stick = { forward: number; right: number; up: number; boost: boolean | number }
const clamp = (n: number, a = 0, b = 1) => Math.max(a, Math.min(b, n))
const ease = (n: number, a: number, b: number) => { const k = clamp((n - a) / (b - a)); return k * k * (3 - 2 * k) }

export function startSail(v: View, hood: Neighborhood, paper: string) {
  let ship = buildShip(hullOf(me()?.id))
  let whose = me()?.id
  const air = buildAir(1850, true)
  air.mesh.renderOrder = -60
  const quilt = theQuilt()
  quilt.forget()
  let looks = me()?.looks
  let pilot = sitter(paper, looks ?? undefined)
  ship.root.add(pilot.root)
  v.scene.add(ship.root, air.mesh)
  let yard_: { of: object; at: Point } | null = null
  /** Whether somebody else's house stands on that spot of the home's own plan. */
  const foreign = (u: number, w: number) => { const h = hood.home(); const p = turned(h.x, h.z, h.turn, [u, w]); return hood.built(...p) || hood.within(...p) }
  /** Where it belongs: behind the first house, or in front of the one its owner lives in. */
  const berthAt = () => {
    const n = nest()
    if (!n) {
      const h = hood.home()
      if (yard_?.of !== HOME.plan) yard_ = { of: HOME.plan, at: shipyard(HOME.plan.site, HOME.ZONES, foreign) }
      const [x, z] = turned(h.x, h.z, h.turn, yard_.at)
      return { x, z, yaw: BERTH - (h.turn * Math.PI) / 180 }
    }
    const [[x, z], yaw] = [hood.scene(n.at), n.yaw ?? 0]
    return { x: x + Math.sin(yaw) * 26, z: z + Math.cos(yaw) * 26, yaw }
  }
  const start = (): { at: Where; yaw: number } => { const b = berthAt(); return { at: hood.where(b.x, b.z), yaw: b.yaw } }
  /** Whether it stands somewhere on this earth, and where. The story says so: see rules/space/calling.ts. */
  let there = shipThere() !== null
  let berth = start()
  /** What the story said last, and whether it was known then where on the earth all of this is. */
  let heard: Ship | null | undefined
  let placed_ = false
  let beat = -Infinity
  /** The way it was on when it was looked at last. */
  let fared: Ship | null = null
  /** On its way with nobody in it: where it is and how high over the ground. feet: what is left of it over land, if that is all it has to do. to: where it comes down, if that is here. off: what is left of a jump, when it was sent elsewhere under way. */
  let call: { x: number; z: number; high: number; over: number; yaw: number; tilt: number; power: number; left: number; feet: number | null; to: { x: number; z: number } | null; seen: boolean; pace: [number, number, number]; off: [x: number, z: number, high: number] } | null = null
  /** Tells the story where it is with oneself at the wheel, and where one has left it. */
  const tell = (what: 'fly' | 'park', x: number, z: number, yaw: number) => { const at = berthOn(hood, x, z, yaw); if (at && running()) deed({ do: what, at }) }
  let looked = -Infinity
  /** A house next door can arrive long after the street, or be claimed later. A ship that still stands where the game put it makes room, and says so if the story knows its spot. */
  const giveWay = () => {
    if (performance.now() - looked < 1000 || nest() || aboard || call || !there) return
    const b = berthAt()
    const at = spot()
    if (Math.hypot(at.x - b.x, at.z - b.z) > 3) return
    looked = performance.now()
    const [x, z] = yard_!.at
    if (!PADS.some(([p, q]) => foreign(x + p, z + q))) return
    yard_ = null
    const to = berthAt()
    berth = start()
    if (story().ship) tell('park', to.x, to.z, to.yaw)
  }
  /** Takes over what the story says. Whoever sits in it knows better. */
  function sync() {
    giveWay()
    const [ship, knows] = [story().ship, !!hood.stand()]
    if (aboard && !seat) return void (heard = undefined)
    if (ship === heard && knows === placed_ && (ship || there === (shipThere() !== null)) && (ship || !knows || !running())) return
    ;[heard, placed_] = [ship, knows]
    if (shipThere() === null) return void ([there, call] = [false, null])
    if (!ship || !knows) {
      ;[there, berth, call] = [!ship || ship.at.on === 'earth', start(), null]
      // it runs, and has never been anywhere: this is where it stands
      if (!ship && knows && running()) { const s = spot(); tell('park', s.x, s.z, berth.yaw) }
      return
    }
    if (underWay(ship, moment())) return void (there = false)
    const s = spotOf(hood, ship.at)
    there = !!s
    if (s) berth = { at: hood.where(s.x, s.z), yaw: s.yaw }
  }
  /** Where it is right now, if it is under way. */
  function fare(ship: Ship & { from: Berth }): Omit<NonNullable<typeof call>, 'off' | 'pace'> | null {
    const now = moment()
    const [gone, all, left] = [now - ship.left, ship.there - ship.left, ship.there - now]
    const [a, b] = [spotOf(hood, ship.from), spotOf(hood, ship.at)]
    const land = (x: number, z: number) => (Math.hypot(x - v.eyes.position.x, z - v.eyes.position.z) < 2500 ? lift(x, z) : ahead(x, z))
    if (a && b) {
      const feet = Math.max(1, apart(ship.from, ship.at) * 3280.84)
      const w = onTheWay(feet, gone, all)
      const [x, z] = [a.x + (b.x - a.x) * w.along, a.z + (b.z - a.z) * w.along]
      const yaw = w.along > 0.985 || feet < 60 ? b.yaw : w.along <= 0 ? a.yaw : Math.atan2(-(b.x - a.x), -(b.z - a.z))
      return { x, z, high: land(x, z) + STANDS + w.high, over: w.high, yaw, tilt: Math.sin(Math.PI * w.along), power: w.power, left, feet: feet * (1 - w.along), to: b, seen: true }
    }
    // from another world it comes out of the sky, and to one it goes up into it
    const end = b ?? a
    if (!end) return null
    const t = b ? left : gone
    const w = outOfTheSky(t)
    const back = b ? w.back : -w.back
    const [x, z] = [end.x + Math.sin(end.yaw) * back, end.z + Math.cos(end.yaw) * back]
    return { x, z, high: land(end.x, end.z) + STANDS + w.high, over: w.high, yaw: end.yaw, tilt: b ? -0.4 : 0.6, power: w.power, left, feet: null, to: b, seen: t < SKY }
  }
  /** high: feet over the ground of the home, however the land lies. */
  /** How far the nose of the hull is ahead of the eyes in a turn, and where those were a moment ago. */
  const nose = { yaw: 0, pitch: 0, was: [berth.yaw, 0] }
  let hand = newWheel()
  /** The spot it is landing on by itself. */
  let down: { x: number; z: number; done: () => void } | null = null
  /** What one's own ship burns, how much sun there is on its panel, and for how long it has been awake: on sunlight, at night, it takes a while to get going. */
  const fuel_ = () => engineOf(story().kit)
  const sun = () => 0.12 + 0.88 * daylight().day
  let awake = 0
  /** And what the ship of a friend burns, while one sits in that. */
  let led = 1
  const s = { x: 0, z: 0, high: 0, yaw: berth.yaw, pitch: 0, roll: 0, v: new T.Vector3(), power: 0, gap: 0 }
  /** Whose ship it is that is flown, which shows by its color. */
  const hull = (who: string | undefined) => {
    if (who === whose) return
    whose = who
    ship.root.removeFromParent()
    pilot.root.removeFromParent()
    ship.dispose()
    ship = buildShip(hullOf(who))
    ship.root.add(pilot.root)
    v.scene.add(ship.root)
  }
  /** What its owner has bought for it on Exo: only on one's own. */
  const dressed = () => ship.wear(whose === me()?.id ? story().on : [])
  let aboard = false
  let seat = 0 // 0 is the one at the wheel; whoever has another one goes where the pilot goes
  const glance = { yaw: 0, pitch: 0 } // and looks around
  let idle = 0
  let homing = false
  /** Where it is flying to by itself, when that isn't home. */
  let goal: Goal | null = null
  let streams = true
  let parted = [0, 0] // the tile over which the streets were lost sight of
  let back = 31
  let fold = 0 // from 0, where the world stands, to 1, where it is a map
  let reach = 3200
  let ground = 0
  let flying = false
  let shown = 0 // how much of the far land has come out of the haze, for whoever is on foot
  let was = { near: 380, far: 2700 }
  const haze = new T.Color()
  const up = new T.Vector3(0, 1, 0)
  const tileOf = () => { const at = hood.where(s.x, s.z); return [at.e, at.s] }
  const spot = () => { if (call) return { x: call.x, z: call.z }; const [x, z] = hood.scene(berth.at); return { x, z } }
  /** The ground under the ship, from whoever knows it best. */
  function under(x: number, z: number) {
    const stand = hood.stand()
    if (streams && hood.reach(x, z) > 300) return lift(x, z)
    if (!stand) return lift(x, z)
    const { lat, lon } = earthAt(stand, ...hood.over(x, z))
    const g = quilt.ground(lat, lon)
    return g === null ? ground : g - stand.high
  }
  /** The ground further on, from the map alone: the streets there are not laid out yet. */
  function ahead(x: number, z: number) {
    const stand = hood.stand()
    if (!stand) return ground
    const { lat, lon } = earthAt(stand, ...hood.over(x, z))
    const g = quilt.ground(lat, lon)
    return g === null ? ground : g - stand.high
  }
  /** What stands there, so that nobody parks in an attic. */
  function roof(x: number, z: number) {
    if (!streams) return 0
    const h = hood.home()
    if (HOME.ZONES.some((q) => inside(q.outline, x - h.x, z - h.z))) return 31
    return hood.built(x, z) ? 27 : 0
  }
  sync()
  return {
    aboard: () => aboard,
    /** Whether the streets are worth loading. */
    streams: () => streams,
    state: s,
    /** What is in the way of whoever walks. */
    block() {
      if (aboard || call || !there) return []
      const { x, z } = spot()
      ship.show(shipThere() ?? 0)
      return placed(ship.shells(), x, STANDS, z, berth.yaw)
    },
    where: spot,
    /** Where it belongs, at home. */
    yard: berthAt,
    /** Whether there is any ship of one's own. */
    there: () => there,
    near: (x: number, y: number, z: number) => { const p = spot(); return !aboard && !call && there && y < 6 && Math.hypot(p.x - x, p.z - z) < REACH + 6 },
    board() {
      const p = spot()
      aboard = true
      hand = newWheel()
      seat = 0
      hull(me()?.id)
      beat = -Infinity
      ground = lift(p.x, p.z)
      Object.assign(s, { x: p.x, z: p.z, high: ground + STANDS, yaw: berth.yaw, pitch: -0.12, roll: 0, power: 0 })
      s.v.set(0, 0, 0)
      awake = 0
    },
    /** For whoever loads the page anew in the middle of a flight: how it hangs in the air, and back into it. */
    aloft: () => (aboard && !seat ? { high: s.high, yaw: s.yaw, pitch: s.pitch } : null),
    again(x: number, z: number, how: { high: number; yaw: number; pitch: number }) {
      aboard = true
      hand = newWheel()
      seat = 0
      hull(me()?.id)
      beat = -Infinity
      ground = lift(x, z)
      Object.assign(s, { x, z, high: how.high, yaw: how.yaw, pitch: how.pitch, roll: 0, power: 0 })
      s.v.set(0, 0, 0)
    },
    /** Lets one out next to it, or says why not. */
    leave(): { x: number; z: number; yaw: number } | string {
      if (s.gap > 9) return 'Land first: it is a long way down'
      aboard = false
      if (!seat) {
        ;[berth, there] = [{ at: hood.where(s.x, s.z), yaw: s.yaw }, true]
        // it can only be left by whoever was at the wheel
        tell('fly', s.x, s.z, s.yaw)
        tell('park', s.x, s.z, s.yaw)
        ;[heard, placed_] = [story().ship, !!hood.stand()]
      } else hull(me()?.id)
      seat = 0
      return { x: s.x - Math.cos(s.yaw) * (REACH + 1.5), z: s.z + Math.sin(s.yaw) * (REACH + 1.5), yaw: s.yaw }
    },
    /** Where it is on its way, and what is left of it. */
    called: () => call,
    /** Moves it along, wherever it is going. Says so when it has come down here. */
    come(seconds: number): boolean {
      sync()
      const { ship } = story()
      const was = call
      if ((aboard && !seat) || !underWay(ship, moment())) {
        call = null
        // the last word on where it stands
        if (was) (heard = undefined), sync()
        return !!was?.to && there
      }
      const c = fare(ship)
      if (!c) return (call = null), false
      const off: [number, number, number] = was ? was.off : [0, 0, 0]
      if (was && ship !== fared) { const [x, z] = [was.x - c.x, was.z - c.z]; off.splice(0, 3, ...(was.seen && Math.hypot(x, z) < 20_000 ? [x, z, was.high - c.high] : [0, 0, 0])) }
      fared = ship
      for (let i = 0; i < 3; i++) off[i] *= Math.exp(-1.3 * seconds)
      const at = { x: c.x + off[0], z: c.z + off[1], high: Math.max(c.high - c.over, c.high + off[2]) }
      const yaw = was ? was.yaw + Math.atan2(Math.sin(c.yaw - was.yaw), Math.cos(c.yaw - was.yaw)) * (1 - Math.exp(-2.6 * seconds)) : c.yaw
      const pace: [number, number, number] = was && seconds > 0 ? [(at.x - was.x) / seconds, (at.high - was.high) / seconds, (at.z - was.z) / seconds] : [0, 0, 0]
      call = { ...c, ...at, over: at.high - c.high + c.over, yaw, off, pace }
      return false
    },
    zoom: (k: number) => void (back = clamp(back * k, 18, 90)),
    /** Gets into the ship of somebody else. */
    join(n: number, lead: Lead, who: string) {
      hull(who)
      aboard = true
      seat = n
      Object.assign(glance, { yaw: 0, pitch: 0 })
      if (lead.ship) [s.x, s.z] = hood.scene(lead.ship.at)
      ground = lift(s.x, s.z)
      Object.assign(s, { high: ground + STANDS, yaw: lead.ship?.yaw ?? 0, pitch: 0, roll: 0, power: 0 })
      s.v.set(0, 0, 0)
    },
    seat: (n = seat) => (seat = n),
    hull: () => (aboard ? ship.root : null),
    /** What the others hear of it. */
    pose: (): ShipAt | undefined => aboard && !seat
      ? { at: hood.where(s.x, s.z), y: s.high, yaw: s.yaw, pitch: s.pitch, roll: s.roll, power: s.power, up: true, pace: s.v.toArray(), fuel: fuel_() }
      : call ? (call.seen ? { at: hood.where(call.x, call.z), y: call.high, yaw: call.yaw, pitch: 0, roll: 0, power: call.power, up: true, pace: call.pace, fuel: fuel_() } : undefined)
      : !there ? undefined : { at: berth.at, y: 0, yaw: berth.yaw, pitch: 0, roll: 0, power: 0, up: false, pace: [0, 0, 0], fuel: fuel_() },
    look(a: number, b: number) {
      if (seat) {
        glance.yaw += a
        glance.pitch = clamp(glance.pitch + b, -1.4, 1.4)
        return
      }
      pull(hand, a, b)
    },
    /** Whether it is low enough, over ground that is really there, to be told to land. */
    low: () => aboard && !seat && streams && s.gap > 0.6 && s.gap < LOW,
    landing: () => !!down,
    /** Has it go down on a spot by itself, or leaves that be. */
    settle(to: typeof down) { down = to; if (to) [homing, goal] = [false, null] },
    homing: (on = homing) => { if (!on) goal = null; return (homing = on) },
    /** Has it fly somewhere, or home. */
    fly(to: Goal | null) { goal = to; homing = true; down = null },
    goal: () => goal,
    /** What to have ready: the place it is headed for, or where it is, or nothing while everything rushes past. */
    next(): [number, number] | null {
      const fast = s.v.length()
      if (goal) { const [x, z] = hood.scene(goal.at); if (Math.hypot(x - s.x, z - s.z) < 60_000) return [x, z] }
      if (homing && !goal) { const h = berthAt(); if (Math.hypot(h.x - s.x, h.z - s.z) < 60_000) return [h.x, h.z] }
      return fast < 1600 ? [s.x, s.z] : null
    },
    /** The way home for as long as nobody steers: up out of the houses, over there, and down into the yard. */
    pilot(seconds: number): Stick {
      const h = berthAt()
      if (goal?.settle && streams) { const at = goal.settle(); if (at) goal = { ...at, name: goal.name } }
      const [tx, tz] = goal ? hood.scene(goal.at) : [h.x, h.z]
      const [x, z] = [tx - s.x, tz - s.z]
      const d = Math.hypot(x, z)
      const rest_ = goal ? (goal.yaw ?? s.yaw) : h.yaw
      const turn = (to: number, k: number) => void (s.yaw += Math.atan2(Math.sin(to - s.yaw), Math.cos(to - s.yaw)) * (1 - Math.exp(-k * seconds)))
      if (d < 26) {
        turn(rest_, 1.4)
        s.pitch += (-0.1 - s.pitch) * (1 - Math.exp(-2 * seconds))
        // slides over its place and sinks
        s.x += x * (1 - Math.exp(-1.5 * seconds))
        s.z += z * (1 - Math.exp(-1.5 * seconds))
        if (d < 1 && s.gap < 0.6) homing = false
        return { forward: 0, right: 0, up: d < 5 && !goal?.settle ? -1 : 0, boost: false }
      }
      // around the world it is quicker over the top
      if (d > 6e6) {
        turn(Math.atan2(-x, -z), 2)
        s.pitch += (1.1 - s.pitch) * (1 - Math.exp(-1.6 * seconds))
        return { forward: 1, right: 0, up: 1, boost: s.gap > 60 }
      }
      // it waits above the roofs for as long as those are still coming up
      const least = hood.reach(s.x, s.z) < 600 ? 650 : 60 + Math.min(40, d * 0.1)
      // the longer the way, the higher it goes
      const want = Math.max(least, Math.min(60_000, d * 0.3))
      if (s.gap < least * 0.6 && d > 60) return { forward: 0.25, right: 0, up: 1, boost: false }
      turn(Math.atan2(-x, -z), 2.4)
      if (least > 600 && d < 1500) return { forward: d > 700 ? 0.3 : 0, right: 0, up: s.gap > 700 ? -0.3 : 0, boost: false }
      s.pitch += (Math.max(-1, Math.min(0.5, Math.atan2(want - s.gap, d * 0.5))) - s.pitch) * (1 - Math.exp(-2.4 * seconds))
      return { forward: Math.min(1, d / 90 + 0.25), right: 0, up: 0, boost: d > s.gap * 1.2 && d > 900 }
    },
    /** Flies for a moment. Says so when the air is left behind. */
    steer(to: Stick, seconds: number, lead: Lead | null = null, /** It leaves the air. */ left?: () => void): Sailing | null {
      if (lead?.out) return { on: lead.out.on as Sailing['on'], at: lead.out.at, turn: new T.Quaternion(...lead.out.turn), pace: lead.out.pace }
      if (!seat && moment() - beat > BEAT) (beat = moment()), tell('fly', s.x, s.z, s.yaw)
      ground += (under(s.x, s.z) - ground) * (1 - Math.exp(-6 * seconds))
      let least = ground + STANDS + roof(s.x, s.z)
      // at a mile a second one has to look ahead, or the next mountain is a wall
      const quick = s.v.length()
      if (!lead && quick > 200 && s.high - ground < 12_000) for (const t of [0.15, 0.35, 0.7, 1.2]) {
        const g = ahead(s.x + s.v.x * t, s.z + s.v.z * t)
        const room = Math.min(260, quick * 0.05)
        const need = (g + STANDS + room - s.high) / t
        if (need > s.v.y) s.v.y += (need - s.v.y) * (1 - Math.exp(-9 * seconds))
      }
      s.gap = Math.max(0, s.high - least)
      if (lead) trail(lead, least, seconds)
      else if (down) sinkTo(down, least, seconds)
      else push(to, least, seconds)
      if (lead?.ship) led = lead.ship.fuel ?? 1
      const over = s.high - ground
      const rush = s.v.length()
      if (streams && (over > STREAM * (s.v.y < 0 ? 2.4 : 1.15) || rush > 3000)) [streams, parted] = [false, tileOf()]
      else if (!streams && rush < 1500 + over * 0.6 && over < (s.v.y < -50 ? STREAM * 2 : STREAM)) {
        // the streets are laid out around where one comes down
        const at = hood.where(s.x, s.z)
        hood.jump(at.e, at.s, Math.max(Math.abs(at.e - parted[0]), Math.abs(at.s - parted[1])) <= 3 ? false : true)
        ;[s.x, s.z] = hood.scene(at)
        streams = true
      }
      const stand = hood.stand()
      if (lead || !stand || s.high + stand.high < LEAVES || s.v.y < 0) return null
      left?.()
      const { lat, lon } = earthAt(stand, ...hood.over(s.x, s.z))
      const { f, at } = frame(lat, lon, s.high + stand.high)
      return { on: 'earth', at, turn: f.clone().multiply(new T.Quaternion().setFromEuler(new T.Euler(s.pitch, s.yaw, 0, 'YXZ'))), pace: s.v.clone().applyQuaternion(f).toArray(), light: daylight().key.clone().applyQuaternion(f), day: daylight().day, haze: haze.clone() }
    },
    /** Comes back out of space, over any part of the earth. */
    resume(to: Sailing) {
      const stand = hood.stand()
      if (!stand) return
      const { lat, lon } = fromGlobe(to.at)
      const [e, o] = stepsAt(stand, lat, lon)
      const [i, j] = [Math.floor(e), Math.floor(o)]
      hood.jump(i, j)
      streams = false
      parted = [NaN, NaN]
      const [a, b] = hood.sides()
      const [u, w] = [e - i, o - j]
      ;[s.x, s.z] = hood.scene({ e: i, s: j, x: a[0] * u + b[0] * w, z: a[1] * u + b[1] * w })
      const { f } = frame(lat, lon, 0)
      const own = f.clone().invert()
      const e_ = new T.Euler().setFromQuaternion(own.clone().multiply(to.turn), 'YXZ')
      Object.assign(s, { high: Math.hypot(...to.at) - Math.hypot(...frame(lat, lon, 0).at) - stand.high, yaw: e_.y, pitch: clamp(e_.x, -1.5, 1.5), roll: 0, power: 1 })
      s.v.set(...to.pace).applyQuaternion(own)
      aboard = true
      beat = -Infinity
      fold = 1
      const g = quilt.ground(lat, lon)
      if (g !== null) ground = g - stand.high
    },
    shift([x, z]: [number, number]) {
      if (call) [call.x, call.z] = [call.x - x, call.z - z]
      s.x -= x
      s.z -= z
      if (down) down = { ...down, x: down.x - x, z: down.z - z }
      ship.root.position.x -= x
      ship.root.position.z -= z
    },
    /** Puts the camera behind the ship, or in its seat. */
    eyes(behind: boolean, seconds: number) {
      const q = new T.Quaternion().setFromEuler(new T.Euler(s.pitch + (seat ? glance.pitch : 0), s.yaw + (seat ? glance.yaw : 0), 0, 'YXZ'))
      const flat = ease(s.gap, 0, 14)
      ship.root.position.set(s.x, s.high, s.z)
      if (seconds > 0) {
        // the nose goes into the bend first and the hull leans into it, whoever it is that steers
        const l = leans(Math.atan2(Math.sin(s.yaw - nose.was[0]), Math.cos(s.yaw - nose.was[0])) / seconds, (s.pitch - nose.was[1]) / seconds)
        const k = 1 - Math.exp(-7 * seconds)
        nose.yaw += ((seat ? 0 : l.yaw) - nose.yaw) * k
        nose.pitch += ((seat ? 0 : l.pitch) - nose.pitch) * k
        if (!seat) s.roll += (l.bank - s.roll) * k
        nose.was = [s.yaw, s.pitch]
      }
      // from the seat a hull that moves about is only in the way
      const much = behind ? 1 : 0.2
      ship.root.rotation.set((s.pitch * (0.6 + 0.4 * ease(s.gap, 15_000, 90_000)) + nose.pitch * much) * flat, s.yaw + nose.yaw * much * flat, clamp(s.roll, -0.85, 0.85) * flat * (seat ? 1 : much))
      const quick = clamp(s.v.length() / speedAt(s.gap, false), 0, 2)
      const off = behind ? new T.Vector3(0, back * 0.27, back * (1 + quick * 0.09)).applyQuaternion(q) : new T.Vector3(SEATS[seat][0], 2.35, SEATS[seat][2] - 0.4).applyQuaternion(ship.root.quaternion)
      v.eyes.position.set(s.x, s.high, s.z).add(off)
      v.eyes.position.y = Math.max(v.eyes.position.y, ground + 1.4)
      v.eyes.quaternion.copy(q)
      if (me()?.looks !== looks) {
        looks = me()?.looks
        pilot.dispose()
        pilot.root.removeFromParent()
        ship.root.add((pilot = sitter(paper, looks ?? undefined)).root)
      }
      pilot.root.position.set(...SEATS[seat])
      pilot.root.visible = behind
      dressed()
      ship.tick(seconds, { power: s.power, legs: s.gap < 60, on: true, fuel: seat ? led : fuel_(), sun: sun() })
      return quick
    },
    /** Everything there is to see from up there. Called when the eyes are where they are going to be. */
    scene(seconds: number, clear: number) {
      const e = v.eyes.position
      const fog = v.scene.fog
      dressed()
      if (!aboard && call) {
        ship.show(PIECES.length)
        ship.root.visible = call.seen && Math.hypot(call.x - e.x, call.z - e.z) < 30_000
        ship.root.position.set(call.x, call.high, call.z)
        // leans into it the way a helicopter does
        ship.root.rotation.set(-0.28 * ease(call.over, 5, 60) * call.tilt, call.yaw, 0)
        pilot.root.visible = false
        ship.tick(seconds, { power: call.power, legs: call.over < 60, on: true, fuel: fuel_(), sun: sun() })
      } else if (!aboard) {
        const parts = shipThere()
        ship.show(parts ?? 0)
        const p = spot()
        ship.root.visible = there && Math.hypot(p.x - e.x, p.z - e.z) < 1500
        ship.root.position.set(p.x, lift(p.x, p.z) + STANDS, p.z)
        ship.root.rotation.set(0, berth.yaw, 0)
        pilot.root.visible = false
        ship.tick(seconds, { power: 0, legs: true, on: false, fuel: fuel_(), sun: sun() })
      } else { ship.root.visible = true; ship.show(PIECES.length) }
      const stand = hood.stand()
      const land = aboard && !streams ? ground : lift(e.x, e.z)
      const over = e.y - land
      // it goes the other way a little later, or it would flutter
      const flies = !!stand && over > (flying ? 38 : 50)
      flying = flies
      if (fog instanceof T.Fog) {
        was = { near: fog.near, far: fog.far }
        haze.copy(fog.color)
      }
      // how far one sees on a day like this
      const [near_, far_] = [900, 26_000 + 190_000 * clear * clear]
      if (!flies && stand && hood.reach(e.x, e.z) > 0) {
        // on the ground the far land is the real one too, and comes out of the haze once it is drawn
        if (quilt.root.parent !== v.scene) v.scene.add(quilt.root)
        if (v.eyes.far !== 9e6) { Object.assign(v.eyes, { near: 0.2, far: 9e6 }); v.eyes.updateProjectionMatrix() }
        const { lat, lon } = earthAt(stand, ...hood.over(e.x, e.z))
        const { f, at } = frame(lat, lon, e.y + stand.high)
        const here = Math.max(700, Math.min(3300, hood.reach(e.x, e.z)))
        // nobody is watching yet while they are on their way, so everything goes to its place at once
        const unseen = travelling()
        reach += (here - reach) * (unseen ? 1 : 1 - Math.exp(-1.6 * seconds))
        const go = clear > 0.35 && (shown > 0 || quilt.share() > 0.97)
        shown = unseen ? +go : clamp(shown + (go ? seconds / 2.5 : -seconds / 1.5))
        const k = shown * shown
        const [near, far] = [was.near + (near_ - was.near) * k, was.far + (far_ - was.far) * k]
        if (fog instanceof T.Fog) Object.assign(fog, { near, far })
        fold = 0
        rise(e.x, e.z, reach, shown > 0)
        hood.root.visible = true
        quilt.root.visible = shown > 0
        quilt.mood({ haze, near, far, reach: far_, hole: reach, day: daylight().day, real: 0, sun: new T.Vector3(1, 0, 0), share: 1 })
        if (unseen || shown > 0 || ++idle % 3 === 0) quilt.tick({ eye: at, turn: f.invert(), at: e, scale: 1, camera: v.eyes, ground: land + stand.high }, seconds * (unseen ? 8 : shown > 0 ? 1 : 3))
        air.set(e, up, 0, 1, 0, haze)
        return
      }
      if (!flies) {
        shown = 0
        // whoever is about to leave finds the map drawn already
        if (stand && (aboard || Math.hypot(spot().x - e.x, spot().z - e.z) < 60) && ++idle % 6 === 0) {
          const { lat, lon } = earthAt(stand, ...hood.over(e.x, e.z))
          const { f, at } = frame(lat, lon, land + stand.high + 700)
          quilt.mood({ haze, near: 3000, far: 40_000, hole: 0, day: daylight().day, real: 0, sun: new T.Vector3(1, 0, 0), share: 1 })
          quilt.tick({ eye: at, turn: f.invert(), at: e, scale: 1, camera: v.eyes, ground: land + stand.high }, seconds * 6)
        }
        rise(e.x, e.z, 1e9)
        reach = 3300
        fold = 0
        hood.root.visible = true
        if (quilt.root.parent === v.scene) quilt.root.visible = false
        air.set(e, up, 0, 1, 0, haze)
        if (v.eyes.far !== 40_000) { Object.assign(v.eyes, { near: 0.2, far: 40_000 }); v.eyes.updateProjectionMatrix() }
        return
      }
      if (v.eyes.far !== 9e6) { Object.assign(v.eyes, { near: 0.6, far: 9e6 }); v.eyes.updateProjectionMatrix() }
      if (quilt.root.parent !== v.scene) v.scene.add(quilt.root)
      quilt.root.visible = true
      // ---------- where the world stands, and where it is a map ----------
      const here = streams ? Math.min(3300, hood.reach(e.x, e.z)) : 0
      reach += (here - reach) * (1 - Math.exp(-(here > reach ? 1.6 : 5) * seconds))
      fold = ease(over, 3000, 6200)
      const stands = Math.max(60, reach * (1 - fold))
      rise(e.x, e.z, stands, true)
      hood.root.visible = stands > 90
      // ---------- how far one sees ----------
      const open = Math.max(0, over - 60) * (clear + (1 - clear) * ease(over, 3000, 9000))
      shown = Math.max(shown, ease(over, 38, 300))
      const [near, far] = [was.near + (near_ - was.near) * shown + open * 9, was.far + (far_ - was.far) * shown + open * 60]
      if (fog instanceof T.Fog) Object.assign(fog, { near, far })
      const high = e.y + stand.high
      const { lat, lon } = earthAt(stand, ...hood.over(e.x, e.z))
      const { f, at } = frame(lat, lon, high)
      quilt.mood({ haze, near, far, hole: stands > 90 ? stands : 0, day: daylight().day, real: 0, sun: new T.Vector3(1, 0, 0), share: 1 })
      const pace = aboard ? s.v : new T.Vector3()
      quilt.tick({ eye: at, turn: f.clone().invert(), at: e, scale: 1, camera: v.eyes, ground: land + stand.high, pace: pace.clone().applyQuaternion(f).toArray() }, seconds)
      air.set(e, up, high, daylight().day, ease(over, 9000, 42_000), haze)
    },
    /** How much of the painted mountains there still is. */
    hazy: () => (hood.stand() ? 0 : 1),
    /** How much of the far land one can see is drawn, from 0 to 1. */
    far: () => quilt.share(),
    /** While someone is off the earth, nothing of it is drawn here. */
    hide() { ship.root.visible = false; air.mesh.visible = false },
    dispose() {
      rise(0, 0, 1e9)
      hood.root.visible = true
      if (quilt.root.parent === v.scene) quilt.root.removeFromParent()
      air.dispose()
      pilot.dispose()
      ship.dispose()
      Object.assign(v.eyes, { near: 0.2, far: 40_000 })
      v.eyes.updateProjectionMatrix()
    },
  }
  /** Down onto its spot, level and with its legs out. */
  function sinkTo(to: NonNullable<typeof down>, least: number, seconds: number) {
    s.v.set(...sink(s.v.toArray(), [to.x - s.x, to.z - s.z], s.gap, seconds))
    turning(hand, seconds)
    s.pitch += (0 - s.pitch) * (1 - Math.exp(-2.4 * seconds))
    s.x += s.v.x * seconds
    s.z += s.v.z * seconds
    s.high = Math.max(least, s.high + s.v.y * seconds)
    s.power += (0.5 - s.power) * (1 - Math.exp(-3 * seconds))
    if (s.high - least > 0.05 || !seconds) return
    s.v.set(0, 0, 0)
    down = null
    to.done()
  }
  /** Goes where it is steered. */
  function push(to: Stick, least: number, seconds: number) {
    // a solar panel at night: it gets there, but it has to be talked into it
    const sleepy = !fuel_() && daylight().day < 0.35
    if (to.forward || to.up > 0) { if (!awake && sleepy) note('A solar panel, at night. It is doing this from memory', 'fly'); awake += seconds }
    const fast = speedAt(s.gap, to.boost) * (sleepy ? 0.3 + 0.7 * ease(awake, 0, 14) : 1)
    // under way A and D are a rudder; at rest they push it aside
    const steers = to.forward > 0 && !homing
    const [a, b] = turning(hand, seconds, steers ? -to.right * TURNS : 0)
    s.yaw += a
    s.pitch = clamp(s.pitch + b, -1.5, 1.5)
    const want = new T.Vector3(to.right * (steers ? 0.2 : 0.6), 0, -to.forward).applyEuler(new T.Euler(s.pitch, s.yaw, 0, 'YXZ')).add(new T.Vector3(0, to.up * 0.6, 0)).multiplyScalar(fast)
    s.v.set(...carve(s.v.toArray(), want.toArray(), seconds))
    if (s.v.length() > fast * 1.4) s.v.setLength(fast * 1.4)
    s.x += s.v.x * seconds
    s.z += s.v.z * seconds
    s.high += s.v.y * seconds
    if (s.high < least) s.high += (least - s.high) * (1 - Math.exp(-14 * seconds))
    s.power += ((to.forward ? (to.boost ? Math.min(2.8, 1.7 + (+to.boost) * 0.4) : 1) : to.right || to.up ? 0.45 : 0.06) - s.power) * (1 - Math.exp(-5 * seconds))
  }
  /** Goes where the pilot goes: on at the last pace that was heard of, and gently back to where it really is. */
  function trail({ ship: p, age }: Lead, least: number, seconds: number) {
    if (!p) return
    const [x, z] = hood.scene(p.at)
    s.v.set(...p.pace)
    const to = { x: x + p.pace[0] * age, z: z + p.pace[2] * age, high: p.up ? p.y + p.pace[1] * age : least }
    const far = Math.hypot(to.x - s.x, to.z - s.z, to.high - s.high)
    const k = far > 400 + s.v.length() * 0.5 ? 1 : 1 - Math.exp(-5 * seconds)
    const turn = 1 - Math.exp(-7 * seconds)
    for (const n of ['x', 'z', 'high'] as const) {
      s[n] += s.v[n === 'high' ? 'y' : n] * seconds
      s[n] += (to[n] - s[n]) * k
    }
    s.yaw += Math.atan2(Math.sin(p.yaw - s.yaw), Math.cos(p.yaw - s.yaw)) * turn
    s.pitch += (p.pitch - s.pitch) * turn
    s.roll += (p.roll - s.roll) * turn
    s.power += (p.power - s.power) * turn
  }
  /** Turns the scene onto the globe there: right, up and down the plan. */
  function frame(lat: number, lon: number, high: number) {
    return { f: frameAt(lat, lon, hood.stand()!.turn), at: upAt(lat, lon).map((n) => n * (20_902_231 + high)) as [number, number, number] }
  }
}
export type Sail = ReturnType<typeof startSail>
