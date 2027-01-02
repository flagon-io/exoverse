/** Being there: on foot or at the wheel, seen through one's own eyes or from behind. */
import { choresLeft, past, TILDA, UNDER, WRECK } from '@/rules/story/story'
import { CLERK } from '@/rules/story/journey'
import { waitsFor } from '@/rules/people/voices'
import { Color, Fog, Raycaster, Vector2 } from 'three'
import type { Outside, Where } from '@/rules/base/answers'
import { byHand, deviceStates, works } from '@/rules/home/devices'
import { isDoor, jammed, openDoors } from '@/rules/home/doors'
import type { Here } from '@/rules/base/here'
import { pushed, rushes, type Thumb, thumbOn, WALKS } from '@/rules/base/thumb'
import { upright } from '@/rules/base/upright'
import { besides, block, type Car, degreesOf, drive, leanOf, pace, parked } from '@/rules/play/drive'
import { WAY } from '@/rules/home/hatch'
import { HOME, inside, turned } from '@/rules/home/house'
import type { Item } from '@/rules/home/layout'
import { DEVICES, type Point } from '@/rules/home/plan'
import { closest, longOf, rest, route } from '@/rules/earth/roads'
import { specOf } from '@/rules/things/cars'
import { FIRST_CAR, type Ride, rideOf } from '@/rules/things/vehicles'
import { air, between, EYES, headroom, looseWalk, overhead, push, startWalk, support, swims, upTo, walk, type Walker } from '@/rules/play/walk'
import { GIVE, GRACE, grip, shove, steady as steadied } from '@/rules/space/warp'
import { buildCab, SEAT } from '@/scene/vehicles/cab'
import { ageOf, startCompany } from './company'
import { type Aim as Spot, type Game, hud, type JobKind, letGo, note, playing, setGame, setHud, type Strip, type Tab, voyaging, wasMeant, stepBack, unsay } from '@/state/game'
import { startJobs } from '@/game/work/jobs'
import { planned as coursePlanned } from '@/state/course'
import { call } from '@/state/live'
import { buildMarker } from '@/scene/things/marker'
import { comesUp, comingUp, startBureaus, toBureau, toCapitol } from '@/game/places/bureaus'
import { startSteps } from '@/game/places/steps'
import { crossingAt, streetAt, tellSpot } from '@/rules/earth/streets'
import { startMonuments } from '@/scene/earth/monuments'
import { startNotches } from '@/engine/input/notch'
import { hold, takeMouse, theirs } from '@/engine/input/keys'
import { padded, rumble, stick } from '@/engine/input/pad'
import { LIGHTS } from '@/state/lights'
import { lift, slope, tickLand } from '@/scene/earth/land'
import { shineIn } from '@/scene/light/lamplight'
import type { Model } from '@/scene/homes/model'
import { homeCars, type Neighborhood, type Pad, type Parked, type Rig } from '@/scene/earth/neighborhood'
import { startPace } from '@/engine/render/pace'
import { LADDER, lastStep, quality, setStep } from '@/engine/render/quality'
import { buildPerson } from '@/scene/people/person'
import { startPets } from '@/scene/people/pets'
import { engineOf } from '@/rules/space/warp'
import { dayHere, daylight, frameAt, tickDaylight, setClocks, timeHere } from '@/scene/light/daylight'
import { heardBy, travel, travelling } from './portal'
import { calm as shot, dial, eager, later, through } from './dial'
import { startGate } from './gate'
import { startOpener } from './opener'
import { startPuddles } from './hands/puddles'
import { shade } from '@/state/palette'
import { noPortal } from '@/rules/things/fluids'
import { uploadBy } from '@/scene/earth/quilt'
import { acres, lotName } from '@/state/lots'
import { WORK } from '@/rules/story/money'
import { type Stood, toward } from '@/rules/story/moments'
import { earn, feat, purse } from '@/state/purse'
import { STATIONS } from '@/engine/sound/radio'
import { buildSky } from '@/scene/earth/sky'
import type { Theme } from '@/engine/paint/solid'
import { type Sole, startSound } from '@/engine/sound/sound'
import type { View } from '@/ui/Stack'
import { load, save } from '@/engine/base/storage'
import { visiting } from '@/state/visited'
import { me as myself, nest } from '@/state/me'
import { housemate } from '@/state/people'
import { mapped } from '@/rules/play/party'
import { fellow, party } from '@/state/party'
import { startTitles } from '@/state/titles'
import { startFall } from './fall'
import { PLACE } from '@/rules/places/ward'
import { startGolf } from '@/game/hands/golf'
import { startRake } from '@/game/hands/raking'
import { startToys } from '@/scene/things/toys'
import { startWalks } from '@/scene/homes/walks'
import { berthOn, pressFob, SHIP, tellFeet } from '@/state/moored'
import { type Lead, startSail } from './sail'
import { atWheel, begin, byDoor, redraw, redrawn, resumes, spaceBound, startAt, startOut, stay } from '@/engine/base/start'
import { startTraffic } from '@/scene/earth/traffic'
import { startEffects } from '@/game/work/effects'
import { startComeback } from './comeback'
import { startStops } from './stops'
import { startTaps } from '@/game/work/taps'
import { startChores } from '@/game/work/chores'
import { startStores } from '@/game/places/stores'
import { closeTill, tillKey, tillWalk, tillWheel } from '@/state/till'
import { startTreats } from '@/game/hands/treats'
import { startHolding } from '@/game/hands/holding'
import { reel } from '@/game/hands/tipsy'
import { startLab } from '@/game/work/lab'
import { startDecor } from '@/scene/things/decor'
import { startDoorstep } from '@/game/work/doorstep'
import { hides, hostedBy, lens, playing as watching, presses, roll } from './moments'
import { hearWith, play as hoot } from '@/engine/sound/noises'
import { has as owns, startPerks } from '@/game/hands/perks'
import { startLift } from '@/game/hands/lift'
import { startSeason } from '@/game/season/season'
import { startSkulks } from '@/game/skulks'
import { BLUE, cameOut, comingOut, startHatch } from '@/game/lab/hatchgate'
import { loadLab } from '@/state/labstore'
import { startMail } from '@/game/work/mail'
import { answer, cheeredBy, closed, dawn, dead, deed, did, fixing, hush, running, shipThere, sleeping, story, wakeUp } from '@/state/story'
import { waits as canWait } from '@/state/track'
import { below as asksBelow } from '@/rules/lab/labplan'
import { inSight } from '@/rules/home/placing'
import { filmTwelve } from '@/game/places/assembly/twelve'
import { backyard, downOf, frontOf, lookedAt } from '@/scene/homes/around'
import { god } from '@/state/god'
import { splash, tickWater } from '@/scene/earth/water'
import { ask, goOn, type Steps } from '@/engine/render/warm'
import { flip, inHand, raking, reach, rowOf, startHand, TOOLS, hold as holdBall, tools, turnTo as turnTool, useUp, working } from '@/game/hands/tools'
import { startGarden } from '@/game/hands/gardening'
import { startGrass } from '@/scene/earth/grass'
import { startTrail } from '@/scene/things/trail'
import { startUsing } from '@/game/hands/using'
import { type Kind as Weather, startWeather } from '@/scene/earth/weather'
import { type Away, backOut, type Bound, type Sailing, voyage } from './voyage'
import { type Boarding, onBoard } from '@/game/places/launch/gate'
import { type Ahead, layAhead, startTrip } from '@/game/places/launch/trip'
import { warmGlobe } from '@/scene/earth/globe'
import { famousAround } from '@/rules/space/beacons'
import { passing } from '@/rules/story/achievements'
import { seats } from '@/state/seats'
import { earthAt, jerk } from '@/rules/space/flight'
import { berth, PADS } from '@/rules/space/landing'
import { BODIES, body } from '@/rules/space/planets'
import { staged, wish, wishes } from '@/engine/base/wishes'

const WALKER = 'house:walker'
const CARS = 'house:cars'
const FLASH = new Color('#ffffff')
const REACH = 14 // feet, for switching something
const CAR = 5 // feet, for getting in
const JAMMED = ['Jammed', 'It gives a little, and then it doesn’t', 'Still jammed']
const REMOTE = 60 // feet, for the garage door opener in the car
const HORIZON = 700 // milliseconds the curtain waits for the far land, once all that is near is there
type Saved = { at: Where; /** All but where it is. */ w?: Walker; yaw: number; pitch: number; /** The car they sit in. */ seat?: string; /** Up in the ship, and how it hangs there. */ air?: { high: number; yaw: number; pitch: number }; /** Flying without anything, in feet a second. */ ghost?: number; /** Off the earth. The rest says where on it one left. */ out?: Away }
/** Where the home's cars were left, if someone drove them. */
type Left = Record<string, { at: Where; y: number; yaw: number; kind?: Ride }>
/** Whether somebody new was asked by now how they want to begin. */
let kept: { when: number; car: Car; at: Where } | null = null

/** The keys of the pages. Where World of Warcraft has one for the same thing, it is that one. */
export const PAGES: Record<string, Tab | undefined> = { KeyB: 'bag', KeyC: 'you', KeyG: 'garage', KeyM: 'map', KeyL: 'story', KeyN: 'notebook', KeyY: 'jobs', KeyO: 'social' }
/** What is straight ahead: a device or a door by its id, or a car to get into. */
export type Aim = { /** Something that says itself what it is. */ say?: string; hint?: string; id?: string; /** What the car is called that one can get into. */ car?: string; driving?: boolean; pet?: 'dog' | 'cat' } | null
type Options = { items: Item[]; paper: string; ink: string; theme: Theme; marks: { main: string; up: string }; use: (id: string, show: boolean) => void; onAim: (aim: Aim) => void; onStop: () => void; /** Starts over somewhere else. */ onTrip: () => void }

const MOVES = ['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space', 'ShiftLeft', 'ShiftRight', 'ControlLeft']
const turnTo = (from: number, to: number, share: number) => from + Math.atan2(Math.sin(to - from), Math.cos(to - from)) * share
/** Sticks never rest exactly in the middle. */

