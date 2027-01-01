/**
 * How somebody behind a counter makes what was bought and brings it: a bottle off the shelf, a tap, a machine that hisses, and a glass that slides
 * over. It is only for looking at: it has been paid for when it starts, and whoever has seen it often enough gets it at once with one more press.
 * What stands there in the end can be picked up: see holding.ts.
 */
import * as T from 'three'
import type { Point } from '@/rules/home/plan'
import type { Drink } from '@/rules/things/bars'
import { type ArticleId, articleOf } from '@/rules/things/stock'
import { type Dish, dish, drinkOf, fitted, streamOf, type Vessel } from '@/scene/things/articles'
import { ACTS, type Craft, type Goods, HOB, lasts, pan, part, rack, scooper, type Stage, vessel } from './cooking'
import { EATEN, type Eaten } from '@/game/hands/eating'
import { still } from '@/scene/earth/land'
import type { Person } from '@/scene/people/person'
import type { Sound } from '@/engine/sound/sound'
import { drank } from '@/game/hands/tipsy'
import { board } from '@/game/places/towns'
import { c, lump, scrapped } from '@/scene/things/wares'
import { ball, loft } from '@/engine/paint/clay'

/** Those of cooking.ts, and: shelf: out of a bottle from behind. tap: at the tap. under: out of a jug from under the counter. brew: at the machine. */
export type How = 'shelf' | 'tap' | 'under' | 'brew' | Craft
export type Served = {
  name: string; make: () => Dish; how: How
  /** What runs into it. */
  color: string
  /** How high it is held, and how thick it is there. */
  grip: number; r: number
  /** What there is to say once it is gone, and what else comes of it. */
  after: string; then?: () => void
  /** Paper: one may walk off with it, and there is a name on it. */
  paper?: boolean
  /** How it looks from afar, in one word, and in how many gulps it is gone. */
  look: Vessel | 'paper'; gulps?: number
  /** Something to eat, and how one does that. */
  eat?: ArticleId; eaten?: Eaten
  /** Something to take home: it is packed, and nobody has to pick it up. */
  goods?: Goods
}
/** What they understood. Nobody has ever got their own. */
const NAMES = ['Stve', 'Bort', 'Marg?', 'Kevim', 'Ask him', 'Jeniffre', 'Blob', 'Not Dan', 'Yes', 'Phteven']
/** Where a cup is held, how thick it is there, and how many gulps are in it. */
const HELD: Partial<Record<ArticleId, [grip: number, r: number, gulps?: number]>> = {
  coffee: [0.24, 0.18], espresso: [0.15, 0.13, 1], latte: [0.2, 0.21], cocoa: [0.17, 0.195], tea: [0.16, 0.19, 2], iced: [0.26, 0.17], mint: [0.2, 0.145, 2], soda: [0.27, 0.2], lemonade: [0.26, 0.175], shake: [0.34, 0.16],
}
/** What a shop pours, if it is something to drink. */
export function cupOf(id: ArticleId): Served | null {
  const a = articleOf(id)
  if (a.kind !== 'now' || a.use !== 'drink') return null
  const [grip, r, gulps] = HELD[id] ?? [0.25, 0.17]
  const paper = id === 'coffee' || id === 'soda'
  const name = id === 'coffee' ? NAMES[Math.floor(Math.random() * NAMES.length)] : null
  return {
    name: a.name, color: streamOf(id), grip, r, gulps, paper, look: paper ? 'paper' : 'short', after: a.after?.[Math.floor(Math.random() * a.after.length)] ?? a.name,
    how: a.make === 'brew' && !['iced', 'mint', 'lemonade', 'shake', 'soda'].includes(id) ? 'brew' : 'under',
    make() {
      const d = dish(id)
      if (!name) return d
      const sign = board(name, 0.15, '#2a2430', null, true)
      // as wide as fits on it
      sign.scale.x = Math.min(1, 0.32 / new T.Box3().setFromObject(sign).getSize(new T.Vector3()).x)
      sign.position.set(0, 0.25, -0.2)
      sign.rotation.y = Math.PI
      d.root.add(sign)
      return { ...d, sign }
    },
  }
}
/** What a shop makes, if it is something to eat. */
export function mealOf(id: ArticleId): Served | null {
  const [a, eaten] = [articleOf(id), EATEN[id]]
  if (a.kind !== 'now' || a.use !== 'eat' || !eaten) return null
  return {
    name: a.name, color: '#e8743a', grip: eaten.grip, r: eaten.r, gulps: eaten.bites, eat: id, eaten, look: 'short', after: a.after?.[Math.floor(Math.random() * a.after.length)] ?? a.name,
    // whatever isn't on a plate of theirs may come along
    paper: eaten.way !== 'tray', how: a.make === 'grill' ? 'pan' : a.make === 'scoop' ? 'scoop' : a.make === 'pour' ? 'under' : 'wrap', make: () => dish(id),
  }
}
/** Whatever is carried home, or put on. many: how many of them. */
export function packed(id: ArticleId | 'plug', many: number): Served {
  const a = id === 'plug' ? null : articleOf(id)
  const into = a?.kind === 'home' ? 'box' : a?.kind === 'wear' ? 'none' : 'bag'
  // a rug is as large as a duck, once it is folded
  const thing = (size: number) => { const d = fitted(dish(id), size); return { ...d, dispose: () => { d.dispose(); d.root.removeFromParent() } } }
  return { name: a?.name ?? 'A spark plug', color: '#ffffff', grip: 0.3, r: 0.33, look: 'short', after: '', how: 'pack', goods: { many: Math.min(3, many), into, thing: () => thing(0.5) }, make: () => (into === 'none' ? thing(0.85) : vessel(into)) }
}
/** The same for a drink in a bar. */
export const glassFor = (d: Drink): Served => ({
  name: d.name, color: d.color, look: d.glass, how: d.glass === 'mug' ? 'tap' : d.kick ? 'shelf' : 'under', after: d.say, then: () => { if (d.kick) drank(d.kick) },
  ...({ mug: { grip: 0.28, r: 0.19 }, short: { grip: 0.17, r: 0.177, gulps: 2 }, stem: { grip: 0.2, r: 0.045, gulps: 2 }, tall: { grip: 0.27, r: 0.16 } } as const)[d.glass],
  make: () => drinkOf(d.color, d.glass),
})
/** Where all that happens, in the feet of the room. u runs along the counter, v over it to whoever buys. */
export type Bench = {
  at: (u: number, v: number) => Point
  /** Which way somebody looks who looks over it, as people are turned. */
  turn: number
  /** How high its top is, and the floor. */
  high: number; floor: number
  /** Where its top begins and ends, how far along it anything may stand, and where one stands to work at it. */
  rear: number; front: number; from: number; to: number; stand: number
  /** Where one stands to take something from behind, and how high that is. */
  shelf?: { v: number; high: number }
  taps?: number[]
  /** Where the machine is, along it and over it. */
  machine?: Point
  /** What stands in the middle of whoever works there, and is walked around: where, and half its width and depth. */
  block?: [x: number, z: number, w: number, d: number]
  /** Where there is a flame on the counter, along it and over it. */
  hob?: Point
  /** How far along it there is room to work. */
  room?: [number, number]
}
/** Where somebody sits who wants it brought: the way there from behind the counter, where it is put, and how high that is. */
export type Table = { path: Point[]; spot: Point; high: number }
/** The highest point of a spout over the top: of a tap, and of the machine. */
const [TAP, SPOUT] = [0.9, 0.82]
const MOST = 3
/** Where the button of the machine is, as seen by whoever works it. */
const PRESS = new T.Vector3(0.4, 0, 0.56)

