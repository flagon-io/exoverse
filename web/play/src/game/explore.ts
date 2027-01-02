/**
 * Looking at the world without being anybody in it: a camera over the real map, that goes anywhere and touches nothing. It uses what the
 * title has on the screen already (ui/Stack.tsx), and puts it back when it is done. ui/pages/Explore.tsx has the words and buttons.
 */
import { Color, DoubleSide, Fog, Group, Mesh, MeshBasicMaterial, Raycaster, SphereGeometry, Spherical, Vector2, Vector3 } from 'three'
import type { Where } from '@/rules/base/answers'
import { HOME, inside } from '@/rules/home/house'
import type { Part } from '@/rules/base/glb'
import type { Point } from '@/rules/home/plan'
import { brandOf, signOf } from '@/rules/earth/brands'
import { roomFor, siteOf } from '@/rules/earth/site'
import { middle } from '@/rules/earth/tile'
import type { Added, Modeled, Work } from '@/rules/earth/modeled'
import { madeBy } from '@/scene/earth/models'
import type { What } from '@/rules/earth/what'
import { isPlain, isTown, floorsOf, highOf } from '@/rules/earth/styles'
import { earthAt, LEAVES, stepsAt } from '@/rules/space/flight'
import { meshOf, Solid } from '@/engine/paint/solid'
import { buildAir } from '@/scene/earth/air'
import { startMonuments } from '@/scene/earth/monuments'
import { startWalks } from '@/scene/homes/walks'
import { cut, lift, offEarth, rise, still, tickLand } from '@/scene/earth/land'
import { nest } from '@/state/me'
import type { Neighborhood, Owned } from '@/scene/earth/neighborhood'
import { theQuilt } from '@/scene/earth/quilt'
import { buildSky } from '@/scene/earth/sky'
import { tickWater } from '@/scene/earth/water'
import type { Model } from '@/scene/homes/model'
import { daylight, frameAt, tickDaylight } from '@/scene/light/daylight'
import { serverNow } from '@/rules/base/clock'
import type { View } from '@/ui/Stack'
import { startGrip } from './grip'
import { startNames } from './names'
import { measure } from './roofs'
import type { Outlook } from './outlook'
import { startPace } from '@/engine/render/pace'
import { LADDER, lastStep, quality, setStep } from '@/engine/render/quality'
import { goOn, type Steps, warm } from '@/engine/render/warm'
import { RADIUS, upAt } from '@/rules/base/ball'
import type { Stood } from '@/rules/base/answers'
import type { Mark } from '@/rules/earth/landmarks'
import { roofName } from '@/rules/earth/roofs'

/** What was clicked, and how much of it is real. */
export type Shown = {
  name: string
  /** What the map knows of it. */ floors: number; feet: number
  /** made: by hand. kept: somebody lives there. drawn: a front of ours for a real shop or a public building. sketch: nobody has made it yet. land: no building at all. */
  as: 'made' | 'kept' | 'drawn' | 'sketch' | 'land'
  /** What its file tells about a real one. */ of?: Modeled
  /** Whose model it is, where somebody else made it. */ work?: Work
  added?: Added
  /** The same for a model that was added to this world since. */ brought?: Stood
  lot: Owned | null
  at: { lat: number; lon: number } | null
  /** Where a model of it would go, if anybody may bring one: nobody lives in it, and nobody has made it. */ site?: { at: Where; turn: number; wide: number; deep: number; high: number }
}
const KINDS: Partial<Record<What, string>> = {
  house: 'A house', terrace: 'A row house', apartments: 'Apartments', hut: 'A cabin', farmhouse: 'A farmhouse', shop: 'A shop', mall: 'A mall', office: 'Offices', hotel: 'A hotel', warehouse: 'A warehouse', factory: 'A factory', kiosk: 'A kiosk',
  church: 'A church', mosque: 'A mosque', temple: 'A temple', synagogue: 'A synagogue', shrine: 'A shrine', castle: 'A castle', tower: 'A tower', fort: 'A fort', ruin: 'Ruins', monument: 'A monument', school: 'A school', university: 'A university', hospital: 'A hospital',
  civic: 'A public building', station: 'A station', stadium: 'A stadium', theater: 'A theater', museum: 'A museum', shed: 'A shed', garage: 'A garage', barn: 'A barn', greenhouse: 'A greenhouse', stable: 'A stable', boathouse: 'A boathouse', hangar: 'A hangar', parking: 'A parking garage',
  tank: 'A tank', silo: 'A silo', watertower: 'A water tower', chimney: 'A chimney', windmill: 'A windmill', lighthouse: 'A lighthouse', site: 'A building site',
}
const [LEAST, MOST] = [60, 4.6e7] // feet from what one looks at: from a front door to where the whole ball fits into the window
const DOOR = 64 // and from where one sees the front of a house, its door in the middle
const [OVER, UNDER] = [7500, 6500] // from here up one looks at the whole city, which is all plain blocks, and no street stands there; and back
const SOON = 16_000 // from here down the streets are fetched for whoever comes closer, so that they stand when one is there
const [UP, rim] = [new Vector3(0, 1, 0), new Color('#b9ecf2')]
const TOP = 78 // degrees: the map has no poles
/** How far one can lean over: close by almost to the ground, from high up never as far as the sky. */
const lean = (far: number) => Math.max(0.03, Math.PI * (0.47 - 0.13 * Math.min(1, Math.max(0, (far - 1500) / 14_000))) * (1 - Math.min(1, Math.max(0, Math.log(far / 3e5) / Math.log(20)))))
const PATIENCE = 14_000 // milliseconds
const WALL = 9 // feet that one keeps away from a wall
const TALLEST = 12_000 // from here up nobody runs into a house any more
const AMONG = 6500 // feet around what one looks at, in which tiles stand among the map: less than comes around to the same place in its table (land.ts)
const STREET = 620 // feet from which one sees a house and its street
const CLOSE = 9000 // from here on one doesn't glide there any more, but is there
export type Exploring = {
  /** Goes to a spot. far: how far off to look at it from. */
  go: (to: Where, far?: number, /** Tells what is there once one has arrived, as if it was clicked. */ open?: boolean) => void
  /** Goes to an address, and stands in front of the door there. */
  call: (to: Where) => void
  /** Leaves the earth for whatever that lays out. What is on the screen stays there until it is ready. */
  leave: (to: Steps<Outlook>) => void
  /** What o'clock it is, wherever one looks: an hour from 0 to 24. */
  hour: (h: number) => void
  lots: (on: boolean) => void
  /** Something else is on the screen, and nothing of this is drawn until one goes somewhere again. */
  rest: () => void
  /** Back onto the map from out there, as far off as it goes, over a spot of the earth. */
  descend: (to: { lat: number; lon: number }) => void
  /** By the buttons: closer or further off, around, over, and with north at the top. */
  zoom: (by: number) => void
  turn: (by: number) => void
  tilt: (by: number) => void
  north: () => void
  /** Lets go of what was clicked. */
  drop: () => void
  /** Stands a model there that only this page sees, and what the map has there makes room. Nothing: it is as it was. */
  tryOn: (o: { at: Where; turn: number; size: [wide: number, high: number, deep: number]; parts: Part[] } | null) => void
  /** Something that stands there for everybody has changed. */
  anew: () => void
  stop: () => void
}

