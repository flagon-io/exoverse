/**
 * The night they come for Tilda: the vans in front of the house, she and the two who lead her to one of them, and what opens in the street if somebody
 * shoots. What is said and when is in rules/story/taken.ts. Nobody in it can get hurt, and nobody but whoever lives here sees any of it.
 */
import * as T from 'three'
import type { Point } from '@/rules/home/plan'
import { ALONE, type Choice, CHOSEN, follows, LED, type Lookout, type Stage, wakes, waits, walksFor } from '@/rules/story/taken'
import { BLUE } from '@/rules/things/fluids'
import { onWheels, signOn } from '@/rules/things/cars'
import { rideOf } from '@/rules/things/vehicles'
import { someone } from '@/rules/people/looks'
import { lift, still } from '@/scene/earth/land'
import type { Neighborhood } from '@/scene/earth/neighborhood'
import { type Role, TILDA, UNCOVERED } from '@/scene/people/cast'
import { buildPerson, type Person } from '@/scene/people/person'
import { buildDoor, type Door } from '@/scene/things/door'
import { type Arm, arm } from '@/game/hands/guns/armed'
import { take } from '@/game/hands/tools'
import { goesOn, play } from '@/game/moments'
import type { startSound } from '@/engine/sound/sound'
import { deed } from '@/state/story'

type At = { x: number; y: number; z: number }
/** turn: which way the street runs there. */
export type Kerb = { at: At; turn: number }
const HERS = `old - ${BLUE.color} 24`
/** Two of them, in coats that nobody would remember. */
const COATS: Role[] = [[6113, '#2b2f3d', 'wedge'], [2087, '#33303a', 'sharp']].map(([seed, cloth, skull], n) => ({
  id: `dark-coat-${n}`, skull: skull as Role['skull'], mood: 'busy', cloth: cloth as string,
  looks: { ...someone(seed as number), top: 'coat', topColor: '#d8dbe2', bottom: 'trousers', bottomColor: '#23252f', shoes: '#17151c', hat: 'none', cut: n ? 'bun' : 'short', eyewear: 'none', beard: 'none' },
}))
/** Everybody else in the street that night: what it says on the side, and what color it is under it. */
const FRONTS: [string[], string][] = [[['FLOWERS', 'ALSO AT NIGHT'], '#7fa98c'], [['A PLUMBER'], '#7d93b5'], [['PIANOS', 'TUNED'], '#a98a6a']]
/** How far the middles of the two closest are from the gap between them. */
const APART = 12.6
const [WIDE, LONG, HIGH] = rideOf('van').size
/** How far the gap is from the middles of the vans, toward the house. */
const OUT = WIDE / 2 + 0.9

/** A few words one under the other, each as wide as there is room for, painted onto a piece of wall. Flat, and a hair off it. */
function lettered(lines: readonly string[], wide: number, high: number) {
  const k = 110
  const c = document.createElement('canvas')
  ;[c.width, c.height] = [Math.round(wide * k), Math.round(high * k)]
  const p = c.getContext('2d')!
  const font = (px: number) => `800 ${px}px ${getComputedStyle(document.body).fontFamily}`
  const sizes = lines.map((l) => { p.font = font(100); return Math.min(c.height * 0.46, (100 * c.width * 0.96) / p.measureText(l).width) })
  const all = sizes.reduce((a, b) => a + b, 0) + (lines.length - 1) * 16
  Object.assign(p, { fillStyle: '#fff6e0', textAlign: 'center', textBaseline: 'middle' })
  let y = (c.height - all) / 2
  lines.forEach((l, i) => { p.font = font(sizes[i]); p.fillText(l, c.width / 2, y + sizes[i] * 0.53); y += sizes[i] + 16 })
  const map = new T.CanvasTexture(c)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 8
  // not `still`: each corner of the van goes by the land under it, and so does what is painted on it
  return new T.Mesh(new T.PlaneGeometry(wide, high), new T.MeshBasicMaterial({ map, transparent: true, alphaTest: 0.05 }))
}

