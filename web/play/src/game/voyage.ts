/**
 * Off the earth. The sun and its planets stand where they do today, at their real size and distance; what changes is the size of
 * whoever travels: as tall as a person, or so tall that the planets are marbles. On the ones with a ground one can land and walk.
 */
import { serverNow } from '@/rules/base/clock'
import * as T from 'three'
import type { Orbits, Where } from '@/rules/base/answers'
import type { OutAt } from '@/rules/base/here'
import { BODIES, type Body, between, body, type BodyId, daysAt, DEEPEST, earthrise, fromGlobe, indoors, onGlobe, orbit, placeOf, pressure, siteAt, siteNamed, type Site, SITES, slowed, starOf, SURE, sure, timeOf, turnOf, type V3, wild } from '@/rules/space/planets'
import { groundOf } from '@/rules/space/footing'
import { beyond, hold, led, LOOK } from '@/rules/places/bounds'
import { BASE_NAME } from '@/rules/places/moonbase'
import { closest, haltAt, THERE, isMade, type MadeId, rootOf, sighted, systemOf } from '@/rules/space/systems'
import { findsOn } from '@/rules/space/species'
import { spotOut } from '@/rules/play/party'
import { finds, record, watchFinds } from '@/state/finds'
import { startWildlife, type Wildlife } from '@/scene/space/wildlife'
import { STARS } from '@/rules/space/stars'
import { frameAt, lightAt, momentHere } from '@/scene/light/daylight'
import { dice } from '@/rules/base/rough'
import { plan, planned } from '@/state/course'
import { hud, note, playing, setHud, setVoyage, type Strip, wasMeant, stepBack } from '@/state/game'
import { RADIUS } from '@/rules/base/ball'
import { pushed, rushes, type Thumb, thumbOn, WALKS } from '@/rules/base/thumb'
import { upright } from '@/rules/base/upright'
import { ANDROMEDA, EDGE } from '@/rules/space/beyond'
import { bend, caught as taken } from '@/rules/universes/culdesac'
import { CHARGE, cruise, type Engine, engineOf, GIVE, GRACE, grip, minutes, push, shove, steady, still as resting, times, TOP, type Warp, worthIt } from '@/rules/space/warp'
import { basis, carve, jerk, leans, LEAVES, pull, RETURNS, speedAt, turning, TURNS, type Wheel, wheel as newWheel } from '@/rules/space/flight'
import { buildAir } from '@/scene/earth/air'
import { type Camp, startCamp } from '@/game/work/camp'
import type { Company } from './company'
import { startFellows } from './fellows'
import { LIGHT_YEAR, POLE, TO_MIDDLE } from '@/rules/space/galaxy'
import { buildGalaxy } from '@/scene/space/galaxy'
import { buildDeep } from '@/scene/space/deep'
import { buildHole, SEEN } from '@/scene/space/hole'
import { BEHIND, GLOW, SISTERS } from '@/scene/kit/skies'
import { buildMurk } from '@/scene/space/murk'
import { buildHeaven, COOL, sparks } from '@/scene/space/heaven'
import { buildSights } from '@/scene/space/sights'
import { type Eye, EYES, isSight, lieOf, nextEye, SIGHTS } from '@/rules/space/sights'
import { AIMS } from '@/rules/space/beyond'
import { isFar, wholeOf } from '@/rules/space/deep'
import { buildGlobe, earthSheet, type Globe, globeOf } from '@/scene/earth/globe'
import { startNotches } from '@/engine/input/notch'
import { takeMouse, theirs } from '@/engine/input/keys'
import { padded, rumble, stick } from '@/engine/input/pad'
import { type Find, startGather } from '@/game/hands/gather'
import { BUILT } from '@/rules/story/journey'
import { FIRST, knows, WRECK } from '@/rules/story/story'
import { fenced, GOLD, TURNED } from '@/rules/story/encore'
import { news } from '@/rules/story/passing'
import { AU, DARK, type End, endOf, ENDS, push as pushes, reachOf, reached, RIM, type Ring, ringOf, sunAt, sunlight, tooFar } from '@/rules/space/range'
import { stopOn } from '@/rules/story/stops'
import { runStop, type Running } from './stops'
import { answer, ask, deed, did, faint, gather, moment, running, speak, story } from '@/state/story'
import { closeTill, tillKey, tillWalk, tillWheel } from '@/state/till'
import { startTreats } from '@/game/hands/treats'
import { flip, reach, rowOf, startHand, TOOLS, tools, turnTo as turnTo_, useUp, working } from '@/game/hands/tools'
import { ofPlant, ofStone, tellLoad } from '@/rules/things/goods'
import { offEarth, still } from '@/scene/earth/land'
import { SUN_PAINT, sunUniforms } from '@/scene/earth/sky'
import { theQuilt } from '@/scene/earth/quilt'
import { onTheWay, outOfTheSky, SKY } from '@/rules/space/called'
import { type Berth, type Ship, underWay } from '@/rules/space/calling'
import { toward } from '@/rules/story/moments'
import { berthAt, pressFob, SHIP, standsAt, tellFeet } from '@/state/moored'
import type { Lead } from './sail'
import { buildWarp } from '@/scene/space/warp'
import { startBlaster } from '@/game/hands/blaster'
import { RELICS } from '@/scene/things/relics'
import { buildShip, hullOf, REACH, SEATS, STANDS } from '@/scene/vehicles/ship'
import { call } from '@/state/live'
import { beaconsOf, type Beacon, faces, marked, spotOn } from '@/rules/space/beacons'
import { me as myself } from '@/state/me'
import { BOWL, buildPerson } from '@/scene/people/person'
import type { View } from '@/ui/Stack'
import { cameBy, heardBy, type How, travel, travelling } from './portal'
import { calm as shot, dial, eager, later, onward, through } from './dial'
import { startFence } from './fence'
import { startGate } from './gate'
import { startOpener } from './opener'
import { startPuddles } from './hands/puddles'
import { shade } from '@/state/palette'
import { noPortal } from '@/rules/things/fluids'
import { earn, purse } from '@/state/purse'
import { inside as within } from '@/rules/home/house'
import { berth as spotFor, LOW, PADS, sink } from '@/rules/space/landing'
import type { Point } from '@/rules/home/plan'
import { keepOut } from '@/rules/play/walk'
import { flown } from '@/rules/things/pack'
import { thinShadow } from '@/engine/render/shade'
import { placed } from '@/scene/homes/shell'
import { startSound } from '@/engine/sound/sound'
import { hearWith, play as hoot } from '@/engine/sound/noises'
import { has as owns, startPerks } from '@/game/hands/perks'
import { startLift } from '@/game/hands/lift'
import { BLUE, comeOut } from '@/game/lab/hatchgate'
import { startFarEnd } from '@/game/lab/under'
import { startFall } from './fall'
import { PLACE } from '@/rules/places/ward'
import { startGolf, startOldClub } from '@/game/hands/golf'
import { doorSpot, startWayBack, WAY_OUT, type WayBack } from './wayback'
import { doorStands, startAt, startOut, stay } from '@/engine/base/start'
import { type CraftId, follow as heed, seenOn } from '@/rules/space/orbiters'
import { startFleet } from '@/scene/things/orbiters'
import { buildPrints, buildSurface, furnishSite, type Land, landOf, lookAt, lookOf, scrap, SHADE } from '@/scene/space/surface'
import { god } from '@/state/god'
import { wishes } from '@/engine/base/wishes'
import { colorOf, outpostAt, outposts, watchOutposts } from '@/state/outposts'
import { brim, buildUniverses } from '@/universes/universes'
import { type Machines, startMachines } from '@/scene/things/machines'
import { minePads, mineSwept, startMine } from '@/game/work/mine'
import { hides, hostedBy, playing as watching, quit, roll } from './moments'
import { startMoonDoor } from '@/game/places/moondoor'
import { type Base, basePads, baseSwept, startBase } from '@/game/places/moonbase'
import { startWreck } from '@/game/places/wreck'
import { type Lander, landerParts, type Seated, startLanding } from '@/game/places/launch/landing'
import { ask as askFor, goOn, rush, type Steps, warm } from '@/engine/render/warm'
import { LANDING } from '@/rules/space/launch'
import { layTown, LEVEL, type Town } from '@/game/places/towns'
import { startScrap } from '@/game/places/inns'
import { face as faceOf } from '@/state/people'
import { heldBy, HOLDS, standings } from '@/rules/space/outposts'

export type Bound = { /** In the seat next to the crate, a mile over the ground. */ seat?: Seated; space: BodyId; /** Where to land right away. */ site?: string; /** Over which part of the earth one left it. */ over?: { lat: number; lon: number }; /** In the ship, and just where. */ ship?: Sailing; /** High over the galaxy rather than close by. */ above?: boolean; /** Where one stood there. */ stood?: Stood; /** Up in the air over it, in the ship, which came along through the door. */ wheel?: true }
type Stood = { me: V3; yaw: number; pitch: number; aboard: boolean; craft: { x: number; y: number; z: number; yaw: number; roll: number } | null }
/** Where somebody is out there, in a way that can be written down. */
export type Away = { space: BodyId; site?: string; stood?: Stood; ship?: { on: BodyId; at: V3; turn: number[] } }
export const backOut = ({ space, site, stood, ship }: Away): Bound => ({ space, site, stood, ...(ship && !site && { ship: { on: ship.on, at: ship.at, turn: new T.Quaternion(...(ship.turn as [number, number, number, number])), pace: [0, 0, 0] as V3 } }) })
/** Where the ship is, in feet from the middle of a globe that has its north pole up, which way it is turned there, and how fast it goes. */
export type Sailing = { on: BodyId; at: V3; turn: T.Quaternion; pace: V3; /** Where the light comes from down there, and whether it is day. */ light?: T.Vector3; day?: number; haze?: T.Color; /** The keys that are held, which nobody should have to press again. */ keys?: string[]; /** And the thumb on the stick. */ thumb?: Thumb | null; boost?: boolean; /** On the way home by itself. */ homing?: boolean }
type Options = { paper: string; again: () => void; onStop: () => void; /** Takes over once the ship is back in the air of the earth. */ landed?: (s: Sailing) => void; /** Where the ship belongs on the earth, once that is known. */ home?: () => { lat: number; lon: number } | null; /** What that place is called, when it isn't home. */ nest?: () => string | null; /** Where the ship belongs at home, once that is known. */ yard?: () => Berth | null
  /** The other players, what they hear of one, and whoever flies the ship one rides along in. */
  company?: Company; tell?: (out: OutAt, seconds: number) => void; lead?: () => Lead | null; /** Gets into somebody's ship. */ join?: (pilot: string) => void; /** From here on one goes one's own way. */ alone?: () => void; /** Every second or so: whoever looks after it may write down where one is. */ keep?: () => void }
const FT = 0.0003048 // kilometers in a foot, and a unit is a foot to whoever is as tall as a person
const NEAR = 20_000 // units; what is further off is drawn closer and smaller by as much, or it would be cut off
const [SMALL, LARGE] = [FT, 2.5e8]
const AWAY: Record<string, number> = { earth: 3.4, moon: 3.4, sun: 4, saturn: 5.5, hole: 21, andromeda: 21 }
const CRAFTS = BODIES.filter((b) => b.craft)
const TEMPO = [0, 1 / 24, 1, 12] // days a second
const TEMPOS = ['Time as it is', 'An hour a second', 'A day a second', 'Twelve days a second']
/** Some of the stars that everybody knows, by right ascension in hours and declination in degrees, and how they are joined up. */
const FIGURES: [stars: [number, number][], lines: [number, number][]][] = [
  [[[5.919, 7.41], [5.419, 6.35], [5.533, -0.3], [5.604, -1.2], [5.679, -1.94], [5.242, -8.2], [5.796, -9.67]], [[0, 1], [1, 2], [2, 3], [3, 4], [4, 0], [2, 5], [4, 6], [5, 6]]],
  [[[11.062, 61.75], [11.031, 56.38], [11.897, 53.69], [12.257, 57.03], [12.9, 55.96], [13.399, 54.93], [13.792, 49.31]], [[0, 1], [1, 2], [2, 3], [3, 0], [3, 4], [4, 5], [5, 6]]],
  [[[0.153, 59.15], [0.675, 56.54], [0.945, 60.72], [1.43, 60.24], [1.907, 63.67]], [[0, 1], [1, 2], [2, 3], [3, 4]]],
  [[[12.443, -63.1], [12.795, -59.69], [12.519, -57.11], [12.252, -58.75]], [[0, 2], [1, 3]]],
  [[[20.69, 45.28], [20.37, 40.26], [19.512, 27.96], [20.77, 33.97], [19.749, 45.13]], [[0, 1], [1, 2], [3, 1], [1, 4]]],
  [[[10.139, 11.97], [10.333, 19.84], [11.235, 20.52], [11.818, 14.57], [11.237, 15.43]], [[0, 1], [1, 2], [2, 3], [3, 4], [4, 0]]],
  [[[16.006, -22.62], [16.49, -26.43], [16.836, -34.29], [17.622, -43], [17.56, -37.1]], [[0, 1], [1, 2], [2, 3], [3, 4]]],
]
const LEAN = new T.Quaternion().setFromAxisAngle(new T.Vector3(1, 0, 0), (-23.44 * Math.PI) / 180) // in June the north leans to the sun
/** From lying flat to the way the galaxy lies. */
const FLAT = new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), new T.Vector3(...POLE))
const long = (km: number, suns = true) => {
  const miles = km / 1.609344
  const { metric } = wishes()
  const [n, unit] = metric ? (km < 1 ? [km * 1000, 'm'] : [km, 'km']) : miles < 0.2 ? [km / FT, 'ft'] : [miles, 'miles']
  if (suns && km > LIGHT_YEAR * 1e6) return `${km > LIGHT_YEAR * 1e9 ? `${(km / LIGHT_YEAR / 1e9).toFixed(1)} billion` : `${(km / LIGHT_YEAR / 1e6).toFixed(2)} million`} light years`
  if (suns && km > LIGHT_YEAR * 0.1) return `${km > LIGHT_YEAR * 100 ? Math.round(km / LIGHT_YEAR).toLocaleString('en-US') : (km / LIGHT_YEAR).toFixed(1)} light years`
  if (suns && km > 1.5e8) return `${(km / 149_597_870.7).toFixed(1)} times the way from home to the sun`
  return n >= 1e6 ? `${(n / 1e6).toFixed(1)} million ${unit}` : `${n < 20 ? n.toFixed(1) : Math.round(n).toLocaleString('en-US')} ${unit}`
}
/** How fast that is, in words that still mean something. */
const swift = (feet: number) => {
  const km = feet * FT
  const light = km / 299_792
  const years = km / LIGHT_YEAR
  if (years > 0.5) return `${years > 1e9 ? `${(years / 1e9).toFixed(1)} billion` : years > 1e6 ? `${(years / 1e6).toFixed(1)} million` : years > 100 ? Math.round(years).toLocaleString('en-US') : years.toFixed(1)} light years a second`
  if (light > 1e6) return `${light > 1e9 ? `${(light / 1e9).toFixed(1)} billion` : `${(light / 1e6).toFixed(1)} million`} times as fast as light`
  if (km > 299_792 * 0.1) return `${(km / 299_792).toFixed(km > 3e6 ? 0 : 1)} times as fast as light`
  const { metric } = wishes()
  return `${Math.round(metric ? km * 3600 : feet * 0.6818).toLocaleString('en-US')} ${metric ? 'km/h' : 'mph'}`
}
/** What a planet is as a dot, which is all there is of it from far enough. */
const DOTS: Partial<Record<BodyId, string>> = { proximab: '#c46a4a', trappiste: '#9fc4d8', keplerb: '#dcb7b4', twindunes: '#f0c070', thursday: '#8fb0a0', diner: '#ff9a3c', andromeda: '#d8c8ff', pillars: '#ef8a5c', cliffs: '#e0a050', ringnebula: '#7fd0c0', phantom: '#b9ccff', cartwheel: '#ffc9e4', quintet: '#ffe3ae', sun: '#ffd84a', mercury: '#b9a48c', venus: '#f2cf73', earth: '#4aa8ff', moon: '#d8d2c4', mars: '#f0683a', jupiter: '#e2a873', saturn: '#ecca7c', uranus: '#8fe3e0', neptune: '#5a7bff', pluto: '#e3c8ac', hole: '#ff9a3c' }
const dotOf = (b: Body) => DOTS[b.id] ?? b.star ?? (b.craft ? '#d8f4ff' : '#ffffff')
let earthDrawn: HTMLCanvasElement | null = null

/** The same with a rim of ink, to be seen on a pale globe as well. */
const rimmed = (s: { fragmentShader: string }) => void (s.fragmentShader = s.fragmentShader.replace('#include <clipping_planes_fragment>', 'float rim_ = length(gl_PointCoord - 0.5); if (rim_ > 0.5) discard;').replace('#include <opaque_fragment>', 'if (rim_ > 0.31) outgoingLight = vec3(0.004, 0.003, 0.014);\n#include <opaque_fragment>'))
const round = (s: { fragmentShader: string }) => void (s.fragmentShader = s.fragmentShader.replace('#include <clipping_planes_fragment>', 'if (length(gl_PointCoord - 0.5) > 0.5) discard;'))

/**
 * The way out there. It takes a moment to make, so that it is made on the way up and waits: `ready` has everything prepared for the
 * first picture, `start` takes over the screen and the keys, and `rest` gives them back.
 */
