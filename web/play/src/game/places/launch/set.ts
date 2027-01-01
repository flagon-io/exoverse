/**
 * What moves on the launch site while one is there: the bus over the water, a rocket full of oranges that goes up by the clock, doors, the
 * lift, a mirror, and the seat at the end of all that. Where it all is and how fast it goes is in rules/space/launch.ts.
 */
import { serverNow } from '@/rules/base/clock'
import * as T from 'three'
import { BUS, busAt, DOORS, FLAT, FREIGHT, freightAt, freightHigh, freightLean, GONE, HIGH, HOLD, late, LIFT, liftAt, MIRROR, ROOMS, STAND, TOP, TOWER, WHITE } from '@/rules/space/launch'
import { landmark } from '@/rules/earth/landmarks'
import { inside, rect, turned } from '@/rules/home/house'
import { PLAIN } from '@/rules/people/looks'
import { past, rode } from '@/rules/story/story'
import { addGround, type Bare, dropLot, moveLot } from '@/rules/play/walk'
import { daylight } from '@/scene/light/daylight'
import type { Here, Set } from '@/game/work/hunt'
import { lamplit } from '@/game/work/hunt'
import { still } from '@/scene/earth/land'
import { Kit } from '@/scene/earth/landmarks'
import { me as myself } from '@/state/me'
import { buildPerson } from '@/scene/people/person'
import { meshOf, pen, type Solid } from '@/engine/paint/solid'
import { note } from '@/state/game'
import { did, speak, story } from '@/state/story'
import { bar, scrap, thing } from '@/scene/space/surface'
import { board as sign, lit } from '@/game/places/towns'
import { helmet, suited } from './cabin'
import { board, soon } from './gate'
import { insideOf } from './inside'
import { buildPlume } from './plume'
import { carton } from './things'
import { freighter } from './site'
import type { Roar } from './sound'

const { sin, cos, PI, min, max, abs, hypot, floor, exp } = Math
const paint = (c: string) => new T.Color(c)
const box = (s: Solid, x: number, y: number, z: number, w: number, h: number, d: number, c: string) => s.add(new T.BoxGeometry(w, h, d).translate(x, y + h / 2, z), paint(c), 30)
const put = <O extends T.Object3D>(o: O, x: number, y: number, z: number, turn = 0) => (o.position.set(x, y, z), (o.rotation.y = turn), o)
const [WHITE_, APRICOT, TEAL, DARK, STEEL, YELLOW, GLASS] = ['#f6f2e8', '#ff8f45', '#2f7f8a', '#333846', '#b7bec4', '#ffd35a', '#27465c']
const F = FLAT + 0.1

