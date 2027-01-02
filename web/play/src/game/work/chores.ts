/**
 * An ordinary day: dishes, laundry, the trash, a leaf blower. And then Tilda, who comes out of the air next to the workbench. Nothing here knows
 * the house: everything is put next to the furniture that is there, wherever somebody has moved it.
 */
import { LOOK } from '@/rules/home/hatch'
import { ODD, ONLINE, TOPS } from '@/rules/home/needs'
import * as T from 'three'
import { nearTo, offGrass } from '@/rules/home/lawn'
import { HOME, turned } from '@/rules/home/house'
import type { Item } from '@/rules/home/layout'
import { type At, beds, before, bedside as wakeAt, aimedAt, bench, beside as placeBeside, blowerAt, clear, CRATE, fern as fernAt, dishes, meetAt, heapsAround, type Lying, NEXT_TO, one, perch as placePerch, rakeAt, shop, type Thing } from '@/rules/home/placing'
import type { Point } from '@/rules/home/plan'
import { firstDoor, HELLO, OPENS, OUT, PACE } from '@/rules/story/firstdoor'
import { lacking, tellLoad } from '@/rules/things/goods'
import { ITEMS } from '@/rules/story/money'
import { doorNeeds, doorTo, FIRST, flies, gated, open, owned, PARTS, past, plugged, stepOf, type Story, THINGS, TILDA, wants, WRECK } from '@/rules/story/story'
import { waitsFor } from '@/rules/people/voices'
import { BLUE } from '@/rules/things/fluids'
import { inside } from '@/rules/home/house'
import { addGround, air, dropLot, support, type Open } from '@/rules/play/walk'
import { dice } from '@/rules/base/rough'
import { frontOf, lockersIn, stuffOf } from '@/scene/homes/around'
import { buildDoor, type Door } from '@/scene/things/door'
import { ashcan, AT_HOME, canSolid } from '@/scene/things/ashcan'
import { housing } from '@/scene/things/bluestone'
import { bar, scrap, thing } from '@/scene/space/surface'
import { startCough } from './cough'
import type { startEffects } from './effects'
import { lift, stands } from '@/scene/earth/land'
import { walksNear } from '@/scene/homes/walks'
import { mailboxOf } from './mail'
import { me as myself, nest } from '@/state/me'
import type { Neighborhood } from '@/scene/earth/neighborhood'
import { TILDA as COVERED } from '@/scene/people/cast'
import { someone } from '@/rules/people/looks'
import { buildPerson, type Person } from '@/scene/people/person'
import type { Where } from '@/rules/base/answers'
import { covered, shutEyes } from '@/game/portal'
import { pen, type Solid } from '@/engine/paint/solid'
import type { startSound } from '@/engine/sound/sound'
import { wishes } from '@/engine/base/wishes'
import { type Aim, hud, note } from '@/state/game'
import { type Arm, arm } from '@/game/hands/guns/armed'
import { type Belted, belted } from '@/game/hands/guns/belted'
import { metal } from '@/scene/things/guns/kit'
import { rimInk, rimmed } from '@/engine/render/rim'
import { WARE } from '@/scene/things/yardware'
import { type Kerb, startTaken, type Taken } from './taken'
import { lookout, type Pane } from '@/rules/story/taken'
import { free, passing, play, timeOf, unseen } from '@/game/moments'
import { take, tools } from '@/game/hands/tools'
import { board } from '@/game/places/towns'
import { quiet, waits } from '@/state/track'
import { deed, did, hearFrom, sleeping, speak, story, wakeUp } from '@/state/story'

/** She never takes the hat off. It hangs on a fence, one morning. */
const HER = () => COVERED
export type { At }
type Eyes = { x: number; y: number; z: number; yaw: number; pitch: number; afoot: boolean }
type Bagged = 'dish' | 'laundry' | 'wet' | 'trash' | 'junk' | 'hubcap'
type Prop = At & { id: string; /** The quest that put it there. */ of?: string; o: T.Group; say: string; hint: string | (() => string); act: () => void; /** How high its middle is. */ mid: number; /** It only stands there, and there is nothing to do with it. */ idle?: boolean }

/** Our own: a retired saleswoman of kitchen appliances, dressed for the weather of some other place. */
const paint = (c: string) => new T.Color(c)
/** A fern in a pot, on a stool. dry: it hangs down on all sides, and has gone brown at the tips. */
const fern = (dry: boolean, stool = true) => (d: Solid) => {
  // without the stool it stands on whatever is there
  const s = stool ? d : { add: (g: T.BufferGeometry, ...how: unknown[]) => (d.add as (...a: unknown[]) => void)(g.translate(0, -1.4, 0), ...how) }
  if (stool) for (const [x, z] of [[-0.34, -0.34], [0.34, -0.34], [0.34, 0.34], [-0.34, 0.34]]) s.add(new T.CylinderGeometry(0.05, 0.06, 1.3, 8).translate(x, 0.65, z), paint('#a8703f'), 40)
  if (stool) s.add(new T.CylinderGeometry(0.62, 0.62, 0.12, 20).translate(0, 1.34, 0), paint('#c98f52'), 40)
  s.add(new T.CylinderGeometry(0.44, 0.32, 0.62, 16).translate(0, 1.71, 0), paint('#d9694a'), 40)
  s.add(new T.CylinderGeometry(0.49, 0.49, 0.14, 16).translate(0, 2.02, 0), paint('#e37d5c'), 40)
  s.add(new T.CylinderGeometry(0.42, 0.42, 0.03, 16).translate(0, 2.09, 0), paint(dry ? '#8a6a4a' : '#4a3426'), 40)
  const roll = dice(19)
  for (let i = 0; i < (dry ? 11 : 17); i++) {
    const [a, long, steep] = [i * 2.4 + roll() * 0.3, 1.05 + roll() * 0.45, dry ? 0.85 + roll() * 0.4 : 1 + roll() * 0.42]
    let [out, y, up] = [0.1, 2.08, steep]
    // a leaf is a bow of short pieces, each of which bends over a little more than the one before
    for (let k = 0; k < 5; k++) {
      const l = long / 5
      const [o, h] = [out + Math.cos(up) * l, y + Math.sin(up) * l]
      const wide = [0.05, 0.1, 0.1, 0.07, 0.03][k]
      s.add(new T.BoxGeometry(l * 1.12, 0.022, wide * 2).rotateZ(up).translate((out + o) / 2, (y + h) / 2, 0).rotateY(a), paint(dry ? ['#8f9a4a', '#97954a', '#a08a48', '#a97b42', '#a86c3a'][k] : i % 2 ? '#5fae52' : '#4b9a48'), 30)
      ;[out, y] = [o, h]
      up -= dry ? 0.66 : 0.4
    }
  }
}
/** How the second trash can stands, before it is picked up and while it can be. */
const SPARE = 1.3
const DRAW: Record<string, (s: Solid) => void> = {
  /** What stands there anyway. */
  nothing() {},
  can: (s) => ashcan(s),
  /** A bit of fence at the front of the yard, and on its post a hat out of kitchen foil. */
  hat(s) { DRAW.fence(s); DRAW.foil(s) },
  fence(s) {
    const wood = paint('#a9713f')
    for (const x of [-3, 0, 3]) s.add(new T.BoxGeometry(0.34, 3.5, 0.34).translate(x, 1.75, 0), wood, 30)
    for (const y of [1.1, 2.6]) s.add(new T.BoxGeometry(6.2, 0.3, 0.16).translate(0, y, 0), wood, 30)
    for (let i = 0; i < 6; i++) s.add(new T.BoxGeometry(0.42, 2.9, 0.12).translate(-2.5 + i, 1.65, 0.14), wood, 30)
  },
  foil(s) {
    const foil = ['#aebcc9', '#8fa0b0', '#dbe5ee'].map(paint)
    // hers, as she wears it: pressed on by hand, no two dents alike, and twisted to a point that leans over
    const sides = 11
    const rough = (i: number, n: number) => { const v = Math.sin((i % sides) * 127.1 + n * 311.7) * 43758.5; return v - Math.floor(v) - 0.5 }
    const rows = ([[0, 1.02, 0, 0], [0.34, 0.86, 0, 0], [0.8, 0.8, 0.03, 0], [1.2, 0.62, 0.06, 0], [1.5, 0.34, 0.12, 0.05], [1.75, 0.13, 0.1, 0.16], [2, 0.05, 0, 0.26]] as const).map(([y, r, x, z], n) => Array.from({ length: sides }, (_, i): [number, number, number] => {
      const [angle, far] = [(i / sides) * Math.PI * 2 + n * 0.12, r * (1 + rough(i, n) * (n ? 0.2 : 0.3))]
      return [x + Math.sin(angle) * far, 3.32 + y + rough(i, n + 20) * (n && n < 5 ? 0.1 : 0.04), z + Math.cos(angle) * far]
    }))
    const shine: number[][] = [[], [], []]
    for (let n = 0; n + 1 < rows.length; n++) for (let i = 0; i < sides; i++) {
      const [p, q, r, t] = [rows[n][i], rows[n][(i + 1) % sides], rows[n + 1][(i + 1) % sides], rows[n + 1][i]]
      for (const [m, ring] of [[p, q, r], [p, r, t]].entries()) shine[Math.floor((rough(i, n * 2 + m + 100) + 0.5) * 3)].push(...ring.flat())
    }
    for (const [k, at] of shine.entries()) { const g = new T.BufferGeometry().setAttribute('position', new T.Float32BufferAttribute(at, 3)); g.computeVertexNormals(); s.add(g, foil[k], 60) }
  },
  /** Where something heavy has stood, and left. */
  tires(s) {
    for (const x of [-2.9, 2.9]) for (let i = 0; i < 12; i++) s.add(new T.BoxGeometry(1.05, 0.03, 0.95).translate(x + Math.sin(i * 0.4) * 0.12, 0.13, -5 + i * 0.95), paint(i % 2 ? '#2b2a30' : '#3a3940'), 100)
  },
  /** The one in the kitchen, before and after somebody has thought of it. */
  fern0: fern(true), fern1: fern(false), pot0: fern(true, false), pot1: fern(false, false),
}
/** What each of these is in one's bag, once it is picked up. */
const BAGGED = (id: string): Bagged | undefined => (/^dish/.test(id) ? 'dish' : /^junk/.test(id) ? 'junk' : /^hubcap/.test(id) ? 'hubcap' : id === 'laundry' || id === 'wet' || id === 'trash' ? id : undefined)
const DISHES = ['Dinner, and the one before that', 'Two glasses and a mug. You had one guest: you', 'Breakfast. Not today’s']
/** How many feet the land climbs over a foot where leaves still lie in a heap. */
const STEEP = 0.3
/** Seconds until it is in there. */
const SWOOP = 0.42
/** Where her door leads, for whoever stands in front of it. */
/** Where her own door leads: to what one needs, or wherever one has turned it since. */
let turned_: { to: typeof FIRST | typeof WRECK; from: string } | null = null
const both = (s: Story) => plugged(s)
/** Where her door was when somebody went through it. It is still there for whoever comes back out of it. */
let left_: { at: Where; y: number } | null = null
const hers = (s: Story) => { const to = doorTo(s); if (turned_ && (!both(s) || turned_.from !== to?.site)) turned_ = null; return turned_?.to ?? to }
/** What turning it says, and to where: one door for the stones in the yard and for those on the moon. */
const turnDoor = (s: Story) => { const to = hers(s)?.site === WRECK.site ? FIRST : WRECK; turned_ = { to, from: doorTo(s)?.site ?? '' } }
/** Hers is blue, like everybody's. Green is what whoever plays makes, and nobody has ever seen it before that. */
const HER_BLUE = '#3f9dff'
/** What one does at it: the other half of the stone goes into a hoop around it, and later she wants a spoonful of what grew in the jar. */
const AT_DOOR: Record<string, string> = { 'door:stone': 'It falls shut again. E: the other half of the stone, between the claws', 'door:spoon': 'E: give Tilda the spoon' }
const atDoor = (s: Story) => Object.keys(AT_DOOR).find((o) => wants(s, o))
const BEHIND = (site: string) => (site === FIRST.site ? 'somebody else’s backyard' : 'the moon')
const NAMES: Record<string, string> = { ...ONLINE, ...ODD }
/** The screw inside: what one hears before each turn, and how far off it still is, in hertz. The last turn gets there: it is the note that every blue door hums. */
const NOTE = 196
const TUNING = [['It hums a hair flat', 'E to turn the screw to the left', 185], ['Too far. Now it is sharp', 'E to turn it back a little', 207], ['Nearly. You can hear it beat', 'E for a hair more', 192]] as const