/** An arch with a hopper full of beans on it. One sees through under it, from both sides. */
export function machine() {
  const [red, steel, dark] = ['#c8402f', '#cdd3d6', '#3a4152'].map(c)
  const root = new T.Group().add(lump((k) => {
    k.add(new T.BoxGeometry(1.7, 0.14, 0.9).translate(0, 0.07, 0), dark)
    for (const e of [-1, 1]) k.add(new T.BoxGeometry(0.26, 0.95, 0.8).translate(e * 0.72, 0.6, 0), steel)
    k.add(loft([[0.9, 0.88, 0.46], [1.16, 0.88, 0.46], [1.25, 0.82, 0.41]], { soft: 7 }), red).add(new T.BoxGeometry(1.5, 0.05, 0.94).translate(0, 0.96, 0), steel)
    for (const e of [-0.07, 0.07]) k.add(new T.CylinderGeometry(0.035, 0.028, 0.14, 8).translate(e, SPOUT + 0.06, 0), dark)
    for (const e of [-1, 1]) k.add(ball(0.13, 0.13, 0.04, [e * 0.42, 1.08, -0.47], 10), c('#fff6e2')).add(ball(0.13, 0.13, 0.04, [e * 0.42, 1.08, 0.47], 10), c('#fff6e2'))
  }))
  const hopper = lump((k) => k.add(loft([[1.25, 0.12, 0.12], [1.29, 0.14, 0.14], [1.5, 0.24, 0.24], [1.53, 0.24, 0.24]], { soft: 2, sides: 14 }), c('#6a4430')).add(loft([[1.53, 0.26, 0.26], [1.57, 0.26, 0.26]], { soft: 2, sides: 14 }), dark))
  root.add(hopper)
  return { root, hopper }
}
const jug = (color: string, tall: boolean) => lump((k) => {
  // held by its middle, as whatever is in a fist
  if (tall) k.add(loft([[-0.42, 0.12, 0.12], [-0.38, 0.14, 0.14], [0.2, 0.14, 0.14], [0.36, 0.055, 0.055], [0.62, 0.05, 0.05]], { soft: 2, sides: 12 }), c(color).multiplyScalar(0.7)).add(loft([[-0.24, 0.143, 0.143], [0.08, 0.143, 0.143]], { soft: 2, sides: 12 }), c('#fff3d6')).add(loft([[0.6, 0.058, 0.058], [0.66, 0.058, 0.058]], { soft: 2, sides: 10 }), c('#2a2430'))
  else k.add(loft([[-0.36, 0.17, 0.17], [0.1, 0.2, 0.2], [0.34, 0.13, 0.13], [0.46, 0.17, 0.17]], { soft: 2, sides: 14 }), c('#d6ecf0')).add(loft([[-0.33, 0.175, 0.175], [0.08, 0.204, 0.204]], { soft: 2, sides: 14 }), c(color))
})
const [SIDE, UP, OUT] = [new T.Vector3(1, 0, 0), new T.Vector3(0, 1, 0), new T.Vector3(0, 0, 1)]
const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v))