// ---------- the bus ----------
/** Its floor over the road, and the step up to it. One gets in on its right side, and out there as well. */
const DECK = 1.7
function bus() {
  const { w, d } = BUS
  const [x, z] = [w / 2, d / 2]
  return thing((s) => {
    box(s, 0, 0.8, 0, w, DECK - 0.8, d, TEAL); box(s, 0, DECK, 0, w - 0.4, 0.06, d - 0.4, '#8f959f')
    // the sides up to the windows, with a door on the right near the front, which is at -z
    box(s, -x + 0.1, DECK, 0, 0.2, 2.6, d, WHITE_); box(s, x - 0.1, DECK, 3.2, 0.2, 2.6, d - 6.4, WHITE_); box(s, x - 0.1, DECK, -z + 0.7, 0.2, 2.6, 1.4, WHITE_)
    box(s, 0, DECK, z - 0.1, w, 2.6, 0.2, WHITE_); box(s, 0, DECK, -z + 0.1, w, 2.2, 0.2, WHITE_)
    for (const e of [-1, 1]) box(s, e * (x + 0.02), DECK + 1.1, e > 0 ? 3.2 : 0, 0.1, 0.5, e > 0 ? d - 6.4 : d, APRICOT)
    for (const e of [-1, 1]) for (let i = 0; i <= 5; i++) { const v = -z + 0.2 + (i * (d - 0.4)) / 5; if (!(e > 0 && i === 0)) box(s, e * (x - 0.12), DECK + 2.6, v, 0.24, 3.6, 0.3, WHITE_) }
    box(s, 0, DECK + 6.2, 0, w, 0.7, d, WHITE_); box(s, 0, DECK + 6.9, 2, w - 2, 0.7, d - 9, STEEL); box(s, 0, DECK + 6.12, 0, 1, 0.1, d - 3, '#fff3cf')
    // steps, benches along the sides, poles to hold on to
    box(s, x + 0.5, 0.5, -z + 3.9, 1, 0.4, 4.4, STEEL)
    for (const [e, long, v] of [[-1, d - 8, 2.6], [1, d - 10, 4]] as const) { box(s, e * (x - 1.1), DECK + 1.1, v, 1.7, 0.3, long, APRICOT); box(s, e * (x - 0.4), DECK + 1.4, v, 0.3, 1.3, long, APRICOT); box(s, e * (x - 1.1), DECK, v, 1.4, 1.1, long - 0.6, '#5d6f7f') }
    for (const [u, v] of [[-1.5, -4], [1.5, -4], [-1.5, 5], [1.5, 5]]) box(s, u, DECK, v, 0.14, 6.2, 0.14, YELLOW)
    for (const u of [-1.5, 1.5]) box(s, u, DECK + 5.7, 1, 0.12, 0.12, 14, YELLOW)
    box(s, -2, DECK, -z + 1.6, 2.6, 2.4, 1, TEAL); box(s, -2, DECK + 0.4, -z + 4.6, 1.8, 1, 1.6, '#5d6f7f'); box(s, -2, DECK + 1.4, -z + 5.3, 1.8, 2.2, 0.3, '#5d6f7f')
    s.add(new T.TorusGeometry(0.6, 0.09, 6, 18).rotateX(-1).translate(-2, DECK + 2.9, -z + 2.6), paint(DARK), 60)
    for (const e of [-1, 1]) for (const v of [-7.6, 7.2]) { s.add(new T.CylinderGeometry(1.5, 1.5, 0.9, 18).rotateZ(PI / 2).translate(e * (x - 0.3), 1.5, v), paint('#26262e'), 40); s.add(new T.CylinderGeometry(0.7, 0.7, 0.94, 12).rotateZ(PI / 2).translate(e * (x - 0.3), 1.5, v), paint(STEEL), 40) }
    for (const e of [-1, 1]) s.add(new T.SphereGeometry(0.42, 10, 8).scale(1, 1, 0.4).translate(e * 3, 2.3, -z - 0.05), paint('#fff3cf'), 60), box(s, e * 3.4, 2, z + 0.02, 0.8, 0.5, 0.1, '#d9503c')
  })
}
const busWalls = (): Bare[] => {
  const [x, z] = [BUS.w / 2, BUS.d / 2]
  const b = (x0: number, z0: number, w: number, d: number, low: number, high: number): Bare => ({ kind: 'wall', outline: rect(x0, z0, w, d), low: FLAT + low, high: FLAT + high })
  return [b(-x, -z, 2 * x, 2 * z, -0.5, DECK), b(x, -z + 1.7, 1, 4.4, -0.5, 0.9), b(-x, -z, 0.4, 2 * z, DECK, 8), b(x - 0.4, -z + 6.4, 0.4, 2 * z - 6.4, DECK, 8), b(x - 0.4, -z, 0.4, 1.4, DECK, 8), b(-x, -z, 2 * x, 0.4, DECK, 8), b(-x, z - 0.4, 2 * x, 0.4, DECK, 8), b(-3.4, -z + 1, 2.8, 4.8, DECK, 5), b(-x, -z + 7.6, 2, 18, DECK, DECK + 1.4)]
}
const gateOf = (): Bare[] => [{ kind: 'wall', outline: rect(BUS.w / 2 - 0.3, -BUS.d / 2 + 1.4, 0.3, 5), low: FLAT + DECK, high: FLAT + 8 }]