/** Starts walking around; returns the way to stop. */
let opened = false
export function play(v: View, model: Model, hood: Neighborhood, { items, paper, ink, theme, marks, use, onAim, onStop, onTrip }: Options) {
  const canvas = v.renderer.domElement
  const before = load<Saved>(WALKER, localStorage)
  const asked = begin()
  const first = !opened
  const again_ = redrawn()
  redraw(false)
  opened = true
  const dwelling = nest()
  // whoever lives elsewhere starts out there
  const next = dwelling && (asked === 'home' || (!asked && !before)) ? { at: dwelling.at, yaw: dwelling.yaw ?? undefined } : asked
  const saved: Saved | null = next === 'home' ? null : next ? { at: next.at, yaw: next.yaw ?? 0, pitch: 0.06 } : before
  const left: Left = next === 'home' ? {} : (load<Left>(CARS) ?? {})
  hood.jump(saved?.at.e ?? 0, saved?.at.s ?? 0)
  const w: Walker = saved?.w ?? startWalk(myself()?.household?.place)
  if (saved) [w.x, w.z] = hood.scene(saved.at)
  /** The home stays where it is in the world, which is not always the middle of it. */
  const settleHome = () => {
    const { x, z } = hood.home()
    model.root.position.set(x, 0, z)
    model.root.visible = Math.hypot(x, z) < 6000
  }
  settleHome()
  let { yaw, pitch } = saved ?? { yaw: (HOME.HOUSE.start[2] * Math.PI) / 180, pitch: 0.06 }
  /** On foot one looks out of one's own eyes, and at whatever one drives or flies from outside. V turns that around, until one gets in or out of something. */
  let behind = false
  let height = w.y
  /** From the floor to the eyes, for someone of the height that was picked. */
  let ducked = Infinity // how high the eyes can be under what is overhead
  const eyes = () => Math.min((EYES * wishes().tall) / 5.8, ducked)
  /** Flying through walls and all, to look at things: how fast, or 0 when one is only human. */
  let [stirred, trod] = [0, [0, 0]]
  let ghost = (god() && saved?.ghost) || 0
  let pace_ = 90
  let dash = 0 // seconds of flying flat out: W twice, the way creative modes have it
  const tapped = { KeyW: 0, Space: 0 }
  /** Whether every lot has a color of its own: only when somebody asks for it. */
  let told_ = false
  let carried = 0 // how high the land is under whoever flies, evened out so that hills don't shake them
  const notches = startNotches()
  const wheel = (e: WheelEvent) => {
    if (hud().over || trip) return
    const by = notches(e)
    if ((by && tillWheel(by)) || watching()) return e.preventDefault()
    if (sail.aboard()) return e.preventDefault(), sail.zoom(Math.exp(e.deltaY * 0.0011))
    if (!ghost && !driving) return e.preventDefault(), void (by && (lab.wheel(by) || decor.wheel(by) || turnTool(rowOf(story(), purse().jetpack, tools().ball), by)))
    if (!ghost) return
    e.preventDefault()
    pace_ = ghost = Math.max(6, Math.min(1500, ghost * Math.exp(-e.deltaY * 0.0012)))
    note(`Flying at ${Math.round(ghost * 0.6818)} mph`, 'fly')
  }
  canvas.addEventListener('wheel', wheel, { passive: false })
  let driving: Parked | null = null
  let rig: Rig | null = null // the car that is driven, with wheels that turn
  let wantsOut = false // somebody wants out, and the car is still rolling
  let aside = 0 // how far the view is turned away from the road, while driving
  let near = false // a car to get into
  let pet: 'dog' | 'cat' | null = null
  let aimed: string | null = null
  let told = ''
  // one car to begin with, and what somebody has bought since stands where it belongs, unless they had it brought somewhere else
  const has_ = (kind?: string) => !kind || kind === FIRST_CAR || purse().rides.includes(kind as Ride)
  const mine = dwelling ? [] : homeCars(items).filter((c) => has_(c.kind) && !left[`own ${c.kind}`])
  for (const car of mine) {
    const { x, z } = hood.home()
    const at = left[car.key]
    if (at) Object.assign(car, { y: at.y, yaw: at.yaw }, Object.fromEntries(hood.scene(at.at).map((n, i) => ['xz'[i], n])))
    else Object.assign(car, { x: car.x + x, z: car.z + z })
    hood.park(car)
  }
  /** Those that stay behind when somebody goes home. They come after them, and until then nobody sees them. */
  const behind_: Car[] = []
  const own = (kind: Ride): Car => ({ ...parked(`own ${kind}`, 0, 0, 0, 0, rideOf(kind).size), kind })
  /** Where their door is, for a car at the curb in front of it. */
  const frontDoor = (): Point => (dwelling ? hood.scene(dwelling.at) : frontOf(hood).at)
  /** A car that waits for its street to come in from the map. */
  let uncurbed: Car | null = null
  // everybody has one to begin with: a home without one in its garage has it at the curb
  const garaged = mine.some((c) => !c.kind || c.kind === FIRST_CAR)
  for (const kind of [FIRST_CAR, ...purse().rides]) {
    const at = left[`own ${kind}`]
    if (!at && (kind !== FIRST_CAR || garaged)) continue
    const car = own(kind)
    if (at) {
      ;[car.x, car.z] = hood.scene(at.at)
      Object.assign(car, { y: at.y, yaw: at.yaw })
    } else {
      const [x, z] = frontDoor()
      if (!curb(car, [x, z], 400)) Object.assign(uncurbed = car, { x: x + 16, z: z + 16 })
    }
    mine.push(car)
    if (uncurbed === car) continue
    if (at && dwelling && asked === 'home') {
      const [x, z] = hood.scene(dwelling.at)
      if (Math.hypot(car.x - x, car.z - z) > 250) {
        behind_.push(car)
        // should nobody wait for it, it is there the next time
        left[car.key] = { at: hood.where(x + 16, z + 16), y: 0, yaw: car.yaw, kind }
        continue
      }
    }
    hood.park(car)
  }
  const comeback = startComeback(behind_, {
    roads: () => hood.charts().map((c) => c.roads),
    curb: (car) => curb(car, hood.scene(dwelling!.at), 400),
    put: (car) => { if (!hood.cars.has(car.key)) { Object.assign(car, { y: 0, vx: 0, vz: 0, vy: 0, pitch: 0, air: 0, steer: 0 }); hood.park(car); note(`Your ${rideOf(car.kind).name} found its own way home`, 'fly') } else hood.settle(car.key) },
    there: (car) => { left[car.key] = { at: hood.where(car.x, car.z), y: 0, yaw: car.yaw, kind: car.kind as Ride }; save(CARS, left); others() },
  })
  let looks = myself()?.looks ?? undefined
  let person = buildPerson(paper, looks)
  let facing = yaw
  const cab = buildCab(paper)
  const sky = buildSky()
  const sound = startSound()
  // it takes as long as five pictures, so behind the curtain if the browser allows it by now, and not with the first step
  if (navigator.userActivation?.hasBeenActive) sound.wake()
  hearWith(sound)
  const perks = startPerks(true)
  uploadBy((t) => v.renderer.initTexture(t), v.renderer.extensions.has('EXT_texture_compression_bptc') ? 'bc7' : v.renderer.extensions.has('WEBGL_compressed_texture_astc') ? 'astc' : undefined)
  const traffic = startTraffic(v.scene, hood, paper, ink, () => outside, (loud) => sound.mumble(loud), v.eyes)
  const company = startCompany(v.scene, hood, paper)
  const jobs = startJobs(v.scene, hood, { paper }, sound)
  const toys = startToys(v.scene, hood, () => wishes().metric, () => mail.box())
  const walks = startWalks(v.scene, hood)
  const pets = startPets(v.scene, hood, toys, items)
  const trail = startTrail(v.scene, () => calm.matches)
  const effects = startEffects(v.scene, theme)
  /** Under a roof, be it one's own, somebody else's or that of a store. A drop asks for a whole square of two feet, once every few seconds. */
  const roofs = new Map<number, boolean>()
  let roofed = 0
  /** The same spot on the plan of one's own home, which may stand turned on its lot. */
  const onPlan = (x: number, z: number): Point => { const h = hood.home(); return turned(0, 0, -h.turn, [x - h.x, z - h.z]) }
  /** In one of its rooms, or in its shed, which is no room but has a roof and walls. */
  const inMine = (x: number, z: number) => { const p = onPlan(x, z); return HOME.ZONES.some((q) => inside(q.outline, ...p)) || inside(HOME.SITE.shed, ...p) }
  const covered = (x: number, z: number) => {
    if (performance.now() - roofed > 4000) roofs.clear(), (roofed = performance.now())
    const [i, j] = [Math.floor(x / 2), Math.floor(z / 2)]
    const key = i * 1e7 + j
    const known = roofs.get(key)
    if (known !== undefined) return known
    const [a, b] = [i * 2 + 1, j * 2 + 1]
    const is = inMine(a, b) || HOME.ROOFS.some((r) => inside(r.outline, ...onPlan(a, b))) || hood.within(a, b) || !!stores.within(a, b) || stops.within() || (monuments.inside(a, b) && overhead(a, b, w.y))
    roofs.set(key, is)
    return is
  }
  const weather = startWeather(v.scene, theme)
  const monuments = startMonuments(v.scene, hood, (text) => note(text, 'find'))
  const steps = startSteps(monuments.at, monuments.spot)
  // the land is level under every shop
  let [storePads, thinPads]: [Pad[], Pad[]] = [[], []]
  const tellPads = () => monuments.also([...storePads, ...thinPads])
  const bureaus = startBureaus(hood, (to, name, how = { tint: BLUE, inside: true }) => travel({ name, ...how, go: () => { leaveEarth(to); outAgain() }, arrival: () => outThere(how.kind === 'hatch' ? 'Down the stairs' : 'Stepping through'), land: () => {} }), (id) => stores.wayDown(id))
  const grass = startGrass(v.scene)
  const calm = matchMedia('(prefers-reduced-motion: reduce)')
  let accustomed = 0
  const [goal, flag] = [buildMarker(marks.main, 5), buildMarker(marks.up, 14)]
  // headlights, or a flashlight. It has a hard edge like everything else
  const light = v.torch
  let [beams, torch] = [true, false]
  v.scene.add(person.root, cab.root, sky.root, goal.root, flag.root)
  const isOpen = (id: string) => openDoors()[id] ?? !!deviceStates()[id]?.on
  const sail = startSail(v, hood, paper)
  // unless somebody has called it away in the meantime
  const waits_ = !!story().ship?.up || !story().ship
  if (saved?.air && running() && waits_) sail.again(w.x, w.z, saved.air), (behind = true)
  // out of a door that the ship has shot: over there it is in the air as well, and still flying
  else if (atWheel() && running()) {
    sail.again(w.x, w.z, { high: lift(w.x, w.z) + 450, yaw, pitch: -0.05 })
    sail.state.v.set(-Math.sin(yaw) * 140, 0, -Math.cos(yaw) * 140)
    behind = true
  }
  /** The trip off the earth, while there is one. What is down here waits for it to end. */
  let trip: Pick<ReturnType<typeof voyage>, 'rest' | 'whereabouts'> | null = null
  let said: Here | null = null // the last word to the others, which still says where on the earth one left it
  let out: ReturnType<typeof voyage> | null = null
  let others_ = () => {}
  const others = () => looseWalk([...sail.block(), ...[...hood.cars.values()].filter((p) => p !== driving).map((p) => block(p.car)), ...garden.solids(), ...lab.solids(), ...decor.solids()])
  const garden = startGarden(v.scene, hood, items, sound, () => others())
  const home_ = startUsing(v.scene, hood, items, sound, effects, isOpen, (text, key) => note(text, key), model.raise)
  const lab: ReturnType<typeof startLab> = startLab(v.scene, hood, items, sound, () => void others_())
  const hatch = startHatch(v.scene, hood, items, sound, () => below())
  void loadLab() // it is there by the time somebody steps in
  const decor: ReturnType<typeof startDecor> = startDecor(v.scene, hood, sound, () => void others_())
  const doorstep = startDoorstep(v.scene, hood, sound, () => decor.laying(), isOpen, { paper, ink })
  const mail = startMail(v.scene, hood, sound, paper)
  const stops = startStops(v.scene, sound, '#fff6e2', monuments)
  const taps = startTaps(v.scene, hood, items, sound, mail, (p) => { thinPads = p; tellPads() })
  /** Through somebody else's door, off the earth. */
  const stores = startStores(v.scene, hood, sound, paper, (p) => { storePads = p; tellPads() }, monuments.shops, (kind) => bring(kind, true))
  const chores = startChores(v.scene, hood, items, sound, effects, isOpen, paper, (to, name) => travel({ name, go: () => { leaveEarth(to as Bound); outAgain() }, arrival: () => outThere('Folding space'), land: () => {} }), (at, to) => getUp(at, to), home_.still)
  const sendHome = () => travel({ kind: 'ink', name: 'Home', go: () => (startAt('home'), onTrip()), arrival: () => { const now = playing(); return !now || now === game ? null : now.arrival() }, land: () => playing()?.land() })
  /** The day begins next to the bed. From too far off, or out of a car, everything starts over at home first. */
  function getUp(at: { x: number; y: number; z: number }, to: number): boolean {
    if (travelling()) return false
    if (driving || sail.aboard() || Math.hypot(at.x - w.x, at.z - w.z) > 6000) {
      sendHome()
      return false
    }
    standUp(at, to)
    return true
  }
  /** What one walks on: a room by what its floor is made of, and outside by what the map knows. */
  function underfoot(inside_: boolean): Sole {
    if (inside_) {
      const h = hood.home()
      const [x, z] = turned(0, 0, -h.turn, [w.x - h.x, w.z - h.z])
      const floor = HOME.ZONES.filter((q) => inside(q.outline, x, z) && Math.abs(q.y - w.y) < 1.5)[0]?.layer
      return floor && HOME.FLOOR_PLANS[floor].finishes.findLast(([, o]) => inside(o, x, z))?.[0] === 'carpet' ? 'carpet' : 'floor'
    }
    if (Math.abs(w.y) > 0.6) return 'floor'
    for (const c of hood.charts()) for (const r of c.ways) for (let k = 1; k < r.line.length; k++) {
      const [[a, b], [p, q]] = [r.line[k - 1], r.line[k]]
      const [x, z, u, v] = [w.x - c.at[0] - a, w.z - c.at[1] - b, p - a, q - b]
      const t = Math.max(0, Math.min(1, (x * u + z * v) / (u * u + v * v || 1)))
      if (Math.hypot(x - t * u, z - t * v) < r.width / 2 + 0.5) return 'road'
    }
    return 'grass'
  }
  /** Into the hatch, and out of it again, wherever that is. */
  function below() { drop(); travel({ tint: BLUE, inside: true, name: 'The lab', go: () => leaveEarth(UNDER), arrival: () => outThere('Stepping through'), land: () => {} }) }
  function besideHatch(): { at: { x: number; y: number; z: number }; turn: number } | null {
    cameOut()
    const h = downOf(hood, items)
    if (!h) return null
    if (h.up) { const a = (-h.turn * Math.PI) / 180; return { at: { x: h.x + Math.sin(a) * 2.9, y: h.y, z: h.z + Math.cos(a) * 2.9 }, turn: a + Math.PI } } // with one's back to it
    const from = { x: h.x, y: h.y, z: h.z, r: Math.max(h.w, h.d) / 2 + 1.3 }
    // one that turned up by itself has its front to where there is room
    const front = h.key === WAY ? (-h.turn * Math.PI) / 180 : 0
    for (const far of [0, 0.7, 1.4]) for (let i = 0; i < 12; i++) {
      const a = front + Math.ceil(i / 2) * (i % 2 ? 0.5236 : -0.5236)
      const at = { x: from.x + Math.sin(a) * (from.r + far), y: from.y, z: from.z + Math.cos(a) * (from.r + far) }
      const p = { ...at }
      push(p, isOpen)
      // and on this side of the wall
      if (Math.hypot(p.x - at.x, p.z - at.z) < 0.05 && Math.abs(support(at.x, at.z, at.y + 0.5) - at.y) < 0.4 && [0.3, 0.5, 0.7, 0.85].every((k) => air(from.x + (at.x - from.x) * k, from.y + 4, from.z + (at.z - from.z) * k))) return { at, turn: a }
    }
    return null
  }
  function standUp(at: { x: number; y: number; z: number }, to: number) {
    ghost = 0
    ;[w.x, w.y, w.z, w.vx, w.vy, w.vz, height, yaw, pitch] = [at.x, at.y + 0.02, at.z, 0, 0, 0, at.y, to, -0.12]
    behind = false
    // the calendar here is the real one, so it is an ordinary whatever day it is
    const today = dayHere()
    if (!past(story(), 'up')) note(`${today}. W A S D to walk, E for everything else. The list is at the top left`, 'story')
  }
  /** Whoever comes to in bed is lying there before there is anything to be seen, and then opens their eyes. */
  let waking = false
  cheeredBy((big) => sound.chime(big))
  const hand = startHand(() => v.scene, sound)
  const treats = startTreats(sound)
  /** What one drinks, and where one sits: at home, or at a bar. */
  const sips = startHolding(() => v.scene, sound)
  const seated = () => home_.seat() ?? stores.seat() ?? stops.seat()
  /** In a shop, whatever is in the hand comes first. Out on the street it is a cup of coffee, and everything else does. */
  const sipping = () => sips.full() && !!stores.within(w.x, w.z)
  heardBy((way, kind) => sound.pass(way, kind))
  const opener = startOpener(sound, lift)
  const golf = startGolf(sound)
  const fall = startFall(sound)
  let housed = false // whether one is in a house, or in a shop
  let [swimming, sunk] = [false, false] // in deep water, and with one's head in it
  const gate = startGate(sound)
  const spaceward = (to: Bound, name: string, tint: string) => travel({ name, tint, inside: true, go: () => leaveEarth(to), arrival: () => outThere('Folding space'), land: () => {} })
  const rake = startRake(() => chores.pulled({ x: w.x, z: w.z, yaw }))
  let drawn = 0 // seconds the portal gun has been in the hand, since the dial was set
  /** How far one has sunk into a door that opened under one. */
  let sinks = 0
  const shoot = () => hand.charge(() => {
    const of = ghost ? null : shade()
    if (!of) return loose()
    if (puddles.shoot(of, v.scene, [w.x - Math.sin(yaw) * 0.8 + Math.cos(yaw) * 0.4, height + eyes() - 0.4, w.z - Math.cos(yaw) * 0.8 - Math.sin(yaw) * 0.4], yaw, pitch)) hand.fire()
  })
  function loose() {
    if (fall.begin(v.scene, [w.x, w.y + lift(w.x, w.z), w.z], !driving && !ghost && !sail.aboard() && !seated() && !swimming && w.grounded && !stores.within(w.x, w.z) && !company.spots().some((o) => Math.hypot(o.x - w.x, o.z - w.z) < 120), { go: () => leaveEarth(PLACE), arrival: () => outThere('Nobody asked where to') })) return hand.fire()
    const fired = opener.shoot(v.scene, { from: [w.x, height + eyes(), w.z], feet: w.y, yaw, pitch, tip: hand.tip }, {
      meets(p, d, most) {
        for (let far = 0; far < most; far += 0.2) {
          const [x, y, z] = [p[0] + d[0] * far, p[1] + d[1] * far, p[2] + d[2] * far]
          if (!air(x, y, z, isOpen) || y <= support(x, z, y, 0.15)) return far
        }
        return null
      },
      floor: (x, z, feet) => support(x, z, feet, 1.5),
    })
    if (fired) hand.fire()
    else note(noPortal(story(), dial().reach ?? 'sun'), 'goods')
  }
  /** 1 to 9: what is in the hand, or what is switched. */
  function choose(n: number): void {
    const t = rowOf(story(), purse().jetpack, tools().ball)[n]
    if (!t) return
    if (t === 'jet') return act('KeyJ')
    sound.click()
    if (TOOLS[t].how === 'hold') return reach(t)
    if (t === 'fob') return game.call()
    if ((t === 'moonjar' || t === 'tuesday') && !useUp(t)) return void note('Not yet', 'tool')
    note(t === 'moonjar' ? 'A sixth of you. Mind the ceiling' : 'It is Tuesday now', 'tool')
  }
  /** What a click does with whatever is in the hand. Returns whether that was all of it. */
  function click(): boolean {
    if (tools().hand === 'ball') return toss(), hand.kick(), true
    if (golf.press(true, housed ? 'Not in here. That lamp has done nothing to you' : null)) return true
    if (rake.press(true)) return true
    if (tools().hand === 'blaster') {
      sound.blast('safe')
      return note(['The safety is on. Somebody has scratched NOT IN THE HOUSE next to it', 'Not at home. That is how one loses a couch', 'It clicks. It knows an address when it sees one'][Math.floor(Math.random() * 3)], 'space'), true
    }
    if (tools().hand !== 'portalgun') return false
    shoot()
    return true
  }
  const puddles = startPuddles(sound, true)
  const ground = { floor: (x: number, z: number, y: number) => support(x, z, y), free: (x: number, y: number, z: number) => air(x, y, z, isOpen) }
  function turnDial() {
    if (opener.cancel()) return
    sound.click()
    setHud({ over: 'map' })
    held.clear()
    letGo()
  }
  others_ = () => void others()
  let settled: { yaw: boolean } | null = null // sat down, and still turning around for it
  let parkedCars = -1
  let jetpack = true
  const jetted = startLift(true)
  const season = startSeason(v.scene, hood, monuments, sound, model.root)
  const skulks = startSkulks(v.scene, hood, sound)
  if (process.env.NODE_ENV !== 'production') Object.assign(window, { capitol_: toCapitol, bureau_: toBureau, mine_: () => mine, walk_: { lift, push, support, walk, isOpen, air }, scene_: v.scene, chores_: () => chores, opener_: opener, puddles_: { ...puddles, at: () => w, back: () => Object.assign(w, { x: 0, z: 75, y: 0 }) }, gate_: gate, taps_: () => taps, stops_: () => stops, stores_: () => stores, monuments_: () => monuments, bureaus_: () => bureaus, mail_: () => mail, lab_: () => lab, decor_: () => decor, perks_: () => perks, season_: season, skulks_: skulks, things_: () => home_.around(), ball_: () => toys.ball, did_: did, off_: leaveEarth, sail, daylight, go: (x: number, y: number, z: number, a = 0, b = 0) => ([w.x, w.y, w.z, w.vy, height, yaw, pitch] = [x, y, z, 0, y, a, b]), hood, HOME, traffic, jobs, toys, home_, at: () => ({ w, yaw, pitch }), pets, way: () => way, wants_: () => wants(), bring, sitIn: (kind: Ride) => (bring(kind), sit(hood.cars.get(`own ${kind}`)!)) })

  /** What the quests want one to go to next, and has a mark. */
  const wants = (): Spot[] => {
    if (!story().begun) return []
    const home = hood.home()
    const away = Math.hypot(home.x - w.x, home.z - w.z) > 250
    // from a car, what is at home only counts as long as home is somewhere else
    const meets = driving && !away ? [] : chores.meets()
    if (meets.length) return meets
    const of = (all: Spot[], quest: string | null) => all.map((o): Spot => [o[0], o[1], o[2], !!quest && canWait(quest)])
    const here = driving && !away ? [] : [...of(mail.where(), 'mail'), ...of(doorstep.where(), 'plug'), ...chores.where(), ...lab.where(), ...(fixing() ? [[sail.where().x, sail.where().z] as Spot] : [])]
    // the lab is only found by whoever is close to its hatch: from anywhere else it is at home
    const below_ = away && asksBelow(story()) && !lab.where().length ? [[home.x, home.z] as Spot] : []
    return [...of(stops.where(), stops.quest()), ...bureaus.where(), ...taps.where(), ...of(stores.where(), 'plug'), ...here, ...below_].sort((a, b) => +!!a[3] - +!!b[3])
  }

  // ---------- a pin on the map, and the weather ----------
  let pin: Where | null = null
  /** From how close one is there, and the whole way as the server knows it, which goes further than what is loaded here. */
  let [pinNear, planned, plans, replan] = [16, null as Where[] | null, 0, 0]
  function plan() {
    if (!pin) return
    const [n, at] = [++plans, hood.where(w.x, w.z)]
    replan = performance.now() + 12_000
    call<Where[]>('POST', '/api/world/way', { from: at, to: pin }).then((all) => { if (n === plans) (planned = all.length > 1 ? all : null), (recount = 0) }, () => { if (n === plans) planned = null })
  }
  /** The way to the pin from here: along what was planned, or planned again for whoever took a turn of their own. */
  function toPin(at: Point, end: Point): Point[] {
    const left = planned && rest(planned.map((p) => hood.scene(p)), at)
    if (left) return left
    if (planned && performance.now() > replan) plan()
    return route(hood.charts().map((c) => c.roads), at, end)
  }
  let way: Point[] = []
  let recount = 0
  let jolt = 0
  let flown = 0
  let combo = { hits: 0, left: 0 }
  let close = 0
  let outside: Weather = 'clear'
  let real: Outside | null = null
  let under = NaN // the longitude that the weather is from
  let change = 0
  /** Whether it was night for somebody who was asleep, a picture ago. */
  let wasLate = false
  let east = -new Date().getTimezoneOffset() / 4 // degrees
  let icy = false // where snow never goes away
  let heard = false // whether the weather is known by now
  const me = () => ({ x: w.x, y: driving ? driving.car.y : w.y, z: w.z, car: driving?.car ?? null, jolt })
  const [gray, dull] = [new Color(), ['#1c2342', '#c8dfe8'].map((c) => new Color(c))]
  const now = { cloud: 0.3, fog: 0, flash: 0 }
  const now_ = () => now
  /** The real weather, or the one that was asked for, and what it does to the sky. */
  /** What the clocks say there, and the weather. */
  function hour() {
    // while there is no word yet from a new place, its clocks go by the sun
    const clock = real?.clock ?? Math.round(east / 15) * 3600
    setClocks(clock)
    return [timeHere(), real && staged(myself()?.dev).weather === 'auto' ? real.say.toLowerCase() : null].filter(Boolean).join(', ')
  }
  const titles = startTitles(hood, (x, z) => {
    const famous = taps.near(x, z) ?? stops.near(x, z) ?? monuments.near(x, z)
    if (famous) return { name: famous, of: null }
    const h = hood.home()
    const lot = Math.hypot(x - h.x, z - h.z) < 90 ? { whose: 'mine', of: null } : hood.plot(x, z)
    if (!lot?.of && lot?.whose !== 'mine') return null
    const [a, b] = nest() ? hood.scene(nest()!.at) : [h.x, h.z]
    return { name: lot.whose !== 'mine' ? `${lot.of}’s place` : Math.hypot(x - a, z - b) < 150 ? 'Home' : 'Your land', of: null }
  }, hour)
  function forecast(seconds: number, x: number, z: number) {
    const here = hood.stand() ? earthAt(hood.stand()!, ...hood.over(x, z)).lon : east
    // whoever goes far takes neither the weather nor the time along
    if (!(Math.abs(((here - under + 540) % 360) - 180) < 1.5)) {
      real = null
      change = 0
      under = here
    }
    if ((change -= seconds) < 0) {
      change = 240
      const at = hood.where(x, z)
      const from = under
      call<Outside>('GET', `/api/world/weather?e=${at.e}&s=${at.s}`).then((o) => { if (from === under) real = o }, (e: Error) => { console.warn(e.message); if (!real) change = Math.min(change, 20) }).finally(() => (heard = true))
    }
    // a place with a moment of its own has the weather for it: no tower throws a shadow under a gray sky
    const late = chores.night()
    const asked = stops.sun() === null && !late ? staged(myself()?.dev).weather : 'clear'
    const live = asked === 'auto'
    outside = live ? (real?.sky ?? 'clear') : asked
    const cloud = live && real ? real.cloud : { clear: 0.2, cloudy: 0.9, fog: 0.6, rain: 0.95, snow: 0.9 }[outside]
    const k = travelling() ? 1 : 1 - Math.exp(-0.6 * seconds)
    now.cloud += (cloud - now.cloud) * k
    now.fog += ((outside === 'fog' ? 1 : 0) - now.fog) * k
    if (live && real?.thunder && Math.random() < seconds / 14) {
      now.flash = 1
      setTimeout(() => sound.thump(26), 600 + Math.random() * 2500)
    }
    now.flash = Math.max(0, now.flash - seconds * 5)
    const stand = hood.stand()
    const d = daylight()
    if (stand) {
      const spot = earthAt(stand, ...hood.over(x, z))
      east = spot.lon
      icy = spot.lat < -60
      tickDaylight(stops.sun() ?? (late ? 'night' : staged(myself()?.dev).hours), spot.lat, spot.lon, frameAt(spot.lat, spot.lon, stand.turn), seconds, travelling() || late !== wasLate)
      wasLate = late
    }
    sky.light(d)
    sky.cover(now.cloud)
    v.shine(d, now.cloud)
    hood.dusk(d.dark)
    gray.copy(d.hue.low).lerp(dull[0].clone().lerp(dull[1], d.day), 0.85)
    const color = v.scene.background as Color
    color.copy(d.hue.low).lerp(gray, Math.max(now.fog, (now.cloud - 0.35) * 1.2, 0)).lerp(FLASH, now.flash * 0.5)
    if (v.scene.fog instanceof Fog) {
      v.scene.fog.color.copy(color)
      const wet = outside === 'rain' || outside === 'snow' ? 0.4 : 0
      Object.assign(v.scene.fog, { near: 380 - 360 * now.fog - 200 * wet, far: 2700 - 2380 * now.fog - 1600 * wet })
    }
    const air = { say: live && real ? real.say : { clear: 'Clear', cloudy: 'Cloudy', fog: 'Fog', rain: 'Rain', snow: 'Snow' }[outside], sky: outside, temperature: real ? Math.round(real.temperature) : null, live: live && !!real, time: hour().split(',')[0], night: daylight().up < -4 }
    if (JSON.stringify(air) !== JSON.stringify(hud().air)) setHud({ air })
  }
  /** Pays for what was knocked over, once it goes quiet. */
  function tally(hits: number, seconds: number) {
    if (hits) {
      combo = { hits: combo.hits + hits, left: 2 }
      if (combo.hits > 1) note(`×${combo.hits}`, 'combo')
    } else if (combo.hits && (combo.left -= seconds) < 0) {
      const pay = Math.min(WORK.knock, combo.hits + Math.floor(combo.hits ** 2 / 5))
      earn('knock', pay)
      feat('knocked', combo.hits)
      note(`${combo.hits > 1 ? `${combo.hits} in a row` : 'Oops'}  +$${pay}`, 'combo')
      combo.hits = 0
    }
  }
  /** Puts a car on the closest street, on the right, facing the way of the lane, and not on top of what stands there. */
  function curb(car: Car, at: Point, reach: number): boolean {
    const near = closest(hood.charts().map((c) => c.roads), at)
    if (!near || near.far > reach) return false
    const [a, b] = near.ends
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1
    const [dx, dz] = [(b[0] - a[0]) / l, (b[1] - a[1]) / l]
    let k = 0
    const spot = (): Point => [near.at[0] - dz * 7 - dx * k, near.at[1] + dx * 7 - dz * k]
    while (k < 90 && [...hood.cars.values()].some((p) => p.car.key !== car.key && Math.hypot(p.car.x - spot()[0], p.car.z - spot()[1]) < 15)) k += 9
    ;[car.x, car.z] = spot()
    car.yaw = Math.atan2(-dx, -dz)
    return true
  }
  /** Has a car brought to the closest street, or in front of one's feet where there is none. From a shop it only ever goes to the street. Says whether it is there. */
  function bring(kind: Ride, shop = false): boolean {
    const key = `own ${kind}`
    if (driving?.car.key === key) return true
    const known = mine.find((c) => c.key === key || c.kind === kind)
    if (known && driving?.car === known) return true
    if (known) comeback.leave(known)
    const car = known ?? own(kind)
    const found = curb(car, [w.x, w.z], shop ? 400 : 160)
    if (!found && shop) return false
    if (!found) Object.assign(car, { x: w.x - Math.sin(yaw) * 13, z: w.z - Math.cos(yaw) * 13, yaw: yaw + Math.PI / 2 })
    Object.assign(car, { y: found ? 0 : w.y, vx: 0, vz: 0, vy: 0, pitch: 0, air: 0, steer: 0 })
    if (hood.cars.has(car.key)) hood.settle(car.key)
    else {
      if (!known) mine.push(car)
      hood.park(car)
    }
    left[car.key] = { at: hood.where(car.x, car.z), y: car.y, yaw: car.yaw, kind }
    others()
    return true
  }
  function startJob(kind: JobKind): string | null {
    if (kind !== 'parcels' && !driving) {
      if (waits()) return `${waits()}.`
      // whatever stands here, or else the best one there is
      const near = nearest()
      const best = [...purse().rides].sort((a, b) => rideOf(b).top - rideOf(a).top).find((r) => !rideOf(r).bike)
      if (near) sit(near)
      else {
        const loan = best ?? 'car'
        bring(loan)
        sit(hood.cars.get(`own ${loan}`)!)
      }
      others()
    }
    if (!jobs.start(kind, me())) return kind === 'parcels' ? 'There are no houses near enough here.' : 'There are not enough streets around here.'
    recount = 0
    return null
  }

  /** How steep it goes up the way someone faces. */
  const climb = (x: number, z: number, a: number) => {
    const [u, v] = slope(x, z)
    return -Math.sin(a) * u - Math.cos(a) * v
  }
  const held = new Set<string>()
  /** Space that passed over something is still held when that is over, and does nothing more until it has been let go. */
  let spent = false
  const has = (...codes: string[]) => +codes.some((c) => held.has(c) && !(spent && c === 'Space'))
  /** What plays by itself right now: from where one sees it. */
  let film: ReturnType<typeof roll> = null
  const ray = new Raycaster()
  v.controls.enabled = false

  /** The ship before it runs: what there is to do about that, one thing after the other. */
  const FIX = {
    part: [['There is a round hole at the back, about as large as a boiler', 'E to push the boiler in'], ['Two slots on the sides, and one wing in your bag', 'E to hang up the wing'], ['Something belongs up there, mostly for show', 'E to put on the tail fin'], ['It looks like a bathtub without its lid', 'E to put the windscreen on'], ['The boiler ends in a hole with teeth. A trash can has no bottom any more, and is exactly as wide', 'E to jam the trash can on'], ['Something has to go from here to there. Nobody knows what', 'E to push in the dryer hose'], ['It leans to the side with the wing', 'E to bolt the ironing board to the other one'], ['It is dark at the front, and it rattles', 'E to tape on everything that is left']],
    starter: [['A hatch at the back. There is a hole in the shape of a starter', 'E to push it in'], ['It fits. It is not connected to anything', 'E to connect it to everything'], ['It coughs', 'E to say something nice']],
  }
  const fixHint = () => { const f = fixing(); const [say, hint] = f ? FIX[f.what][f.now] : ['Your ship. All it needs is a starter', 'E to try anyway']; return { say, hint } }
  /** The ship leaves the air. Whoever has only just come back, and bounces off it again, has not left twice. */
  let left_ = -Infinity
  function launch() {
    if (performance.now() - left_ > 180_000) deed({ do: 'launch' })
    left_ = performance.now()
  }
  function tryShip() {
    const f = fixing()
    if (!f) return sound.clang(4), note(dead(), 'fly')
    if (f.what === 'part') { sound.clang(7 + f.now * 2); const p = sail.where(); for (let k = 0; k < 6; k++) effects.puff(p.x + Math.cos(k) * 6, lift(p.x, p.z) + 1, p.z + Math.sin(k) * 6, 0.5, 0, 1.2, 0) }
    else [() => sound.click(), () => sound.clang(9), () => sound.warp('charge')][f.now]?.()
    did(f.what === 'part' ? 'ship:part' : 'ship:fix')
  }
  /** Why nobody drives yet: the chores that are left. */
  const waits = () => {
    const left = god() ? [] : choresLeft(story())
    return left.length ? `Chores first: ${new Intl.ListFormat('en').format(left)}` : null
  }
  function enter() {
    if (sail.aboard()) {
      const out = sail.leave()
      if (typeof out !== 'string') company.ride(null)
      if (typeof out === 'string') return note(out, 'fly')
      Object.assign(w, { x: out.x, z: out.z, y: 0, vx: 0, vy: 0, vz: 0, grounded: true })
      ;[height, yaw, pitch, facing] = [0, out.yaw, 0.04, out.yaw]
      behind = false
      setHud({ flight: null })
    } else if (!driving && sail.near(w.x, w.y, w.z)) {
      if (!running()) return tryShip()
      sail.board()
      ghost = 0
      behind = true
      if (coursePlanned()) note(`Course set for ${body(coursePlanned()!).name}. Climb until the sky turns black, and the ship goes there by itself`, 'fly')
      else if (!purse().feats.flown) note('W to fly, W twice to rush, Space up, Shift down. Keep climbing and you leave the earth', 'fly')
      feat('flown', 1)
    } else if (!driving && company.nearShip(w.x, w.y, w.z)) {
      const pilot = company.nearShip(w.x, w.y, w.z)!
      company.ride(pilot.id)
      sail.join(company.seat(), leadOf()!, pilot.who)
      ghost = 0
      behind = true
      note(`You ride along with ${pilot.name}. Look around as you like; X to get out on the ground`, 'fly')
      feat('flown', 1)
    } else if (driving) {
      // still rolling: first it stops, and then one gets out
      if (Math.abs(pace(driving.car)) > 9 || driving.car.air > 0.1) return void (wantsOut = true)
      wantsOut = false
      const c = driving.car
      const [x, z] = besides(c, isOpen)
      Object.assign(w, { x, z, y: c.y, vx: 0, vz: 0, vy: 0, grounded: true })
      c.vx = c.vz = 0
      height = w.y
      yaw = c.yaw
      rig?.root.removeFromParent()
      driving.group.visible = !(driving.away = false)
      driving = rig = null
      behind = false
      setHud({ driving: null })
    } else {
      const own = nearest()
      const car = own ? null : traffic.take(w.x, w.z, 11)
      if (!own && !car) return
      if (waits()) return sound.click(), note(`${waits()}. Nobody goes anywhere before that`, 'story')
      sit(own ?? hood.park(car!))
    }
    sound.door()
    others()
  }
  /** Where the ship goes that one rides along in. */
  function leadOf(): Lead | null {
    const o = company.lead()
    return o && { ship: o.here.ship, out: o.here.out, age: ageOf(o) }
  }
  let warned = false
  /** Tells whoever flies home with somebody who may not know where that is, before they are there. Says whether they have been told. */
  function guests(x: number, z: number) {
    const [with_, home] = [sail.aboard() && !sail.seat() ? company.riders().filter((o) => !housemate(o.who, myself()?.id)) : [], hood.home()]
    const there = (sail.homing() && !sail.goal()) || Math.hypot(home.x - x, home.z - z) < 3000
    if (!with_.length || !there) return false
    if (!warned) note(`${new Intl.ListFormat('en').format(with_.map((o) => o.name))} will see where you live if you land at home`, 'guests')
    return true
  }
  /** For whoever rides along: the seat they have, or the wheel once the pilot is gone. */
  function guest(): Lead | null {
    if (!sail.seat()) return null
    const lead = leadOf()
    if (lead) return sail.seat(company.seat()), lead
    sail.seat(0)
    note('The pilot is gone. You have the wheel', 'fly')
    return null
  }
  function sit(p: Parked) {
    driving = p
    behind = true
    p.car.spare = 0
    p.group.visible = !(p.away = true)
    rig = hood.rig(p.car)
    hood.keep(p.car.key)
    aside = 0
    pitch = -0.12
  }
  const home = saved?.seat && [...hood.cars.values()].find((p) => p.car.key === saved.seat)
  if (home) sit(home)
  /** Whether something on the wall or a shelf does anything when it is pressed. What doesn't is nothing to point at. */
  const handy = (id: string) => { const d = DEVICES.find((o) => o.id === works(id)); return isDoor(id) || (!!d && byHand(d)) }
  let tries = 0
  /** Uses something, and is heard doing it. */
  function touch(id: string, show: boolean) {
    const kind = DEVICES.find((d) => d.id === works(id))?.kind
    if (jammed(id)) sound.rattle(), note(JAMMED[tries++ % JAMMED.length], 'use')
    else if (!show) (isDoor(id) ? sound.door : kind === 'cover' ? sound.garage : sound.click)()
    use(id, show)
  }
  /** The opener on the sun visor: for the garage door that is closest. */
  function remote() {
    const { x, z } = hood.home()
    const far = (at: number[]) => Math.hypot(at[0] + x - w.x, at[1] + z - w.z)
    const door = DEVICES.filter((d) => d.kind === 'cover').sort((a, b) => far(a.at) - far(b.at))[0]
    if (door && far(door.at) < REMOTE) touch(door.id, false)
  }
  const grab = () => takeMouse(canvas, () => !hud().over)
  let binned = false
  const ballAt = () => toys.ball.y > -900 && !!lookedAt({ x: w.x, y: height + eyes(), z: w.z, yaw, pitch, afoot: !driving && !ghost }, [{ x: toys.ball.x, y: toys.ball.y, z: toys.ball.z, mid: 0.6 }], 7, undefined, 0.9)
  function pickUp() {
    toys.lay(null)
    holdBall(true)
    sound.step(true, false)
  }
  /** Throws the ball the way one looks, if one has it. */
  function toss() {
    if (!tools().ball) return ballAt() ? pickUp() : note(binned ? 'You threw it away' : 'The ball is somewhere in the backyard', 'ball')
    holdBall(false)
    const [a, b] = [behind ? pitch + 0.12 : pitch, 46]
    toys.throw(w.x - Math.sin(yaw) * 1.6 + Math.cos(yaw) * 0.6, height + eyes() - 0.4, w.z - Math.cos(yaw) * 1.6 - Math.sin(yaw) * 0.6, -Math.sin(yaw) * Math.cos(a) * b, Math.sin(a) * b + 9, -Math.cos(yaw) * Math.cos(a) * b)
    toys.ball.time = 0
    sound.step(false, true)
  }
  function stroke(which: 'dog' | 'cat') {
    pets.pet()
    if (which === 'dog') sound.bark()
    else sound.purr()
    note(which === 'dog' ? 'Good dog.' : 'Purrs.', 'pet')
  }
  /** Opens where one stands in the game on Google Maps, in a tab of its own. Only ever on a press of the key: the browser goes there, and our server never does. */
  function maps() {
    const stand = hood.stand()
    if (!stand) return
    const at = earthAt(stand, ...hood.over(w.x, w.z))
    held.clear(), letGo()
    window.open(`https://www.google.com/maps/search/?api=1&query=${at.lat.toFixed(6)}%2C${at.lon.toFixed(6)}`, '_blank', 'noopener,noreferrer')
  }
  let heard_ = -999
  const act = (code: string): void => {
    if (answer(code)) return void (heard_ = performance.now())
    if (code === 'KeyI') return maps()
    // E gets in, and X gets up from whatever one sits in
    if (code === 'KeyX' && (driving || sail.aboard())) code = 'Ride'
    // one press too many at the end of a talk is not meant for the car next to it
    if (code === 'KeyE' && performance.now() - heard_ < 700) return
    if (sail.seat() && /Key[HWEQXBCRJ]|Space/.test(code)) return
    if (sail.aboard() && code === 'KeyH') return note((sail.homing() ? sail.homing(false) : (sail.fly(null), true)) ? 'Going home. Steer to take over' : 'You have the wheel', 'fly')
    if (sail.aboard() && code === 'KeyE') {
      if (sail.low()) return setDown()
      if (sail.state.gap <= 0.6) return enter()
      return note('Too high to land. Go down first', 'fly')
    }
    if (sail.aboard() && /Key[QXBCRJ]/.test(code)) return
    if (code === 'Backspace') return void (sail.aboard() ? owns('goose') && hoot('goose') : !driving && !ghost && !seated() && perks.key(code))
    if (!driving && !ghost && stops.key(code)) return held.clear()
    if (!driving && !ghost && /^Digit\d$/.test(code)) return choose((+code.slice(5) + 9) % 10)
    // whoever puts a cup down at a till does it to order
    if (!driving && !ghost && sipping() && sips.key(code)) return code === 'KeyQ' && stores.sells() ? void stores.key('KeyE') : undefined
    if (code === 'KeyE' && !driving && !ghost && !sips.full() && stores.ready()) {
      const it = stores.pick()
      if (it) return sips.take(it.is, it.from, it.turn)
    }
    if (code === 'KeyE' && !driving && !ghost && chores.heap() && rake.press(true)) return void rake.press(false)
    if (!driving && !ghost && ((lab.laying() && lab.key(code, { x: w.x, y: height + eyes(), z: w.z, yaw, pitch, afoot: true })) || mail.key(code) || stores.key(code) || chores.key(code) || taps.key(code) || doorstep.key(code) || decor.key(code) || monuments.key(code) || steps.key(code) || season.key(code) || lab.key(code, { x: w.x, y: height + eyes(), z: w.z, yaw, pitch, afoot: true }))) return held.clear()
    if (!driving && !ghost && !(aimed && (code === 'KeyE' || code === 'KeyQ')) && home_.key(code)) return
    if (!driving && !ghost && !(aimed && (code === 'KeyE' || code === 'KeyQ')) && garden.key(code)) return held.clear()
    if (!aimed && !driving && !ghost && !pet && sips.key(code)) return
    if (code === 'KeyE' && !aimed && !driving && !ghost && ballAt()) return pickUp()
    if (code === 'KeyE' || code === 'KeyQ') return aimed ? touch(aimed, code === 'KeyQ') : driving ? remote() : pet ? stroke(pet) : enter()
    if ((code === 'KeyW' || code === 'Space') && !driving) {
      const now = performance.now()
      const twice = now - tapped[code] < 300
      tapped[code] = twice ? 0 : now
      if (twice && code === 'Space' && god()) return act('KeyX')
      if (twice && code === 'KeyW' && (ghost || sail.aboard())) dash = 0.01
      return
    }
    if (code === 'KeyX') {
      if (!god()) return
      ghost = ghost ? 0 : pace_
      Object.assign(w, { vx: 0, vy: 0, vz: 0, grounded: false })
      carried = lift(w.x, w.z)
      return note(ghost ? 'Flying: Space up, Shift down, W twice to go fast, the wheel for speed. X or Space twice to land' : 'Back on your feet', 'fly')
    }
    if (code === 'KeyT') return driving ? undefined : toss()
    if (code === 'KeyH') {
      if (driving || sail.aboard()) return
      sound.whistle()
      if (!story().pets.includes('dog')) return note('Nobody comes. You would need a dog for that', 'pet')
      const along = pets.call(w.x, w.z)
      return note(along ? 'Here, boy! He comes along until you press H again.' : 'Off he goes, back to the yard.', 'pet')
    }
    const page = PAGES[code]
    if (page) return void (setHud({ over: page }), held.clear(), letGo())
    if (code === 'KeyR' && driving) {
      const station = wishes().station + 1 >= STATIONS.length ? -1 : wishes().station + 1
      wish({ station })
      return note(station < 0 ? 'Radio off' : STATIONS[station].name, 'radio')
    }
    if (code === 'KeyP') {
      told_ = !told_
      return note(told_ ? 'Every lot in a color of its own' : 'Lots uncolored', 'lots')
    }
    if (code === 'KeyJ') {
      if (!purse().jetpack) return
      jetpack = !jetpack
      return note(jetpack ? 'Jetpack on: Space goes up, Shift goes down' : 'Jetpack off', 'jetpack')
    }
    if (code === 'Ride') {
      if (!driving && !nearest() && !sail.aboard() && !sail.near(w.x, w.y, w.z) && !company.nearShip(w.x, w.y, w.z) && !traffic.within(w.x, w.z, 11)) return note('No car close enough to get in', 'drive')
      return enter()
    }
    if (code === 'KeyU') return game.call()
    if (code === 'KeyV') return void (behind = !behind)
    if (code === 'KeyF') return sound.click(), void (driving ? (beams = !beams) : (torch = !torch))
  }
  const keydown = (e: KeyboardEvent) => {
    if (trip) return
    const on = e.target instanceof HTMLElement ? e.target : null
    if (theirs(e)) return
    sound.wake()
    if (tillKey(e)) return
    if (e.code === 'Escape') {
      // held a little too long, it is still the same one step
      if (e.repeat || stepBack()) return
      if (hud().over) {
        setHud({ over: null })
        grab()
      } else onStop()
      return
    }
    // the key that opened a page closes it again
    if (!e.repeat && hud().over && (PAGES[e.code] === hud().over || (e.code === 'KeyM' && hud().over === 'stars'))) {
      setHud({ over: null })
      grab()
      return
    }
    if (hud().over) return
    // while something plays by itself there is only one key
    if (watching()) return void (presses(e.code) || e.code === 'Space' && (held.add(e.code), e.preventDefault(), e.stopImmediatePropagation()))
    if (hud().talk && e.code === 'Enter') return void answer('KeyE')
    if (e.code === 'KeyH' && driving) return sound.horn(true)
    if (!e.repeat && (!e.ctrlKey || MOVES.includes(e.code))) act(e.code)
    // sliders keep their arrows, and buttons on the card their space bar
    if (on?.closest('.card') && /Arrow|Space/.test(e.code)) return
    if (!MOVES.includes(e.code)) return
    held.add(e.code)
    // keep the arrows and the space bar from changing floors, scrolling, or pressing a button
    e.preventDefault()
    e.stopImmediatePropagation()
  }
  const keyup = (e: KeyboardEvent) => {
    if (trip) return
    held.delete(e.code)
    if (e.code === 'Space') spent = false
    if (e.code === 'KeyH') sound.horn(false)
    if (e.code === 'KeyE') stores.lets(true)
  }
  const drop = () => {
    held.clear()
    spent = false
    sound.horn(false)
  }
  // the pointer is captured where the page may do that; elsewhere, drag to look
  let drag: PointerEvent | null = null
  let far = 0
  let usual = 0 // how large the steps of the mouse have been
  /** The left thumb on a touch screen: where it went down, and how far it is from there. */
  let thumb: Thumb | null = null
  let lifted = -Infinity // when it was there last
  /** How firmly the ship flies where it was sent. */
  let held_ = grip()
  const locked = () => document.pointerLockElement === canvas || padded()
  const look = (dx: number, dy: number, rate: number) => {
    if (watching()) return
    const { mouse, upside } = wishes()
    if (sail.aboard()) {
      const [a, b] = [-dx * rate * mouse, -dy * rate * mouse * (upside ? -1 : 1)]
      if (!sail.homing() || sail.seat()) return sail.look(a, b)
      // a bump of the mouse doesn't take the wheel away from the ship
      if (!shove(held_, a, b)) return sail.look(a * GIVE, b * GIVE)
      sail.homing(false)
      note('You have the wheel', 'fly')
      return sail.look(a, b)
    }
    if (driving) aside -= dx * rate * mouse
    else yaw -= dx * rate * mouse
    pitch = Math.max(-1.5, Math.min(1.5, pitch - dy * rate * mouse * (upside ? -1 : 1)))
  }
  /** Something close by that one can put one's hand on. */
  const wants_ = () => (lab.laying() ? lab.hint() : null) ?? stops.hint() ?? mail.hint() ?? (sipping() ? sips.hint(stores.sells()) : null) ?? stores.hint() ?? chores.hint() ?? taps.hint() ?? doorstep.hint() ?? decor.hint() ?? monuments.hint() ?? steps.hint() ?? season.hint() ?? hatch.hint() ?? lab.hint() ?? garden.hint() ?? home_.hint()
  const down = (e: PointerEvent) => {
    if (trip) return
    sound.wake()
    if (locked() && watching()) return void presses('KeyE')
    if (locked() && !driving && !ghost && !sail.aboard() && (hud().talk || hud().letter)) return act('KeyE')
    if (locked() && !driving && !sail.aboard() && tools().hand === 'portalgun' && e.button === 2) return turnDial()
    if (locked() && ghost && !driving && tools().hand === 'portalgun') return void click()
    if (locked() && !driving && !ghost && !sail.aboard() && (lab.laying() || decor.laying() || ((!wants_() || chores.heap()) && click()))) return lab.laying() || decor.laying() ? act('KeyE') : undefined
    if (locked() && !aimed && !driving && !ghost && wants_()) return act('KeyE')
    if (locked() && sail.aboard()) return sail.seat() ? undefined : e.button === 2 ? void (gate.turn() && (held.clear(), letGo())) : e.button === 0 ? gate.click(sail.state.gap) : undefined
    if (locked()) return aimed ? touch(aimed, false) : pet ? stroke(pet) : near ? enter() : undefined
    canvas.setPointerCapture(e.pointerId)
    if (e.pointerType === 'touch' && (!thumb || e.isPrimary) && e.clientX < innerWidth * WALKS) return void (thumb = thumbOn(e.pointerId, e.clientX, e.clientY, performance.now() - lifted))
    drag = e
    far = 0
  }
  const move = (e: PointerEvent) => {
    if (trip) return
    if (locked()) {
      const step = Math.hypot(e.movementX, e.movementY)
      if (!jerk(step, usual)) look(e.movementX, e.movementY, 0.0022)
      usual += (Math.min(step, 400) - usual) * 0.2
    }
    else if (thumb?.id === e.pointerId) pushed(thumb, e.clientX, e.clientY)
    else if (drag?.pointerId === e.pointerId) {
      far += Math.hypot(e.clientX - drag.clientX, e.clientY - drag.clientY)
      // on foot one drags the world along, and at the wheel one steers
      look(e.clientX - drag.clientX, e.clientY - drag.clientY, sail.aboard() && !sail.seat() ? 0.004 : -0.004)
      drag = e
    }
  }
  const up = (e: PointerEvent) => {
    golf.press(false)
    stores.lets()
    rake.press(false)
    if (thumb?.id === e.pointerId) [thumb, lifted] = [null, performance.now()]
    if (drag?.pointerId !== e.pointerId) return
    if (e.type === 'pointerup' && far < 5 && e.pointerType === 'mouse') grab()
    drag = null
  }
  // Escape takes the pointer back without a key press ever arriving; that is when the menu opens
  const caught = () => {
    if (trip) return
    setHud({ caught: locked() })
    if (locked()) return void wasMeant()
    drop()
    if (!wasMeant() && !hud().over && !hud().typing) setHud({ over: 'menu' })
  }
  const letGoOfKeys = hold(() => !hud().over)
  addEventListener('keydown', keydown, true)
  addEventListener('keyup', keyup, true)
  addEventListener('blur', drop)
  document.addEventListener('pointerlockchange', caught)
  canvas.addEventListener('pointerdown', down)
  canvas.addEventListener('pointermove', move)
  canvas.addEventListener('pointerup', up)
  canvas.addEventListener('pointercancel', up)
  if (navigator.userActivation?.isActive) {
    sound.wake()
    if (matchMedia('(hover: hover)').matches) grab()
  }

  /** Puts the camera some feet behind a spot, or closer where a wall is in between. */
  function follow(x: number, y: number, z: number, a: number, b: number, back: number) {
    const [dx, dy, dz] = [Math.sin(a) * Math.cos(b), -Math.sin(b), Math.cos(a) * Math.cos(b)]
    let r = 0
    while (r < back && air(x + dx * (r + 0.5), y + dy * (r + 0.5), z + dz * (r + 0.5), isOpen)) r = Math.min(back, r + 0.3)
    // quickly out of a wall, and gently back again
    room = r < room ? r : room + (r - room) * (1 - Math.exp(-5 * lapse))
    v.eyes.position.set(x + dx * room, Math.max(y < 1 ? y - 2 : 0.6, y + dy * room), z + dz * room)
    v.eyes.rotation.set(b, a, 0)
  }
  /** Whether one looks at some part of a car, with no wall in between. u, z: where one stands, as seen from it. */
  function sees(c: Car, u: number, z: number): boolean {
    const [i, k] = [Math.max(-c.w / 2, Math.min(c.w / 2, u)), Math.max(-c.d / 2, Math.min(c.d / 2, z))]
    const at = (p: Point) => { const [x, y] = turned(c.x, c.z, degreesOf(c.yaw), p); return [x - w.x, y - w.z, Math.hypot(x - w.x, y - w.z)] }
    const corners: Point[] = [[0, 0], [i, k], ...[-1, 1].flatMap((m) => [-1, 1].map((n): Point => [(m * c.w) / 2, (n * c.d) / 2]))]
    if (!corners.some((p) => { const [dx, dz, far] = at(p); return far < 0.5 || (-dx * Math.sin(yaw) - dz * Math.cos(yaw)) / far > 0.75 })) return false
    const [dx, dz, far] = at([i, k])
    for (let m = 0.4; m < far - 0.5; m += 0.4) if (!air(w.x + (dx / far) * m, w.y + 3.5, w.z + (dz / far) * m, isOpen)) return false
    return true
  }
  function nearest(): Parked | null {
    let [best, far]: [Parked | null, number] = [null, CAR]
    for (const p of hood.cars.values()) {
      const c = p.car
      if (Math.abs(c.x - w.x) > 14 || Math.abs(c.z - w.z) > 14 || Math.abs(c.y - w.y) > 3) continue
      const [u, z] = turned(0, 0, -degreesOf(c.yaw), [w.x - c.x, w.z - c.z])
      const off = Math.max(Math.abs(u) - c.w / 2, Math.abs(z) - c.d / 2)
      if (off < far && sees(c, u, z)) [best, far] = [p, off]
    }
    return best
  }

  let kept_ = ''
  const keep = (to: Saved) => {
    const now = JSON.stringify(to)
    // whoever stands still has nothing to say, or the server would hear of it all day
    if (now !== kept_) save(WALKER, to, localStorage)
    kept_ = now
  }
  /** Where on the earth one was last, for as long as one is off it. */
  let leftAt: Saved | null = null
  function remember() {
    if (trip) {
      const away = trip.whereabouts()
      if (away && leftAt) keep({ ...leftAt, out: away })
      return
    }
    // a car from the street is not there the next time
    const air = sail.aloft() ?? undefined
    // a guest wakes up next to the ship they rode along in
    const beside = sail.aboard() && !air
    keep(leftAt = { at: hood.where(w.x + (beside ? 13 : 0), w.z), w: sail.aboard() ? { ...w, x: w.x + (beside ? 13 : 0), y: 0, vx: 0, vy: 0, vz: 0 } : w, air, ghost: ghost || undefined, yaw: driving?.car.yaw ?? yaw, pitch, seat: driving && mine.includes(driving.car) ? driving.car.key : undefined })
    for (const c of mine) if ((left[c.key] && !comeback.comes(c)) || driving?.car === c) left[c.key] = { at: hood.where(c.x, c.z), y: c.y, yaw: c.yaw, kind: c.kind as Ride | undefined }
    save(CARS, left)
  }
  /** For what plays by itself: where one stands, and being put down again. What the land adds comes on top of both. */
  const host = {
    stood: () => (trip || driving || ghost || sail.aboard() || home_.seat() || stores.seat() || !w.grounded ? null : stops.seat() ? { x: stops.seat()!.x, y: stops.seat()!.y - 2.75 * (wishes().tall / 5.8) + eyes(), z: stops.seat()!.z, yaw, pitch } : { x: w.x, y: w.y + eyes(), z: w.z, yaw, pitch }),
    put: (at: Stood) => { if (!stops.seat()) Object.assign(w, { x: at.x, y: at.y - eyes(), z: at.z, vx: 0, vy: 0, vz: 0 }); [yaw, pitch] = [at.yaw, at.pitch] },
  }
  hostedBy(host)
  const unfilm = filmTwelve(sound)
  let last = performance.now()
  let count = 0
  /** Where one stood when somebody began to talk. */
  let spoke: { e: number; s: number } | null = null
  const rhythm = startPace({ worth: LADDER.map((l) => l.worth), at: lastStep(), go: setStep })
  let ranges = '' // where the mountains on the horizon were last asked for
  const loadedAt = { x: NaN, z: NaN }
  let sway = yaw
  let walked = 0
  let gone = 0
  let stepping = 0
  /** How far behind the camera is, and how high the land lies under it. */
  let room = 0
  /** How long the picture before this one stood, in seconds. */
  let lapse = 0
  let rise = NaN
  let speedBefore = 0
  /** How far a car is squashed, and how fast that changes: it wobbles back into shape. */
  const jelly = { at: 0, v: 0 }
  let smoke = 0
  let fell = 0
  /** The knees give in after a fall: how far, and how long ago. */
  const knees = { deep: 0, ago: 1 }
  let honk = 0
  let fov = 0
  let frame = requestAnimationFrame(function step(now) {
    frame = requestAnimationFrame(step)
    const seconds = (lapse = Math.max(0, Math.min(0.1, (now - last) / 1000)))
    if (now - last < 400 && !document.hidden) rhythm(now - last)
    lately = now - last
    last = now
    if (trip) return
    if (hood.cars.size + 100 * (shipThere() ?? -1) !== parkedCars) {
      parkedCars = hood.cars.size + 100 * (shipThere() ?? -1)
      others()
    }
    const g = stick(driving ? 'car' : sail.aboard() ? 'ship' : hud().lift ? 'air' : 'foot', canvas, seconds, driving || ghost ? null : stops.takes())
    if (g.look[0] || g.look[1]) look(...g.look, 1)
    const stopped = hud().over !== null || travelling()
    const played = !!film
    film = roll(stopped ? 0 : seconds, !!has('Space'))
    if (played && !film && held.has('Space')) spent = true
    // whoever watches something stands still, and the world goes on
    const halt = stopped || !!film
    if (wantsOut && driving && !halt && Math.abs(pace(driving.car)) <= 9) enter()
    const ahead = halt ? 0 : Math.max(-1, Math.min(1, has('KeyW', 'ArrowUp') - has('KeyS', 'ArrowDown') + (thumb?.forward ?? 0) + g.forward))
    const side = halt ? 0 : Math.max(-1, Math.min(1, has('KeyD', 'ArrowRight') - has('KeyA', 'ArrowLeft') + (thumb?.right ?? 0) + g.right))
    // whoever swings a bowling ball stands still, and curls it
    const swings = stores.swings(side)
    const [right, forward] = swings ? [0, 0] : [side, ahead]
    jolt = 0
    const jump = !halt && (!!has('Space') )
    tillWalk(forward, right, seconds)
    if ((forward || right || jump) && stops.seat()) { const by = stops.rise(); if (by) [w.x, w.z] = by, w.y += 1 }
    if ((forward || right || jump) && stores.seat()) { const by = stores.rise(); if (by) [w.x, w.z] = by }
    if (myself()?.looks && myself()!.looks !== looks) {
      const old = person
      looks = myself()!.looks!
      person = buildPerson(paper, looks)
      person.root.position.copy(old.root.position)
      person.root.rotation.copy(old.root.rotation)
      person.root.visible = old.root.visible
      v.scene.add(person.root)
      old.root.removeFromParent()
      old.dispose()
    }
    const { x: hx, z: hz } = hood.home()
    const aloft = sail.aboard()
    const indoors = !driving && !aloft && w.y > -20 && (inMine(w.x, w.z) || hood.within(w.x, w.z) || !!stores.within(w.x, w.z) || stops.within())
    const raining = outside === 'rain'
    const live = staged(myself()?.dev).weather === 'auto'
    const hard = live && real ? real.hard : 0.8
    let [x, z] = [w.x, w.z]
    model.seenFrom(Math.hypot(v.eyes.position.x - hx, v.eyes.position.z - hz) - 40)
    let shadows = [model, ...hood.models()].map((m) => m.tick(seconds)).some(Boolean)
    shineIn(model.root.visible ? model.lamplit : null, model.root)
    const { sound: loud, volume, music, station, view: usual, nod } = wishes()
    sound.set(station, loud ? volume : 0, music)
    let wide = usual
    let slide = 0
    let jet = 0
    if (aloft) {
      // it gains speed for as long as the map keeps up with it
      dash = (has('KeyW', 'ArrowUp') && dash) || rushes(thumb) ? Math.max(0.01, dash + (halt ? 0 : seconds * Math.min(1, Math.max(-1, (sail.far() - 0.45) * 4)))) : 0
      if (sail.homing()) steadied(held_, seconds)
      else if (held_.time) held_ = grip()
      if ((forward || right || jump || has('ShiftLeft', 'ShiftRight', 'ControlLeft')) && held_.time > GRACE) sail.homing(false)
      if (forward || right || jump || has('ShiftLeft', 'ShiftRight', 'ControlLeft')) sail.settle(null)
      const stick_ = sail.homing() && !halt && !sail.seat() ? sail.pilot(seconds) : { forward, right, up: halt ? 0 : +jump - has('ShiftLeft', 'ShiftRight', 'ControlLeft'), boost: dash }
      const lead = guest()
      const off = sail.steer(stick_, halt && !lead ? 0 : seconds, lead, launch)
      if (off) return leaveEarth({ space: 'earth', ship: { ...off, keys: [...held], thumb, boost: !!dash, homing: sail.homing() } })
      const quick = sail.eyes(behind, seconds)
      const s = sail.state
      Object.assign(w, { x: s.x, z: s.z, y: s.gap, vx: s.v.x, vy: s.v.y, vz: s.v.z, grounded: false })
      ;[yaw, pitch, height, fell, sway] = [s.yaw, s.pitch, s.gap, 0, s.yaw]
      wide += Math.min(26, quick * (dash ? 15 : 5))
      person.root.visible = cab.root.visible = false
      effects.skid(null)
    } else if (driving) {
      const c: Car = driving.car
      const spec = specOf(c)
      if (wantsOut && (halt || Math.abs(forward) > 0.2)) wantsOut = false
      if (!halt || Math.abs(pace(c)) > 1 || c.air) drive(c, { gas: wantsOut ? -Math.sign(pace(c)) : forward, steer: right, hand: jump, hold: 1 - (raining ? 0.2 : 0) - weather.lying() * 0.38, hill: climb(c.x, c.z, c.yaw) }, seconds, isOpen)
      flown = c.air || flown
      if (!c.air && flown) {
        if (flown > 0.35) {
          sound.thump(6 + flown * 10)
          effects.dust(c.x, c.y, c.z, Math.min(2, 0.5 + flown), c.vx * 0.4, c.vz * 0.4)
          jelly.v -= Math.min(5, 2 + flown * 3)
          if (flown > 0.8) effects.word('land', c.x, c.y + 4, c.z, Math.min(1.5, 0.6 + flown / 3))
        }
        flown = 0
      }
      hood.settle(c.key)
      ;[x, z] = [c.x, c.z]
      const speed = pace(c)
      const seen = between(c) // where it is drawn
      rig?.pose(seen, seconds, speed)
      slide = Math.abs(c.vz * -Math.sin(c.yaw) - c.vx * -Math.cos(c.yaw)) + (jump ? Math.abs(speed) * 0.5 : 0)
      const lost = Math.abs(speedBefore) - Math.abs(speed)
      if (lost > 5 + 60 * seconds) {
        sound.thump(lost)
        rumble(lost / 60, 160)
        jolt = lost
        const way = Math.sign(speedBefore) * (c.d / 2 + 0.5)
        effects.pow(c.x - Math.sin(c.yaw) * way, c.y + 2.4, c.z - Math.cos(c.yaw) * way, Math.min(2, lost / 25))
        if (lost > 14) effects.word(lost > 45 ? 'crash' : 'bump', c.x - Math.sin(c.yaw) * way, c.y + 5, c.z - Math.cos(c.yaw) * way, Math.min(1.6, 0.7 + lost / 60))
        jelly.v += Math.min(5, lost * 0.12)
      }
      jelly.v += (-jelly.at * 190 - jelly.v * 9) * seconds
      jelly.at = Math.max(-0.3, Math.min(0.3, jelly.at + jelly.v * seconds))
      rig?.root.scale.set(1 - jelly.at * 0.5, 1 + jelly.at, 1 - jelly.at * 0.5)
      // rubber on the road, and smoke off it
      const skids = !c.air && slide > 9
      const wheel = (u: number, d: number): Point => [c.x + Math.cos(c.yaw) * u - Math.sin(c.yaw) * d, c.z - Math.sin(c.yaw) * u - Math.cos(c.yaw) * d]
      const rear = spec.bike ? [wheel(0, -spec.base / 2)] : [wheel(-c.w * 0.42, -spec.base / 2), wheel(c.w * 0.42, -spec.base / 2)]
      effects.skid(skids && c.y < 0.5 ? rear : null)
      if (!halt && (smoke -= seconds) < 0) {
        const start = forward > 0 && Math.abs(speed) < 12
        if (skids) for (const [a, b] of rear) effects.puff(a, c.y + 0.5, b, 1.7 + slide * 0.03, c.vx * 0.15, 2, c.vz * 0.15)
        else if (start && !c.air) effects.puff(...((q) => [q[0], c.y + 1, q[1]] as const)(wheel(-c.w * 0.3, -c.d / 2 - 0.4)), 0.9, Math.sin(c.yaw) * 5, 1.5, Math.cos(c.yaw) * 5)
        smoke = skids ? 0.05 : 0.11
      }
      speedBefore = speed
      wide += Math.min(14, Math.max(0, Math.abs(speed) - 15) * 0.28)
      if (Math.abs(speed) > 6) aside *= Math.exp(-1.2 * seconds) // looks ahead again
      sway = turnTo(sway, seen.yaw, 1 - Math.exp(-5 * seconds))
      // one sits in a car, but on a motorbike, and up in a truck
      const open = rideOf(c.kind).bike || c.kind === 'cart'
      const seat = rideOf(c.kind).bike ? 0 : c.kind === 'cart' ? 0.9 : SEAT
      if (rig) rig.root.visible = behind || open
      cab.root.visible = !behind && !open
      cab.root.position.set(seen.x - Math.sin(seen.yaw) * spec.ahead, seen.y + spec.eye - 4.15, seen.z - Math.cos(seen.yaw) * spec.ahead)
      cab.root.rotation.y = seen.yaw
      if (cab.root.visible) cab.of(c, hood.colorOf(c))
      cab.steer(c.steer)
      if (behind) follow(seen.x, seen.y + Math.max(6, c.h + 1), seen.z, sway + aside, pitch, spec.back + Math.abs(speed) * 0.08)
      else {
        v.eyes.position.set(seen.x - Math.cos(seen.yaw) * seat - Math.sin(seen.yaw) * spec.ahead, seen.y + spec.eye, seen.z + Math.sin(seen.yaw) * seat - Math.cos(seen.yaw) * spec.ahead)
        v.eyes.rotation.set(pitch + 0.08 + seen.pitch * 0.6, seen.yaw + aside, 0)
      }
      light.position.set(seen.x - Math.sin(seen.yaw) * 6, seen.y + 2.6, seen.z - Math.cos(seen.yaw) * 6)
      light.target.position.set(seen.x - Math.sin(seen.yaw) * 60, seen.y - 1, seen.z - Math.cos(seen.yaw) * 60)
      person.root.visible = behind && open
      if (open) {
        const [high, back] = spec.seat!
        const low = high - 2.3 // its hips are at 2.5
        person.root.position.set(seen.x - Math.cos(seen.yaw) * seat + Math.sin(seen.yaw) * back, seen.y + low, seen.z + Math.sin(seen.yaw) * seat + Math.cos(seen.yaw) * back)
        // whoever rides leans along with it
        person.root.rotation.order = 'YXZ'
        person.root.rotation.set(seen.pitch, seen.yaw, leanOf(seen, speed))
        person.sit()
      }
      ;[w.x, w.y, w.z] = [c.x, c.y, c.z]
    } else {
      const run = !!has('ShiftLeft', 'ShiftRight') || (!!thumb && Math.hypot(thumb.right, thumb.forward) > 0.98)
      const flying = jetpack && purse().jetpack
      if (ghost) {
        const flat = Math.cos(pitch)
        // flat out it is six times as fast, and it keeps on gaining
        dash = (dash || rushes(thumb)) && forward > 0 ? dash + seconds : 0
        const rush = Math.min(2400, ghost * (dash ? 6 * Math.min(2.5, 1 + dash * 0.25) : 1))
        const [vx, vy, vz] = [(-Math.sin(yaw) * flat * forward + Math.cos(yaw) * right) * rush, (Math.sin(pitch) * forward + (halt ? 0 : +jump - has('ShiftLeft', 'ShiftRight', 'ControlLeft'))) * Math.min(rush, ghost * 2), (-Math.cos(yaw) * flat * forward - Math.sin(yaw) * right) * rush]
        const k = 1 - Math.exp(-9 * seconds)
        for (const [n, v] of [['vx', vx], ['vy', vy], ['vz', vz]] as const) w[n] += (v - w[n]) * k
        const [nx, nz] = [w.x + w.vx * seconds, w.z + w.vz * seconds]
        // walls are nothing to somebody like that, but floors and ceilings are. Whoever leaves a cellar through its wall comes up outside
        const low = support(nx, nz, w.y)
        const y = Math.max(low > -Infinity ? low : 0, Math.min(15_000, Math.max(w.y, upTo(w.x, w.z, w.y)), w.y + w.vy * seconds))
        Object.assign(w, { x: nx, y, z: nz, grounded: false })
        fell = 0
      } else if (seated()) {
        const s = seated()!
        Object.assign(w, { vx: 0, vy: 0, vz: 0, grounded: true }, stops.seat() && { x: s.x, z: s.z })
        settled ??= { yaw: true }
        if (settled.yaw) {
          yaw = turnTo(yaw, s.yaw, 1 - Math.exp(-7 * seconds))
          // at a bar one looks at the bar
          const look_ = (s as { look?: number }).look
          const nod = look_ === undefined ? 0 : look_ - pitch
          pitch += nod * (1 - Math.exp(-7 * seconds))
          if (Math.abs(Math.atan2(Math.sin(s.yaw - yaw), Math.cos(s.yaw - yaw))) < 0.02 && Math.abs(nod) < 0.02) settled.yaw = false
        }
      } else {
        const again_ = perks.rewind(halt ? 0 : seconds)
        const was = { vy: w.vy, grounded: w.grounded }
        if (again_) { Object.assign(w, { x: again_.x, y: again_.y, z: again_.z, vx: 0, vy: 0, vz: 0, grounded: true }); height = again_.y; facing = again_.facing; fell = 0 }
        else {
          const sea = flying ? null : stops.wet(w.x, w.z, w.y)
          // out of breath one is taken to the air, whatever one had in mind
          const up = sea?.out ? { forward: +!!sea.air, right: 0, yaw: sea.air ? Math.atan2(w.x - sea.air[0], w.z - sea.air[1]) : yaw, run: true, jump: !sea.air } : null
          walk(w, { forward, right, yaw, run, jump, fly: flying ? jetted.pack : null, down: jetted.down(!halt && !!has('ShiftLeft', 'ShiftRight'), flying && !w.grounded), light: working('moonjar'), sees: true, swim: sea && { top: sea.top, pitch: up ? 0 : pitch }, ...up }, seconds, isOpen)
          swimming = !!sea && swims(w, sea.top)
          const below = swimming && w.y + eyes() < sea!.top
          if (below !== sunk) sunk = below, sound.splash(), splash(w.x, w.z, 2)
          if (!swimming) perks.bend(w, was, { jump, run, jet: flying && jump })
          puddles.wade(w, halt ? 0 : seconds, yaw, 32, swimming)
        }
      }
      // whoever ends up under the world, where there is nothing to stand on, is put back on top of it
      if (w.y < -60) Object.assign(w, { y: 1, vx: 0, vy: 0, vz: 0 })
      const down = seated()
      if (!down) settled = null
      jet = flying && jump ? 1 : 0
      // stairs are steps to the feet, but the head glides over them
      const seen = down ?? (ghost ? w : between(w))
      height = down ? height + (down.y - 2.75 * (wishes().tall / 5.8) - (down.lie ? 1.6 : 0) - height) * (1 - Math.exp(-6 * seconds)) : w.grounded ? height + (seen.y - height) * (1 - Math.exp(-14 * seconds)) : seen.y
      // and it ducks where the ceiling is low
      const [tall, over] = [(EYES * wishes().tall) / 5.8, down || ghost ? Infinity : headroom(seen.x, seen.z, w.y, 9)]
      const to = Math.min(tall, over)
      ducked = Math.min(ducked, tall)
      ducked += (to - ducked) * (1 - Math.exp(-(to < ducked ? 26 : 9) * seconds))
      // from the body and not from how far it got since the last picture: that jumps between nothing and twice as fast
      const speed = Math.hypot(w.vx, w.vz)
      stepping += ((w.grounded && speed > 1 ? Math.min(1, speed / 6) : 0) - stepping) * (1 - Math.exp(-6 * seconds))
      if (w.grounded) walked += speed * seconds
      if (walked - gone > (speed > 9 ? 4.6 : 2.6)) {
        gone = walked
        sound.step(underfoot(indoors), speed > 9)
        if (!indoors && speed > 9 && w.y < 0.5) effects.puff(w.x + w.vx * 0.02, w.y + 0.25, w.z + w.vz * 0.02, 0.7, -w.vx * 0.1, 1.2, -w.vz * 0.1)
      }
      if (w.grounded) {
        if (fell < -17 && !indoors) effects.dust(w.x, w.y, w.z, Math.min(1.8, -fell / 34))
        if (fell < -12 && !calm.matches) Object.assign(knees, { deep: Math.min(0.85, -fell * 0.018), ago: 0 }), rumble(-fell / 60)
        fell = 0
      } else fell = Math.min(fell, w.vy)
      knees.ago += seconds
      const sag = knees.deep * (knees.ago / 0.09) * Math.exp(1 - knees.ago / 0.09)
      if (jet && (smoke -= seconds) < 0) {
        effects.puff(w.x, w.y + 1.4, w.z, 1.1, w.vx * 0.3, -9, w.vz * 0.3)
        smoke = 0.05
      }
      effects.skid(null)
      wide += ghost ? Math.min(22, speed * 0.03) : Math.min(3, Math.max(0, speed - 9) * 0.5)
      person.root.visible = behind && !down?.eye
      if (behind && !down?.eye) {
        if ((hand.full() || golf.full() || rake.full()) && !down) facing = yaw
        else if (speed > 0.6) facing = turnTo(facing, Math.atan2(-w.vx, -w.vz), 1 - Math.exp(-12 * seconds))
        person.root.position.set(seen.x, height, seen.z)
        // whoever swims lies in the water
        person.root.rotation.order = 'YXZ'
        person.root.rotation.set(swimming ? -1.2 * Math.min(1, speed / 4) : 0, facing, 0)
        person.root.scale.setScalar(wishes().tall / 5.8)
        if (down) {
          person.sit()
          person.root.rotation.y = facing = down.yaw
        } else {
          person.stride(seconds, speed, w.grounded)
          if (hand.full()) person.hold(pitch)
        }
        follow(seen.x, height + eyes() + 0.5 - sag * 0.5, seen.z, yaw, pitch - 0.05, 10.5)
        // too close to see past oneself
        if (Math.hypot(v.eyes.position.x - seen.x, v.eyes.position.z - seen.z) < 1.4) person.root.visible = false
      } else {
        if (down?.eye) {
          v.eyes.position.set(down.eye.x, down.eye.y, down.eye.z)
          v.eyes.rotation.set(down.eye.pitch, down.eye.yaw, 0)
        } else {
          v.eyes.position.set(seen.x, height + eyes() + (nod ? (0.5 - 0.5 * Math.cos((walked / 2.6) * Math.PI)) * 0.06 * stepping : 0) - sag - sinks, seen.z)
          v.eyes.rotation.set(pitch, yaw, 0)
          reel(v.eyes.rotation, seconds, calm.matches)
          const rides = stops.sways()
          if (rides?.knock) rumble(rides.knock, 140)
          if (rides && !calm.matches) (v.eyes.position.y += rides.y), (v.eyes.rotation.x += rides.pitch), (v.eyes.rotation.z += rides.roll)
        }
      }
      if (film) {
        const [a, b] = [film.from, film.to]
        const to = toward([a[0], a[1] + lift(a[0], a[2]), a[2]], [b[0], b[1] + lift(b[0], b[2]), b[2]])
        v.eyes.position.set(...a)
        v.eyes.rotation.set(to.pitch, to.yaw, 0)
        person.root.visible = false
      }
      light.position.set(seen.x, height + eyes() - 0.6, seen.z)
      light.target.position.set(seen.x - Math.sin(yaw) * Math.cos(pitch) * 20, height + eyes() - 0.6 + Math.sin(pitch) * 20, seen.z - Math.cos(yaw) * Math.cos(pitch) * 20)
      sway = yaw
      speedBefore = 0
      cab.root.visible = false
    }
    LIGHTS.large = torch
    light.intensity = aloft ? 0 : driving ? (beams ? 7 * daylight().dark : 0) : torch ? 5 * Math.max(0.35, daylight().dark) : 0
    if (!film && !driving && !aloft) wide = Math.max(18, Math.min(125, wide + puddles.lens()))
    if (!behind && !film) wide *= stores.zoom()
    if (film) wide = lens() ?? wide
    wide = upright(wide, v.eyes.aspect)
    if (Math.abs(fov - wide) > 0.02) {
      fov = fov ? fov + (wide - fov) * (1 - Math.exp(-4 * seconds)) : wide
      v.eyes.fov = fov
      v.eyes.updateProjectionMatrix()
    }
    ;[x, z] = aloft ? [w.x, w.z] : [x, z]
    if (sail.streams() && !working('tuesday')) traffic.tick({ x, y: w.y, z, car: driving?.car ?? null }, seconds)
    if (!stopped && w.y < 400) {
      const c = driving?.car
      walks.around({ x, z }, seconds)
      const { knocks } = toys.tick({ x, y: w.y, z, vx: c?.vx ?? w.vx, vz: c?.vz ?? w.vz, car: c ?? null }, seconds)
      for (const k of knocks) {
        sound.clang(k.force)
        if (k.force > 14 && k.kind !== 'ball' && c) effects.word('knock', x - Math.sin(c.yaw) * c.d * 0.5, w.y + 5, z - Math.cos(c.yaw) * c.d * 0.5, 0.8)
        if (k.kind !== 'ball' && c) effects.pow(x + c.vx * 0.05 - Math.sin(c.yaw) * c.d * 0.5, w.y + 2.2, z + c.vz * 0.05 - Math.cos(c.yaw) * c.d * 0.5, 0.45)
      }
      tally(knocks.filter((k) => k.kind !== 'ball').length, seconds)
      // past another car by a hair, and fast
      if ((close -= seconds) < 0 && c && Math.abs(pace(c)) > 44) {
        const by = traffic.spots().some((s) => {
          if (s.person || Math.abs(s.x - x) > 14 || Math.abs(s.z - z) > 14) return false
          const [u, b] = turned(0, 0, -degreesOf(c.yaw), [s.x - x, s.z - z])
          return Math.abs(b) < 5 && Math.abs(u) < c.w / 2 + 6
        })
        if (by) {
          close = 1.6
          earn('close', 5)
          feat('close', 1)
          note('That was close  +$5', 'close')
        }
      }
      if (jolt) close = 1.6
      if (pets.tick({ x, y: w.y, z, yaw, driving: !!driving || aloft }, seconds) === 'fetched') {
        sound.bark()
        feat('fetched', 1)
      }
    }
    if (!stopped) effects.tick(seconds)
    garden.tick({ x, y: height + eyes(), z, yaw, pitch, afoot: !driving && !ghost && !halt && !aloft, raining: raining || outside === 'snow' }, seconds)
    home_.tick({ x, y: height + eyes(), z, yaw, pitch, afoot: !driving && !ghost && !halt && !aloft, steer: halt ? 0 : Math.max(-1, Math.min(1, has('KeyD', 'ArrowRight') - has('KeyA', 'ArrowLeft') + (thumb?.right ?? 0))), body: behind ? facing : yaw }, seconds)
    const about = { x, y: height + eyes(), z, yaw, pitch, afoot: !driving && !ghost && !halt && !aloft }
    if (aloft && sail.seat() && eager()) later('Whoever flies would have to shoot it')
    jetted.tick({ person, here: purse().jetpack && jetpack, on: !driving && !ghost && !aloft && !seated(), push: !!jet && !driving && !ghost && !aloft, grounded: w.grounded, over: w.y - Math.max(-60, support(w.x, w.z, w.y)) }, seconds)
    perks.tick(seconds, { scene: v.scene, person, looks, x: person.root.position.x, y: person.root.position.y, z: person.root.position.z, facing: person.root.rotation.y, yaw, vx: w.vx, vy: w.vy, vz: w.vz, grounded: w.grounded, afoot: !driving && !ghost && !aloft, seen: person.root.visible, size: wishes().tall / 5.8, eyes: v.eyes.position, gaze: v.eyes.rotation.y, floor: (a, b, y) => support(a, b, y), pack: purse().jetpack && jetpack })
    const gone_ = gate.tick(halt ? 0 : seconds, aloft && !sail.seat() ? sail.hull() : null, sail.state.gap)
    if (gone_) through(gone_.dial, gone_.color, onTrip, spaceward, true)
    if (!aloft) {
      mail.tick(about, seconds)
      chores.tick(about, seconds)
      stores.tick(about, seconds, sail.streams())
      lab.tick(about, seconds)
      hatch.tick(about, seconds, lab.laying())
      doorstep.tick(about, seconds)
      decor.tick(about, seconds)
      if (eager() && !halt) {
        if (driving || seated()) later('Get up first, then click')
        else {
          if (!drawn) sound.gun('dial')
          if ((drawn += seconds) > 0.45) { shot(); shoot() }
        }
      } else drawn = 0
      const drop_ = fall.tick(halt ? 0 : seconds, pitch)
      sinks = drop_?.down ?? 0
      if (drop_) pitch = drop_.pitch
      puddles.tick(halt ? 0 : seconds, ground)
      const into = opener.tick(halt ? 0 : seconds, driving ? null : [w.x, w.y, w.z])
      if (into) through(into.dial, into.color, onTrip, spaceward)
      stops.tick(about, seconds)
      const floors = stops.taken()
      if (floors) w.y += floors, height += floors
      const along = stops.carried()
      if (along) w.x += along[0], w.z += along[1]
      taps.tick(about, seconds, sail.streams() && !closed() && w.y < 500 && Math.hypot(w.vx, w.vz) < 200 && count % 10 === 0)
    }
    flip('light', driving ? false : torch)
    flip('jet', jetpack && purse().jetpack)
    const moved = hood.follow(x, z)
    if (moved) {
      shadows = true // or they stay behind for a picture
      // the middle of the world is somewhere else now, and nobody should notice
      for (const p of [w, v.eyes.position, cab.root.position, person.root.position, loadedAt, light.position, light.target.position]) {
        p.x -= moved[0]
        p.z -= moved[1]
      }
      ;[x, z] = [x - moved[0], z - moved[1]]
      traffic.shift(moved)
      company.shift(moved)
      comeback.shift(moved)
      jobs.shift()
      toys.shift(moved)
      walks.shift(moved)
      golf.shift(...moved)
      home_.shift(moved)
      mail.shift(moved)
      chores.shift(moved)
      stores.shift(moved)
      treats.shift(...moved)
      sips.shift(...moved)
      season.shift(moved)
      skulks.shift(moved)
      lab.shift(moved)
      hatch.shift(moved)
      doorstep.shift(moved)
      decor.shift(moved)
      perks.shift(moved)
      opener.shift(moved)
      puddles.shift(moved)
      taps.shift(moved)
      stops.shift(moved)
      sail.shift(moved)
      pets.shift(moved)
      effects.shift(moved)
      way = way.map(([a, b]) => [a - moved[0], b - moved[1]])
      settleHome()
      others()
      if (driving && rig) rig.pose(driving.car, 0, pace(driving.car))
    }
    const coming = sail.called()
    const come_ = sail.come(seconds)
    if (coming) {
      const far = coming.to ? Math.hypot(coming.to.x - x, coming.to.z - z) : Infinity
      if (count % 12 === 0) setHud({ coming: { left: coming.left, feet: coming.feet } })
      if (come_ && far < 400) sound.thump(10), effects.dust(coming.x, 0, coming.z, 1.8), note('Your ship is here', 'fly')
      if (come_) others()
    } else if (hud().coming) setHud({ coming: null })
    said = { holds: driving || aloft ? undefined : sips.word() ?? inHand(), bowls: driving || aloft ? undefined : stores.word(), ship: sail.pose(), at: hood.where(x, z), y: driving ? driving.car.y : height, yaw: driving ? driving.car.yaw : behind ? facing : yaw, car: driving ? [driving.car.w, driving.car.d, driving.car.h] : null, kind: driving?.car.kind }
    // until there is a way out into the world, one has it to oneself
    if (!travelling()) comeback.tick(seconds, w)
    if (!closed()) company.tick(said, seconds, v.eyes.position, sail.hull())
    stores.bowlers(closed() ? [] : company.bowlers(), seconds)

    // ---------- where to ----------
    if (!halt) jobs.tick({ ...me(), x, z }, seconds)
    const to = jobs.target()
    goal.root.visible = !!to
    if (to) {
      goal.root.position.set(to[0], 0, to[1])
      goal.tick(seconds, Math.hypot(to[0] - x, to[1] - z))
    }
    const p = pin && hood.scene(pin)
    flag.root.visible = !!p
    if (p) {
      const d = Math.hypot(p[0] - x, p[1] - z)
      flag.root.position.set(p[0], 0, p[1])
      flag.tick(seconds, d)
      if (d < (driving ? Math.max(30, pinNear) : pinNear)) {
        pin = null
        planned = null
        note('You are there', 'way')
        setHud({ pin: false })
        sound.chime(false)
      }
    }
    if ((recount -= seconds) < 0) {
      recount = 1
      if (uncurbed && hood.arrival(...frontDoor()).share === 1) { if (!hood.cars.has(uncurbed.key)) { curb(uncurbed, frontDoor(), 400); hood.park(uncurbed) } uncurbed = null }
      // somewhere to drive to for the story, unless one has chosen something else
      const end = to ?? p ?? (driving ? wants()[0]?.slice(0, 2) as Point | undefined : null)
      way = !to && p ? toPin([x, z], p) : end ? route(hood.charts().map((c) => c.roads), [x, z], end) : []
      trail.show(way)
    }
    trail.tick(seconds, { x, z, over: driving ? 4 : height + eyes() }, v.eyes.position)

    // whoever goes through water leaves rings in it
    tickWater(halt ? 0 : seconds, raining ? 1 : 0)
    if (!halt && !aloft && !ghost && (stirred -= Math.hypot(x - trod[0], z - trod[1]) + seconds * 0.4) < 0) {
      stirred = driving ? 9 : 3.2
      if (w.y > -6 && hood.wet(x, z)) splash(x, z, driving ? 1.5 : 0.9)
    }
    trod = [x, z]

    // ---------- what is heard ----------
    const car = traffic.nearest()
    sound.tick({ driving: !!driving, speed: driving ? pace(driving.car) : 0, gas: driving && !halt ? Math.abs(forward) : 0, slide, indoors, night: daylight().up < -3, wild: w.y < 5000 && outside !== 'rain' && outside !== 'snow', traffic: car, deep: driving?.car.kind === 'monster' ? 0.6 : driving?.car.kind === 'moto' ? 1.75 : driving?.car.kind === 'sport' ? 1.3 : 1, rain: raining && w.y < 5000 ? hard : 0, jet, paused: halt })
    // one that comes by itself is heard before it stands there
    const hum = coming?.seen && !halt ? Math.max(0, 1 - Math.hypot(coming.x - x, coming.high - height, coming.z - z) / 2200) ** 2 * Math.min(1, coming.power) * 0.6 : 0
    sound.burner(sail.aboard() && !halt ? Math.min(1, sail.state.power * 0.5) * (engineOf(story().kit) ? 1 : 0.4 + 0.6 * daylight().day) : hum, sail.aboard() && !halt ? Math.max(0, Math.min(1, (sail.state.power - 1) / 1.8)) : 0)
    if (car && car.blocked > 3 && (honk -= seconds) < 0) {
      // someone is in a hurry
      honk = 5 + Math.random() * 4
      sound.horn(true, car.far)
      setTimeout(() => sound.horn(false), 350)
    }

    forecast(seconds, x, z)
    weather.tick(w.y > 5000 ? 'clear' : outside, v.eyes.position, covered, travelling() ? seconds * 40 : seconds, hard, live && real ? Math.min(30, real.wind) : 7)
    if (count % 30 === 0) warned = guests(x, z)
    if (count % 30 === 0) hood.snow(icy ? 1 : weather.lying(), icy)
    sky.tick(v.eyes.position, seconds)
    sky.thin(sail.hazy(), aloft ? Math.min(1, Math.max(0, w.y - 500) / 5000) : 0)
    v.light(x, z)
    // something always moves out here, but indoors at rest nothing does
    if (shadows || count % ((driving ? 1 : indoors ? 4 : 2) * quality.shade) === 0) v.renderer.shadowMap.needsUpdate = true
    const over = hood.where(x, z)
    const asked = [over.e, over.s].map((n) => Math.round(n / 10) * 10).join('&s=')
    if (count % 60 === 1 && !hood.stand() && sail.streams() && asked !== ranges) {
      ranges = asked
      call<number[][]>('GET', `/api/world/horizon?e=${asked}`).then((bands) => ranges === asked && sky.ridges(bands), (e: Error) => console.warn(e.message))
    }
    // now and then also for whoever stands still: something may not have come the first time
    const anew = count % 90 === 0
    if (aloft && sail.streams()) {
      const n = sail.next()
      if (n && (anew || !(Math.hypot(n[0] - loadedAt.x, n[1] - loadedAt.z) < 60))) {
        Object.assign(loadedAt, { x: n[0], z: n[1] })
        hood.at(...n)
      }
    } else if (!aloft && (anew || !(Math.hypot(x - loadedAt.x, z - loadedAt.z) < 60))) {
      Object.assign(loadedAt, { x, z })
      const { vx, vz } = driving?.car ?? w
      hood.at(x, z, vx, vz)
    }
    if (sail.streams() && (count % 10 === 0 || moved)) monuments.tick(x, z)
    // the land first, and then what stands on it, or the two would be a picture apart while it moves
    if (sail.streams()) hood.land(x, z)
    tickLand(seconds)
    monuments.live(x, z, seconds, w.y)
    steps.tick(x, z, !driving && !aloft && !ghost && w.grounded)
    season.tick({ x, y: w.y, z, afoot: !driving && !ghost && !halt && !aloft }, seconds, sail.streams() && w.y < 900)
    skulks.tick({ x, y: w.y + eyes(), z, yaw, pitch, out: !driving && !ghost && !halt && !aloft && !indoors }, halt ? 0 : seconds, sail.streams() && w.y < 900)
    // nobody has heard of them before there is a way out, and from high up or at speed there is no looking for one
    if (sail.streams()) bureaus.tick(x, z, seconds, !aloft && w.y < 500 && Math.hypot(w.vx, w.vz) < 200 && count % 10 === 0)
    if (!aloft && w.y < 60 && count % 12 === 0 && (!driving || Math.abs(pace(driving.car)) < 30)) hood.visit(x, z)
    // from here on everything is put up to where it really is
    const e = v.eyes.position
    if (ghost) carried += (lift(e.x, e.z) - carried) * (1 - Math.exp((-seconds * 8) / (1 + Math.max(0, w.y) / 25)))
    // it lags behind the land, but never so far that a hill goes over one's head
    if (ghost) carried = Math.max(carried, lift(e.x, e.z) - Math.max(0, w.y))
    // the land has a kink every few feet, which nobody's neck would pass on
    const under = lift(e.x, e.z)
    rise = Math.abs(under - rise) < 4 ? rise + (under - rise) * (1 - Math.exp(-12 * seconds)) : under
    const up = aloft ? 0 : ghost && !behind ? carried : rise
    const before = v.eyes.rotation.x
    if (aloft) v.eyes.rotation.x += 0
    else if (behind && !film) v.eyes.rotation.x += Math.atan((lift(x, z) - up) / Math.max(4, Math.hypot(e.x - x, e.z - z))) * 0.8
    else if (driving) v.eyes.rotation.x += Math.atan(climb(x, z, driving.car.yaw)) * Math.cos(aside)
    e.y += up
    hand.tick(seconds, tools().hand, behind && !film ? { x: w.x, y: height + up, z: w.z, yaw, pitch } : { x: e.x, y: e.y, z: e.z, yaw: v.eyes.rotation.y, pitch: v.eyes.rotation.x }, !hides() && !driving && !aloft && (!ghost || tools().hand === 'portalgun') && !seated() && !sips.full() && !stores.laden() && !lab.laying() && !(behind && !film && !person.root.visible), behind && !film ? person : null, Math.hypot(w.vx, w.vz))
    const took = halt ? null : stores.handed()
    if (took) sips.stow(took)
    if (!halt) stores.play(seconds, { x: e.x, y: e.y, z: e.z, yaw: v.eyes.rotation.y, pitch: v.eyes.rotation.x }, v.scene, !driving && !aloft && !ghost && !sips.full() && !(behind && !person.root.visible), behind ? person : null, up)
    if (!halt) sips.tick(seconds, { x: e.x, y: e.y, z: e.z, yaw: v.eyes.rotation.y, pitch: v.eyes.rotation.x }, !driving && !aloft && !ghost && !(behind && !person.root.visible), behind ? person : null, up, Math.hypot(w.vx, w.vz), !!stores.within(x, z))
    if (!halt) treats.tick(seconds, behind ? { x: w.x, y: height + up + eyes(), z: w.z, yaw, pitch, floor: height + up } : { x: e.x, y: e.y, z: e.z, yaw, pitch, floor: e.y - eyes() }, {
      scene: v.scene, keeper: stores.keeper, pet: (which) => pets.near(w.x, w.y, w.z) === which && (pets.pet(), true),
      map() {
        const stand = hood.stand()
        const here = stand && earthAt(stand, ...hood.over(w.x, w.z))
        // not the one that one stands under
        const next = here && famousAround(here, 400, 9).find((f) => Math.hypot(...f.way) > 900)
        if (!here || !next) return null
        const [[e_, s_], north] = [next.way, hood.north()]
        game.setPin(hood.where(w.x + e_ * Math.cos(north) - s_ * Math.sin(north), w.z + e_ * Math.sin(north) + s_ * Math.cos(north)), 600)
        return next.name
      },
    })
    housed = indoors
    golf.tick(halt ? 0 : seconds, !film && !driving && !aloft && !ghost && !seated() && !sips.full() && !stores.laden() && !lab.laying() && !decor.laying(), {
      scene: v.scene, id: 'earth', name: 'Earth', pull: 32, sky: true, up: lift,
      floor: (x, z, y) => support(x, z, y, 0.2), wall: (x, y, z) => !air(x, y, z, isOpen),
    }, { x: w.x, y: w.y, z: w.z, yaw, pitch, eyes: v.eyes, who: behind && person.root.visible ? person : null, moving: Math.hypot(w.vx, w.vz) })
    rake.tick(halt ? 0 : seconds, !film && !driving && !aloft && !ghost && !seated() && !sips.full() && !stores.laden() && !lab.laying() && !decor.laying(), raking(story()), v.scene, { yaw, eyes: v.eyes, who: behind && person.root.visible ? person : null, moving: Math.hypot(w.vx, w.vz) })
    for (const p of [sky.root.position, light.position]) p.y += up
    light.target.position.y += lift(light.target.position.x, light.target.position.z)
    sail.scene(seconds, 1 - Math.max(now_().fog, outside === 'rain' || outside === 'snow' ? 0.6 : 0))
    hood.cull(v.eyes)
    accustomed += ((indoors ? 0.7 + 0.3 * daylight().day : 0) - accustomed) * (1 - Math.exp(-3 * seconds))
    grass.tick(v.renderer, v.scene, x, z, sail.streams() && !icy ? Math.max(0, v.eyes.position.y - lift(e.x, e.z)) : 1e5, performance.now() / 1000, real?.wind ?? 6, calm.matches)
    v.pen.draw(v.scene, v.eyes, daylight().dark, 70, halt ? 0 : Math.max(0, Math.min(1, ((driving ? Math.abs(pace(driving.car)) - 75 : aloft ? (dash ? 40 : 0) : ghost ? (dash ? Math.hypot(w.vx, w.vz) / 12 : 0) : -w.vy - 60) / 80))), accustomed, (1 - accustomed) * (aloft ? Math.max(0, Math.min(1, (9000 - sail.state.gap) / 7000)) : 1)) // the dots are for a sky one stands under
    e.y -= up
    v.eyes.rotation.x = before
    if (++count % 6 === 0) {
      near = !driving && !aloft && (!!nearest() || traffic.within(w.x, w.z, 11))
      // from behind, the ray starts at the head and not at the camera
      ray.setFromCamera(new Vector2(), v.eyes)
      // the camera was drawn up on the land, and houses are looked at as if there were none: or no door opens on a hill
      ray.ray.origin.y -= up
      ray.far = driving ? 45 : REACH
      if (behind && !driving) ray.ray.origin.set(w.x, height + eyes(), w.z)
      pet = driving || aloft ? null : pets.near(w.x, w.y, w.z)
      aimed = aloft || home_.busy() ? null : model.pick(ray, 0.05, handy) ?? hood.models().map((m) => m.pick(ray)).find(Boolean) ?? null
      const errand = aloft || driving || ghost ? null : ((lab.laying() ? lab.hint() : null) ?? stops.hint() ?? mail.hint() ?? (sipping() ? sips.hint(stores.sells()) : null) ?? stores.hint() ?? chores.hint() ?? taps.hint() ?? doorstep.hint() ?? decor.hint() ?? monuments.hint() ?? steps.hint() ?? season.hint() ?? hatch.hint() ?? lab.hint())
      if (errand || (aimed && !handy(aimed))) aimed = null
      setHud({ armed: !driving && !aloft && !ghost && !seated() })
      if (driving) setHud({ driving: Math.round(Math.abs(pace(driving.car)) * 0.6818) })
      const bed = aimed || aloft ? null : (errand ?? home_.hint() ?? garden.hint() ?? (pet || driving || ghost ? null : sips.hint()) ?? (ballAt() ? { say: 'The ball', hint: 'E to pick it up' } : null))
      const aim: Aim = aimed ? { id: aimed } : bed ? bed : aloft ? (sail.landing() ? { say: 'Landing', hint: 'steer to take over' } : sail.low() && !sail.homing() ? { say: 'Low enough', hint: 'E to land' } : !sail.seat() && sail.state.gap <= 0.6 && !sail.homing() ? { say: 'On the ground', hint: 'E to get out, Space to take off' } : null) : !driving && !aloft && sail.near(w.x, w.y, w.z) ? (running() ? { say: 'Your ship', hint: 'E to get in' } : fixHint()) : !driving && !aloft && company.nearShip(w.x, w.y, w.z) ? { say: `The ship of ${company.nearShip(w.x, w.y, w.z)!.name}`, hint: 'E to ride along' } : driving ? { driving: true } : pet ? { pet } : near ? (waits() ? { say: rideOf(nearest()?.car.kind).name, hint: waits()! } : { car: rideOf(nearest()?.car.kind).name }) : null
      if (told !== JSON.stringify(aim)) {
        told = JSON.stringify(aim)
        onAim(aim)
      }
    }
    titles.tick(x, z, seconds, halt || !sail.streams() || w.y > 2500 || Math.hypot(w.vx, w.vz) > 700)
    // nobody goes on talking to somebody who has left
    const { talk, film: watching } = hud()
    if (!talk || talk.by || talk.plays || watching !== null || driving || aloft) spoke = null
    else { const p = hood.where(w.x, w.z); spoke ??= p; if (Math.hypot(p.e - spoke.e, p.s - spoke.s) > 20) hush(), (spoke = null) }
    if (count % 20 === 0) {
      if (aloft) setHud({ flight: { high: Math.round(sail.state.gap), fast: Math.round(sail.state.v.length() * 0.6818) } })
      hood.tellLots(told_)
      const stand = hood.stand()
      if (stand) {
        const [px, pz] = [w.x, w.z]
        const near_ = w.y > 600 ? null : hood.charts().map((c) => { const [u, w] = [px - c.at[0], pz - c.at[1]]; const s = streetAt(c.ways, u, w); return s && { ...s, cross: crossingAt(c.ways, s.name, u, w) } }).filter((s) => !!s).sort((a, b) => +b.on - +a.on)[0]
        setHud({ spot: { street: near_ ? (near_.on ? near_.name : `Near ${near_.name}`) : null, cross: near_?.cross ?? null, town: titles.town(), at: tellSpot(earthAt(stand, ...hood.over(px, pz))) } })
        // what one only flies over one has not been to
        if (!aloft && !ghost && !halt && !driving) { const shop = stores.visited(w.x, w.z); if (shop) visiting(shop) }
        if (!aloft && !ghost && !halt) for (const mark of passing(earthAt(stand, ...hood.over(px, pz)), !driving, seats())) if (!story().been.includes(mark)) did(mark)
      }
      const lot = sail.streams() && w.y < 3000 ? hood.plot(w.x, w.z) : null
      setHud({ lot: taps.near(w.x, w.z) ?? stops.near(w.x, w.z) ?? monuments.near(w.x, w.z) ?? (lot && `${lotName(lot)}, ${acres(lot.acres, wishes().metric)}`) })
    }
    const can = chores.can()
    if (toys.ball.thrown && can && toys.ball.y < can.y + 4.6 && toys.ball.y > can.y + 2 && Math.hypot(toys.ball.x - can.x, toys.ball.z - can.z) < 1.5) {
      binned = true
      toys.lay(null)
      sound.thump(6)
      note('In the trash. One thing less to trip over', 'ball')
    }
    if (count % 60 === 0) {
      if (toys.ball.y < -900 && !tools().ball && !binned && !aloft) toys.lay(backyard(hood))
      remember()
      const [a, b] = nest() ? hood.scene(nest()!.at) : [hood.home().x, hood.home().z]
      if (Math.hypot(a - w.x, b - w.z) < 160 && !travelling()) did('home')
    }
  })
  /** Whether someone who came through a portal stands where they should, and for how many pictures all of it has been there. */
  let placed = !next || next === 'home' || next.yaw !== undefined
  /** In front of one's own house, where the map may have a tree or a fence that the plan knows nothing of. */
  let doorway = !saved
  let steady = 0
  /** When all of its shaders were there. */
  let inked = 0
  let asking: Steps | null = ask(v.renderer, v.scene, v.eyes)
  let lately = 0
  /** Which way there is the most to see: a wall of rock, or a drop to look down. Null where it is all the same. */
  function outlook(x: number, z: number): { yaw: number; pitch: number } | null {
    const here = lift(x, z)
    let best = { worth: 220, yaw: 0, pitch: 0 }
    for (let i = 0; i < 24; i++) {
      const a = (i / 24) * Math.PI * 2
      const [dx, dz] = [-Math.sin(a), -Math.cos(a)]
      if ([-0.22, 0, 0.22].some((o) => [12, 25, 45, 70, 100, 140].some((d) => hood.built(x - Math.sin(a + o) * d, z - Math.cos(a + o) * d))) || lift(x + dx * 30, z + dz * 30) - here > 12) continue
      const rises = [500, 1100, 1900, 2900].map((d) => (lift(x + dx * d, z + dz * d) - here) / d)
      const [up, down] = [Math.max(...rises), Math.min(...rises)]
      // one looks down into a valley only where the ground in front of one falls away as well
      const crest = Math.max(...[45, 90, 170, 300].map((d) => (lift(x + dx * d, z + dz * d) - here - 5) / d))
      const worth = Math.max((up - Math.max(0, crest)) * 2900, crest < 0 ? -down * 2300 : 0)
      if (worth > best.worth) best = { worth, yaw: a, pitch: Math.max(-0.16, Math.min(0.24, (up > -down ? up : down) * 0.45)) }
    }
    return best.worth > 220 ? best : null
  }
  /** Finds the closest spot to what was asked for where one can really stand: not in a wall, a lake or on a cliff. */
  function settleDown() {
    if (driving || sail.aboard()) return
    const stand = (x: number, z: number) => Object.assign(w, { x, z, y: 0, vx: 0, vy: 0, vz: 0, grounded: true })
    const face = (a: number, b: number) => ([yaw, pitch] = [(facing = a), b])
    height = 0
    rise = NaN
    ghost = 0
    const sight = monuments.view(w.x, w.z)
    if (sight && !hood.wet(sight.x, sight.z)) {
      stand(sight.x, sight.z)
      return void face(sight.yaw, sight.pitch)
    }
    const [x, z] = [w.x, w.z]
    const near = closest(hood.charts().map((c) => c.roads), [x, z])
    if (hood.built(x, z) && !inMine(x, z) && near && near.far < 500) {
      // on the street in front of what one asked for, with a view of it
      stand(...near.at)
      return void face(Math.atan2(-(x - near.at[0]), -(z - near.at[1])), 0.08)
    }
    const steep = (a: number, b: number) => Math.hypot(...slope(a, b))
    let best = { steep: Infinity, x, z }
    look: for (let r = 0; r < 1100; r += r < 60 ? 6 : r < 300 ? 20 : 60)
      for (let i = 0; i < (r ? 14 : 1); i++) {
        const [a, b] = [x + Math.cos((i / 14) * Math.PI * 2) * r, z + Math.sin((i / 14) * Math.PI * 2) * r]
        if (hood.built(a, b) || hood.wet(a, b)) continue
        // with an arm's length to the next wall
        if (r < 60 && [[9, 0], [-9, 0], [0, 9], [0, -9]].some(([p, q]) => hood.built(a + p, b + q))) continue
        const s = steep(a, b)
        // a few steps for a better footing, but nobody who asked for a summit wants the valley
        if (s < best.steep) best = { steep: s, x: a, z: b }
        if (best.steep < 0.5 || (r > 60 && best.steep < 0.9) || (r > 280 && best.steep < 9)) break look
      }
    if (best.steep === Infinity) {
      note('There is only water here. The door has seen that as well, and takes you home', 'fly')
      return void setTimeout(sendHome, 2600)
    }
    stand(best.x, best.z)
    const view = outlook(best.x, best.z)
    if (view) face(view.yaw, view.pitch)
    else if (near && near.far < 60) {
      const [[a, b], [c, d]] = near.ends
      face(Math.atan2(-(c - a), -(d - b)), 0.06)
    } else pitch = 0.05
  }
  /** Has the ship come down by itself, on the closest spot with room to what it flies over. */
  function setDown() {
    if (sail.landing()) return
    const s = sail.state
    const free = roomy()
    const at = berth(s.x + s.v.x * 0.7, s.z + s.v.z * 0.7, free)
    if (!at) return note('No room to land here. Try where it is more open', 'fly')
    sound.beep(true)
    dash = 0
    sail.settle({ x: at[0], z: at[1], done: () => { sound.thump(10); effects.dust(sail.state.x, 0, sail.state.z, 1.8) } })
  }
  /** What says whether there is room for the ship at a spot. */
  function roomy() {
    /** Neither a tree nor a lamp nor a fence is in its way. */
    const untouched = (a: number, b: number) => { const p = { x: a, y: 0, z: b }; push(p, () => false, 14, 8, 0.6); return Math.hypot(p.x - a, p.z - b) < 0.05 }
    return (a: number, b: number) => PADS.every(([p, q]) => !hood.built(a + p, b + q) && !inMine(a + p, b + q)) && !hood.wet(a, b) && Math.hypot(...slope(a, b)) < 0.45 && untouched(a, b) && ![...hood.cars.values()].some((o) => !o.away && Math.hypot(o.car.x - a, o.car.z - b) < 18)
  }
  /** Room for the ship close to someone, best where they look. */
  function berthNear() {
    const free = roomy()
    for (const far of [30, 42, 58, 80, 110, 150])
      for (const turn of [0, 0.4, -0.4, 0.8, -0.8, 1.3, -1.3, 1.9, -1.9, 2.5, -2.5, Math.PI]) {
        const [x, z] = [w.x - Math.sin(yaw + turn) * far, w.z - Math.cos(yaw + turn) * far]
        if (free(x, z)) return { x, z, yaw: yaw + turn + 0.6 }
      }
    return null
  }
  const game: Game = {
    hood,
    arrival() {
      const near = hood.arrival(w.x, w.z)
      if (near.share >= 1 && monuments.known() && heard) {
        // where one stands is found while nobody is watching, and what can be seen from there comes after that
        if (doorway) {
          doorway = false
          const to = inSight([w.x, w.z], (-yaw * 180) / Math.PI, hood.within)
          if (to) [w.x, w.z] = to
        }
        if (!placed || comingOut()) {
          // whoever comes up out of the lab is awake, also after the page was loaded anew down there
          const up = comingOut() ? besideHatch() : null
          if (up && sleeping()) wakeUp()
          const bed = !placed && sleeping() && !driving && !sail.aboard() ? chores.bedside() : null
          if (up) standUp(up.at, up.turn)
          else if (bed && Math.hypot(bed.at.x - w.x, bed.at.z - w.z) < 6000) standUp(bed.at, bed.turn), wakeUp(), (waking = true)
          else if (!placed) settleDown()
          placed = true
          return { share: 0.7, say: 'Finding a place to stand', safe: true }
        }
        const over = comingUp()
        if (over) {
          // up the stairs of a Bureau, and out behind the coolers. Where nobody gets into the shop, it is somewhere in front of it
          comesUp(null)
          const to = stores.wayUp(over)
          if (to) standUp({ x: to.x, y: 0, z: to.z }, Math.PI - (to.turn * Math.PI) / 180)
          else settleDown()
          return { share: 0.7, say: 'Up the stairs', safe: true }
        }
        // every shader of it is asked for now, also of what isn't to be seen yet: nobody waits for one later
        if (asking && goOn(asking, 5)) asking = null
        if (!inked && (asking || v.pen.waiting())) return { share: 0.7, say: 'Mixing the inks', safe: false }
        inked ||= performance.now()
        // what is needed off the earth is made ready now as well, or taking off would stutter. Nobody has to wait for its shaders
        if (!out && !warmGlobe(BODIES, (t) => v.renderer.initTexture(t))) {
          out = makeTrip()
          void out.ready()
        }
        // and until pictures come as they should again, after all of that
        // the far land comes out of the haze by itself, and is only waited for as long as it takes a fast computer
        const enough = sail.far() > 0.96 || now.fog > 0.6 || performance.now() - inked > HORIZON
        steady = enough && lately < 40 && out ? steady + 1 : 0
        // a slow computer never gets there, and has waited long enough by then
        const slow = !!out && performance.now() - inked > HORIZON * 3
        return { share: steady > 20 || slow ? 1 : 0.7 + 0.29 * sail.far(), say: 'Drawing the land around it', safe: true }
      }
      return { share: near.share * 0.7, say: near.share >= 1 ? 'Looking at the sky' : near.say, safe: near.safe }
    },
    ship() {
      if (sail.aboard() || shipThere() === null) return null
      const c = sail.called()
      return c ? { x: c.x, z: c.z, yaw: c.yaw, to: c.to && [c.to.x, c.to.z] } : sail.there() ? { ...sail.where(), yaw: 0, to: null } : null
    },
    aboard: () => sail.aboard(),
    call() {
      if (sail.aboard()) return
      const p = sail.where()
      if (sail.there() && !sail.called() && Math.hypot(p.x - w.x, p.z - w.z) < 70) return note(running() ? 'Your ship is right here' : dead(), 'fly')
      pressFob(() => {
        const near = berthNear()
        // where it is too tight it waits as close by as it can
        const far = near ? null : berth(w.x, w.z, roomy(), 1500)
        const spot = near ?? (far && { x: far[0], z: far[1], yaw })
        const at = spot && berthOn(hood, spot.x, spot.z, spot.yaw)
        if (!spot) return 'No room for your ship around here. Go where it is more open'
        if (!at) return 'The map is not here yet. Try again in a moment'
        return { at, say: near ? undefined : `No room here, so it waits ${tellFeet(Math.hypot(spot.x - w.x, spot.z - w.z))} off, on the map` }
      }, () => sound.whistle())
    },
    flyTo(at, name) {
      if (!sail.aboard()) return note('Get into your ship first', 'fly'), game.resume()
      if (sail.seat()) return note('Whoever has the wheel decides where it goes', 'fly'), game.resume()
      const settle = () => {
        const [x, z] = hood.scene(at)
        const sight = monuments.view(x, z)
        if (sight) return { at: hood.where(sight.x, sight.z), yaw: sight.yaw }
        if (hood.reach(x, z) < 200) return null
        const near = closest(hood.charts().map((c) => c.roads), [x, z])
        return { at: hood.where(...(near ? near.at : [x, z] as Point)), yaw: near ? Math.atan2(-(x - near.at[0]), -(z - near.at[1])) : 0 }
      }
      sail.fly({ at, name, settle })
      note(`Flying to ${name}. Steer to take over`, 'fly')
      game.resume()
    },
    land() {
      if (!placed) placed = true, settleDown()
      titles.arrived()
      if (waking) return (waking = false), 'eyes'
    },
    aim() {
      const [x, z] = driving ? [driving.car.x, driving.car.z] : [w.x, w.z]
      const [a, b, high] = [driving ? driving.car.yaw + aside : yaw, pitch, height + eyes()]
      // along the look until it meets a house or the ground
      for (let d = 6; d < 260; d += 2) {
        const [u, v] = [x - Math.sin(a) * Math.cos(b) * d, z - Math.cos(a) * Math.cos(b) * d]
        const y = high + Math.sin(b) * d
        if (y < 0 || (y < 26 && hood.built(u, v))) return hood.where(u, v)
      }
      return hood.where(x - Math.sin(a) * 40, z - Math.cos(a) * 40)
    },
    me: () => ({ x: w.x, z: w.z, yaw: driving ? driving.car.yaw : yaw, driving: !!driving }),
    spots: () => {
      const seen = company.spots()
      // whoever of the party is too far off to be seen is where the server said last, if it may say that
      const far = mapped(party().people, myself()?.id, (id) => seen.some((s) => s.who === id)).map(({ id, spot }) => { const [x, z] = hood.scene(spot); return { x, z, kind: 'mate' as const, who: id } })
      return [
      ...traffic.spots().map((s) => ({ x: s.x, z: s.z, kind: s.person ? ('person' as const) : ('car' as const) })),
      ...mine.filter((c) => c !== driving?.car).map((c) => ({ x: c.x, z: c.z, kind: 'mine' as const })),
      ...seen.map((s) => ({ ...s, kind: fellow(s.who) ? ('mate' as const) : ('player' as const) })),
      ...far,
      ]
    },
    target: jobs.target,
    strip() {
      const north = hood.north()
      const marks: Strip['marks'] = []
      // from the air one sees further than one can tell things apart: what is famous around here, and where home is
      const stand = (ghost || sail.aboard() || w.y > 120) && hood.stand()
      if (stand) {
        for (const { name, way: [e, s] } of famousAround(earthAt(stand, ...hood.over(w.x, w.z)))) marks.push({ at: [w.x + e * Math.cos(north) - s * Math.sin(north), w.z + e * Math.sin(north) + s * Math.cos(north)], name, color: '#ffd45c', least: 400 })
        const h = hood.home()
        marks.push({ at: [h.x, h.z], name: 'Home', color: '#ff7a5c', least: 800 })
      }
      const ship = game.ship()
      if (ship && !fixing()) marks.push({ at: [ship.x, ship.z], name: 'Your ship', color: SHIP, least: 60 })
      // a letter that can wait has a mark of its own, so that nobody takes it for what the list asks for
      const letter = !driving && !ghost && story().begun ? mail.extra() : null
      if (letter && Math.hypot(letter[0] - w.x, letter[1] - w.z) < 300) marks.push({ at: letter, name: 'Mail', color: '#ffd45c', least: 9 })
      marks.push(...season.marks())
      return { x: w.x, z: w.z, y: w.y, yaw: driving ? driving.car.yaw : yaw, north, marks }
    },
    /** What is far away one drives to, so that stays while driving. */
    wants,
    mine: () => mine.filter((c) => c !== driving?.car).map((c) => ({ name: c.kind && c.kind !== 'car' ? rideOf(c.kind).name : 'Your car', x: c.x, z: c.z })),
    pin: () => pin && hood.scene(pin),
    drive: () => (pin && way.length > 1 ? longOf(way) : null),
    errand: (id) => (waitsFor(story(), TILDA).some((q) => q.id === id) ? (chores.meets()[0]?.slice(0, 2) as Point | undefined) : waitsFor(story(), CLERK).some((q) => q.id === id) ? bureaus.where()[0] : id === 'plug' ? stores.where()[0] : id === 'bureau' || id === 'lost' || id === 'capital' ? bureaus.where()[0] : ['loud', 'wet', 'hot'].includes(id) ? taps.where()[0] : stops.quest() === id ? stops.where()[0] : ['gun', 'bench'].includes(id) ? (wants().find((o) => !o[3])?.slice(0, 2) as Point | undefined) : null) ?? null,
    setPin(at, near = 16) {
      pin = at
      pinNear = near
      planned = null
      plans++
      if (at) plan()
      recount = 0
      setHud({ pin: !!at })
    },
    way: () => way,
    startJob,
    garden: garden.gardener,
    stopJob() {
      jobs.stop()
      recount = 0
    },
    bring,
    resume() {
      sound.wake()
      setHud({ over: null })
      if (matchMedia('(hover: hover)').matches) grab()
    },
  }
  setGame(game)
  // the last second counts as well
  const leaving = () => remember()
  addEventListener('pagehide', leaving, true)
  /** Off the earth, and back again wherever one comes down. */
  /** What one looked at stays behind. */
  function forgetAim() {
    aimed = pet = null
    near = false
    told = ''
    onAim(null)
  }
  function outThere(say: string) { const o = voyaging(); return o && { ...o.arrival(), say } }
  const makeTrip = () => voyage(v, {
    paper, again: onTrip, onStop, landed, company,
    // whoever was out there when the page loaded hasn't been anywhere on the earth yet, and counts as at the spot they start from
    tell: (o, seconds) => company.tell({ ...(said ?? { at: hood.where(w.x, w.z), y: 0, yaw, car: null }), holds: o.site && !o.site.aboard ? inHand() : undefined, ship: undefined, car: null, out: o }, seconds),
    lead: () => (sail.seat() ? leadOf() : null),
    join: (id) => { company.ride(id); sail.seat(company.seat()) },
    alone: () => { company.ride(null); sail.seat(0) },
    keep: () => remember(),
    home: () => { const [st, g] = [hood.stand(), sail.goal()]; return st && (g ? earthAt(st, ...hood.over(...hood.scene(g.at))) : earthAt(st, 0.5, 0.5)) },
    nest: () => sail.goal()?.name ?? null,
    yard: () => { const b = sail.yard(); return berthOn(hood, b.x, b.z, b.yaw) },
  })
  function leaveEarth(to: Bound) {
    byDoor(false)
    leftAt ??= { at: hood.where(w.x, w.z), w: { ...w }, yaw, pitch }
    shineIn(null)
    startOut(to.site || to.above ? { ...to, seat: undefined } : { space: to.space })
    opener.clear()
    puddles.clear()
    fall.clear()
    gate.clear()
    drop()
    sail.hide()
    sound.set(-1, 0, 0)
    setHud({ space: { title: 'Earth', say: '', hint: '' }, flight: null, driving: null })
    setGame(null)
    forgetAim()
    const far = out ??= makeTrip()
    trip = far
    far.start(to)
  }
  /** Through a door that stays where it is in the house: one comes back out of it, with one's back to it. */
  function outAgain() {
    ;[yaw, pitch] = [yaw + Math.PI, 0]
    leftAt = { at: hood.where(w.x, w.z), w: { ...w, vx: 0, vy: 0, vz: 0 }, yaw, pitch }
    keep(leftAt)
    byDoor(true)
  }
  /** The ride, which is made while somebody goes up to it. */
  let ahead: Ahead | null = null
  function soonRides(b: Boarding | null) {
    if (trip) return
    if (ahead && ahead.short !== b?.short) ahead.drop(), ahead = null
    if (!b) return
    const far = out ??= makeTrip()
    ahead ??= layAhead(v, { ...b, paper, sound, stars: () => far.stars() })
    ahead.on(4)
  }
  /** In somebody else's rocket, from the seat next to the crate until the ground is that of the moon. */
  function rides(b: Boarding) {
    if (trip || driving || sail.aboard()) return
    remember()
    shineIn(null)
    opener.clear()
    puddles.clear()
    fall.clear()
    gate.clear()
    drop()
    sail.hide()
    sound.set(-1, 0, 0)
    sound.rocket(null)
    setHud({ flight: null, driving: null })
    setGame(null)
    forgetAim()
    const far = out ??= makeTrip()
    const made = ahead?.short === b.short ? ahead : null
    if (!made) ahead?.drop()
    ahead = null
    trip = startTrip(v, {
      ...b, paper, sound, onStop, ahead: made, moon: (ms, cabin) => far.soon(ms, cabin), yaw: yaw + (b.spot.turn * Math.PI) / 180, stars: () => far.stars(),
      goHome: () => sendHome(),
      over: (seat) => { trip = null; leaveEarth({ ...WRECK, seat }) },
    })
  }
  onBoard(rides, soonRides)
  function landed(s: Sailing) {
    trip?.rest()
    trip = null
    hearWith(sound)
    hostedBy(host)
    stay()
    setGame(game)
    last = performance.now()
    for (const c of s.keys ?? []) held.add(c)
    thumb = s.thumb ?? null
    dash = s.boost ? 0.01 : 0
    if (ghost) ghost = 0
    behind = true
    const goal_ = sail.goal()
    sail.resume(s)
    if (s.homing) sail.fly(goal_)
    else sail.homing(false)
    ;[w.x, w.z] = [sail.state.x, sail.state.z]
    loadedAt.x = NaN
    change = 0
  }
  // the same car goes on at the same speed in other colors, whoever's it is
  if (kept && performance.now() - kept.when < 20_000 && saved) {
    const [x, z] = hood.scene(kept.at)
    const car = Object.assign(mine.find((c) => c.key === kept!.car.key) ?? kept.car, { ...kept.car, x, z })
    hood.tow(car.key)
    sit(hood.park(car))
    ;[w.x, w.y, w.z] = [x, car.y, z]
    sway = car.yaw
    others()
  }
  kept = null
  const bound = spaceBound()
  const early = resumes() && travelling()
  if (bound) leaveEarth(bound)
  else if (first && !asked && before?.out && (early || !travelling())) {
    // the page was closed out there, and that is where one still is
    const to = backOut(before.out)
    dawn()
    if (early) leaveEarth(to)
    else travel({ kind: 'jar', name: 'Unfolding the world', go: () => leaveEarth(to), arrival: () => outThere('Folding space'), land: () => {}, under: true })
  }
  // drawn anew in the middle of it all: nothing unfolds for whoever was here already
  else if (again_ && !travelling()) travel({ kind: 'jar', name: 'One moment', go: () => {}, arrival: () => game.arrival(), land: () => game.land(), under: true })
  // whoever starts out waits behind the same curtain until there is something to walk into
  else if (early) dawn()
  else if (!travelling()) { dawn(); travel({ kind: 'jar', name: 'Unfolding the world', go: () => {}, arrival: () => game.arrival(), land: () => game.land(), under: true }) }
  /** again: the game goes right on, only drawn anew. */
  return (again: boolean) => {
    redraw(again)
    if (again && driving) kept = { when: performance.now(), car: driving.car, at: hood.where(driving.car.x, driving.car.z) }
    cancelAnimationFrame(frame)
    hostedBy(null)
    removeEventListener('pagehide', leaving, true)
    // whoever goes home from out there is not out there any more
    onBoard(null)
    ahead?.drop()
    trip?.rest()
    trip = null
    out?.dispose()
    letGoOfKeys()
    removeEventListener('keydown', keydown, true)
    removeEventListener('keyup', keyup, true)
    removeEventListener('blur', drop)
    document.removeEventListener('pointerlockchange', caught)
    canvas.removeEventListener('pointerdown', down)
    canvas.removeEventListener('wheel', wheel)
    canvas.removeEventListener('pointermove', move)
    canvas.removeEventListener('pointerup', up)
    canvas.removeEventListener('pointercancel', up)
    setGame(null)
    remember()
    letGo()
    if (driving) driving.group.visible = !(driving.away = false)
    rig?.root.removeFromParent()
    for (const key of [...hood.cars.keys()]) if (mine.some((c) => c.key === key) || key.startsWith('taken')) hood.tow(key)
    looseWalk([])
    uploadBy(null)
    sail.dispose()
    traffic.dispose()
    company.dispose()
    titles.dispose()
    sound.stop()
    sky.dispose()
    grass.dispose()
    garden.dispose()
    home_.dispose()
    mail.dispose()
    chores.dispose()
    closeTill(false)
    treats.dispose()
    sips.dispose()
    stores.dispose()
    lab.dispose()
    hatch.dispose()
    unfilm()
    doorstep.dispose()
    decor.dispose()
    perks.clear()
    hearWith(null)
    opener.dispose()
    puddles.dispose()
    gate.dispose()
    taps.dispose()
    season.dispose()
    skulks.dispose()
    stops.dispose()
    hand.dispose()
    hush()
    cab.dispose()
    goal.dispose()
    flag.dispose()
    jobs.dispose(again)
    pets.dispose()
    toys.dispose()
    walks.dispose()
    golf.dispose()
    rake.dispose()
    trail.dispose()
    effects.dispose()
    weather.dispose()
    bureaus.dispose()
    monuments.dispose()
    hood.snow(0)
    hood.tellLots(false)
    light.intensity = 0
    hood.jump(0, 0)
    model.root.position.set(0, 0, 0)
    model.root.visible = true
    model.seenFrom(0)
    hood.cull(null)
    person.root.removeFromParent()
    person.dispose()
    v.controls.enabled = true
    jetted.stop()
    setHud({ driving: null, flight: null, caught: false, pin: false })
    unsay()
    onAim(null)
  }
}