/** A kitchen with the light on, as one sees it through a door that is taller than it is wide. Drawn once, in flat colors. */
function kitchen() {
  const c = document.createElement('canvas')
  ;[c.width, c.height] = [300, 440]
  const p = c.getContext('2d')!
  const fill = (color: string, ...r: [number, number, number, number][]) => { p.fillStyle = color; for (const o of r) p.fillRect(...o) }
  p.beginPath()
  for (let i = 0; i <= 60; i++) { const a = (i / 60) * Math.PI * 2; const k = 0.95 + 0.03 * Math.sin(a * 5) + 0.02 * Math.sin(a * 9 + 1); p.lineTo(150 + Math.cos(a) * 148 * k, 220 + Math.sin(a) * 216 * k) }
  p.clip()
  fill('#ffdf9a', [0, 0, 300, 300])
  fill('#d99a5b', [0, 300, 300, 140])
  fill('#c48346', ...[330, 362, 402].map((y): [number, number, number, number] => [0, y, 300, 3]))
  // the window over the sink, and it is as dark outside as it is here
  fill('#fff6de', [48, 120, 92, 84])
  fill('#2a3350', [55, 127, 36, 70], [97, 127, 36, 70])
  fill('#5f9a8f', [0, 236, 176, 66])
  fill('#f4ead2', [0, 226, 180, 12])
  fill('#3f7269', [58, 244, 3, 52], [118, 244, 3, 52])
  // the fridge, with a picture on it
  fill('#eef2ee', [206, 130, 70, 180])
  fill('#b9c4c2', [206, 196, 70, 3], [214, 150, 4, 34], [214, 208, 4, 44])
  fill('#e8743f', [236, 222, 22, 18])
  // the lamp, and what it falls on
  p.fillStyle = 'rgba(255,248,214,0.55)'
  p.beginPath(); p.moveTo(128, 84); p.lineTo(172, 84); p.lineTo(250, 330); p.lineTo(50, 330); p.fill()
  fill('#4a3340', [148, 0, 4, 56])
  p.fillStyle = '#d9492f'
  p.beginPath(); p.moveTo(134, 54); p.lineTo(166, 54); p.lineTo(184, 86); p.lineTo(116, 86); p.fill()
  fill('#fffbe6', [122, 86, 56, 5])
  // a table and two chairs, and one of them is pulled out
  fill('#8a5433', [84, 330, 9, 74], [207, 330, 9, 74])
  fill('#f6cf4d', [70, 318, 160, 14])
  fill('#a8663c', [30, 270, 8, 132], [30, 340, 44, 9], [66, 340, 8, 62], [250, 270, 8, 126], [222, 338, 36, 9], [222, 338, 8, 58])
  fill('#fffdf4', [126, 306, 16, 12], [164, 306, 16, 12])
  const map = new T.CanvasTexture(c)
  map.colorSpace = T.SRGBColorSpace
  return still(new T.MeshBasicMaterial({ map, transparent: true, alphaTest: 0.4 }))
}

/** Somebody who goes where they are told. */
function walker(p: Person, at: At) {
  const o = p.root.position
  o.set(at.x, at.y, at.z)
  let [way, pace, face]: [At[], number, At | null] = [[], 0, null]
  return {
    p,
    /** From one spot to the next, in straight lines, and then they look at something. */
    go(spots: At[], by = ALONE, then: At | null = null) { [way, pace, face] = [spots.map((s) => ({ ...s })), by, then] },
    face(t: At) { face = t },
    at: (): At => ({ x: o.x, y: at.y, z: o.z }),
    tick(seconds: number) {
      if (way.length > 1 && Math.hypot(way[0].x - o.x, way[0].z - o.z) < 1) way.shift()
      const [dx, dz] = way.length ? [way[0].x - o.x, way[0].z - o.z] : [0, 0]
      const far = Math.hypot(dx, dz)
      // slower only where they stop
      const v = far > 0.1 ? Math.min(pace, way.length > 1 ? pace : far * 4) : 0
      if (v) o.x += (dx / far) * v * seconds, o.z += (dz / far) * v * seconds
      const look = v ? Math.atan2(-dx, -dz) : face ? Math.atan2(o.x - face.x, o.z - face.z) : p.root.rotation.y
      p.root.rotation.y += Math.atan2(Math.sin(look - p.root.rotation.y), Math.cos(look - p.root.rotation.y)) * Math.min(1, seconds * 7)
      o.y = at.y + lift(o.x, o.z)
      p.stride(seconds, v, true)
      return v
    },
    shift([x, z]: Point) { o.x -= x; o.z -= z; for (const q of [...way, face]) if (q) q.x -= x, q.z -= z },
  }
}
type Walker = ReturnType<typeof walker>