// ---------- the lift ----------
const cage = () => thing((s) => {
  const h = LIFT.half
  box(s, 0, -0.4, 0, h * 2, 0.4, h * 2 + 2.6, '#7f8a94'); box(s, 0, 9.4, 0, h * 2, 0.4, h * 2, APRICOT)
  for (const x of [-h, h]) for (const z of [-h, h]) box(s, x * 0.97, 0, z * 0.97, 0.3, 9.4, 0.3, APRICOT)
  // wire on the sides, so that one sees how far down it is
  for (const x of [-h, h]) { for (let i = 1; i < 9; i++) bar(s, [x * 0.97, 0, -h + i], [x * 0.97, 9.4, -h + i], 0.05, paint(STEEL)); for (const y of [1.6, 3.4, 5.2, 7]) bar(s, [x * 0.97, y, -h], [x * 0.97, y, h], y === 3.4 ? 0.2 : 0.05, paint(y === 3.4 ? YELLOW : STEEL)) }
  box(s, h - 0.7, 3, 2.4, 0.5, 2, 1.2, DARK)
  for (const [y, c] of [[4.4, '#8dfc9a'], [3.6, '#ff8a6a']] as const) s.add(new T.CylinderGeometry(0.22, 0.22, 0.14, 14).rotateZ(PI / 2).translate(h - 1, y, 2.4), paint(c), 40)
})
/** A gate of the cage, as wide as it is. */
const gate = () => thing((s) => { for (let i = 0; i <= 8; i++) bar(s, [-LIFT.half + 0.2 + (i * (LIFT.half * 2 - 0.4)) / 8, 0, 0], [-LIFT.half + 0.2 + (i * (LIFT.half * 2 - 0.4)) / 8, 7, 0], 0.1, paint(YELLOW)); for (const y of [0.2, 3.5, 7]) bar(s, [-LIFT.half + 0.2, y, 0], [LIFT.half - 0.2, y, 0], 0.16, paint(YELLOW)) })