/** Where to go next to get from one spot to another, around whatever stands in the middle. */
export function past([x, z]: Point, [u, v]: Point, block?: Bench['block']): Point {
  if (!block) return [u, v]
  const [bx, bz, w, d] = block
  let hits = false
  for (let k = 0; k <= 1 && !hits; k += 0.05) hits = Math.abs(x + (u - x) * k - bx) < w && Math.abs(z + (v - z) * k - bz) < d
  if (!hits) return [u, v]
  // along the side one is on until the corner, and then around it
  const e = x + u - 2 * bx < 0 ? -1 : 1
  const at = Math.abs(x - bx) < w + 0.1 ? (z < bz ? -1 : 1) : v < bz ? -1 : 1
  return [bx + e * (w + 0.35), bz + at * (d + 0.3)]
}
/** Where the middle of a fist goes that holds something r thick: next to it, unless it is thin enough to close a hand around. k: 1 for the right one. */
export const beside = (r: number, k: number): Point => (r > 0.1 ? [k * (r + 0.03) * 0.86, (r + 0.03) * 0.5] : [0, 0])
type Cup = { is: Served; dish: Dish; /** In the feet of the room. */ at: T.Vector3; turn: number; /** Its plate or its rack, that stays when it is eaten. */ empty?: boolean; rack?: T.Object3D; /** How far out one holds it while it is brought, and how high. */ edge: number; rim: number }
type Act = { cup: Cup; who: Person; bench: Bench; how: How; t: number; /** Whether they are at their place by now. */ there: boolean; late: number; u: number; to: T.Vector3; heard: Set<string>; tool?: T.Object3D; thing?: Dish; times: [goes: number, ends: number]; /** Where it is brought, how far along the way they are, and how long they have had it in their hands. */ table?: Table; leg: number; carried: number; down: number; from: T.Vector3 }
const CRAFTS: readonly string[] = ['pan', 'wrap', 'scoop', 'pack']
const isCraft = (how: How): how is Craft => CRAFTS.includes(how)

