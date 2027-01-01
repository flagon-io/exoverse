/** Work that pays: parcels to bring to front doors, and people who want to go somewhere. */
import * as T from 'three'
import type { Where } from '@/rules/base/answers'
import { type Car, pace } from '@/rules/play/drive'
import { clock, round } from '@/rules/story/errands'
import type { Point } from '@/rules/home/plan'
import { setOff, somewhere } from '@/rules/earth/roads'
import { hud, type JobKind, note, setHud } from '@/state/game'
import type { Neighborhood } from '@/scene/earth/neighborhood'
import { buildPerson, type Person } from '@/scene/people/person'
import { pen } from '@/engine/paint/solid'
import { WORK } from '@/rules/story/money'
import { earn, feat, purse, setPurse } from '@/state/purse'
import type { Sound } from '@/engine/sound/sound'

export type Me = { x: number; y: number; z: number; car: Car | null; /** How hard something was just hit. */ jolt: number }
const PARCELS = 5
const far = (feet: number) => (feet < 1000 ? `${Math.round(feet / 10) * 10} ft` : `${(feet / 5280).toFixed(1)} mi`)
const pick = <V>(all: V[]) => all[Math.floor(Math.random() * all.length)]
const HELLO = ['Quick as you can, please.', 'Mind the mailboxes.', 'I left the oven on.', 'No rush. Well, some rush.', 'My cat is expecting me.', 'Left. No, the other left.']
const THANKS = ['Smooth ride!', 'I have seen worse.', 'Keep the change.', 'Five stars.', 'My stomach will follow later.']

type Parcels = { kind: 'parcels'; stops: Where[]; done: number; time: number; paid: number }
type Taxi = { kind: 'taxi'; at: Where; person: Person; riding: boolean; long: number; time: number; most: number; calm: number; trips: number; paid: number }

let kept: { when: number; job: Parcels | Taxi } | null = null

