/**
 * Gus with a parcel in his hands: along the street and up to the front door, where it lands the moment the server counts it as arrived. He knocks, says one
 * thing and goes. The way is looked for on the ground as it is (rules/home/errandway.ts). Whoever isn't near finds everything at the door, and so does he if there is no way.
 */
import * as T from 'three'
import { HURRY, LOAD, longOf, paceFor, PILE, type Spot, spotOf, spread, STROLL, trip, wayFrom } from '@/rules/home/errandway'
import { swing } from '@/rules/home/doors'
import { turned } from '@/rules/home/house'
import { GUS, SMALL_TALK } from '@/rules/story/mail'
import type { Point } from '@/rules/home/plan'
import { walkable } from '@/rules/earth/roads'
import { off } from '@/rules/base/rough'
import { air, housesHere, type Open, push, support } from '@/rules/play/walk'
import { type Eyes, frontOf, lookedAt } from '@/scene/homes/around'
import { type Balloon, balloon } from '@/scene/people/bubble'
import { wayOff } from '@/scene/people/caller'
import { GUS as HIM } from '@/scene/people/cast'
import type { stepOf } from './doorstep'
import { hud, note, setHud } from '@/state/game'
import { round } from '@/state/gus'
import type { Neighborhood } from '@/scene/earth/neighborhood'
import { buildPerson, type Person } from '@/scene/people/person'
import type { startSound } from '@/engine/sound/sound'
import { moment, speak, story } from '@/state/story'
import { PARCEL } from '@/scene/things/trinkets'

type Step = ReturnType<typeof stepOf>
/** From how far away he can still be seen coming, in feet. Farther away nobody has to walk. */
const NEAR = 230
/** How long it takes to put something down, to get up again, and to knock, in seconds. */
const [DOWN, UP, KNOCK] = [1, 0.7, 1.5]
/** How far from the middle of a box he stands to put it down, and how far away it is while he carries it. */
const [AWAY, HELD] = [1.9, 1.5]
/** How much later than it should be a parcel may be because of him. After that it is simply there. */
const LATE = 45
const LINES = ['It rattles. It is supposed to.', 'Sign nothing. I never do.', 'Whatever it is, it is heavier than it looks.', 'This way up. I think.', 'From the Heap. My condolences.', 'I didn’t shake it. Much.', 'Nice door. Holds up well.', 'Next time order something that walks.', 'It isn’t red, and it isn’t a barrel. So it is safe to put down.']
const smooth = (k: number) => { const t = Math.max(0, Math.min(1, k)); return t * t * (3 - 2 * t) }
const turnTo = (o: T.Object3D, to: number, much: number) => void (o.rotation.y += Math.atan2(Math.sin(to - o.rotation.y), Math.cos(to - o.rotation.y)) * Math.min(1, much))

type Trip = {
  who: Person; boxes: T.Group[]; x: number; y: number; z: number
  /** The way to the door, and where he stands there. */ to: Point[]; back: Point[]; due: number; does: 'come' | 'down' | 'up' | 'door' | 'knock' | 'say' | 'go'; time: number
  /** Where the lowest of his boxes goes. */ n: number; slot: { x: number; y: number; z: number; turn: number }; /** By how many quarters the boxes are turned in his hands, so that they come to stand like the rest. */ quarter: number
  door: Point | null; says: Balloon | null; stuck: number; gates: Set<string>; left: number
}