export function startServing(live: T.Group, sound: Sound) {
  const calm = matchMedia('(prefers-reduced-motion: reduce)')
  const waiting: Cup[] = []
  let act: Act | null = null
  /** The way back from a table. */
  let trail: Point[] = []
  /** The pan stands on its flame, whether somebody uses it or not. */
  let fire: T.Object3D | null = null
  const jet = new T.Mesh(new T.CylinderGeometry(0.022, 0.03, 1, 8).translate(0, -0.5, 0), still(new T.MeshLambertMaterial({ color: '#ffffff' })))
  jet.visible = false
  live.add(jet)
  const mist = still(new T.MeshLambertMaterial({ color: '#f1f6f4' }))
  const puffs = Array.from({ length: 6 }, () => { const o = new T.Mesh(new T.IcosahedronGeometry(0.13, 1), mist); o.visible = false; live.add(o); return o })
  const [a, b, q] = [new T.Vector3(), new T.Vector3(), new T.Quaternion()]
  const [g, up_, go, h] = [new T.Vector3(), new T.Vector3(), new T.Vector3(), new T.Vector3()]
  const scrap = (cup: Cup) => { if (cup.rack) scrapped(cup.rack); cup.dish.dispose(); cup.dish.root.removeFromParent() }
  /** From the feet of whoever works there to those of the room. */
  const over = (p: Person, v: T.Vector3, floor: number) => { v.multiplyScalar(p.root.scale.x).applyAxisAngle(UP, p.root.rotation.y); v.x += p.root.position.x; v.z += p.root.position.z; v.y += floor; return v }
  const into = (p: Person, v: T.Vector3, floor: number) => { v.x -= p.root.position.x; v.z -= p.root.position.z; v.y -= floor; return v.applyAxisAngle(UP, -p.root.rotation.y).divideScalar(p.root.scale.x) }
  const lay = (cup: Cup) => { cup.dish.root.position.copy(cup.at); cup.dish.root.rotation.set(0, cup.turn, 0) }
  function quiet() {
    jet.visible = false
    for (const o of puffs) o.visible = false
  }
  /** Whatever is still to come of it has happened. */
  function finish() {
    if (!act) return
    const { cup, who, to, tool, thing, table, leg, bench } = act
    act = null
    quiet()
    if (tool && tool === fire) resting(bench)
    else if (tool) scrapped(tool)
    thing?.dispose()
    if (table && leg) trail = table.path.slice(0, leg).reverse()
    if (cup.dish.food) cup.dish.food.position.set(0, 0, 0), cup.dish.food.rotation.set(0, 0, 0), cup.dish.food.scale.setScalar(1)
    if (cup.dish.rest) cup.dish.rest.visible = true
    for (const i of [0, 1] as const) who.hand(i, null)
    cup.dish.root.visible = true
    cup.dish.left(1)
    if (cup.dish.lid) cup.dish.lid.visible = true
    if (cup.dish.sign) cup.dish.sign.visible = true
    cup.at.copy(to)
    lay(cup)
    sound.serve('set')
    waiting.push(cup)
    while (waiting.length > MOST) scrap(waiting.shift()!)
  }
  let back_: Person | null = null
  const turns = (p: T.Object3D, to: number, seconds: number) => { p.rotation.y += Math.atan2(Math.sin(to - p.rotation.y), Math.cos(to - p.rotation.y)) * Math.min(1, seconds * 10) }
  function resting(bench: Bench) {
    const [x, z] = bench.at(...bench.hob!)
    fire!.position.set(x, bench.high + HOB, z)
    fire!.rotation.set(0, bench.turn, 0)
    fire!.visible = true
  }
  const [made_, on] = [new T.Vector3(), new T.Vector3()]
  /** One for all of them, as there is one of them at a time. */
  const stage: Stage = {
    t: 0, high: 0, top: 0, turn: 0, dish: null!, made: on, at: on, edge: 0, rim: 0,
    over: (v) => over(act!.who, v, act!.bench.floor),
    hand(i, at, turn, much = 1) {
      const { who, bench } = act!
      if (!i) much *= 1 - act!.carried
      if (!at || much < 0.02) return void who.hand(i, null)
      who.hand(i, into(who, h.copy(at), bench.floor), turn, much)
    },
    lay: () => lay(act!.cup),
    once(what, when, key = what) { if (act!.t >= when && !act!.heard.has(key)) act!.heard.add(key), sound.serve(what) },
    steam(at, from, to) {
      for (const [i, o] of puffs.entries()) {
        const k = (((act!.t - from) / 0.8 - i / puffs.length) % 1 + 1) % 1
        const born = act!.t - k * 0.8
        o.visible = born > from && born < to
        if (o.visible) { o.position.set(at.x + Math.sin(i * 2.4) * 0.25 + Math.sin(k * 3 + i) * 0.1, at.y + 0.3 + k * 1.3, at.z + Math.cos(i * 2.4) * 0.2); o.scale.setScalar(Math.sin(k * Math.PI) * (0.6 + (i % 3) * 0.3)) }
      }
    },
  }
  const flame = new T.Vector3()
  function crafts(o: Act, how: Craft) {
    const { cup, bench, t, to, table } = o
    const goes = o.times[0] + (table ? 0.35 : 0)
    const [x, z] = bench.at(o.u + (how === 'pan' ? 0.65 : 0.1), bench.rear + Math.max(0.5, cup.edge + 0.1))
    const slid = table ? 0 : clamp((t - goes) / (o.times[1] - o.times[0]), 0, 1)
    made_.set(x, bench.high, z).lerp(to, 1 - (1 - slid) ** 3)
    Object.assign(stage, { t, high: bench.high, top: bench.high - bench.floor, turn: bench.turn, dish: cup.dish, thing: o.thing, tool: o.tool, goods: cup.is.goods, id: cup.is.eat, made: made_, at: cup.at, edge: cup.edge, rim: cup.rim })
    if (bench.hob) { const [p, r] = bench.at(...bench.hob); stage.hob = flame.set(p, bench.high + HOB, r) }
    // its left hand lets go of what slides
    o.carried = part(slid, 0.12, 0.3)
    ACTS[how](stage)
    o.carried = 0
    if (!table) { if (slid) stage.once('slide', goes + 0.02); if (slid >= 1) finish() }
    else if (t > goes) {
      o.from.copy(cup.at)
      o.carried = 0.001
      quiet()
      if (o.tool && o.tool === fire) resting(bench)
      else if (o.tool) o.tool.visible = false
    }
  }
  /** With both hands, over to the table. */
  function carries(o: Act) {
    const { cup, who, bench, table } = o
    const high = bench.high - bench.floor
    const k = part(o.carried, 0, 0.35)
    over(who, cup.at.set(0, high + 0.15 - cup.rim, -0.75 - cup.edge * 0.5), bench.floor)
    cup.at.lerpVectors(o.from, cup.at, k)
    if (o.down) cup.at.lerp(a.set(table!.spot[0], table!.high, table!.spot[1]), part(o.down, 0, 0.45))
    cup.turn = who.root.rotation.y
    lay(cup)
    for (const i of [0, 1] as const) {
      h.set((i ? 1 : -1) * (cup.edge * 0.94 + 0.03), cup.rim, 0.1).applyAxisAngle(UP, cup.turn).add(cup.at)
      who.hand(i, into(who, h, bench.floor), q.identity(), i ? k : 1)
    }
    if (o.down > 0.5) finish()
  }
  return {
    /** Puts a pan on the flame of a counter. */
    lights(bench: Bench) { if (bench.hob && !fire) live.add((fire = pan())), resting(bench) },
    /** me: how far along the counter whoever buys it stands. taken: where along it something stands already. */
    order(is: Served, who: Person, bench: Bench, me: number, taken: number[] = [], table?: Table) {
      finish()
      const cup: Cup = { is, dish: is.make(), at: new T.Vector3(), turn: bench.turn, edge: is.r, rim: is.grip }
      const craft = isCraft(is.how)
      if (craft || is.eat) {
        const box = new T.Box3().setFromObject(is.goods ? cup.dish.root : cup.dish.rest ?? cup.dish.root)
        Object.assign(cup, { edge: (box.max.x - box.min.x) / 2, rim: Math.min(0.36, Math.max(0.06, (box.max.y - box.min.y) * 0.8)) })
      }
      if (is.eaten?.rack) {
        cup.rack = rack()
        cup.dish.root.add(cup.rack)
        // it is held by what it stands in
        Object.assign(cup, { edge: 0.23, rim: 0.12 })
      }
      // next to whatever stands there already
      const u = [0, 0.35, -0.35, 0.7, -0.7, 1.05, -1.05, 1.4].map((d) => clamp(me + d, bench.from, bench.to)).find((x) => { if (taken.some((o) => Math.abs(o - x) < 0.42)) return false; const [px, pz] = bench.at(x, bench.front - 0.62); return !waiting.some((w) => Math.hypot(w.at.x - px, w.at.z - pz) < 0.25 + cup.edge) }) ?? me
      const [x, z] = bench.at(clamp(u, bench.from, bench.to), bench.front - 0.62)
      const how: How = is.how === 'pan' && !bench.hob ? 'wrap' : is.how === 'tap' && !bench.taps?.length ? 'under' : is.how === 'shelf' && !bench.shelf ? 'under' : is.how === 'brew' && !bench.machine ? 'under' : is.how
      const work = how === 'tap' ? bench.taps!.toSorted((p, o) => Math.abs(p - me) - Math.abs(o - me))[0] : how === 'brew' ? bench.machine![0] : how === 'pan' ? bench.hob![0] + 0.5 : clamp(me, ...(craft && bench.room ? bench.room : [bench.from, bench.to] as const))
      act = { cup, who, bench, how, t: how === 'under' ? 0.85 : 0, there: false, late: 0, u: work, to: new T.Vector3(x, bench.high, z), heard: new Set(), times: [0, 0], table, leg: 0, carried: 0, down: 0, from: new T.Vector3() }
      if (isCraft(how)) {
        act.times = lasts(how, is.eat, is.goods)
        if (how === 'pan') act.tool = fire ?? undefined
        if (how === 'scoop') live.add((act.tool = scooper()))
        if (is.goods && is.goods.into !== 'none') { act.thing = is.goods.thing(); act.thing.root.visible = false; live.add(act.thing.root) }
      }
      if (table) act.to.set(table.spot[0], table.high, table.spot[1])
      cup.dish.root.visible = false
      if (cup.dish.sign) cup.dish.sign.visible = false
      live.add(cup.dish.root)
      if (calm.matches) finish()
    },
    busy: () => act?.cup.is ?? null,
    finish,
    /** The one that is closest to somebody, if it is in reach. */
    near(x: number, z: number, reach = 5.5): Served | null {
      const w = waiting.filter((o) => !o.empty && !o.is.goods).sort((p, o) => Math.hypot(p.at.x - x, p.at.z - z) - Math.hypot(o.at.x - x, o.at.z - z))[0]
      return w && Math.hypot(w.at.x - x, w.at.z - z) < reach ? w.is : null
    },
    /** What was packed for whoever stands or sits there. It goes along without being asked for. */
    packed: (x: number, z: number): Served | null => waiting.find((o) => o.is.goods && Math.hypot(o.at.x - x, o.at.z - z) < 9)?.is ?? null,
    /** Takes it off the counter. from: where it stood, in the scene. */
    take(is: Served): { from: T.Vector3; turn: number } | null {
      const i = waiting.findIndex((w) => w.is === is)
      if (i < 0) return null
      const w = waiting[i]
      const [from, way] = [w.dish.root.getWorldPosition(new T.Vector3()), w.dish.root.getWorldQuaternion(new T.Quaternion())]
      // what it lay on stays, until there is no room for it any more
      if (is.eaten?.way === 'hand' && (w.dish.rest || w.rack)) { w.empty = true; w.dish.left(0); if (w.rack && w.dish.rest) w.dish.rest.visible = false }
      else waiting.splice(i, 1), scrap(w)
      return { from, turn: new T.Euler().setFromQuaternion(way, 'YXZ').y }
    },
    /** Moves whoever works there, if there is anything to do. Before their hands: use what it gives back after they have taken their stride. */
    walk(seconds: number): number | null {
      if (!act && !trail.length) return null
      if (trail.length && (!act || !act.there)) {
        const p = back_!.root
        const [dx, dz] = [trail[0][0] - p.position.x, trail[0][1] - p.position.z]
        const far = Math.hypot(dx, dz)
        const step = Math.min(far, seconds * 8)
        if (far < 0.15) trail.shift()
        else { p.position.x += (dx / far) * step; p.position.z += (dz / far) * step; turns(p, Math.atan2(-dx, -dz), seconds) }
        return 8
      }
      if (!act) return null
      const { who, bench, how, u, table } = act
      back_ = who
      if (act.there && table && act.carried) {
        act.carried += seconds
        const next = table.path[act.leg]
        const [dx, dz] = next ? [next[0] - who.root.position.x, next[1] - who.root.position.z] : [table.spot[0] - who.root.position.x, table.spot[1] - who.root.position.z]
        const far = Math.hypot(dx, dz)
        turns(who.root, Math.atan2(-dx, -dz), seconds)
        if (next && far < 0.15) act.leg++
        else if (next && act.carried > 0.25) { const step = Math.min(far, seconds * 8.5); who.root.position.x += (dx / far) * step; who.root.position.z += (dz / far) * step; return 8.5 }
        else if (!next && (act.down || act.carried > 0.35) && (act.down || Math.abs(Math.atan2(Math.sin(Math.atan2(-dx, -dz) - who.root.rotation.y), Math.cos(Math.atan2(-dx, -dz) - who.root.rotation.y))) < 0.2)) act.down += seconds
        return 0
      }
      const p = who.root.position
      // off to the shelf, and back
      const back = how === 'shelf' && bench.shelf ? part(act.t, 0, 0.4) - part(act.t, 0.7, 1.05) : 0
      const stand = bench.stand + (back && bench.shelf ? (bench.shelf.v - bench.stand) * back : 0) + (how === 'tap' ? 0.4 : 0)
      const [x, z] = bench.at(how === 'tap' ? u + 0.45 : u, stand)
      const far = Math.hypot(x - p.x, z - p.z)
      if (!act.there) {
        act.late += seconds
        const pace = Math.min(7.5, 2 + far * 3)
        const step = Math.min(far, pace * seconds)
        const [nx, nz] = past([p.x, p.z], [x, z], bench.block)
        const [dx, dz] = [nx - p.x, nz - p.z]
        const off = Math.hypot(dx, dz)
        if (off > 1e-3) { p.x += (dx / off) * step; p.z += (dz / off) * step }
        const way = far > 0.9 ? Math.atan2(-dx, -dz) : bench.turn
        who.root.rotation.y += Math.atan2(Math.sin(way - who.root.rotation.y), Math.cos(way - who.root.rotation.y)) * Math.min(1, seconds * 11)
        if ((far < 0.12 && Math.abs(Math.atan2(Math.sin(bench.turn - who.root.rotation.y), Math.cos(bench.turn - who.root.rotation.y))) < 0.25) || act.late > 4) act.there = true
        return far > 0.2 ? pace : 0
      }
      p.x = x
      p.z = z
      const next = bench.turn + back * Math.PI
      who.root.rotation.y = next
      act.t += seconds
      return 0
    },
    /** What their hands do, after their stride. */
    tick() {
      if (!act?.there) return
      if (act.carried) return carries(act)
      const { cup, who, bench, how, t, to, heard } = act
      const { is, dish, at } = cup
      const { floor } = bench
      const top = bench.high - floor
      const once = (what: Parameters<Sound['serve']>[0], when: number) => { if (t >= when && !heard.has(what)) heard.add(what), sound.serve(what) }
      if (isCraft(how)) return crafts(act, how)
      // the spot on the counter where it is made: on their side of it
      const [gx, gz] = how === 'brew' ? bench.at(bench.machine![0], bench.machine![1]) : how === 'tap' ? bench.at(act.u, -0.62) : bench.at(act.u + 0.2, bench.rear + 0.34)
      const made = b.set(gx, bench.high + (how === 'brew' ? 0.15 : how === 'tap' ? 0.24 : 0), gz)
      const [put, runs, stops, goes, ends] = how === 'brew' ? [0.75, 1.4, 2.5, is.paper ? 3.45 : 3, is.paper ? 4.1 : 3.65] : how === 'tap' ? [0.55, 0.75, 1.9, 2.05, 2.9] : [1.3, 1.6, 2.5, 2.75, 3.5]
      const comes = how === 'brew' || how === 'tap' ? 0 : 0.85

      // ---------- the cup ----------
      dish.root.visible = t > comes + 0.12
      const under = a.set(0.32, top - 0.75, -0.62)
      over(who, under, floor)
      const reached = part(t, comes, put)
      at.lerpVectors(under, made, reached)
      // over the edge of the counter, and not through it
      at.y += Math.sin(reached * Math.PI) * 0.45
      if (how === 'brew' && t > stops) {
        // out of it on their side, and then along: its legs are in the way
        const k = part(t, stops, stops + 0.45)
        const [x, z] = bench.at(bench.machine![0] + 1.15 * part(k, 0.3, 1), bench.machine![1] + (bench.rear + 0.36 - bench.machine![1]) * k - Math.sin(k * Math.PI) * 0.75)
        at.set(x, at.y + (bench.high - at.y) * k, z)
      }
      if (act.table && t > goes + 0.3) { act.from.copy(at); act.carried = 0.001; jet.visible = false; for (const o of puffs) o.visible = false; if (act.tool) act.tool.visible = false; return lay(cup) }
      const start = made.copy(at)
      const slid = act.table ? 0 : clamp((t - goes) / (ends - goes), 0, 1)
      const slides = 1 - (1 - slid) ** 3
      if (slid) { at.lerpVectors(start, to, slides); at.y = Math.max(bench.high, start.y + (bench.high - start.y) * Math.min(1, slid * 5)) }
      cup.turn = bench.turn + (how === 'brew' && is.paper ? Math.PI * (1 - part(t, goes - 0.05, goes + 0.3)) : 0) + Math.sin(slides * 5) * 0.12 * (1 - slides)
      lay(cup)
      const full = clamp((t - runs - 0.08) / (stops - runs - 0.08), 0, 1)
      dish.left(full)
      if (dish.lid) { if (!dish.lid.visible && t > stops + 0.32) sound.serve('lid'); dish.lid.visible = t > stops + 0.32 }

      // ---------- the hand with it ----------
      const holds = (t < put + 0.2 || how !== 'brew' || t > stops - 0.15) && slid < 0.28
      const much = Math.min(part(t, comes - (comes ? 0.2 : 0.01), comes + 0.15), 1 - part(slid, 0.12, 0.3))
      if (holds && much > 0.02) {
        into(who, h.copy(at), floor)
        h.y += is.grip
        const [ox, oz] = beside(is.r, -1)
        h.x += ox
        h.z += oz
        who.hand(0, h, q.identity(), much)
        // before it stands anywhere it is where the hand is
        if (reached < 0.9) { h.x -= ox; h.z -= oz; over(who, h, floor); at.set(h.x, h.y - is.grip, h.z); lay(cup) }
      } else who.hand(0, null)

      // ---------- the other one ----------
      let right = 0
      let spout: T.Vector3 | null = null
      if (how === 'shelf' || how === 'under') {
        const tool = (act.tool ??= (() => { const o = jug(is.color, how === 'shelf'); live.add(o); return o })())
        const [takes, tips, rights, down] = [0.55, 1.3, 2.5, 2.95]
        right = Math.min(how === 'shelf' ? part(t, 0.2, 0.5) : part(t, 0.85, 1.05), 1 - part(t, down - 0.12, down + 0.1))
        const tip = part(t, tips, tips + 0.3) - part(t, rights, rights + 0.25)
        // it is up on the shelf first, then comes over the glass, and goes away under the counter
        const shelf = bench.shelf ? a.set(0.35, bench.shelf.high - floor + 0.42, -1.05) : a.set(0.75, top - 0.5, -0.6)
        if (how === 'under') shelf.set(0.75, top - 0.5, -0.6)
        const glass = into(who, g.set(gx, bench.high, gz), floor)
        const above = up_.set(glass.x + 0.62, glass.y + is.grip * 2 + 0.52, glass.z + 0.05)
        h.copy(shelf)
        const lifted = how === 'shelf' ? part(t, 0.6, 1.25) : part(t, 0.95, 1.3)
        h.lerp(above, lifted)
        h.y += Math.sin(lifted * Math.PI) * 0.25
        const gone = part(t, rights + 0.1, down)
        h.lerp(go.set(0.7, top - 0.7, -0.6), gone)
        q.setFromAxisAngle(OUT, tip * 1.95)
        if (right > 0.02) {
          who.hand(1, h, q, right)
          over(who, h, floor)
          tool.visible = t < down
          if (how === 'shelf' && t < takes) h.copy(over(who, a.set(0.35, bench.shelf!.high - floor + 0.42, -1.05), floor)), (tool.visible = part(t, 0, 0.4) > 0.9)
          tool.position.copy(h)
          tool.quaternion.setFromAxisAngle(UP, who.root.rotation.y).multiply(q)
          tool.updateMatrix()
          if (t > runs && t < stops) spout = a.set(-0.02, how === 'shelf' ? 0.66 : 0.46, 0).applyMatrix4(tool.matrix)
        } else tool.visible = false
        if (how === 'shelf') once('cork', 0.75)
      } else if (how === 'tap') {
        right = Math.min(part(t, 0.3, 0.6), 1 - part(t, stops, stops + 0.3))
        const pulled = part(t, runs - 0.15, runs) - part(t, stops - 0.1, stops + 0.05)
        const [x, z] = bench.at(act.u, -0.42 - pulled * 0.3)
        if (right > 0.02) who.hand(1, into(who, a.set(x, bench.high + 1.42 - pulled * 0.12, z), floor), q.setFromAxisAngle(SIDE, pulled * 0.5), right)
        if (t > runs && t < stops) { const [px, pz] = bench.at(act.u, -0.62); spout = a.set(px, bench.high + TAP, pz) }
      } else {
        const [mx, mz] = bench.at(bench.machine![0], bench.machine![1])
        // on the hopper while it grinds, on the button while it runs, and then there is a pen in it
        const writes = is.paper ? part(t, stops + 0.3, stops + 0.45) - part(t, goes - 0.12, goes + 0.05) : 0
        const works = part(t, 0.45, 0.75) - part(t, 1.7, 1.95)
        right = Math.max(works, writes)
        if (writes > works) {
          into(who, h.copy(at), floor)
          h.x += 0.3 + Math.sin(t * 30) * 0.035
          h.y += 0.36 + Math.sin(t * 47) * 0.03
          h.z += 0.1
          if (right > 0.02) who.hand(1, h, q.setFromAxisAngle(OUT, 0.7), right)
          once('scribble', stops + 0.4)
        } else if (right > 0.02) who.hand(1, into(who, a.set(mx, bench.high + 1.12 - part(t, 1.3, 1.45) * 0.1, mz), floor).add(PRESS), q.identity(), right)
        if (dish.sign) dish.sign.visible = t > stops + 0.55
        once('grind', put + 0.02)
        once('steam', runs - 0.05)
        if (t > runs && t < stops) spout = a.set(mx, bench.high + SPOUT, mz)
        for (const [i, o] of puffs.entries()) {
          const k = (t - runs + 0.1 - i * 0.17) / 0.9
          o.visible = k > 0 && k < 1
          if (o.visible) { o.position.set(mx + Math.sin(i * 2.4) * 0.5 + (i % 2 ? 1 : -1) * k * 0.5, bench.high + 1 + k * 1.5, mz + Math.cos(i * 2.4) * 0.3); o.scale.setScalar(Math.sin(k * Math.PI) * (0.8 + (i % 3) * 0.4)) }
        }
      }
      if (right <= 0.02) who.hand(1, null)
      if (spout) {
        once('stream', runs)
        const low = at.y + 0.06 + full * is.grip * 1.5
        jet.visible = spout.y > low
        ;(jet.material as T.MeshLambertMaterial).color.set(is.color)
        jet.position.copy(spout)
        jet.scale.set(1, spout.y - low, 1)
      } else jet.visible = false
      if (!act.table) once('slide', goes + 0.02)
      if (t >= ends && !act.table) finish()
    },
    /** Whether it is on its way to a table right now. */
    out: () => !!act?.table && !!act.carried,
    /** Whether the machine shakes. */
    grinds: () => !!act?.there && act.how === 'brew' && act.t > 0.77 && act.t < 1.35,
    dispose() {
      if (act) { scrap(act.cup); if (act.tool && act.tool !== fire) scrapped(act.tool); act.thing?.dispose(); act = null }
      if (fire) scrapped(fire)
      waiting.splice(0).forEach(scrap)
      for (const o of [jet, ...puffs]) { o.geometry.dispose(); o.removeFromParent() }
      for (const m of [jet.material as T.Material, mist]) m.dispose()
    },
  }
}
export type Serving = ReturnType<typeof startServing>