/** Big numbers that can be read from the last row. */
function clock(w: number, h: number) {
  const c = document.createElement('canvas')
  ;[c.width, c.height] = [512, Math.round((512 * h) / w)]
  const p = c.getContext('2d')!
  const map = new T.CanvasTexture(c)
  map.colorSpace = T.SRGBColorSpace
  const mesh = new T.Mesh(new T.PlaneGeometry(w, h), still(new T.MeshBasicMaterial({ map })))
  let was = ''
  return {
    mesh,
    say(top: string, text: string) {
      if (top + text === was) return
      was = top + text
      const font = getComputedStyle(document.body).fontFamily
      p.fillStyle = '#1c2430'; p.fillRect(0, 0, c.width, c.height)
      p.textAlign = 'center'; p.textBaseline = 'middle'
      p.fillStyle = '#ffb35c'; p.font = `800 ${c.height * 0.2}px ${font}`; p.fillText(top, 256, c.height * 0.2)
      p.fillStyle = '#ffe2a0'; p.font = `800 ${c.height * 0.56}px ${font}`; p.fillText(text, 256, c.height * 0.64)
      map.needsUpdate = true
    },
    dispose() { map.dispose() },
  }
}
const two = (n: number) => String(floor(n)).padStart(2, '0')
let made = 0
export type Launching = Set & { /** The sound of what goes up, as loud as it is where one stands. */ roar: () => Roar | null }
export function launchSet(): Launching {
  const root = new T.Group()
  const id = `launch ${++made}`
  const site = landmark('launchpad')!
  const inside_ = insideOf()
  // ---------- rooms
  const rooms = new T.Group().add(inside_.stage.built())
  const suits = inside_.suits.built()
  const spare = inside_.spare.built()
  rooms.add(suits, spare)
  root.add(rooms)
  // the mirror: the same room once more, the other way around, and whoever stands in front of it
  const mirror = new T.Group()
  const again = suits.clone(); const spareToo = spare.clone()
  mirror.add(again, spareToo)
  mirror.position.x = MIRROR.x * 2
  mirror.scale.x = -1
  const looks = myself()?.looks ?? PLAIN
  const [plain, dressed] = [buildPerson('#fff6e2', looks), buildPerson('#fff6e2', suited(looks))]
  helmet(dressed)
  for (const p of [plain, dressed]) { lamplit(p.root); mirror.add(p.root) }
  const pane = new T.Mesh(new T.PlaneGeometry(MIRROR.half * 2, MIRROR.high).rotateY(-PI / 2), still(new T.MeshBasicMaterial({ color: '#cfeaf2', transparent: true, opacity: 0.12, depthWrite: false, side: T.DoubleSide })))
  pane.position.set(MIRROR.x - 0.02, F + MIRROR.high / 2, MIRROR.z)
  root.add(mirror, pane)
  // ---------- doors
  const doors = DOORS.map((d) => {
    const across = d.w > d.d
    const g = thing((s) => { box(s, 0, 0, 0, d.w, d.high, d.d, across && d.id === 'pad' ? APRICOT : TEAL); box(s, 0, d.high * 0.46, 0, across ? d.w - 1 : d.d + 0.16, 0.3, across ? d.d + 0.16 : d.w + d.d - 1.4 + (d.d > 1 ? 0 : 0), YELLOW) })
    put(g, d.x, F, d.z); lamplit(g); root.add(g)
    return { ...d, g, k: 0, shut: null as boolean | null, at: { kind: 'wall', outline: rect(d.x - d.w / 2, d.z - d.d / 2, d.w, d.d), low: F, high: F + d.high } as Bare }
  })
  // ---------- the bus and its driver
  const ride = bus()
  const driver = buildPerson('#fff6e2', 0.37 as number)
  driver.sit(); driver.root.scale.multiplyScalar(0.95); driver.root.position.set(-2, DECK - 0.72, -BUS.d / 2 + 4.6)
  const door = thing((s) => { box(s, 0, 0, 0, 0.16, 6, 4.9, WHITE_); box(s, 0.02, 2.4, 0, 0.18, 3, 3.9, GLASS) })
  const front = sign('CREW', 0.9, '#333846', '#ffd35a'); put(front, 0, DECK + 6.6, -BUS.d / 2 - 0.16, PI)
  const rear = sign('CREW', 0.9, '#333846', '#ffd35a'); put(rear, 0, DECK + 6.6, BUS.d / 2 + 0.16)
  root.add(ride.add(driver.root, door, front, rear))
  // ---------- the lift
  const [car, low, top] = [cage(), gate(), gate()]
  car.add(put(low, 0, 0, LIFT.half), put(top, 0, 0, -LIFT.half))
  root.add(car)
  // ---------- the other rocket
  const kit = new Kit()
  freighter(kit)
  const cargo = new T.Group().add(...meshOf(kit.s.arrays(), still(new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide })), still(pen(0.8))))
  const path = (() => { const all: [number, number][] = [[0, 0]]; for (let t = 0; t < GONE + 1; t += 0.1) { const up = freightHigh(t + 0.1) - freightHigh(t); all.push([all.at(-1)![0] + Math.tan(freightLean(t)) * up, freightHigh(t + 0.1)]) } return (t: number): [number, number] => { const [x, y] = all[min(all.length - 1, max(0, Math.round(t * 10)))]; return [-x, y + 26] } })()
  const plume = buildPlume({ path, r: 13, foot: 20, until: GONE })
  cargo.position.set(FREIGHT.x, 26, FREIGHT.z); plume.root.position.set(FREIGHT.x, 0, FREIGHT.z)
  cargo.traverse((c) => void (c.frustumCulled = false))
  root.add(cargo, plume.root)
  // ---------- clocks, fog that runs down the cold side of the large one, and birds, which are never impressed
  const board_ = clock(24, 6.4)
  put(board_.mesh, -36, FLAT + 5.5, STAND.z0 + 2.2); root.add(board_.mesh)
  const fog = new T.InstancedMesh(new T.IcosahedronGeometry(1, 1), still(new T.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.55, depthWrite: false })), 46)
  fog.frustumCulled = false
  const birds = new T.InstancedMesh(new T.BufferGeometry().setAttribute('position', new T.BufferAttribute(new Float32Array([0, 0, -0.9, 0, 0, 0.7, 2.6, 0.5, 0.3, 0, 0, -0.9, -2.6, 0.5, 0.3, 0, 0, 0.7]), 3)), still(new T.MeshBasicMaterial({ color: '#4a5262', side: T.DoubleSide })), 9)
  birds.frustumCulled = false
  root.add(fog, birds)
  // ---------- small lamps
  const lampOn = lit((s) => { for (const x of [-18, 18]) s.add(new T.SphereGeometry(1, 10, 8).translate(x, 34.4, STAND.z0 + 8), paint('#ff6a4a'), 60) })
  root.add(lampOn)

  const own: Set['own'] = []
  const SEATED = { id: 'pad:seat', name: 'The seat next to the crate', hint: 'E to climb in', x: WHITE.x1 - 0.4, z: 3, y: HIGH }
  const UP = { id: 'lift', name: 'A button in the lift', hint: 'E to go up', x: LIFT.x + LIFT.half - 1, z: LIFT.z + 2.4, y: TOP }
  let [laid, last, time] = [false, '', 0]
  let [mine, seen] = [null as number | null, 0]
  let trip = null as { t: number; back: boolean; with: boolean } | null
  let [far, stay] = [true, 0]
  let haul = null as { t: number; down: boolean; with: boolean } | null
  let high = true
  let [cageAt, busZ, shutter] = [LIFT.low, BUS.far as number, 0]
  let gates = [0, 0]
  /** Whether one has a box in one's arms. */
  let haul_ = false
  const box_ = carton()
  const CARTON = { id: 'carton', name: 'A box from somebody’s delivery', hint: 'E to pick it up', x: -66, z: 508, y: FLAT }
  const stack = put(thing((s) => { for (const [x, y, z, w] of [[2.6, 0, 0.2, 2.1], [2.7, 1.5, 0.1, 1.8], [0.4, 0, -2.4, 2.1]] as const) { box(s, x, y, z, w, 1.5, 1.5, '#c99a63'); box(s, x, y + 0.6, z, w + 0.04, 0.34, 1.54, '#2f7f8a') } }), -66, FLAT, 508)
  root.add(box_, stack)
  let loud: Roar | null = null
  let coming = false
  let person = { x: 0, z: 0, y: 0 }
  let walked = 0
  const here = (h: Here) => `${h.spot.x} ${h.spot.z} ${h.spot.turn}`
  const names = { floor: `${id} cage`, bus: `${id} bus`, gate: `${id} bus gate` }
  const floorOf = (y: number): Bare[] => {
    const { x, z, half } = LIFT
    const b = (x0: number, z0: number, w: number, d: number, l: number, h: number): Bare => ({ kind: 'wall', outline: rect(x0, z0, w, d), low: l, high: h })
    const all = [b(x - half, z - half - 1.5, half * 2, half * 2 + 2, y - 0.5, y), b(x - half - 0.3, z - half, 0.5, half * 2, y, y + 9), b(x + half - 0.2, z - half, 0.5, half * 2, y, y + 9)]
    // the gates of the cage, and a bar over the shaft for as long as it is somewhere else
    if (gates[0] < 0.7) all.push(b(x - half, z + half - 0.2, half * 2, 0.4, y, y + 8))
    if (gates[1] < 0.7) all.push(b(x - half, z - half - 0.2, half * 2, 0.4, y, y + 8))
    if (y < LIFT.high - 0.5) all.push(b(x - half, TOWER.z1 - 0.4, half * 2, 0.4, HIGH, HIGH + 4))
    // and nobody stands under it, once whoever is in it is over that
    if (y > TOP + 7.5) all.push(b(x - half, z - half, half * 2, half * 2, TOP, TOP + 7))
    return all
  }
  let floors = ''
  const placed = new globalThis.Set<string>()
  const inBus = (m: { x: number; z: number; y: number }) => abs(m.x - BUS.x) < BUS.w / 2 && abs(m.z - busZ) < BUS.d / 2 && m.y < 8
  const inCage = (m: { x: number; z: number; y: number }) => abs(m.x - LIFT.x) < LIFT.half && abs(m.z - LIFT.z) < LIFT.half + 0.6 && abs(m.y - cageAt) < 5
  const goal = (h: { x: number; z: number; y: number }, to: { z: number; y?: number }): [number, number, number?] | null => {
    // first the bus, then the lift: whatever is on the other side of the water or up there
    if (h.z > 3000 && to.z < 3000) return trip ? null : inBus(h) ? null : [BUS.x + BUS.w / 2 + 1, busZ - BUS.d / 2 + 4]
    if ((to.y ?? 0) > 200 && h.y < 200) return haul ? null : inCage(h) ? [UP.x, UP.z, h.y] : [LIFT.x, LIFT.z + 6, TOP]
    return null
  }
  const near_ = (m: { z: number }) => m.z < 1500
  return {
    root, own,
    roar: () => loud,
    lead(h, goals) {
      // whoever comes back is only here for the seat, and for the fun of it
      const to = !goals.length && rode(story()) ? [[SEATED.x, SEATED.z, SEATED.y] as (typeof goals)[number]] : goals
      if (haul_) return [[-52, 479, FLAT]]
      if ((trip && inBus(h)) || (haul && inCage(h))) return []
      if (!to.length) return null
      const [, z, y] = to[0]
      const over = goal(h, { z, y })
      return over ? [over] : to
    },
    use(what) {
      if (what === 'lift') { if (!haul) haul = { t: 0, down: high, with: true }; return true }
      if (what === 'carton') { haul_ = true; note('It is heavier than it looks, and it looks heavy. The side door, on the left', 'stop'); return true }
      if (what === 'pad:seat') { const short = rode(story()); did('pad:seat'); board({ short, spot: { lat: site.lat, lon: site.lon, turn: site.turn } }); return true }
      return false
    },
    within: (x, z, y) => y < 40 && ROOMS.some((r) => y > r.y - 1.5 && y < r.y + r.high && inside(r.outline, x, z)),
    via: () => null,
    tick(h, seconds, sounds) {
      time += seconds
      const m = h.me
      const moved = hypot(m.x - person.x, m.z - person.z)
      person = { ...m }
      root.position.y = h.ground
      const spot = here(h)
      if (!laid) { laid = true; high = m.y > 200; far = m.z > 3000; busZ = far ? BUS.far : BUS.near; cageAt = high ? LIFT.high : LIFT.low; gates = [+!high, +high]; addGround(id, inside_.solids, h.spot) }
      if (spot !== last) { last = spot; moveLot(id, h.spot); for (const d of doors) moveLot(`${id} ${d.id}`, h.spot); moveLot(names.floor, h.spot) }

      // ---------- doors
      for (const d of doors) {
        const open = d.by.some((on) => h.past(on))
        if (d.shut === null) d.k = +open
        if (d.shut !== !open) { if (d.shut !== null) sounds.door(); d.shut = !open; if (open) dropLot(`${id} ${d.id}`); else addGround(`${id} ${d.id}`, [d.at], h.spot) }
        d.k += Math.sign(+open - d.k) * min(abs(+open - d.k), seconds * 1.6)
        // they slide into the wall
        d.g.position.set(d.x + (d.w > d.d ? d.k * (d.w - 0.3) : 0), F, d.z + (d.w > d.d ? 0 : d.k * (d.d - 0.3)))
        d.g.visible = d.k < 0.999
      }

      // ---------- the bus: it goes as soon as somebody stands in it who has seen what there is to see
      const on = inBus(m)
      const may = h.past('pad:see')
      if (!trip) {
        // with nobody in it, it waits at the end where one is, and gets there while one can't see that end
        const at = m.z > 3400
        if (!on && at !== far && abs(m.z - busZ) > 2600) far = at, busZ = far ? BUS.far : BUS.near
        stay = on && may ? stay + seconds : 0
        if (stay > 1.6) trip = { t: 0, back: !far, with: true }, sounds.door()
      }
      const shut = !!trip && trip.t < BUS.takes
      shutter += ((shut ? 1 : 0) - shutter) * (1 - exp(-5 * seconds))
      put(door, BUS.w / 2 + 0.06, DECK + 0.1, -BUS.d / 2 + 3.9 + (1 - shutter) * 4.9)
      if (trip) {
        const was = busZ
        if (stay > 0 || trip.t > 0) trip.t += seconds
        busZ = busAt(max(0, trip.t - 1.2), trip.back)
        const dz = busZ - was
        if (dz && on) { const [x, z] = turned(0, 0, h.spot.turn, [0, dz]); h.ride(0, [x, z]) }
        if (floor(trip.t * 1.7) !== floor((trip.t - seconds) * 1.7) && trip.t < BUS.takes) sounds.hum()
        if (trip.t > BUS.takes + 1.4) { far = trip.back; busZ = far ? BUS.far : BUS.near; trip = null; stay = -1e9; sounds.bell(); sounds.door() }
      } else if (!on) stay = 0
      driver.root.position.y = DECK - 0.72 - (h.land?.(BUS.x - 2, busZ - BUS.d / 2 + 4.6) ?? 0)
      put(ride, BUS.x, FLAT + (trip ? 0.04 * sin(time * 9) : 0), busZ)
      {
        const [x, z] = turned(h.spot.x, h.spot.z, h.spot.turn, [BUS.x, busZ])
        const s = { x, z, turn: h.spot.turn }
        if (!placed.has(names.bus)) placed.add(names.bus), addGround(names.bus, busWalls(), s)
        moveLot(names.bus, s)
        if (shut !== placed.has(names.gate)) { if (shut) placed.add(names.gate), addGround(names.gate, gateOf(), s); else placed.delete(names.gate), dropLot(names.gate) }
        if (shut) moveLot(names.gate, s)
      }

      // ---------- the lift
      const riding = inCage(m)
      if (!haul && !riding && (m.y > 200) !== high && hypot(m.x - LIFT.x, m.z - LIFT.z) < 500) haul = { t: 0, down: high, with: false }
      if (haul) {
        const was = cageAt
        haul.t += seconds
        const ready = gates[0] < 0.05 && gates[1] < 0.05
        if (!ready) haul.t = 0
        cageAt = liftAt(haul.t, haul.down)
        if (riding && cageAt !== was) h.ride(cageAt - was)
        if (floor(haul.t * 2) !== floor((haul.t - seconds) * 2)) sounds.hum()
        if (haul.t > LIFT.takes) { high = !haul.down; cageAt = high ? LIFT.high : LIFT.low; haul = null; if (riding) sounds.bell() }
      }
      const want = haul ? [0, 0] : [+!high, +high]
      gates = gates.map((g, i) => g + Math.sign(want[i] - g) * min(abs(want[i] - g), seconds * 1.5))
      low.position.y = gates[0] * 7.2; top.position.y = gates[1] * 7.2
      low.visible = gates[0] < 0.99; top.visible = gates[1] < 0.99
      car.position.set(LIFT.x, cageAt, LIFT.z)
      // whoever is on the way up will sit in it soon: it is made while there is nothing to do but to look
      const next = (riding && (!!haul || high)) || (m.y > 200 && hypot(m.x, m.z) < 120)
      if (next || coming) {
        if (hypot(m.x, m.z) > 1500 || (coming && !next && m.y < 20)) coming = false
        else coming ||= next
        soon(coming ? { short: rode(story()), spot: { lat: site.lat, lon: site.lon, turn: site.turn } } : null)
      }
      const key = `${cageAt.toFixed(3)} ${gates.map((g) => g < 0.7)}`
      if (key !== floors) { floors = key; addGround(names.floor, floorOf(cageAt), h.spot) }

      // ---------- the one with the oranges
      const first = !h.past('pad:see') && !past(story(), 'launch')
      const stands = m.z > STAND.z0 - 60
      if (first && stands && mine === null) mine = 0
      if (mine !== null) mine += seconds
      const t = mine !== null && mine < HOLD + GONE ? mine - HOLD : first ? -HOLD : freightAt(serverNow() / 1000)
      const [x, y] = path(max(0, t))
      cargo.visible = t < GONE - 6
      cargo.position.set(FREIGHT.x + x, y, FREIGHT.z)
      cargo.rotation.z = freightLean(t)
      plume.light(0.25 + 0.75 * daylight().day)
      plume.tick(t, freightLean(t))
      if (first && stands && t > 19) { seen += seconds; if (seen > 0.1) did('pad:see') }
      // what one hears of it now left it a while ago
      const gone = hypot(FREIGHT.x + x - m.x, y - m.y, FREIGHT.z - m.z)
      const heard = t - late(gone)
      loud = heard > 0 && heard < GONE ? { push: min(1, heard / 1.5) * min(1, 5200 / gone) ** 0.8 * min(1, (GONE - heard) / 20), inside: false, air: 1, hum: 0 } : null
      const s = abs(t)
      board_.say(t < 0 ? 'ORANGES LEAVE IN' : t < GONE ? 'ORANGES ARE AWAY' : 'NEXT ORANGES', `${t < 0 ? 'T-' : 'T+'}${two(s / 60)}:${two(s % 60)}`)

      // ---------- the mirror
      const near = inside(rect(-44, 442, 46, 26), m.x, m.z) && m.y < 20
      mirror.visible = near
      const worn = h.past('pad:suit')
      spare.visible = spareToo.visible = !worn
      if (near) {
        walked += moved
        const p = worn ? dressed : plain
        plain.root.visible = !worn; dressed.root.visible = worn
        put(p.root, m.x, F - (h.land?.(2 * MIRROR.x - m.x, m.z) ?? 0), m.z, h.me.yaw ?? 0)
        p.stride(seconds, min(14, moved / max(seconds, 0.001)), true)
      }
      // ---------- small things
      const m4 = new T.Matrix4()
      const cold = hypot(m.x, m.z) < 2400
      fog.visible = cold
      if (cold) for (let i = 0; i < fog.count; i++) {
        const k = ((time * 0.045 + i / fog.count) % 1 + 1) % 1
        const a = i * 2.4
        const r = 15.5 + 7 * k
        const size = 2.4 + 5 * k
        fog.setMatrixAt(i, m4.makeScale(size * sin(k * PI), size * 0.8 * sin(k * PI), size * sin(k * PI)).setPosition(cos(a) * r + 9 * k * k, 168 + (i % 2 ? 0 : 92) - 88 * k, sin(a) * r))
      }
      fog.instanceMatrix.needsUpdate = true
      birds.visible = cold
      if (cold) for (let i = 0; i < birds.count; i++) { const a = time * (0.16 + i * 0.008) + i * 0.8; const r = 90 + i * 14; m4.makeRotationY(-a).setPosition(-20 + cos(a) * r, 214 + i * 11 + 6 * sin(time * 0.5 + i), sin(a) * r); const e = m4.elements; e[4] = e[5] = e[6] = 0; e[5] = 1 + 1.6 * sin(time * 7 + i * 2); birds.setMatrixAt(i, m4) }
      birds.instanceMatrix.needsUpdate = true
      lampOn.visible = floor(time) % 2 === 0
      rooms.visible = inside(rect(-200, 200, 400, 520), m.x, m.z) && m.y < 60
      pane.visible = near

      // ---------- the box, and somebody who can't watch that
      const opened = h.past('pad:ask')
      if (haul_ && opened) haul_ = false
      if (haul_) {
        const w = h.me.yaw ?? 0
        put(box_, m.x - sin(w) * 1.75, m.y + 2.45, m.z - cos(w) * 1.75, w)
        if (hypot(m.x + 53, m.z - 479) < 10) { haul_ = false; sounds.hum(); speak('Somebody who holds the door', ['Whoa, whoa, whoa. Let me get that for you.', 'They hold the door open with a foot. They don’t ask, because then they would have to carry one.'], () => did('pad:carry')) }
      } else if (opened) put(box_, -24, F + 1.5, 484.6)
      else put(box_, CARTON.x, FLAT, CARTON.z, 0.2)
      box_.visible = stack.visible = near_(m)

      // ---------- what one could use right now
      own.length = 0
      if (!haul_ && !opened && h.past('pad:see')) own.push(CARTON)
      if (riding && !haul) own.push({ ...UP, hint: high ? 'E to go down' : 'E to go up', y: high ? HIGH : TOP })
      if (m.y > 200 && h.past('pad:lift')) own.push(SEATED)
    },
    dispose() {
      if (coming) soon(null)
      for (const n of [id, names.floor, names.bus, names.gate, ...doors.map((d) => `${id} ${d.id}`)]) dropLot(n)
      placed.clear()
      for (const p of [plain, dressed, driver]) p.dispose()
      plume.dispose(); board_.dispose(); fog.dispose(); birds.dispose()
      scrap(root)
    },
  }
}