export function startDelivery(scene: T.Object3D, hood: Neighborhood, sound: ReturnType<typeof startSound>, isOpen: Open, paper: string, ink: string) {
  /** Everything due up to then has been put down, or was never brought by anybody. */
  let mark = Math.floor(moment())
  /** How many of those that were due right then he couldn't carry as well. He comes back for them. */
  let short = 0
  let at: Step | null = null
  let look: { steps: ReturnType<typeof spread>; stand: Point } | null = null
  let ways: { spots: Spot[]; stand: Point } | null = null
  let gus: Trip | null = null
  let [wait, talked, said, aim] = [0, 0, Math.floor(Math.random() * LINES.length), false]
  const gates = () => housesHere().flatMap(({ house, spot }) => house.DOORS.filter((d) => d.gate).map((d) => { const [x, z] = turned(d.x, d.z, d.closed, [d.width / 2, 0]); const [a, b] = turned(spot.x, spot.z, spot.turn, [x, z]); return { id: d.id, x: a, z: b } }))
  const dues = () => { const all = story().parcels.map((p) => p.due); return [...all.filter((d) => d === mark).slice(0, short), ...all.filter((d) => d > mark)] }

  /** Whether somebody with a box could stand there, and how high. */
  const stands = (gate: Set<string>) => (x: number, z: number, was: number) => {
    const y = support(x, z, was)
    if (!Number.isFinite(y) || y < was - 1.3 || hood.wet(x, z)) return null
    const w = { x, y, z }
    push(w, (id) => gate.has(id) || isOpen(id), 0.85)
    return Math.hypot(w.x - x, w.z - z) < 0.05 ? y : null
  }
  const own = () => { const all = new Set(gates().map((g) => g.id)); const stand = stands(all); return (o: Point) => (u: number, v: number, was: number) => stand(at!.x + o[0] + u, at!.z + o[1] + v, was) }
  /** From the front of the house: aside and out. */
  const from = (u: number, v: number): Point => { const [x, z] = turned(0, 0, at!.turn, [u * at!.side, v]); return [x, z] }
  /** Where the next box goes, from the step, and where one stands to put it there. */
  function standFor(slot: number): Point {
    const [u, v] = spotOf(slot)
    const stand = own()([0, 0])
    for (const [a, b] of [[0, AWAY], [-AWAY, 0], [-1.4, 1.4], [1.4, 1.4], [AWAY, 0]] as Point[]) { const p = from(u + a, v + b); if (stand(p[0], p[1], at!.y) !== null) return p }
    return from(u, v + AWAY)
  }
  /** Begins to look for a way, with where he likes to walk: next to the street, and straight up to the door. */
  function search(slot: number) {
    const stand = standFor(slot)
    const here: Point = [at!.x + stand[0], at!.z + stand[1]]
    const roads = hood.charts().flatMap((c) => c.ways.filter((r) => walkable(r.kind) && !r.over).map((r) => ({ half: r.kind === 'walk' ? 0 : r.width / 2, line: r.line.map(([x, z]): Point => [x + c.at[0] - here[0], z + c.at[1] - here[1]]) }))).filter((r) => off(r.line, 0, 0) < 170)
    const [cos, sin] = turned(0, 0, at!.turn, [1, 0])
    const price = (u: number, v: number) => {
      let cost = Math.abs(u * cos + v * sin + 1.2 * at!.side) < 3 ? 0.75 : 1.1
      for (const { half, line } of roads) { const d = off(line, u, v); if (half && d < half) return 2.4; if (d < half + 6) cost = 0.7 }
      return cost
    }
    ways = null
    look = { stand, steps: spread(at!.y, own()(stand), price) }
  }
  /** Whether one would see him turn up there. */
  function seen(eyes: Eyes, x: number, y: number, z: number) {
    const [dx, dy, dz] = [x - eyes.x, y + 4 - eyes.y, z - eyes.z]
    const far = Math.hypot(dx, dz) || 1
    if (far > 190 || (-Math.sin(eyes.yaw) * dx - Math.cos(eyes.yaw) * dz) / far < 0.35) return false
    for (let k = 3; k < far - 2; k += 2.5) if (!air(eyes.x + (dx * k) / far, eyes.y + (dy * k) / far, eyes.z + (dz * k) / far)) return false
    return true
  }
  /** Where he turns up, once it is time for that: where nobody looks, and as far away as there is time for. */
  function begin(eyes: Eyes, due: number, many: number, slot: number) {
    const left = due - moment() - DOWN - 0.4
    const { spots, stand } = ways!
    const roads = hood.charts().flatMap((c) => c.ways.filter((r) => walkable(r.kind) && !r.over).map((r) => ({ half: r.kind === 'walk' ? 0 : r.width / 2, at: c.at, line: r.line })))
    const most = spots.reduce((n, s) => Math.max(n, s.far), 0)
    const rated = spots.filter((s, i) => i % 7 === 0 && s.far > Math.min(22, most * 0.6)).map((s) => {
      const [x, z] = [at!.x + stand[0] + s.u, at!.z + stand[1] + s.v]
      const beside = roads.some((r) => { const d = off(r.line, x - r.at[0], z - r.at[1]); return d < r.half + 6 && (!r.half || d > r.half) })
      return { s, x, z, worth: (beside ? 0 : 30) + Math.abs(s.far - 100) * 0.6 + (s.far / HURRY > left ? 200 + s.far : 0) }
    }).sort((a, b) => a.worth - b.worth)
    const one = rated.slice(0, 90).find(({ s, x, z }) => !seen(eyes, x, s.y, z)) ?? (left < -8 ? rated.sort((a, b) => b.s.far - a.s.far)[0] : null)
    if (!one || one.s.far / STROLL < left) return
    const stand_ = own()(stand)
    const way = wayFrom(one.s, stand_).map((p): Point => [at!.x + stand[0] + p.u, at!.z + stand[1] + p.v])
    // away again he goes on along the street, as far as anybody can see
    const street = one.worth < 100 ? wayOff(hood, at!).slice(2) : []
    const [u, v] = spotOf(slot)
    const [x, z] = from(u, v)
    const who = buildPerson(paper, HIM)
    const boxes = Array.from({ length: many }, () => { const o = hood.thing('parcel', PARCEL); scene.add(o); return o })
    scene.add(who.root)
    round.by = 'parcels'
    gus = { who, boxes, x: one.x, y: one.s.y, z: one.z, to: way.slice(1), back: [...way.toReversed(), ...street], due, does: 'come', time: 0, n: slot, quarter: 0, slot: { x: at!.x + x, y: at!.y + PILE[slot][1], z: at!.z + z, turn: (-at!.turn * Math.PI) / 180 }, door: doorSpot(stand), says: null, stuck: 0, gates: new Set(), left: 0 }
    const next = way[1] ?? way[0]
    who.root.rotation.y = Math.atan2(one.x - next[0], one.z - next[1])
    const last = way.at(-1)!
    gus.quarter = Math.round((gus.slot.turn - Math.atan2(last[0] - gus.slot.x, last[1] - gus.slot.z)) / (Math.PI / 2))
    place(gus)
    carry(gus, 0)
  }
  /** Right in front of the door, as close as he gets: for knocking. From where he stands with the box, without anything in between. */
  function doorSpot(stand: Point): Point | null {
    const f = frontOf(hood)
    const free = stands(new Set())
    let best: Point | null = null
    let y = at!.y
    // the level of the step, seen from the front: how far in it is
    const [, deep] = turned(0, 0, -f.turn, [at!.x - f.at[0], at!.z - f.at[1]])
    for (let d = -deep - 1; d < -deep + 12; d += 0.25) { const p = turned(f.at[0], f.at[1], f.turn, [0, -d]); const up = free(p[0], p[1], y); if (up === null || Math.abs(up - at!.y) > 0.4) { if (best) break; continue } best = p; y = up }
    if (!best) return null
    const [a, b] = [at!.x + stand[0], at!.z + stand[1]]
    const long = Math.hypot(best[0] - a, best[1] - b)
    for (let k = 0.3; k < long; k += 0.3) if (free(a + ((best[0] - a) * k) / long, b + ((best[1] - b) * k) / long, at!.y) === null) return null
    return best
  }
  const place = (g: Trip) => void g.who.root.position.set(g.x, g.y, g.z)
  const [L, R, UPRIGHT] = [new T.Vector3(), new T.Vector3(), new T.Vector3(0, 1, 0)]
  /** The boxes in his hands, and his hands on the boxes. low: from 0, in front of his chest, to 1, where it is going to stand. */
  function carry(g: Trip, low: number, moving = 0) {
    const n = g.boxes.length
    const o = g.who.root
    const bob = Math.sin(performance.now() / 95) * 0.025 * moving
    const [sin, cos] = [Math.sin(o.rotation.y), Math.cos(o.rotation.y)]
    // a high stack is carried lower, with longer arms
    const held = [g.x - sin * HELD, g.y + [2.95, 2.75, 2.62, 2.55][n - 1] + bob, g.z - cos * HELD]
    const [x, y, z] = [g.slot.x, g.slot.y, g.slot.z].map((v, i) => held[i] + (v - held[i]) * low)
    const was = o.rotation.y + (g.quarter * Math.PI) / 2
    const yaw = was + Math.atan2(Math.sin(g.slot.turn - was), Math.cos(g.slot.turn - was)) * low
    g.boxes.forEach((b, i) => {
      const [p, q] = [PILE[g.n + i], PILE[g.n]]
      const [u, v] = [(p[0] - q[0]) * at!.side, p[2] - q[2]]
      b.position.set(x + (u * Math.cos(yaw) + v * Math.sin(yaw)), y + i * 1.21, z + (v * Math.cos(yaw) - u * Math.sin(yaw)))
      // it leans a little with every step, the higher the more
      b.position.x += Math.cos(yaw) * Math.sin(performance.now() / 190) * 0.02 * i * moving
      b.rotation.y = yaw + p[3]
    })
    const b = g.boxes[0]
    b.updateMatrixWorld()
    o.updateMatrixWorld()
    // under its near corners on the way, and up its sides before it stands
    const up = smooth(low * 1.6)
    const half = g.quarter % 2 ? 0.55 : 0.75
    for (const [p, k] of [[L, -1], [R, 1]] as const) o.worldToLocal(b.localToWorld(p.set(k * (half - 0.14 + 0.14 * up), 0.34 * up, 0.16 - (k > 0 ? 0.12 : 0)).applyAxisAngle(UPRIGHT, (-g.quarter * Math.PI) / 2)))
    g.who.bear([L, R], 1 - up)
  }
  function leave() {
    if (!gus) return
    gus.says?.dispose()
    gus.who.root.removeFromParent()
    gus.who.dispose()
    for (const b of gus.boxes) b.removeFromParent()
    for (const id of gus.gates) if (isOpen(id)) swing(id)
    gus = null
    round.by = null
  }
  const tell = () => {
    const now = moment()
    const [late, door] = [dues().filter((d) => d <= now).length, !!gus && ['down', 'up', 'door', 'knock', 'say'].includes(gus.does)]
    const was = hud().bringing
    if (late || door ? was?.late !== late || was.door !== door : was) setHud({ bringing: late || door ? { late, door } : null })
  }

  /** One step to where he is going, around whoever stands there. True once he is there. */
  function step(g: Trip, eyes: Eyes, seconds: number, pace: number): boolean {
    const [tx, tz] = g.to[0]
    const [dx, dz] = [tx - g.x, tz - g.z]
    const far = Math.hypot(dx, dz)
    const go = pace * seconds
    if (far <= Math.max(go, 0.08)) { [g.x, g.z] = [tx, tz]; g.to.shift(); g.stuck = 0 } else {
      const w = { x: g.x + (dx / far) * go, y: g.y, z: g.z + (dz / far) * go }
      const [ex, ez] = [w.x - eyes.x, w.z - eyes.z]
      const e = Math.hypot(ex, ez) || 1
      const room = 2.3
      if (eyes.afoot && e < room && Math.abs(eyes.y - 5 - g.y) < 4) { const k = (room - e) / e; w.x += ex * k + (dz / far) * go * 0.8; w.z += ez * k - (dx / far) * go * 0.8 }
      // whatever has come to stand there since: around it, and if that takes too long, past it
      if (g.stuck < 2.5) push(w, isOpen, 0.6)
      const gone = Math.hypot(w.x - g.x, w.z - g.z)
      g.stuck = far - Math.hypot(tx - w.x, tz - w.z) < go * 0.35 ? g.stuck + seconds : Math.max(0, g.stuck - seconds)
      if (gone > go * 2.5) { w.x = g.x + ((w.x - g.x) / gone) * go * 2.5; w.z = g.z + ((w.z - g.z) / gone) * go * 2.5 }
      if (gone > 0.002) turnTo(g.who.root, Math.atan2(g.x - w.x, g.z - w.z), seconds * 7)
      ;[g.x, g.z] = [w.x, w.z]
      // somebody stands where he wants to
      if (g.stuck > 4 || (far < 2.4 && g.stuck > 1.2)) { g.to.shift(); g.stuck = 0 }
    }
    const y = support(g.x, g.z, g.y)
    if (Number.isFinite(y)) g.y += (y - g.y) * Math.min(1, seconds * 11)
    for (const d of gates()) {
      const by = Math.hypot(d.x - g.x, d.z - g.z)
      if (by < 4.2 && !isOpen(d.id)) { swing(d.id); g.gates.add(d.id); if (Math.hypot(d.x - eyes.x, d.z - eyes.z) < 60) sound.tock(0.7) }
      else if (by > 5.5 && g.gates.has(d.id)) { g.gates.delete(d.id); if (isOpen(d.id)) swing(d.id) }
    }
    return !g.to.length
  }
  function move(g: Trip, eyes: Eyes, seconds: number) {
    const { who } = g
    const near = Math.hypot(eyes.x - g.x, eyes.z - g.z)
    const heard = near < 90
    const talks = hud().talk?.who === GUS && near < 12
    g.time += seconds
    const next = (does: Trip['does']) => { g.does = does; g.time = 0 }
    const facing = (x: number, z: number) => turnTo(who.root, Math.atan2(g.x - x, g.z - z), seconds * 7)
    let pace = 0
    if (g.does === 'come') {
      const way = [{ u: g.x, v: g.z }, ...g.to.map(([u, v]) => ({ u, v }))]
      if (g.to.length) { pace = paceFor(longOf(way), g.due - moment() - DOWN - 0.3); step(g, eyes, seconds, pace) }
      else { facing(g.slot.x, g.slot.z); if (g.time > 0.3 && moment() >= g.due - DOWN) next('down') }
      if (g.to.length) g.time = 0
    } else if (g.does === 'go' && g.to.length && !talks) { pace = STROLL; step(g, eyes, seconds, pace) }
    else if (g.does === 'door') {
      if (talks) facing(eyes.x, eyes.z)
      else if (g.to.length) { pace = STROLL * 0.7; step(g, eyes, seconds, pace) }
      else if (g.time > 0.25) next('knock')
    } else if (g.does === 'down' || g.does === 'up') facing(g.slot.x, g.slot.z)
    else if (g.does === 'knock') { const [x, z] = turned(g.x, g.z, at!.turn, [0, -3]); facing(x, z) } else if (near < 16) facing(eyes.x, eyes.z)
    place(g)
    who.stride(seconds, pace, true)
    who.look(near < 25 && (g.does !== 'down') ? new T.Vector3(eyes.x, eyes.y, eyes.z) : null)
    if (g.does === 'come') carry(g, 0, pace ? 1 : 0)
    if (g.does === 'down' || g.does === 'up') {
      const k = g.does === 'down' ? smooth(g.time / DOWN) : 1 - smooth(g.time / UP)
      who.stoop(k * Math.max(0.12, 1 - Math.max(0, g.slot.y - g.y) * 0.36))
      if (g.does === 'down') {
        carry(g, k)
        if (g.time >= DOWN && moment() >= g.due) {
          // from here on it is one of the pile
          for (const b of g.boxes) b.removeFromParent()
          const all = dues().filter((d) => d <= g.due).length
          mark = g.due
          short = Math.max(0, all - g.boxes.length)
          who.bear(null)
          if (heard) sound.thump(6)
          g.left = g.boxes.length
          g.boxes = []
          next('up')
        }
      } else if (g.time > UP) { if (g.door) g.to = [g.door]; next('door') }
    }
    if (g.does === 'knock') {
      // three times, with the knuckles
      const beat = g.time / 0.32
      const [x, y, z] = [0.24, 4.35, -1.02 - (beat > 0.6 && beat < 3.6 ? 0.2 * Math.max(0, Math.cos((beat - 1) * Math.PI * 2)) : 0)]
      who.hand(1, R.set(x, y, z), undefined, smooth(g.time / 0.25) * (1 - smooth((g.time - KNOCK + 0.3) / 0.3)))
      if (Math.floor(beat) !== Math.floor((g.time - seconds) / 0.32) && beat >= 1 && beat < 4 && heard) sound.thump(5)
      if (g.time > KNOCK) {
        who.hand(1, null)
        note(g.left > 1 ? `Gus has put ${g.left} parcels at your front door` : 'Gus has put a parcel at your front door', 'door')
        if (near < 60) { g.says = balloon(LINES[said++ % LINES.length], false, paper, ink); scene.add(g.says.o); if (near < 40) sound.mumble(false) }
        next('say')
      }
    }
    if (g.does === 'say' && g.time > 2.8 && !talks) { g.says?.dispose(); g.says = null; g.to = g.back; next('go') }
    if (g.says) { g.says.o.position.set(g.x, g.y + 6.9, g.z); g.says.grow(Math.min(g.time / 0.16, (2.8 - g.time) / 0.12 + (talks ? 9 : 0))) }
    if (g.says || talks) who.talk(true)
    else if (g.does === 'go') who.talk(false)
    if (g.does === 'go' && (!g.to.length || near > 260 || (g.time > 7 && near > 20 && !seen(eyes, g.x, g.y, g.z)))) leave()
  }

  return {
    /** How many that count as arrived are still in his hands. */
    owes: () => { const now = moment(); return dues().filter((d) => d <= now).length },
    /** Whether he is out here right now. */
    here: () => !!gus,
    key(code: string): boolean {
      if (code !== 'KeyE' || !aim) return false
      speak(GUS, [SMALL_TALK[talked++ % SMALL_TALK.length]])
      return true
    },
    hint: () => (aim ? { say: 'Gus, the mailman', hint: 'E to say hello' } : null),
    /** pile: how many boxes stand there already. */
    tick(eyes: Eyes, seconds: number, pile: number, step: () => Step) {
      aim = false
      if ((wait -= seconds) < 0) {
        wait = 0.3
        const all = dues()
        round.next = all.length > 0
        if (!gus && all.length) {
          at ??= step()
          const now = moment()
          const away = Math.hypot(at.x - eyes.x, at.z - eyes.z) > NEAR
          const slot = Math.min(PILE.length - 1, pile)
          const next = trip(all, LOAD - (slot % LOAD))!
          // nobody is there to see it, or he has not found the way: it is there all the same
          if (away || now > Math.min(...all) + LATE) { if (now >= Math.min(...all)) [mark, short] = [Math.floor(now), 0]; look = ways = null }
          else if (!look && !ways) search(slot)
          else if (ways && round.by !== 'mail') begin(eyes, next.due, next.many, slot)
        } else if (!all.length && !gus) { [mark, short] = [Math.max(mark, Math.floor(moment()) - 1), 0]; at = look = ways = null }
        tell()
      }
      if (look) {
        const { steps, stand } = look
        const till = performance.now() + 3
        // on a slow machine he sets off from as far as was looked by then
        const hurry = Math.min(...dues()) - moment() < 14
        do {
          const s = steps.next()
          if (s.done || (hurry && s.value.length > 1500)) { ways = { spots: s.value, stand }; look = null }
        } while (look && performance.now() < till)
      }
      if (!gus) return
      const g = gus
      // one was opened or came while he walked: his go on whatever stands there now
      const n = Math.min(PILE.length - g.boxes.length, pile)
      if (g.does === 'come' && at && n !== g.n) { const [u, v] = spotOf(n); const [x, z] = from(u, v); Object.assign(g.slot, { x: at.x + x, y: at.y + PILE[n][1], z: at.z + z }); g.n = n }
      move(g, eyes, Math.min(0.1, seconds))
      if (gus) aim = !!lookedAt(eyes, [{ x: g.x, y: g.y, z: g.z, mid: 4.4 }], 9, undefined, 0.9)
      else at = look = ways = null
    },
    shift([x, z]: readonly [number, number]) {
      if (at) at = { ...at, x: at.x - x, z: at.z - z }
      if (!gus) return
      const by = ([a, b]: Point): Point => [a - x, b - z]
      Object.assign(gus, { x: gus.x - x, z: gus.z - z, to: gus.to.map(by), back: gus.back.map(by), door: gus.door && by(gus.door), slot: { ...gus.slot, x: gus.slot.x - x, z: gus.slot.z - z } })
      for (const b of gus.boxes) (b.position.x -= x), (b.position.z -= z)
      place(gus)
    },
    dispose() { leave(); round.next = false; setHud({ bringing: null }) },
  }
}