export function startChores(scene: T.Scene, hood: Neighborhood, items: Item[], sound: ReturnType<typeof startSound>, effects: ReturnType<typeof startEffects>, isOpen: Open, paper: string, leave: (to: { space: string; site: string }, name: string) => void, rise: (at: At, yaw: number) => boolean, still: (kind: string) => void) {
  /** Whether Tilda only stands there, and nothing is wanted of her. */
  let about = false
  const root = new T.Group()
  scene.add(root)
  // they lie on the land as their border does: with only one of the two following it, a heap on a slope is a black arc in the air
  const [faces, lines] = [new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide }), pen(0.9)]
  const onGround = stands(faces.clone(), { lies: true })
  const border = rimInk()
  const wares = new Map<string, T.Group>()
  function drawn(name: string): T.Group {
    const ware = WARE[name]
    if (!ware) return hood.thing(`chore ${name}`, DRAW[name])
    if (!wares.has(name)) { const o = metal(ware, faces, lines); o.traverse((m) => { if (m instanceof T.Mesh) m.castShadow = m.receiveShadow = true }); wares.set(name, rimmed(o, border)) }
    return wares.get(name)!.clone()
  }
  let props: Prop[] = []
  let shown = ''
  let look = 0
  let aim: Prop | null = null
  const picked = new Set<string>()
  /** On their way into one's bag. */
  let swooping: { o: T.Group; from: T.Vector3; time: number }[] = []
  let act_: { time: number; door: Door | null; hoop?: T.Group; stone?: T.Object3D; tilda: Person | null; at: At; near: At; went: 'wait' | 'out' | 'talk' | 'stay' | 'gone'; /** Whether one has stood back from it, so that walking in is meant. */ clear: boolean; /** Whether she has said hello, which she does while it plays by itself. */ greeted: boolean } | null = null
  let eyes: Eyes = { x: 0, y: 0, z: 0, yaw: 0, pitch: 0, afoot: false }
  let begin = 0
  /** Where the next thing to do is, for what stands in the house anyway. */
  let guides: Aim[] = []
  /** What is back on the internet, what each of them says, and until when: none of it holds for long, so that one thing alone will do. And the screens on all of it. */
  const online = new Map<string, { n: number; until: number }>()
  let begun_ = false // whether what was done before one came back is in there
  const HOLDS = 60 // seconds
  let signs: T.Group[] = []
  let off = -99 // when the router was turned off
  /** How long one has been out of the house, in looks around: being told to look outside, that is all there is to do. The rest happens by itself. */
  let out = 0
  let cough: ReturnType<typeof startCough> | null = null
  /** Over open ground a few steps ahead of where one looks, or as close to that as there is any. */
  function overLawn(): Point {
    const mine = lawn()
    const at = (turn: number, far: number): Point => [eyes.x - Math.sin(eyes.yaw + turn) * far, eyes.z - Math.cos(eyes.yaw + turn) * far]
    const ways = [0, 0.4, -0.4, 0.8, -0.8, 1.3, -1.3, 2, -2, 2.7, -2.7, Math.PI]
    const free = (p: Point) => !hood.within(...p) && clear(p[0], 0, p[1], 2) && clear(p[0], 5, p[1], 2)
    for (const own of [true, false]) for (const turn of ways) for (const far of [16, 12, 21]) { const p = at(turn, far); if (free(p) && (!own || !mine || mine(p))) return p }
    return at(0, 12)
  }

  /** Everything that stands in one's house, in the scene. */
  const stuff = (): Thing[] => stuffOf(hood, items)
  /** Where one comes out of the house. */
  /** The trash can that the plan of the home brings, if it does. */
  const can = (): At | null => {
    const b = nest() ? undefined : HOME.HOUSE.yard.find(([, , , , kind]) => kind === 'trashcan')
    if (!b) return null
    const h = hood.home()
    const [x, z] = turned(h.x, h.z, h.turn, [(b[0][0][0] + b[0][2][0]) / 2, (b[0][0][1] + b[0][2][1]) / 2])
    return { x, y: 0, z }
  }
  const front = (): Point => { const own = nest(); if (own) return hood.scene(own.at); const h = hood.home(); return turned(h.x, h.z, h.turn, [HOME.HOUSE.start[0], HOME.HOUSE.start[1]]) }
  /** A free piece of floor close to something: see placing.ts. away: how far from whoever looks. */
  const beside = (t: Thing, wide: number, from?: number, away?: number, taken?: At[]) => placeBeside(t, wide, from, away, taken, eyes)
  const perch = (t: Thing, all: Thing[], n = 0) => placePerch(t, all, n)
  /** Where the leaf blower is kept: in the shed, or else where one works on things. */
  function shed(all: Thing[]): Lying | null {
    const at = blowerAt(all)
    if (at) return at
    const by = beside({ kind: '', x: front()[0], y: 0, z: front()[1], w: 2, d: 2, h: 0, turn: 0 }, 1)
    return by && { ...by, y: by.y + CRATE, turn: 0, crate: true }
  }

  /** The streets and paths of the map and of the homes around the front of the house. */
  const paths = () => { const [x, z] = front(); return hood.charts().flatMap((c) => c.ways.filter((w) => !w.over && nearTo(w.line, [x - c.at[0], z - c.at[1]], 90 + w.width)).map((w) => ({ line: w.line.map(([u, v]): Point => [u + c.at[0], v + c.at[1]]), far: w.width / 2 + 2 }))).concat(walksNear(hood, [x, z], 150).map((w) => ({ line: w.line, far: w.half + 2 }))) }
  /** Whether a heap there would lie on something else than grass: a path, a bed, a driveway, of the plan or of the map. */
  function paved([x, z]: Point, ways: ReturnType<typeof paths>) {
    if (ways.some((w) => nearTo(w.line, [x, z], w.far))) return true
    if (nest()) return false
    const h = hood.home()
    return offGrass(HOME.plan, turned(0, 0, -h.turn, [x - h.x, z - h.z]), 2)
  }

  /** Whether something that fell off a tree there would lie on one's own grass. Null as long as nobody knows where the lot ends. */
  function lawn(): ((p: Point) => boolean) | null {
    const site = HOME.plan.site
    if (!nest() && site.lot) {
      const h = hood.home()
      const hard = [...site.solids.filter(([kind, , , high]) => !/tree|shrub/.test(kind) && (high ?? 0) < 4).map(([, q]) => q), ...(site.apron ? [site.apron] : [])].filter((q) => q.length > 2)
      return ([x, z]) => { const p = turned(0, 0, -h.turn, [x - h.x, z - h.z]); return inside(site.lot!, ...p) && !hard.some((q) => inside(q as Point[], ...p)) }
    }
    const lot = hood.plot(...front())?.outline
    return lot ? (p) => inside(lot, ...p) : null
  }
  /** Whether a heap would stay where it was raked: it follows the land, and on a steep bank it is nothing but a smear. */
  const gentle = ([x, z]: Point) => [[0, 0], [2, 0], [-2, 0], [0, 2], [0, -2]].every(([u, v]) => Math.hypot(lift(x + u + 1, z + v) - lift(x + u - 1, z + v), lift(x + u, z + v + 1) - lift(x + u, z + v - 1)) < 2 * STEEP)
  /** Where five heaps of leaves lie around the front of the house. */
  function heaps(): Point[] {
    const [mine, ways] = [lawn(), paths()]
    const { at, turn } = frontOf(hood)
    const both = cans()
    const small = [both?.first, both?.other, mailboxOf(hood)].flatMap((o) => (o ? [{ x: o.x, z: o.z, w: 1, d: 1, turn: 0 }] : []))
    const out = (p: Point) => !hood.within(...p)
    const own = (p: Point) => out(p) && (!mine || mine(p))
    return heapsAround(at, turn, [...stuff().filter((t) => t.y < 2), ...small], [(p) => own(p) && gentle(p) && !paved(p, ways), (p) => own(p) && gentle(p), own, (p) => out(p) && gentle(p), out])
  }
  /** The leaves all over the yard that the association writes about. They lie there from the first morning until the leaf blower has had its day. The five heaps among them come out of a door: see cough.ts. */
  let litter: { o: T.Group; heaps: T.Group[] } | null = null
  let patient = 0
  /** How often the rake has gone through a heap that is still there. */
  const strokes = new Map<string, number>()
  function strew() {
    const s = story()
    if (past(s, 'blower')) { litter?.o.removeFromParent(); litter = null; return }
    if (litter) { const on = open(s).some((q) => q.id === 'leaves' && !stepOf(s, q).i); for (const h of litter.heaps) h.visible = on; return }
    const [x, z] = front()
    const mine = lawn()
    // the edges of a lot come with the map, a moment after the house, and once all of it is there nobody waits for them. Whoever has none makes do with a circle
    if (!mine && hood.arrival(x, z).share < 1 && patient++ < 30) return
    const roll = dice(23)
    const at: [number, number, number, number][] = []
    for (let n = 0; n < 9000 && at.length < 460; n++) {
      const [a, l] = [roll() * Math.PI * 2, 5 + Math.sqrt(roll()) * (mine ? 130 : 45)]
      const p: Point = [x + Math.cos(a) * l, z + Math.sin(a) * l]
      if ((mine && !mine(p)) || hood.within(...p) || !clear(p[0], 0, p[1], 0.3)) continue
      at.push([p[0] - x, p[1] - z, roll(), roll()])
    }
    const name = `litter ${at.length} ${Math.round((at[0]?.[0] ?? 0) * 100)}`
    const o = hood.thing(name, (d) => {
      for (const [u, v, c, t] of at) for (const k of [0, 1, 2]) {
        const g = t * 6.3 + k * 2.1
        d.add(new T.CircleGeometry(0.13 + c * 0.07, 5).scale(1, 1.4, 1).rotateX(-1.35 + k * 0.12).rotateY(g).translate(u + Math.cos(g) * (0.3 + t), 0.13 + k * 0.03, v + Math.sin(g) * (0.3 + t)), paint(['#e8b23a', '#d5402f', '#c97a2b', '#9a5a2a'][Math.floor(c * 40 + k) % 4]), 30)
      }
    })
    // from a few steps away there would be nothing left of them but their outlines
    o.traverse((l) => { if (l instanceof T.LineSegments) l.visible = false; else if (l instanceof T.Mesh) Object.assign(l, { castShadow: false, material: onGround }) })
    o.position.set(x, 0, z)
    const piles = heaps().map((p, n) => { const h = drawn('leaves'); h.position.set(p[0] - x, 0, p[1] - z); h.rotation.y = n * 1.7; o.add(h); return h })
    root.add(o)
    litter = { o, heaps: piles }
    strew()
  }

  /** The two trash cans of the house, next to each other: the one that gets filled, which the plan may have already, and another one that stays until the ship needs it. */
  let pair: { from: string; first: At; other: At | null; spare: T.Group | null; o: T.Group } | null = null
  function cans() {
    const [x, z] = front()
    const from = `${Math.round(x)} ${Math.round(z)}`
    if (pair?.from === from) return pair
    if (!stuff().length) return null
    pair?.o.removeFromParent()
    pair = null
    hard('')
    // to the side, where nobody walks out of the door into them
    const turn = frontOf(hood).turn + 90
    const own = can()
    const first = own ?? beside({ kind: '', x, y: 0, z, w: 6, d: 6, h: 0, turn }, 1.5, 3)
    if (!first) return null
    const wide = 3.8 * AT_HOME
    const other = beside({ kind: '', ...first, w: wide, d: wide, h: 0, turn }, wide / 2 - 0.1, wide / 2 + 0.3)
    const o = new T.Group()
    const stand = (at: At, by: number) => { const c = drawn('can'); c.position.set(at.x, at.y, at.z); c.rotation.y = by; o.add(c); return c }
    if (!own) stand(first, 0.4)
    root.add(o)
    return (pair = { from, first, other, spare: other && stand(other, SPARE), o })
  }
  /** Which of the two can be walked into: a can of the plan is solid already, and the spare one only for as long as it stands there. */
  let firm = ''
  function hard(which: string) {
    if (which === firm) return
    firm = which
    if (which && pair) addGround('cans', [...(which.includes('first') ? [pair.first] : []), ...(which.includes('other') && pair.other ? [pair.other] : [])].map(canSolid), { x: 0, z: 0, turn: 0 })
    else dropLot('cans')
  }
  /** Where a bit of fence stands, for her hat: in front of the house, and the same the morning after. */
  function fenceAt(): At & { turn: number } {
    const [x, z] = front()
    const { at: [fx, fz], turn } = frontOf(hood)
    const a = (turn * Math.PI) / 180
    // on the grass next to the walk, along the street: across the walk nobody would get to the door
    const ways = paths()
    for (const out of [11, 14, 8, 18, 22]) for (const side of [6.5, -6.5, 9, -9, 12, -12, 16, -16]) {
      const spot = (by: number): Point => [fx - Math.sin(a) * out + Math.cos(a) * (side + by), fz + Math.cos(a) * out + Math.sin(a) * (side + by)]
      if ([-3.4, 0, 3.4].every((by) => { const p = spot(by); return !paved(p, ways) && !hood.within(...p) && clear(p[0], 0, p[1], 1.2) })) { const [u, v] = spot(0); return { x: u, y: 0, z: v, turn: -a } }
    }
    const door: Thing = { kind: '', x, y: 0, z, w: 6, d: 6, h: 0, turn: 0 }
    const at = beside(door, 3.4, 5) ?? beside(door, 1.6, 3) ?? { x: x + 7, y: 0, z }
    return { ...at, turn: Math.atan2(at.x - x, at.z - z) }
  }
  // ---------- the night they come ----------
  /** One has lain down. falls: the eyes are shut, and it is being made night. wakes: it is, and waits for its turn. on: it plays. ends: the eyes are shut again. late: whether it is night out there. */
  let night: { is: 'falls' | 'wakes' | 'on' | 'ends'; time: number; late: boolean; lids: { open: () => void } | null; scene: Taken | null } | null = null
  const shut_ = () => shutEyes(matchMedia('(prefers-reduced-motion: reduce)').matches)
  /** All the glass of one's own house, in the scene. */
  function panes(): Pane[] {
    const own = nest()
    const there = own ? hood.dwelt(own.at) : { house: HOME, spot: hood.home() }
    if (!there) return []
    const { spot, house } = there
    return house.BLOCKS.filter((b) => b.kind === 'glass' && !b.pane && !b.movable && b.outline.length === 4).map((b) => {
      const [a, c, d] = b.outline.map((o) => turned(spot.x, spot.z, spot.turn, o))
      const [one_, two] = [[c[0] - a[0], c[1] - a[1]], [d[0] - c[0], d[1] - c[1]]]
      const [l, m] = [Math.hypot(...(one_ as Point)), Math.hypot(...(two as Point))]
      const [thin, far] = l > m ? [two, m] : [one_, l]
      return { at: [(a[0] + d[0]) / 2, (a[1] + d[1]) / 2], low: b.low, high: b.high, wide: Math.max(l, m), out: [thin[0] / (far || 1), thin[1] / (far || 1)] }
    })
  }
  function nightFalls() {
    const fence = fenceAt()
    const first = curb([fence.x, fence.z])
    const { at: [fx, fz], turn: way } = frontOf(hood)
    const a = (way * Math.PI) / 180
    // without a street in front of the house they stand where one would be
    const main: Kerb = first ?? { at: { x: fx - Math.sin(a) * 34, y: 0, z: fz + Math.cos(a) * 34 }, turn: a + Math.PI / 2 }
    const kerb = (along: number): Kerb => {
      const p: Point = [main.at.x + Math.sin(main.turn) * along, main.at.z + Math.cos(main.turn) * along]
      const found = first && along ? curb(p) : null
      // around a corner it is another street
      return found && Math.hypot(found.at.x - p[0], found.at.z - p[1]) < 9 ? found : { at: { x: p[0], y: 0, z: p[1] }, turn: main.turn }
    }
    // not into what is parked there already
    const room = (along: number) => { const o = kerb(along).at; return [...hood.cars.values()].every(({ car }) => Math.hypot(car.x - o.x, car.z - o.z) > 10.5 + car.d / 2) }
    // nor behind the crown of a tree, as far as that goes
    const hidden = (by: number) => { const o = kerb(by).at; let n = 0; for (let k = 0.3; k < 0.95; k += 0.05) if (!clear(fx + (o.x - fx) * k, 5, fz + (o.z - fz) * k, 5)) n++; return n }
    const by = [0, 9, -9, 18, -18, 30, -30].map((k) => ({ k, bad: ([-12.6, 12.6].every((e) => room(k + e)) ? 0 : 99) + hidden(k) + Math.abs(k) / 30 })).sort((p, q) => p.bad - q.bad)[0].k
    const next = (way: number) => way * ([26, 32, 40, 48, 56, 66].find((k) => room(by + way * (12.6 + k))) ?? 26) + way * 12.6
    const at = kerb(by).at
    const free = (p: [number, number, number], q: [number, number, number]) => { const d = q.map((o, i) => o - p[i]); const l = Math.hypot(...d); for (let k = 0; k < l - 1; k += 0.5) if (!air(p[0] + (d[0] * k) / l, p[1] + (d[1] * k) / l, p[2] + (d[2] * k) / l, isOpen)) return false; return true }
    const tall = 5.4
    const seat = lookout(panes(), [[at.x, 3, at.z], [at.x, 5, at.z], [fence.x, 4, fence.z]], tall, (x, y, z) => { const on = support(x, z, y, 0.4); return Number.isFinite(on) && clear(x, on, z, 0.6) ? on : null }, free) ?? { stand: [fx, 0, fz] as [number, number, number], pane: [fx, tall, fz] as [number, number, number] }
    const scene_ = startTaken({ root, hood, paper, sound, kerb: (along) => kerb(by + along), others: [next(-1), next(1)], fence, seat, bare: drawn('fence'), hat: drawn('foil'), over: () => { if (night) night.is = 'ends', night.time = 0, night.lids = shut_() } })
    const [x, y, z] = seat.stand
    return { scene: scene_, up: rise({ x, y, z }, Math.atan2(x - at.x, z - at.z)) }
  }
  function sleeps(seconds: number) {
    if (!night) return
    const n = night
    n.time += seconds
    n.scene?.tick(seconds)
    if (n.is === 'falls' && n.time > 0.9) {
      const { scene, up } = nightFalls()
      Object.assign(n, { scene, is: up ? 'wakes' : 'ends', late: true, time: 0 })
    } else if (n.is === 'wakes' && n.time > 1) {
      // whoever can't be shown any of it has slept through it
      if (n.scene!.begin()) n.is = 'on', n.lids?.open(), n.lids = null
      else if (n.time > 6) n.is = 'ends', n.time = 0
    } else if (n.is === 'ends' && n.time > 0.9 && n.late) {
      n.scene?.dispose()
      n.scene = null
      n.late = false
      const bed = bedside()
      if (bed) rise(bed.at, bed.turn)
      did('gone:night')
      shown = ''
    } else if (n.is === 'ends' && n.time > 2) n.lids?.open(), night = null
  }
  /** Puts out what is asked for right now. */
  function lay() {
    if (night) return
    const s = story()
    const steps = open(s).map((q) => ({ q, ...stepOf(s, q) }))
    const now = steps.map(({ q, i, now }) => `${q.id} ${i} ${now}`).join() + (host ? ' host' : '') + (waitsFor(s, TILDA).length ? ' tells' : '') + (wishes().sides ? '' : ' plain')
    if (now === shown && props.length === want) return
    for (const p of props) p.o.removeFromParent()
    props = []
    for (const o of signs) { o.removeFromParent(); const m = o.children[0] as T.Mesh<T.BufferGeometry, T.Material>; m.geometry.dispose(); m.material.dispose() }
    signs = []
    const all = stuff()
    if (!all.length) return
    shown = now
    let asks = ''
    const put = (id: string, draw: string, at: At | null, say: string, hint: Prop['hint'], act: () => void, mid = 0.3, turn = 0, idle = false) => {
      if (!at) return
      const o = drawn(draw)
      o.position.set(at.x, at.y, at.z)
      o.rotation.y = turn
      root.add(o)
      props.push({ ...at, id, ...(asks && { of: asks }), o, say, hint, act, mid, idle })
    }
    /** It lies along what it is on, at the same spot from the first morning until it runs, and its nose is over nobody's toes. */
    const blower = (say: string, hint: string, act: () => void, idle = false) => {
      const at = shed(all)
      if (!at) return
      const turn = Math.PI / 2 - (at.turn * Math.PI) / 180
      put('blower', 'blower', at, say, hint, act, 0.7, turn, idle)
      const { o } = props.at(-1)!
      // the middle of it, and not the engine, is where one looks
      o.position.x -= Math.sin(turn) * 0.55
      o.position.z -= Math.cos(turn) * 0.55
      if (!at.crate) return
      const box = drawn('crate')
      box.position.set(0, -CRATE, 0.55)
      box.rotation.y = -Math.PI / 2
      o.add(box)
    }
    const tells = waitsFor(s, TILDA).length > 0
    // it is where it always was, long before anybody has a use for it
    const blowing = steps.find(({ q }) => q.id === 'blower')?.i ?? 0
    const plug = steps.find(({ q }) => q.id === 'plug')?.i
    if (s.begun && plug !== 1 && !(steps.some(({ q }) => q.id === 'blower') && blowing < 2)) blower('The leaf blower', past(s, 'plug') ? 'it hums the right note' : past(s, 'blower') ? `the plug is older than the house. A shop sells them for $${ITEMS.plug.price}, a computer for $${ITEMS.plug.price + ITEMS.plug.post}` : blowing ? 'it hums the right note' : 'has hung there since fall', () => sound.tock(0.4), true)
    if (plug === 1) blower('The leaf blower', 'E to put in the new plug', () => { sound.clang(12); did('plugged') })
    const raking = steps.find(({ q }) => q.id === 'leaves')?.i
    const hangs = rakeAt(all, nest() ? [] : lockersIn(hood, items))
    // it hangs there for good, and only its place is there while somebody has it
    if (s.begun && hangs && (!raking || raking === 2)) { put('rake', raking ? 'nothing' : 'rake', hangs.at, raking ? 'Where the rake goes' : 'The rake', raking ? 'E to hang it back up' : raking === 0 ? 'E to take it' : past(s, 'leaves') ? 'it has earned a rest' : 'for all the leaves that you keep meaning to do', () => { sound.tock(0.6); if (raking === 0) did('rake'), take('rake'); else if (raking === 2) take('hands'), did('rack') }, 2.4, (-hangs.turn * Math.PI) / 180, raking === undefined); const o = props.at(-1)?.o; if (hangs.leans && o) o.rotation.order = 'YXZ', (o.rotation.x = -0.13) }
    // every house has this fern, whether or not whoever drew the house has ever owned one
    const dying = steps.some(({ q }) => q.id === 'plant')
    if (dying || past(s, 'plant')) {
      const door: Thing = { kind: '', x: front()[0], y: 0, z: front()[1], w: 4, d: 4, h: 0, turn: 0 }
      const { at, pot: top_ } = fernAt(all)
      put('fern', `${top_ ? 'pot' : 'fern'}${dying ? 0 : 1}`, at ?? beside(door, 0.8), 'The fern', dying ? 'E to water it' : 'It is fine. Leave it alone, or it will notice', () => { if (!dying) return sound.tock(0.2); sound.pour(); did('plant') }, top_ ? 0.5 : 1.9, 0, !dying)
    }
    for (const { q, i, now } of steps) {
      asks = q.id
      if (q.id === 'dishes' && i === 0) {
        dishes(all, [0, 1, 2].filter((n) => !picked.has(`dish${n}`)).slice(0, 3 - now)).forEach(({ n, at }) => put(`dish${n}`, `dish${n}`, at, DISHES[n], 'E to pick them up', () => { picked.add(`dish${n}`); sound.tock(0.5); did('dish') }, 0.2))
      }
      if (q.id === 'cat' && i === 0) { const t = one(all, 'fridge', 'pantry', 'range', 'sink', 'table'); if (t) put('bowl', 'bowl', beside(t, 0.5, 0.6, 0, props), 'The bowl. Empty, or so the cat says', 'E to fill it', () => { sound.pour(); did('bowl') }, 0.15) }
      if (q.id === 'dryer' && i === 0) { const t = one(all, ...NEXT_TO.wet); if (t) put('wet', 'nothing', before(t), 'The laundry. As clean as it gets', 'E to take it out', () => { still(t.kind); did('wet') }, Math.min(3, t.h * 0.8)) }
      if (q.id === 'wifi' && i === 1) {
        const rack = one(all, 'racks')
        const t = rack ?? one(all, 'shelves', 'whitecase', 'bookcase', ...TOPS)
        // the one that is in the plan, if there is one
        const own = rack ? undefined : all.find((g) => g.kind === 'router')
        const at = rack ? before(rack) : own ? { x: own.x, y: own.y, z: own.z } : t ? (TOPS.includes(t.kind) ? perch(t, all) : before(t)) : null
        const left = () => Math.ceil(off + 6 - begin)
        put('router', rack || own ? 'nothing' : 'router', at, 'The router', () => (!now ? 'E to turn it off' : left() > 0 ? `Everybody says to count to ten: ${Math.min(10, 11 - Math.ceil(left() * 1.6))}` : 'E to turn it on again'), () => {
          if (now && left() > 0) return sound.tock(0.3)
          sound.click()
          if (now) sound.warp('charge')
          else off = begin
          did('router')
        }, rack ? 3.2 : 0.2, t && !rack ? (-t.turn * Math.PI) / 180 : 0)
      }
      if (q.id === 'hum') {
        // one of them is enough. Then all of them say it
        // everything on the internet counts, and people get to pick. Of one desk full of computers, or a pair of speakers, one is enough
        const some = (kinds: Record<string, string>) => all.filter((t) => t.kind in kinds).map((t, n) => ({ k: t.kind, t, id: `${t.kind} ${n}` })).filter(({ t, k }, n, a) => !/computer|laptop|speaker/.test(NAMES[k]) || !a.slice(0, n).some((o) => NAMES[o.k] === NAMES[k] && Math.abs(o.t.y - t.y) < 5 && Math.hypot(o.t.x - t.x, o.t.z - t.z) < 6))
        const smart = some(ONLINE)
        const all_ = smart.length < 3 ? [...smart, ...some(ODD)].slice(0, 3) : smart
        // whoever comes back finds as many of them done as there were
        if (!i && !begun_ && (begun_ = true)) all_.slice(0, now).forEach(({ id }, k) => online.set(id, { n: k + 1, until: begin + HOLDS }))
        const back = (id: string, name: string) => {
          online.set(id, { n: 1, until: begin + HOLDS })
          shown = ''
          sound.chime(true)
          note(`${name} is back online. It says: ${LOOK.at(-1)}`, 'story')
          did('online')
        }
        all_.forEach(({ k, t, id }) => {
          const told = online.get(id)
          const at = before(t)
          const y = t.y + (/^(television|screen|monitor|laptop)$/.test(k) ? t.h * 0.55 : t.h < 1 ? t.h + 0.5 : Math.min(4.6, t.h * 0.78))
          const o = i || told ? board(LOOK.at(-1)!, 0.62, '#15301c', '#8dff6a') : board('NO SIGNAL', 0.36, '#ff6a5a', '#221c24')
          // no wider than what it is on
          const wide = new T.Box3().setFromObject(o).getSize(new T.Vector3()).x
          o.scale.setScalar(Math.min(1, Math.max(1.5, t.w * 0.88) / wide))
          const [x, z] = turned(at.x, at.z, t.turn, [0, 0.06])
          o.position.set(x, y, z)
          o.rotation.y = (-t.turn * Math.PI) / 180
          root.add(o)
          signs.push(o)
          if (i || told) return
          put(`online ${id}`, 'nothing', at, `${NAMES[k]}: no signal`, 'E to reconnect it', () => back(id, NAMES[k]), Math.max(0.3, y - t.y))
        })
        // a house with hardly anything in it gets by with what there is
        for (let n = all_.length; !i && n < 1; n++) if (!online.has(`phone${n}`)) { const [x, z] = front(); put(`online phone${n}`, 'nothing', beside({ kind: '', x, y: 0, z, w: 4, d: 4, h: 0, turn: 0 }, 1, 2 + n * 2), 'Your phone: no signal', 'E to hold it up', () => back(`phone${n}`, 'Your phone'), 3) }
      }
      if (q.id === 'hum' && i === 1) { const [x, z] = front(); put('listen', 'nothing', beside({ kind: '', x, y: 0, z, w: 4, d: 4, h: 0, turn: 0 }, 1, 2), 'Outside', 'E to look around', () => { sound.click(); did('listen') }, 4.5) }
      if (q.id === 'leaves' && i === 1) {
        const spots = heaps()
        // who comes back finds as many as are left, whichever those were
        const left = spots.map((p, n) => ({ p, n })).filter(({ n }) => !picked.has(`leaves${n}`)).slice(0, 5 - now)
        for (const { p, n } of left) {
          const id = `leaves${n}`
          put(id, 'leaves', { x: p[0], y: 0, z: p[1] }, 'Leaves', () => (tools().hand === 'rake' ? 'click to rake them, or hold the button' : 'E to take the rake in your hands'), () => take('rake'), 0.5, n * 1.7)
          props.at(-1)!.o.scale.setScalar(1 - 0.26 * (strokes.get(id) ?? 0))
        }
      }
      if (q.id === 'laundry' && i === 0) { const [bed] = beds(all); if (bed) put('laundry', 'laundry', beside(bed, 0.8, 0.9), 'The pile', 'E to pick it all up', () => { did('laundry') }) }
      if (q.id === 'trash' && i === 0) { const t = one(all, ...NEXT_TO.bag); if (t) put('trash', 'trash', beside(t, 0.7, 0.7, 0, props), 'The bag', 'E to pick it up. Hold your breath', () => { did('trash') }, 0.7) }
      if (q.id === 'trash') { const [x, z] = front(); put('bin', 'nothing', cans()?.first ?? { x, y: 0, z: z + 6 }, 'The bin', i ? 'E to throw it away' : 'the bag goes in here', () => { if (i) sound.thump(6), did('bin') }, 1.8) }
      if (q.id === 'blower' && i < 2) {
        const [hears, does, off] = TUNING[Math.min(now, TUNING.length - 1)]
        blower(i ? `The leaf blower. ${hears}` : 'The leaf blower', i ? does : 'E to pull the cord', () => {
          const it = props.find((p) => p.id === 'blower')
          if (!i) { sound.purr(); sound.sing(off, 1.6, 0.35); if (it) effects.puff(it.x, it.y + 0.6, it.z, 0.5, 0, 1.5, 0); return void did('look') }
          sound.click()
          // one hears where the turn has led: past it, short of it, and there
          sound.sing(TUNING[now + 1]?.[2] ?? NOTE, 2.2, 0.5)
          if (now === 2) sound.sing(NOTE * 1.5, 2.2, 0.25)
          did('fix')
        })
      }
      if (q.id === 'scrap') {
        // whatever house it is, all four of them are somewhere in it
        const [x, z] = front()
        const door: Thing = { kind: '', x, y: 0, z, w: 4, d: 4, h: 0, turn: 0 }
        const washes = one(all, ...NEXT_TO.hose)
        const sleeps = one(all, ...NEXT_TO.board)
        const works = shop(all) ?? one(all, ...TOPS)
        const junk: [string, At | null, string, string, number, number][] = [
          ['can', cans()?.other ?? beside(door, 1.3, 1.8), 'One of your two trash cans. The one that nobody ever fills', 'So that is why. It has no bottom. For an engine that is a plus', 1.5, 9],
          ['hose', washes ? beside(washes, 0.8, 0.8) : null, 'The hose from behind the dryer', 'You will be drying outside for a while', 0.4, 5],
          ['board', sleeps ? beside(sleeps, 1.3, 1.4) : null, 'The ironing board. Nobody has seen it unfolded since the wedding', 'It has the shape of a wing. It always had', 2.8, 7],
          ['odds', works ? perch(works, all, 2) : null, 'A flashlight, and all the tape in the house', 'Whatever does not hold with this was not meant to', 0.3, 4],
        ]
        junk.filter(([id]) => !picked.has(`junk ${id}`)).slice(0, 4 - now).forEach(([id, at, say, then, mid, clang], n) => put(`junk ${id}`, id, at ?? beside(door, 1.3, 3 + n * 3) ?? { x: x + 3 + n * 3, y: 0, z }, say, 'E to take it along', () => { picked.add(`junk ${id}`); sound.clang(clang); note(then, 'story'); did('junk') }, mid, id === 'can' ? SPARE : 0))
      }
      if (q.id === 'ship' && i === 1) {
        // at the edge of the streets around one's home, some way apart, wherever cars have been in a hurry
        const [x, z] = front()
        const all_: (At & { far: number })[] = []
        for (const c of hood.charts()) for (const r of c.ways) if (r.kind === 'street' || r.kind === 'main') for (let k = 1; k < r.line.length; k++) {
          const [[a, b], [p, q_]] = [r.line[k - 1], r.line[k]].map(([u, v]): Point => [u + c.at[0], v + c.at[1]])
          const l = Math.hypot(p - a, q_ - b)
          for (let d = 12; d < l; d += 26) {
            const side = (k + Math.round(d)) % 2 ? 1 : -1
            const [u, v] = [a + ((p - a) * d) / l - ((q_ - b) / l) * side * (r.width / 2 - 1.6), b + ((q_ - b) * d) / l + ((p - a) / l) * side * (r.width / 2 - 1.6)]
            all_.push({ x: u, y: 0, z: v, far: Math.hypot(u - x, v - z) })
          }
        }
        const spots: At[] = []
        for (const least of [70, 40, 0]) for (const o of all_.sort((m, n) => m.far - n.far)) if (spots.length < 3 && o.far > least && clear(o.x, 0, o.z, 0.8) && !spots.some((s_) => Math.hypot(s_.x - o.x, s_.z - o.z) < least + 10)) spots.push(o)
        while (all_.length && spots.length < 3) spots.push(all_[spots.length * 3 % all_.length])
        // nowhere near a street they lie in front of the house
        if (!all_.length) for (const a of [0, 2, 4]) spots.push(beside({ kind: '', x: x + Math.cos(a) * 14, y: 0, z: z + Math.sin(a) * 14, w: 1, d: 1, h: 0, turn: 0 }, 0.8) ?? { x: x + a * 2, y: 0, z })
        spots.map((at, n) => ({ at, n })).filter(({ n }) => !picked.has(`hubcap${n}`)).slice(0, 3 - now).forEach(({ at, n }) => put(`hubcap${n}`, 'hubcap', at, 'A hubcap. Somebody drives around without it', 'E to pick it up', () => { picked.add(`hubcap${n}`); sound.clang(6); did('hubcap') }, 0.2, n * 2))
      }
      if ((q.id === 'yard' || q.id === 'bench') && host && !tells) put('tilda', 'nothing', host.at, 'Tilda', 'E to talk', () => speak(TILDA, (q.id === 'bench' ? [
        ['Anywhere you like, at home. The floor, the lawn, a wall. K takes it out, E puts it down. And if you change your mind, move it.'],
        ['Go on, step in. Both feet. It’s your lab, so you don’t have to knock. I do.'],
        ['The workbench, in the middle. It has been switched on since 1987. I’d leave it that way.'],
      ] : [
        ['Straight ahead. It tickles behind the knees, and then you are there. I have done it four hundred times, and I still say “huh”.', 'I would come along. But somebody has to keep an eye on the street.'],
        ['Rock and fiber. Hold the button down, and aim at what you would like to have.'], ['Fiber is the green part. Mostly green.'], ['Back so soon? Good. That is the right direction.'],
        ['It all goes into the wall of drawers, down in your lab. Let the arm do it. It likes to be needed.'],
      ])[i] ?? ['Go on.']), 4.5)
      // she has seen what they do with a door
      if (q.id === 'ship' && i === 2 && host && !tells) put('tilda', 'nothing', host.at, 'Tilda', () => { const miss = tellLoad(lacking(owned(story()), PARTS.starter.cost)); return miss ? `still missing ${miss}. ${hers(story()) ? `Her door leads to ${BEHIND(hers(story())!.site)}` : 'Both are where you have been'}` : `E to give her ${tellLoad(PARTS.starter.cost)}` }, () => {
        const miss = tellLoad(lacking(owned(story()), PARTS.starter.cost))
        if (miss && asked++ % 2) return speak(TILDA, ['Your router said hello to me again. No, I haven’t told anybody.'])
        if (miss) return speak(TILDA, [`Lovely hubcaps. I still need ${miss}.`, hers(story()) ? `The door is behind me, and it goes to ${BEHIND(hers(story())!.site)}. I will be here. I am always here, that is the trouble with doors.` : 'It is where you have been. I will wait.'])
        sound.warp('charge')
        speak(TILDA, ['Hold the hubcaps. Now let go. No, they are supposed to stay there.', 'A bit of moon, a bit of yard, and a bit of last Thursday. You will not miss it, nothing happened.', 'Done. Do not shake it. Push it in at the back of the ship, and be nice to it.'], () => void (deed({ do: 'make', part: 'starter' }) && sound.clang(11)))
      }, 4.4)
    }
    // what comes next she says to one's face, and to nobody who is somewhere else
    // nobody has to go up to her for that: it is there for whoever does
    about = !!host && !tells && !props.some((p) => p.id === 'tilda')
    if (host && !props.some((p) => p.id === 'tilda')) put('tilda', 'nothing', host.at, 'Tilda', tells ? 'E: she has something to say' : 'E to talk', () => void (hearFrom(TILDA) || speak(TILDA, ['Go on. I will be around. That is what neighbors are for.'])), 4.5)
    // the morning after: what is left of her hangs on a fence, and stays there until the gate in the lab runs
    const missing = steps.find(({ q }) => q.id === 'gone')
    if (missing?.i === 0) {
      asks = 'gone'
      const [bed] = beds(all)
      const lies = () => { night ??= { is: 'falls', time: 0, late: false, lids: shut_(), scene: null } }
      if (bed) put('bed', 'nothing', { x: bed.x, y: bed.y, z: bed.z }, bed.kind === 'bed' ? 'Your bed' : 'Your sofa', 'E to lie down. Only for a moment', lies, Math.min(2.2, bed.h))
      else put('bed', 'nothing', beside({ kind: '', x: front()[0], y: 0, z: front()[1], w: 4, d: 4, h: 0, turn: 0 }, 1, 2), 'Your doorstep', 'E to sit down. Only for a moment', lies, 1)
    } else if (missing || (past(s, 'gone') && !gated(s))) {
      asks = missing ? 'gone' : ''
      const [x, z] = front()
      const door: Thing = { kind: '', x, y: 0, z, w: 6, d: 6, h: 0, turn: 0 }
      const at = fenceAt()
      const i = missing?.i ?? 4
      put('hat', 'hat', at, i === 3 ? 'Tilda’s hat. There is something under it' : 'Tilda’s hat', i === 1 ? 'E to look at it' : i === 3 ? 'E to lift it' : 'it stays where she left it', () => {
        sound.tock(0.3)
        if (i === 1) did('gone:hat')
        else if (i === 3) { sound.click(); did('gone:book') }
      }, 3.6, at.turn)
      const road = i < 4 ? curb([at.x, at.z]) : null
      if (road) put('tires', 'tires', road.at, 'Tire marks', 'something heavy stood here, and left in a hurry', () => sound.tock(0.2), 0.2, road.turn)
      if (i === 2 && !officer) {
        const spot = beside(door, 1.6, 8, 0, [at]) ?? { x: at.x + 4, y: 0, z: at.z + 3 }
        officer = { p: buildPerson(paper, { ...someone(4177), top: 'shirt', topColor: '#2b3348', bottom: 'trousers', bottomColor: '#2b3348', shoes: '#1d1526', cut: 'short', hat: 'none', eyewear: 'shades' }), at: spot, off: 0 }
        officer.p.root.position.set(spot.x, spot.y + lift(spot.x, spot.z), spot.z)
        root.add(officer.p.root)
      }
      if (i === 2 && officer) put('officer', 'nothing', officer.at, 'A man from the government', 'E to ask where Tilda is', () => {
        sound.mumble(true)
        speak('A man from the government', ['Good morning. There is nothing to see here.', 'Tilda? There is no Tilda. We have looked into it.', 'Nobody of that name has ever lived here. Have a nice day.'], () => { did('gone:ask'); if (officer) officer.off = 0.01 })
      }, 4.5)
    }
    want = props.length
    guides = steps.filter(({ q }) => !quiet(q.id)).flatMap(({ q, step }) => {
      const kinds = (step?.on ?? []).flatMap((o) => (o === 'desk' || (o === 'bought:plug' && !story().parcels.some((p) => p.what === 'plug')) ? ['monitor'] : o.startsWith('use:') ? [o.slice(4)] : []))
      // a screen nobody can sit in front of is no use
      const good = (o: Thing) => o.kind !== 'monitor' || all.some((c) => ['chair', 'gamer', 'greenchair', 'redchair', 'stool'].includes(c.kind) && Math.hypot(c.x - o.x, c.z - o.z) < 5 && Math.abs(c.y - o.y) < 4)
      const t = [...new Set(kinds)].map((k) => all.filter((o) => o.kind === k && good(o)).sort((a, b) => Math.hypot(a.x - eyes.x, a.z - eyes.z) - Math.hypot(b.x - eyes.x, b.z - eyes.z))[0]).find(Boolean)
      return t ? [[t.x, t.z, t.y, waits(q.id)] as Aim] : []
    })
  }
  let want = -1
  /** Whoever stands on the sidewalk that morning, and how long ago they turned to go. */
  let officer: { p: Person; at: At; off: number } | null = null
  function guarded(seconds: number) {
    if (!officer) return
    const { p, at } = officer
    const o = p.root.position
    const pace = officer.off ? 5 : 0
    // away from whoever asks, and he doesn't look back
    const face = pace ? Math.atan2(eyes.x - at.x, eyes.z - at.z) : Math.atan2(o.x - eyes.x, o.z - eyes.z)
    p.root.rotation.y += Math.atan2(Math.sin(face - p.root.rotation.y), Math.cos(face - p.root.rotation.y)) * Math.min(1, seconds * 6)
    if (pace) { officer.off += seconds; o.x -= Math.sin(p.root.rotation.y) * pace * seconds; o.z -= Math.cos(p.root.rotation.y) * pace * seconds }
    o.y = at.y + lift(o.x, o.z)
    p.stride(seconds, pace, true)
    if (officer.off > 14) { root.remove(p.root); p.dispose(); officer = null }
  }
  /** The edge of the street closest to a spot, if there is one around, and which way it runs there. */
  function curb([x, z]: Point): { at: At; turn: number } | null {
    let best: { at: At; turn: number } | null = null
    let least = 160
    for (const c of hood.charts()) for (const r of c.ways) if (r.kind === 'street' || r.kind === 'main') for (let k = 1; k < r.line.length; k++) {
      const [[a, b], [p, q]] = [r.line[k - 1], r.line[k]].map(([u, v]): Point => [u + c.at[0], v + c.at[1]])
      const l = Math.hypot(p - a, q - b) || 1
      const t = Math.max(0, Math.min(1, ((x - a) * (p - a) + (z - b) * (q - b)) / (l * l)))
      const [u, v] = [a + (p - a) * t, b + (q - b) * t]
      const far = Math.hypot(x - u, z - v)
      if (far >= least) continue
      least = far
      const near = Math.min(1, Math.max(0, r.width / 2 - 4) / (far || 1))
      best = { at: { x: u + (x - u) * near, y: 0, z: v + (z - v) * near }, turn: Math.atan2(p - a, q - b) }
    }
    return best
  }
  /** Everything one picks up goes into the bag, and one sees it go: nothing floats along in front of one's face. */
  function bag(p: Prop, kind: Bagged) {
    const o = p.id === 'wet' ? drawn('laundry') : p.o
    const from = p.id === 'wet' ? new T.Vector3(p.x, p.y + p.mid, p.z) : p.o.position.clone()
    // what stands there is taken away with everything else, so this one is no longer part of that
    if (o === p.o) p.o = new T.Group()
    o.position.copy(from)
    root.add(o)
    swooping.push({ o, from, time: 0 })
    sound.step(true, false)
    if (kind !== 'junk') note(`${THINGS[kind].name}, in your bag. ${THINGS[kind].say}`, 'story')
  }

  // ---------- Tilda ----------
  /** Where her door opens: in front of the house, on the side of the driveway, at every home the same. In a flat it is where one works. */
  let ground: { key: string; at: Thing } | null = null
  const spotFor = (): Thing | null => {
    if (nest()) return bench(stuff()) ?? null
    const h = hood.home()
    const key = `${HOME.plan.id} ${h.x} ${h.z} ${h.turn}`
    if (ground?.key === key && clear(ground.at.x, 0, ground.at.z, 2)) return ground.at
    const at = ([x, z]: Point) => turned(h.x, h.z, h.turn, [x, z])
    const { lot } = HOME.plan.site
    const o = meetAt(HOME, at, (p) => !hood.within(...p) && (!lot || inside(lot, ...turned(0, 0, -h.turn, [p[0] - h.x, p[1] - h.z]))))
    if (!o) return bench(stuff()) ?? null
    ground = { key, at: { ...o, kind: '', w: 1, d: 1, h: 0, turn: h.turn } }
    return ground.at
  }
  /** Whether nothing is between one's eyes and a spot, but for the last foot and a half. In small steps: walls are thin. */
  function sees(x: number, y: number, z: number): boolean {
    const [dx, dy, dz] = [x - eyes.x, y - eyes.y, z - eyes.z]
    const far = Math.hypot(dx, dy, dz)
    for (let k = 0.5; k < far - 1.5; k += 0.2) if (!air(eyes.x + (dx * k) / far, eyes.y + (dy * k) / far, eyes.z + (dz * k) / far, isOpen)) return false
    return true
  }
  const whole = (o: At) => [1.6, 3, 4.8].every((up) => sees(o.x, o.y + up, o.z))
  /** How long somebody has been close to it without seeing it. */
  let behind = 0
  function enter(quick: boolean) {
    const t = spotFor()
    // not on top of whoever is there
    // best where one sees all of whoever comes out of it, and not only a hat behind a counter
    const spots: At[] = []
    if (t) for (const away of [8, 6, 4.5, 0]) for (let n = 0; n < 6; n++) { const o = placeBeside(t, 1.6, 2, away, spots, eyes); if (!o) break; spots.push(o) }
    const by = spots.find((o) => whole(o)) ?? spots.find((o) => sees(o.x, o.y + 4.6, o.z)) ?? spots[0]
    const still_ = left_ && { x: hood.scene(left_.at)[0], y: left_.y, z: hood.scene(left_.at)[1] }
    left_ = null
    const at = (quick && still_ && Math.hypot(still_.x - eyes.x, still_.z - eyes.z) < 4 ? still_ : by) ?? { x: eyes.x - Math.sin(eyes.yaw) * 8, y: Math.max(0, support(eyes.x, eyes.z, eyes.y - 4)), z: eyes.z - Math.cos(eyes.yaw) * 8 }
    act_ = { time: quick ? 9 : 0, door: null, tilda: null, at, near: { ...at }, went: quick ? 'gone' : 'wait', clear: false, greeted: false }
    if (quick) return openDoor()
    const near = nearOf(at)
    play(firstDoor({ door: at, near, lean: leanTo(at) }, () => {
      // whoever passed over it finds her where she would have been
      const a = act_
      if (!a) return
      openDoor()
      if (!a.tilda) comeOut(a)
      a.time = 9
      a.tilda!.root.position.set(a.near.x, a.near.y, a.near.z)
    }))
  }
  /** Where she comes to a stop: in a small room she stays in her door, and not where one stands. */
  function nearOf(at: At): At {
    const [dx, dz] = [eyes.x - at.x, eyes.z - at.z]
    const l = Math.hypot(dx, dz) || 1
    const to = (k: number): At => ({ x: at.x + (dx / l) * k, y: at.y, z: at.z + (dz / l) * k })
    const free = (o: At) => clear(o.x, o.y, o.z, 0.6)
    for (let k = l - 5; k > 0.6; k -= 0.5) if (free(to(k)) && whole(to(k))) return to(k)
    return free(to(Math.max(0.6, l - 5))) ? to(Math.max(0.6, l - 5)) : to(Math.min(Math.max(0.6, l - 5), 2.4))
  }
  /** How far one can put one's head forward toward something, in feet, without it going into anything. */
  function leanTo(at: At): number {
    const l = Math.hypot(at.x - eyes.x, at.z - eyes.z) || 1
    let k = 0
    while (k < Math.min(2, l - 6) && air(eyes.x + ((at.x - eyes.x) / l) * (k + 1), eyes.y, eyes.z + ((at.z - eyes.z) / l) * (k + 1), isOpen)) k += 0.25
    return k
  }
  function comeOut(a: NonNullable<typeof act_>) {
    a.tilda = buildPerson(paper, HER())
    herGun = arm(a.tilda)
    a.tilda.root.position.set(a.at.x, a.at.y, a.at.z)
    a.tilda.root.rotation.y = Math.atan2(a.at.x - eyes.x, a.at.z - eyes.z)
    root.add(a.tilda.root)
    a.went = 'out'
    a.near = nearOf(a.at)
  }
  function openDoor() {
    if (!act_ || act_.door) return
    act_.door = buildDoor(HER_BLUE)
    // a hoop bent out of a garden hose, once there is a stone for it
    const around = thing((q) => { for (let i = 0; i < 28; i++) { const at = (k: number): [number, number, number] => { const a = (k / 28) * Math.PI * 2; return [Math.sin(a) * 2.85, 4 - Math.cos(a) * 4.2, 0] }; bar(q, at(i), at(i + 1), 0.2, new T.Color(i % 9 === 4 ? '#d9a441' : '#4f9a5b')) } })
    const crown = housing(0.62)
    crown.root.position.y = 8.25
    act_.hoop = new T.Group().add(around, crown.root), act_.stone = crown.stone
    act_.door.root.add(act_.hoop)
    root.add(act_.door.root)
    sound.warp('drop')
  }
  /** How often one has talked to her without having what she needs. */
  let asked = 0
  /** Where something made a noise, until one has had a look. */
  let calls: Aim | null = null
  /** For how long somebody has been looking at her door while she should be next to it. */
  let looked = 0
  function scene_(seconds: number) {
    const s = story()
    const q = open(s).find((o) => ['blower', 'yard', 'bench', 'wreck', 'ship'].includes(o.id))
    const at = q && stepOf(s, q)
    // her door stays until one has a ship: whoever came home too early, or used it all up, has no other way to more rock
    const [met, out] = [q?.id === 'blower' && at?.i === 2, !!hers(s)]
    // the first time she stands next to it from beginning to end
    if ((q?.id === 'yard' || q?.id === 'bench' || (q?.id === 'ship' && at?.i === 2) || waitsFor(s, TILDA).length > 0) !== !!host && (act_ || host || !out || !spotFor())) {
      const own = act_?.door && act_.went === 'gone' && !host ? act_ : null
      if (unwatched()) hosting(!host)
      // whoever stands there and looks at her door sees her come out of it
      else if (own && (looked += seconds) > 1.2) {
        own.near = asideOf(own)
        own.tilda = buildPerson(paper, HER())
        own.tilda.root.position.set(own.at.x, own.at.y, own.at.z)
        root.add(own.tilda.root)
        herGun = arm(own.tilda)
        own.went = 'stay'
        sound.warp('drop')
      }
    } else looked = 0
    if (host) {
      const p = host.p.root
      const face = Math.atan2(p.position.x - eyes.x, p.position.z - eyes.z)
      p.position.y = host.at.y
      p.rotation.y += Math.atan2(Math.sin(face - p.rotation.y), Math.cos(face - p.rotation.y)) * Math.min(1, seconds * 6)
      host.p.stride(seconds, 0, true)
      // hers stays hers, and one sees that she has it
      worn ??= belted(host.p)
    }
    if (!act_) {
      const t = met || out ? spotFor() : null
      calls = met && t ? [t.x, t.z, t.y] : null
      // somebody has to be there to see it, and not on the other side of a wall
      const near = t ? Math.hypot(t.x - eyes.x, t.z - eyes.z) : Infinity
      const seen = () => sees(t!.x, eyes.y, t!.z)
      if (out ? near < 40 : near < 9 || (near < 22 && seen())) {
        // the first time it plays by itself, and waits for whoever is still busy or only just arrives
        if (!out && unseen('first-door') && (covered() || !free() || (!seen() && (behind += seconds) < 15))) return
        enter(!!out)
      }
      return
    }
    const a = act_
    const film = timeOf('first-door')
    seconds = passing('first-door', seconds)
    a.time += seconds
    if (hud().talk?.say === HELLO && film !== null) a.greeted = true
    if (!met && !out && a.went === 'gone') a.door?.open(false)
    if (a.went === 'wait') {
      // it gets quiet first
      if (a.time > (film === null ? 0.9 : OPENS)) openDoor()
      if (a.time > (film === null ? 2.1 : OUT)) {
        comeOut(a)
      }
    }
    const p = a.tilda
    if (p) {
      const o = p.root.position
      const to = a.near
      const [dx, dz] = [to.x - o.x, to.z - o.z]
      const far = Math.hypot(dx, dz)
      const pace = far > 0.15 && a.went !== 'talk' ? Math.min(PACE, far * 4) : 0
      if (pace) o.set(o.x + (dx / far) * pace * seconds, a.at.y, o.z + (dz / far) * pace * seconds)
      const face = pace && a.went === 'stay' ? Math.atan2(-dx, -dz) : Math.atan2(o.x - eyes.x, o.z - eyes.z)
      p.root.rotation.y += Math.atan2(Math.sin(face - p.root.rotation.y), Math.cos(face - p.root.rotation.y)) * Math.min(1, seconds * 8)
      p.stride(seconds, pace, true)
      if (a.went === 'talk') p.talk(true)
      // it is in her hand until it is in yours
      herGun?.tick(a.went === 'stay' ? undefined : `old - ${BLUE.color} 24`, seconds, pace, -0.25)
      if (a.went === 'stay') worn ??= belted(p)
      // whoever walks away in the middle of it hears it again when they are back
      if (a.went === 'talk' && !hud().talk) a.went = 'out'
      if (a.went === 'out' && !pace && film === null && Math.hypot(o.x - eyes.x, o.z - eyes.z) < 16) {
        a.went = 'talk'
        speak(TILDA, [...(a.greeted ? [] : [HELLO]), 'Tilda. I live around here. I’d rather you didn’t know where. I’m your neighbor, that will do.', 'Your leaf blower ran. You could have gone on blowing, most people would. You opened it up, because it hummed a hair flat. I have waited a long time for somebody who hears that.', 'I used to work for the government. Not the part that you vote for: the Office of Short Distances. They have a gate, and I got it to work. Then I saw what they wanted it for. So I went home.', 'And this is a portal gun. It’s the only one there is. I built it at my kitchen table, and it took me eleven years. You have just seen what it does.', 'No, you can’t hold it. First I would like to know who you are. But I’ll lend you something: a cutter, out of my old field kit. They take samples with it. I forgot to give it back, on purpose.', 'Look at me: nobody knows about the gun. Nobody. Keep it that way.'], () => {
          did('met')
          goesOn()
          take('cutter')
          if (act_) act_.near = asideOf(act_), act_.went = 'stay'
        })
      }
      if (a.went === 'stay' && far < 0.4) {
        herGun?.dispose()
        herGun = null
        host = { p, at: a.near }
        a.tilda = null
        a.went = 'gone'
      }
    }
    if (a.door) {
      const d = a.door
      // the hoop stands there as soon as there is something to put into it
      if (a.hoop && a.stone) a.stone.visible = past(story(), 'stones'), a.hoop.visible = a.stone.visible || wants(story(), 'door:stone')
      d.tick(seconds)
      d.root.position.set(a.at.x, a.at.y + lift(a.at.x, a.at.z), a.at.z)
      d.root.rotation.y = Math.atan2(eyes.x - a.at.x, eyes.z - a.at.z)
      if (d.gone()) return a.hoop && scrap(a.hoop), d.dispose(), void (act_ = null)
      const off_ = Math.hypot(eyes.x - a.at.x, eyes.z - a.at.z)
      if (a.went === 'gone' && off_ > 3.2) a.clear = true
      if (out && a.went === 'gone' && a.clear && eyes.afoot && off_ < 2 && Math.abs(eyes.y - a.at.y) < 9) through()
    }
  }
  let herGun: Arm | null = null
  /** The same on her belt, while she waits. */
  let worn: Belted | null = null
  /** She waits next to her door while she wants something. */
  let host: { p: Person; at: At } | null = null
  /** Where she stands when there is no door to stand next to: by the workbench, always in the same place, or else in front of the house. */
  function steady(): At | null {
    const all = stuff()
    if (!all.length) return null
    const t = spotFor()
    const [x, z] = front()
    return (t && placeBeside(t, 1, 2.2)) ?? placeBeside({ kind: '', x, y: 0, z, w: 4, d: 4, h: 0, turn: 0 }, 1, 3)
  }
  /** Whether nobody would see her come or go. */
  function unwatched(): boolean {
    const at = host?.at ?? (act_ ? act_.at : steady())
    if (!at) return false
    const [dx, dz] = [at.x - eyes.x, at.z - eyes.z]
    const far = Math.hypot(dx, dz)
    return far > 45 || (far > 4 && -(dx * Math.sin(eyes.yaw) + dz * Math.cos(eyes.yaw)) / far < 0.3) || !sees(at.x, at.y + 4.6, at.z)
  }
  /** Whoever stands in front of her when something is over hears right away what is next. */
  const goesOn = () => void setTimeout(() => { const at = host?.at ?? act_?.near; if (at && Math.hypot(at.x - eyes.x, at.z - eyes.z) < 18) hearFrom(TILDA) }, 900)
  function hosting(on: boolean) {
    const a = act_
    const spot = !on ? null : !a ? steady() : a.door && a.went === 'gone' ? asideOf(a) : null
    if (!spot) {
      if (host) worn?.dispose(), herGun?.dispose(), (worn = herGun = null), root.remove(host.p.root), host.p.dispose(), (host = null)
      return
    }
    host = { p: buildPerson(paper, HER()), at: spot }
    host.p.root.position.set(spot.x, spot.y, spot.z)
    root.add(host.p.root)
  }
  /** Next to her door, as seen by whoever comes in. */
  function asideOf(a: { at: At; near: At }): At {
    const off = Math.atan2(eyes.x - a.at.x, eyes.z - a.at.z)
    const aside = (o: At) => Math.abs(Math.cos(Math.atan2(o.x - a.at.x, o.z - a.at.z) - off) - 0.3)
    return [3.8, 4.6, 3.3, 6].flatMap((r) => Array.from({ length: 12 }, (_, i): At => ({ x: a.at.x + Math.sin(i * 0.524) * r, y: a.at.y, z: a.at.z + Math.cos(i * 0.524) * r })).sort((m, n) => aside(m) - aside(n))).find((o) => {
      if (!clear(o.x, o.y, o.z, 0.7)) return false
      for (let k = 0.2; k < 1; k += 0.2) if (!air(a.at.x + (o.x - a.at.x) * k, o.y + 4, a.at.z + (o.z - a.at.z) * k)) return false
      return true
    }) ?? a.near
  }
  /** Whether what is behind her door is what one has to go for. */
  const wanted = () => { const s = story(); if (atDoor(s)) return true; const q = open(s).find((o) => ['blower', 'yard', 'wreck', 'ship'].includes(o.id)); return !hers(s) && q?.id !== 'blower' ? false : !q ? flies(s) && !!doorNeeds(s) : (q.id === 'blower' || (q.id === 'ship' ? stepOf(s, q).i === 2 : stepOf(s, q).i < 3)) }
  let going = false
  /** Whether one stands in front of it: not through a floor, and not with one's back to it. */
  function facing() {
    const a = act_
    if (!a?.door || a.went !== 'gone' || Math.abs(eyes.y - a.at.y) >= 9) return false
    const [dx, dz] = [a.at.x - eyes.x, a.at.z - eyes.z]
    const off = Math.hypot(dx, dz)
    if (off < 2) return true
    if (off >= 12 || (-dx * Math.sin(eyes.yaw) - dz * Math.cos(eyes.yaw)) / off <= 0.6) return false
    // nor through a wall: a door in it has an E of its own
    for (let k = 1; k < off - 2; k += 0.4) if (!air(eyes.x + (dx * k) / off, eyes.y, eyes.z + (dz * k) / off, isOpen)) return false
    return true
  }
  /** Where one gets up in the morning, and which way one looks: next to the largest bed there is, or a sofa. Whoever
   *  lives with somebody has the next largest, or the floor beside one, and nobody wakes up inside somebody else. */
  function bedside() {
    const all = stuff()
    const at = wakeAt(all, myself()?.household?.place ?? 0)
    if (!at) return null
    // the way there is most to see, and not at the next wall
    const free = (a: number) => { let k = 0; while (k < 24 && air(at.x - Math.sin(a) * k, at.y + 5, at.z - Math.cos(a) * k)) k += 0.5; return k }
    const seen = Array.from({ length: 24 }, (_, i) => free((i * Math.PI) / 12))
    const wide = seen.map((n, i) => n + seen[(i + 1) % 24] + seen[(i + 23) % 24])
    return { at, turn: (wide.indexOf(Math.max(...wide)) * Math.PI) / 12 }
  }
  function through() {
    if (going) return
    going = true
    if (act_) left_ = { at: hood.where(act_.at.x, act_.at.z), y: act_.at.y }
    const to = hers(story()) ?? FIRST
    leave(to, to.site === FIRST.site ? 'Somebody else’s backyard' : 'The moon')
  }

  // for whoever builds this: where her door is
  if (process.env.NODE_ENV !== 'production') Object.assign(window, { hers_: () => (act_ ? { ...act_.at, went: act_.went } : spotFor()) })
  return {
    key(code: string): boolean {
      if (code !== 'KeyE') return false
      if (!aim) { if (!facing()) return false; const what = atDoor(story()); if (what) { if (what === 'door:stone') { sound.clang(6); sound.sing(98, 5, 0.6); sound.sing(147, 4, 0.35) } else sound.pour(); did(what); return true } if (!both(story())) return false; turnDoor(story()); act_!.clear = false; sound.warp('drop'); return true }
      const kind = BAGGED(aim.id)
      if (kind) bag(aim, kind)
      aim.act()
      look = 0
      return true
    },
    hint(): { say: string; hint: string } | null {
      if (aim) return { say: aim.say, hint: typeof aim.hint === 'string' ? aim.hint : aim.hint() }
      const to = hers(story())?.site ?? ''
      return facing() ? { say: 'Tilda’s door', hint: AT_DOOR[atDoor(story()) ?? ''] ?? `Walk in. It leads to ${BEHIND(to)}${both(story()) ? `. E to turn it to ${BEHIND(to === WRECK.site ? FIRST.site : WRECK.site)}` : ''}` } : null
    },
    /** What lies about, for looking after it all while this is being built. */
    props: () => props.map(({ id, x, y, z }) => ({ id, x, y, z })),
    /** Where Tilda waits with something to say, which comes before everything else there is to do. */
    meets: (): Aim[] => { if (!waitsFor(story(), TILDA).length) return []; const at = host?.at ?? steady(); return at ? [[at.x, at.z, at.y]] : [[...front()]] },
    /** Where the next thing to do is, for whoever can't find it. */
    can,
    where: (): Aim[] => [...guides, ...props.filter((p) => !(p.of && quiet(p.of)) && !(about && p.id === 'tilda') && p.id !== 'tires' && (p.id !== 'hat' || open(story()).some((q) => q.id === 'gone' && stepOf(story(), q).i !== 2)) && (p.id !== 'bin' || !props.some((o) => o.id === 'trash')) && (p.id !== 'fern' || open(story()).some((q) => q.id === 'plant')) && (p.id !== 'blower' || open(story()).some((q) => { const { i } = stepOf(story(), q); return (q.id === 'blower' && i < 2) || (q.id === 'plug' && i === 1) })) && (p.id !== 'rake' || open(story()).some((q) => q.id === 'leaves'))).map((p): Aim => [p.x, p.z, p.y, !!p.of && waits(p.of)]), ...(!act_ && calls ? [calls] : []), ...(act_?.door && wanted() ? [[act_.at.x, act_.at.z, act_.at.y] as Aim] : [])],
    bedside,
    /** Whether one looks at something for the rake. */
    heap: () => !!aim?.id.startsWith('leaves'),
    /** The rake has gone over the ground in front of somebody. Three strokes are a heap. */
    pulled(by: { x: number; z: number; yaw: number }) {
      const far = (p: At) => Math.hypot(p.x - by.x, p.z - by.z)
      const heap = props.filter((p) => p.id.startsWith('leaves') && far(p) < 7.5 && (far(p) < 2.5 || -((p.x - by.x) * Math.sin(by.yaw) + (p.z - by.z) * Math.cos(by.yaw)) / far(p) > 0.75)).sort((a, b) => far(a) - far(b))[0]
      sound.step('grass', true)
      if (!heap) return
      const n = (strokes.get(heap.id) ?? 0) + 1
      strokes.set(heap.id, n)
      sound.pour()
      for (let k = 0; k < 4 + n; k++) effects.puff(heap.x + Math.sin(k * 1.3 + n), 0.5, heap.z + Math.cos(k * 1.3 + n), 0.3, 0, 1.4, 0)
      if (n < 3) return void heap.o.scale.setScalar(1 - 0.26 * n)
      picked.add(heap.id)
      did('leaves')
    },
    tick(now: Eyes, seconds: number) {
      eyes = now
      begin += seconds
      if ((look -= seconds) < 0) {
        look = 0.4
        for (const [id, o] of online) if (o.until < begin) { online.delete(id); shown = '' }
        if (story().begun && begin > 1) { lay(); strew(); const both = cans(); if (both?.spare) both.spare.visible = !past(story(), 'scrap') && !open(story()).some((q) => q.id === 'scrap'); hard(both ? `${can() ? '' : 'first'} ${both.spare?.visible ? 'other' : ''}`.trim() : '') }
        out = eyes.afoot && !cough && props.some((p) => p.id === 'listen') && hood.arrival(...front()).share === 1 && !covered() && !hood.within(eyes.x, eyes.z) && Math.hypot(eyes.x - front()[0], eyes.z - front()[1]) < 150 ? out + 1 : 0
        // from the shed, or around a corner, one would only hear it
        if (out > 1) { const [x, z] = overLawn(); if (sees(x, eyes.y + 2, z)) cough = startCough(root, [x, z], heaps(), sound) }
        if (sleeping() && begin > 1) {
          const bed = bedside()
          if (!bed && stuff().length) wakeUp()
          else if (bed && rise(bed.at, bed.turn)) wakeUp()
        }
      }
      if (cough) { cough.tick(seconds, eyes); if (cough.over()) { cough.dispose(); cough = null; did('listen') } }
      if (!night) scene_(seconds)
      sleeps(seconds)
      guarded(seconds)
      aim = null
      const way = [-Math.sin(eyes.yaw) * Math.cos(eyes.pitch), Math.sin(eyes.pitch), -Math.cos(eyes.yaw) * Math.cos(eyes.pitch)]
      let best = 0.86
      if (eyes.afoot) for (const p of props) {
        const on = aimedAt(p, eyes, way)
        if (on < best) continue
        const [dx, dy, dz] = [p.x - eyes.x, p.y + p.mid - eyes.y, p.z - eyes.z]
        const far = Math.hypot(dx, dy, dz)
        let free = true
        for (let k = 0.8; k < far - (p.id === 'bin' ? 2.2 : 1) && free; k += 0.4) free = air(eyes.x + (dx / far) * k, eyes.y + (dy / far) * k, eyes.z + (dz / far) * k, isOpen)
        if (free) [best, aim] = [on, p]
      }
      for (const g of swooping) {
        g.time += seconds
        const k = Math.min(1, g.time / SWOOP)
        const [near, up] = [k * k, Math.sin(k * Math.PI) * 0.5]
        const to = [eyes.x + way[0] * 0.9, eyes.y - 1.9, eyes.z + way[2] * 0.9]
        g.o.position.set(g.from.x + (to[0] - g.from.x) * near, g.from.y + (to[1] - g.from.y) * near + up, g.from.z + (to[2] - g.from.z) * near)
        g.o.scale.setScalar(1 - 0.85 * near)
        g.o.rotation.y += seconds * 5
        if (k === 1) { g.o.removeFromParent(); sound.tock(0.3) }
      }
      swooping = swooping.filter((g) => g.time < SWOOP)
    },
    /** Whether it is night out there for somebody who was asleep a moment ago, whatever the clock says. */
    night: () => !!night?.late,
    shift([x, z]: Point) {
      cough?.shift([x, z])
      night?.scene?.shift([x, z])
      guides = guides.map(([a, b, y, side]): Aim => [a - x, b - z, y, side])
      if (calls) calls = [calls[0] - x, calls[1] - z, calls[2]]
      for (const g of swooping) { g.from.x -= x; g.from.z -= z }
      for (const p of props) { p.x -= x; p.z -= z; p.o.position.x -= x; p.o.position.z -= z }
      for (const o of [...signs, ...(litter ? [litter.o] : [])]) { o.position.x -= x; o.position.z -= z }
      if (officer) { officer.at = { ...officer.at, x: officer.at.x - x, z: officer.at.z - z }; officer.p.root.position.x -= x; officer.p.root.position.z -= z }
      if (host) { host.at = { ...host.at, x: host.at.x - x, z: host.at.z - z }; host.p.root.position.x -= x; host.p.root.position.z -= z }
      if (act_) { for (const p of new Set([act_.at, act_.near])) { p.x -= x; p.z -= z }; if (act_.tilda) { act_.tilda.root.position.x -= x; act_.tilda.root.position.z -= z } }
    },
    dispose() {
      hosting(false)
      hard('')
      cough?.dispose()
      night?.scene?.dispose()
      night?.lids?.open()
      night = null
      officer?.p.dispose()
      act_?.door?.dispose()
      herGun?.dispose()
      worn?.dispose()
      act_?.tilda?.dispose()
      root.removeFromParent()
      for (const o of wares.values()) o.traverse((m) => { if (m instanceof T.Mesh || m instanceof T.LineSegments) m.geometry.dispose() })
      for (const m of [faces, lines, border]) m.dispose()
    },
  }
}