export function startJobs(scene: T.Object3D, hood: Neighborhood, { paper }: { paper: string }, sound: Sound) {
  let job: Parcels | Taxi | null = null
  let count = 0
  const pieces = () => hood.charts().map((c) => c.roads)
  const root = new T.Group()
  scene.add(root)

  // ---------- what the jobs put in the street ----------
  const box = new T.BoxGeometry(1.5, 1, 1.1).translate(0, 0.5, 0)
  const [card, tape] = [new T.MeshLambertMaterial({ color: paper }), pen(0.8)]
  const edges = new T.EdgesGeometry(box)
  const left: { at: Where; o: T.Object3D; until: number; end: () => void }[] = []
  let time = 0
  function leave(at: Where, o: T.Object3D, long: number, end = () => {}) {
    const [x, z] = hood.scene(at)
    o.position.set(x, 0, z)
    root.add(o)
    left.push({ at, o, until: time + long, end })
  }
  /** Beside some street between so and so far from there. */
  function beside(from: Point, near: number, most: number): Point | null {
    for (let n = 0; n < 8; n++) {
      const corner = somewhere(pieces(), from, near, most, true, Math.random)
      const g = corner && setOff(pieces(), corner, true, Math.random)
      if (g) return [g.x, g.z]
    }
    return null
  }
  function stand([x, z]: Point): Person {
    const person = buildPerson(paper, Math.random(), undefined, { does: (['watch', 'hips', 'fold', 'watch'] as const)[Math.floor(Math.random() * 4)] })
    person.root.position.set(x, 0, z)
    person.root.rotation.y = Math.random() * 6
    root.add(person.root)
    return person
  }
  const gone = (p: Person) => {
    p.root.removeFromParent()
    p.dispose()
  }

  // ---------- parcels ----------
  function parcels(me: Me) {
    const doors = round(hood.charts().map((c) => ({ at: c.at, buildings: c.buildings, roads: c.ways })), [me.x, me.z], PARCELS, Math.random)
    if (!doors.length) return false
    job = { kind: 'parcels', stops: doors.map(([x, z]) => hood.where(x, z)), done: 0, time: 0, paid: 0 }
    return true
  }
  function deliver(j: Parcels) {
    const o = new T.Group().add(new T.Mesh(box, card), new T.LineSegments(edges, tape))
    o.children[0].castShadow = true
    leave(j.stops[j.done++], o, 600)
    // a van that stands around the corner counts too, as long as it is one's own
    const pay = Math.round(15 * (purse().rides.includes('van') ? 1.5 : 1))
    j.paid += pay
    earn('parcel', pay)
    const last = j.done === j.stops.length
    sound.chime(last)
    note(`Delivered  +$${pay}`)
    if (!last) return
    const [took, best] = [Math.round(j.time), purse().best.parcels]
    const record = j.stops.length === PARCELS && (!best || took < best)
    if (record) setPurse({ best: { ...purse().best, parcels: took } })
    const bonus = record && best ? 50 : 0
    if (bonus) earn('parcel', bonus)
    finish(`All delivered in ${clock(took)}`, `You made $${j.paid + bonus}. ${record ? (best ? 'A new best, with $50 on top.' : 'That is the time to beat.') : `Your best is ${clock(best)}.`}`)
  }

  // ---------- taxi ----------
  function fare(me: Me, trips: number, paid: number) {
    const at = beside([me.x, me.z], 200, 900) ?? beside([me.x, me.z], 60, 2000)
    if (!at) return false
    job = { kind: 'taxi', at: hood.where(...at), person: stand(at), riding: false, long: 0, time: 0, most: 0, calm: 1, trips, paid }
    return true
  }
  function stopped(j: Taxi, me: Me) {
    const [x, z] = hood.scene(j.at)
    if (!j.riding) {
      const to = beside([x, z], 900, 2600) ?? beside([x, z], 400, 2600)
      if (!to) return
      j.person.root.visible = false
      j.long = Math.hypot(to[0] - x, to[1] - z)
      Object.assign(j, { riding: true, at: hood.where(...to), time: 0, most: j.long / 21 + 14, calm: 1 })
      sound.door()
      note(`“${pick(HELLO)}”`)
      return
    }
    const quick = Math.max(0, 1 - j.time / j.most)
    const [base, tip] = [Math.round(8 + j.long / 60), Math.round((8 + j.long / 60) * (0.25 + quick * 1.5) * Math.max(0, j.calm))]
    earn('fare', Math.min(WORK.fare, base + tip))
    feat('fares', 1)
    sound.door()
    sound.chime(true)
    note(`Fare $${base}, tip $${tip}`)
    note(tip ? `“${pick(THANKS)}”` : '“I will walk home.”')
    const { person } = j
    person.root.visible = true
    leave(j.at, person.root, 12, () => gone(person))
    if (!fare(me, j.trips + 1, j.paid + base + tip)) finish('No one else is waiting', `You made $${j.paid + base + tip}.`)
  }

  // ---------- all of them ----------
  function clean() {
    if (job?.kind === 'taxi' && !left.some((l) => l.o === (job as Taxi).person.root)) gone(job.person)
    job = null
  }
  let shown = 0
  function finish(title: string, say: string) {
    const kind = job!.kind
    clean()
    const mine = ++shown
    setHud({ job: { kind, title, say, over: true } })
    setTimeout(() => shown === mine && setHud({ job: null }), 12_000)
  }
  if (kept && performance.now() - kept.when < 20_000) {
    const { job: j } = kept
    if (j.kind === 'parcels') job = j
    else {
      const person = stand(j.riding ? [0, 0] : hood.scene(j.at))
      person.root.visible = !j.riding
      job = { ...j, person }
    }
  }
  kept = null
  return {
    start(kind: JobKind, me: Me): boolean {
      clean()
      shown++
      setHud({ job: null })
      return { parcels: () => parcels(me), taxi: () => fare(me, 0, 0) }[kind]()
    },
    stop() {
      clean()
      shown++
      setHud({ job: null })
    },
    target(): Point | null {
      if (job?.kind === 'parcels') return hood.scene(job.stops[job.done])
      if (job?.kind === 'taxi') return hood.scene(job.at)
      return null
    },
    tick(me: Me, seconds: number) {
      count++
      time += seconds
      for (let i = left.length - 1; i >= 0; i--)
        if (left[i].until < time) {
          left[i].o.removeFromParent()
          left[i].end()
          left.splice(i, 1)
        }
      const j = job
      if (!j) return
      j.time += seconds
      const [x, z] = j.kind === 'parcels' ? hood.scene(j.stops[j.done]) : hood.scene(j.at)
      const d = Math.hypot(x - me.x, z - me.z)
      if (j.kind === 'parcels') {
        if (d < 5.5 && !me.car && Math.abs(me.y) < 4) return deliver(j)
        const best = purse().best.parcels
        if (count % 6 === 0) setHud({ job: { kind: 'parcels', title: `Parcel ${j.done + 1} of ${j.stops.length}, ${far(d)}`, say: `${clock(j.time)}${best ? `, best ${clock(best)}` : ''}. Up to the door on foot.` } })
        return
      }
      if (me.jolt > 5) j.calm -= 0.3
      if (!j.riding) j.person.wave(seconds)
      if (d < 26 && me.car && Math.abs(pace(me.car)) < 4) return stopped(j, me)
      if (count % 6 === 0) {
        const rest = Math.max(0, j.most - j.time)
        setHud({ job: { kind: 'taxi', title: j.riding ? `Take them there, ${far(d)}` : `Someone is waving, ${far(d)}`, say: `${j.riding ? `${rest ? `${clock(rest)} for a good tip` : 'Late, so a small tip'}${j.calm < 1 ? ', and they are holding on tight' : ''}.` : 'Stop next to them.'}${j.trips ? ` ${j.trips} so far, $${j.paid}.` : ''}` } })
      }
    },
    /** The middle of the world has moved. */
    shift() {
      for (const l of left) [l.o.position.x, l.o.position.z] = hood.scene(l.at)
      if (job?.kind === 'taxi') [job.person.root.position.x, job.person.root.position.z] = job.riding ? [0, 0] : hood.scene(job.at)
    },
    /** again: the same game goes on in other colors, and with it all work. */
    dispose(again: boolean) {
      if (again && job) kept = { when: performance.now(), job }
      clean()
      shown++
      for (const l of left) l.end()
      root.removeFromParent()
      for (const o of [box, edges, card, tape]) o.dispose()
      setHud({ job: kept ? hud().job : null })
    },
  }
}