export function voyage(v: View, { paper, again, onStop, landed, home, nest: nestName, yard, company, tell, lead: leader, join, alone, keep }: Options) {
  const canvas = v.renderer.domElement
  const eyes = v.eyes
  let lens = { near: eyes.near, far: eyes.far, fov: eyes.fov }
  const sound = startSound()
  const perks = startPerks(false)
  const person = buildPerson(paper, myself()?.looks ?? undefined)
  person.root.traverse((o) => { if (o instanceof T.Mesh || o instanceof T.LineSegments) for (const m of [o.material].flat() as T.Material[]) still(m) })
  // a bowl over the head, which is all a suit needs in a cartoon
  const bowl = new T.Mesh(new T.SphereGeometry(BOWL, 24, 16), still(new T.MeshBasicMaterial({ color: '#bfefff', transparent: true, opacity: 0.22, depthWrite: false })))
  /** Where nobody needs a suit. */
  let airy = false
  person.head.add(bowl)
  const lift = startLift(false)
  /** The jetpack: whether it is on, and whether it is pushing right now. The same one as at home. */
  let [packed, jet] = [true, false]
  const calm = matchMedia('(prefers-reduced-motion: reduce)')

  // ---------- space ----------
  const space = new T.Scene()
  space.background = new T.Color('#0b0820')
  const [sun, dim] = [new T.DirectionalLight('#fff3dc', Math.PI * 0.95), new T.AmbientLight('#8c94d8', Math.PI * 0.34)]
  /** Whatever turns its back to the sun still has an edge of light: from behind it, and a little from under. */
  const cool = new T.DirectionalLight(COOL, 0)
  space.add(sun, sun.target, dim, cool, cool.target)
  /** Everything there is to see now: what is always there, and the made up stars that somebody is at or on the way to. */
  let all: Body[] = [...BODIES]
  const globes = new Map<BodyId, Globe>(BODIES.filter((b) => !b.craft).map((b) => [b.id, globeOf(b)]))
  for (const g of globes.values()) space.add(g.root)
  /** Those that hang over a place which was there before anybody knew what the earth looks like. */
  const blank = new Set<Globe>()
  const drawEarth = () => {
    if (earthDrawn) return
    earthSheet().then((drawn) => {
      earthDrawn = drawn
      globeOf(body('earth')).redraw(earthDrawn)
      for (const g of blank) g.redraw(earthDrawn)
      blank.clear()
    }).catch((e: Error) => console.warn('No globe:', e.message))
  }
  drawEarth()
  /** band: whether the galaxy is painted on as well, for wherever it isn't there itself. */
  function starry(turned: T.Quaternion, band = true) {
    const root = new T.Group()
    const roll = dice(77)
    const made: T.Vector3[][] = [[], [], []]
    for (let i = 0; i < 2600; i++) {
      const p = new T.Vector3().setFromSphericalCoords(9000, Math.acos(roll() * 2 - 1), roll() * Math.PI * 2)
      // more of them along a band across the sky
      if (roll() < 0.45) { if (!band) continue; p.y *= 0.12; p.applyQuaternion(FLAT).setLength(9000) }
      made[roll() < 0.72 ? 0 : roll() < 0.8 ? 1 : 2].push(p)
    }
    const lines: T.Vector3[] = []
    for (const [stars, joined] of FIGURES) {
      const all = stars.map(([h, d]) => new T.Vector3(...onGlobe(d, h * 15)).applyQuaternion(LEAN).multiplyScalar(8900))
      made[2].push(...all, ...all)
      for (const [a, b] of joined) {
        // short of the stars, as one would draw it
        const gap = all[b].clone().sub(all[a]).multiplyScalar(0.12)
        lines.push(all[a].clone().add(gap), all[b].clone().sub(gap))
      }
    }
    // the same ones as over a back yard
    for (const [h, up, bright] of STARS) made[bright > 1.9 ? 1 : 2].push(new T.Vector3(...onGlobe(up, h * 15)).applyQuaternion(LEAN).multiplyScalar(8900))
    const plain = { fog: false, depthTest: false, depthWrite: false }
    made.forEach((points, i) => {
      const o = new T.Points(new T.BufferGeometry().setFromPoints(points), still(new T.PointsMaterial({ color: ['#8d8ac0', '#d9d4f2', '#fff6d8'][i], size: [1.6, 2.4, 4][i], sizeAttenuation: false, ...plain })))
      o.renderOrder = -100
      o.frustumCulled = false
      root.add(o)
    })
    const drawn = new T.LineSegments(new T.BufferGeometry().setFromPoints(lines), still(new T.LineBasicMaterial({ color: '#5d5a9c', ...plain })))
    drawn.renderOrder = -101
    drawn.frustumCulled = false
    root.add(drawn, sparks())
    root.quaternion.copy(turned)
    return root
  }
  const dark = new T.Color('#0b0820')
  const quilt = theQuilt()
  const stars = starry(new T.Quaternion(), false)
  const heaven = buildHeaven()
  const galaxy = buildGalaxy()
  const andromeda = buildGalaxy({ middle: placeOf('andromeda', 0), x: ANDROMEDA.long, y: ANDROMEDA.up, stars: THERE.stars, clouds: 900, seed: THERE.seed })
  /** The stars without a number, and all the other galaxies: see deep.ts. */
  const deep = buildDeep()
  /** How much one is in one of those. */
  let far_ = 0
  const warp = buildWarp()
  const universes = buildUniverses()
  /** How far one is out of all of them, from 0 to 1: there are no stars out there. */
  let nowhere = 0
  let jump: Warp = resting()
  /** How much wider than usual one sees, in degrees, and how far the ship is ahead of whoever films it. */
  let [stretch, burst] = [0, 0]
  const hole = buildHole()
  const murk = buildMurk()
  const sights = buildSights()
  /** What one sees with. */
  let eye: Eye = 'plain'
  /** Whether the photograph of a place is held up in front of it. */
  let real = false
  space.add(heaven.mesh, deep.root, stars, galaxy.root, andromeda.root, hole.mesh, murk.mesh, sights.root, warp.root, universes.root)
  /** A name on a slip of paper, always as large. */
  function label(text: string, color = '#f6eede') {
    const c = document.createElement('canvas')
    const p = c.getContext('2d')!
    const font = `800 54px ${getComputedStyle(document.body).fontFamily}`
    p.font = font
    // some names are longer than others
    ;[c.width, c.height] = [Math.max(512, Math.ceil(p.measureText(text).width) + 40), 96]
    p.font = font
    p.textAlign = 'center'
    p.textBaseline = 'middle'
    Object.assign(p, { lineWidth: 12, lineJoin: 'round', strokeStyle: '#0b0820', fillStyle: color })
    p.strokeText(text, c.width / 2, 48)
    p.fillText(text, c.width / 2, 48)
    const map = new T.CanvasTexture(c)
    map.colorSpace = T.SRGBColorSpace
    const s = new T.Sprite(still(new T.SpriteMaterial({ map, sizeAttenuation: false, depthTest: false, depthWrite: false, transparent: true })))
    s.scale.set((0.2 * c.width) / 512, 0.0375, 1)
    s.renderOrder = 50
    return s
  }
  const names = new Map(BODIES.map((b) => [b.id, label(b.name)]))
  for (const s of names.values()) space.add(s)
  /** All of it at once, which is the sun as far as steering goes. */
  const ours = label('Our universe')
  space.add(ours)
  let out = false
  const called = (id: BodyId) => (out && id === 'sun' ? 'our universe' : body(id).name.replace('The', 'the'))
  const dotted = (b: Body) => {
    const o = new T.Points(new T.BufferGeometry().setFromPoints([new T.Vector3()]), still(new T.PointsMaterial({ color: dotOf(b), size: b.star ? 7 : b.craft ? 4 : b.id === 'moon' ? 5 : 9, sizeAttenuation: false, depthTest: false, depthWrite: false })))
    o.material.onBeforeCompile = round
    o.material.customProgramCacheKey = () => 'dot'
    o.frustumCulled = false
    o.renderOrder = 45
    space.add(o)
    return o
  }
  const dots = new Map(BODIES.map((b) => [b.id, dotted(b)] as const))
  /** The sun is a good deal larger than life, as it is from a back yard, up to where one is close enough for the real thing. */
  const shining = sunUniforms()
  shining.warm.value.set('#ffd27a')
  const halo = new T.Mesh(new T.PlaneGeometry(22, 22), still(new T.ShaderMaterial({
    // not transparent as far as three knows, or it would come after everything solid, and so over it
    uniforms: shining, depthTest: false, depthWrite: false,
    blending: T.CustomBlending, blendSrc: T.SrcAlphaFactor, blendDst: T.OneMinusSrcAlphaFactor, blendSrcAlpha: T.OneFactor, blendDstAlpha: T.OneMinusSrcAlphaFactor,
    vertexShader: 'varying vec2 at; void main() { at = uv * 2.0 - 1.0; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `varying vec2 at; ${SUN_PAINT}`,
  })))
  halo.renderOrder = -99
  halo.frustumCulled = false
  space.add(halo)
  /** Everybody's outposts, as dots on the globes they are on, and a ring in the color of whoever holds all of one. */
  const flags = new Map<BodyId, T.Group>()
  let mighty = new Map<BodyId, string>()
  function plot() {
    const posts = outposts()
    const now = new Map<BodyId, string>()
    for (const b of all) {
      const old = flags.get(b.id)
      if (old) scrap(old)
      flags.delete(b.id)
      const here = posts.filter((o) => o.on === b.id)
      if (!here.length) continue
      const color = (who: string) => new T.Color(colorOf(who, who === myself()?.id ? !!myself()?.host : !!faceOf(who)?.host))
      const root = new T.Group()
      const spots = (size: number, colors: T.Color[], out: number) => {
        const g = new T.BufferGeometry().setFromPoints(here.map((o) => new T.Vector3(...onGlobe(o.lat, o.lon)).multiplyScalar(out)))
        g.setAttribute('color', new T.Float32BufferAttribute(colors.flatMap((c) => c.toArray()), 3))
        const m = still(new T.PointsMaterial({ size, sizeAttenuation: false, vertexColors: true, depthWrite: false }))
        m.onBeforeCompile = round
        m.customProgramCacheKey = () => 'dot'
        const o = new T.Points(g, m)
        o.frustumCulled = false
        return o
      }
      root.add(spots(15, here.map(() => new T.Color('#1d1526')), 1.004), spots(10, here.map((o) => color(o.who)), 1.006))
      const holder = heldBy(b.id, posts)
      if (holder) {
        now.set(b.id, holder.who)
        const belt = new T.Mesh(new T.TorusGeometry(1.32, 0.014, 6, 96).rotateX(Math.PI / 2 + 0.35), still(new T.MeshBasicMaterial({ color: color(holder.who) })))
        root.add(belt)
      }
      globes.get(b.id)?.root.add(root)
      flags.set(b.id, root)
    }
    // word of it gets around, but only when it happens
    if (known) for (const b of all) {
      const [was, is] = [mighty.get(b.id), now.get(b.id)]
      if (was === is) continue
      const name = body(b.id).name
      if (is === myself()?.id) {
        setHud({ big: `${name} is yours` })
        setTimeout(() => hud().big === `${name} is yours` && setHud({ big: null }), 5000)
        sound.chime(true)
      } else note(is ? `${name} is ${heldBy(b.id, posts)!.owner}’s now` : `Nobody holds ${name.replace('The', 'the')} any more`, 'space')
    }
    mighty = now
    on?.camp.refresh()
  }
  let known = false
  let unwatch = () => {}
  const POINTS = 256
  const paths = BODIES.filter((b) => orbit(b.id, 1).length).map((b) => {
    const km = orbit(b.id, POINTS)
    const g = new T.BufferGeometry().setAttribute('position', new T.BufferAttribute(new Float32Array(POINTS * 3), 3))
    const o = new T.LineLoop(g, still(new T.LineBasicMaterial({ color: '#7d78c8', transparent: true, opacity: 0.8, depthWrite: false })))
    o.frustumCulled = false
    space.add(o)
    return { id: b.id, km, g, o }
  })
  const reticle = new T.Mesh(new T.RingGeometry(0.75, 1, 40), still(new T.MeshBasicMaterial({ color: '#d9ff8f', side: T.DoubleSide, depthTest: false, transparent: true })))
  reticle.renderOrder = 40
  space.add(reticle)

  /** How far up, in feet, the ground of another world takes over from the globe. */
  const DOWN = 22_000
  /**
   * How high up that is seen from outside. The dark spot on the sun is as wide as a planet and the land on it only a few miles, with nothing to
   * see in between: so whoever has flown into the dark comes out of it right above the land.
   */
  const downOn = (id: BodyId) => (id === 'sun' ? 1.2e7 : DOWN)
  /** Seconds until the sun says again that there is nothing out there, and whether its wind has the ship. */
  let [blown, drawn] = [0, false]
  /** The haze over the land goes from what it was down there to what the sun makes of it. */
  const hazeOf = (there: T.Color, day: number, really: number) => there.clone().lerp(new T.Color('#231a4a').lerp(new T.Color('#b9ecf2'), day), really)
  let apart = 0
  let days = daysAt(serverNow())
  let tempo = 0
  /** Time goes by as it does everywhere, unless one makes it go faster. A slow computer doesn't fall behind. */
  function pass(seconds: number, halt: boolean) {
    if (tempo && !halt) { days += TEMPO[tempo] * seconds; apart = timeOf(days) - serverNow() } else if (!tempo) days = daysAt(serverNow() + apart)
  }
  /** Everything is measured from the body one is closest to, so that it takes one along on its way. */
  let anchor: BodyId = 'earth'
  let own: V3 = [0, 0, 0] // kilometers from its middle
  let k = 1 // kilometers to the unit
  let [yaw, pitch, behind] = [0, 0, false]
  const move = new T.Vector3()
  const where = new Map<BodyId, V3>()
  /** What `where` is measured from, in kilometers from the sun: the sun itself, or far outside the galaxy whichever star one is at. */
  let zero: V3 = [0, 0, 0]
  const settle = () => {
    const root = body((rootOf(anchor) ?? anchor) as BodyId).at
    zero = root && Math.hypot(...root) > LIGHT_YEAR * 2e5 && Math.hypot(...root) < EDGE ? root : [0, 0, 0]
    for (const b of all) where.set(b.id, placeOf(b.id, days, zero))
  }
  settle()
  /** Worlds that wait to be painted, one at a time, so that nobody notices. */
  let bare: Body[] = []
  const dress = (b: Body) => {
    const g = buildGlobe(b)
    globes.set(b.id, g)
    space.add(g.root)
    const f = flags.get(b.id)
    if (f) g.root.add(f)
  }
  /** Has a made up star and its worlds there, before anybody goes. */
  function bring(id: BodyId) {
    const fresh = systemOf(id).filter((b) => !all.includes(b))
    if (!fresh.length) return
    all = [...all, ...fresh]
    for (const b of fresh) {
      where.set(b.id, placeOf(b.id, days, zero))
      const s = label(b.name)
      s.visible = false
      space.add(s)
      names.set(b.id, s)
      dots.set(b.id, dotted(b))
    }
    bare.push(...fresh)
    const was = known
    known = false
    plot()
    known = was
  }
  /** And lets go of those that nobody is at any more. */
  function forsake() {
    const need = new Set([anchor, helm?.course, glide?.id, passing && where.has(passing.id) ? passing.id : null].map((id) => id && rootOf(id)))
    const gone = all.filter((b) => isMade(b.id) && !need.has(rootOf(b.id)!))
    if (!gone.length) return
    all = all.filter((b) => !gone.includes(b))
    bare = bare.filter((b) => !gone.includes(b))
    for (const { id } of gone) {
      const [g, s, d, f] = [globes.get(id), names.get(id)!, dots.get(id)!, flags.get(id)]
      if (f) scrap(f)
      if (g) g.root.removeFromParent(), g.dispose()
      s.removeFromParent()
      s.material.map?.dispose()
      s.material.dispose()
      scrap(d)
      for (const m of [globes, names, dots, flags, where] as Map<BodyId, unknown>[]) m.delete(id)
    }
  }
  /** A star far off that the nose points at, and what marks it. */
  let sight: MadeId | null = null
  const mark = new T.Sprite(still(new T.SpriteMaterial({ map: (() => {
    const c = document.createElement('canvas')
    c.width = c.height = 64
    const p = c.getContext('2d')!
    Object.assign(p, { strokeStyle: '#d9ff8f', lineWidth: 5, lineCap: 'round' })
    for (let i = 0; i < 4; i++) { p.beginPath(); p.arc(32, 32, 25, i * 1.571 + 0.35, i * 1.571 + 1.22); p.stroke() }
    return new T.CanvasTexture(c)
  })(), sizeAttenuation: false, depthTest: false, depthWrite: false, transparent: true })))
  mark.scale.setScalar(0.034)
  mark.renderOrder = 51
  mark.visible = false
  let tag: T.Sprite | null = null
  const strip = (s: T.Sprite) => { s.removeFromParent(); s.material.map?.dispose(); s.material.dispose() }
  space.add(mark)
  function spy(id: MadeId | null) {
    if (id === sight) return
    sight = id
    if (tag) strip(tag)
    tag = id ? label(body(id).name) : null
    if (tag) space.add(tag)
  }
  /** Seconds that the names of everything around one's star still show, after a look around with the scanner. */
  let pulse = 0
  /** Stations, telescopes and the like, and the one the ship keeps company with. */
  const fleet = startFleet(space)
  /** Asks where everything around the earth is by now. Without an answer it flies as high and as fast as it should, just not in the right spot. */
  const track = () => void call<Orbits>('GET', '/api/world/orbits').then((o) => {
    for (const [id, e] of Object.entries(o.named)) heed(id as CraftId, e)
    heed('gps', o.gps[0] ?? null)
    heed('starlink', o.starlink[0] ?? null)
    fleet.real([...o.gps.slice(1), ...o.starlink.slice(1)], daysAt(serverNow()))
  }, () => {})
  track()
  const tracking = setInterval(track, 3 * 3_600_000)
  let beside: Body | null = null
  /** What the story waits for out here, and what there is to talk about. The first look belongs to whoever looks: nobody says anything for a while. */
  let was_: { at: BodyId; own: V3 } | null = null
  /** Since when, by the clock: not in frames, or a slow machine has to look for twice as long. */
  let looked = 0
  function goingBy() {
    if (jump.phase === 'on' || hud().talk) return
    const b = body(anchor)
    const now = new T.Vector3(...own).applyQuaternion(lean(anchor).invert()).toArray() as V3
    const r = size(own)
    const { tell, talk } = news(story(), { at: anchor, own: now, was: was_?.at === anchor ? was_.own : now, radius: b.radius, pressure: b.gas ? pressure(b.radius - r) : 0, slow: b.dark ? slowed(r / b.radius) : 1, beside: beside?.id ?? null, eye, real })
    was_ = { at: anchor, own: now }
    // what goes by in a moment counts at once
    for (const what of tell.filter((w) => /^(gap|through|deep|clear|slow):/.test(w))) did(what)
    const rest = tell.filter((w) => !/^(gap|through|deep|clear|slow):/.test(w))
    if (!rest.length && !talk) return void (looked = 0)
    looked ||= performance.now()
    if (performance.now() - looked < 3000) return
    looked = 0
    if (rest.length) return rest.forEach((w) => did(w))
    const [on_, t] = talk!
    document.exitPointerLock?.()
    ask(t.who, t.lines, t.options, (n) => speak(t.who, [t.replies[n]], () => { if (t.right === undefined || n === t.right) sound.chime(true), did(on_) }))
  }
  let carried = 0
  /** Which star one is at, or has just left. */
  let berth: BodyId | null = null
  /** How many of its own radii one stops in front of something. */
  const awayFrom = (b: Body) => AWAY[b.id] ?? (b.mist ? (isMade(b.id) ? 1.9 : 2.3) : b.star && isMade(b.id) ? haltAt(b) : b.rings ? 5.5 : 3.6)
  const lean = (id: BodyId) => new T.Quaternion().setFromAxisAngle(new T.Vector3(1, 0, 0), id === 'moon' ? 0 : -(body(id).tilt * Math.PI) / 180).multiply(new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 1, 0), turnOf(body(id), days)))
  const minus = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]]
  const size = (a: V3) => Math.hypot(...a)
  /** The way to whatever something has its light from: the closest star, or else just some way. */
  const sunward = (id: BodyId): V3 => {
    const s = starOf(id)
    return s && s !== id && where.has(s) && where.has(id) ? minus(where.get(s)!, where.get(id)!) : body(id).round && where.has(body(id).round!.id) ? minus(where.get(body(id).round!.id)!, where.get(id)!) : [0.8, 0.35, 0.5]
  }
  const sunFrom = (id: BodyId) => new T.Vector3(...sunward(id)).normalize()
  /** How much of where something that was built is right now is true. */
  const certain = (b: Body) => {
    if (sure(b) === 'made') return undefined
    if (b.round!.id !== 'earth') return 'This is where it really is right now, by NASA’s own tables'
    if (b.id === 'webb') return 'This is about where it really is right now'
    const seen = seenOn(b.id as CraftId)
    if (seen === undefined) return 'Its height and its path are the real ones. Where along it it is right now is our guess'
    const hours = Math.round((daysAt(serverNow()) - seen) * 24)
    return `This is where it really is right now, give or take a few miles. Last measured ${hours < 2 ? 'within the hour' : hours < 48 ? `${hours} hours ago` : `${Math.round(hours / 24)} days ago`}`
  }
  /** Turns to face the middle of something. */
  const face = ([x, y, z]: V3) => { yaw = Math.atan2(-x, -z); pitch = Math.asin(y / (Math.hypot(x, y, z) || 1)) }
  /** Puts one next to something, on its sunny side, at a size that suits it. */
  function visit(id: BodyId, over?: { lat: number; lon: number }, above = false) {
    bring(id)
    const b = body(id)
    anchor = id
    const way = new T.Vector3(...(b.star ? [1, 0.3, 0.6] as V3 : sunward(id))).normalize().applyAxisAngle(new T.Vector3(0, 1, 0), 0.7)
    // the disc around the hole is best seen from just over its edge
    way.y += b.dark ? 0.05 : 0.28
    // the one spot on it that anybody lives on is in view
    if (id === 'sun') { const s = siteNamed('umbra')!; way.set(...onGlobe(s.lat + 4, s.lon + 24)).applyQuaternion(lean('sun')) }
    // from where the picture was taken
    if (b.mist) way.set(...b.at!).negate().normalize().applyAxisAngle(new T.Vector3(0, 1, 0), 0.16)
    if (over) way.set(...onGlobe(over.lat, over.lon)).applyQuaternion(lean(id))
    if (b.craft) {
      // from a little above, with whatever it flies over below it
      const out = new T.Vector3(...minus(where.get(id)!, where.get(b.round!.id)!)).normalize()
      way.copy(sunFrom(id)).addScaledVector(out, -sunFrom(id).dot(out))
      if (way.lengthSq() < 0.02) way.crossVectors(out, new T.Vector3(0, 1, 0.1))
      // what goes around the sun has its light from below, so that is the side to look at
      way.normalize().applyAxisAngle(out, 0.8).addScaledVector(out, b.round!.id === 'sun' ? -1.1 : 0.5)
    }
    way.normalize().multiplyScalar(b.craft ? Math.max(b.radius * awayFrom(b), 0.03) : b.radius * awayFrom(b))
    own = way.toArray() as V3
    if (b.craft) {
      // one is next to it, but around whatever it goes around
      anchor = b.round!.id
      const p = minus(where.get(id)!, where.get(anchor)!)
      own = [p[0] + way.x, p[1] + way.y, p[2] + way.z]
      k = b.radius / 30
      face(minus([0, 0, 0], way.toArray() as V3))
      return void move.set(0, 0, 0)
    }
    if (above) own = POLE.map((v, i) => (v * 78_000 - TO_MIDDLE[i] * 52_000) * LIGHT_YEAR) as V3
    k = b.radius / 30
    face(minus([0, 0, 0], own))
    move.set(0, 0, 0)
  }
  visit('earth')

  // ---------- at the helm ----------
  type Helm = { q: T.Quaternion; pace: T.Vector3; power: number; bank: number; /** How the hull shows the turn it is in: how far its nose is ahead of the eyes. */ nose: { yaw: number; pitch: number }; wheel: Wheel; course: BodyId | null; light: T.Vector3 | null; day: number; haze: T.Color; quick: number; since: number; fast: number }
  let ship = buildShip(hullOf(myself()?.id))
  let whose = myself()?.id
  /** Whose ship it is, which shows by its color. */
  const hull = (who: string | undefined) => {
    if (who === whose) return
    whose = who
    const parent = ship.root.parent
    person.root.removeFromParent()
    ship.root.removeFromParent()
    ship.dispose()
    ship = buildShip(hullOf(who))
    parent?.add(ship.root)
  }
  const fellows = company ? startFellows(company, paper, label) : null
  /** Riding along with somebody: the seat, and which way one looks from it. */
  let guest = 0
  const glance = { yaw: 0, pitch: 0 }
  const air = buildAir(8700, false)
  air.mesh.renderOrder = -95
  space.add(air.mesh)
  let helm: Helm | null = null
  let homing = false
  /** Where the ship flies by itself, if that isn't home. */
  let heading: Beacon | null = null
  const nest = label('Home')
  nest.scale.multiplyScalar(0.8)
  nest.visible = false
  const pinned = new T.Points(new T.BufferGeometry().setFromPoints([new T.Vector3()]), still(new T.PointsMaterial({ color: '#ffd45c', size: 10, sizeAttenuation: false, depthTest: false, depthWrite: false })))
  pinned.material.onBeforeCompile = round
  pinned.material.customProgramCacheKey = () => 'dot'
  pinned.renderOrder = 46
  pinned.frustumCulled = false
  pinned.visible = false
  space.add(nest, pinned)
  /** The one place on the sun, by its name: nobody would look for it otherwise. */
  const spotted = label('Umbra')
  spotted.visible = false
  space.add(spotted)
  /** What is marked on the globe one flies around: a dot each, and a name where somebody lives or where the nose points. */
  let signs: { b: Beacon; n: T.Vector3; dot: T.Points<T.BufferGeometry, T.PointsMaterial>; s: T.Sprite }[] = []
  let signed = ''
  /** The one the nose points at. */
  let pointed: Beacon | null = null
  const SIGN = { own: '#8dfc5a', town: '#ffc93c', spot: '#ff8f4a' }
  function signpost(on: BodyId | null) {
    const all_ = on ? beaconsOf(on, outposts(), myself()?.id, knows(story())) : []
    const now = all_.map((b) => `${b.on} ${b.id} ${b.name} ${b.kind}`).join()
    if (now === signed) return
    signed = now
    for (const o of signs) { strip(o.s); o.dot.removeFromParent(); o.dot.geometry.dispose(); o.dot.material.dispose() }
    signs = all_.map((b) => {
      const dot = new T.Points(new T.BufferGeometry().setFromPoints([new T.Vector3()]), still(new T.PointsMaterial({ color: SIGN[b.kind], size: b.kind === 'spot' ? 13 : 18, sizeAttenuation: false, depthTest: false, depthWrite: false })))
      dot.material.onBeforeCompile = rimmed
      dot.material.customProgramCacheKey = () => 'rimmed dot'
      dot.renderOrder = 46
      dot.frustumCulled = false
      const s = label(b.name)
      s.scale.multiplyScalar(1.15)
      dot.visible = s.visible = false
      space.add(dot, s)
      return { b, n: new T.Vector3(...spotOn(b)), dot, s }
    })
  }
  let back = 31 // feet from the ship to the camera
  let room = 11 // and how much of that there is on foot
  /** Whoever flies sits in it. */
  function seat(on: boolean) {
    const to = on ? ship.root : null
    bowl.visible = !on && !airy
    if (on && person.root.parent !== to) {
      ship.root.add(person.root)
      person.root.rotation.set(0, 0, 0)
    }
    if (on) person.root.position.set(...SEATS[guest]), person.sit()
    person.root.visible = on && behind
  }
  /** Takes the wheel of the ship, wherever it is. */
  function board(s: Sailing) {
    bring(s.on)
    const l = lean(s.on)
    anchor = s.on
    own = new T.Vector3(...s.at).multiplyScalar(FT).applyQuaternion(l).toArray() as V3
    k = FT
    behind = true
    const q = l.clone().multiply(s.turn)
    helm = { q, nose: { yaw: 0, pitch: 0 }, wheel: newWheel(), pace: new T.Vector3(...s.pace).multiplyScalar(FT).applyQuaternion(l), power: 0, bank: 0, course: null, light: s.light?.clone().applyQuaternion(l) ?? null, day: s.day ?? 1, haze: s.haze ?? new T.Color('#b9f0dc'), quick: 0, since: 0, fast: 0 }
  }
  /** The other way around, for whoever takes over. */
  function sailing(): Sailing {
    const l = lean(anchor).invert()
    return { on: anchor, at: new T.Vector3(...own).multiplyScalar(1 / FT).applyQuaternion(l).toArray() as V3, turn: l.clone().multiply(helm!.q), pace: helm!.pace.clone().multiplyScalar(1 / FT).applyQuaternion(l).toArray() as V3 }
  }
  /** The ship next to something, looking at it, with some of its sunny side in view. */
  function arrive(id: BodyId, over?: { lat: number; lon: number }, above = false) {
    visit(id, over, above)
    // a whole galaxy is best met from outside, with all of it in view
    const whole_ = isMade(id) ? wholeOf(id) : null
    if (whole_) own = whole_.y.map((v, i) => (v * 1.0 - whole_.x[i] * 1.6) * body(id).radius) as V3
    if (id === 'andromeda') own = ANDROMEDA.up.map((v, i) => (v * 48_000 - ANDROMEDA.long[i] * 78_000) * LIGHT_YEAR) as V3
    const f = new T.Vector3(...(body(id).craft ? minus(minus(where.get(id)!, where.get(anchor)!), own) : minus([0, 0, 0], own))).normalize()
    const q = new T.Quaternion().setFromRotationMatrix(new T.Matrix4().lookAt(new T.Vector3(), f, body(id).craft ? new T.Vector3(...minus(where.get(id)!, where.get(body(id).round!.id)!)).normalize() : above ? new T.Vector3(...POLE) : whole_ ? new T.Vector3(...whole_.y) : id === 'andromeda' ? new T.Vector3(...ANDROMEDA.up) : isSight(id) ? new T.Vector3(...lieOf(...AIMS[id])[1]) : new T.Vector3(0, 1, 0)))
    // the nose a little under something small, or one's own ship would be in the way of it
    if (body(id).craft) q.multiply(new T.Quaternion().setFromAxisAngle(new T.Vector3(1, 0, 0), -0.2))
    k = FT
    helm = { q, nose: { yaw: 0, pitch: 0 }, wheel: newWheel(), pace: new T.Vector3(), power: 0, bank: 0, course: null, light: null, day: 1, haze: new T.Color('#b9f0dc'), quick: 0, since: 9, fast: 0 }
    behind = true
  }
  arrive('earth')

  // ---------- on the ground of something ----------
  /** Where the old golf club lies at Fra Mauro. */
  const OLD: Point = [-9, -17]
  /** How far the scanner reaches on foot, in feet. */
  const SCAN = 240
  const wave = { on: 0, at: new T.Vector3(), o: new T.Mesh(new T.CylinderGeometry(1, 1, 1, 72, 1, true), still(new T.MeshBasicMaterial({ color: '#d9ff8f', transparent: true, opacity: 0.4, side: T.DoubleSide, depthWrite: false, fog: false }))) }
  wave.o.frustumCulled = false
  type Ground = { /** The beam, and what it has cut. */ cutter: ReturnType<typeof startGather>; gone: Set<string>; finds: Find[]; /** What lives there, and the names that show over it for a while. */ wildlife: Wildlife | null; tags: { id: string; at: T.Vector3; s: T.Sprite; left: number; wait: number }[]; /** The ship, on its legs or in the air. */ craft: { x: number; y: number; z: number; yaw: number; roll: number; pitch?: number } | null; site: Site; on: BodyId; land: Land; scene: T.Scene; ground: ReturnType<typeof buildSurface>; prints: ReturnType<typeof buildPrints>; camp: Camp; /** Whoever lives here. */ town: Town | null; machines: Machines | null; /** What the story has to do here. */ stop: Running | null; wreck: ReturnType<typeof startWreck>; /** The Office's own, next to it. */ door: ReturnType<typeof startMoonDoor>; /** The crew's site on the moon, and the rover from it. */ base: Base | null; mine: ReturnType<typeof startMine>; /** The far end of the ring in the lab, while it holds. */ end: ReturnType<typeof startFarEnd>; /** The door home, for whoever has no ship here. */ back: WayBack | null; /** The club that was left here once. */ old: ReturnType<typeof startOldClub> | null; /** The one over the diner. */ pit: ReturnType<typeof buildHole> | null; /** What was here before anybody built. */ left: ReturnType<typeof furnishSite>['made']; things: ReturnType<typeof furnishSite>['made']; sun: T.DirectionalLight; sky: T.Object3D[]; globes: Globe[]; pull: number; gems: T.InstancedMesh; taken: Set<string>; spin: number }
  let on: Ground | null = null
  /** Somebody else's rocket, with oneself in it for as long as it takes. */
  let lander: Lander | null = null
  const cleared = new Map<string, Set<string>>()
  const hand = startHand(() => on!.scene, sound)
  const treats = startTreats(sound)
  const blaster = startBlaster(sound)
  const golf = startGolf(sound)
  const opener = startOpener(sound)
  const puddles = startPuddles(sound, false)
  const fall = startFall(sound)
  /** How far one has sunk into a door that opened under one. */
  let sinks = 0
  const gate = startGate(sound)
  const fence = startFence(sound)
  /** What is behind the fence, for whoever is under way by themselves. */
  const shut_ = (on: string) => fenced(story(), on) && !god() && !guest
  /** Where the ship is landing by itself. */
  let down_: { x: number; z: number } | null = null
  let ready_ = 0 // seconds the portal gun has been in the hand, since the dial was set
  let cutting_ = false // the button is held
  /** What is close enough to be cut. */
  function finds_(g: Ground): Find[] {
    const b = body(g.on)
    const near = (o: { x: number; z: number }) => Math.abs(o.x - me.x) < 60 && Math.abs(o.z - me.z) < 60
    return [
      ...g.ground.stones().filter(near).map((s): Find => ({ id: s.id, x: s.x, y: s.y + s.r * 0.3, z: s.z, r: s.r, size: s.r * 1.4, gives: ofStone(b, s.r, s.roll), color: g.ground.color, name: s.r > 1.4 ? 'A large stone' : 'A stone' })),
      ...(g.wildlife?.grown() ?? []).filter(near).map((p): Find => ({ id: p.id, x: p.x, y: p.y + Math.min(p.tall * 0.45, 5), z: p.z, r: Math.min(2.2, p.tall * 0.3), size: Math.sqrt(p.tall) * 0.7, gives: ofPlant(p.plant.form, p.tall), color: p.plant.leaf, name: p.plant.name })),
    ]
  }
  const me = { x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, grounded: true, walked: 0, step: 0, facing: 0 }
  let ride: { o: T.Object3D; yaw: number; speed: number; vy: number; y: number; air: number } | null = null
  let flying = false
  let aboard = false
  const gemAt = (land: Land, i: number, j: number) => {
    const roll = dice(i * 911 + j * 353 + 5)
    if (roll() > 0.16) return null
    const [x, z] = [(i + roll()) * 90, (j + roll()) * 90]
    return Math.hypot(x, z) < 50 ? null : new T.Vector3(x, land.height(x, z), z)
  }
  /** All there is at a site, a little at a time: whoever sits in a rocket looks out of a window meanwhile. */
  function* layOut(site: Site, /** One comes down there in somebody else's rocket. */ seated = false) {
    const look = lookAt(site)
    // those with an address have more kinds of ground to choose from
    const seed = [...site.id].reduce((a, c) => (a * 31 + c.charCodeAt(0)) % (rootOf(site.on)?.includes('-') ? 999_983 : 9973), 7)
    const wild_ = landOf(site.on, seed, site.town && LEVEL + 30)
    // what is always there keeps its level ground, whatever somebody builds next to it
    const kept = site.id === WRECK.site ? [...minePads(site), { x: 30, z: 14, r: 17 }, { x: 3, z: -13, r: 12 }, ...basePads(site)] : minePads(site)
    const raw = { ...wild_, level: (pads: Parameters<typeof wild_.level>[0]) => wild_.level([...kept, ...pads]) }
    raw.level([])
    let camp: Camp | null = null
    let town: Town | null = null
    /** The ground, and the floors on it. */
    const lay: Land = { height: (x, z) => Math.max(raw.height(x, z), camp?.floor(x, z) ?? -Infinity, town?.floor(x, z) ?? -Infinity), dark: raw.dark }
    const scene = new T.Scene()
    const color = new T.Color(look.sky ?? '#07060f')
    scene.background = color
    if (look.haze) scene.fog = new T.Fog(color, ...look.haze)
    const light = new T.DirectionalLight(look.sun, Math.PI * (site.night ? 0.3 : site.on === 'pluto' ? 0.7 : 1.05))
    light.castShadow = true
    light.shadow.mapSize.set(2048, 2048)
    thinShadow(v.renderer, light)
    Object.assign(light.shadow.camera, { left: -90, right: 90, top: 90, bottom: -90, near: 10, far: 500 })
    light.shadow.bias = -0.0006
    light.shadow.normalBias = 0.35
    // under a roof the light comes from the lamps, which is nearly from above
    const inside = indoors(site.on)
    const toSun = (site.on === 'diner' ? new T.Vector3(...GLOW) : look.way ? new T.Vector3(...look.way) : inside ? new T.Vector3(0.22, 1, 0.3) : new T.Vector3(0.7, look.sky ? 0.62 : 0.42, 0.55)).normalize()
    light.position.copy(toSun).multiplyScalar(240)
    scene.add(light, light.target, // on the sun it is light from below as well, and no shade is ever really dark
      site.on === 'sun' ? new T.HemisphereLight('#ffb27a', '#ff8a4a', Math.PI * 0.62) : inside ? new T.HemisphereLight('#e4ecff', '#e8d6bc', Math.PI * 0.62) : look.air ? new T.HemisphereLight(...look.air, Math.PI * 0.62) : body(site.on).pocket ? new T.HemisphereLight('#cfdcff', '#b9a68c', Math.PI * 0.5) : new T.HemisphereLight(look.sky ?? '#7f86c0', look.low, Math.PI * (look.sky ? 0.5 : 0.24)))
    /** What was cut here grows back only once one has been away for good. */
    const gone = cleared.get(site.id) ?? new Set<string>()
    cleared.set(site.id, gone)
    const ground = buildSurface(site.on, raw, seed, (x, z) => (body(site.on).pocket || mineSwept(site, x, z) || baseSwept(site, x, z) || town?.swept(x, z) || camp?.swept(x, z)) ?? false, gone)
    const prints = buildPrints(lay, '#' + new T.Color(look.low).multiplyScalar(0.55).getHexString())
    scene.add(ground.root, prints.mesh)
    yield
    ground.root.visible = prints.mesh.visible = !inside && !body(site.on).hollow
    const { made: left } = furnishSite(site, raw, ground.root, RELICS)
    yield
    town = yield* layTown(scene, site, raw, { go, home: (how) => goHome(undefined, false, how), back: (how) => today(how), leave: () => leave(), out: (at, turn, name, how) => surface(at, turn, name, how), wanted: (tint, d = onward()) => void through(d, tint, again, (to, _, by) => go(to, { tint: by, inside: true })), docked: () => docked(), to: (x, z, turn, y) => { Object.assign(me, { x, z, y: y ?? lay.height(x, z), vx: 0, vy: 0, vz: 0, grounded: true }); [yaw, pitch] = [turn, 0] }, sound, eyes: campEyes, who: [...(myself()?.id ?? '')].reduce((a, c) => (a * 31 + c.charCodeAt(0)) % 99_991, 7) })
    if (town) left.push(...town.things)
    const scrap = knows(story()) && !SITES.includes(site) && !indoors(site.on) && !body(site.on).star ? startScrap(ground.root, site, raw) : null
    if (scrap) left.push(scrap)
    yield
    const machines = startMachines(scene, site, raw, sound)
    if (machines) left.push(...machines.things)
    const task = stopOn(site.id, story())
    const stop = task && runStop(task, { height: raw.height, paper: '#fff6e2', lead: town?.own.lead }, sound)
    // the hills that one came from are not under their feet
    if (stop) stop.root.traverse((o) => { if (o instanceof T.Mesh || o instanceof T.LineSegments) for (const m of [o.material].flat() as T.Material[]) still(m) }), scene.add(stop.root)
    yield
    const wreck = startWreck(scene, site, raw, sound)
    yield
    if (wreck) left.push(...wreck.things)
    const door = BUILT.launch ? startMoonDoor(scene, site, raw, sound, () => goHome(undefined, false, { inside: true })) : null
    if (door) left.push(...door.things)
    yield
    const base = BUILT.launch ? startBase(scene, site, raw, sound, paper, seated) : null
    if (base) left.push(...base.things)
    yield
    const mine = startMine(scene, site, raw, sound)
    if (mine) left.push(...mine.things)
    yield
    camp = startCamp(scene, raw, site, sound, () => [...left, ...(on?.craft && !aboard ? [{ x: on.craft.x, z: on.craft.z, r: REACH }] : [])], () => {
      ground.again()
      ground.sweep()
      if (on) on.things = [...on.left, ...on.camp.rovers()]
      if (on?.craft && !aboard) on.craft.y = lay.height(on.craft.x, on.craft.z) + STANDS
    })
    yield
    const { x: fx, z: fz } = seated ? LANDING : (base?.start() ?? camp.middle())
    while (!ground.at(fx, fz, false, 4)) yield
    yield
    const wildlife = body(site.on).world?.green ? startWildlife(scene, body(site.on), raw, seed, (x, z) => (town?.swept(x, z) || camp?.swept(x, z)) ?? false, gone) : null
    const cutter = startGather(scene, sound)
    wildlife?.tick(fx, fz, 0, false)
    const sky: T.Object3D[] = []
    const extra: Globe[] = []
    const far = (o: T.Object3D, way: T.Vector3, r: number) => {
      const g = new T.Group().add(o)
      o.position.copy(way).multiplyScalar(8000)
      o.scale.setScalar(r)
      g.renderOrder = -50
      scene.add(g)
      sky.push(g)
    }
    for (const o of town?.sky ?? []) scene.add(o), sky.push(o)
    let pit: ReturnType<typeof buildHole> | null = null
    if (site.on === 'diner') {
      // it hangs over the roof, and takes up most of the sky
      pit = buildHole()
      scene.add(pit.mesh)
    }
    if (inside) {
      // what one sees through the window
      const g = buildGlobe(body('moon'))
      g.light(new T.Vector3(-0.5, 0.35, 0.9).normalize())
      extra.push(g)
      far(g.root, new T.Vector3(...(site.id === 'layover' ? BEHIND : [-0.42, 0.02, -0.9] as const)).normalize(), 2500)
    }
    if (!look.sky || site.on === 'pluto' || site.on === 'plaza' || inside) {
      const [lat, lon] = [(site.lat * Math.PI) / 180, (site.lon * Math.PI) / 180]
      const s = starry(new T.Quaternion().setFromEuler(new T.Euler(lat + 0.6, lon, 0.3)))
      if (!look.sky) { const h = buildHeaven(); h.set(new T.Vector3(), 0.85, color); s.add(h.mesh) }
      scene.add(s)
      sky.push(s)
    }
    const shining_ = body(starOf(site.on) ?? 'sun')
    const distance = body(site.on).sky || !starOf(site.on) ? 1 : (size(sunward(site.on)) / 149_597_870) * (695_700 / shining_.radius)
    const disc = (c: string, o = 1) => new T.Mesh(new T.SphereGeometry(1, 24, 16), still(new T.MeshBasicMaterial({ color: c, fog: false, transparent: o < 1, opacity: o, depthWrite: o === 1 })))
    if (!pit && !site.night && site.on !== 'sun' && !body(site.on).pocket) far(disc(site.on === 'proximab' || site.on === 'trappiste' ? '#ffd0a0' : '#fffbe6'), toSun, Math.max(24, Math.min(420, 105 / distance)))
    if (site.on === 'twindunes') {
      // the little sun next to the big one, and the planet it all goes around
      far(disc('#ffb27a'), toSun.clone().add(new T.Vector3(-0.16, -0.12, 0.1)).normalize(), 58)
      const g = buildGlobe(body('keplerb'))
      g.light(toSun)
      extra.push(g)
      far(g.root, new T.Vector3(-0.62, 0.34, -0.7).normalize(), 1500)
    }
    if (site.on === 'plaza') for (const [x, y, z, r, c] of [[-0.45, 0.5, -0.74, 620, '#ff7ab5'], [0.5, 0.38, -0.78, 380, '#3cc8d8'], [-0.9, 0.22, -0.3, 260, '#ffb84a'], [0.9, 0.5, 0.2, 480, '#8a6bff']] as const) {
      // the other universes, which are never far from here
      const way = new T.Vector3(x, y, z).normalize()
      far(disc(c, 0.32), way, r)
      far(disc('#ffffff', 0.5), way.clone().add(new T.Vector3(-0.028, 0.032, 0).multiplyScalar(r / 480)).normalize(), r * 0.16)
    }
    if (site.on === 'trappiste') for (const [x, y, z, r, c] of SISTERS) far(disc(c), new T.Vector3(x, y, z).normalize(), r)
    if (isMade(site.on)) {
      // whatever else goes around the same star, and largest what it goes around itself
      const own_ = body(site.on)
      const roll = dice(seed + 9)
      const others = systemOf(site.on).filter((b) => b.world && b.id !== site.on && (b.id === own_.round!.id || b.round!.id === site.on || roll() < 0.4)).slice(0, 4)
      for (const b of others) {
        const large = b.id === own_.round!.id ? Math.min(2100, (8000 * b.radius * 2.2) / own_.round!.km) : b.round!.id === site.on ? Math.min(520, (8000 * b.radius * 2.2) / b.round!.km) : 40 + roll() * 60
        const g = buildGlobe(b)
        g.light(toSun)
        extra.push(g)
        const [a, h] = [roll() * 2 - 1 + 2.6, 0.18 + roll() * 0.5]
        far(g.root, new T.Vector3(Math.sin(a) * Math.cos(h), Math.sin(h), Math.cos(a) * Math.cos(h)), large)
        g.root.rotation.set(0.35, roll() * 6, 0.25)
      }
    }
    if (look.sky && site.on !== 'sun' && !body(site.on).pocket) far(disc(site.on === 'mars' ? '#d9ecff' : '#fff0b0', 0.25), toSun, Math.max(60, Math.min(700, 330 / distance)))
    if (site.on === 'moon') {
      // the earth hangs where it does for that part of the moon, and never sets
      const { up, way } = earthrise(site)
      yield
      const g = buildGlobe(body('earth'))
      if (earthDrawn) g.redraw(earthDrawn)
      else blank.add(g)
      g.mesh.rotation.set(0.3, turnOf(body('earth'), days), 0.2)
      g.light(toSun)
      extra.push(g)
      far(g.root, new T.Vector3(Math.sin(way) * Math.cos(up), Math.sin(up), -Math.cos(way) * Math.cos(up)), 430)
    }
    const gems = new T.InstancedMesh(new T.OctahedronGeometry(0.7, 0), still(new T.MeshLambertMaterial({ color: '#7df0c8', emissive: '#1f9a78', flatShading: true })), 40)
    gems.frustumCulled = false
    scene.add(gems)
    return { gone, look, seed, raw, lay, scene, light, toSun, ground, prints, left, town, machines, stop, wreck, door, base, mine, camp, fx, fz, wildlife, cutter, sky, extra, pit, gems }
  }
  type Laid = ReturnType<typeof layOut> extends Generator<unknown, infer R> ? R : never
  /** The moon, while somebody else flies one there. */
  let coming: { site: Site; steps: Steps<unknown>; laid: Laid | null; parts: ReturnType<typeof landerParts> | null; done: boolean } | null = null
  /** Goes on with it for that many milliseconds. cabin: what one will sit in. Says whether all of it is there. */
  function soon(ms: number, cabin: T.Object3D): boolean {
    if (!coming) {
      const c = coming = { site: siteNamed(WRECK.site)!, steps: null as unknown as Steps<unknown>, laid: null as Laid | null, parts: null as ReturnType<typeof landerParts> | null, done: false }
      c.steps = (function* () {
        const l = c.laid = yield* layOut(c.site, true)
        yield
        const parts = c.parts = landerParts()
        l.scene.add(parts.root)
        yield
        yield* warm(v.renderer, l.scene, eyes)
        yield* warm(v.renderer, l.scene, eyes, { of: cabin, borrow: () => { const { parent } = cabin; l.scene.add(cabin); return () => { if (parent) parent.add(cabin); else cabin.removeFromParent() } } })
      })()
    }
    return (coming.done ||= goOn(coming.steps, ms))
  }
  /** What is laid out behind the curtain that is up. Nothing is drawn until then. */
  let laying: { site: Site; steps: Steps<Laid>; laid: Laid | null } | null = null
  /** Milliseconds of each picture for that: the curtain itself has to go on moving. */
  const BEHIND_IT = 14
  /** Goes on with `then` once all there is at a site is laid out, which land() finds ready. Without a curtain that is right now, and land() does it. */
  function lays(site: Site | null | undefined, then: () => void) {
    if (!site || !travelling()) return then()
    const c = laying = { site, steps: layOut(site), laid: null as Laid | null }
    const turn = () => {
      if (laying !== c) return
      const from = performance.now()
      while (!c.laid && performance.now() - from < BEHIND_IT) { const s = c.steps.next(); if (s.done) c.laid = s.value }
      if (c.laid) then()
      else requestAnimationFrame(turn)
    }
    turn()
  }
  /** What was laid out for that site, if it was. */
  function laidOut(site: Site) {
    const c = laying
    if (!c?.laid || c.site.id !== site.id) return null
    laying = null
    return c.laid
  }
  /** What lies below whoever comes down in a ship of their own, laid out on the way there, and what was laid out for somebody who turned away. */
  type Below = { site: Site; steps: Steps<unknown>; laid: Laid | null; done: boolean; since: number }
  let below: Below | null = null
  const unused: Below[] = []
  /** Goes on with it for that many milliseconds. Says whether one can come down there. */
  function comes(site: Site, ms: number): boolean {
    if (below?.site.id !== site.id) {
      passes()
      const c: Below = below = { site, steps: null as unknown as Steps<unknown>, laid: null, done: false, since: performance.now() }
      c.steps = (function* () {
        const l = c.laid = yield* layOut(site)
        yield
        yield* warm(v.renderer, l.scene, eyes)
        yield* warm(v.renderer, l.scene, eyes, { of: ship.root, borrow: () => { const { parent } = ship.root; l.scene.add(ship.root); return () => { if (parent) parent.add(ship.root); else ship.root.removeFromParent() } } })
      })()
    }
    const c = below!
    c.done ||= goOn(c.steps, ms)
    // nobody hangs in the air for the last of the shaders
    return c.done || (!!c.laid && performance.now() - c.since > 5000)
  }
  /** One flies on instead. */
  function passes() {
    if (below) unused.push(below)
    below = null
  }
  /** Clears away what nobody came down to, a little at a time, or all of it now. */
  function tidy(now = false) {
    while (unused.length && !on) {
      const c = unused[0]
      if (now) while (!c.laid && !c.steps.next().done);
      else if (!c.laid) return void goOn(c.steps, 2)
      c.steps.return(undefined)
      unused.shift()
      if (c.laid) { on = stood(c.site, c.laid); takeOff() }
      if (!now) return
    }
  }
  /** Nobody waits for it any more, and all of it goes. */
  function drops() {
    if (on && (below || unused.length)) takeOff()
    passes()
    tidy(true)
    const c = laying
    laying = null
    if (!c) return
    const laid = c.laid ?? rush(c.steps)
    if (on) takeOff()
    on = stood(c.site, laid)
    takeOff()
  }
  /** Nobody comes down there after all. */
  function forget() {
    const c = coming
    coming = null
    if (!c) return
    while (!c.laid && !c.steps.next().done);
    c.steps.return(undefined)
    c.parts?.dispose()
    if (on || !c.laid) return
    on = stood(c.site, c.laid)
    takeOff()
  }
  /** Somebody is there now. */
  function stood(site: Site, l: Laid): Ground {
    const { gone, lay, scene, light, ground, prints, left, town, machines, stop, wreck, door, base, mine, camp, fx, fz, wildlife, cutter, sky, extra, pit, gems } = l
    // the ship is here if somebody has left it here, or called it
    const { ship: own_ } = story()
    const here_ = running() && !body(site.on).pocket && standsAt(own_, site.on, site.id, moment()) ? own_!.at : null
    const craft = here_ && { x: here_.x, y: lay.height(here_.x, here_.z) + STANDS, z: here_.z, yaw: here_.yaw, roll: 0 }
    scene.add(ship.root)
    const end = startFarEnd(scene, site, lay, [fx, fz + 24], go)
    return { cutter, gone, finds: [], wildlife, tags: [], craft, site, on: site.on, land: lay, scene, ground, prints, camp, town, machines, stop, wreck, door, base, mine, end, back: null, old: site.left?.includes('golf') ? startOldClub(scene, lay.height, OLD, sound) : null, pit, left, things: [...left, ...camp.rovers()], sun: light, sky, globes: extra, pull: (body(site.on).gravity ?? 1) * 32, gems, taken: new Set(), spin: 0 }
  }
  /** What a curtain in front of it waits for: every shader there, also of what one has one's back to. */
  let [asking, asked] = [null as Steps | null, null as T.Scene | null]
  function arriving(say: string) {
    const scene = on?.scene ?? space
    if (laying) return { share: 0.4, say, safe: false }
    if (asked !== scene) { asking?.return(); asked = scene; asking = askFor(v.renderer, scene, eyes) }
    if (asking && goOn(asking, 5)) asking = null
    return asking ? { share: 0.8, say, safe: false } : v.pen.arrival(say)
  }
  function land(site: Site, seated?: Seated) {
    takeOff()
    v.pen.anew()
    const c = seated && coming?.site.id === site.id ? coming : null
    if (c) { coming = null; while (!c.laid && !c.steps.next().done); c.steps.return(undefined) } else forget()
    bring(site.on)
    // whoever stands on the ground has no wheel, or the mouse would go on turning a ship that is not there
    helm = null
    startOut({ space: site.on, site: site.id })
    airy = !!body(site.on).pocket
    const under = below?.site.id === site.id ? below.laid : null
    if (under) { below!.steps.return(undefined); below = null }
    else passes()
    const laid = c?.laid ?? under ?? laidOut(site) ?? rush(layOut(site, !!seated))
    on = stood(site, laid)
    const { camp, lay, fx, fz, seed, prints, scene, left, toSun } = laid
    const [mx, mz] = camp.free(fx, fz + 14, 2)
    Object.assign(me, { x: mx, z: mz, y: lay.height(mx, mz), vx: 0, vy: 0, vz: 0, grounded: true })
    ;[yaw, pitch, flying, aboard, behind] = [0.12, 0.04, false, false, false]
    // some places know themselves where one comes out, and on which of their floors
    const begin = laid.town?.own.begin
    if (begin) Object.assign(me, { x: begin.x, y: begin.y, z: begin.z }), (yaw = begin.yaw)
    const amid = seated ? null : laid.base?.start()
    if (amid) Object.assign(me, { x: amid.x, y: lay.height(amid.x, amid.z), z: amid.z }), (yaw = amid.yaw)
    v.renderer.shadowMap.needsUpdate = true
    // whoever was here before left their prints as well
    if (site.left?.includes('lander')) {
      const roll = dice(seed)
      for (const [a, b] of [[[-1, -27], [-17, -24]], [[1, -27], [13, -34]], [[13, -34], [32, -60]], [[-17, -23], [3, -15]], [[3, -15], [21, -17]]] as const) {
        const n = Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 2.1)
        const w = Math.atan2(-(b[0] - a[0]), -(b[1] - a[1]))
        for (let i = 0; i < n; i++) prints.one(a[0] + ((b[0] - a[0]) * i) / n + Math.cos(w) * (i % 2 ? 0.45 : -0.45) + roll() * 0.4, a[1] + ((b[1] - a[1]) * i) / n - Math.sin(w) * (i % 2 ? 0.45 : -0.45) + roll() * 0.4, w + roll() * 0.4 - 0.2)
      }
    }
    if (seated) {
      lander = startLanding({ scene, land: lay, from: seated, parts: c?.parts ?? landerParts(), sound, sun: toSun, down: () => arrived(site, camp, true) })
      left.push({ o: lander.root, kind: 'lander', x: LANDING.x, z: LANDING.z, r: 9.5 })
      on.things = [...left, ...camp.rovers()]
      ;[yaw, pitch] = [seated.look.yaw, seated.look.pitch]
      return
    }
    arrived(site, camp)
  }
  /** One is there, and hears of it. */
  function arrived(site: Site, camp: Camp, /** On the pad of the crew's site, and not at the spot itself. */ pad = false) {
    if (pad) did('land:base')
    // whoever is on the way there gets there by driving, however often they load the page
    else if (!on?.base?.start()) did(`land:${site.id}`)
    if (!reached(story(), `land:${site.id}`)) setTimeout(() => note('You are here as a guest. What you see stays seen, but the story waits until you get here by yourself', 'space'), 3200)
    if (body(site.on).world) record(findsOn(body(site.on)).slice(0, 1), () => sound.chime(true))
    const name = pad ? BASE_NAME.title : (camp.title()?.title ?? site.name)
    setHud({ big: name })
    setTimeout(() => hud().big === name && setHud({ big: null }), 2600)
  }
  /** Goes where the pilot goes. Says so once that is the air of the earth. */
  function follow({ out, age }: Lead, seconds: number): boolean {
    if (!out) {
      if (on) takeOff()
      if (!helm) arrive('earth')
      frozen = true
      landed?.(sailing())
      return true
    }
    const k_ = 1 - Math.exp(-6 * seconds)
    const s = out.site
    if (s) {
      if (on?.site.id !== s.id) {
        const site = siteNamed(s.id) ?? wild(out.on as BodyId, s.lat, s.lon)
        if (helm && !travelling() && !comes(site, 12)) return false
        land(site)
        helm = null
        me.x = NaN
        behind = true
      }
      const c = (on!.craft ??= { x: 0, y: 0, z: 0, yaw: 0, roll: 0 })
      const [x, y, z, w] = s.craft ?? [...s.at, s.yaw]
      const to = new T.Vector3(x, y, z).addScaledVector(new T.Vector3(...out.pace), s.aboard ? age : 0)
      const share = Math.hypot(to.x - me.x, to.y - me.y, to.z - me.z) < 900 ? k_ : 1
      for (const n of ['x', 'y', 'z'] as const) me[n] = share === 1 ? to[n] : me[n] + (to[n] - me[n]) * share
      c.yaw += Math.atan2(Math.sin(w - c.yaw), Math.cos(w - c.yaw)) * k_
      c.pitch = s.aboard ? new T.Euler().setFromQuaternion(new T.Quaternion(...out.turn), 'YXZ').x : 0
      Object.assign(c, { x: me.x, y: me.y, z: me.z })
      Object.assign(me, { vx: 0, vy: 0, vz: 0, grounded: false })
      aboard = true
      return false
    }
    if (on) takeOff()
    const from = anchor
    const here = helm
    const [mine, turn] = [own, here?.q.clone()]
    board({ on: out.on as BodyId, at: out.at.map((n, i) => n + out.pace[i] * age) as V3, turn: new T.Quaternion(...out.turn), pace: out.pace })
    if (!here || !turn || from !== anchor) return false
    // gently from where it was drawn to where it is
    const pace = helm!.pace
    const next = mine.map((n, i) => n + pace.toArray()[i] * seconds) as V3
    const off = size(minus(own, next))
    if (off < Math.max(900 * FT, pace.length())) own = next.map((n, i) => n + (own[i] - n) * k_) as V3
    helm!.q.copy(turn.slerp(helm!.q, k_))
    Object.assign(helm!, { day: here.day, light: here.light, haze: here.haze, since: 9, power: here.power + (out.power - here.power) * k_, fast: pace.length() / FT, quick: Math.min(1, out.power) })
    return false
  }
  /** What the others hear of where one is. */
  function outNow(): OutAt {
    if (on) return { on: on.site.on, at: [0, 0, 0], turn: new T.Quaternion().setFromEuler(new T.Euler(aboard ? pitch : 0, yaw, 0, 'YXZ')).toArray(), pace: [me.vx, me.vy, me.vz], power: aboard ? (ways()[0] > 0 ? 1 : 0.1) : 0, fuel: burns(), site: { id: on.site.id, lat: on.site.lat, lon: on.site.lon, at: [me.x, me.y, me.z], yaw: ride ? ride.yaw : me.facing, aboard, craft: on.craft && [on.craft.x, on.craft.y, on.craft.z, on.craft.yaw] } }
    if (helm) { const s = sailing(); return { on: s.on, at: s.at, turn: s.turn.toArray(), pace: s.pace, power: helm.power, fuel: burns() } }
    const l = lean(anchor).invert()
    return { on: anchor, at: new T.Vector3(...own).multiplyScalar(1 / FT).applyQuaternion(l).toArray(), turn: l.multiply(new T.Quaternion().setFromEuler(new T.Euler(pitch, yaw, 0, 'YXZ'))).toArray(), pace: [0, 0, 0], power: 0 }
  }
  /** Lets go of the pilot, or finds them gone. */
  function part() {
    guest = 0
    Object.assign(glance, { yaw: 0, pitch: 0 })
    homing = false
    if (helm) helm.course = null
    alone?.()
  }
  /** Where one comes down over a spot, and what is somewhere on it. at: which way that is from the middle of the globe. */
  function under(at: T.Vector3) {
    const { lat, lon } = fromGlobe(at.toArray() as V3)
    // somebody's camp draws one in, but not from as far as a famous place does
    const near = outposts().filter((o) => o.on === anchor).map((o) => ({ o, far: at.angleTo(new T.Vector3(...onGlobe(o.lat, o.lon))) * body(anchor).radius })).sort((p, q) => p.far - q.far)[0]
    const first = siteAt(anchor, lat, lon)
    const site = !SITES.includes(first) && near?.far < 25 ? siteNamed(near.o.site)! : first
    const famous = SITES.includes(site) || site.id === near?.o.site
    // one stretch of nowhere is as good as the next, and the one close by is there already
    const there = !famous && below?.site.on === anchor && !SITES.includes(below.site) && !outposts().some((o) => o.site === below!.site.id) && between(anchor, site, below.site) < 30 ? below.site : site
    return { site: there, near, famous }
  }
  /** Which way from the middle of the globe one gets that low if one keeps going like this, or null for whoever flies past. */
  function headed({ at, pace }: Sailing, low: number): T.Vector3 | null {
    const [p, d] = [new T.Vector3(...at), new T.Vector3(...pace)]
    const [a, half, c] = [d.lengthSq(), p.dot(d), p.lengthSq() - low * low]
    if (c <= 0) return p.normalize()
    const root = half * half - a * c
    if (half >= 0 || root < 0) return null
    return p.addScaledVector(d, (-half - Math.sqrt(root)) / a).normalize()
  }
  /** Close over a world: lays out what one is headed for, and comes down there once it is ready. Until then the ship goes on over the globe. */
  function nears(high: number) {
    const [b, low] = [body(anchor), downOn(anchor)]
    if (below && (below.site.on !== anchor || high > low * 12)) passes()
    if (high > low * 8) return
    const s = sailing()
    const at = headed(s, b.radius / FT + low)
    if (!at) return
    const ready = comes(under(at).site, high < low ? 12 : 5)
    if (high >= low) return
    if (ready) return descend()
    const least = b.radius + low * 0.6 * FT
    const d = size(own)
    if (d < least) own = own.map((n) => (n / d) * least) as V3
  }
  /** Comes down in the ship, out of the sky, over whatever is there. */
  function descend() {
    if (heading) homing = false
    const s = sailing()
    const b = body(anchor)
    const up = new T.Vector3(...s.at).normalize()
    const { lat, lon } = fromGlobe(up.toArray() as V3)
    const { site, near, famous } = under(up)
    const f = level(lat, lon)
    const e = new T.Euler().setFromQuaternion(f.clone().invert().multiply(s.turn), 'YXZ')
    const v0 = new T.Vector3(...s.pace).applyQuaternion(f.clone().invert())
    const high = Math.min(size(own) / FT - b.radius / FT, DOWN)
    // a famous place is where one is headed, so one comes down short of it
    const lies = near?.o.site === site.id ? near.o : { x: 0, z: 0 }
    const SHORT = anchor === 'sun' ? 0.7 : 0.8
    const [x, z] = famous ? [lies.x + Math.sin(e.y) * high * SHORT, lies.z + Math.cos(e.y) * high * SHORT] : [0, 0]
    if (anchor === 'sun') {
      // the town lies in the middle of the picture, however one fell into the dark, and that is where the ship is going
      const way = new T.Vector3(-x, -high, SHADE.z - z).normalize()
      ;[e.x, e.y] = [Math.asin(way.y), Math.atan2(-way.x, -way.z)]
      v0.copy(way).multiplyScalar(speedAt(high, false) * 0.6)
    }
    land(site)
    helm = null
    Object.assign(me, { x, z, y: on!.land.height(x, z) + high, vx: v0.x, vy: v0.y, vz: v0.z, grounded: false })
    on!.craft = { x, z, y: me.y, yaw: e.y, roll: 0 }
    ;[yaw, pitch, aboard, behind] = [e.y, Math.max(-1.45, e.x), true, true]
    on!.ground.at(x, z, true)
  }
  /** How the level ground at a spot lies on the globe: right, up and back. */
  const level = (lat: number, lon: number) => {
    const a = basis(lat, lon, 0)
    return new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(new T.Vector3(...a.right), new T.Vector3(...a.up), new T.Vector3(...a.down)))
  }
  /** And back up from there, without a stop. */
  function ascend() {
    if (!on) return
    const { site, land: lay } = on
    const b = body(site.on)
    const a = basis(site.lat, site.lon, 0)
    const high = b.radius / FT + me.y - lay.height(me.x, me.z) + downOn(site.on) * 1.1 - DOWN * 1.1
    const at = new T.Vector3(...a.up).multiplyScalar(high).addScaledVector(new T.Vector3(...a.right), me.x).addScaledVector(new T.Vector3(...a.down), me.z).setLength(high)
    const { lat, lon } = fromGlobe(at.toArray() as V3)
    const f = level(lat, lon)
    const s: Sailing = { on: site.on, at: at.toArray() as V3, turn: f.clone().multiply(new T.Quaternion().setFromEuler(new T.Euler(pitch, yaw, 0, 'YXZ'))), pace: new T.Vector3(me.vx, me.vy, me.vz).applyQuaternion(f).toArray() as V3 }
    takeOff()
    startOut({ space: site.on })
    board(s)
    helm!.since = 9
  }
  /** Whether one is where nothing leads to but one's own door: no ship gets there, and no way is up. */
  const pocket = () => !!on && !!body(on.site.on).pocket
  function takeOff() {
    quit()
    if (!on) return
    v.pen.anew()
    perks.clear()
    setHud({ armed: false, cut: null })
    lander?.dispose()
    lander = null
    ship.root.removeFromParent()
    person.root.removeFromParent()
    on.town?.dispose()
    on.cutter.dispose()
    hand.hide(), treats.dispose(), closeTill(false)
    blaster.clear()
    opener.clear()
    puddles.clear()
    fall.clear()
    down_ = null
    cutting_ = false
    on.wildlife?.dispose()
    for (const t of on.tags) strip(t.s)
    wave.o.removeFromParent()
    wave.on = 0
    on.machines?.dispose()
    on.stop?.dispose()
    on.wreck?.dispose()
    on.door?.dispose()
    on.base?.dispose()
    on.mine?.dispose()
    on.end?.dispose()
    on.back?.dispose()
    on.old?.dispose()
    golf.clear()
    on.pit?.dispose()
    on.ground.dispose()
    on.prints.dispose()
    on.globes.forEach((g) => g.dispose())
    scrap(on.scene)
    on.sun.dispose()
    on.gems.dispose()
    on = null
    ride = null
  }
  const leave = () => {
    if (!on) return
    const out_ = body(on.site.on).out
    // out there one needs a ship to be in
    if (out_ && !out_.site && !docked()) return void (held.clear(), sound.door(), goHome(undefined, false, { kind: 'hatch' }))
    if (out_) return void (held.clear(), sound.door(), go(out_.site ? out_ : { ...out_, wheel: true }, { kind: 'hatch' }))
    if (pocket() || !on.craft) return goHome()
    const { site } = on
    takeOff()
    held.clear()
    startOut({ space: site.on })
    // looking back down at where one was
    arrive(site.on, site)
    note(`You left ${site.name}`, 'space')
  }

  /** Swirls through the portal to somewhere else out here. */
  function go(to: Bound, how: How = {}) {
    if (shut_(to.space)) return sound.thump(5), note(TURNED, 'space')
    // on foot one comes out where there is something to stand on
    const site = siteNamed(to.site ?? (on && !aboard && !to.wheel && !to.above ? (groundOf(to.space) ?? undefined) : undefined))
    // whoever has the wheel takes the ship along, and leaves it next to where they get out
    const flown = !!helm && !guest
    travel({ ...how, name: outposts().find((o) => o.site === site?.id)?.name ?? site?.name ?? (to.above ? 'Over the galaxy' : body(to.space).name), go: () => (settle(), site ? (takeOff(), lays(site, () => (land(site), to.wheel ? hover() : flown && standNear()))) : (takeOff(), (beat = -Infinity), startOut({ space: to.space, above: to.above }), arrive(to.space, to.over, to.above))), arrival: () => arriving('Folding space'), land: () => {} })
  }
  /** Whether one's own ship waits outside of the door here. */
  const docked = () => !!on && running() && standsAt(story().ship, body(on.site.on).out?.space ?? '', '', moment())
  /** Where the ship is with somebody at its wheel. */
  function flownAt(): Berth {
    if (on) return berthAt(on.site.on, on.site.id, me.x, me.z, yaw)
    if (anchor !== 'earth' || !helm) return berthAt(anchor, '')
    const { lat, lon } = fromGlobe(sailing().at)
    return { ...berthAt('earth', ''), lat: Math.round(lat * 1e6) / 1e6, lon: Math.round(lon * 1e6) / 1e6 }
  }
  let beat = -Infinity
  /** Has the story know that one is flying it, and where. */
  function flies_(at = flownAt()) { beat = moment(); if (running()) deed({ do: 'fly', at }) }
  /** And where one has got out. */
  function parks(at = flownAt()) { flies_(at); if (running()) deed({ do: 'park', at }) }
  /** The ship comes to stand next to whoever got out of it on the way down. */
  function standNear() {
    if (!on || !running() || pocket()) return
    const pad = on.camp.pad()
    const at: Point | null = pad ? [pad.x, pad.z] : spotFor(...on.camp.free(me.x + 24, me.z + 6, REACH + 2), roomy(on))
    if (!at) return
    on.craft = { x: at[0], z: at[1], y: on.land.height(...at) + STANDS, yaw: 0.5, roll: 0 }
    parks(berthAt(on.site.on, on.site.id, at[0], at[1], 0.5))
  }
  /** A ship that comes here by itself, or leaves: how it hangs in the air. */
  let fare: { x: number; y: number; z: number; yaw: number; tilt: number; power: number; over: number } | null = null
  /** The way it was on a moment ago, to say so when it has got there. */
  let due: Ship | null = null
  /** Keeps the ship here the way the story has it, for as long as nobody sits in it. */
  function moor(g: Ground | null) {
    fare = null
    if (guest || aboard || helm || !running()) return void (due = null)
    const { ship } = story()
    if (!ship) { const at = count % 60 === 0 ? yard?.() : null; if (at) deed({ do: 'park', at }); return }
    const now = moment()
    const way = underWay(ship, now)
    const here = (b: Berth) => !!g && !pocket() && b.on === g.site.on && b.site === g.site.id
    if (count % 12 === 0) setHud({ coming: way ? { left: ship.there - now, feet: null } : null })
    if (way) due = ship
    else if (due) {
      const at = due.at === ship.at || JSON.stringify(due.at) === JSON.stringify(ship.at)
      due = null
      if (at && here(ship.at)) sound.thump(10), note('Your ship is here', 'fly')
      else if (at && docked()) sound.clang(6), note('Your ship has docked outside', 'fly')
    }
    if (!g || pocket()) return
    if (!way) {
      if (!here(ship.at)) return void (g.craft = null)
      if (g.craft && Math.hypot(g.craft.x - ship.at.x, g.craft.z - ship.at.z) < 0.1) return
      const { x, z, yaw: turn } = ship.at
      return void (g.craft = { x, z, y: g.land.height(x, z) + STANDS, yaw: turn, roll: 0 })
    }
    g.craft = null
    const floor = (x: number, z: number) => g.land.height(x, z) + STANDS
    const [a, b] = [ship.from, ship.at]
    if (here(a) && here(b)) {
      const feet = Math.max(1, Math.hypot(b.x - a.x, b.z - a.z))
      const w = onTheWay(feet, now - ship.left, ship.there - ship.left)
      const [x, z] = [a.x + (b.x - a.x) * w.along, a.z + (b.z - a.z) * w.along]
      fare = { x, z, y: floor(x, z) + w.high, yaw: w.along > 0.98 ? b.yaw : w.along <= 0 ? a.yaw : Math.atan2(a.x - b.x, a.z - b.z), tilt: Math.sin(Math.PI * w.along), power: w.power, over: w.high }
    } else if (here(a) || here(b)) {
      const [end, t] = here(b) ? [b, ship.there - now] : [a, now - ship.left]
      if (t > SKY) return
      const w = outOfTheSky(t)
      const back = here(b) ? w.back : -w.back
      fare = { x: end.x + Math.sin(end.yaw) * back, z: end.z + Math.cos(end.yaw) * back, y: floor(end.x, end.z) + w.high, yaw: end.yaw, tilt: here(b) ? -0.4 : 0.6, power: w.power, over: w.high }
    }
  }
  /** The key of the ship, off the earth. */
  function callShip() {
    if (helm || aboard) return note(guest ? 'It is not your ship. Yours has its own key' : 'You are sitting in it', 'fly')
    if (on?.craft && Math.hypot(on.craft.x - me.x, on.craft.z - me.z) < 70) return note('Your ship is right here', 'fly')
    if (docked()) return note('Your ship is docked right outside', 'fly')
    pressFob(() => {
      if (!on) return 'It only comes to where somebody stands'
      if (pocket()) {
        // whatever has a way out into space has room for it there, and the rest is somewhere below home
        for (let at = body(on.site.on).out; at; at = siteNamed(at.site) ? body(siteNamed(at.site)!.on).out : undefined) if (!at.site) return { at: berthAt(at.space, ''), say: `It docks outside ${called(at.space)}` }
        const at = yard?.()
        return at ? { at, say: 'There is no sky here, so it waits at your home' } : 'There is no sky here. Call it from outside'
      }
      const pad = on.camp.pad()
      const [x, z] = [me.x - Math.sin(yaw) * 44, me.z - Math.cos(yaw) * 44]
      const at: Point | null = pad && Math.hypot(pad.x - me.x, pad.z - me.z) < 400 ? [pad.x, pad.z] : spotFor(x, z, roomy(on), 900)
      if (!at) return 'No room for your ship around here. Go where it is more open'
      const far = Math.hypot(at[0] - me.x, at[1] - me.z)
      return { at: berthAt(on.site.on, on.site.id, at[0], at[1], Math.atan2(me.x - at[0], me.z - at[1]) + 1), say: far > 150 ? `No room here, so it waits ${tellFeet(far)} off` : undefined }
    }, () => sound.whistle())
  }
  /** Out of a door that the ship has shot: over the ground, on the way to what there is to see. */
  function hover() {
    if (!on || !running()) return
    const c = on.craft ?? { x: me.x, z: me.z }
    const [x, z] = [c.x + Math.sin(yaw) * 700, c.z + Math.cos(yaw) * 700]
    Object.assign(me, { x, z, y: on.land.height(x, z) + 420, vx: -Math.sin(yaw) * 140, vy: 0, vz: -Math.cos(yaw) * 140, grounded: false })
    on.craft = { x, y: me.y, z, yaw, roll: 0 }
    ;[pitch, aboard, flying, behind] = [-0.12, true, false, true]
    on.ground.at(x, z, true)
  }
  /** Into something that floats out there and has a door. */
  function dock(b: Body) {
    const site = siteNamed(b.port)
    if (!site) return
    held.clear()
    sound.clang(9)
    parks(berthAt(b.id, ''))
    travel({ kind: 'hatch', name: site.name, go: () => (settle(), takeOff(), lays(site, () => land(site))), arrival: () => arriving('Docking'), land: () => {} })
  }
  /** Something next to one that one can dock at. */
  const port_ = () => (!on && helm && !guest && beside?.port && jump.phase !== 'on' && (!helm.course || helm.course === beside.id) ? beside : null)
  let frozen = false
  /** dazed: it was not one's own idea, and one wakes up in bed. */
  function goHome(earth?: { lat: number; lon: number }, dazed = false, how: How = on && body(on.site.on).under ? { tint: BLUE, inside: true } : {}) {
    if (pocket() && !earth && body(on!.site.on).under) comeOut()
    // whoever sits in the ship has it with them, unless they were thrown out of it
    const flown = running() && !guest && (!!helm || (aboard && !!on))
    const yard_ = yard?.()
    if (((flown && dazed) || (how.ship && running())) && yard_) parks(yard_)
    const start = async () => {
      const at = earth && (await call<Where>('POST', '/api/world', earth))
      startAt(at ?? 'home', undefined, flown && !dazed)
      if (dazed) faint()
      const land = () => {
        const eyes_ = playing()?.land()
        if (!dazed) return eyes_
        note('You wake up in your own bed, with your shoes on. Something put you back', 'space')
        setTimeout(() => note('The hole goes somewhere. It just doesn’t let you, yet', 'space'), 5200)
        return eyes_
      }
      travel({ ...how, name: dazed ? 'Everything, and then nothing' : earth ? 'Back to Earth' : 'Home', go: again, arrival: () => playing()?.arrival() ?? null, land, under: dazed })
    }
    start().catch((e: Error) => note(e.message, 'space'))
  }


  /** To where on the earth one was before, on the same spot. */
  /** Up some stairs, and out at a spot on the earth. */
  function surface(at: Where, turn: number, name: string, how: How = {}) {
    const old = playing()
    travel({ ...how, name, go: () => (startAt(at, turn), again()), arrival: () => { const now = playing(); return !now || now === old ? null : now.arrival() }, land: () => playing()?.land() })
  }
  function today(how: How = {}, name = 'Today') {
    stay()
    travel({ ...how, name, go: again, arrival: () => playing()?.arrival() ?? null, land: () => playing()?.land() })
  }

  // ---------- keys and mouse ----------
  const held = new Set<string>()
  /** Space that passed over something is still held when that is over: it does nothing more until it has been let go, or one would jump. */
  let spent = false
  const has = (...codes: string[]) => +codes.some((c) => held.has(c) && !(spent && c === 'Space'))
  /** What the sticks of a controller say in this picture. */
  let lean_ = { right: 0, forward: 0 }
  /** The left thumb on a touch screen: where it went down, and how far it is from there. */
  let thumb: Thumb | null = null
  let raised = -Infinity // when it was there last
  const ways = () => [Math.max(-1, Math.min(1, has('KeyW', 'ArrowUp') - has('KeyS', 'ArrowDown') + (thumb?.forward ?? 0) + lean_.forward)), Math.max(-1, Math.min(1, has('KeyD', 'ArrowRight') - has('KeyA', 'ArrowLeft') + (thumb?.right ?? 0) + lean_.right))]
  let [tapped, dash, slow] = [0, false, 0]
  let swing = 0
  type Glide = { id: BodyId; time: number; from: V3; k: number; yaw: number; pitch: number }
  let glide: Glide | null = null
  let aimed: BodyId | null = null
  /** How firmly the ship holds the course it is on. */
  let held_ = grip()
  let whole = false
  /** How much room the stars around leave it, as a logarithm, evened out. */
  let leeway: number | null = null
  /** The star one is closest to, of all there are, and how far it is. */
  let passing: ReturnType<typeof closest> = null
  let spot: { lat: number; lon: number } | null = null
  /** What there is to say about something close enough to touch. */
  /** What the ship can do. It finds the way home by itself, however far that is: nobody is ever stranded out there. */
  const engine = (): Engine => (god() || homing ? 3 : burns())
  /** What one's own ship runs on. */
  const burns = (): Engine => engineOf(story().kit)
  /** From the sun, in kilometers. */
  const fromSun = () => { const h = where.get(anchor)!; return size([zero[0] + h[0] + own[0], zero[1] + h[1] + own[1], zero[2] + h[2] + own[2]]) }
  /** What the ship shows of it: its fire, and how the panel glows. Of a friend's ship one only knows what they say. */
  const fires = () => { const km = fromSun(); return { fuel: guest ? (leader?.()?.out?.fuel ?? 1) : burns(), sun: km > LIGHT_YEAR ? (rootOf(anchor) ? 1 : 0) : sunlight(km) } }
  /** How far out things are places and not just lights in the sky: as far as one gets, or as far as somebody has taken one. */
  let sees: Ring = 0
  const sky = (id: BodyId) => id !== 'sun' && ringOf(id) > sees
  /** One of those lights that the nose points at. */
  let distant: BodyId | null = null
  /** Where the range of the ship has ended, for how many seconds it still turns around by itself, and when that was said last. */
  const end = { at: null as End | null, turns: 0, said: -Infinity, small: false }
  /** Says why it goes no farther, and what does. */
  function tellEnd(e: End) {
    const { title, say } = ENDS[e]
    end.said = performance.now()
    document.exitPointerLock?.()
    ask(title, [`${say}.`, 'Out there it goes on, and you can see it from here.'], ['Fly home'], () => {
      if (helm && landed) [homing, heading, held_] = [true, null, grip()]
    })
  }
  /** Sets out for something, wherever that is. */
  function setCourse(id: BodyId) {
    if (!helm) return
    if (shut_(id)) return sound.beep(false), note(TURNED, 'space')
    bring(id)
    homing = false
    const [km, mine] = [size(minus(minus(where.get(id)!, where.get(anchor)!), own)), engine()]
    if (ringOf(id) > mine) return sound.beep(false), note(tooFar(called(id), mine, !mine && (id === 'sun' || id === 'mercury')), 'space')
    helm.course = id
    // from another galaxy one stops where all of it is in view, and from there one can go on to its middle
    whole = id === 'andromeda' && size(minus(minus(where.get(id)!, where.get(anchor)!), own)) > LIGHT_YEAR * 1.6e5
    held_ = grip()
    const wait = Math.round(minutes(km, mine) / pushes(mine, 1.2 * AU))
    note(`Course set for ${called(id)}${wait > 1 ? `. About ${wait} minutes, with this engine` : ''}`, 'space')
  }
  /** Looks with the next eye there is. */
  function look_() {
    const have = god() ? (['near', 'mid'] as const) : story().kit
    const next = nextEye(have, eye)
    if (next === eye) return note('You only have the eyes you were born with. Your workbench knows of others', 'space')
    eye = next
    sound.click()
    note(`${EYES[eye].name}. ${isSight(anchor) && size(own) < body(anchor).radius * 40 ? SIGHTS[anchor].eyes[eye] : EYES[eye].say}`, 'space')
  }
  /** Sends out a wave, and looks at what it finds. */
  function scan() {
    sound.beep(true)
    if (!on) {
      pulse = 20
      if (!calm.matches) warp.bang(0.25)
      const around_ = systemOf(anchor).filter((b) => b.world)
      return note(around_.length ? `${around_.length} worlds here: ${around_.filter((b) => b.gravity).length} to stand on` : 'Nothing here that isn’t on the map', 'space')
    }
    if (wave.on > 0) return
    wave.on = 1
    wave.at.set(me.x, me.y, me.z)
    const seen = on.wildlife?.seen(me.x, me.z, SCAN) ?? []
    for (const t of on.tags) strip(t.s)
    on.tags = seen.map((t) => { const s = label(t.name); s.material.fog = false; on!.scene.add(s); return { ...t, s, left: 14, wait: Math.hypot(t.at.x - me.x, t.at.z - me.z) / SCAN } })
    if (!seen.length) return note(on.wildlife && body(on.site.on).world!.green > 0.06 ? 'Nothing alive close by. Try somewhere else' : 'Not a living thing', 'space')
    const all_ = findsOn(body(on.site.on))
    record(all_.filter((f) => seen.some((s) => s.id === f.id)), () => sound.chime(true))
  }
  /** The keys from 1 on. */
  function choose(n: number): void {
    const t = rowOf(story(), purse().jetpack)[n]
    if (!t) return
    if (t === 'jet') return void act('KeyJ')
    sound.click()
    if (TOOLS[t].how === 'hold') return reach(t)
    if (t === 'fob') return callShip()
    if (t === 'moonjar' && useUp(t)) return void note('Lighter', 'space')
    if (t === 'tuesday' && useUp(t)) return void note('Nobody here knows what a Tuesday is', 'space')
  }
  const close = () => { const b = body(anchor); return size(own) < b.radius * 5.5 ? b : null }
  const campEyes = () => ({ x: me.x, y: me.y + (5.4 * wishes().tall) / 5.8, z: me.z, yaw, pitch, afoot: !!on && !aboard && !ride && !flying })
  /** Whether there is something close by to get into: one's own ship, a rover, or somebody else's ship. */
  const rideable = () => !!on && !ride && !aboard && ((!!on.craft && Math.hypot(on.craft.x - me.x, on.craft.z - me.z) < REACH + 9) || on.things.some((t) => t.kind === 'rover' && Math.hypot(t.o.position.x - me.x, t.o.position.z - me.z) < 13) || (!!company && !!fellows?.near(me.x, me.z)))
  function act(code: string): void {
    if (answer(code)) return
    if (lander?.holds()) return void (code === 'KeyE' && lander.press())
    if (code === 'Backspace') return void (helm || aboard ? !guest && owns('goose') && hoot('goose') : on && !ride && !flying && perks.key(code))
    if (code === 'KeyX' && on && (aboard || ride)) code = 'Ride'
    if (code === 'KeyJ' && on && !aboard && !ride) {
      if (!purse().jetpack) return
      packed = !packed
      return note(packed ? 'Jetpack on: Space goes up, Shift goes down' : 'Jetpack off', 'jetpack')
    }
    if (code === 'KeyF') return note('There is light enough here', 'space')
    if (code === 'KeyU') return on?.base?.call(yaw) ? undefined : callShip()
    if (on && !aboard && !ride && /^Digit\d$/.test(code)) return choose((+code.slice(5) + 9) % 10)
    if (code === 'KeyV') return void (behind = !behind)
    if (code === 'KeyC') return scan()
    if (code === 'KeyZ' && !on) return look_()
    if (code === 'KeyO' && !on && isSight(anchor) && size(own) < body(anchor).radius * 40) {
      if (has('ShiftLeft', 'ShiftRight')) return void window.open(SIGHTS[anchor].source, '_blank', 'noopener')
      if (!real && !sights.front(anchor, own.map((n, i) => zero[i] + where.get(anchor)![i] + n) as V3)) return note('The picture was taken from home, from outside. Back off to that side to see it', 'space')
      real = !real
      return sound.click()
    }
    if (guest && code !== 'Ride') return
    if (on && !aboard && !ride && code === 'Ride' && company) {
      const near = fellows?.near(me.x, me.z)
      if (near && !(on.craft && Math.hypot(on.craft.x - me.x, on.craft.z - me.z) < REACH + 9)) {
        join?.(near.id)
        hull(near.who)
        ;[aboard, flying, behind] = [true, false, true]
        note(`You ride along with ${near.name}`, 'space')
        return sound.door()
      }
    }
    if (code === 'KeyH' && (helm || aboard) && landed) {
      homing = !homing || !!heading
      heading = null
      if (helm) helm.course = null
      return note(homing ? 'Going home. Steer to take over' : 'You have the wheel', 'space')
    }
    if (on?.craft && aboard && !guest && code === 'KeyE') {
      const high = me.y - STANDS - Math.max(on.land.height(me.x, me.z), on.camp.roof(me.x, me.z, REACH))
      if (high < 0.6 && !astray(on)) return act('Ride')
      if (high > LOW) return note('Too high to land. Go down first', 'space')
      return down_ ? undefined : setDown(on)
    }
    if (on?.craft && code === 'Ride' && !ride) {
      const c = on.craft
      const floor = on.land.height(me.x, me.z)
      if (aboard) {
        if (me.y - floor > 14) return note('Land first: it is a long way down', 'space')
        if (astray(on)) return setDown(on)
        aboard = false
        Object.assign(c, { x: me.x, z: me.z, y: floor + STANDS, roll: 0 })
        // it is the pilot's, and stays with them
        if (!guest) parks()
        if (guest) part(), (on.craft = null), ship.root.removeFromParent(), hull(myself()?.id)
        Object.assign(me, { x: c.x - Math.cos(yaw) * (REACH + 2), z: c.z + Math.sin(yaw) * (REACH + 2), vx: 0, vy: 0, vz: 0, grounded: true })
        me.y = on.land.height(me.x, me.z)
        behind = false
        return sound.door()
      }
      const rover = on.things.some((t) => t.kind === 'rover' && Math.hypot(t.o.position.x - me.x, t.o.position.z - me.z) < 13)
      if (!rover && Math.hypot(c.x - me.x, c.z - me.z) < REACH + 9) {
        ;[aboard, flying, behind, yaw, pitch] = [true, false, true, c.yaw, -0.1]
        Object.assign(me, { x: c.x, y: c.y, z: c.z, vx: 0, vy: 0, vz: 0, grounded: false })
        flies_()
        return sound.door()
      }
    }
    if (aboard && on && /Key[XBEK]/.test(code)) return
    if (on) {
      if (!aboard && !ride && !flying && on.stop?.key(code)) return
      if (code === 'KeyE' && !ride && !flying && (on.town?.use() || on.machines?.use() || on.door?.use() || on.base?.use() || on.wreck?.use() || on.mine?.use() || on.old?.use() || on.back?.use())) return
      if (pocket() && code === 'KeyK') return note(on.town?.own.keep ?? (body(on.site.on).hollow ? 'You need a permit for that. Permits are one floor further down, and closed' : body(on.site.on).under ? 'There is room for a lot down here. For now the bench stays at home, where it is warm' : body(on.site.on).out ? 'Somebody else lives here. Put your things up somewhere else' : 'Nothing stays where one puts it in here. That is the whole idea'), 'space')
      if (!ride && on.camp.key(code, campEyes())) return
      // on foot nobody flies but with a jetpack. This is for whoever runs the place
      if (code === 'KeyX' && god() && !ride && !pocket()) {
        flying = !flying
        return note(flying ? 'Flying: keep going up to leave' : 'Back on your feet', 'space')
      }
      if (code === 'Ride') {
        if (ride) {
          const at = ride.o.position
          Object.assign(me, { x: at.x + Math.cos(ride.yaw) * 6, z: at.z - Math.sin(ride.yaw) * 6, vx: 0, vy: 0, vz: 0 })
          me.y = on.land.height(me.x, me.z)
          on.camp.parked(ride.o)
          return void (ride = null)
        }
        const car = on.things.find((t) => t.kind === 'rover' && Math.hypot(t.o.position.x - me.x, t.o.position.z - me.z) < 13)
        if (!car) return note(on.things.some((t) => t.kind === 'rover') ? 'Walk up to the rover first' : 'There is nothing to drive here', 'space')
        ride = { o: car.o, yaw: car.o.rotation.y, speed: 0, vy: 0, y: car.o.position.y, air: 0 }
        on.base?.boards(car.o)
        return
      }
      if (code === 'KeyE') {
        if (rideable()) return act('Ride')
        const near = on.things.find((t) => Math.hypot(t.x - me.x, t.z - me.z) < Math.max(12, t.r + 8) && t.kind !== 'rover')
        if (near?.kind === 'lander') return note(on.site.id === WRECK.site ? 'Somebody waves from the window, with a spoon. It is soup again' : '"We came in peace for all mankind"', 'space')
        if (near?.kind === 'experiments') return note('A tray of mirrors. Lasers from Earth still bounce off it', 'space')
        if (near?.kind === 'scrap') return note((near as { say?: string }).say ?? '', 'space')
        if (near?.kind === 'flag') return note('It has been here a lot longer than you', 'space')
        return
      }
      return
    }
    if (code === 'KeyT') {
      tempo = (tempo + 1) % TEMPO.length
      return note(TEMPOS[tempo], 'space')
    }
    if (code === 'KeyX' && god()) {
      if (helm) {
        helm = null
        visit(anchor)
        return note('As tall as you like: the wheel to grow or shrink. X for the ship', 'space')
      }
      arrive(anchor)
      return note('Back in the ship', 'space')
    }
    if (helm) {
      if (code !== 'KeyE') return
      if (!guest && fence.holds()) return fence.shoot()
      if (port_()) return dock(port_()!)
      if (helm.course) {
        helm.course = null
        return note('Course dropped', 'space')
      }
      if (homing) {
        homing = false
        return note('You have the wheel', 'space')
      }
      if (pointed && !guest) {
        ;[homing, heading] = [true, pointed]
        held_ = grip()
        return note(`Flying to ${pointed.name}. Steer to take over`, 'space')
      }
      if (!aimed && sight) return setCourse(sight)
      if (!aimed && distant) return setCourse(distant)
      if (!aimed) return note('Point the nose at something first', 'space')
      if (aimed === 'sun' && anchor === 'sun' && size(own) < body('sun').radius * 12) return go({ space: 'sun', site: 'umbra' })
      if (aimed === anchor && size(own) < body(anchor).radius * 40) return note('You are there already', 'space')
      return setCourse(out && aimed === 'sun' ? 'earth' : aimed)
    }
    if (code !== 'KeyE') return
    const b = close()
    if (aimed && aimed !== b?.id) {
      const from = minus(own, minus(where.get(aimed)!, where.get(anchor)!))
      anchor = aimed
      glide = { id: aimed, time: 0, from, k, yaw, pitch }
      own = from
      return
    }
    if (!b) return
    if (b.id === 'earth') return spot ? goHome(spot) : note('Point at a place on the globe first', 'space')
    if (!b.gravity) return note(b.star ? 'Not even you' : `${b.name} has no ground. You would just sink for days`, 'space')
    // the closest known place to where one points, or else the first there is
    const known_ = SITES.filter((s) => s.on === b.id)
    if (!known_.length) return go({ space: b.id, site: wild(b.id, spot?.lat ?? 0, spot?.lon ?? 0).id })
    const way = spot && new T.Vector3(...onGlobe(spot.lat, spot.lon))
    const near = way ? [...known_].sort((p, q) => way.angleTo(new T.Vector3(...onGlobe(p.lat, p.lon))) - way.angleTo(new T.Vector3(...onGlobe(q.lat, q.lon))))[0] : known_[0]
    go({ space: b.id, site: near.id })
  }
  const keydown = (e: KeyboardEvent) => {
    if (theirs(e)) return
    sound.wake()
    if (tillKey(e)) return
    if (e.code === 'Escape' || (e.code === 'KeyM' && (hud().over === 'map' || hud().over === 'stars'))) {
      if (e.repeat || (e.code === 'Escape' && stepBack())) return
      if (hud().over) return void (setHud({ over: null }), grab())
      return onStop()
    }
    const page = ({ KeyB: 'bag', KeyL: 'story', KeyN: 'notebook' } as const)[e.code as 'KeyB'] ?? (e.code === 'KeyO' && on ? 'social' : undefined)
    if (page && hud().over === page) return void (setHud({ over: null }), grab())
    if (hud().over) return
    // whoever still sits in somebody else's rocket has one button
    if (lander?.holds()) return void (e.repeat || e.ctrlKey || act(e.code), /Arrow|Space/.test(e.code) && e.preventDefault())
    // while something plays by itself there is only one key
    if (watching()) return void (e.code === 'Space' && (held.add(e.code), e.preventDefault()))
    if (page && !e.repeat && !e.ctrlKey) return setHud({ over: page })
    if (!e.repeat) {
      if (pocket() && e.code === 'KeyM') return note('This is not on any map', 'space')
      if (e.code === 'KeyM') return setHud({ over: 'stars' })
      if (e.code === 'KeyW') {
        dash = performance.now() - tapped < 300
        tapped = performance.now()
      }
      if (!e.ctrlKey) act(e.code)
    }
    held.add(e.code)
    if (/Arrow|Space/.test(e.code)) e.preventDefault()
  }
  const keyup = (e: KeyboardEvent) => { held.delete(e.code); if (e.code === 'Space') spent = false }
  const drop = () => (held.clear(), (thumb = null), (spent = false), (cutting_ = firing = aiming = false), golf.cancel())
  const locked = () => document.pointerLockElement === canvas || padded()
  const grab = () => takeMouse(canvas, () => !hud().over)
  let drag: PointerEvent | null = null
  let far = 0
  let usual = 0 // how large the steps of the mouse have been
  const look = (dx: number, dy: number, rate: number) => {
    if (watching()) return
    const { mouse, upside } = wishes()
    if (helm && guest) {
      glance.yaw -= dx * rate * mouse
      glance.pitch = Math.max(-1.4, Math.min(1.4, glance.pitch - dy * rate * mouse * (upside ? -1 : 1)))
      return
    }
    if (helm) {
      const [a, b] = [-dx * rate * mouse, -dy * rate * mouse * (upside ? -1 : 1)]
      if (!helm.course && !homing) return pull(helm.wheel, a, b)
      // a bump of the mouse gives a little and the ship comes back by itself. Whoever means it pulls on
      if (!shove(held_, a, b)) return pull(helm.wheel, a * GIVE, b * GIVE)
      helm.course = null
      homing = false
      note('You have the wheel', 'space')
      return pull(helm.wheel, a, b)
    }
    yaw -= dx * rate * mouse
    pitch = Math.max(-1.5, Math.min(1.5, pitch - dy * rate * mouse * (upside ? -1 : 1)))
  }
  /** What the buttons of the mouse are on: a second one, while the first is held, only shows in what else the mouse says. */
  let [firing, aiming] = [false, false]
  const armed = () => locked() && !!on && !aboard && !ride && !flying && !on.camp.building() && tools().hand === 'blaster'
  const buttons = (e: PointerEvent) => void ([firing, aiming] = armed() ? [!!(e.buttons & 1), !!(e.buttons & 2)] : [false, false])
  let kin = 0
  /** What there is to say about what is in front of one, and nothing when there is nothing. */
  function hintOf(g: Ground, busy: boolean): string | null {
    if (g.camp.building()) return g.camp.hint(campEyes())
    const high = me.y - g.land.height(me.x, me.z)
    if (aboard) return guest ? 'X: get out' : down_ ? 'Landing. Steer to take over' : high < STANDS + 1 ? 'E: get out. Space: take off' : high < LOW ? 'E: land here. Keep climbing to leave' : 'Shift: down to the ground. Keep climbing to leave'
    // it says so next to how fast one goes as well
    if (ride) return Math.abs(ride.speed) < 9 ? 'X: get out' : ''
    if (busy) return null
    if (g.stop?.hint()) return g.stop.hint()!.hint
    const cuts = tools().hand === 'cutter' ? g.cutter.aim() : null
    if (cuts) return `${cuts.name}: hold the mouse button to cut it for ${tellLoad(cuts.gives)}`
    // in the order in which the key would take them
    const here = g.town?.hint() ?? g.machines?.hint() ?? g.door?.hint() ?? g.base?.hint() ?? g.wreck?.hint() ?? g.mine?.hint() ?? g.end?.hint() ?? g.old?.hint() ?? g.back?.hint()
    if (here) return here
    const ship_ = !!g.craft && Math.hypot(g.craft.x - me.x, g.craft.z - me.z) < REACH + 9
    const friend = ship_ ? null : fellows?.near(me.x, me.z)
    if (friend) return `E: ride along with ${friend.name}`
    if (g.things.some((t) => t.kind === 'rover' && Math.hypot(t.o.position.x - me.x, t.o.position.z - me.z) < 13)) return 'E: drive the rover'
    if (ship_) return 'E: get in the ship'
    // something alive that nobody has written down yet
    if (g.wildlife?.seen(me.x, me.z, 34).some((s) => !finds().has(s.id))) return `C: see what that is, ${lived(g.on).say}`
    return g.town ? null : g.camp.hint(campEyes())
  }
  /** Where nobody should swing anything, and why. */
  const noSwing = (g: Ground) => g.town?.own.quiet ?? (body(g.site.on).hollow ? 'No games in the corridors. There is a form for games' : body(g.site.on).under ? 'Not down here. The machine is watching' : indoors(g.site.on) ? 'Not indoors. There is glass, and behind that there is nothing' : null)
  /** Whether a ship finds room somewhere. */
  function roomy(g: Ground) {
    const level = (x: number, z: number) => { const all = PADS.map(([a, b]) => g.land.height(x + a, z + b)); return Math.max(...all) - Math.min(...all) < 5 }
    return (x: number, z: number) => {
      const y = g.land.height(x, z)
      const stays = ([a, b]: Point) => Math.hypot(a - x, b - z) < 0.05
      const clear = [[me.x, me.z], ...(g.back ? [g.back.at] : []), ...(g.old ? [OLD] : [])].every(([a, b]) => Math.hypot(a - x, b - z) > REACH + 7)
      return clear && level(x, z) && !g.things.some((t) => Math.hypot(t.x - x, t.z - z) < (t.r || 8) + REACH) && !(g.camp.roof(x, z, REACH) > y + 0.5) && stays(g.camp.push(x, z, y, REACH)) && (!g.town || (stays(g.town.push(x, z, y, REACH)) && stays(g.town.push(x, z, y, 3))))
    }
  }
  /** Whether one is somewhere that is only there to be looked at. */
  const astray = (g: Ground) => !!g.town?.own.bounds && beyond(g.town.own.bounds.outline, me.x, me.z) > 0
  /** Has the ship come down by itself: on one's own pad if that is close, or else on the closest spot with room. */
  function setDown(g: Ground) {
    const pad = g.camp.pad()
    const ends = g.town?.own.bounds?.outline
    const [x, z] = ends ? hold(ends, me.x + me.vx * 0.7, me.z + me.vz * 0.7, REACH + 4) : [me.x + me.vx * 0.7, me.z + me.vz * 0.7]
    const at = pad && Math.hypot(pad.x - x, pad.z - z) < 400 ? ([pad.x, pad.z] as Point) : spotFor(x, z, roomy(g), ends ? 900 : undefined)
    if (!at) return note('No room to land here. Try where it is more open', 'space')
    down_ = { x: at[0], z: at[1] }
    ;[homing, dash] = [false, false]
    sound.beep(true)
  }
  /** Whoever comes without a ship has a door behind them, and it stays open. */
  function backDoor(g: Ground, seconds: number, afoot: boolean) {
    // where the Office has its own, that is the one: see moondoor.ts
    if (g.door) return g.door.tick(me.x, me.z, seconds, afoot), void (g.back = g.door.back())
    if (pocket() || (g.craft && !g.back)) return
    if (!g.back) {
      const stays = ([a, b]: Point, x: number, z: number) => Math.hypot(a - x, b - z) < 0.05
      const free = (x: number, z: number) => { const y = g.land.height(x, z); return Math.abs(y - me.y) < 9 && !g.things.some((t) => Math.hypot(t.x - x, t.z - z) < (t.r || 3) + 5) && stays(g.camp.push(x, z, y, 5), x, z) && (!g.town || stays(g.town.push(x, z, y, 5), x, z)) }
      const lent = g.site.id === FIRST.site || g.site.id === WRECK.site
      // hers is blue; after a reload it is green for whoever can make that
      const tint = cameBy() ?? (story().kit.includes('door') ? '#7bff4a' : undefined)
      g.back = startWayBack(g.scene, g.land, doorSpot(me.x, me.z, yaw, free), [me.x, me.z], { hint: lent ? 'E: back home, to where Tilda waits' : 'E: go home, through the door you came by', color: lent ? undefined : tint, go: () => (lent && doorStands() ? today({ inside: true }, 'Home') : goHome(undefined, false, { tint: lent ? undefined : tint, inside: true })) })
    }
    g.back.tick(me.x, me.z, seconds, afoot)
  }
  /** How high the ship is over whatever is under it. */
  const gap_ = () => (on ? me.y - STANDS - on.land.height(me.x, me.z) : Infinity)
  const shoot = (g: Ground) => hand.charge(() => {
    if (on !== g) return
    const of = shade()
    if (!of) return loose(g)
    if (puddles.shoot(of, g.scene, [me.x - Math.sin(yaw) * 0.8 + Math.cos(yaw) * 0.4, me.y + (5 * wishes().tall) / 5.8, me.z - Math.cos(yaw) * 0.8 - Math.sin(yaw) * 0.4], yaw, pitch)) hand.fire()
  })
  function loose(g: Ground) {
    if (fall.begin(g.scene, [me.x, me.y, me.z], !aboard && !ride && !flying && me.grounded && !pocket() && !fellows?.near(me.x, me.z), { go: () => { const site = siteNamed(PLACE.site)!; settle(); takeOff(); lays(site, () => land(site)) }, arrival: () => arriving('Nobody asked where to') })) return hand.fire()
    const fired = opener.shoot(g.scene, { from: [me.x, me.y + (5.4 * wishes().tall) / 5.8, me.z], feet: me.y, yaw, pitch, tip: hand.tip }, {
      meets: (p, d, most) => {
        const wall = g.town?.meets(p, d, most)?.far ?? null
        const hull_ = g.craft ? placed(ship.shells(), g.craft.x, g.craft.y, g.craft.z, g.craft.yaw) : []
        for (let far = 0; far < (wall ?? most); far += 0.5) {
          const [x, y, z] = [p[0] + d[0] * far, p[1] + d[1] * far, p[2] + d[2] * far]
          if (y < g.land.height(x, z) || hull_.some((b) => y > b.low && y < b.high && within(b.outline, x, z))) return far
        }
        return wall
      },
      floor: g.land.height,
    })
    if (fired) hand.fire()
    else note(noPortal(story(), dial().reach ?? 'sun'), 'goods')
  }
  const down = (e: PointerEvent) => {
    sound.wake()
    if (locked() && lander?.holds()) return lander.press()
    if (locked() && watching()) return
    if (locked() && !guest && (aboard || helm)) return e.button === 2 ? void (gate.turn() && (drop(), document.exitPointerLock())) : e.button === 0 ? gate.click(gap_()) : undefined
    if (locked() && on && !aboard && !ride && !on.camp.building() && tools().hand === 'portalgun') return e.button !== 2 ? shoot(on) : opener.cancel() ? undefined : pocket() ? note('This is not on any map', 'space') : setHud({ over: 'map' })
    if (locked() && on && !aboard && !ride && !on.camp.building() && tools().hand === 'cutter') return void (cutting_ = true)
    buttons(e)
    if (armed()) return
    if (locked() && on && e.button === 0 && !aboard && !ride && !on.camp.building() && golf.press(true, noSwing(on))) return
    if (locked()) return act('KeyE')
    canvas.setPointerCapture(e.pointerId)
    if (e.pointerType === 'touch' && (!thumb || e.isPrimary) && e.clientX < innerWidth * WALKS) return void (thumb = thumbOn(e.pointerId, e.clientX, e.clientY, performance.now() - raised))
    ;[drag, far] = [e, 0]
  }
  const moved = (e: PointerEvent) => {
    buttons(e)
    if (locked()) {
      const step = Math.hypot(e.movementX, e.movementY)
      const wild = jerk(step, usual)
      usual += (Math.min(step, 400) - usual) * 0.2
      return wild ? undefined : look(e.movementX, e.movementY, 0.0022 * (1 - 0.45 * blaster.aimed()))
    }
    if (thumb?.id === e.pointerId) return pushed(thumb, e.clientX, e.clientY)
    if (drag?.pointerId !== e.pointerId) return
    far += Math.hypot(e.clientX - drag.clientX, e.clientY - drag.clientY)
    // on foot one drags the world along, and at the wheel one steers
    look(e.clientX - drag.clientX, e.clientY - drag.clientY, helm && !guest ? 0.004 : -0.004)
    drag = e
  }
  const up = (e: PointerEvent) => {
    buttons(e)
    cutting_ = false
    golf.press(false)
    if (thumb?.id === e.pointerId) return void ((thumb = null), (raised = performance.now()))
    if (drag && far < 5 && e.type === 'pointerup' && e.pointerType === 'mouse') grab()
    drag = null
  }
  const notches = startNotches()
  const wheel = (e: WheelEvent) => {
    if (hud().over) return
    const by = notches(e)
    if ((by && tillWheel(by)) || watching()) return e.preventDefault()
    if (helm || aboard) return e.preventDefault(), void (back = Math.max(20, Math.min(110, back * Math.exp(e.deltaY * 0.0011))))
    if (on) return e.preventDefault(), void (by && (on.camp.wheel(by) || ride || turnTo_(rowOf(story(), false), by)))
    e.preventDefault()
    k = Math.max(SMALL, Math.min(LARGE, k * Math.exp(-e.deltaY * 0.0016)))
    glide = null
  }
  const caught = () => {
    setHud({ caught: locked() })
    if (locked()) return void wasMeant()
    held.clear()
    if (!wasMeant() && !hud().over && !hud().typing && !(lander?.holds() && !document.hasFocus())) setHud({ over: 'menu' })
  }
  function listen() {
  addEventListener('keydown', keydown, true)
  addEventListener('keyup', keyup, true)
  addEventListener('blur', drop)
  document.addEventListener('pointerlockchange', caught)
  canvas.addEventListener('pointerdown', down)
  canvas.addEventListener('pointermove', moved)
  canvas.addEventListener('pointerup', up)
  canvas.addEventListener('pointercancel', up)
  canvas.addEventListener('wheel', wheel, { passive: false })
  }

  // ---------- one picture after another ----------
  const [ahead, side] = [new T.Vector3(), new T.Vector3()]
  /** Where something is drawn: its direction, and how far, with the far away brought close. */
  const shown = (rel: V3, out: T.Vector3) => {
    const d = size(rel) / k
    const f = d > NEAR ? (NEAR * (2 - NEAR / d)) / d : 1
    out.set((rel[0] / k) * f, (rel[1] / k) * f, (rel[2] / k) * f)
    return f
  }
  /** How far off the way one looks a star is, in radians. */
  const offOf = (id: MadeId, from: V3, way: T.Vector3) => new T.Vector3(...minus(body(id).at!, from)).angleTo(way)
  /** How much the closest globe counts for what is up: all the way down on it, not at all far from it. */
  const closeness = () => { if (body(anchor).mist) return 0; const g = size(own) / body(anchor).radius; return 1 - Math.max(0, Math.min(1, (g - 1.4) / 2.4)) }
  /** Turns the nose: left and right about what is up, which close to a globe is away from it. */
  function turnShip(a: number, b: number) {
    const h = helm!
    const w = closeness()
    const n = new T.Vector3(...own).normalize()
    const [right, up, ahead] = [new T.Vector3(1, 0, 0), new T.Vector3(0, 1, 0), new T.Vector3(0, 0, -1)].map((v) => v.applyQuaternion(h.q))
    // whoever hangs upside down over it still turns to the left when they pull to the left
    const axis = up.clone().multiplyScalar(1 - w).addScaledVector(n, up.dot(n) < 0 ? -w : w).normalize()
    const now = Math.asin(Math.max(-1, Math.min(1, ahead.dot(n))))
    // straight up and straight down are as far as a nose goes over a globe
    if (w > 0.5 && up.dot(n) > 0) b = Math.max(-1.5 - now, Math.min(1.5 - now, b))
    h.q.premultiply(new T.Quaternion().setFromAxisAngle(right, b)).premultiply(new T.Quaternion().setFromAxisAngle(axis, a)).normalize()
  }
  /** How close something is for its size, which says where one is. From outside its disc Andromeda is all of itself, and not just what sits in the middle; within, it is where one is until a star comes close. Before one is halfway there it is only something in the sky, or whoever is far from every planet would be at it. A nebula is nothing to go by from far away. */
  function sizeUp(b: Body, d: number) {
    // the same goes for all the others
    if (b.mist && isMade(b.id)) return d > b.radius * 1.2 ? (d / b.radius) * (d > b.radius * 25 ? 1e9 : 1) : 1e5
    if (b.id === 'andromeda') return d > THERE.wide * 1.2 * LIGHT_YEAR ? (d / (THERE.wide * LIGHT_YEAR)) * (d > LIGHT_YEAR * 1.25e6 ? 1e9 : 1) : Math.min(1e5, d / b.radius)
    return (d / b.radius) * (b.mist && d > b.radius * 60 ? 1e6 : 1)
  }
  /** When the hull last touched something, and where the ship was while its numbers still were numbers. */
  let bumped = 0
  let sane: { own: V3; anchor: BodyId; q: T.Quaternion } | null = null
  function steer(h: Helm, seconds: number, halt: boolean) {
    if ([...own, ...h.q.toArray(), ...h.pace.toArray()].every(Number.isFinite)) sane = { own, anchor, q: h.q.clone() }
    else if (sane) {
      console.error('The ship was nowhere, and is back where it was')
      ;[own, anchor, leeway] = [sane.own, sane.anchor, null]
      h.q.copy(sane.q)
      h.pace.set(0, 0, 0)
      Object.assign(h, { power: 0, bank: 0, quick: 0, fast: 0, wheel: newWheel(), nose: { yaw: 0, pitch: 0 } })
      jump = resting()
    }
    const before = lean(anchor)
    const at_ = where.get(anchor)!
    const crew = CRAFTS.map((b) => [b, minus(where.get(b.id)!, at_)] as const)
    const [mate, was_] = crew.find(([b]) => b.id === h.course) ?? crew.reduce((a, c) => (size(minus(c[1], own)) < size(minus(a[1], own)) ? c : a))
    pass(seconds, halt)
    settle()
    h.since += seconds
    // whoever is near a globe goes around with it
    const near = closeness()
    // next to something that was built, one goes along with that instead, or it would be gone at five miles a second
    const off_ = size(minus(own, was_))
    const along_ = mate.id === h.course ? +(off_ < 6000) : Math.max(0, Math.min(1, (90 - off_) / 45))
    carried += (along_ - carried) * (1 - Math.exp(-6 * seconds))
    if (off_ < 45) carried = along_
    beside = off_ < Math.max(1.5, mate.radius * 60) ? mate : null
    const gone_ = minus(minus(where.get(mate.id)!, where.get(anchor)!), was_)
    const round_ = new T.Quaternion().slerp(lean(anchor).multiply(before.invert()), near * (1 - carried))
    own = new T.Vector3(...own).applyQuaternion(round_).toArray().map((v, i) => v + gone_[i] * carried) as V3
    h.q.premultiply(round_)
    const before_ = h.q.clone()
    h.pace.applyQuaternion(round_)
    h.light?.applyQuaternion(round_)
    const here = where.get(anchor)!
    // the closest thing there is says how fast one goes
    let [gap, best] = [Infinity, [anchor, sizeUp(body(anchor), size(own))] as [BodyId, number]]
    let room = Infinity
    for (const b of all) {
      const d = size(minus(own, minus(where.get(b.id)!, here)))
      // one goes on into the clouds of those that have nothing else
      gap = Math.min(gap, b.mist ? Math.max(d - b.radius, b.radius * 0.14) : d - b.radius * (b.gas ? 0.97 : 1))
      // among the stars of a galaxy there is all the room there is
      if (!b.mist || !isMade(b.id)) room = Math.min(room, d / b.radius)
      if (b.craft) continue
      const far = sizeUp(b, d)
      if (far < best[1] * 0.8) best = [b.id, far]
    }
    // any star is a place, and whoever comes close to one finds it there with all its worlds
    if (count % 6 === 0 && !guest) {
      const p: V3 = [zero[0] + here[0] + own[0], zero[1] + here[1] + own[1], zero[2] + here[2] + own[2]]
      // at a jump only the bright ones count, or one would crawl from each small star to the next
      passing = jump.phase === 'on' && h.course ? null : closest(p, jump.phase === 'on')
      if (passing && passing.km < Math.max(LIGHT_YEAR * 0.05, body(passing.id).mist ? body(passing.id).radius * 4 : 0) && !where.has(passing.id)) bring(passing.id)
    }
    dash = (dash && !!has('KeyW')) || rushes(thumb)
    const ahead = new T.Vector3(0, 0, -1).applyQuaternion(h.q)
    if (passing) {
      // among stars it goes from one to the next and not through all of them at once. It slows down for the one in front of the nose, and not much for those it only passes
      const lone = passing.km / (LIGHT_YEAR * 30)
      const to = minus(body(passing.id).at!, [zero[0] + here[0] + own[0], zero[1] + here[1] + own[1], zero[2] + here[2] + own[2]])
      const aside = Math.max(0, Math.min(1, (new T.Vector3(...to).angleTo(ahead) - 0.15) / 0.5))
      const most = where.has(passing.id) && aside < 0.3 ? gap : Math.max(passing.km * Math.min(25, Math.max(1, lone) * (1 + 4 * aside)), LIGHT_YEAR * 0.004)
      // another star is the closest one many times a second out here, and the ship must not lurch with every one of them
      // inside the hull of something there is less than no room, and that has no logarithm
      const now = Math.log(Math.max(1e-6, Math.min(gap, most)))
      leeway = leeway === null ? now : leeway + (now - leeway) * (1 - Math.exp(-(now < leeway ? 5 : 2.5) * seconds))
      gap = Math.min(gap, Math.exp(leeway))
    } else leeway = null
    const want = new T.Vector3()
    let [forward, right, up] = halt ? [0, 0, 0] : [...ways(), has('Space') - has('ShiftLeft', 'ShiftRight', 'ControlLeft')]
    if (!homing) heading = null
    if (homing) {
      const goal_: BodyId = heading?.on ?? 'earth'
      const nest_ = heading ?? home?.()
      if (((forward < 0 || right || up) && held_.time > GRACE) || !nest_) homing = false
      else {
        const e = minus(where.get(goal_)!, here)
        const from = new T.Vector3(...minus(own, e))
        const R = body(goal_).radius
        const [now, over] = [from.clone().normalize(), new T.Vector3(...onGlobe(nest_.lat, nest_.lon)).applyQuaternion(lean(goal_))]
        const off = now.angleTo(over)
        // around the globe and not through it, and lower the closer it gets
        const turn = Math.min(off, 0.7)
        const way = now.clone().applyAxisAngle(new T.Vector3().crossVectors(now, over).normalize(), turn)
        const to = way.multiplyScalar(R + (off < 0.02 ? 0 : Math.min(from.length() - R, R * off * 0.55))).sub(from)
        const nose = new T.Quaternion().setFromRotationMatrix(new T.Matrix4().lookAt(new T.Vector3(), to, new T.Vector3(0, 1, 0).applyQuaternion(h.q).lerp(now, near)))
        h.q.slerp(nose, 1 - Math.exp(-2.6 * seconds))
        if (ahead.angleTo(to) < 0.5) forward = 1
      }
    }
    // at the fence it stays, until it has turned around or gone in
    if (fence.holds()) {
      const out__ = new T.Vector3(zero[0] + here[0] + own[0], zero[1] + here[1] + own[1], zero[2] + here[2] + own[2])
      if (!fence.runs() && (forward > 0 || homing) && ahead.dot(out__) < 0) fence.leaves()
      else [forward, right, up] = [0, 0, 0], h.pace.set(0, 0, 0)
    }
    // out between the universes every way leads into one of them
    if (!homing && forward > 0 && !right && !up) {
      const from: V3 = [zero[0] + here[0] + own[0], zero[1] + here[1] + own[1], zero[2] + here[2] + own[2]]
      const round = size(from) > EDGE * 0.5 ? bend(from, ahead.toArray() as V3) : null
      if (round && !guest && !h.course && fence.meets()) h.pace.set(0, 0, 0)
      else if (round) {
        own = minus(minus(round.at, zero), here)
        h.course = round.to.id
        sound.warp('drop')
        if (!calm.matches) warp.bang(1)
        did('bent')
        note(`The end of the cul-de-sac. The road bends back on itself, and ${round.to.id === 'earth' ? 'our own universe' : round.to.name} comes up on the other side. There has to be a way out of here, but it isn’t speed`, 'space')
      } else if (!h.course && size(from) > EDGE * 0.5) {
        const to = taken(from, ahead.toArray() as V3)
        if (to && !shut_(to.id)) h.course = to.id, note(to.id === 'earth' ? 'That one is ours. It has hold of you' : `${to.name} has hold of you`, 'space')
      }
    }
    const from_: V3 = [zero[0] + here[0] + own[0], zero[1] + here[1] + own[1], zero[2] + here[2] + own[2]]
    const km = size(from_)
    const out_ = new T.Vector3(...from_).normalize()
    if (km > DARK * AU && km < LIGHT_YEAR && count % 90 === 0) did('leash')
    if (km > RIM * 1.2 * LIGHT_YEAR && km < EDGE * 0.5 && count % 30 === 0 && ahead.dot(out_) < -0.9) did('back:galaxy')
    if (!burns() && !god() && !homing && km < 3 * AU) {
      if (km < 1.25 * AU) end.small = false
      else if (!end.small && !h.course && km > 1.5 * AU && h.pace.dot(out_) > 0) end.small = true, note('The sun is getting small. The ship won’t get much farther on it', 'space')
    }
    // the range of a ship is a place. It gets no farther, turns its nose around, and says why. On a course it may pass by the sun
    if (!homing && !god() && km < EDGE * 0.5) {
      const e = endOf(burns(), km)
      const outer = out_.clone().multiplyScalar(e === 'hot' ? -1 : 1)
      if (e && !(e === 'hot' && h.course)) {
        if (!end.at) {
          h.course = null
          dash = false
          sound.thump(9)
          rumble(0.5, 200)
          end.turns = 2.4
          if (performance.now() - end.said > 15_000) tellEnd(e)
          else note(`${ENDS[e].say}. H takes you home`, 'space')
          if (km > DARK * AU && km < LIGHT_YEAR) did('leash')
        } else if (end.turns <= 0 && forward > 0 && ahead.dot(outer) > 0.1) end.turns = 1.6
        end.at = e
        const over = h.pace.dot(outer)
        if (over > 0) h.pace.addScaledVector(outer, -over).multiplyScalar(Math.exp(-3 * seconds))
        if (end.turns > 0) {
          end.turns -= seconds
          ;[forward, right, up] = [0, 0, 0]
          const to = outer.clone().negate()
          const nose = new T.Quaternion().setFromRotationMatrix(new T.Matrix4().lookAt(new T.Vector3(), to, new T.Vector3(0, 1, 0).applyQuaternion(h.q)))
          h.q.slerp(nose, 1 - Math.exp(-2.6 * seconds))
          h.pace.multiplyScalar(Math.exp(-4 * seconds))
        }
      } else if (!endOf(burns(), km * (end.at === 'hot' ? 0.96 : 1.03))) end.at = null
    } else end.at = null
    if (h.course || homing) steady(held_, seconds)
    else if (held_.time) held_ = grip()
    if (h.course) {
      const b = body(h.course)
      const rel = minus(minus(where.get(b.id)!, here), own)
      const far = size(rel)
      // around whatever stands in the way close by, and not through it: from another universe everything in ours is in line
      const to_ = new T.Vector3(...rel).normalize()
      const n = new T.Vector3(...own).normalize()
      const inward = -to_.dot(n)
      const berth = body(anchor).radius * (body(anchor).dark ? 9 : b.craft ? 1.03 : 1.35)
      if (b.id !== anchor && !body(anchor).mist && inward > 0 && (!b.craft || size(own) * inward < far) && size(own) < Math.min(far, berth * 40) && size(own) * Math.sqrt(1 - Math.min(1, inward * inward)) < berth) {
        const aside = to_.clone().addScaledVector(n, inward)
        if (aside.lengthSq() < 1e-3) aside.crossVectors(n, new T.Vector3(0.3, 1, 0.2))
        to_.copy(aside.normalize()).addScaledVector(n, size(own) < berth ? 0.6 : 0.05).normalize()
      }
      const to = new T.Quaternion().setFromRotationMatrix(new T.Matrix4().lookAt(new T.Vector3(), to_, new T.Vector3(0, 1, 0).applyQuaternion(h.q)))
      // at the speed of light the way there halves many times a second, and whoever turned as slowly as otherwise would swing past it
      h.q.slerp(to, 1 - Math.exp(-(2.2 + 14 * jump.level) * seconds))
      if ((forward < 0 || right || up) && held_.time > GRACE) h.course = null
      else if (far < (b.id === 'andromeda' && whole ? LIGHT_YEAR * 9e4 : b.radius * awayFrom(b))) {
        note(`${b.name}. ${b.say}`, 'space')
        if (SURE[sure(b)] && !b.star && !b.dark) note(SURE[sure(b)], 'space')
        h.course = null
      } else if (ahead.angleTo(to_) < (jump.phase === 'off' ? 0.3 : 0.9)) forward = 1
    }
    const boost = dash || !!h.course || homing
    // under way A and D are a rudder; at rest they push it aside
    const steers = forward > 0 && !h.course && !homing
    turnShip(...turning(h.wheel, seconds, steers ? -right * TURNS : 0))
    const news = push(jump, seconds, boost && forward > 0 && !halt, room, worthIt(gap, h.course ? size(minus(minus(where.get(h.course)!, here), own)) : Infinity), engine())
    // the burner says so itself: it is one engine that opens up, and a bang for each stage was three hiccups
    if (news && news !== 'stage') {
      sound.warp(news)
      if (!calm.matches) warp.bang(news === 'jump' ? 0.8 : 0.42)
      if (news === 'jump') burst = 1
    }
    const most_ = speedAt(Math.max(0, gap) / FT, boost) * times(jump) * FT
    const fast = Math.min(TOP[engine()] * pushes(engine(), km, h.pace.dot(out_) > 0), jump.phase === 'on' ? most_ : Math.min(most_, cruise(gap) + (most_ - cruise(gap)) * jump.level))
    want.addScaledVector(ahead, forward).addScaledVector(new T.Vector3(1, 0, 0).applyQuaternion(h.q), right * (steers ? 0.2 : 0.6)).addScaledVector(new T.Vector3(0, 1, 0).applyQuaternion(h.q).lerp(new T.Vector3(...own).normalize(), near), up * 0.6).multiplyScalar(fast)
    h.pace.set(...carve(h.pace.toArray() as V3, want.toArray() as V3, seconds))
    if (h.course && jump.phase === 'on') {
      // nor does it drift aside
      const to = new T.Vector3(...minus(minus(where.get(h.course)!, here), own)).normalize()
      const on = h.pace.dot(to)
      if (on > 0 && ahead.angleTo(to) < 0.5) h.pace.lerp(to.multiplyScalar(on), 1 - Math.exp(-12 * seconds))
    }
    // nobody keeps going faster than is good for them close to the ground
    if (h.pace.length() > fast * 1.4) h.pace.setLength(fast * 1.4)
    if (anchor === 'sun' && !halt && gap < body('sun').radius * 0.8 && h.pace.x * own[0] + h.pace.y * own[1] + h.pace.z * own[2] < 0) {
      // there is one place to land on all of it, so every way down leads there
      const s = siteNamed('umbra')!
      const [n, to] = [new T.Vector3(...own).normalize(), new T.Vector3(...onGlobe(s.lat, s.lon)).applyQuaternion(lean('sun'))]
      const k = 1 - Math.exp(-2.2 * (1 - gap / (body('sun').radius * 0.8)) * seconds)
      const swing = new T.Quaternion().slerp(new T.Quaternion().setFromUnitVectors(n, to), k)
      if (n.angleTo(to) > 0.12 && !drawn) { drawn = true; note('The solar wind takes hold of the ship, and carries it to the only dark spot there is', 'space') }
      own = new T.Vector3(...own).applyQuaternion(swing).toArray() as V3
      h.q.premultiply(swing)
      h.pace.applyQuaternion(swing)
    } else if (anchor !== 'sun') drawn = false
    const was = own
    own = [own[0] + h.pace.x * seconds, own[1] + h.pace.y * seconds, own[2] + h.pace.z * seconds]
    {
      // nobody flies through it either
      const c = minus(where.get(mate.id)!, here)
      const [d, least] = [size(minus(own, c)), mate.radius * 0.5]
      if (d < least) {
        // whoever sits right in the middle of it leaves the way they came
        const way = d > 1e-9 ? minus(own, c).map((v) => v / d) : new T.Vector3(0, 0, 1).applyQuaternion(h.q).toArray()
        own = c.map((v, i) => v + way[i] * least) as V3
        if (performance.now() - bumped > 1500) sound.clang(9), rumble(0.7, 160)
        bumped = performance.now()
      }
    }
    if (body(anchor).dark && !halt) {
      // it pulls, and from some spot on there is no way back
      const r = size(own) / body(anchor).radius
      if (r < 7) own = own.map((v) => v * (1 - Math.min(0.5, (0.22 * (2.6 / r) ** 3 * seconds) / r))) as V3
      // faster than light one is through it and out the other side between two pictures, but not past it
      const step = minus(own, was)
      const k = Math.max(0, Math.min(1, -(was[0] * step[0] + was[1] * step[1] + was[2] * step[2]) / (size(step) ** 2 || 1)))
      const fell = Math.min(r, size([was[0] + step[0] * k, was[1] + step[1] * k, was[2] + step[2] * k]) / body(anchor).radius) < 1.3
      // inside the Loop every hole leads back home. The way out takes the lens
      if (fell && !story().kit.includes('lens')) {
        frozen = true
        sound.thump(18)
        sound.warp('drop')
        return goHome(undefined, true)
      }
      if (fell) {
        const others = BODIES.filter((b) => b.sky)
        const out = others[Math.floor(Math.random() * others.length)]
        arrive(out.id)
        sound.thump(18)
        sound.warp('drop')
        if (!calm.matches) warp.bang(1)
        slow = 1
        return note(`You fell in. By the rules nothing ever comes out again, and in that universe nothing did. This one has ${out.name}`, 'space')
      }
    }
    h.power += ((forward ? (boost ? 1.4 + 1.5 * jump.heat : 1) : right || up ? 0.45 : 0.08) - h.power) * (1 - Math.exp(-5 * seconds))
    h.quick = Math.min(1, h.pace.length() / fast)
    h.fast = h.pace.length() / FT
    slow = boost ? h.quick * 0.5 : 0
    // the nose goes into the bend first and the hull leans into it, whoever it is that steers
    const spun = before_.invert().multiply(h.q)
    const rate = seconds > 0 ? (2 * Math.sign(spun.w || 1)) / seconds : 0
    const l_ = leans(spun.y * rate, spun.x * rate)
    const k_ = 1 - Math.exp(-7 * seconds)
    h.nose.yaw += (l_.yaw - h.nose.yaw) * k_
    h.nose.pitch += (l_.pitch - h.nose.pitch) * k_
    h.bank += (l_.bank - (steers ? 0 : right * 0.2) - h.bank) * k_
    // the ship comes to lie level by itself: over a globe with the ground, and elsewhere with whatever it is that lies flat there
    const flat = isSight(anchor) ? lieOf(...AIMS[anchor])[1] : deep.galaxy() && isFar(deep.galaxy()!) ? deep.galaxy()!.y : size(minus(zero, body('andromeda').at!)) < LIGHT_YEAR * 4e5 ? ANDROMEDA.up : size([zero[0] + here[0] + own[0], zero[1] + here[1] + own[1], zero[2] + here[2] + own[2]]) > LIGHT_YEAR * 60 ? POLE : [0, 1, 0]
    const n = new T.Vector3(...own).normalize().multiplyScalar(near).add(new T.Vector3(...flat).multiplyScalar(1 - near)).normalize()
    const [r, u] = [new T.Vector3(1, 0, 0), new T.Vector3(0, 1, 0)].map((v) => v.applyQuaternion(h.q))
    const steep = Math.sqrt(Math.max(0, 1 - ahead.dot(n) ** 2))
    // but out there not while somebody has their hand on the wheel, or every line one draws with the mouse comes out bent
    const level = Math.max(near, Math.min(1, Math.max(0, h.wheel.idle - 0.7)))
    h.q.premultiply(new T.Quaternion().setFromAxisAngle(ahead, Math.atan2(r.dot(n), u.dot(n)) * steep * steep * level * (1 - Math.exp(-(0.8 + 1.6 * near) * seconds)))).normalize()
    if (best[0] !== anchor) {
      own = minus(own, minus(where.get(best[0])!, here))
      anchor = best[0]
    }
    const b = body(anchor)
    const least = b.mist ? 0 : b.radius * (b.gravity ? 1 : b.gas ? DEEPEST : 1.004)
    if (b.gas && size(own) < b.radius * (DEEPEST + 0.0015) && forward && count % 240 === 0) note('The hull creaks. This is as deep as it goes', 'space')
    const d = size(own)
    if (d < least) own = own.map((v) => (v / d) * least) as V3
    const high = (size(own) - b.radius) / FT
    if (anchor === 'earth') {
      if (high < RETURNS && landed) {
        const s = { ...sailing(), keys: [...held], thumb, boost: dash, homing: homing && !heading }
        frozen = true
        return landed(s)
      }
      // where nobody waits below, one can only come down with a portal
      if (high < RETURNS && !frozen) { frozen = true; const at = fromGlobe(sailing().at); goHome(at, false, { kind: 'ink' }) }
    } else if (b.gravity) nears(high)
    else passes()
  }
  function drift(seconds: number, halt: boolean) {
    if (helm && guest) {
      pass(seconds, true)
      return settle()
    }
    if (helm) return steer(helm, seconds, halt)
    pass(seconds, halt)
    settle()
    if (glide) {
      const g = glide
      g.time += seconds / (calm.matches ? 0.01 : 3.4)
      const t = Math.min(1, g.time)
      const e = t * t * t * (t * (t * 6 - 15) + 10)
      const b = body(g.id)
      const toSun = new T.Vector3(...sunward(g.id)).normalize().applyAxisAngle(new T.Vector3(0, 1, 0), 0.7)
      if (b.star) toSun.set(1, 0.3, 0.6)
      toSun.y += b.dark ? 0.05 : 0.28
      const end = toSun.normalize().multiplyScalar(b.radius * awayFrom(b))
      // the distance shrinks by the same share every moment, or one would be there in the last instant
      const [d0, d1] = [size(g.from), end.length()]
      const way = new T.Vector3(...g.from).normalize().lerp(end.clone().normalize(), e).normalize()
      own = way.multiplyScalar(d0 * (d1 / d0) ** e).toArray() as V3
      k = g.k * (b.radius / 30 / g.k) ** e
      const [y0, p0] = [yaw, pitch]
      face(minus([0, 0, 0], own))
      const s = 1 - Math.exp(-7 * seconds)
      yaw = y0 + Math.atan2(Math.sin(yaw - y0), Math.cos(yaw - y0)) * s
      pitch = p0 + (pitch - p0) * s
      slow = Math.sin(t * Math.PI)
      if (t >= 1) glide = null
      return
    }
    slow *= Math.exp(-4 * seconds)
    ahead.set(-Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), -Math.cos(yaw) * Math.cos(pitch))
    side.set(Math.cos(yaw), 0, -Math.sin(yaw))
    const gap = Math.max(0, size(own) - body(anchor).radius) / k
    dash = (dash && !!has('KeyW')) || rushes(thumb)
    const speed = (26 + gap * 0.5) * (dash ? 3.4 : 1)
    const want = new T.Vector3()
    if (!halt) want.addScaledVector(ahead, ways()[0]).addScaledVector(side, ways()[1]).add(new T.Vector3(0, has('Space') - has('ShiftLeft', 'ShiftRight', 'ControlLeft'), 0)).multiplyScalar(speed)
    move.lerp(want, 1 - Math.exp(-5 * seconds))
    own = [own[0] + move.x * seconds * k, own[1] + move.y * seconds * k, own[2] + move.z * seconds * k]
    // whatever is closest, for its size, takes one along
    const here = where.get(anchor)!
    let best = [anchor, size(own) / body(anchor).radius] as [BodyId, number]
    for (const b of all) {
      if (b.craft) continue
      const d = size(minus(own, minus(where.get(b.id)!, here))) / b.radius
      if (d < best[1] * 0.8) best = [b.id, d]
    }
    if (best[0] !== anchor) {
      own = minus(own, minus(where.get(best[0])!, here))
      anchor = best[0]
    }
    // nobody gets into anything, and whoever grows is pushed away from it
    const least = body(anchor).radius * 1.3 + k * 7
    const d = size(own) || 1
    if (d < least) own = own.map((n) => (n / d) * least) as V3
  }
  function drawSpace(seconds: number, halt: boolean) {
    if (count % 20 === 0) sees = god() || guest || !helm ? 3 : (Math.max(0, reachOf(story()), anchor === 'sun' ? 0 : ringOf(anchor)) as Ring)
    drift(seconds, halt)
    if (on || (frozen && landed)) return
    if (bare.length) {
      // first of all what one is at, and then the rest on the way
      const now = bare.findIndex((b) => b.id === anchor || b.id === helm?.course)
      const n = now < 0 ? bare.findIndex((b) => !sky(b.id)) : now
      if (n >= 0) dress(bare.splice(n, 1)[0])
      else if (count % 90 === 0) forsake()
    } else if (count % 90 === 0) forsake()
    pulse = Math.max(0, pulse - seconds)
    const here = where.get(anchor)!
    const reach = behind ? 13 : 0
    let at: V3 = own
    person.root.visible = behind && !helm
    eyes.rotation.set(pitch, yaw, 0)
    eyes.position.set(0, 0, 0)
    if (!helm && behind) {
      if (person.root.parent !== space) space.add(person.root)
      const cam = new T.Vector3(Math.sin(yaw) * Math.cos(pitch), -Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch)).multiplyScalar(reach)
      eyes.position.copy(cam)
      const quick = Math.min(1, move.length() / 40)
      person.root.position.set(0, -4.6, 0)
      person.root.rotation.set(-quick * 0.9 * Math.cos(pitch), yaw, 0, 'YXZ')
      person.stride(seconds * 0.4, 1.5, false)
    }
    ship.root.visible = !!helm && (behind || true)
    let [high, share, scale] = [Infinity, 0, 1]
    /** The same over another world with air, which has no streets to unroll. */
    let rise = Infinity
    if (helm) {
      const h = helm
      const q = h.q.clone()
      if (guest) q.multiply(new T.Quaternion().setFromEuler(new T.Euler(glance.pitch, glance.yaw, 0, 'YXZ')))
      eyes.quaternion.copy(q)
      // the camera is the middle of everything, or what is far off would swim whenever it goes around the ship
      const off = behind ? new T.Vector3(0, back * 0.27, back * (1 + h.quick * h.power * 0.12 + burst * 1.1 + jump.level * 0.25)).applyQuaternion(q) : new T.Vector3(SEATS[guest][0], 2.35, SEATS[guest][2] - 0.4).applyQuaternion(h.q)
      at = [own[0] + off.x * FT, own[1] + off.y * FT, own[2] + off.z * FT]
      if (ship.root.parent !== space) space.add(ship.root)
      ship.root.position.copy(off).negate()
      const much = guest ? 0 : behind ? 1 : 0.2
      ship.root.quaternion.copy(h.q).multiply(new T.Quaternion().setFromEuler(new T.Euler(h.nose.pitch * much, h.nose.yaw * much, h.bank * much, 'YXZ')))
      seat(true)
      ship.wear(whose === myself()?.id ? story().on : []), ship.tick(seconds, { power: h.power, legs: false, on: true, ...fires() })
      if (anchor === 'earth') {
        const l = lean('earth')
        const eye = new T.Vector3(...at).multiplyScalar(1 / FT).applyQuaternion(l.clone().invert())
        high = eye.length() - RADIUS
        share = 1 - Math.max(0, Math.min(1, (high - 3.2e6) / 6e6))
        const up = eye.clone().normalize()
        const over = up.clone().applyQuaternion(l)
        // what the light was like down there turns into what it really is
        const really = Math.max(0, Math.min(1, (high - LEAVES) / 1.4e6)) ** 0.7
        const sunny = new T.Vector3(...minus(where.get('sun')!, where.get('earth')!)).normalize()
        const lit = Math.max(0, Math.min(1, (over.dot(sunny) + 0.1) / 0.25))
        // the hour there is right under the ship
        const g = fromGlobe(up.toArray() as V3)
        const f = frameAt(g.lat, g.lon, 0)
        const d = lightAt(timeOf(days), g.lat, g.lon, f)
        Object.assign(h, { day: d.day, haze: d.hue.low.clone(), light: d.key.clone().applyQuaternion(f).applyQuaternion(l) })
        const day = h.day + (lit - h.day) * really
        scale = Math.min(1, 14_000 / (Math.sqrt(2 * RADIUS * Math.max(high, 0) + high * high) + 9e5))
        quilt.root.visible = share > 0
        if (share > 0) {
          if (quilt.root.parent !== space) space.add(quilt.root)
          const haze = hazeOf(h.haze, day, really)
          quilt.mood({ haze, near: 380 + (high - 100) * 8, far: 2700 + (high - 100) * 60, hole: 0, day: h.day, real: really, sun: sunny.clone().applyQuaternion(l.clone().invert()), share })
          quilt.tick({ eye: eye.toArray() as V3, turn: l, at: eyes.position, scale, camera: eyes, ground: quilt.ground(g.lat, g.lon) ?? 0 }, seconds)
        }
        air.set(eyes.position, over, high, day, 1, hazeOf(h.haze, day, really))
        dim.intensity = Math.PI * (0.34 + 0.4 * (1 - really) * day)
        sun.userData.first = h.light!.clone().lerp(sunny, really).normalize()
      } else quilt.root.visible = false
      const look = body(anchor).gravity && anchor !== 'earth' && !body(anchor).gas ? lookOf(anchor) : null
      if (look?.haze && look.sky) {
        // other worlds have a sky as well, which closes over the ship on its way down
        rise = size(at) / FT - body(anchor).radius / FT
        const over = new T.Vector3(...at).normalize()
        const lit = Math.max(0, Math.min(1, (over.dot(new T.Vector3(...sunward(anchor)).normalize()) + 0.1) / 0.25))
        const sky = new T.Color(look.sky)
        air.set(eyes.position, over, rise, 0.25 + 0.75 * lit, 1, sky.clone().lerp(new T.Color('#ffffff'), 0.18).multiplyScalar(0.3 + 0.7 * lit), { radius: body(anchor).radius / FT, sky })
      }
    }
    if (rise < Infinity) { dim.intensity = Math.PI * 0.34; sun.userData.first = null }
    else if (high === Infinity) { air.mesh.visible = false; dim.intensity = Math.PI * 0.34; sun.userData.first = null }
    // another universe has a dark of its own
    const from: V3 = [zero[0] + here[0] + at[0], zero[1] + here[1] + at[1], zero[2] + here[2] + at[2]]
    /** The same, from where everything is measured. */
    const near_: V3 = [here[0] + at[0], here[1] + at[1], here[2] + at[2]]
    let other: Body | null = null
    if (size(from) > EDGE * 0.6) other = BODIES.filter((b) => b.sky).sort((a, b) => size(minus(from, a.at!)) - size(minus(from, b.at!)))[0]
    const abroad = other ? Math.max(0, Math.min(1, 1.6 - size(minus(from, other.at!)) / (EDGE * 0.9))) : 0
    out = abroad > 0.4
    names.get('sun')!.visible = ours.visible = false
    dark.set('#0b0820')
    if (other) dark.lerp(new T.Color(other.sky), abroad * (other.id === 'draft' ? 1 : 0.55))
    ;(space.background as T.Color).copy(dark)
    // the stars come out as the blue gives way
    const night = Math.max(0, Math.min(1, (Math.min(high, rise) - LEAVES * 0.95) / 5e5)) ** 0.6
    stars.traverse((o) => { const m = (o as T.Points).material as T.PointsMaterial | undefined; if (m) { const own = (m.userData.own ??= m.color.clone()) as T.Color; m.color.copy(dark).lerp(own, night * (1 - nowhere)) } })
    globes.get('earth')!.clouds(Math.max(0, Math.min(1, (high - 1.6e6) / 3e6)))
    stars.position.copy(eyes.position)
    // the figures one knows are only there from close to home
    const gone = Math.max(0, Math.min(1, Math.log10(Math.max(1, size(from) / LIGHT_YEAR)) / 2.4))
    stars.children.forEach((o, i) => void (o.visible = i === 0 || gone < (i === 3 ? 0.35 : 0.95)))
    const tall = (v.renderer.domElement.height / 2) / Math.tan((eyes.fov * Math.PI) / 360)
    galaxy.set(from, night * (1 - abroad), tall)
    andromeda.set(from, night * (1 - abroad), tall)
    // out of our galaxy all the others come out
    const beyond_ = Math.max(0, Math.min(1, (Math.log10(Math.max(1, size(from) / LIGHT_YEAR)) - 4.9) / 1.2)) * (1 - nowhere)
    far_ = deep.set(from, night * (1 - abroad), beyond_, tall, seconds, [anchor, helm?.course, passing?.id].flatMap((id) => { const r = id && where.has(id) && rootOf(id); return r && r.includes('-') ? [body(r).at!] : [] }).slice(0, 2))
    nowhere = universes.set(from, eyes.position, seconds, tall, far_)
    heaven.set(eyes.position, night * (1 - nowhere) * (1 - abroad), dark)
    cool.intensity = Math.PI * 0.45 * night
    sights.set(v.renderer, eyes, from, eye, night > 0.6 && !abroad, tall, seconds, real)
    if (real && !isSight(anchor)) real = false
    else if (real && isSight(anchor) && sights.lost(anchor)) { real = false; note('The picture can\'t be had right now', 'space') }
    warp.tick(eyes, helm?.q ?? eyes.quaternion, helm ? jump.level : 0, helm && jump.phase === 'charge' ? jump.time / CHARGE : 0, seconds, calm.matches)
    {
      // there are two that one can get to, and never both in view
      const [b, c] = BODIES.filter((b) => b.dark).map((b) => [b, minus(minus(where.get(b.id)!, here), at)] as const).sort((p, q) => size(p[1]) / p[0].radius - size(q[1]) / q[0].radius)[0]
      hole.set(new T.Vector3(...c).multiplyScalar(-1 / b.radius), eyes, seconds, b.id === 'hole' ? galaxy.up : andromeda.up)
    }
    const thick = body(anchor).gas ? body(anchor).radius : 0
    const down_ = thick ? (thick - size(own)) / thick : 0
    if (murk.set(thick ? Math.max(0, Math.min(1, (down_ + 0.0003) / 0.0016)) : 0, Math.max(0, Math.min(1, down_ / (1 - DEEPEST))) * 0.8, new T.Color(dotOf(body(anchor))), eyes, seconds)) sound.thump(6)
    // whichever star is closest is the sun
    const shiner = all.filter((b) => b.star).sort((a, b) => size(minus(where.get(a.id)!, near_)) - size(minus(where.get(b.id)!, near_)))[0]
    const toSun = abroad > 0.5 ? new T.Vector3(0.8, 0.35, 0.5).normalize() : new T.Vector3(...minus(where.get(shiner.id)!, near_)).normalize()
    // next to the hole it is the disc that lights the ship
    if (body(anchor).dark && size(own) < body(anchor).radius * 400) sun.userData.first = new T.Vector3(...own).negate().normalize().add(new T.Vector3(0, 0.5, 0)).normalize()
    sun.color.set(body(anchor).dark ? '#ffb469' : '#fff3dc')
    if (shiner.id !== 'sun' && !body(anchor).dark && !abroad) sun.color.lerp(new T.Color(shiner.star), 0.35)
    sun.position.copy((sun.userData.first as T.Vector3 | null) ?? toSun).multiplyScalar(100)
    cool.position.copy(sun.position).multiplyScalar(-1).add(new T.Vector3(0, -30, 0).applyQuaternion(eyes.quaternion))
    const cam = eyes.position
    const forward = new T.Vector3(0, 0, -1).applyQuaternion(eyes.quaternion)
    aimed = distant = null
    let nearest = 0.1
    let faintest = 0.06
    const p = new T.Vector3()
    fleet.swarm(eyes, minus(near_, where.get('earth')!), k, days, helm && !out && size(minus(near_, where.get('earth')!)) < 260_000 ? night : 0, tall)
    /** One of those that were built. Says whether it is what one points at. */
    const craft_ = (b: Body) => {
      const rel = minus(minus(where.get(b.id)!, here), at)
      const real = size(rel)
      // before the map and the globe, however those are drawn: what hides it is worked out below
      const f = Math.min(1, 600 / (real / k))
      p.set(...rel).multiplyScalar(f / k)
      const [s, dot, d] = [names.get(b.id)!, dots.get(b.id)!, p.length() || 1]
      const angle = Math.asin(Math.min(1, ((b.radius / k) * f) / d))
      const hidden = all.some((o) => { if (o.craft || o.dark || o.mist) return false; const q = minus(minus(where.get(o.id)!, here), at); const m = size(q); return m < real && new T.Vector3(...q).angleTo(p) < Math.asin(Math.min(1, o.radius / m)) })
      const seen = !out && night > 0.3 && !hidden
      fleet.put(b.id as CraftId, p, (0.001 / k) * f, seen && angle > 0.0006, minus(where.get(b.id)!, where.get(b.round!.id)!), where.get(b.id)!)
      const course = helm?.course === b.id
      s.visible = dot.visible = seen && !!helm && (course || real < (b.shy ?? b.round!.km * 4)) && angle < 0.36
      dot.visible &&= angle < 0.006
      const above = p.clone().sub(cam)
      dot.position.copy(cam).add(above.clone().setLength(100))
      s.position.copy(cam).add(above.setLength(100)).add(new T.Vector3(0, 100 * Math.tan(angle) * 1.1 + 3.4, 0).applyQuaternion(eyes.quaternion))
      const off = p.clone().sub(cam).normalize().angleTo(forward)
      const mine = s.visible && off < Math.max(0.045, angle)
      s.material.opacity = mine || course ? 1 : 0.6
      return mine
    }
    for (const b of all) {
      const g = globes.get(b.id)
      if (sky(b.id)) {
        // too far for this ship: a light in the sky, without a name
        const [s, dot] = [names.get(b.id)!, dots.get(b.id)!]
        s.visible = dot.visible = false
        if (g) g.root.visible = false
        if (b.craft || b.dark || b.mist || b.sky || (b.round && b.round.id !== 'sun') || out) continue
        const w = new T.Vector3(...minus(minus(where.get(b.id)!, here), at)).setLength(100)
        dot.position.copy(cam).add(w)
        dot.visible = night > 0.3 && !all.some((o) => { const q = globes.get(o.id)?.root; return !!q?.visible && q.position.clone().sub(cam).angleTo(w) < Math.asin(Math.min(1, q.scale.x / (q.position.distanceTo(cam) || 1))) })
        const off = w.angleTo(forward)
        if (dot.visible && off < faintest) [faintest, distant] = [off, b.id]
        continue
      }
      if (b.craft) {
        if (craft_(b)) [nearest, aimed] = [-1, b.id]
        continue
      }
      if (!g) continue
      const rel = minus(minus(where.get(b.id)!, here), at)
      let f = shown(rel, p)
      // the quilt and the globe it lies on are drawn as far off as each other
      if (b.id === 'earth' && share > 0) p.set(...rel).multiplyScalar((f = scale) / k)
      g.root.position.copy(p)
      const r = (b.radius / k) * f
      g.root.scale.setScalar(Math.max(r, 1e-6))
      g.root.quaternion.copy(lean(b.id))
      const d = p.distanceTo(cam) || 1
      const angle = Math.asin(Math.min(1, r / d))
      g.near(angle)
      g.root.visible = !b.dark && !b.mist && angle > 0.0004 && !(b.id === 'earth' && share >= 1)
      // a star is only painted, and would let through what is behind it
      if (g.root.visible && !b.star && all.some((o) => { if (!o.star || !globes.get(o.id)?.root.visible) return false; const q = minus(minus(where.get(o.id)!, here), at); const m = size(q); return m < size(rel) && new T.Vector3(...q).angleTo(new T.Vector3(...rel)) < Math.asin(Math.min(1, o.radius / m)) })) g.root.visible = false
      if (g.root.visible) g.live(seconds, cam)
      if (g.root.visible) g.light(new T.Vector3(...sunward(b.id)).normalize())
      const off = Math.acos(Math.max(-1, Math.min(1, p.clone().sub(cam).normalize().dot(forward))))
      // a cloud one is in, or that fills half the sky, is not what one points at
      if (b.mist ? angle < 0.2 && off < nearest : off - angle < nearest) [nearest, aimed] = [Math.max(0, off - angle), b.id]
      // its name, a little over it; the moons and the inner planets only where there is room
      const s = out && b.id === 'sun' ? ours : names.get(b.id)!
      const parent = b.id === 'moon' ? size(minus(where.get('earth')!, where.get('moon')!)) / k : b.round ? b.round.km / k : b.at ? 1e30 : size(minus(where.get(b.id)!, where.get('sun')!)) / k
      // nobody reads a name through a planet, not even where a map lies in place of the globe
      const behind_ = () => all.some((o) => { if (o.id === b.id || !globes.has(o.id) || (!globes.get(o.id)!.root.visible && !(o.id === 'earth' && share > 0))) return false; const q = globes.get(o.id)!.root; const far_ = q.position.distanceTo(cam); return size(minus(minus(where.get(o.id)!, here), at)) < size(rel) && q.position.clone().sub(cam).angleTo(p.clone().sub(cam)) < Math.asin(Math.min(1, q.scale.x / (far_ || 1))) })
      // from far away the ones around home are all in one spot, and only the sun is named; and nobody at home sees another universe
      const real = size(rel)
      // the far ones are too faint for anybody's own eyes, until one is out there with them
      const faint_ = b.mist && !isMade(b.id) && size(b.at!) > LIGHT_YEAR * 1e6 && real > size(b.at!) * 0.9 && !god() && !story().kit.includes('near')
      const crowded = faint_ || b.star && b.id !== helm?.course && (isMade(b.id) ? real > LIGHT_YEAR * 2500 : b.id === 'sun' ? real > LIGHT_YEAR * 9e4 : real > size(b.at ?? minus(where.get(b.id)!, where.get('sun')!)) * 25)
      s.visible = (!crowded || s === ours) && (!b.sky || out) && (!!b.sky || !out || s === ours) && night > 0.3 && angle < 0.36 && ((parent * f) / d > 0.05 || (pulse > 0 && !!b.world && (parent * f) / d > (b.round!.id === rootOf(b.id) ? 0 : 0.012) && rootOf(anchor) === rootOf(b.id))) && !behind_()
      if (!s.visible && aimed === b.id && (b.sky || crowded || out || parent < 1e29)) [nearest, aimed] = [0.1, null]
      const above = p.clone().sub(cam)
      const dot = dots.get(b.id)!
      dot.position.copy(cam).add(above.clone().setLength(100))
      dot.visible = s.visible && angle < 0.004 && b !== shiner && b.id !== 'andromeda'
      if (b === shiner) {
        shining.warm.value.set(b.id === 'sun' ? '#ffd27a' : b.star!)
        const gone = Math.max(0, Math.min(1, Math.log10(Math.max(1, (real * 30) / LIGHT_YEAR)) / 2))
        halo.position.copy(cam).add(above.clone().setLength(100))
        halo.quaternion.copy(eyes.quaternion)
        // from among the other stars it is one of them
        halo.scale.setScalar(1 - 0.97 * gone)
        shining.on.value = Math.max(0, Math.min(1, (0.03 - angle) / 0.015))
        halo.visible = shining.on.value > 0
        g.root.visible &&= shining.on.value < 1
      }
      s.position.copy(cam).add(above.setLength(100)).add(new T.Vector3(0, 100 * Math.tan(out && (b.sky || s === ours) ? Math.max(angle, brim(b.sky ? b.id : 'earth', real)) : angle) * 1.1 + 3.4, 0))
      s.material.opacity = aimed === b.id ? 1 : 0.72
    }
    // any star in the sky will do
    if (count % 7 === 0) spy(helm && sees > 1 && !guest && !aimed && !helm.course && !abroad && night > 0.6 && jump.phase === 'off' && closeness() < 0.5 ? (sight && !wholeOf(sight) && offOf(sight, from, forward) < 0.03 ? sight : sighted(from, forward.toArray() as V3)) : null)
    mark.visible = !!sight
    if (sight && tag) {
      const w = new T.Vector3(...minus(body(sight).at!, from)).setLength(100)
      mark.position.copy(cam).add(w)
      tag.position.copy(cam).add(w).add(new T.Vector3(0, 4.4, 0).applyQuaternion(eyes.quaternion))
    }
    // word of where one is, once per visit
    const root = rootOf(anchor)
    if (root !== berth && (!root || size(minus(near_, where.get(root)!)) < body(root).radius * Math.max(400, body(root).star ? haltAt(body(root)) * 1.5 : 0))) {
      berth = root
      if (root) {
        const b = body(root)
        setHud({ big: b.name })
        setTimeout(() => hud().big === b.name && setHud({ big: null }), 3200)
      }
    }
    fellows?.space(space, seconds, eyes, helm ? ship.root : null, (out, age) => {
      const c = where.get(out.on as BodyId)
      if (!c) return null
      const l = lean(out.on as BodyId)
      // a ship doesn't turn with the globe it was told from, which has gone on turning since; whoever stands on it does
      if (!out.site) { const b = body(out.on as BodyId); l.multiply(new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 1, 0), turnOf(b, days - age / 86_400) - turnOf(b, days))) }
      const o = new T.Vector3(...spotOut(out)).addScaledVector(new T.Vector3(...(out.site ? [0, 0, 0] as V3 : out.pace)), age).multiplyScalar(FT).applyQuaternion(l)
      const at_ = new T.Vector3()
      const f = shown([o.x + c[0] - here[0] - at[0], o.y + c[1] - here[1] - at[1], o.z + c[2] - here[2] - at[2]], at_)
      return { at: at_, size: f * (FT / k), turn: l.multiply(new T.Quaternion(...out.turn)) }
    })
    for (const o of paths) {
      const q = o.g.getAttribute('position') as T.BufferAttribute
      const base: V3 = [here[0] + at[0], here[1] + at[1], here[2] + at[2]]
      o.km.forEach((c, i) => { shown(minus(c, base), p); q.setXYZ(i, p.x, p.y, p.z) })
      q.needsUpdate = true
      ;(o.o.material as T.LineBasicMaterial).opacity = Math.max(0, Math.min(0.85, Math.log10(k / 60) * 0.35))
      o.o.visible = k > 60 && !sky(o.id)
    }
    {
      const g = globes.get('sun')!.root
      const s = siteNamed('umbra')!
      const n = new T.Vector3(...onGlobe(s.lat, s.lon)).applyQuaternion(lean('sun'))
      const q = n.clone().multiplyScalar(g.scale.x).add(g.position).sub(cam)
      spotted.visible = anchor === 'sun' && !real && size(own) < body('sun').radius * 14 && n.dot(q.clone().normalize()) < -0.04
      if (spotted.visible) spotted.position.copy(cam).add(q.setLength(100)).add(new T.Vector3(0, 4, 0).applyQuaternion(eyes.quaternion))
    }
    {
      const at_ = helm && night > 0.3 && home?.()
      const g = globes.get('earth')!.root
      const n = at_ ? new T.Vector3(...onGlobe(at_.lat, at_.lon)).applyQuaternion(lean('earth')) : null
      const q = n && n.clone().multiplyScalar(share > 0 ? RADIUS * scale : g.scale.x).add(g.position)
      if ((nestName?.() ?? 'Home') !== 'Home') pinned.material.color.set('#ffd84a')
      else pinned.material.color.set('#ff7a5c')
      nest.visible = pinned.visible = !!n && !!q && q.distanceTo(cam) < 2500 && n.dot(cam.clone().sub(q).normalize()) > 0.05
      if (q && nest.visible) {
        const w = q.sub(cam).setLength(100)
        pinned.position.copy(cam).add(w)
        nest.position.copy(cam).add(w).add(new T.Vector3(0, 3.2, 0).applyQuaternion(eyes.quaternion))
      }
    }
    {
      const near__ = helm && !out && marked(anchor, size(own)) && (anchor !== 'earth' || night > 0.3)
      if (!near__ || count % 30 === 0 || !signs.length) signpost(near__ ? anchor : null)
      pointed = null
      let least = 0.05
      const g = globes.get(anchor)?.root
      const r = g && (anchor === 'earth' && share > 0 ? RADIUS * scale : g.scale.x)
      if (g && r) for (const o of signs) {
        const n = o.n.clone().applyQuaternion(lean(anchor))
        o.dot.visible = faces(n.toArray() as V3, cam.clone().sub(g.position).divideScalar(r).toArray() as V3)
        o.s.visible = false
        if (!o.dot.visible) continue
        const w = n.multiplyScalar(r).add(g.position).sub(cam)
        const off = w.angleTo(forward)
        if (off < least && (!aimed || aimed === anchor)) [least, pointed] = [off, o.b]
        o.dot.position.copy(cam).add(w.setLength(100))
        o.s.position.copy(o.dot.position).add(new T.Vector3(0, 3.6, 0).applyQuaternion(eyes.quaternion))
      }
      // one name at a time, but for those one would really look for
      for (const o of signs) {
        o.s.visible = o.dot.visible && (o.b.kind !== 'spot' || o.b === pointed || o.b === heading)
      }
    }
    // where on it one points
    spot = null
    const b = close()
    reticle.visible = false
    if (b?.gravity && !helm) {
      const g = globes.get(b.id)!
      const [c, r] = [g.root.position, b.radius / k]
      const m = c.clone().sub(cam)
      const t = m.dot(forward)
      const h = r * r - (m.lengthSq() - t * t)
      if (t > 0 && h > 0) {
        const hit = cam.clone().addScaledVector(forward, t - Math.sqrt(h))
        const n = hit.clone().sub(c).normalize()
        spot = fromGlobe(n.clone().applyQuaternion(lean(b.id).invert()).toArray() as V3)
        reticle.visible = true
        reticle.position.copy(hit).addScaledVector(n, r * 0.01)
        reticle.quaternion.setFromUnitVectors(new T.Vector3(0, 0, 1), n)
        reticle.scale.setScalar(hit.distanceTo(cam) * 0.02)
      }
    }
    halo.visible &&= !abroad
    if (count % 6 === 0) {
      if (helm && !guest) goingBy()
      const t = aimed && aimed !== b?.id && !(aimed === anchor && size(own) < body(anchor).radius * 40) ? body(aimed) : null
      const tall = 5.8 * k
      const gap = Math.max(0, size(own) - body(anchor).radius)
      const posts = outposts()
      const holder = heldBy(anchor, posts)
      const most = standings(anchor, posts).find((s) => s.who === myself()?.id)
      const whose_ = holder ? `, ${holder.who === myself()?.id ? 'all yours' : `held by ${holder.owner}`}` : most ? `, ${most.count} of ${HOLDS} outposts to make it yours` : ''
      if (helm) setHud({ space: {
        sun: !guest && !burns() && fromSun() < 3 * AU ? sunAt(fromSun()) : undefined,
        title: jump.phase === 'on' ? 'Warp' : beside ? beside.name : body(anchor).name,
        sure: beside && jump.phase !== 'on' ? certain(beside) : isSight(anchor) && jump.phase !== 'on' && size(own) < body(anchor).radius * 12 ? real && sights.front(anchor, from) ? `The real picture: ${SIGHTS[anchor].credit}. O: back to your own eyes. Shift O: its page` : `${EYES[eye].name}. O: as the telescope saw it` : undefined,
        say: beside && jump.phase !== 'on' ? `${long(size(minus(minus(where.get(beside.id)!, here), own)))} away, ${long(gap)} ${gap > body(anchor).radius * 60 ? 'from' : 'over'} ${called(anchor)}. ${beside.say}` : body(anchor).mist && size(own) < body(anchor).radius * 1.1 && !(helm.course && helm.course !== anchor) ? `In the middle of it, ${swift(helm.fast)}` : body(anchor).dark && gap < body(anchor).radius * 60 ? `${long(gap)} from where nothing comes back, ${swift(helm.fast)}. Time goes by ${slowed(size(own) / body(anchor).radius).toFixed(2)} times slower here than at home` : body(anchor).gas && size(own) < body(anchor).radius ? `${long(body(anchor).radius - size(own))} under the tops of the clouds, ${swift(helm.fast)}. ${Math.round(pressure(body(anchor).radius - size(own))).toLocaleString('en-US')} times the weight of the air at home` : helm.course && helm.course !== anchor ? `${long(size(minus(minus(where.get(helm.course)!, here), own)))} to go, ${swift(helm.fast)}` : `${long(gap)} ${body(anchor).mist || gap > body(anchor).radius * 12 ? 'away' : 'up'}, ${swift(helm.fast)}${whose_}`,
        hint: guest ? `Riding along with ${company?.lead()?.name ?? 'a friend'}. Look around as you like` : fence.holds() ? fence.hint() : port_() ? `E: dock at ${called(port_()!.id)}` : jump.phase !== 'on' && jump.stage ? `Afterburner, stage ${['one', 'two', 'three'][jump.stage - 1]}${jump.phase === 'charge' ? '. Hold on to something' : ''}` : homing && heading ? `On the way to ${heading.name}. Steer to take over` : homing ? `On the way ${nestName?.() ? `to ${nestName()}` : 'home'}. Steer to take over` : helm.course ? `On the way to ${body(helm.course).name.replace('The', 'the')}. S to stop` : anchor === 'sun' && aimed === 'sun' && size(own) < body('sun').radius * 12 ? 'E: land in Umbra, the town on the dark spot. Or steer for it yourself' : pointed ? `E: fly to ${pointed.name}, ${long(between(anchor, pointed, fromGlobe(new T.Vector3(...own).applyQuaternion(lean(anchor).invert()).toArray() as V3)))} from here${siteNamed(pointed.id) && SITES.some((s) => s.id === pointed!.id) ? `. ${siteNamed(pointed.id)!.say}` : ''}` : !t && !sight && distant ? 'A point of light, and out of reach. E: ask the ship what it is' : !t && sight ? `E: set course for ${body(sight).name}, ${long(size(minus(body(sight).at!, from)))} from here. ${body(sight).say}` : t ? `E: set course for ${called(t.id)}. ${out && t.id === 'sun' ? 'Mostly empty, but home is in there' : t.say}` : body(anchor).gravity && gap < body(anchor).radius * 3 ? 'Fly down to land. H takes you home' : size(from) > LIGHT_YEAR * 4e5 && size(from) < EDGE * 0.5 && !body(anchor).mist && size(own) > LIGHT_YEAR * 4e5 ? 'Each of those smudges is a galaxy, too far off for any chart you have. G: the places you do have a chart of' : 'Point the nose at a planet or a star, and press E to go there. G: star chart',
      } })
      else setHud({ space: {
        title: body(anchor).name,
        say: `${long(gap)} away. You are ${long(tall, false)} tall`,
        hint: glide ? '' : t ? `E: fly to ${t.name.replace('The', 'the')}. ${t.say}` : b?.id === 'earth' ? (spot ? `E: land at ${Math.abs(spot.lat).toFixed(1)}° ${spot.lat < 0 ? 'south' : 'north'}, ${Math.abs(spot.lon).toFixed(1)}° ${spot.lon < 0 ? 'west' : 'east'}` : 'Point at the globe to pick a place to land') : b?.gravity ? 'E: land here' : 'Point at a planet to fly there',
      } })
    }
    v.pen.draw(space, eyes, 1, helm ? 70 + 8930 * Math.max(0, Math.min(1, (high - LEAVES) / 1.2e6)) : 9000, calm.matches ? 0 : Math.max(slow, dash ? 0.45 : 0) * (1 - 0.7 * jump.level))
  }
  /** The last mile in somebody else's rocket, and getting out of it. */
  function drawLanding(g: Ground, o: Lander, seconds: number, halt: boolean) {
    const head = { yaw, pitch }
    // nothing in one's hands before one stands on the ground
    if (hud().armed) setHud({ armed: false })
    o.tick(eyes, seconds, { look: head, move: [0, 0, 0], calm: calm.matches, halt }, (5.4 * wishes().tall) / 5.8)
    ;[yaw, pitch] = [head.yaw, head.pitch]
    const at = o.where()
    g.ground.at(at.x, at.z, false, 4)
    const [tx, tz] = [LANDING.x - 10, LANDING.z - 20]
    const high = g.land.height(tx, tz)
    g.sun.position.add(new T.Vector3(tx, high, tz).sub(g.sun.target.position))
    g.sun.target.position.set(tx, high, tz)
    ship.root.visible = person.root.visible = false
    g.gems.count = 0
    g.wreck?.tick(9e9, 9e9, seconds, false)
    g.door?.tick(9e9, 9e9, seconds, false)
    g.base?.tick(LANDING, seconds, false, null, 0, true)
    g.camp.tick(campEyes(), seconds)
    for (const s of g.sky) s.position.copy(eyes.position)
    if (count % 2 === 0) v.renderer.shadowMap.needsUpdate = true
    if (!o.holds()) {
      const p = o.foot()
      Object.assign(me, { x: p.x, z: p.z, y: g.land.height(p.x, p.z), vx: 0, vy: 0, vz: 0, grounded: true, facing: p.yaw })
      ;[yaw, pitch] = [p.yaw, 0]
    }
    offEarth(() => v.pen.draw(g.scene, eyes, 0.5, 90, 0))
  }
  function drawGround(g: Ground, seconds: number, halt: boolean) {
    if (lander?.holds()) return drawLanding(g, lander, seconds, halt)
    const [forward, right] = halt ? [0, 0] : ways()
    tillWalk(forward, right, seconds)
    const run = has('ShiftLeft', 'ShiftRight') || (thumb && !flying && !aboard && Math.hypot(thumb.right, thumb.forward) > 0.98 ? 1 : 0)
    const { land } = g
    if (aboard && g.craft && guest) {
      const c = g.craft
      const gap = me.y - land.height(me.x, me.z) - STANDS
      ship.root.rotation.set(gap < 3 ? 0 : (c.pitch ?? 0) * 0.55, c.yaw, 0)
      ship.wear(whose === myself()?.id ? story().on : []), ship.tick(seconds, { power: 0.5, legs: gap < 60, on: true, ...fires() })
    } else if (aboard && g.craft) {
      const c = g.craft
      const below = () => Math.max(land.height(me.x, me.z), g.camp.roof(me.x, me.z, REACH)) + STANDS
      const floor = below()
      const gap = Math.max(0, me.y - floor)
      dash = (dash && !!has('KeyW')) || rushes(thumb)
      if (forward || right || run) homing = false
      if (forward || right || run || has('Space')) down_ = null
      const fast = speedAt(gap, dash || homing)
      const up = halt ? 0 : homing ? 1.6 : has('Space') - run
      const want = new T.Vector3(right * 0.6, 0, -forward).applyEuler(new T.Euler(pitch, yaw, 0, 'YXZ')).add(new T.Vector3(0, up * 0.6, 0)).multiplyScalar(fast)
      const v0 = new T.Vector3(me.vx, me.vy, me.vz)
      if (down_) {
        v0.set(...sink([me.vx, me.vy, me.vz], [down_.x - me.x, down_.z - me.z], gap, seconds))
        pitch *= Math.exp(-2 * seconds)
      } else v0.lerp(want, 1 - Math.exp(-(want.lengthSq() < v0.lengthSq() ? 4 : 2.4) * seconds))
      if (v0.length() > fast * 1.4) v0.setLength(fast * 1.4)
      Object.assign(me, { vx: v0.x, vy: v0.y, vz: v0.z, x: me.x + v0.x * seconds, z: me.z + v0.z * seconds, grounded: false })
      me.y = Math.max(below(), me.y + v0.y * seconds)
      if (down_ && me.y - below() < 0.05) { down_ = null; Object.assign(me, { vx: 0, vy: 0, vz: 0 }); sound.thump(10); rumble(0.35, 140) }
      const swing_ = Math.atan2(Math.sin(yaw - c.yaw), Math.cos(yaw - c.yaw))
      c.roll += (Math.max(-0.6, Math.min(0.6, swing_ * 2.2 - right * 0.25)) - c.roll) * (1 - Math.exp(-5 * seconds))
      c.yaw += swing_ * (1 - Math.exp(-7 * seconds))
      Object.assign(c, { x: me.x, y: me.y, z: me.z })
      ship.root.rotation.set(gap < 3 ? 0 : pitch * 0.55, c.yaw, gap < 3 ? 0 : c.roll)
      ship.wear(whose === myself()?.id ? story().on : []), ship.tick(seconds, { power: forward ? (dash ? 1.7 : 1) : right || up ? 0.4 : 0.06, legs: gap < 60, on: true, ...fires() })
      if (me.y - floor > DOWN * 1.1) return ascend()
    } else if (ride) {
      const r = ride
      r.speed += ((forward * (forward < 0 ? 14 : 42) - r.speed) * (forward ? 0.9 : 0.5)) * seconds
      if (r.air < 0.1) r.yaw -= right * Math.sign(r.speed || 1) * Math.min(1, Math.abs(r.speed) / 9) * 1.5 * seconds
      const p = r.o.position
      p.x -= Math.sin(r.yaw) * r.speed * seconds
      p.z -= Math.cos(r.yaw) * r.speed * seconds
      const [cx, cz] = g.camp.push(p.x, p.z, p.y, 4)
      const [px, pz] = g.town?.push(cx, cz, p.y, 4) ?? [cx, cz]
      if (Math.hypot(px - p.x, pz - p.z) > 0.01) { if (Math.abs(r.speed) > 12) sound.thump(9); r.speed *= 0.5; [p.x, p.z] = [px, pz] }
      // out there one drives around what is too large to drive over
      if (g.base) for (const t of g.things) { const d = Math.hypot(p.x - t.x, p.z - t.z); if (t.r && t.kind !== 'rover' && d < t.r + 3 && p.y - t.o.position.y < 19) { const k = (t.r + 3) / (d || 1); if (Math.abs(r.speed) > 12) sound.thump(9), rumble(0.4, 120); r.speed *= Math.exp(-3 * seconds); [p.x, p.z] = [t.x + (p.x - t.x) * k, t.z + (p.z - t.z) * k] } }
      const [cos, sin] = [Math.cos(r.yaw), Math.sin(r.yaw)]
      const at = (u: number, d: number) => land.height(p.x + cos * u + sin * d, p.z - sin * u + cos * d)
      const [f, b, l, q] = [at(0, -3.6), at(0, 3.6), at(-3, 0), at(3, 0)]
      const floor = Math.max((f + b) / 2, (l + q) / 2)
      // it leaves the ground over every bump, and takes its time to come back
      const before = r.y
      r.vy -= g.pull * seconds
      r.y += r.vy * seconds
      if (r.y <= floor) {
        if (r.air > 0.5) sound.thump(Math.min(20, r.air * 8))
        r.vy = Math.max(0, Math.min(14, (floor - before) / Math.max(seconds, 1e-3)))
        ;[r.y, r.air] = [floor, 0]
      } else r.air += seconds
      p.y = r.y
      const s = 1 - Math.exp(-(r.air ? 1 : 9) * seconds)
      r.o.rotation.order = 'YXZ'
      r.o.rotation.y = r.yaw
      if (!r.air) { r.o.rotation.x += (Math.atan2(f - b, 7.2) - r.o.rotation.x) * s; r.o.rotation.z += (Math.atan2(q - l, 6) - r.o.rotation.z) * s }
      if (!r.air && (me.step += Math.abs(r.speed) * seconds) > 1.6) { me.step = 0; for (const u of [-3, 3]) g.prints.one(p.x + cos * u, p.z - sin * u, r.yaw, 1.6) }
      Object.assign(me, { x: p.x, y: p.y, z: p.z })
      if (Math.abs(r.speed) > 2 && !drag) yaw += Math.atan2(Math.sin(r.yaw - yaw), Math.cos(r.yaw - yaw)) * (1 - Math.exp(-1.8 * seconds))
    } else if (g.town?.sat() && !flying) {
      const s = g.town.sat()!
      const k = 1 - Math.exp(-7 * seconds)
      jet = false
      Object.assign(me, { x: me.x + (s.x - me.x) * k, y: me.y + (s.y - 2.75 * (wishes().tall / 5.8) - (s.lie ? 1.6 : 0) - me.y) * k, z: me.z + (s.z - me.z) * k, vx: 0, vy: 0, vz: 0, grounded: true, facing: s.yaw })
      if (!s.set) { const off = Math.atan2(Math.sin(s.yaw - yaw), Math.cos(s.yaw - yaw)); yaw += off * k; s.set = Math.abs(off) < 0.02 }
      if (!halt && (forward || right || has('Space'))) g.town.rise()
    } else {
      const up_ = g.town?.risen()
      if (up_) { const [x, z] = g.town!.push(up_[0], up_[1], me.y + 2, 0.9); Object.assign(me, { x, z, y: land.height(x, z), vy: 0, grounded: true }) }
      const worn = packed && purse().jetpack
      jet = worn && !flying && !halt && !!has('Space')
      const drift = worn && !flying && !me.grounded
      const down = lift.down(!halt && !!has('ShiftLeft', 'ShiftRight'), !!drift)
      const pace = flying ? (run ? 40 : 160) * (dash ? 5 : 1) : drift ? lift.pack.fast : (run ? 15 : 7) * (g.town?.pace() ?? 1)
      dash = (dash && !!has('KeyW')) || rushes(thumb)
      const l = Math.max(1, Math.hypot(forward, right))
      const flat = flying ? Math.cos(pitch) : 1
      const want = [(-Math.sin(yaw) * flat * forward + Math.cos(yaw) * right) / l * pace, (-Math.cos(yaw) * flat * forward - Math.sin(yaw) * right) / l * pace]
      const grip = 1 - Math.exp(-(flying ? 5 : me.grounded ? 9 : drift ? 1.8 : 0.7) * seconds)
      me.vx += (want[0] - me.vx) * grip
      me.vz += (want[1] - me.vz) * grip
      me.x += me.vx * seconds
      me.z += me.vz * seconds
      for (const t of g.things) {
        const d = Math.hypot(me.x - t.x, me.z - t.z)
        if (t.r && t.kind !== 'rover' && d < t.r && me.y - t.o.position.y < 19) { me.x = t.x + ((me.x - t.x) / (d || 1)) * t.r; me.z = t.z + ((me.z - t.z) / (d || 1)) * t.r }
      }
      ;[me.x, me.z] = g.camp.push(me.x, me.z, me.y, 0.9)
      if (g.town) [me.x, me.z] = g.town.push(me.x, me.z, me.y, 0.9)
      const floor = land.height(me.x, me.z)
      if (flying) {
        me.vy += (((Math.sin(pitch) * forward + (halt ? 0 : has('Space') - run)) * pace) - me.vy) * grip
        me.y = Math.max(floor, me.y + me.vy * seconds)
        me.grounded = false
        if (me.y > 3000) return leave()
      } else {
        const was = { vy: me.vy, grounded: me.grounded }
        const pushed = jet || down ? flown(me.vy, me.y - floor, seconds, lift.pack.high, !!jet, down) : null
        if (pushed !== null) { me.vy = pushed; me.grounded = false } else if (me.grounded && has('Space') && !halt) { me.vy = 13; me.grounded = false; sound.step(false, true) }
        if (pushed === null) me.vy -= g.pull * (working('moonjar') ? 1 / 6 : 1) * seconds
        me.y += me.vy * seconds
        if (me.y <= floor || (me.grounded && me.y - floor < 0.9 && me.vy <= 0)) {
          if (!me.grounded && me.vy < -7) for (const s of [-0.4, 0.4]) g.prints.one(me.x + Math.cos(yaw) * s, me.z - Math.sin(yaw) * s, yaw, 1.15)
          Object.assign(me, { y: floor, vy: 0, grounded: true })
        } else me.grounded = false
        perks.bend(me, was, { jump: !halt && !!has('Space'), run: !!run, jet: !!jet })
        puddles.wade(me, halt ? 0 : seconds, yaw, g.pull)
        // nobody's head goes through a ceiling
        const top = (g.town?.top() ?? Infinity) - 6.4
        if (me.y > top) [me.y, me.vy] = [top, Math.min(0, me.vy)]
      }
      const again_ = flying ? null : perks.rewind(halt ? 0 : seconds)
      if (again_) Object.assign(me, { x: again_.x, y: again_.y, z: again_.z, vx: 0, vy: 0, vz: 0, facing: again_.facing, grounded: true })
      const speed = Math.hypot(me.vx, me.vz)
      if (speed > 0.6) me.facing = Math.atan2(-me.vx, -me.vz)
      if (me.grounded) {
        me.walked += speed * seconds
        if ((me.step += speed * seconds) > (speed > 9 ? 4.2 : 2.3)) {
          me.step = 0
          swing = -swing || 1
          const s = Math.sign(swing) * 0.42
          if (!perks.steps()) g.prints.one(me.x + Math.cos(me.facing) * s, me.z - Math.sin(me.facing) * s, me.facing)
          sound.step(indoors(g.site.on) || g.town ? 'floor' : 'dust', speed > 9)
        }
      }
    }
    if (g.on === 'sun') {
      // the land ends somewhere, and past the shore there is nothing but sun: it blows whoever goes there back to town
      const off = Math.hypot(me.x, me.z - SHADE.z)
      const edge = aboard ? SHADE.shore + 4000 : flying ? SHADE.land + 1500 : SHADE.land
      if (off > edge) {
        const k = (edge + (off - edge) * Math.exp(-3 * seconds)) / off
        ;[me.x, me.z] = [me.x * k, SHADE.z + (me.z - SHADE.z) * k]
        if (ride) Object.assign(ride.o.position, { x: me.x, z: me.z })
        if (g.craft && aboard) Object.assign(g.craft, { x: me.x, z: me.z })
        if ((blown -= seconds) <= 0) { blown = 7; note('Nothing but fire from here on, and it pushes back. Umbra is the other way, under the dark beam', 'space') }
      }
    }
    const ends = g.town?.own.bounds
    if (ends && !guest) {
      // what one sees past it goes on, and the place doesn't: a ship gets to look at it from a little further out
      const [x, z] = aboard ? led(ends.outline, me.x, me.z, LOOK, seconds) : hold(ends.outline, me.x, me.z, 0.8)
      const met = Math.hypot(x - me.x, z - me.z) > 0.001 || (!aboard && !ride && !me.grounded && Math.hypot(me.vx, me.vz) > 5 && beyond(ends.outline, me.x + me.vx * 0.05, me.z + me.vz * 0.05) > 0)
      ;[me.x, me.z] = [x, z]
      if (aboard && g.craft) Object.assign(g.craft, { x, z })
      if (ride) Object.assign(ride.o.position, { x, z })
      blown -= seconds
      if (met && !halt && blown <= 0) { blown = 9; note(ends.say, 'space') }
    }
    if (aboard || ride) jet = false
    flip('jet', packed && purse().jetpack)
    // a suit needs a pack in any case, for the air in it
    lift.tick({ person, here: !aboard && (!airy || (purse().jetpack && packed)), on: packed && purse().jetpack && !ride && !flying, push: jet, grounded: me.grounded, over: me.y - g.land.height(me.x, me.z) }, seconds)
    // whoever falls off the edge of a pocket is lost, and there is a counter for that
    if (pocket() && me.y < (body(g.site.on).low ?? -55)) {
      Object.assign(me, { x: 0, z: -50, y: land.height(0, -50), vx: 0, vy: 0, vz: 0, grounded: true })
      ;[yaw, pitch] = [0, 0]
      sound.thump(12)
      note('Somebody has found you, and handed you in', 'space')
    }
    // something green that glows, for whoever goes for a walk
    g.spin += seconds
    const [gi, gj] = [Math.floor(me.x / 90), Math.floor(me.z / 90)]
    let n = 0
    const m = new T.Matrix4()
    if (!pocket()) for (let i = gi - 5; i <= gi + 5; i++) for (let j = gj - 5; j <= gj + 5; j++) {
      const name = `${i} ${j}`
      if (n >= 40 || g.taken.has(name)) continue
      const p = gemAt(land, i, j)
      if (!p) continue
      if (Math.hypot(p.x - me.x, p.z - me.z) < (ride ? 6 : 3.4) && Math.abs(p.y - me.y) < 8) {
        g.taken.add(name)
        earn('gem', 25)
        sound.coin()
        note('A glowing rock  +$25', 'coin')
        continue
      }
      g.gems.setMatrixAt(n++, m.compose(p.setY(p.y + 1.5 + Math.sin(g.spin * 2 + i) * 0.25), new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 1, 0), g.spin * 1.5), new T.Vector3(1, 1.5, 1)))
    }
    g.gems.count = n
    g.gems.instanceMatrix.needsUpdate = true

    if (g.craft && !aboard) {
      const c = g.craft
      ship.root.rotation.set(0, c.yaw, 0)
      ship.wear(whose === myself()?.id ? story().on : []), ship.tick(seconds, { power: 0, legs: true, on: false, ...fires() })
      if (!flying && !ride && Math.hypot(me.x - c.x, me.z - c.z) < 20) keepOut(me, placed(ship.shells(), c.x, c.y, c.z, c.yaw), 0.9)
    }
    if (g.craft) ship.root.position.set(g.craft.x, g.craft.y, g.craft.z)
    else if (fare) {
      ship.root.position.set(fare.x, fare.y, fare.z)
      ship.root.rotation.set(-0.28 * Math.min(1, fare.over / 60) * fare.tilt, fare.yaw, 0)
      ship.wear(story().on), ship.tick(seconds, { power: fare.power, legs: fare.over < 60, on: true, ...fires() })
    }
    ship.root.visible = !!g.craft || !!fare
    // whoever is in their own one is in another one, however close they stand
    fellows?.ground(g.scene, seconds, eyes, aboard ? ship.root : null, pocket() && !body(g.site.on).shared ? '' : g.site.id, land.height)
    g.camp.tick(campEyes(), seconds)
    g.machines?.tick(me.x, me.z, seconds, !aboard && !ride && !flying, g.craft && !aboard ? [{ x: g.craft.x, z: g.craft.z, r: REACH }] : [])
    g.town?.tick(me.x, me.z, seconds, !aboard && !ride && !flying, yaw, campEyes().y)
    g.stop?.tick({ x: me.x, z: me.z, y: g.town?.own.lead && me.y, yaw, afoot: !aboard && !ride && !flying }, seconds)
    g.wreck?.tick(me.x, me.z, seconds, !aboard && !ride && !flying)
    g.base?.tick(me, seconds, !aboard && !ride && !flying, ride ? ride.speed : null, forward, halt)
    g.mine?.tick(me.x, me.z, seconds, !aboard && !ride && !flying)
    g.end?.tick(me.x, me.z, seconds, !aboard && !ride && !flying)
    g.old?.tick(me.x, me.z, !aboard && !ride && !flying)
    backDoor(g, seconds, !aboard && !ride && !flying && !halt)
    g.wildlife?.tick(me.x, me.z, seconds, aboard || !!ride || flying)
    if (wave.on > 0) {
      if (wave.o.parent !== g.scene) g.scene.add(wave.o)
      wave.on = Math.max(0, wave.on - seconds / 1.3)
      const r = (1 - wave.on) * SCAN + 1
      wave.o.position.copy(wave.at)
      wave.o.scale.set(r, 5 + r * 0.05, r)
      ;(wave.o.material as T.MeshBasicMaterial).opacity = 0.42 * wave.on
      if (!wave.on) wave.o.removeFromParent()
    }
    // from high up one looks through more of the haze, or there would be nothing to see until just over the ground
    const mist = lookOf(g.on).haze
    if (mist && g.scene.fog instanceof T.Fog) {
      const up = Math.max(0, me.y - land.height(me.x, me.z) - 300)
      Object.assign(g.scene.fog, g.town?.own.dusk ?? { near: mist[0] + up * 0.9, far: mist[1] + up * 3.2 })
    }
    for (const t of g.tags) {
      t.left -= seconds
      t.s.visible = 1 - wave.on >= t.wait || !wave.on
      t.s.position.copy(t.at).setY(t.at.y + g.wildlife!.over(t.id) + 0.8)
      t.s.material.opacity = Math.min(1, Math.max(0, t.left))
    }
    if (g.tags.some((t) => t.left <= 0)) g.tags = g.tags.filter((t) => (t.left > 0 ? true : (strip(t.s), false)))
    // on foot a few ms at a time: nobody walks away from it that fast
    g.ground.at(me.x, me.z, false, aboard ? Infinity : 5)
    const [tx, tz] = [me.x, me.z].map((c) => Math.round(c / 6) * 6)
    const high = land.height(tx, tz)
    g.sun.position.add(new T.Vector3(tx, high, tz).sub(g.sun.target.position))
    g.sun.target.position.set(tx, high, tz)
    const outside = (behind && !g.town?.own.lies) || !!ride
    if (outside) {
      const [reach, over] = aboard ? [back, 4] : ride ? [21, 6.5] : [11, 5.8]
      const [dx, dy, dz] = [Math.sin(yaw) * Math.cos(pitch), -Math.sin(pitch - 0.1), Math.cos(yaw) * Math.cos(pitch)]
      // indoors there may be a wall in between: quickly out of it, and gently back again
      const free = aboard || ride ? reach : (g.town?.clear([me.x, me.y + 5.4, me.z], [dx, dy, dz], reach) ?? reach)
      room = free < room ? free : room + (free - room) * (1 - Math.exp(-5 * seconds))
      const [x, z] = [me.x + dx * room, me.z + dz * room]
      eyes.position.set(x, Math.max(land.height(x, z) + 1.2, me.y + 5.4 + (over - 5.4) * Math.min(1, room / 11) + dy * room), z)
    } else eyes.position.set(me.x, me.y + (5.4 * wishes().tall) / 5.8 - (g.town?.own.low ?? 0) - sinks, me.z)
    eyes.rotation.set(pitch - (ride ? 0.1 : 0), yaw, 0)
    if (film) { const w = toward(film.from, film.to); eyes.position.set(...film.from); eyes.rotation.set(w.pitch, w.yaw, 0) }
    if (aboard) seat(true)
    else {
      if (person.root.parent !== g.scene) { g.scene.add(person.root); seat(false) }
      person.root.visible = outside && room > 2.4 // or one would look at the inside of a head
    }
    if (aboard) {
      if (!behind) eyes.position.copy(new T.Vector3(SEATS[guest][0], 2.35, SEATS[guest][2] - 0.4).applyEuler(ship.root.rotation).add(ship.root.position))
    } else if (ride) {
      person.root.rotation.copy(ride.o.rotation)
      person.root.position.set(0.95, 0.1, 0.9).applyEuler(ride.o.rotation).add(ride.o.position)
      person.sit()
    } else {
      if (hand.full() || golf.full()) me.facing = yaw
      person.root.rotation.set(0, me.facing, 0)
      person.root.position.set(me.x, me.y, me.z)
      if (film?.stands) {
        // one sees oneself in it, unless one looks out of one's own head
        const [x, y, z, facing] = film.stands
        person.root.position.set(x, y, z)
        person.root.rotation.set(0, facing, 0)
        person.root.visible = Math.hypot(film.from[0] - x, film.from[1] - y - 5.4, film.from[2] - z) > 3.2
      }
      if (g.town?.sat() && !film?.stands) person.sit()
      else person.stride(seconds, Math.hypot(me.vx, me.vz), me.grounded)
      if (hand.full()) person.hold(pitch)
    }
    perks.tick(seconds, { scene: g.scene, person, looks: myself()?.looks ?? undefined, x: me.x, y: me.y, z: me.z, facing: me.facing, yaw, vx: me.vx, vy: me.vy, vz: me.vz, grounded: me.grounded, afoot: !aboard && !ride && !flying, seen: person.root.visible, size: 1, eyes: eyes.position, gaze: yaw, floor: (a, b) => land.height(a, b), bowl: bowl.visible ? bowl.position.y + BOWL : 0, pack: !airy || (packed && purse().jetpack) })
    // what is in the hand, and what it does
    const busy = aboard || !!ride || flying || halt
    if (!busy) treats.tick(seconds, { x: outside ? me.x : eyes.position.x, y: outside ? me.y + 6 : eyes.position.y, z: outside ? me.z : eyes.position.z, yaw, pitch, floor: me.y }, { scene: g.scene, keeper: g.town?.keeper ?? (() => null), pet: () => false, map: () => null })
    const spry = story().kit
    hand.tick(seconds, tools().hand, film ? { x: eyes.position.x, y: eyes.position.y, z: eyes.position.z, yaw: eyes.rotation.y, pitch: eyes.rotation.x } : { x: outside ? me.x : eyes.position.x, y: outside ? me.y : eyes.position.y, z: outside ? me.z : eyes.position.z, yaw, pitch }, !hides() && !aboard && !ride && !g.camp.building() && !(outside && !film && room <= 2.4), outside && !film ? person : null, Math.hypot(me.vx, me.vz))
    golf.tick(halt ? 0 : seconds, !busy && !g.camp.building(), {
      scene: g.scene, id: g.on, name: body(g.on).name.replace(/^The /, 'the '), pull: g.pull, sky: !!lookOf(g.on).sky, floor: land.height, no: noSwing(g),
      wall: (x, y, z) => { const [u, v] = g.town?.push(x, z, y, 0.3) ?? [x, z]; return Math.hypot(u - x, v - z) > 0.05 },
      far: (feet) => { if (feet > 120 && g.site.id === 'apollo14') did('ball:far') },
    }, { x: me.x, y: me.y, z: me.z, yaw, pitch, eyes, who: outside && room > 2.4 ? person : null, moving: Math.hypot(me.vx, me.vz) })
    if (halt) firing = aiming = false
    const kick = blaster.tick(halt ? 0 : seconds, {
      held: !busy && !g.camp.building() && tools().hand === 'blaster', trigger: firing, aims: aiming, eyes, scene: g.scene, yaw, pitch, tip: hand.tip, moving: Math.hypot(me.vx, me.vz),
      // from behind, what stands between the camera and oneself is not in the way
      from: eyes.position.clone().addScaledVector(new T.Vector3(-Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), -Math.cos(yaw) * Math.cos(pitch)), outside ? room : 0),
      meets: (p, d, most) => {
        const met = g.town?.meets(p, d, most) ?? null
        // the ground: a bolt is quick, but it goes a few feet at a time
        for (let far = 0; far < (met?.far ?? most); far += 1.5) if (p[1] + d[1] * far < land.height(p[0] + d[0] * far, p[2] + d[2] * far)) return { far }
        return met
      },
      kin: () => {
        if (!g.town?.someoneAhead(campEyes())) return false
        if (performance.now() - kin > 6000) { kin = performance.now(); note('A small red lamp comes on. Whoever that is, it likes them', 'space') }
        return true
      },
    })
    if (kick) { hand.kick(1.4); pitch = Math.min(1.5, pitch + 0.007 * (1 - 0.5 * blaster.aimed())) }
    if (tools().hand === 'cutter' && !busy) {
      if (count % 10 === 0) g.finds = finds_(g)
      const flat = Math.cos(pitch)
      const cut = g.cutter.tick(seconds, { tip: hand.tip, eye: new T.Vector3(me.x, me.y + (5.4 * wishes().tall) / 5.8, me.z), way: new T.Vector3(-Math.sin(yaw) * flat, Math.sin(pitch), -Math.cos(yaw) * flat), reach: spry.includes('reach') ? 44 : 22, fast: spry.includes('blade'), on: cutting_, calm: calm.matches }, g.finds, (f) => {
        if (!gather(f.gives)) return
        g.gone.add(f.id)
        g.finds = g.finds.filter((o) => o.id !== f.id)
        g.ground.sweep()
        g.wildlife?.sweep()
      })
      hand.cuts(cut)
      if (cut) hand.kick(0.35)
      setHud({ cut: cut ? g.cutter.share() : null })
    } else if (hud().cut !== null && !golf.busy()) setHud({ cut: null }), hand.cuts(false), sound.cutter(null), g.cutter.rest()
    if (eager() && !halt) {
      if (aboard) guest && later('Whoever flies would have to shoot it')
      else if (ride || flying) later('Get out first, then click')
      else if ((ready_ += seconds) > 0.45) { shot(); shoot(g) }
    } else ready_ = 0
    const drop_ = fall.tick(halt ? 0 : seconds, pitch)
    sinks = drop_?.down ?? 0
    if (drop_) pitch = drop_.pitch
    puddles.tick(halt ? 0 : seconds, { floor: (x, z) => g.land.height(x, z), free: (x, y, z) => { const [a, b] = g.town?.push(x, z, y, 0.2) ?? [x, z]; return Math.abs(a - x) + Math.abs(b - z) < 1e-3 } })
    if (busy) puddles.leave()
    const into = opener.tick(halt ? 0 : seconds, busy ? null : [me.x, me.y, me.z])
    if (into) through(into.dial, into.color, again, (to, _, tint) => go(to, { tint, inside: true }))
    for (const o of g.sky) o.position.copy(eyes.position)
    g.pit?.set(SEEN.from, eyes, seconds, SEEN.up, SEEN.lies)
    for (const e of g.globes) e.root.parent && (e.mesh.rotation.y += seconds * 0.004)
    if (count % 2 === 0) v.renderer.shadowMap.needsUpdate = true
    if (count % 6 === 0) {
      setHud({ armed: !aboard && !ride && !flying && !g.camp.building() })
      setHud({ space: { title: g.site.name, say: g.site.say, sure: pocket() ? '' : SURE[sure(body(g.site.on))], ...g.camp.title(), ...(!busy && g.stop?.hint() ? { title: g.stop.hint()!.say } : null), ...g.base?.says(), hint: hintOf(g, busy) ?? '' }, driving: ride ? Math.round(Math.abs(ride.speed) * 0.6818) : null })
    }
    offEarth(() => v.pen.draw(g.scene, eyes, 0.5, 90, 0))
  }
  /** How much of what lives on something is written down. */
  const lived = (id: BodyId) => { const all_ = findsOn(body(id)).slice(1); const n = all_.filter((f) => finds().has(f.id)).length; return { done: n === all_.length, say: `${n} of ${all_.length} found` } }
  /** What the eyes see of whatever plays by itself right now. */
  let film: ReturnType<typeof roll> = null
  let count = 0
  let last = performance.now()
  let frame = 0
  let begun = false
  let view = eyes.fov
  let lensed = 0 // by a puddle one has stepped in, in degrees
  function step(now: number) {
    // whoever is home already sees nothing of out there any more
    if (!begun) return
    frame = requestAnimationFrame(step)
    const seconds = Math.max(0, Math.min(0.08, (now - last) / 1000)) // the first picture may be from before its beginning
    last = now
    if (laying) return
    tidy()
    count++
    const waits = hud().over !== null || travelling()
    // what somebody picked on the chart before they set out
    if (helm && !on && !guest && !waits && !homing && planned()) { const to = planned()!; plan(null); if (to !== anchor) setCourse(to) }
    const played = !!film
    film = roll(waits ? 0 : seconds, !!has('Space'))
    if (played && !film && held.has('Space')) spent = true
    // whoever watches something stands still
    const halt = waits || !!film
    const g_ = (lean_ = stick(ride ? 'car' : aboard || helm ? 'ship' : hud().lift ? 'air' : 'foot', canvas, seconds, on && !aboard && !ride ? on.stop?.takes() : null))
    if (g_.look[0] || g_.look[1]) look(...g_.look, 1 - 0.45 * blaster.aimed())
    const { sound: loud, volume, music, station } = wishes()
    sound.set(station, loud ? volume : 0, music)
    sound.burner(halt ? 0 : on && jet ? 0.42 : on && fare ? Math.max(0, 1 - Math.hypot(fare.x - me.x, fare.y - me.y, fare.z - me.z) / 2200) ** 2 * Math.min(1, fare.power) * 0.6 : (on ? !aboard : !helm) ? 0 : Math.min(1, (on ? (ways()[0] > 0 ? 1 : 0.15) : helm!.power) * 0.6) * (guest || burns() ? 1 : 0.35 + 0.65 * Math.min(1, fires().sun)), halt || on || !helm ? 0 : jump.heat)
    ;[eyes.near, eyes.far] = on ? [0.3, 60_000] : [0.8, 60_000]
    // one sees less while it takes its breath, and a great deal more once it has jumped
    if (on || !helm) jump = resting()
    const wider = calm.matches ? 0 : 9 * jump.heat * (1 - jump.level) + 24 * jump.level + 8 * burst
    stretch += (wider - stretch) * (1 - Math.exp(-9 * seconds))
    burst *= Math.exp(-2.6 * seconds)
    lensed += ((on ? puddles.lens() : 0) - lensed) * (1 - Math.exp(-4 * seconds))
    eyes.fov = upright(Math.max(18, Math.min(125, view * (on ? 1 - 0.38 * blaster.aimed() : 1) + (on ? 0 : stretch) + lensed)), eyes.aspect)
    eyes.updateProjectionMatrix()
    const lead = leader?.() ?? null
    if (guest && !lead) {
      part()
      note('The pilot is gone. You have the wheel', 'space')
    }
    if (lead) {
      guest = Math.max(1, company?.seat() ?? 1)
      if (follow(lead, seconds)) return
    }
    if (count % 60 === 0) keep?.()
    if (!frozen) tell?.(outNow(), seconds)
    if (count % 30 === 0) fellows?.tell(outNow())
    if ((aboard || helm) && !guest && !frozen && !travelling() && moment() - beat > 60) flies_()
    moor(on)
    if (!begun) return
    if (on) drawGround(on, seconds, halt)
    else if (!frozen) drawSpace(seconds, halt)
    if (!begun) return
    if (fence.tick(halt || frozen ? 0 : seconds, helm && !guest ? ship.root : null)) go({ space: 'exo', site: 'exo' }, { tint: GOLD, inside: true })
    const flown = gate.tick(halt || frozen ? 0 : seconds, (aboard || helm) && !guest ? ship.root : null, gap_())
    if (flown) through(flown.dial, flown.color, again, (to, _, tint) => go(to, { tint, inside: true }), true)
  }
  /** For whoever loads the page anew: nothing while there is no telling, as in the middle of a jump. */
  function whereabouts(): Away | null {
    if (!begun || guest || frozen || travelling()) return null
    // whoever closes the page on the way down stands next to it
    if (on && lander?.holds()) return { space: on.site.on, site: on.site.id }
    if (!own.every(Number.isFinite)) return null
    if (!on) return helm && jump.phase !== 'on' ? { space: anchor, ship: { on: anchor, at: sailing().at, turn: sailing().turn.toArray() } } : null
    const { site, craft } = on
    // what one gets into by a door begins at that door again, or one could end up behind something that is locked by then
    if (pocket() && !body(site.on).shared) return { space: site.on, site: site.id }
    return { space: site.on, site: site.id, stood: { me: [me.x, me.y, me.z], yaw, pitch, aboard, craft: craft && { x: craft.x, y: craft.y, z: craft.z, yaw: craft.yaw, roll: 0 } } }
  }
  function start(bound: Bound) {
    apart = momentHere() - serverNow()
    days = daysAt(serverNow() + apart)
    // whoever comes down in a rocket has the ground laid out for them already
    lays(bound.seat ? undefined : siteNamed(bound.site), () => begins(bound))
  }
  function begins(bound: Bound) {
    hearWith(sound)
    begun = true
    v.pen.anew()
    beat = -Infinity
    guest = 0
    hull(leader?.() ? company?.lead()?.who : myself()?.id)
    lens = { near: eyes.near, far: eyes.far, fov: eyes.fov }
    view = eyes.fov = bound.ship ? lens.fov : wishes().view
    ;[jump, stretch, burst] = [resting(), 0, 0]
    frozen = false
    tempo = 0
    // whoever has picked an hour takes it along
    apart = momentHere() - serverNow()
    days = daysAt(serverNow() + apart)
    settle()
    if (bound.ship) board(bound.ship)
    // a pocket is nowhere in space, so there is nothing to arrive at but the place itself
    else arrive(body(bound.space).pocket ? 'earth' : bound.space, bound.over, bound.above)
    const first = siteNamed(bound.site)
    if (first) land(first, bound.seat)
    if (first && bound.wheel) hover()
    if (first && bound.stood) {
      const o = bound.stood
      Object.assign(me, { x: o.me[0], y: o.me[1], z: o.me[2], vx: 0, vy: 0, vz: 0, grounded: false })
      const { ship: own_ } = story()
      // it may have been called away from another window in the meantime
      const flown = o.aboard && !!o.craft && running() && (!own_ || !!own_.up)
      if (flown) on!.craft = { ...o.craft! }
      else if (o.craft && running() && !own_) (on!.craft = { ...o.craft }), deed({ do: 'park', at: berthAt(first.on, first.id, o.craft.x, o.craft.z, o.craft.yaw) })
      else if (o.aboard) me.y = on!.land.height(me.x, me.z)
      ;[yaw, pitch, aboard, behind] = [o.yaw, o.pitch, flown, flown]
      on!.ground.at(me.x, me.z, true)
    }
    held.clear()
    for (const c of bound.ship?.keys ?? []) held.add(c)
    thumb = bound.ship?.thumb ?? null
    dash = !!bound.ship?.boost
    homing = !!bound.ship?.homing
    listen()
    hostedBy({ stood: () => { const { afoot, ...at } = campEyes(); return afoot ? at : null }, put: (o) => { Object.assign(me, { x: o.x, z: o.z, y: on!.land.height(o.x, o.z), vx: 0, vy: 0, vz: 0, grounded: true }); [yaw, pitch] = [o.yaw, o.pitch] } })
    heardBy((way, kind) => sound.pass(way, kind))
    plot()
    const ends = [watchOutposts(() => (plot(), (known = true))), watchFinds(() => {})]
    unwatch = () => ends.forEach((e) => e())
    last = performance.now()
    // right away, or there would be one empty picture in between
    step(last + 8)
  /** Which way things are from the ground one is on. */
  const around_ = (): Strip | null => {
    if (!on) return null
    if (pocket()) {
      // in there the one thing to find again is the way out
      const out = on.town?.acts.find((a) => WAY_OUT.test(typeof a.hint === 'string' ? a.hint : a.hint()))
      // and in one with floors and corners, which way what one is after is
      const [next] = on.town?.own.lead && on.stop ? on.stop.goals() : []
      return out ? { x: me.x, z: me.z, yaw, north: 0, marks: [...(next ? [{ at: next, name: 'This way', color: '#ffd84a', least: 9 }] : []), ...(on.town?.own.marks?.() ?? []).map((m) => ({ ...m, color: '#ffd84a', least: 9 })), { at: [out.x, out.z], name: 'The way out', color: '#3fd98a', least: 16 }] } : null
    }
    const post = outpostAt(on.site.id)
    const [x, z] = post ? [post.x, post.z] : [0, 0]
    const marks: Strip['marks'] = []
    if (post || SITES.includes(on.site)) marks.push({ at: [x, z], name: on.site.name === post?.name || !post ? on.site.name : post.name, color: '#ffd45c', least: 250 })
    if (on.craft && !aboard) marks.push({ at: [on.craft.x, on.craft.z], name: 'Your ship', color: SHIP, least: 60 })
    else if (fare) marks.push({ at: [fare.x, fare.z], name: 'Your ship', color: SHIP })
    if (on.back) marks.push({ at: on.back.at, name: 'The way home', color: on.door || on.site.id === FIRST.site || !story().kit.includes('door') ? '#3f9dff' : '#3fd98a', least: 30 })
    marks.push(...(on.base?.marks() ?? []))
    for (const d of on.door?.where() ?? []) marks.push({ at: [d.x, d.z], name: 'The door', color: '#ffd45c', least: 12 })
    for (const m of on.town?.own.marks?.() ?? []) marks.push({ ...m, color: '#ffd84a', least: 9 })
    return { x: me.x, z: me.z, yaw, north: 0, marks }
  }
  setVoyage({ strip: around_, site: () => on?.site.id ?? null, go, at: () => { const h = where.get(anchor)!; return { from: [zero[0] + h[0] + own[0], zero[1] + h[1] + own[1], zero[2] + h[2] + own[2]], on: anchor, course: helm?.course ?? null, wheel: !!helm && !guest } }, setCourse, goHome: () => goHome(), call: callShip, arrival: () => arriving('Folding space'), resume: () => (sound.wake(), setHud({ over: null }), matchMedia('(hover: hover)').matches && grab()) })
  setHud({ over: null, driving: null, job: null, lot: null, air: null, armed: !!first })
  if (!first && !bound.ship) note('W to fly, W twice to rush, the mouse to steer. T turns time faster', 'space')
  if (process.env.NODE_ENV !== 'production') Object.assign(window, { trip: { marks: () => around_()?.marks, opener_: opener, gate_: gate, course_: setCourse, off: (id: BodyId) => minus(where.get(id)!, where.get(anchor)!), helm: () => helm, jump: () => jump, fly: (s: Sailing) => board(s), sailing, set: (o: V3) => (own = o), dots, space, go, act, me, state: () => ({ anchor, own, k, yaw, pitch, aimed, spot, on: on?.site.id, ride: !!ride }), all: () => all, bare: () => bare.length, sight: () => sight, deep, wildlife: () => on?.wildlife, aim: (a: number, b: number) => ([yaw, pitch] = [a, b]), put: (x: number, z: number) => Object.assign(me, { x, z }), grow: (n: number) => (k = n), view: (b: boolean) => (behind = b), fire: (a: boolean, b = false) => void ([firing, aiming] = [a, b]), near: () => on?.finds, on: () => on, town: () => on?.town, cut: (b: boolean) => (cutting_ = b) } })
  }
  function rest() {
    drops()
    if (!begun) return
    begun = false
    hostedBy(null)
    unwatch()
    known = false
    sound.set(-1, 0, 0)
    cancelAnimationFrame(frame)
    removeEventListener('keydown', keydown, true)
    removeEventListener('keyup', keyup, true)
    removeEventListener('blur', drop)
    document.removeEventListener('pointerlockchange', caught)
    canvas.removeEventListener('pointerdown', down)
    canvas.removeEventListener('pointermove', moved)
    canvas.removeEventListener('pointerup', up)
    canvas.removeEventListener('pointercancel', up)
    canvas.removeEventListener('wheel', wheel)
    takeOff()
    held.clear()
    Object.assign(eyes, lens)
    eyes.updateProjectionMatrix()
    setVoyage(null)
    lift.stop()
    setHud({ space: null, driving: null, big: null, cut: null })
  }
  function dispose() {
    rest()
    forget()
    fellows?.dispose()
    for (const f of flags.values()) scrap(f)
    for (const g of globes.values()) if (g.root.parent === space) g.root.removeFromParent()
    globes.get('earth')!.clouds(1)
    clearInterval(tracking)
    fleet.dispose()
    if (quilt.root.parent === space) quilt.root.removeFromParent()
    air.dispose()
    galaxy.dispose()
    for (const o of [andromeda, deep, warp, universes]) o.dispose()
    hole.dispose()
    murk.dispose()
    sights.dispose()
    ship.dispose()
    for (const s of names.values()) s.material.map?.dispose()
    spy(null)
    strip(mark)
    hand.dispose(), puddles.dispose(), treats.dispose(), closeTill(false)
    blaster.dispose()
    golf.dispose()
    gate.dispose()
    fence.dispose()
    scrap(wave.o)
    for (const b of all) if (isMade(b.id)) globes.get(b.id)?.dispose()
    person.root.removeFromParent()
    person.dispose()
    scrap(space)
    sound.stop()
  }
  return { start, rest, dispose, whereabouts, soon, forget, /** The same stars as out here, for somebody who only looks at them. */ stars: () => starry(new T.Quaternion()), /** Has the graphics card get to know all of it, without waiting for that. */ ready: () => v.pen.ready(space, eyes) }
}