export function startExploring(v: View, hood: Neighborhood, model: Model, tell: { shown: (s: Shown | null) => void; /** How much of the streets one is coming down to stands there, from 0 to 1. */ drawing: (share: number) => void; coming: (share: number, say: string) => void; /** One goes on zooming where there is no more room for it. way: further off, or closer. over: the spot of the earth that one looks at, on the map. */ past: (way: 'out' | 'in', over: { lat: number; lon: number } | null) => void; /** What was on the screen until now, to wait in front of. */ left: (picture: HTMLCanvasElement) => void; /** Where north is on the screen, in radians clockwise from the top. */ north: (at: number) => void }, /** Whoever comes straight here begins over their own street. Everybody else goes on from what they looked at. */ fresh = false): Exploring {
  const { camera, controls: c, scene } = v
  const el = v.renderer.domElement
  const quiet = matchMedia('(prefers-reduced-motion: reduce)')
  const was = { fov: camera.fov, near: camera.near, far: camera.far, buttons: { ...c.mouseButtons }, touches: { ...c.touches }, least: c.minDistance, most: c.maxDistance, polar: c.maxPolarAngle, turns: c.autoRotate, pans: c.enablePan, fog: scene.fog, back: scene.background }
  /** Whether something that takes a while is covered up, and by the last picture there was. */
  let covered = false
  const cover = (draw: () => void) => {
    if (covered) return
    covered = true
    // a canvas on the screen only holds its picture for as long as nobody else gets a turn
    draw()
    const all = Object.assign(document.createElement('canvas'), { width: Math.ceil(el.width / 3), height: Math.ceil(el.height / 3) })
    all.getContext('2d')?.drawImage(el, 0, 0, all.width, all.height)
    tell.left(all)
  }
  const coming = (share: number, say: string) => { covered &&= share < 1; tell.coming(share, say) }
  /** On the ground from the south, leaning over: a map has north at the top until somebody turns it. */
  const stand = (x: number, y: number, z: number, far: number) => {
    const a = -hood.north()
    c.target.set(x, y, z)
    camera.position.copy(c.target).addScaledVector(new Vector3(Math.sin(a) * 1.12, 0.82, Math.cos(a) * 1.12).normalize(), far)
  }
  if (fresh) { const own = nest(); const [x, z] = own ? hood.dwelling(own.at) : middle(HOME.plan.site.house); stand(x, 6, z, STREET) }
  cover(() => void v.pen.draw(scene, camera, daylight().dark, 260))
  /** What one looks at is in the middle of what the panel leaves free, and lower than that: what stands there goes up. */
  let sized = ''
  /** How much of a ball the earth is by now, from 0 to 1. */
  let round = 0
  const settle = () => {
    const [w, h] = [el.clientWidth, el.clientHeight]
    // a ball hangs in the very middle
    const low = Math.round(h * 0.14 * (1 - round))
    if (sized === `${w} ${h} ${low}` && camera.view?.enabled) return
    sized = `${w} ${h} ${low}`
    camera.setViewOffset(w, h, w > 760 ? -160 : 0, -low, w, h)
  }
  Object.assign(camera, { fov: 42, far: 9e6 })
  const onEarth = { minDistance: LEAST, maxDistance: MOST, maxPolarAngle: Math.PI * 0.47, enablePan: true }
  Object.assign(c, { ...onEarth, autoRotate: false, enableDamping: true, dampingFactor: 0.09, zoomToCursor: false, zoomSpeed: 1.4 })
  const [sky, quilt, monuments] = [buildSky(), theQuilt(), startMonuments(scene, hood)]
  const walks = startWalks(scene, hood)
  const air = buildAir(1850, false)
  const haze = new Color()
  scene.background = haze
  const fog = (scene.fog = new Fog(haze.clone(), 900, 216_000))
  scene.add(sky.root, air.mesh, quilt.root)
  // the line around whatever was clicked
  const line = new MeshBasicMaterial({ color: '#ffd23f', fog: false, side: DoubleSide })
  still(line)
  const mark = new Group()
  scene.add(mark)
  let marked: { at: Where } | null = null
  let above = false
  /** The last spot that was on the map, and for how many seconds nothing has moved. */
  let good: { at: Where; x: number; z: number } | null = null
  let rested = 0
  /** Where a zoom is about to end: the streets there are fetched before one is. */
  const goal = new Vector3()
  const seen = new Vector3()
  /** Which names are on this side of the ball, seen from high up. */
  let brow: { x: number; y: number; z: number; edge: number } | null = null

  let [gone, id, before, count, hour, reach, shown] = [false, 0, performance.now(), 0, 13.5, 700, 0]
  let unseen = 0 // seconds since the walks were last looked after
  /** Where it is going: over land that is there, or to somewhere that has yet to come. */
  let glide: { to: Where; far: number; /** From which side, if that matters. */ from?: Vector3 } | null = null
  /** Whose front door is looked for, and where it was found so far: a house that is still being built may have it somewhere else. */
  let calls: { at: Where; door: Where | null } | null = null
  /** How many feet around there have to stand before the curtain goes up. In front of a door the houses next to it hide the rest. */
  let ready = 1300
  /** Behind the curtain. rests: seconds that all of it has lain still there. The far land takes its time, and nobody waits for it for longer than PATIENCE. */
  let [waits, rests, since] = [true, 0, performance.now()]
  /** What there is instead of the earth, and what is being laid out to come next. */
  let out: Outlook | null = null
  let laying: { steps: Steps<void>; made: Outlook | null } | null = null
  const grip = startGrip(el, camera, c, () => { glide = calls = null }, (by) => zoomed(by))
  // a whole city from above is more than a street, so what it finds out about this machine is no use to the game
  const rhythm = startPace({ worth: LADDER.map((l) => l.worth), at: lastStep(false), go: (n) => setStep(n, false) })
  const names = startNames(el)
  // the map ends short of the poles, and what is missing there is ice
  const caps = [0, 1].map((south) => {
    const o = new Mesh(new SphereGeometry(RADIUS, 48, 4, 0, Math.PI * 2, south ? Math.PI * (1 - 5.4 / 180) : 0, (Math.PI * 5.4) / 180), still(new MeshBasicMaterial({ color: '#eef6fa', fog: false })))
    o.frustumCulled = false
    quilt.root.add(o)
    return o
  })
  /** How high the ground is there: as the streets lie, or where they aren't laid out, as the map has it. */
  const floor = (x: number, z: number) => {
    const stand = !above && hood.stands(x, z) ? null : hood.stand()
    if (!stand) return lift(x, z)
    const { lat, lon } = earthAt(stand, ...hood.over(x, z))
    return (quilt.ground(lat, lon) ?? stand.high) - stand.high
  }
  function unlay() {
    if (!laying) return
    laying.steps.return(undefined)
    laying.made?.dispose()
    laying = null
  }
  /** Back over the earth. */
  function land() {
    unlay()
    if (!out) return
    out.dispose()
    out = tops = null
    v.pen.anew()
    Object.assign(c, onEarth)
    grip.set(true)
  }
  /** Its curtain goes up. */
  function arrive(o: Outlook) {
    out?.dispose()
    ;[out, laying, glide] = [o, null, null]
    around(null)
    v.pen.anew()
    c.target.set(...o.to)
    camera.position.set(...o.from)
    Object.assign(c, { minDistance: o.least, maxDistance: o.most, maxPolarAngle: o.lean ?? (o.ground ? Math.PI * 0.49 : Math.PI), enablePan: !o.fixed })
    grip.set(!o.fixed)
    names.clear()
    c.update()
    tops = o.ground && measure(v.renderer, o.scene)
    top = -1e9
    coming(1, '')
  }
  const again = () => void (out ? offEarth(() => v.pen.draw(out!.scene, camera, out!.dark, out!.reach)) : v.pen.draw(scene, camera, daylight().dark, 1000))
  let roof = 0
  /** The same off the earth, for where one is now, and how high above it the camera has got. */
  let tops: ReturnType<typeof measure> | null = null
  let top = -1e9
  /**
   * How high one has to be there. Where the streets stand walls keep one out by themselves (see `apart`), and whoever is up between the roofs is lifted
   * over them in good time; down in a street one stays in the street, however tall the houses are. Among the plain blocks of the far map there
   * is nothing but the height, so there it goes up at once.
   */
  const over = ({ x, y, z }: { x: number; y: number; z: number }, seconds: number) => {
    const stand = hood.stand()
    let far = 0
    if (stand && !hood.stands(x, z)) { const { lat, lon } = earthAt(stand, ...hood.over(x, z)); far = quilt.roof(lat, lon, 6, 44) + 8 }
    const low = floor(x, z)
    const tall = hood.roof(x, z, 14, 60)
    const share = tall ? Math.max(0, Math.min(1, ((y - low) / tall - 0.4) / 0.35)) : 0
    const high = Math.max(tall * share * share * (3 - 2 * share), far > 8 ? far : 0)
    roof = far > 8 && far > roof ? far : roof + (high - roof) * (1 - Math.exp(-(high > roof ? 5 : 3) * seconds))
    return roof > 1 ? low + roof + 6 : -1e9
  }
  const keys = new Set<string>()
  let resting = false
  /** How much somebody has gone on zooming at the end of it, as a power of e. A notch or two of the wheel, so that nobody falls off the earth. */
  let past = 0
  const spot = () => { const stand = out ? null : hood.stand(); return stand && earthAt(stand, ...hood.over(c.target.x, c.target.z)) }
  function zoomed(by: number) {
    if (waits || laying || resting || !by) return
    const far = camera.position.distanceTo(c.target)
    const end = by > 0 ? far > c.maxDistance * 0.96 || !!out?.room : !!out?.fixed && far < c.minDistance * 1.06
    past = !end ? 0 : Math.sign(past) === Math.sign(by) ? past + by : by
    if (Math.abs(past) < 0.5) return
    past = 0
    tell.past(by > 0 ? 'out' : 'in', spot())
  }
  const move = (x: number, z: number) => { c.target.x += x; c.target.z += z; camera.position.x += x; camera.position.z += z }

  /** Puts a line on the land around an outline. */
  function around(outline: Point[] | null) {
    for (const o of mark.children as Mesh[]) o.geometry.dispose()
    mark.clear()
    marked = null
    if (!outline) return
    const s = new Solid()
    const [ox, oz] = middle(outline)
    const half = 0.9
    outline.forEach((p, i) => {
      const q = outline[(i + 1) % outline.length]
      const long = Math.hypot(q[0] - p[0], q[1] - p[1])
      if (long < 0.2) return
      const [nx, nz] = [(-(q[1] - p[1]) / long) * half, ((q[0] - p[0]) / long) * half]
      // a little past its ends, so that the corners are whole
      const n = Math.max(1, Math.ceil(long / 5))
      const at = (k: number): [Point, Point] => {
        const t = k === 0 ? -half / long : k === n ? 1 + half / long : k / n
        const [x, z] = [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]
        return [[x + nx, z + nz], [x - nx, z - nz]]
      }
      const up = ([x, z]: Point): [number, number, number] => [x - ox, lift(x, z) + 0.45, z - oz]
      for (let k = 0; k < n; k++) {
        const [[a, b], [d, e]] = [at(k), at(k + 1)]
        s.triangles([up(a), up(d), up(b), up(b), up(d), up(e)], new Color('#fff'))
      }
    })
    const [face, ink] = meshOf(s.arrays(), line, line)
    ink.geometry.dispose()
    mark.add(face)
    marked = { at: hood.where(ox, oz) }
  }

  const ray = new Raycaster()
  const buildings = () => hood.charts().flatMap(({ at: [a, b], buildings, areas, ways }) => buildings.map((q) => ({ b: q, near: { areas, ways }, by: [a, b] as Point, high: highOf(q), xs: q.outline.map((p) => p[0] + a), zs: q.outline.map((p) => p[1] + b) }))).map((q) => ({ ...q, box: [Math.min(...q.xs), Math.min(...q.zs), Math.max(...q.xs), Math.max(...q.zs)] }))
  /** What is under a spot of the picture: goes along the line of sight until that is in a building, or in the ground. */
  function under(e: PointerEvent): Shown | null {
    const r = el.getBoundingClientRect()
    camera.updateMatrixWorld()
    ray.setFromCamera(new Vector2(((e.clientX - r.left) / r.width) * 2 - 1, 1 - ((e.clientY - r.top) / r.height) * 2), camera)
    const [o, d] = [ray.ray.origin, ray.ray.direction]
    const all = buildings()
    const p = new Vector3()
    for (let t = 0; t < MOST * 3; t += 2.5) {
      p.copy(o).addScaledVector(d, t)
      const y = p.y - lift(p.x, p.z)
      if (y > 1500) { t += Math.max(0, y - 1500); continue }
      const is = told(all, p.x, y, p.z)
      if (is !== undefined) return is
    }
    return around(null), null
  }
  const outlineOf = ({ b, by }: ReturnType<typeof buildings>[number]) => b.outline.map(([x, z]): Point => [x + by[0], z + by[1]])
  /** What is at a height over a spot of the land. Not even nothing, if that is in the air. */
  function told(all: ReturnType<typeof buildings>, x: number, y: number, z: number): Shown | null | undefined {
    let hit = all.find((q) => y < q.high && x > q.box[0] && x < q.box[2] && z > q.box[1] && z < q.box[3] && inside(q.b.outline, x - q.by[0], z - q.by[1]))
    const mark = y < 1200 && y > -2 ? monuments.at(x, z) : null
    const famous = mark && monuments.near(x, z)
    if (!hit && y > 0 && !hood.housed(x, y, z)) return undefined
    const lot = hood.plot(x, z)
    // who points at a yard means the house in it, the largest there is
    const wide = (q: typeof all[number]) => (q.box[2] - q.box[0]) * (q.box[3] - q.box[1])
    if (!hit && lot && !famous) hit = all.filter((q) => inside(lot.outline, (q.box[0] + q.box[2]) / 2, (q.box[1] + q.box[3]) / 2)).sort((q, w) => wide(w) - wide(q))[0]
    const stand = hood.stand()
    const at = stand ? earthAt(stand, ...hood.over(x, z)) : null
    const [floors, feet] = hit ? [isTown(hit.b) ? floorsOf(hit.b).floors : (hit.b.levels ?? 1), Math.round(hit.high)] : [0, 0]
    const kept = !!lot && (lot.whose === 'mine' || lot.of !== null)
    const outline = lot?.outline ?? hit?.b.outline.map(([x, z]): Point => [x + hit.by[0], z + hit.by[1]]) ?? null
    if (famous) {
      const by = mark.work
      const is = by || mark.capital ? undefined : madeBy(mark.id as Mark)
      return around(outline), { name: famous, floors: 0, feet: 0, as: 'made', work: is?.credit, added: is?.added, brought: by, lot: null, at }
    }
    if (!hit && !lot) return around(null), null
    if (hit?.b.made) return around(hit.b.outline.map(([x, z]): Point => [x + hit!.by[0], z + hit!.by[1]])), { name: hit.b.made.name, floors, feet, as: 'made', of: hit.b.made, added: hit.b.made.added, lot: null, at }
    around(outline)
    const { b } = hit ?? {}
    const brand = b?.trade && brandOf(b.trade, signOf(b))
    const name = !b ? (lot?.made ? 'A home' : kept ? 'A yard' : 'Open ground') : (brand && brand.sign) || (b.is === 'canopy' || b.kind === 'roof' ? roofName(b, hit!.near) : null) || (b.is && KINDS[b.is]) || (b.kind === 'house' ? 'A house' : b.kind === 'shed' ? 'A shed' : 'A building')
    const open = b && !kept && !lot?.unclaimed && !lot?.made && b.kind === 'hall'
    const site = open && siteOf(outlineOf(hit!), feet, b.front && [b.front[0] + hit!.by[0], b.front[1] + hit!.by[1]])
    return { ...(site && { site: { ...site, at: hood.where(...site.mid) } }), name: lot?.unclaimed ? 'A home' : name, floors, feet: lot?.unclaimed ? 0 : feet, as: kept ? 'kept' : lot?.unclaimed ? 'made' : !b ? 'land' : isPlain(b) ? 'sketch' : 'drawn', lot, at }
  }
  /** Where one is going to be told what is there. */
  let asks: Where | null = null
  let pressed: PointerEvent | null = null
  let trying = false
  const press = (e: PointerEvent) => { pressed = e; asks = null }
  const release = (e: PointerEvent) => {
    if (!pressed || e.button || waits || out || above || trying || Math.hypot(e.clientX - pressed.clientX, e.clientY - pressed.clientY) > 5) return
    tell.shown(under(e))
  }
  const typing = (e: KeyboardEvent) => !!(e.target as HTMLElement | null)?.closest?.('input, textarea, select')
  const down = (e: KeyboardEvent) => { if (!typing(e) && !e.ctrlKey && !e.metaKey && !e.altKey) keys.add(e.code) }
  const up = (e: KeyboardEvent) => keys.delete(e.code)
  const blur = () => keys.clear()
  el.addEventListener('pointerdown', press, true)
  el.addEventListener('pointerup', release)
  addEventListener('keydown', down)
  addEventListener('keyup', up)
  addEventListener('blur', blur)

  const held = (...of: string[]) => of.some((k) => keys.has(k))
  function step(now: number) {
    if (gone) return
    id = requestAnimationFrame(step)
    const seconds = Math.min(0.05, (now - before) / 1000)
    if (resting) return void (before = now)
    if (!waits && !laying && now - before < 400 && !document.hidden) rhythm(now - before)
    before = now
    // ---------- where to ----------
    const far = camera.position.distanceTo(c.target)
    const [fx, fz] = [c.target.x - camera.position.x, c.target.z - camera.position.z]
    const l = Math.hypot(fx, fz) || 1
    const [ahead, aside] = [+held('KeyW', 'ArrowUp') - +held('KeyS', 'ArrowDown'), +held('KeyD', 'ArrowRight') - +held('KeyA', 'ArrowLeft')]
    if (out?.fixed) keys.clear()
    else if (ahead || aside) {
      glide = calls = null
      const pace = far * 0.9 * seconds * (held('ShiftLeft', 'ShiftRight') ? 2.5 : 1)
      move(((fx * ahead - fz * aside) / l) * pace, ((fz * ahead + fx * aside) / l) * pace)
    }
    const turning = +held('KeyQ') - +held('KeyE')
    if (turning) grip.turn(turning * seconds * 1.4)
    grip.tick(seconds, quiet.matches)
    tell.north((out ? 0 : hood.north()) - Math.atan2(c.target.x - camera.position.x, camera.position.z - c.target.z))
    if (laying) {
      const now = laying
      // what was there is covered up, so all of the time goes into what comes
      if (!goOn(now.steps, 28) || !now.made) return
      arrive(now.made)
    }
    if (out) return elsewhere(out, seconds)
    if (glide) {
      const [x, z] = hood.scene(glide.to)
      const k = quiet.matches ? 1 : 1 - Math.exp(-2.6 * seconds)
      const [dx, dz] = [x - c.target.x, z - c.target.z]
      move(dx * k, dz * k)
      const off = camera.position.sub(c.target)
      let left = 0
      if (glide.from) {
        // around it the short way
        const [is, to] = [new Spherical().setFromVector3(off), new Spherical().setFromVector3(glide.from)]
        const by = Math.atan2(Math.sin(to.theta - is.theta), Math.cos(to.theta - is.theta))
        left = Math.abs(by) + Math.abs(to.phi - is.phi)
        off.setFromSphericalCoords(is.radius, is.phi + (to.phi - is.phi) * k, is.theta + by * k)
      }
      off.multiplyScalar(1 + (glide.far / far - 1) * k).add(c.target)
      if (Math.hypot(dx, dz) < 1 && left < 0.01 && Math.abs(glide.far - far) < glide.far * 0.01) glide = null
    }
    const moved = hood.follow(c.target.x, c.target.z)
    if (moved) move(-moved[0], -moved[1]), grip.moved(...moved), walks.shift(moved)
    above = !waits && (above ? far > UNDER : far > OVER)
    if (hood.stand()) {
      // it ends short of the poles, where the map does
      const { lat } = earthAt(hood.stand()!, ...hood.over(c.target.x, c.target.z))
      if (Math.abs(lat) > TOP && good) { const [u, w] = hood.scene(good.at); move(u + good.x - c.target.x, w + good.z - c.target.z); grip.halt() }
      else { const at = hood.where(c.target.x, c.target.z); const [u, w] = hood.scene(at); good = { at, x: c.target.x - u, z: c.target.z - w } }
    }
    c.maxPolarAngle = lean(far)
    rested = seen.distanceTo(camera.position) < far * 0.004 && !moved ? rested + seconds : 0
    seen.copy(camera.position)
    // one looks at the ground, on whatever hill that is
    const by = (floor(c.target.x, c.target.z) + 6 - c.target.y) * (waits ? 1 : 1 - Math.exp(-6 * seconds))
    c.target.y += by
    camera.position.y += by
    c.update(seconds)
    camera.position.y = Math.max(camera.position.y, floor(camera.position.x, camera.position.z) + 12)
    // and outside of whatever stands there: over a roof, never through it
    let room = Infinity
    if (far < TALLEST) {
      const e = camera.position
      const at = hood.apart(e.x, e.y - floor(e.x, e.z), e.z, WALL)
      ;[e.x, e.z, room] = [at.x, at.z, at.off]
      e.y = Math.max(e.y, over(e, seconds), room < 0 ? floor(e.x, e.z) + hood.roof(e.x, e.z, 1) + 6 : -1e9)
    }
    camera.lookAt(c.target)
    round = Math.max(0, Math.min(1, (far - 5e6) / 2e7))
    settle()
    // nothing is cut open that is right before the eyes
    camera.near = Math.max(1, Math.min(far * 0.06, Math.max(4, room * 0.55)))
    camera.far = Math.max(9e6, far * 4)
    // the sky is a small ball around the eyes, and the nearest that is drawn is miles off by now
    const wide = Math.max(1, (camera.near * 2.5) / 1850)
    sky.root.scale.setScalar(wide)
    air.mesh.scale.setScalar(wide)
    camera.updateProjectionMatrix()
    camera.updateMatrixWorld()
    const { x, z } = c.target
    unseen += seconds
    if (count % 6 === 0 || moved) {
      // whoever drags a city about from high up has no use for its lawns, and the server shouldn't be asked for them
      const closing = above && grip.closing()
      const then = closing ? grip.bound(goal) : far
      if (!closing) goal.set(x, 0, z)
      if (!above || (then < SOON && (closing || rested > 0.4))) {
        hood.at(goal.x, goal.z)
        hood.land(goal.x, goal.z)
      }
      if (!closing) walks.around({ x, z }, unseen)
      unseen = 0
      if (!closing) monuments.tick(x, z) // and not for every town it flies past
      const h = hood.home()
      model.root.position.set(h.x, 0, h.z)
      model.root.visible = !above && Math.hypot(h.x - x, h.z - z) < 6000
    }
    if (marked) { const [u, w] = hood.scene(marked.at); mark.position.set(u, 0, w) }
    // ---------- light, and what is far off ----------
    const e = camera.position
    const stand = hood.stand()
    const d = daylight()
    if (stand) {
      const spot = earthAt(stand, ...hood.over(x, z))
      const day = Math.floor(serverNow() / 86_400_000) * 86_400_000
      tickDaylight(day + (hour - spot.lon / 15) * 3.6e6, spot.lat, spot.lon, frameAt(spot.lat, spot.lon, stand.turn), seconds, waits)
      const eye = earthAt(stand, ...hood.over(e.x, e.z))
      const f = frameAt(eye.lat, eye.lon, stand.turn)
      const high = e.y + stand.high
      // out of the air the sky is black, and the light comes from where the sun really is
      const really = Math.max(0, Math.min(1, (high - LEAVES) / 1.4e6)) ** 0.7
      const sun = d.sun.clone().applyQuaternion(f)
      const up = upAt(eye.lat, eye.lon)
      const at = up.map((n) => n * (RADIUS + high)) as [number, number, number]
      brow = high > 2e5 ? { x: up[0], y: up[1], z: up[2], edge: Math.cos(Math.acos(RADIUS / (RADIUS + high)) * 0.94) } : null
      // tile by tile, for as long as one is close enough
      reach = above ? 0 : Math.min(3300, hood.reach(x, z))
      // (from high up none of it is drawn any more, so the map has to be whole again at once)
      if (hood.stage(!above, waits || above ? 1 : seconds)) v.renderer.shadowMap.needsUpdate = true
      // from high up there is nothing else to look at, drawn or not
      shown = Math.max(0, Math.min(1, shown + (above ? seconds * 4 : quilt.share() > 0.9 ? (waits ? 1 : seconds) : 0)))
      hood.root.visible = !above
      // the haze always ends behind what one looks at, and begins before it ends: the other way around it would swallow the city and leave the hills
      const ends = Math.max(2700 + (120_000 - 2700) * shown, far * 3, Math.max(0, high - 6000) * 40)
      Object.assign(fog, { near: Math.min(Math.max(900 + far * 1.5, ends * 0.12), ends * 0.6), far: ends })
      haze.copy(d.hue.low).lerp(rim, really)
      rise(x, z, AMONG, shown > 0)
      quilt.root.visible = shown > 0
      caps.forEach((o, i) => { o.visible = high > 1.5e6; o.material.color.set('#eef6fa').multiplyScalar(0.55 + 0.45 * Math.max(0, Math.min(1, (i ? -sun.y : sun.y) * 2 + 0.5))) })
      quilt.mood({ haze, near: fog.near, far: fog.far, reach: Math.max(120_000, fog.far), hole: 0, day: d.day, real: really, sun, share: 1, houses: 40_000, sharp: far > 60_000 ? 2.4 : 3.6 })
      air.set(e, UP, high, d.day * (1 - really) + really, Math.max(0, Math.min(1, (high - 30_000) / 90_000)), haze)
      sky.space(really)
      quilt.tick({ eye: at, turn: f.invert(), at: e, scale: 1, camera, ground: floor(e.x, e.z) + stand.high }, seconds * (waits ? 6 : 1))
    }
    if (!stand) haze.copy(d.hue.low)
    sky.light(d)
    sky.cover(0.2)
    sky.tick(e, seconds)
    sky.thin(stand ? 0 : 1, Math.max(0, Math.min(1, (e.y - 4000) / 9000)))
    fog.color.copy(haze)
    v.shine(d, 0.2)
    hood.dusk(d.dark)
    tickLand(seconds)
    if (!quiet.matches) tickWater(seconds)
    monuments.live(x, z, quiet.matches ? 0 : seconds)
    if (v.light(x, z) || (moved && count % quality.shade === 0) || count % 30 === 0) v.renderer.shadowMap.needsUpdate = true
    hood.cull(camera, true)
    // the ink is as dark over a whole city as it is over one street: it goes by how far up one is
    v.pen.draw(scene, camera, d.dark, Math.max(260, Math.min(2600, far * 0.8)))
    if (!waits) names.tick(seconds, () => quilt.names().filter((n) => !brow || n.at[0] * brow.x + n.at[1] * brow.y + n.at[2] * brow.z > brow.edge).map((n) => ({ ...n, key: `${n.kind}${n.name}${n.at[0].toFixed(5)}${n.at[1].toFixed(5)}` })), quilt.spot, camera, far, { left: innerWidth > 760 ? 320 : 0 }, (spot, eye) => !above && hood.hides(spot, eye))
    if (count++ % 10 === 0) {
      const { share, say, safe } = hood.arrival(above ? goal.x : x, above ? goal.z : z, ready)
      const near = share >= 1 && safe
      rests = near && (shown >= 1 || ready < 1300) ? rests + 1 : 0
      if (calls && near) knock()
      if (waits && (rests > (ready < 1300 ? 1 : 4) || (near && now - since > PATIENCE))) waits = false
      if (asks && near && !waits) {
        const [u, w] = hood.scene(asks)
        if (Math.hypot(u - x, w - z) < 30) (asks = null), tell.shown(told(buildings(), u, 0, w) ?? null)
      }
      // from above no street stands there, so whoever stays up is waiting for nothing
      tell.drawing(waits || (far > SOON && !(grip.closing() && grip.bound(goal) < SOON)) || (above && !grip.closing()) ? 1 : Math.min(above ? 0.6 : 1, 0.05 + share * 0.55 + 0.4 * Math.min(1, reach / Math.max(700, Math.min(1500, far)))))
      coming(waits ? Math.min(0.99, share * 0.8 + quilt.share() * 0.19) : 1, near ? 'Unrolling the horizon' : say)
    }
  }
  /** Stands in front of the door that is looked for, as soon as it is known where that is. */
  function knock() {
    if (!calls) return
    const door = hood.front(...hood.scene(calls.at))
    if (door) {
      const [x, z] = [door.x + door.out[0] * 5, door.z + door.out[1] * 5]
      const was = calls.door
      const from = new Vector3(door.out[0], 0.24, door.out[1]).normalize()
      const to = hood.where(x, z)
      const [u, w] = was ? hood.scene(was) : [Infinity, 0]
      if (Math.hypot(u - x, w - z) > 1) {
        calls.door = to
        if (waits) {
          c.target.set(x, floor(x, z) + 6, z)
          camera.position.copy(c.target).addScaledVector(from, DOOR)
        } else glide = { to, far: DOOR, from }
      }
    }
    if (door?.sure || (!door && !waits)) calls = null
  }
  function elsewhere(o: Outlook, seconds: number) {
    const [t, e] = [c.target, camera.position]
    if (o.roam) {
      // nobody gets further from there than there is something to see
      const [x, z] = [t.x - o.roam.x, t.z - o.roam.z]
      const away = Math.hypot(x, z)
      if (away > o.roam.r) move(x * (o.roam.r / away - 1), z * (o.roam.r / away - 1))
    }
    if (o.ground) {
      const by = (o.ground(t.x, t.z) + 6 - t.y) * (1 - Math.exp(-6 * seconds))
      t.y += by
      e.y += by
    }
    c.update(seconds)
    if (o.side) {
      // a set has a front, and one stays there
      const first = Math.atan2(o.from[0] - o.to[0], o.from[2] - o.to[2])
      const now = Math.atan2(e.x - t.x, e.z - t.z)
      const off = Math.atan2(Math.sin(now - first), Math.cos(now - first))
      if (Math.abs(off) > o.side) { const [a, r] = [first + Math.sign(off) * o.side, Math.hypot(e.x - t.x, e.z - t.z)]; e.x = t.x + Math.sin(a) * r; e.z = t.z + Math.cos(a) * r }
    }
    if (o.room) o.room(t), o.room(e)
    if (o.ground) {
      const under = o.ground(e.x, e.z) + 6
      const high = Math.max(under, (tops?.(e.x, e.z, 12) ?? -1e9) + 5)
      top = top < -1e8 ? high : top + (high - top) * (high > top ? 1 - Math.exp(-14 * seconds) : 1 - Math.exp(-3 * seconds))
      e.y = Math.max(e.y, under, top)
    }
    camera.lookAt(t)
    settle()
    camera.near = Math.max(0.5, Math.min(40, e.distanceTo(t) * 0.05))
    camera.updateProjectionMatrix()
    camera.updateMatrixWorld()
    o.tick(camera, quiet.matches ? 0 : seconds, t)
    v.renderer.shadowMap.needsUpdate = true
    offEarth(() => v.pen.draw(o.scene, camera, o.dark, o.reach))
  }
  grip.set(true)
  if (process.env.NODE_ENV !== 'production') Object.assign(window, { explore_: { camera, c, hood, quilt, grip, v, out: () => out, how: () => ({ above, reach, far: camera.position.distanceTo(c.target) }) } })
  id = requestAnimationFrame(step)

  return {
    rest() {
      resting = true
      asks = calls = glide = null
      around(null)
      names.clear()
      tell.shown(null)
    },
    descend({ lat, lon }) {
      const [stand_, was] = [hood.stand(), !!out]
      resting = false
      land()
      if (!stand_) return
      const [e, s] = stepsAt(stand_, Math.max(-TOP + 1, Math.min(TOP - 1, lat)), lon)
      const [x, z] = hood.scene({ e, s, x: 0, z: 0 })
      if (was) stand(x, 6, z, MOST)
      else move(x - c.target.x, z - c.target.z)
      // straight down, as one looked at the ball
      camera.position.set(c.target.x - Math.sin(hood.north()) * MOST * 0.02, c.target.y + MOST * 0.9, c.target.z + Math.cos(hood.north()) * MOST * 0.02)
      names.clear()
      grip.still()
      c.update()
    },
    leave(to) {
      resting = false
      asks = calls = null
      unlay()
      tell.shown(null)
      cover(again)
      coming(0, 'On the way')
      const now = { made: null as Outlook | null, steps: null as unknown as Steps<void> }
      now.steps = (function* () {
        const o = now.made = yield* to
        yield
        yield* warm(v.renderer, o.scene, camera)
      })()
      laying = now
    },
    go(to, far = STREET, open = false) {
      resting = false
      tell.shown(null)
      asks = open ? to : null
      calls = null
      ready = 1300
      around(null)
      const back = !!out
      if (back) cover(again)
      land()
      const [x, z] = hood.scene(to)
      if (!back && Math.hypot(x - c.target.x, z - c.target.z) < CLOSE) return void (glide = { to, far })
      ;[glide, waits, shown, rests, since] = [null, true, 0, 0, performance.now()]
      cover(again)
      coming(0, 'Reading the map')
      hood.jump(to.e, to.s, true)
      const [u, w] = hood.scene(to)
      names.clear()
      grip.still()
      above = false
      stand(u, 6, w, far)
      c.update()
      hood.at(u, w)
    },
    call(to) {
      this.go(to, 260)
      calls = { at: to, door: null }
      ready = 300
    },
    hour: (h) => void (hour = h),
    lots: (on) => hood.tellLots(on),
    zoom: (by) => (out?.fixed ? void (zoomed(by), camera.position.sub(c.target).multiplyScalar(Math.exp(by)).clampLength(c.minDistance, c.maxDistance).add(c.target)) : grip.zoom(by)),
    turn: grip.turn,
    tilt: grip.tilt,
    north() {
      const by = -(out ? 0 : hood.north()) - Math.atan2(camera.position.x - c.target.x, camera.position.z - c.target.z)
      grip.turn(Math.atan2(Math.sin(by), Math.cos(by)))
    },
    drop: () => around(null),
    tryOn(o) {
      trying = !!o
      if (o) around(null)
      hood.vacate(o && { at: o.at, turn: o.turn, clear: roomFor(o.size[0], o.size[2]) })
      monuments.trial(o)
    },
    anew: () => monuments.anew(),
    stop() {
      gone = true
      land()
      cancelAnimationFrame(id)
      lastStep(false)
      el.removeEventListener('pointerdown', press, true)
      el.removeEventListener('pointerup', release)
      grip.stop()
      names.stop()
      hood.root.visible = true
      removeEventListener('keydown', down)
      removeEventListener('keyup', up)
      removeEventListener('blur', blur)
      around(null)
      mark.removeFromParent()
      line.dispose()
      hood.vacate(null)
      monuments.dispose()
      walks.dispose()
      sky.root.removeFromParent()
      sky.dispose()
      air.dispose()
      for (const o of caps) { o.removeFromParent(); o.geometry.dispose(); o.material.dispose() }
      quilt.root.removeFromParent()
      rise(0, 0, 1e9)
      cut.value = 0
      hood.unstage()
      hood.tellLots(false)
      hood.cull(null)
      hood.dusk(daylight().dark)
      hood.jump(0, 0)
      model.root.position.set(0, 0, 0)
      model.root.visible = true
      camera.clearViewOffset()
      Object.assign(camera, { fov: was.fov, near: was.near, far: was.far })
      Object.assign(c, { minDistance: was.least, maxDistance: was.most, maxPolarAngle: was.polar, autoRotate: was.turns, enablePan: was.pans, enableDamping: false, zoomToCursor: false, zoomSpeed: 1 })
      c.mouseButtons = was.buttons as typeof c.mouseButtons
      c.touches = was.touches as typeof c.touches
      ;[scene.fog, scene.background] = [was.fog, was.back]
    },
  }
}