/**
 * kerbs: the edge of the street in front of the house, and further along it on either side, by how many feet. fence: where the bit of fence stands. seat: where one sees it from.
 * bare, hat: the fence, and what ends up on it. over: it is morning.
 */
export function startTaken({ root, hood, paper, sound, kerb, others: along, fence, seat, bare, hat, over }: {
  root: T.Group; hood: Neighborhood; paper: string; sound: ReturnType<typeof startSound>; kerb: (along: number) => Kerb; /** How far along the other two of them stand. */ others: readonly [number, number]; fence: At & { turn: number }; seat: Lookout; bare: T.Group; hat: T.Group; over: () => void
}) {
  const all = new T.Group()
  root.add(all)
  const here = kerb(0)
  const [u, v] = [Math.sin(here.turn), Math.cos(here.turn)]
  // from the street toward the house
  const toward = (fence.x - here.at.x) * -v + (fence.z - here.at.z) * u > 0 ? 1 : -1
  const [p, q] = [-v * toward, u * toward]
  const spot = (along: number, out: number, from: At = here.at): At => ({ x: from.x + u * along + p * out, y: from.y, z: from.z + v * along + q * out })
  // at the edge of it toward the house, or the noses of the vans would be in what opens there
  const gap = spot(0, OUT)
  const eyes: At = { x: seat.pane[0], y: seat.pane[1], z: seat.pane[2] }
  // whoever stands there does so for the window: off is how far to the right of what one sees from it, and near how far in front of the gap
  const [ex, ez] = ((l) => [(eyes.x - gap.x) / l, (eyes.z - gap.z) / l])(Math.hypot(eyes.x - gap.x, eyes.z - gap.z) || 1)
  const right = u * ez - v * ex > 0 ? 1 : -1
  const seen = (off: number, near: number): At => {
    const at = (by: number): At => ({ x: gap.x + ex * by + ez * off * right, y: gap.y, z: gap.z + ez * by - ex * off * right })
    // closer, until they are on the grass and not in a van: from the window that looks the same
    const out = (o: At) => (o.x - gap.x) * p + (o.z - gap.z) * q
    let by = near
    while (out(at(by)) < 1.6 && by < near + 12) by += 0.25
    return at(by)
  }
  // ---------- the vans ----------
  const key = `taken ${Date.now()}`
  const van = { key, kind: 'van', w: WIDE, d: LONG, h: HIGH, x: 0, y: 0, z: 0, yaw: 0, vx: 0, vz: 0, vy: 0, pitch: 0, air: 0, steer: 0 }
  const hers = hood.rig(van as Parameters<Neighborhood['rig']>[0])
  const first = kerb(APART)
  // they all face the way that the lane goes: away from the gap, and hers in front
  const ahead = (k: Kerb) => Math.atan2(-Math.sin(k.turn), -Math.cos(k.turn))
  Object.assign(van, { x: first.at.x, y: first.at.y, z: first.at.z, yaw: ahead(first) + (u * Math.sin(first.turn) + v * Math.cos(first.turn) > 0 ? 0 : Math.PI) })
  const others = FRONTS.map(([sign, color], n) => {
    const k = kerb([-APART, ...along][n])
    const o = hood.thing(`night van ${n}`, (s) => { for (const part of onWheels('van', WIDE, HIGH, LONG)) s.part(part, 0, 0, 0, 180, part.lamp ? new T.Color('#b9c2cf') : part.tone === 0.03 ? new T.Color(color) : new T.Color(typeof part.tone === 'number' ? (part.tone > 0.5 ? '#aab4c4' : '#33343f') : '#33343f')) })
    o.position.set(k.at.x, k.at.y, k.at.z)
    o.rotation.y = ahead(k) + (u * Math.sin(k.turn) + v * Math.cos(k.turn) > 0 ? 0 : Math.PI)
    // it is drawn with its nose the other way around, so the back is at +z
    for (const side of [1, -1]) { const on = signOn(); const b = lettered(sign, on.wide, on.high); b.position.set(side * (on.at[0] + 0.03), on.at[1], -on.at[2]); b.rotation.set(0, (side * Math.PI) / 2, 0); b.rotateX(-on.lean); o.add(b) }
    all.add(o)
    return o
  })
  // ---------- who is there ----------
  const her = { on: walker(buildPerson(paper, TILDA), spot(-34, 8.5)), arm: null as Arm | null }
  her.arm = arm(her.on.p)
  const two = COATS.map((c, n) => walker(buildPerson(paper, c), spot(-34 - 2.6, 8.5 + (n ? 2.4 : -2.2))))
  const his = arm(two[0].p)
  for (const w of [her.on, ...two]) all.add(w.p.root)
  /** In whose hands it is. */
  let [gun, door, room]: ['hers' | 'his' | 'away', Door | null, T.Mesh | null] = ['hers', null, null]
  let nod: { way: 'yes' | 'no'; time: number } | null = null
  let talks = 0
  bare.position.set(fence.x, fence.y, fence.z)
  hat.position.copy(bare.position)
  bare.rotation.y = hat.rotation.y = fence.turn
  hat.visible = false
  all.add(bare, hat)
  let speed = 0
  let drives = 0
  const stage: Stage = { pane: seat.pane, gap: [gap.x, gap.y, gap.z], fence: [fence.x, fence.y, fence.z], from: 34 }
  const end = () => { over() }

  /** As fast as it takes to be there when the film says so. */
  const walk = (w: Walker, way: At[], then: At) => {
    const from = [w.at(), ...way]
    const far = way.reduce((s, o, i) => s + Math.hypot(o.x - from[i].x, o.z - from[i].z), 0)
    w.go(way, (far + 1) / walksFor(stage), then)
  }
  const after = (what: Choice) => {
    if (what !== 'still') deed({ do: 'learn', what: CHOSEN[what] })
    if (what !== 'door') take('hands')
    goesOn(follows(stage, what, {
      opens() {
        door = buildDoor(BLUE.color)
        door.root.position.set(gap.x, gap.y + lift(gap.x, gap.z), gap.z)
        door.root.rotation.y = Math.atan2(ex, ez)
        room = new T.Mesh(new T.PlaneGeometry(4.5, 6.9), kitchen())
        room.position.set(0, 4, 0.86)
        door.root.add(room)
        all.add(door.root)
        take('hands')
        sound.warp('drop')
        her.on.face(gap)
        for (const w of two) w.face(gap)
      },
      leans: () => her.on.go([seen(1.7, 2)], 1.4, gap),
      aside: () => her.on.go([seen(3.7, 3.6)], 3, two[0].at()),
      knocks() { sound.clang(7); talks = 2.4; her.on.face(two[0].at()); door?.open(false) },
      hands() { gun = 'his'; sound.tock(0.3) },
      nods: () => { her.on.face(eyes); nod = { way: 'yes', time: 0 } },
      shakes: () => { her.on.face(eyes); nod = { way: what === 'lowered' ? 'yes' : 'no', time: 0 } },
      fence: () => walk(her.on, [{ x: fence.x + p * -2.4, y: fence.y, z: fence.z + q * -2.4 }], { x: fence.x, y: 0, z: fence.z }),
      hangs() {
        const at = her.on.at()
        her.arm?.dispose()
        her.arm = null
        const { rotation } = her.on.p.root
        all.remove(her.on.p.root)
        her.on.p.dispose()
        her.on = walker(buildPerson(paper, UNCOVERED), at)
        her.on.p.root.rotation.y = rotation.y
        her.on.face({ x: fence.x, y: 0, z: fence.z })
        all.add(her.on.p.root)
        hat.visible = true
        sound.tock(0.2)
      },
      leaves() {
        // through the gap and around the back of it: one gets in on the side of the street, which can't be seen from here
        walk(her.on, [spot(0.4, 3.6), spot(0.4, -3.2), spot(6, -6)], gap)
        two.forEach((w, n) => w.go([spot(n ? -0.4 : 0.8, 3.6), spot(n ? -0.4 : 0.8, -3.2), spot(9 + n * 3, -6)], 3.6))
      },
      gone() { for (const w of [her.on, ...two]) w.p.root.visible = false; gun = 'away'; sound.door() },
      coughs() { sound.thump(8); setTimeout(() => sound.thump(6), 700); setTimeout(() => sound.rattle(), 1500) },
      starts() { sound.thump(14); drives = 0.01 },
      over: end,
    }))
  }
  const film = wakes(stage, {
    walks: () => { talks = 5; her.on.go([seen(1.9, 3.6)], LED, gap); two.forEach((w, n) => w.go([seen(n ? -4.8 : 6.2, 3)], LED, gap)) },
    stops: () => {},
    sees: () => her.on.face(eyes),
    over: () => { take('portalgun'); goesOn(waits(stage, after)) },
  })
  return {
    /** Begins as soon as nothing else goes on. Returns whether it has. */
    begin: () => play(film),
    tick(seconds: number) {
      const pace = her.on.tick(seconds)
      const his_ = two.map((w) => w.tick(seconds))
      if ((talks -= seconds) > 0) her.on.p.talk(true)
      else her.on.p.talk(false)
      if (nod) {
        nod.time += seconds
        // hardly to be seen, and meant to be
        const k = Math.sin(nod.time * 5.4) * 0.3 * Math.max(0, 1 - nod.time / 1.9)
        if (nod.way === 'no') her.on.p.head.rotation.y += k
        else her.on.p.head.rotation.x += Math.abs(k) * -0.9
        if (nod.time > 1.9) nod = null
      }
      her.arm?.tick(gun === 'hers' ? HERS : undefined, seconds, pace, -0.75)
      his.tick(gun === 'his' ? HERS : undefined, seconds, his_[0], -0.55)
      if (door) { door.tick(seconds); if (door.gone()) room?.geometry.dispose(), (room?.material as T.MeshBasicMaterial | undefined)?.map?.dispose(), (room?.material as T.Material | undefined)?.dispose(), door.dispose(), (door = room = null) }
      if (drives) {
        drives += seconds
        speed = Math.min(30, speed + 8 * seconds)
        van.x -= Math.sin(van.yaw) * speed * seconds
        van.z -= Math.cos(van.yaw) * speed * seconds
        // the others go as well, one after the other, and still without a light
        others.forEach((o, n) => { const t = drives - 1.1 - n * 0.7; if (t > 0) { const by = Math.min(26, 7 * t) * seconds; o.position.x -= Math.sin(o.rotation.y) * by; o.position.z -= Math.cos(o.rotation.y) * by } })
      }
      hers.pose(van as Parameters<typeof hers.pose>[0], seconds, speed)
    },
    shift(by: Point) {
      const [x, z] = by
      for (const o of [...others, bare, hat, ...(door ? [door.root] : [])]) o.position.x -= x, o.position.z -= z
      van.x -= x
      van.z -= z
      for (const w of [her.on, ...two]) w.shift(by)
    },
    dispose() {
      door?.dispose()
      her.arm?.dispose()
      his.dispose()
      for (const w of [her.on, ...two] as Walker[]) w.p.dispose()
      hers.root.removeFromParent()
      all.removeFromParent()
    },
  }
}
export type Taken = ReturnType<typeof startTaken>
